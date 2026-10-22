import {palette as P,clamp,random,TAU,drawInsect,registrationMarks} from './visuals.js';
import {InsectAudio} from './audio.js';
import {screenPoint} from './crt.js';
export function feeding(root){
 const canvas=document.createElement('canvas');canvas.className='field-canvas experiment';canvas.tabIndex=0;canvas.setAttribute('aria-label','An insect feeding field. Click or drag to scatter food. Space scatters food in the center.');root.append(canvas);
 const ctx=canvas.getContext('2d'),audio=new InsectAudio(),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let w=innerWidth,h=innerHeight,dpr=1,bugs=[],food=[],ripples=[],crumbs=[],last=performance.now(),frame,dead=false,down=false,lastFeed=0;
 let pointer={x:-1000,y:-1000};
 function resize(){const ow=w,oh=h;w=innerWidth;h=innerHeight;dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);bugs.forEach(b=>{b.x*=w/ow;b.y*=h/oh});food.forEach(f=>{f.x*=w/ow;f.y*=h/oh});const count=clamp(Math.round(w*h/92000),7,15);while(bugs.length<count){const i=bugs.length;bugs.push({x:random(w*.08,w*.92),y:random(h*.08,h*.92),angle:random(0,TAU),kind:i%3,size:random(.85,1.1)*(w<600?1.05:1.2),color:['#b9ea8b','#76d6da','#ef8b78','#b6a2e8','#e8bc63'][i%5],shadow:['#446c52','#315876','#723d61','#5e4e7b','#715033'][i%5],highlight:['#eaffc8','#d6f8e5','#ffddb0','#e2dcff','#fff0b5'][i%5],phase:random(0,10),speed:random(24,39),turn:random(-.25,.25),trail:[],target:null,eating:0})}bugs=bugs.slice(0,count)}resize();
 function feed(p,sound=true){if(p.x<12||p.x>w-12||p.y<12||p.y>h-12)return;const now=performance.now();if(now-lastFeed<90)return;lastFeed=now;
 const grains=Array.from({length:9},()=>({x:random(-11,11),y:random(-11,11),angle:Math.round(random(0,3))*Math.PI/2,alive:true}));food.push({x:p.x,y:p.y,grains,remaining:9,age:0});if(food.length>30)food.shift();ripples.push({x:p.x,y:p.y,age:0});if(sound)audio.tick('beetle',random(420,520),.12);
 }
 const pos=e=>screenPoint(e);
 const pointerDown=e=>{down=true;pointer=pos(e);canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);feed(pointer)};
 const pointerMove=e=>{pointer=pos(e);if(down)feed(pointer,false)};
 const pointerUp=()=>down=false;
 const key=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();feed({x:w/2,y:h/2})}};
 canvas.addEventListener('pointerdown',pointerDown);canvas.addEventListener('pointermove',pointerMove);canvas.addEventListener('pointerup',pointerUp);canvas.addEventListener('pointercancel',pointerUp);canvas.addEventListener('keydown',key);window.addEventListener('resize',resize);
 function simulate(dt,t){
  for(const b of bugs){
   let target=null,nearest=Infinity;for(const f of food){const d=Math.hypot(f.x-b.x,f.y-b.y);if(d<nearest){target=f;nearest=d}}b.target=target;
   let desired=b.angle+Math.sin(t*.8+b.phase)*.16;
   if(target)desired=Math.atan2(target.y-b.y,target.x-b.x)+Math.PI/2;
   else{const margin=65;if(b.x<margin||b.x>w-margin||b.y<margin||b.y>h-margin)desired=Math.atan2(h/2-b.y,w/2-b.x)+Math.PI/2}
   // Separation prevents the insects collapsing into a single overlapping sprite.
   let vx=Math.sin(desired),vy=-Math.cos(desired);
   for(const other of bugs){if(other===b)continue;const dx=b.x-other.x,dy=b.y-other.y,d=Math.hypot(dx,dy),min=25*(b.size+other.size);if(d<min&&d>.1){const force=(1-d/min)*1.6;vx+=dx/d*force;vy+=dy/d*force}}
   desired=Math.atan2(vy,vx)+Math.PI/2;const diff=Math.atan2(Math.sin(desired-b.angle),Math.cos(desired-b.angle));b.angle+=clamp(diff,-dt*2.9,dt*2.9);
   const eating=target&&nearest<25*b.size;b.eating=eating?b.eating+dt:0;
   const move=(!reduced||target)?1:0,speed=b.speed*(eating ? .08 : 1)*move;b.walking=eating ? .12 : 1;b.x+=Math.sin(b.angle)*speed*dt;b.y-=Math.cos(b.angle)*speed*dt;b.x=clamp(b.x,22,w-22);b.y=clamp(b.y,26,h-22);
   if(eating&&b.eating>.38){b.eating=0;const grain=target.grains.find(g=>g.alive);if(grain){grain.alive=false;target.remaining--;crumbs.push({x:target.x+grain.x,y:target.y+grain.y,age:0,angle:random(0,TAU)})}}
   if(!reduced&&speed>1){const end=b.trail.at(-1);if(!end||Math.hypot(end.x-b.x,end.y-b.y)>9){b.trail.push({x:b.x,y:b.y,age:0});if(b.trail.length>26)b.trail.shift()}}b.trail.forEach(p=>p.age+=dt);
  }
  food.forEach(f=>f.age+=dt);food=food.filter(f=>f.remaining>0&&f.age<180);ripples.forEach(r=>r.age+=dt);ripples=ripples.filter(r=>r.age<.7);crumbs.forEach(c=>c.age+=dt);crumbs=crumbs.filter(c=>c.age<.5);
 }
 function draw(now){if(dead)return;frame=requestAnimationFrame(draw);const dt=Math.min((now-last)/1000,.035);last=now;if(document.hidden)return;const t=now/1000;simulate(dt,t);ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);registrationMarks(ctx,w,h);
 for(const b of bugs){ctx.fillStyle='#718565';b.trail.forEach((p,i)=>{ctx.globalAlpha=Math.max(0,(1-p.age/12))*.32;if(i%2===0)ctx.fillRect(Math.round(p.x),Math.round(p.y),1,1)});ctx.globalAlpha=1}
 for(const f of food)for(const g of f.grains){if(!g.alive)continue;ctx.save();ctx.translate(Math.round(f.x+g.x),Math.round(f.y+g.y));ctx.rotate(g.angle);ctx.fillStyle=f.age<.18?'#e2bf75':P.ochre;ctx.fillRect(-1,-2,2,4);ctx.fillStyle='#efe2ad';ctx.fillRect(-1,-2,1,2);ctx.restore()}
 for(const r of ripples){ctx.globalAlpha=(1-r.age/.7)*.6;ctx.strokeStyle=P.ochre;ctx.lineWidth=.6;ctx.beginPath();ctx.arc(r.x,r.y,8+r.age*31,0,TAU);ctx.stroke()}ctx.globalAlpha=1;
 for(const c of crumbs){ctx.globalAlpha=1-c.age/.5;ctx.fillStyle=P.ochre;ctx.fillRect(c.x+Math.cos(c.angle)*c.age*22,c.y+Math.sin(c.angle)*c.age*22,1.5,1.5)}ctx.globalAlpha=1;
 bugs.forEach(b=>drawInsect(ctx,b,reduced?0:t));
 if(pointer.x>0&&!down){ctx.strokeStyle='#9aac80';ctx.lineWidth=.65;ctx.beginPath();ctx.moveTo(pointer.x-4,pointer.y);ctx.lineTo(pointer.x+4,pointer.y);ctx.moveTo(pointer.x,pointer.y-4);ctx.lineTo(pointer.x,pointer.y+4);ctx.stroke()}
 }frame=requestAnimationFrame(draw);
 const onVisibility=()=>{if(document.hidden)audio.stop();last=performance.now()};document.addEventListener('visibilitychange',onVisibility);
 return()=>{dead=true;cancelAnimationFrame(frame);window.removeEventListener('resize',resize);document.removeEventListener('visibilitychange',onVisibility);audio.dispose()};
}
