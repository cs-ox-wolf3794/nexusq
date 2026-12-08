import { l as localize, t as tr } from '../lib/i18n';
import { Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import { WORKSPACES, type WorkspacePage } from '../lib/workspace';
import { AnalysisBoundary } from './AnalysisBoundary';

export function WorkspaceTabs({page,value,onChange}:{page:WorkspacePage;value:string;onChange:(value:string)=>void}){
  const views:readonly {id:string;label:string;description:string}[]=WORKSPACES[page].views;
  const refs=useRef<(HTMLButtonElement|null)[]>([]);
  return <div className="workspace-tabs" role="tablist" aria-label={tr(`${WORKSPACES[page].label} views`)}>{localize(views.map((v,i)=><button key={v.id} ref={el=>{refs.current[i]=el;}} id={`tab-${page}-${v.id}`} role="tab" aria-selected={value===v.id} aria-controls={`panel-${page}-${v.id}`} tabIndex={value===v.id?0:-1} title={tr(v.description)} onClick={()=>onChange(v.id)} onKeyDown={e=>{const next=e.key==='ArrowRight'?(i+1)%views.length:e.key==='ArrowLeft'?(i-1+views.length)%views.length:e.key==='Home'?0:e.key==='End'?views.length-1:null;if(next!==null){e.preventDefault();refs.current[next]?.focus();onChange(views[next].id);}}}>{localize(v.label)}</button>))}</div>;
}
/** Lazy first mount, then preserve controls and scenario assumptions across tabs. */
export function WorkspacePanel({page,id,active,children}:{page:WorkspacePage;id:string;active:boolean;children:ReactNode}){
  const [visited,setVisited]=useState(active);
  useEffect(()=>{if(active)setVisited(true);},[active]);
  return <div className="workspace-panel" role="tabpanel" id={`panel-${page}-${id}`} aria-labelledby={`tab-${page}-${id}`} hidden={!active} tabIndex={0}>{localize(active||visited?<AnalysisBoundary><Suspense fallback={<p role="status" className="research-empty">{tr("Loading this analysis…")}</p>}>{localize(children)}</Suspense></AnalysisBoundary>:null)}</div>;
}
export function RetainedView({active,children}:{active:boolean;children:ReactNode}){
  const [visited,setVisited]=useState(active);
  useEffect(()=>{if(active)setVisited(true);},[active]);
  return <div hidden={!active}>{localize(active||visited?<AnalysisBoundary><Suspense fallback={<p role="status" className="research-empty">{tr("Loading the workspace…")}</p>}>{localize(children)}</Suspense></AnalysisBoundary>:null)}</div>;
}
export function ResearchDisclosure({title,description,children,open=false}:{title:string;description?:string;children:ReactNode;open?:boolean}){
  return <details className="research-disclosure" open={open}><summary><span>{localize(title)}{localize(description&&<> <small>{localize(description)}</small></>)}</span><span className="disclosure-plus" aria-hidden="true">{tr("+")}</span></summary><div className="research-disclosure-body">{localize(children)}</div></details>;
}
