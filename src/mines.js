import {makeButton,icons,bugIcon,clamp} from './visuals.js';
import {InsectAudio} from './audio.js';
import {screenCell} from './crt.js';
export function mines(root){
 const wrap=document.createElement('section');wrap.className='experiment mines';wrap.setAttribute('aria-label','Insect Minesweeper');root.append(wrap);
 const toolbar=document.createElement('div');toolbar.className='toolbar';
 const stats=document.createElement('div');stats.className='mine-stats';const flagMode=makeButton('Flag mode',icons.flag+'<output aria-label="Insects remaining"></output>','icon-button flag-mode');flagMode.setAttribute('aria-pressed','false');stats.append(flagMode);const remaining=flagMode.querySelector('output');
 const reset=makeButton('Start a new game',bugIcon(),'icon-button mine-reset');const timer=document.createElement('output');timer.className='mine-time';timer.setAttribute('aria-label','Time elapsed');toolbar.append(stats,reset,timer);wrap.append(toolbar);
 const field=document.createElement('div');field.className='mine-field';field.setAttribute('role','group');field.setAttribute('aria-label','Minefield. Reveal squares. Right click, hold, or press F to mark an insect.');wrap.append(field);
 const audio=new InsectAudio();audio.volume=.3;
 let cols,rows,total,cells=[],board,opened,flags,started=false,ended=false,flagging=false,elapsed=0,interval,pressTimer,held=false,pressPoint;
 function neighbors(i){const x=i%cols,y=Math.floor(i/cols),list=[];for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const nx=x+dx,ny=y+dy;if((dx||dy)&&nx>=0&&nx<cols&&ny>=0&&ny<rows)list.push(ny*cols+nx)}return list}
 function clock(){timer.value=`${String(Math.floor(elapsed/60)).padStart(2,'0')}:${String(elapsed%60).padStart(2,'0')}`}
 function statsUpdate(){remaining.value=String(total-flags.size).padStart(3,'0')}
 function focusCell(index){cells.forEach(b=>b.tabIndex=-1);cells[index].tabIndex=0;cells[index].focus()}
 function fresh(){
  clearInterval(interval);clearTimeout(pressTimer);started=false;ended=false;elapsed=0;clock();flagging=false;flagMode.setAttribute('aria-pressed','false');reset.innerHTML=bugIcon();reset.setAttribute('aria-label','Start a new game');field.classList.remove('won');
  const mobile=innerWidth<600,target=mobile?34:44;cols=clamp(Math.floor((innerWidth-(mobile?32:48))/target),6,44);rows=clamp(Math.floor((innerHeight-(mobile?80:96))/target),5,30);const count=cols*rows;total=Math.max(5,Math.round(count*.12));
  board=Array(count).fill(0);opened=new Set();flags=new Set();cells=[];field.replaceChildren();field.style.gridTemplateColumns=`repeat(${cols},minmax(0,1fr))`;field.style.gridTemplateRows=`repeat(${rows},minmax(0,1fr))`;
  for(let i=0;i<count;i++){
   const b=makeButton(`Row ${Math.floor(i/cols)+1}, column ${i%cols+1}, covered`,'','mine-cell');b.tabIndex=i===Math.floor(rows/2)*cols+Math.floor(cols/2)?0:-1;field.append(b);cells.push(b);
   b.addEventListener('click',e=>{if(held){held=false;return}const index=screenCell(e,i,cells);if(e.shiftKey||flagging)flag(index);else reveal(index)});
   b.addEventListener('contextmenu',e=>{e.preventDefault();if(!held)flag(screenCell(e,i,cells))});
   b.addEventListener('pointerdown',e=>{held=false;pressPoint={x:e.clientX,y:e.clientY};if(e.pointerType==='touch')pressTimer=setTimeout(()=>{flag(screenCell(e,i,cells));held=true},400)});
   b.addEventListener('pointermove',e=>{if(pressPoint&&Math.hypot(e.clientX-pressPoint.x,e.clientY-pressPoint.y)>8)clearTimeout(pressTimer)});
   for(const name of['pointerup','pointerleave','pointercancel'])b.addEventListener(name,()=>clearTimeout(pressTimer));
   b.addEventListener('keydown',e=>{if(e.key.toLowerCase()==='f'){e.preventDefault();flag(i)}let n=i;if(e.key==='ArrowRight')n=Math.min(count-1,i+1);if(e.key==='ArrowLeft')n=Math.max(0,i-1);if(e.key==='ArrowDown')n=Math.min(count-1,i+cols);if(e.key==='ArrowUp')n=Math.max(0,i-cols);if(n!==i){e.preventDefault();focusCell(n)}});
   b.addEventListener('focus',()=>{cells.forEach(v=>v.tabIndex=-1);b.tabIndex=0});
  }statsUpdate();
 }
 function generate(first){const safe=new Set([first,...neighbors(first)]),pool=board.map((_,i)=>i).filter(i=>!safe.has(i));for(let i=pool.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]]}pool.slice(0,total).forEach(i=>board[i]=-1);board.forEach((v,i)=>{if(v!==-1)board[i]=neighbors(i).filter(j=>board[j]===-1).length});started=true;interval=setInterval(()=>{if(!document.hidden){elapsed=Math.min(5999,elapsed+1);clock()}},1000)}
 function paint(i,delay=0){const b=cells[i],n=board[i];b.className='mine-cell open reveal';b.dataset.n=n;b.style.animationDelay=`${delay}ms`;b.innerHTML=n===-1?bugIcon():String(n||'');b.setAttribute('aria-label',n===-1?`Insect, row ${Math.floor(i/cols)+1}, column ${i%cols+1}`:`${n||'Empty'}${n?' adjacent insects':''}, row ${Math.floor(i/cols)+1}, column ${i%cols+1}`)}
 function flag(i){if(ended||opened.has(i))return;if(flags.has(i))flags.delete(i);else if(flags.size<total)flags.add(i);const b=cells[i],on=flags.has(i);b.classList.toggle('flag',on);b.innerHTML=on?icons.flag:'';b.setAttribute('aria-label',`${on?'Flagged':'Covered'} square, row ${Math.floor(i/cols)+1}, column ${i%cols+1}`);statsUpdate();audio.tick('beetle',on?560:350,.15)}
 function reveal(i,quiet=false){
  if(ended||flags.has(i))return;if(!started)generate(i);
  if(opened.has(i)){if(board[i]>0&&neighbors(i).filter(j=>flags.has(j)).length===board[i])neighbors(i).filter(j=>!opened.has(j)&&!flags.has(j)).forEach(j=>reveal(j,true));return}
  if(board[i]===-1){ended=true;clearInterval(interval);reset.innerHTML=icons.reset;reset.setAttribute('aria-label','Game over. Start a new game');board.forEach((v,j)=>{if(v===-1)paint(j)});cells[i].classList.add('hit');audio.tick('cicada',190,.5);return}
  const queue=[i],origin={x:i%cols,y:Math.floor(i/cols)};while(queue.length){const j=queue.pop();if(opened.has(j)||flags.has(j))continue;opened.add(j);paint(j,Math.min(240,Math.hypot(j%cols-origin.x,Math.floor(j/cols)-origin.y)*17));if(board[j]===0)neighbors(j).forEach(k=>{if(!opened.has(k)&&board[k]!==-1)queue.push(k)})}
  if(!quiet)audio.tick('beetle',440+board[i]*55,.13);
  if(opened.size===board.length-total){ended=true;clearInterval(interval);field.classList.add('won');reset.innerHTML=icons.reset;reset.setAttribute('aria-label','You won. Start a new game');remaining.value='000';board.forEach((v,j)=>{if(v===-1){cells[j].classList.add('flag');cells[j].innerHTML=bugIcon();cells[j].setAttribute('aria-label','Safely found insect')}});audio.unlock().then(ok=>{if(ok)[440,554.37,659.25].forEach((p,k)=>audio.note('cricket',p,audio.context.currentTime+k*.12,.45))})}
 }
 flagMode.onclick=()=>{flagging=!flagging;flagMode.setAttribute('aria-pressed',String(flagging))};reset.onclick=fresh;const resize=()=>{if(!started)fresh()};window.addEventListener('resize',resize);fresh();
 return()=>{clearInterval(interval);clearTimeout(pressTimer);window.removeEventListener('resize',resize);audio.dispose()};
}
