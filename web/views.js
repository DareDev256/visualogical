// Three more looks over the same scan: Wall (a column a day), Tracks (projects like an editor), Day (one day, big).
// They draw only when chosen, and pictures load as they come into view, so the canvas stays as quick as before.
let dayPick=null;
const EXT={};  // what a private copy adds (private.js): setup, ready, changed, sessions, renders, and apps: whole pages shown as a view
const wanted=p=>p.name.toLowerCase().includes(query);
const filesOf=d=>d.projects.filter(wanted).flatMap(p=>p.files.filter(filter==='page'?()=>false:kind));
function shot(list,i,cls,label,later){const f=list[i],t=el('div','tile '+(cls||'')),m=media(f);later||load(m);t.append(m);if(f.v)t.append(el('span','badge','Video'));if(label)t.append(el('span','who',label));t.title=`${f.n}, ${f.t}`;t.onclick=()=>{shownFiles=list;look(i,t)};return t}
function wall(F){F.append(el('h1',null,DATA.drive?'On '+DATA.drive.name:'What I made'));
 const row=el('div','wallrow');D.forEach((d,n)=>{const col=el('section','fday'),later=n<D.length-10;col.append(el('h2',null,d.label),el('small',null,d.date));const list=filesOf(d);list.slice(0,9).forEach((f,i)=>col.append(shot(list,i,i?'':'big','',later)));row.append(col)});F.append(row);row.scrollLeft=row.scrollWidth;row.onscroll=()=>{for(const col of row.children){const x=col.offsetLeft-row.offsetLeft-row.scrollLeft;const near=x>-500&&x<row.clientWidth+500,gone=x<-2400||x>row.clientWidth+2400;if(near)col.querySelectorAll('img').forEach(load);else if(gone)col.querySelectorAll('img[src]').forEach(m=>{m.removeAttribute('src');m.classList.remove('in')})}}}
function tracks(F){const span=D.slice(-12),sum=n=>span.reduce((a,d)=>a+(d.projects.find(p=>p.name===n)?.total??0),0);
 const names=[...new Set(span.flatMap(d=>d.projects.filter(wanted).map(p=>p.name)))].sort((a,b)=>sum(b)-sum(a)).slice(0,14);
 const g=el('div','tracks'),head=el('div','trow ruler');head.append(el('b'));span.forEach(d=>head.append(el('span',null,d.date)));g.append(head);
 names.forEach(n=>{const r=el('div','trow');r.append(el('b',null,n));span.forEach(d=>{const cell=el('div','tcell'),p=d.projects.find(q=>q.name===n),list=p?p.files.filter(kind):[];
  if(list.length){const c=el('div','clip');list.slice(0,2).forEach(f=>{const m=media(f,'s');load(m);c.append(m)});c.title=`${n}, ${d.date}, ${p.total} files`;c.onclick=()=>{origin=c;current=cards.find(k=>k.p===p);spread(current)};cell.append(c)}r.append(cell)});g.append(r)});F.append(g)}
function oneDay(F){const i=dayPick??Math.max(0,D.findLastIndex(d=>d.projects.some(p=>p.files.length))),d=D[i],made=d.projects.reduce((a,p)=>a+p.total,0);F.append(el('h1',null,d.label),el('p','daysub',`${d.date}. You made ${made.toLocaleString('en-US')} files in ${d.projects.length} projects.`));
 const mine=d.projects.filter(wanted),picks=[];for(let n=0;picks.length<10&&n<12;n++)for(const p of mine){const f=p.files.filter(kind)[n];if(f&&picks.length<10)picks.push([f,p.name])}
 const list=picks.map(x=>x[0]),g=el('div','hero');list.forEach((f,k)=>g.append(shot(list,k,k?'':'big',picks[k][1])));F.append(g);mark(i)}
const VIEWS={wall,tracks,day:oneDay};

// Renders: the finished work worth a look, one flat grid per day, newest first. The scan decides what is finished (collect.worth).
let HERE=new URLSearchParams(location.search).get('session');let rk='all',rs=null,rg=null,rsAsked=new URLSearchParams(location.search).get('session'),rkJump=new URLSearchParams(location.search).get('day');
const RK=[['all','All'],['img','Images'],['vid','Videos'],['pdf','PDFs'],['page','Pages']];
function rtile(list,i,d){const r=list[i],t=el('div','tile');t.title=r.n?`${r.n}, ${r.t}`:r.t;
 if(r.k==='page'){const a=el('a','pagecard rpage');a.href=`/p/${r.i}/page.html`;a.target='_blank';if(r.thumb){const m=media({i:r.thumb,n:r.n});lazy(m);a.append(m)}a.append(el('span',null,r.n||'Page'));t.append(a)}
 else{const m=media(r,r.k==='vid'?'t':'m');lazy(m);t.append(m);t.onclick=()=>{shownFiles=list.filter(x=>x.k!=='page');look(shownFiles.indexOf(r),t)}}
 if(r.k==='vid')t.append(el('span','badge','Video'));if(r.k==='pdf')t.append(el('span','badge','PDF'));
 if(r.p&&!DATA.showcase){const c=el('span','who',(r.g||r.p)+(r.x?` +${r.x}`:''));c.onclick=e=>{e.stopPropagation();const k=cards.find(k=>k.i===d&&k.p.name===r.p);if(k){origin=t;current=k;spread(k)}};t.append(c)}
 return t}
function renders(F){
 const SS=DATA.sessions||[];if(rsAsked){const at=SS.findIndex(s=>s.id===rsAsked);rs=at>=0?at:null;rsAsked=null}
 const mine=EXT.renders?.(F,SS);if(mine==='done')return;
 if(D.every(d=>!('renders' in d))){F.append(el('h1',null,'Worth seeing'),el('p','daysub','Reading your projects…'));setTimeout(async()=>{try{const r=await fetch('data.json');if(r.ok&&(await r.json()).days.some(d=>'renders' in d))location.reload()}catch{}if(mode==='renders')setTimeout(()=>feed(),3000)},2500);return}
 const mineR=r=>(rs===null||(r.s||[]).includes(rs))&&(rg===null||(r.g||r.p)===rg);
 const days=D.map((d,i)=>[d,i]).filter(([d])=>(d.renders||[]).some(mineR)).reverse(),count=k=>days.reduce((a,[d])=>a+d.renders.filter(r=>mineR(r)&&(k==='all'||r.k===k)).length,0);
 if(!mine)F.append(el('h1',null,'Worth seeing'));const chips=el('div','rchips');
 RK.forEach(([k,say])=>{if(k!=='all'&&!count(k)&&rk!==k)return;const b=el('button',k===rk?'on':'',`${say} ${count(k)}`);b.onclick=()=>{rk=k;feed()};chips.append(b)});F.append(chips);
 if(!mine&&EXT.sessions&&!DATA.showcase)EXT.sessions(F,SS);else if(!EXT.sessions)if(SS.length){const row=el('div','rchips rsess');const b0=el('button',rs===null?'on':'','Everything');b0.onclick=()=>{rs=null;feed()};row.append(b0);const here=SS.findIndex(s=>s.id===HERE);SS.forEach((s,n)=>{if(n>=7&&n!==rs&&n!==here)return;const b=el('button',n===rs?'on':'',(n===here?'This session: ':'')+s.t+' · '+s.n);b.title=s.t;b.onclick=()=>{rs=n;feed()};row.append(b)});F.append(row)}
 {const tally={};D.forEach(d=>(d.renders||[]).forEach(r=>{const g=r.g||r.p;if(g)tally[g]=(tally[g]||0)+1}));const gs=Object.entries(tally).sort((a,b)=>b[1]-a[1]);
  if(gs.length>1){const row=el('div','rchips rsess');const b0=el('button',rg===null?'on':'','All projects');b0.onclick=()=>{rg=null;feed()};row.append(b0);gs.forEach(([g,n],k)=>{if(k>=10&&g!==rg)return;const b=el('button',g===rg?'on':'',`${g} ${n}`);b.onclick=()=>{rg=g;feed()};row.append(b)});F.append(row)}}
 if(!days.length){F.append(el('p','daysub',rs===null?'Nothing finished in this window.':'Nothing from this session yet. Pick Everything to see the day.'));return}
 let hid={},shown=0;
 days.forEach(([d,i],n)=>{const list=d.renders.filter(r=>mineR(r)&&(rk==='all'||r.k===rk)&&(!query||((r.g||'')+' '+(r.p||'')).toLowerCase().includes(query)));
  Object.entries(d.hid||{}).forEach(([k,v])=>hid[k]=(hid[k]||0)+v);if(!list.length)return;shown+=list.length;
  const sec=el('section','rday');sec.dataset.d=i;sec.append(el('h2',null,`${d.label}, ${d.date}`),el('small',null,`${list.length} ${list.length===1?'thing':'things'}`));
  const g=el('div','rgrid');list.forEach((r,k)=>g.append(rtile(list,k,i)));sec.append(g);F.append(sec)});
 const left=Object.entries(hid).filter(([,v])=>v).sort((a,b)=>b[1]-a[1]);
 if(left.length)F.append(el('p','rhid',`Left out: ${left.map(([k,v])=>`${v.toLocaleString('en-US')} ${k}`).join(', ')}.`));
 if(rkJump){const hit=D.findIndex(d=>d.date.toLowerCase()===rkJump.toLowerCase());rkJump=null;if(hit>=0)requestAnimationFrame(()=>F.querySelector(`[data-d="${hit}"]`)?.scrollIntoView())}}
VIEWS.renders=renders;
/* Making now: renders and generations as they happen. A tile grows in, shows the newest frame, and lands with one short zoom.
   Finished ones stay for a moment, then leave. Nothing here when nothing is being made. */
const MAKE={tiles:new Map(),gone:new Set(),soon:0};
const clockOf=s=>s<60?`${s}s`:s<3600?`${Math.floor(s/60)}m`:`${Math.floor(s/3600)}h ${Math.floor(s%3600/60)}m`;
async function making(){clearTimeout(MAKE.soon);let rows=null;
 if(DATA&&!DATA.showcase&&!DATA.remote&&document.visibilityState==='visible')try{const r=await fetch('jobs.json');if(r.ok)rows=await r.json()}catch{}
 if(rows)drawMaking(rows);MAKE.soon=setTimeout(making,rows&&rows.some(j=>j.state==='running')?700:3000)}
function drawMaking(rows){let box=document.getElementById('making');if(!box){if(!rows.length)return;box=el('div');box.id='making';box.setAttribute('aria-label','Making now');document.body.append(box)}
 const show=rows.filter(j=>!MAKE.gone.has(j.id)).slice(-6),keep=new Set(show.map(j=>j.id));
 for(const [id,t] of MAKE.tiles)if(!keep.has(id))leaveMaking(id,t);
 for(const j of show){let t=MAKE.tiles.get(j.id);if(!t){t=makingTile(j);MAKE.tiles.set(j.id,t);box.append(t.box);
   if(!calm)t.box.animate([{width:0,marginLeft:'-10px',opacity:0,transform:'translateY(14px) scale(.8)'},{width:'176px',marginLeft:0,opacity:1,transform:'none'}],{duration:250,easing:'cubic-bezier(.16,1,.3,1)'})}
  tellMaking(t,j)}}
function makingTile(j){const t={box:el('button','make'),shot:0,state:''};t.pic=el('div','mpic');t.name=el('b',null,j.label);t.sub=el('small');t.bar=el('i','mbar');const words=el('span','mwords');words.append(t.name,t.sub);t.box.append(t.pic,words,t.bar);
 t.box.onclick=()=>{const j=t.j;if(j.out){shownFiles=[{i:'job-'+j.id,n:j.out,t:'just made',v:j.v,k:j.v?'vid':'img'}];look(0,t.box)}else if(j.state!=='running'){MAKE.gone.add(j.id);leaveMaking(j.id,t)}};return t}
function leaveMaking(id,t){MAKE.tiles.delete(id);if(calm){t.box.remove();return}t.box.animate([{width:'176px',opacity:1},{width:0,marginLeft:'-10px',opacity:0,transform:'scale(.8)'}],{duration:200,easing:'ease-out'}).onfinish=()=>t.box.remove()}
// The next frame is decoded before it is shown, so the picture changes without a blink.
function frameMaking(t,src,then){const m=new Image;m.decoding='async';m.src=src;m.decode().then(()=>{const old=t.pic.lastChild;t.pic.append(m);if(old&&!calm)m.animate([{opacity:0},{opacity:1}],{duration:180}).onfinish=()=>old.remove();else old?.remove();then?.()}).catch(()=>then?.())}
function tellMaking(t,j){const was=t.state;t.j=j;t.state=j.state;t.box.className='make '+j.state+(j.progress===null?' unsure':'');t.box.title=[j.label,j.project,j.note].filter(Boolean).join('\n');
 const age=clockOf(Math.max(0,Math.round(Date.now()/1000-j.started))),pct=j.progress!==null&&j.state==='running'?Math.round(j.progress*100)+'%':'';
 t.sub.textContent=j.state==='running'?[j.tool,pct||age,!pct&&j.note].filter(Boolean).join(' · '):j.state==='done'?`${j.tool} · done`:j.state==='stalled'?`${j.tool} · quiet for 10 min`:`${j.tool} · stopped`;
 t.bar.style.transform=j.progress===null?'':`scaleX(${j.state==='done'?1:j.progress})`;
 if(j.state==='done'&&was!=='done'){const pow=()=>{if(calm)return;t.box.animate([{transform:'none',filter:'brightness(1)'},{transform:'scale(1.16)',filter:'brightness(1.35)',offset:.4},{transform:'none',filter:'brightness(1)'}],{duration:360,easing:'cubic-bezier(.3,0,.2,1)'})};
  if(j.out)frameMaking(t,`/m/job-${j.id}`,pow);else pow();setTimeout(()=>{MAKE.gone.add(j.id);if(MAKE.tiles.get(j.id)===t)leaveMaking(j.id,t)},45000);if(was)setTimeout(()=>window.fresh?.(),2500);return}
 if(j.shot&&j.shot!==t.shot&&j.state==='running'){t.shot=j.shot;frameMaking(t,`/f/shot-${j.id}?${j.shot}`)}}
document.addEventListener('visibilitychange',making);setTimeout(making,600);
