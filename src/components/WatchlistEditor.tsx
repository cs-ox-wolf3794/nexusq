import { Money } from './Preferences';
import { CompanyPrice } from './CompanyPrice';
import { l as localize, t as tr } from '../lib/i18n';
import { useMemo, useState } from 'react';
import type { Snapshot } from '../lib/snapshot';
import type { NavigateResearch } from './ResearchSearch';
import { watchRow } from '../lib/nexsum';
import { displayDate } from '../lib/research-ui';
import { companyName } from '../lib/display-names';
import { matchesResearchQuery } from '../lib/research-questions';
import { toggleWatch as toggleStored, useWatchlist } from '../app/watchlist';

/** Watchlist editor (Me). Same store as Today's carousel and the asset sheets. */
export function WatchlistEditor({snapshot,now,onNavigate}:{snapshot:Snapshot;now:number;onNavigate:NavigateResearch}) {
  const {items:watchlist,customized}=useWatchlist();
  const [query,setQuery]=useState(''),[notice,setNotice]=useState('');
  const toggleWatch=(key:string)=>setNotice(toggleStored(key)?'Watchlist updated on this browser.':'Browser storage is unavailable. This change applies to the current session only.');
  const candidates=useMemo(()=>[
    ...snapshot.catalog.series.map(s=>({key:'series:'+s.id,label:s.name,symbol:s.id})),
    ...(snapshot.nexsi?.companies??[]).map(c=>({key:'company:'+c.symbol,label:companyName(c.symbol,c.name),symbol:c.symbol})),
  ].filter(c=>matchesResearchQuery(query,c.label+' '+tr(c.label)+' '+c.symbol)).sort((a,b)=>Number(watchlist.includes(b.key))-Number(watchlist.includes(a.key))||a.label.localeCompare(b.label)),[snapshot,query,watchlist]);
  return <>
    <section className="nexsum-watch card-v3 anchor-target" id="nexsum-watchlist"><div className="nexsum-section-heading"><h2>{localize(customized?'Your watchlist':'Starter watchlist')}</h2><span>{localize(watchlist.length)}{tr(" / 12")}</span></div><p>{tr("Latest company quotes and dated market observations · saved on this browser")}</p><ul>{localize(watchlist.map(key=>{const row=watchRow(key,snapshot,now);return <li key={key}><button className="nexsum-watch-open" onClick={()=>onNavigate(row.route,row.extra)}><span><strong>{localize(row.symbol)}</strong><span>{localize(row.label)}</span></span>{row.company?<CompanyPrice company={row.company} quote={row.quote} now={now}/>:<b>{row.amount!=null?<Money value={row.amount} unit={row.unit}/>:localize(row.value)}</b>}<span className="nexsum-watch-date">{row.company&&tr("Completed-session return through ")}{localize(displayDate(row.date))}{localize(row.change&&` · ${row.change}`)}</span>{localize(row.issue&&<small>{tr("Checks need attention: ")}{localize(row.issue)}</small>)}</button><button className="nexsum-watch-remove" aria-label={tr(`Remove ${row.symbol} from watchlist`)} onClick={()=>toggleWatch(key)}>{tr("×")}</button></li>;}))}</ul>{localize(!watchlist.length&&<p>{tr("Your watchlist is empty. Add companies or markets below.")}</p>)}
      <details className="nexsum-watch-edit"><summary>{tr("Edit watchlist")}</summary><label htmlFor="watchlist-query">{tr("Find a company or market")}</label><input id="watchlist-query" type="search" placeholder={tr("Apple, gas, Brent…")} value={query} onChange={e=>setQuery(e.target.value)}/><span>{localize(candidates.length)}{tr(" matches · select up to 12")}</span><div className="nexsum-watch-options">{localize(candidates.map(c=><label key={c.key}><input type="checkbox" checked={watchlist.includes(c.key)} disabled={!watchlist.includes(c.key)&&watchlist.length>=12} onChange={()=>toggleWatch(c.key)}/><span>{localize(c.label)}<small>{localize(c.symbol)}</small></span></label>))}{localize(!candidates.length&&<p>{tr("No matching published company or market.")}</p>)}</div></details><p className="nexsum-notice" role="status" aria-live="polite">{localize(notice)}</p></section>
  </>;
}
