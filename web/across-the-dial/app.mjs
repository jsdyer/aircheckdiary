import {findTitles, byDay, byStart, dayNumber} from './model.mjs';
const $ = id => document.getElementById(id);
const make = (tag,text) => {
  const el = document.createElement(tag);
  if(text !== undefined) el.textContent = text;
  return el;
};
const num = n => n.toLocaleString('en-CA');
const params = new URLSearchParams(location.hash.slice(1));
const file = async path => {
  const res = await fetch('../data/' + path);
  if(!res.ok) throw Error(path);
  const buffer = await res.arrayBuffer();
  if(new Uint8Array(buffer)[0] === 31)
    return new Response(new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
  return JSON.parse(new TextDecoder().decode(buffer));
};
const fail = () => { $('error').textContent = 'The archive did not load. Refresh or try the original ZIP below.'; };
let meta, titles, title, rows, shown, limit, version=0;
const path = () => $('month').value + '/national/';

function showMore() {
  for(const [code,stamp,time,lines] of shown.slice(limit,limit+40)){
    const detail = make('details');
    const clock = time.match(/../g).join(':');
    detail.append(make('summary', code+' · '+meta.month+'-'+stamp.slice(4)+' · '+clock+' · '+(lines.length>1 ? lines.length+' records' : 'Original line')));
    for (const [file,n,raw] of lines) {
      const line = make('pre',raw);
      line.tabIndex = 0;
      detail.append(make('p',meta.files[file]+' · line '+n),line);
    }
    $('stops').append(detail);
  }
  limit+=40;
  $('next').hidden=limit>=shown.length;
}
function draw(){
  const code = $('code').value, day = Number($('day').value);
  const counts = byDay(rows,code,meta.days);
  $('graph').replaceChildren();
  const peak = Math.max(...counts);
  $('legend').textContent = (code || 'All codes')+' · busiest day · '+num(peak)+' starts';
  counts.forEach((n,i)=>{
    const b = make('button');
    b.title = 'Day '+(i+1)+' · '+n+' starts';
    b.setAttribute('aria-label', b.title);
    b.setAttribute('aria-pressed', String(day===i+1));
    const bar = make('i');
    bar.style.height=(80*n/peak)+'%';
    b.append(bar,make('span',i+1));
    b.onclick=()=>{ $('day').value=day===i+1?'':String(i+1);draw();$('graph').children[i].focus({preventScroll:true}); };
    $('graph').append(b);
  });
  shown = rows.filter(r=>(!code||r[0]===code)&&(!day||dayNumber(r)===day));
  $('selected').textContent=num(shown.length)+' starts · '+(code||'All codes')+(day?' · Day '+day:'');
  $('stops').replaceChildren();
  $('stops').scrollTop=0;
  limit=0;
  showMore();
  history.replaceState(null,'','#'+new URLSearchParams({month:meta.month,title,code,day:day||''}));
}
async function choose(entry, restore=false){
  const id = ++version;
  $('error').textContent='';
  $('matches').replaceChildren();
  $('scope').hidden=$('more').hidden=true;
  $('count').textContent='Tuning in…';
  const [name,starts,ncodes,part,offset]=entry;
  $('query').value=name;
  try {
    const data=await file(path()+part+'.json.gz');
    if(id!==version)return;
    rows=data[offset].sort(byStart);
    title=name;
    $('name').textContent=name;
    $('stats').textContent=num(starts)+' starts · '+ncodes+' reporting codes · '+new Set(rows.map(r=>r[1])).size+' days';
    $('code').replaceChildren(new Option('All codes',''));
    const totals=new Map();
    for(const [code] of rows) totals.set(code,(totals.get(code)||0)+1);
    for(const [code,n] of [...totals].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])))
      $('code').add(new Option(code+' · '+num(n),code));
    $('day').replaceChildren(new Option('All days',''));
    for(let n=1;n<=meta.days;n++) $('day').add(new Option('Day '+n,n));
    if(restore){
      if(totals.has(params.get('code'))) $('code').value=params.get('code');
      if(+params.get('day')<=meta.days && +params.get('day')>0) $('day').value=params.get('day');
    }
    $('scope').hidden=false;
    $('count').textContent='';
    draw();
  }catch{if(id===version){$('count').textContent='';fail();}}
}
function search(max=12){
  ++version;
  $('scope').hidden=true;
  const hits=findTitles(titles,$('query').value);
  $('count').textContent=hits.length ? num(hits.length)+' titles · Select a title for its schedule.' : 'No PGR title matches. Try fewer words or switch month.';
  $('matches').replaceChildren(...hits.slice(0,max).map(entry=>{
    const button=make('button',entry[0]+' · '+num(entry[1]));
    button.onclick=()=>choose(entry);
    return button;
  }));
  $('more').hidden=hits.length<=max;
  $('more').onclick=()=>search(max+40);
}
async function tune(restore=false){
  const id=++version;
  $('scope').hidden=$('more').hidden=true;
  $('query').disabled=$('choices').inert=true;
  $('matches').replaceChildren();
  $('error').textContent='';
  $('count').textContent='Loading titles…';
  $('edition').textContent=$('month').value;
  $('evidence').textContent='';
  $('download').hidden=true;
  try {
    const result=await Promise.all([file(path()+'manifest.json'),file(path()+'titles.json.gz')]);
    if(id!==version)return;
    [meta,titles]=result;
    $('evidence').textContent=meta.month+' · '+num(meta.rows)+' rows across '+meta.files.length+' logs. '+num(meta.lines)+' PGR lines, '+num(meta.titles)+' distinct titles and '+num(meta.starts)+' title starts. Downloaded '+meta.retrieved+'. CRTC archives may change after release. The local comparison may use an earlier capture.';
    $('download').href=meta.url;
    $('download').hidden=false;
    $('query').disabled=$('choices').inert=false;
    const wanted=(restore?params.get('title'):$('query').value)||'The Littlest Hobo';
    const hit=titles.find(t=>t[0]===wanted);
    if(hit) await choose(hit,restore);
    else { $('query').value=wanted; search(); }
  }catch{if(id===version){$('count').textContent='';fail();}}
}
$('query').disabled=$('choices').inert=true;
file('national.json').then(months=>{
  for(const m of months) $('month').add(new Option(m,m));
  $('month').value=months.includes(params.get('month'))?params.get('month'):(months.includes('2026-10')?'2026-10':months.at(-1));
  $('month').onchange=()=>tune();
  $('day').onchange=$('code').onchange=draw;
  $('reset').onclick=()=>{$('code').value=$('day').value='';draw();};
  $('next').onclick=showMore;
  $('query').oninput=()=>search();
  for(const b of $('choices').children) b.onclick=()=>{$('query').value=b.textContent;search();};
  return tune(true);
}).catch(fail);
