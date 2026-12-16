// Invented projects and drawn pictures. Nothing here comes from a real disk.
try{localStorage.getItem('x')}catch{const m={};Object.defineProperty(window,'localStorage',{value:new Proxy(m,{get:(t,k)=>k==='getItem'?x=>t[x]??null:k==='setItem'?(x,v)=>{t[x]=String(v)}:t[k]})})}
if(innerWidth<700)localStorage.mode='feed';
const ART={};
(()=>{
let seed=7;const rnd=()=>(seed=(seed*48271)%2147483647)/2147483647,int=(a,b)=>a+Math.floor(rnd()*(b-a+1)),pick=a=>a[int(0,a.length-1)];
const PALS=[['#0b0b0f','#ff3d81','#ffd23f','#3ddcff'],['#ffffff','#111111','#ff4f12','#2b59ff'],['#14213d','#fca311','#e5e5e5','#00b4d8'],['#101820','#00e08a','#fee715','#ff6f61'],['#2d00f7','#f20089','#ffffff','#ffbd00'],['#003049','#d62828','#f77f00','#eae2b7']];
const rect=(x,y,w,h,f,r=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"/>`,circ=(x,y,r,f)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
const DRAW={
 poster(p,t){return circ(int(110,310),int(90,150),int(60,110),p[1])+rect(0,int(180,220),420,200,p[2])+circ(int(60,360),int(200,260),int(24,60),p[3])+`<text x="24" y="270" font-family="system-ui" font-weight="900" font-size="46" fill="${p[0]}">${t}</text>`},
 sprites(p){let s='';for(let n=0;n<6;n++){const ox=30+(n%3)*130,oy=30+Math.floor(n/3)*135,c=p[1+n%3];for(let y=0;y<8;y++)for(let x=0;x<4;x++)if(rnd()>.42)s+=rect(ox+x*12,oy+y*12,12,12,c)+rect(ox+(7-x)*12,oy+y*12,12,12,c)}return s},
 screen(p){let s=rect(18,18,384,264,'#fff',14)+rect(18,18,384,34,p[1],14)+rect(36,70,110,194,p[2],8);for(let n=0;n<5;n++)s+=rect(162,70+n*40,int(120,222),26,n===1?p[3]:'#d9dce3',6);return s},
 chart(p){let s='';for(let n=0;n<10;n++){const h=int(30,230);s+=rect(28+n*37,270-h,26,h,p[1+n%3],5)}return s},
 timeline(p){let s=rect(0,0,420,150,p[2])+circ(210,75,40,p[0]);for(let r=0;r<4;r++){let x=14;while(x<400){const w=int(30,110);s+=rect(x,164+r*33,Math.min(w,406-x),26,p[1+(r+int(0,2))%3],5);x+=w+4}}return s+rect(int(100,320),156,3,140,'#ff2d2d')},
};
const PROJ=[['neon-ramen','A pixel noodle shop game.',['sprites','poster'],['add the late night menu','customers now queue','new broth animation']],
 ['neon-ramen-site','The page for neon-ramen.',['screen','poster'],['hero with the shop sign','press kit page']],
 ['tape-deck','A tiny video cutter.',['timeline','screen'],['ripple delete','waveforms under clips','export in the background']],
 ['gym-clips','Short training edits.',['poster','timeline'],['bigger captions','beat markers']],
 ['paycheck-lens','Reads a pay stub line by line.',['screen','chart'],['overtime by week','holiday pay rule']],
 ['orbit-notes','Notes that drift into groups.',['screen','chart'],['drag to link','search']],
 ['night-market','Posters for a pop-up.',['poster'],['second colourway','print sizes']]];
const NAMES=['Midnight','Open late','Side A','Round 2','Fresh','Level 4','Encore','Today only'];
const item=(kind,pal,name)=>{const i='a'+Object.keys(ART).length;ART[i]='data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="420" height="300" viewBox="0 0 420 300">${rect(0,0,420,300,pal[0])}${DRAW[kind](pal,pick(NAMES))}</svg>`);
 return {i,n:name,v:0,t:`${int(9,23)}:${String(int(0,59)).padStart(2,'0')}`}};
const days=[],now=new Date(),fmt=(d,o)=>d.toLocaleDateString('en-US',o);
for(let k=29;k>=0;k--){const d=new Date(now-k*864e5),projects=[];
 PROJ.forEach(([name,,kinds,commits],j)=>{if(rnd()>(k<2?.75:.42))return;const total=int(1,rnd()>.8?16:7),files=[];
  for(let n=0;n<total;n++)files.push(item(pick(kinds),PALS[(j+(rnd()>.8?1:0))%PALS.length],`${name}-${String(n+1).padStart(2,'0')}.png`));
  const log=commits.filter(()=>rnd()>.45);projects.push({name,total,commits:log.length,log,files,pages:[]})});
 projects.sort((a,b)=>b.total-a.total);
 days.push({label:k===0?'Today':k===1?'Yesterday':fmt(d,{weekday:'long'}),date:fmt(d,{month:'short',day:'numeric'}),projects})}
const info=Object.fromEntries(PROJ.map(([n,summary],j)=>[n,{summary,dir:'d'+j,links:n==='neon-ramen'?[{n:'neon-ramen-site',why:'same family'}]:n==='neon-ramen-site'?[{n:'neon-ramen',why:'same family'}]:[]}]));
const data={built:'a moment ago',days,info,showcase:true};
window.fetch=async()=>({ok:true,json:async()=>data,text:async()=>''});
})();
