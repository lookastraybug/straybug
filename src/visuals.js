export const palette = {paper:'#0a1012', ink:'#f0ebcf', sage:'#a3b486', moss:'#a6bd7c', line:'#344532', ochre:'#d3ae62', rust:'#bc886b'};
export const clamp = (v,lo,hi)=>Math.max(lo,Math.min(hi,v));
export const random = (a,b)=>a+Math.random()*(b-a);
export const TAU = Math.PI*2;
export const svg = (paths,view='0 0 24 24')=>`<svg viewBox="${view}" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true">${paths}</svg>`;
export const icons = {
 play:svg('<path d="M8 5l11 7-11 7z" fill="currentColor" stroke="none"/>'),
 pause:svg('<path d="M8 5v14M16 5v14" stroke-width="3"/>'),
 reset:svg('<path d="M5 8a8 8 0 1 1-1 7M5 3v6h6"/>'),
 flag:svg('<path d="M6 21V4m0 0h12l-3 4 3 4H6"/>'),
 volume:svg('<path d="M4 10h4l5-4v12l-5-4H4zm13-2c3 2 3 6 0 8m3-11c5 4 5 10 0 14"/>'),
 mute:svg('<path d="M4 10h4l5-4v12l-5-4H4zm13-1 6 6m0-6-6 6"/>'),
 erase:svg('<path d="m8 18-5-5 10-10 8 8-7 7H8zm-1-9 8 8M7 21h14"/>'),
};
export function bugIcon(kind='beetle') {
 if(kind==='cricket')return svg('<path d="m10 7-4-5m8 5 5-5M9 9l-6 5 5 6m7-11 6 5-5 6M10 13l-7-3m12 3 7-3M10 6h5v12h-5zM12 6v12"/>');
 if(kind==='cicada')return svg('<path d="M11 6 6 2m7 4 5-4M10 8C2 1-2 18 9 19l3-9m2-2c8-7 12 10 1 11l-3-9M10 6h4v15h-4zM4 10l4 6m12-6-4 6"/>');
 return svg('<path d="M8 7V4h8v3M7 9l-4-3m4 7H2m5 4-4 3m14-11 4-3m-4 7h5m-5 4 4 3M7 7h10v12H7zm5 1v10M9 3 7 1m8 2 2-2"/>');
}
export function makeButton(label,content,className='icon-button') {const b=document.createElement('button');b.type='button';b.className=className;b.setAttribute('aria-label',label);b.innerHTML=content;return b;}
// A tiny, deliberate pixel system: segmented silhouettes, articulated legs,
// separate wing cases, antennae, and three distinct shell patterns.
export function drawInsect(ctx, insect, now, options={}) {
 const {x=0,y=0,angle=0,size=1,kind=0,color=palette.ink,walking=1}=insect;
 const shadow=insect.shadow||'#426755',highlight=insect.highlight||'#ebffd1',bayer=[0,2,3,1];
 const phase=now*13+(insect.phase||0),unit=1.65*size;
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(unit,unit);
 const px=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h)};
 const seg=(x1,y1,x2,y2,c=palette.ink)=>{const d=Math.hypot(x2-x1,y2-y1);for(let i=0;i<=d;i+=.65){const t=i/(d||1);px(x1+(x2-x1)*t,y1+(y2-y1)*t,1,1,c)}};
 for(let i=0;i<3;i++)for(const side of [-1,1]){
   const sway=Math.sin(phase+i*2.1+(side===1?Math.PI:0))*2*walking;
   const sy=-4+i*5,ex=side*(10+(i===1?2:0)),ey=sy+(i-1)*3+sway;
   seg(side*5,sy,ex,ey);seg(ex,ey,ex+side*3,ey+3+(i-1)*2);
 }
 const shell=kind===1?['00111100','01111110','11111111','11111111','11111111','11111111','11111111','01111110','00111100']:['0011111100','0111111110','1111111111','1111111111','1111111111','1111111111','1111111111','1111111111','0111111110','0011111100'];
 shell.forEach((row,yy)=>[...row].forEach((v,xx)=>{
  if(v!=='1')return;const side=(xx-row.length/2)/(row.length/2),edge=Math.abs(side),threshold=bayer[(yy%2)*2+xx%2];let shade=color;
  if(edge>.75||yy>shell.length-2)shade=shadow;
  else if(edge>.45)shade=threshold<2?color:shadow;
  else if(side<0&&yy<6)shade=threshold===0?highlight:color;
  if(kind===1&&edge<.7&&yy>1&&yy<7)shade=xx%2?color:shadow;
  px(xx-row.length/2,yy-3,1,1,shade);
 }));
 seg(0,-3,0,kind===1?5:6,palette.paper);
 px(-4,-8,8,5,palette.ink);px(-3,-11,6,3,palette.ink);px(-2,-10,1,1,palette.paper);px(2,-10,1,1,palette.paper);
 if(kind===1){for(let i=0;i<3;i++)for(const side of[-1,1])seg(side*2,-1+i*2,side*3,-2+i*2,highlight)}
 else if(kind===2){px(-3,-1,2,2,palette.paper);px(2,2,2,2,palette.paper);px(-3,4,2,1,palette.paper)}
 else{seg(-3,-1,-3,4,highlight);seg(3,-1,3,4,highlight)}
 for(const side of[-1,1]){seg(side*2,-11,side*5,-15);seg(side*5,-15,side*7,-16+Math.sin(now*2+side)*.6)}
 if(options.halo){ctx.strokeStyle=color;ctx.lineWidth=.5;ctx.beginPath();ctx.arc(0,0,22,0,TAU);ctx.stroke()}
 ctx.restore();
}
export function registrationMarks(ctx,w,h){ctx.strokeStyle='#40523c';ctx.lineWidth=1;for(const x of[24,w-24])for(const y of[24,h-24]){ctx.beginPath();ctx.moveTo(x-3,y);ctx.lineTo(x+3,y);ctx.moveTo(x,y-3);ctx.lineTo(x,y+3);ctx.stroke()}}
