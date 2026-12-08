import { REPOSITORY, dueWork, runningWork, readPublication } from './core.mjs';
import { signTicket } from './ticket.mjs';

const MINUTE=60000;
/** Quote publication older than this during the quote window is an SLO breach worth a page. */
export const QUOTE_ALERT_AGE=20*MINUTE;

/**
 * Optional operator alert. ALERT_WEBHOOK_URL (a Worker secret) receives a Slack-style
 * {text} JSON POST. Throttled statelessly to the first 5-minute tick of each
 * half hour, so a sustained outage alerts every 30 minutes rather than every 5.
 * Alerting never blocks or fails recovery.
 */
export async function sendAlert(env, fetcher, scheduledTime, message) {
  if(!env.ALERT_WEBHOOK_URL||scheduledTime%(30*MINUTE)>=5*MINUTE)return false;
  try {
    const response=await fetcher(env.ALERT_WEBHOOK_URL,{method:'POST',redirect:'manual',signal:AbortSignal.timeout(8000),
      headers:{'Content-Type':'application/json'},body:JSON.stringify({text:`NexusQ refresh watchdog: ${message}`})});
    return response.ok;
  } catch { return false; }
}

export async function checkAndRecover(event, env, fetcher=fetch, now=Date.now()) {
  if(env.ENABLED!=='true')return {action:'disabled'};
  // Only the platform's scheduled handler calls this function in production.
  if(event.cron!=='*/5 * * * *'||!Number.isFinite(event.scheduledTime)||Math.abs(now-event.scheduledTime)>10*60000)throw Error('Invalid or expired scheduled invocation');
  if(!env.GITHUB_ACTIONS_TOKEN||!env.WATCHDOG_SIGNING_KEY)throw Error('Watchdog secrets are not configured');
  let publication,publicationIssue;
  try {publication=await readPublication(fetcher,now);} catch(error){publicationIssue=error.message;}
  const due=dueWork(now,publication?.quotes,publication?.fullStatus,env.FULL_REFRESH_REQUESTED_AT);
  if(!due.mode)return {action:'no_refresh',reason:due.reason,revision:publication?.revision,publicationIssue};
  const quoteAge=now-Date.parse(publication?.quotes?.generated??'');
  if(due.mode==='quotes'&&!(quoteAge<=QUOTE_ALERT_AGE)) {
    await sendAlert(env,fetcher,event.scheduledTime,publicationIssue
      ? `publication unreadable (${publicationIssue}); dispatching recovery`
      : `quotes are ${Math.round(quoteAge/MINUTE)} min old (alert threshold ${QUOTE_ALERT_AGE/MINUTE} min); dispatching recovery`);
  }
  const api=async (path,options={})=>{
    const response=await fetcher(`https://api.github.com/repos/${REPOSITORY}/${path}`,{
      ...options,redirect:'manual',signal:AbortSignal.timeout(12000),
      headers:{'Accept':'application/vnd.github+json','Authorization':`Bearer ${env.GITHUB_ACTIONS_TOKEN}`,'User-Agent':'NexusQ-refresh-watchdog','Content-Type':'application/json'},
    });
    if(!response.ok)throw Error(`GitHub ${options.method??'GET'} HTTP ${response.status}`);
    return response;
  };
  // Fail closed if run state cannot be inspected. Never flood an unavailable API.
  const groups=await Promise.all(['in_progress','queued','waiting','pending'].map(async status=>{
    const data=await (await api(`actions/runs?branch=main&status=${status}&per_page=100`)).json();
    if(!Array.isArray(data.workflow_runs)||data.total_count>100)throw Error('Cannot establish bounded workflow concurrency');
    return data.workflow_runs;
  }));
  const running=runningWork(groups.flat(),now);
  let cancelledRunId;
  if(running.blocked){
    if(!running.stalled)return {action:'in_progress',reason:running.reason,runId:running.runId,publicationIssue};
    // A refresh far beyond its 20-minute job timeout (typically a run GitHub left
    // queued) used to disable recovery entirely until a human noticed: on 2026-12-07
    // quotes stopped for ~4h40m. Cancel it and dispatch a fresh recovery instead.
    try { await api(`actions/runs/${running.runId}/cancel`,{method:'POST'}); }
    catch(error){ if(!/HTTP 409/.test(error.message))throw error; } // 409: already finished
    cancelledRunId=running.runId;
    await sendAlert(env,fetcher,event.scheduledTime,`cancelled stalled refresh run ${running.runId}; dispatching ${due.mode} recovery`);
  }
  const ticket=await signTicket(env.WATCHDOG_SIGNING_KEY,{mode:due.mode,issuedAt:new Date(now).toISOString(),scheduledAt:new Date(event.scheduledTime).toISOString(),nonce:crypto.randomUUID()});
  await api('actions/workflows/backup-refresh.yml/dispatches',{method:'POST',body:JSON.stringify({ref:'main',inputs:{ticket:JSON.stringify(ticket)}})});
  // Accepted dispatch is not a successful refresh. Production verification checks the publication.
  return {action:'dispatched',mode:due.mode,nonce:ticket.nonce,scheduledAt:ticket.scheduledAt,reason:due.reason,publicationIssue,priorRevision:publication?.revision,...(cancelledRunId?{cancelledRunId}:{})};
}

export default {
  async scheduled(event,env) {
    try {console.log(JSON.stringify(await checkAndRecover(event,env)));}
    catch(error){
      console.error(JSON.stringify({action:'failed',message:error.message}));
      await sendAlert(env,fetch,event.scheduledTime,`check failed: ${error.message}`);
      throw error;
    }
  },
  async fetch() {return new Response('No public control endpoint',{status:404});},
};
