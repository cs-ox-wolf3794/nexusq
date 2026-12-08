import { describe, expect, it } from 'vitest';
import { readWorkspace, workspaceHash, readSavedViews, selectionColors, researchTitle, SECTION_ROUTES, WORKSPACES, PAGE_ORDER } from './workspace';

describe('research navigation contracts',()=>{
  it('opens Today by default, while bare market links still open the comparison',()=>{
    expect(readWorkspace('')).toEqual({page:'today',view:''});
    expect(readWorkspace('#s=BRENT,XLE&t=index&w=3&p=1')).toEqual({page:'markets',view:'compare'});
    expect(readWorkspace('#page=companies&company=AAPL')).toEqual({page:'companies',view:'explain'});
    expect(readWorkspace('#page=markets')).toEqual({page:'markets',view:'overview'});
  });
  it('lists the five 3.0 workspaces in navigation order',()=>{
    expect(PAGE_ORDER).toEqual(['today','markets','companies','alerts','me']);
    expect(Object.keys(WORKSPACES).sort()).toEqual([...PAGE_ORDER].sort());
  });
  it('redirects every pre-3.0 page and view to its 3.0 equivalent',()=>{
    const cases:[string,object][]=[
      ['#page=home',{page:'today',view:''}],
      ['#page=nexsi&view=projects&company=MSFT',{page:'companies',view:'projects'}],
      ['#page=nexsi',{page:'companies',view:'explain'}],
      ['#s=BRENT&page=methodology',{page:'me',view:'methods'}],
      ['#page=dashboard&view=pulse',{page:'markets',view:'overview'}],
      ['#page=dashboard&view=compare',{page:'markets',view:'compare'}],
      ['#page=dashboard&view=validation',{page:'alerts',view:'validation'}],
      ['#page=dashboard&view=impact',{page:'markets',view:'overview',asset:'BRENT'}],
      ['#s=BRENT,XLE&t=index&w=3&p=1&page=dashboard',{page:'markets',view:'compare'}],
    ];
    for(const [hash,route] of cases)expect(readWorkspace(hash)).toEqual(route);
  });
  it('routes every section anchor to an existing workspace and pane',()=>{
    for(const [anchor,route] of Object.entries(SECTION_ROUTES)){
      expect(readWorkspace('#'+anchor)).toEqual(route);
      const views:readonly {id:string}[]=WORKSPACES[route.page].views;
      if(views.length)expect(views.some(v=>v.id===route.view)).toBe(true);
      else expect(route.view).toBe(''); // Today has sections without a tab bar.
    }
  });
  it('opens an asset sheet only on Markets and only for a valid identifier',()=>{
    expect(readWorkspace('#page=markets&view=overview&asset=BRENT')).toEqual({page:'markets',view:'overview',asset:'BRENT'});
    expect(readWorkspace('#page=markets&asset=<script>')).toEqual({page:'markets',view:'overview'});
    expect(readWorkspace('#page=alerts&asset=BRENT')).toEqual({page:'alerts',view:'inbox'});
  });
  it('ignores unknown and inherited object keys rather than accepting invalid destinations',()=>{
    for(const hash of ['#constructor','#toString','#page=__proto__&view=explain','#page=companies&view=constructor','#page=hasOwnProperty']){
      const route=readWorkspace(hash);expect(Object.hasOwn(WORKSPACES,route.page)).toBe(true);
      const views:readonly {id:string}[]=WORKSPACES[route.page].views;
      expect(route.view===''||views.some(v=>v.id===route.view)).toBe(true);
    }
  });
  it('keeps the investigation context when opening evidence or another workspace',()=>{
    const hash='#s=BRENT,XLE&t=zscore&w=5&p=0&page=companies&view=explain&company=AAPL&horizon=20&event=2026-11-12';
    const next=new URLSearchParams(workspaceHash(hash,{page:'companies',view:'evidence'}).slice(1));
    for(const key of ['s','t','w','p','company','horizon','event'])expect(next.get(key)).toBe(new URLSearchParams(hash.slice(1)).get(key));
    expect(next.get('view')).toBe('evidence');
    const changed=new URLSearchParams(workspaceHash('#unexpected=value&'+next.toString(),{page:'companies',view:'explain'},{company:'MSFT',event:null}).slice(1));
    expect(changed.get('company')).toBe('MSFT');expect(changed.has('event')).toBe(false);expect(changed.has('unexpected')).toBe(false);
  });
  it('closes an open asset sheet when navigating elsewhere',()=>{
    const open=workspaceHash('#page=markets&view=overview',{page:'markets',view:'overview',asset:'WTI'});
    expect(new URLSearchParams(open.slice(1)).get('asset')).toBe('WTI');
    expect(new URLSearchParams(workspaceHash(open,{page:'alerts',view:'inbox'}).slice(1)).has('asset')).toBe(false);
  });
  it('titles saved views with the workspace, subject and pane',()=>{
    expect(researchTitle('companies','explain','AAPL')).toBe('Companies · AAPL · Explain a move');
    expect(researchTitle('markets','overview','NVDA','BRENT')).toBe('Markets · BRENT · All markets');
    expect(researchTitle('today','','NVDA')).toBe('Today');
  });
  it('rejects damaged or unrelated saved-view data and bounds browser storage',()=>{
    expect(readSavedViews('invalid')).toEqual([]);expect(readSavedViews('{}')).toEqual([]);
    const valid={hash:'#page=nexsi&company=AAPL',title:'Apple investigation',savedAt:'2026-11-22'};
    expect(readSavedViews(JSON.stringify([null,{...valid,hash:'https://example.com'},valid]))).toEqual([valid]);
    expect(readSavedViews(JSON.stringify(Array(15).fill(valid)))).toHaveLength(12);
  });
  it('preserves entity colors with sparse slots and reordering, and reuses only free slots',()=>{
    const previous=new Map([['BRENT','blue'],['XLE','green']]);
    const next=selectionColors(previous,['XLE','BRENT','CPI'],['blue','orange','green']);
    expect(next.get('XLE')).toBe('green');expect(next.get('BRENT')).toBe('blue');expect(next.get('CPI')).toBe('orange');
    expect([...previous.keys()]).toEqual(['BRENT','XLE']);
  });
});
