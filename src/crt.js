import {CRTShader} from './vendor/CRTShader.js';
import {palette} from './visuals.js';

// Adapted from Matt Sephton's MIT-licensed Serenity Shader. The original and
// its license are retained in vendor/. The edge-preserving warp below keeps
// the viewport rectangular; it bends the picture, never the outer boundary.
let strength=.16;
export function screenPoint(event){
 const nx=event.clientX/innerWidth*2-1,ny=event.clientY/innerHeight*2-1,k=strength*.25;
 return{x:(nx+nx*ny*ny*k*(1-nx*nx)+1)*innerWidth/2,y:(ny+ny*nx*nx*k*(1-ny*ny)+1)*innerHeight/2};
}
export function screenCell(event,fallback,cells){if(!event.clientX&&!event.clientY)return fallback;const p=screenPoint(event);const target=document.elementFromPoint(p.x,p.y)?.closest('.note,.mine-cell');const i=cells.indexOf(target);return i<0?fallback:i}

export function mountCRT(world){
 const screen=world.parentElement,output=document.createElement('canvas');output.className='crt-output';output.setAttribute('aria-hidden','true');screen.append(output);
 const gl=output.getContext('webgl',{alpha:false,antialias:false,powerPreference:'low-power',preserveDrawingBuffer:false});
 if(!gl){output.remove();strength=0;return()=>{}}
 const compile=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s};
 const vertex='attribute vec2 position; varying vec2 vUv; void main(){vUv=position*.5+.5;gl_Position=vec4(position,0.,1.);}';
 let fragment=CRTShader.fragmentShader.replace('coords = coords * (1.0 + dist * curveAmount);','coords += coords * coords.yx * coords.yx * curveAmount * (1.0 - coords * coords);');
 fragment=fragment.replace('pixel.r += texture2D(tDiffuse, vec2(uv.x + shift, uv.y)).r * RGB_SHIFT_INTENSITY;','pixel.r = mix(pixel.r, texture2D(tDiffuse, vec2(uv.x + shift, uv.y)).r, 0.28);').replace('pixel.b += texture2D(tDiffuse, vec2(uv.x - shift, uv.y)).b * RGB_SHIFT_INTENSITY;','pixel.b = mix(pixel.b, texture2D(tDiffuse, vec2(uv.x - shift, uv.y)).b, 0.28);');
 // Visible aperture-grille triads: real RGB modulation after beam/bloom.
 fragment=fragment.replace('pixel.rgb *= lightingMask;',`pixel.rgb *= lightingMask;
   float triad = mod(floor(gl_FragCoord.x), 3.0);
   vec3 phosphor = triad < 1.0 ? vec3(1.08,0.58,0.58) : (triad < 2.0 ? vec3(0.58,1.08,0.58) : vec3(0.58,0.58,1.08));
   pixel.rgb *= mix(vec3(1.0), phosphor, 0.48);
 `);
 let program,vs,fs;
 try{vs=compile(gl.VERTEX_SHADER,vertex);fs=compile(gl.FRAGMENT_SHADER,fragment);program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))}catch(error){console.warn('CRT display unavailable; using the live interface.',error.message);output.remove();strength=0;return()=>{}}
 gl.useProgram(program);const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);const attr=gl.getAttribLocation(program,'position');gl.enableVertexAttribArray(attr);gl.vertexAttribPointer(attr,2,gl.FLOAT,false,0,0);
 const texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
 const uniforms=Object.fromEntries(Object.keys(CRTShader.uniforms).map(k=>[k,gl.getUniformLocation(program,k)]));
 gl.uniform1i(uniforms.tDiffuse,0);
 const values={scanlineIntensity:.43,brightness:1.38,contrast:1.07,saturation:1.12,bloomIntensity:.38,bloomThreshold:.36,rgbShift:.48,adaptiveIntensity:.2,vignetteStrength:.19,flickerStrength:0,yOffset:0};for(const[k,v]of Object.entries(values))gl.uniform1f(uniforms[k],v);
 const source=document.createElement('canvas'),ctx=source.getContext('2d',{alpha:false}),icons=new Map();let w=0,h=0,dpr=1,dirty=true,frame,last=0,dead=false;
 const makeDirty=()=>dirty=true;
 function resize(){w=innerWidth;h=innerHeight;dpr=Math.min(devicePixelRatio||1,1.5);output.width=source.width=Math.round(w*dpr);output.height=source.height=Math.round(h*dpr);gl.viewport(0,0,output.width,output.height);strength=w<600?.12:.16;gl.uniform1f(uniforms.curvature,strength);gl.uniform1f(uniforms.scanlineCount,h*.48);dirty=true}
 resize();window.addEventListener('resize',resize);
 function drawSvg(svg,x,y,width,height,color){
  const clone=svg.cloneNode(true);clone.setAttribute('xmlns','http://www.w3.org/2000/svg');clone.setAttribute('width',width);clone.setAttribute('height',height);let markup=new XMLSerializer().serializeToString(clone).replace(/currentColor/g,color);let cached=icons.get(markup);
  if(!cached){cached=new Image();cached.onload=makeDirty;cached.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(markup);icons.set(markup,cached)}if(cached.complete&&cached.naturalWidth)ctx.drawImage(cached,x,y,width,height);
 }
 function rect(element,style=getComputedStyle(element)){
  const r=element.getBoundingClientRect();if(!r.width||!r.height||style.display==='none'||style.visibility==='hidden')return null;const bg=style.backgroundColor;
  if(bg!=='rgba(0, 0, 0, 0)'&&bg!=='transparent'){ctx.fillStyle=bg;ctx.fillRect(r.x,r.y,r.width,r.height)}
  for(const side of['Top','Right','Bottom','Left']){const width=parseFloat(style['border'+side+'Width']);if(width>0&&style['border'+side+'Style']!=='none'){ctx.fillStyle=style['border'+side+'Color'];if(side==='Top')ctx.fillRect(r.x,r.y,r.width,width);if(side==='Bottom')ctx.fillRect(r.x,r.bottom-width,r.width,width);if(side==='Left')ctx.fillRect(r.x,r.y,width,r.height);if(side==='Right')ctx.fillRect(r.right-width,r.y,width,r.height)}}
  if(element.matches?.(':focus-visible')){ctx.strokeStyle=palette.ink;ctx.lineWidth=1;ctx.strokeRect(r.x+4,r.y+4,r.width-8,r.height-8)}return r;
 }
 function text(element,value=element.textContent){const r=element.getBoundingClientRect(),s=getComputedStyle(element);if(!r.width||!r.height||s.display==='none')return;ctx.fillStyle=s.color;ctx.font=`${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(value.trim(),r.x+r.width/2,r.y+r.height/2+.4)}
 function paintDOM(){
  // Native controls own layout, focus, events and accessibility. This small
  // raster pass only supplies their appearance as a texture to the shader.
  const buttons=world.querySelectorAll('button');
  for(const el of world.querySelectorAll('.mine-field,.music-field'))rect(el);
  for(const b of buttons){const s=getComputedStyle(b),r=rect(b,s);if(!r)continue;
   if(b.matches('.mine-cell:not(.open):not(.flag)')||b.matches('.note:not(.on)')){ctx.fillStyle='#4a5a3e';ctx.fillRect(r.x+r.width/2-1,r.y+r.height/2-1,2,2)}
   if(b.matches('.mine-cell')&&!b.querySelector('svg')&&b.textContent.trim())text(b);
  }
  for(const mark of world.querySelectorAll('.note-mark')){const s=getComputedStyle(mark),r=mark.getBoundingClientRect();if(!r.width)continue;ctx.globalAlpha=Number(s.opacity);ctx.fillStyle=s.backgroundColor;const scale=mark.closest('.beat')?.94:1,dx=r.width*(1-scale)/2,dy=r.height*(1-scale)/2;ctx.fillRect(r.x+dx,r.y+dy,r.width*scale,r.height*scale);ctx.globalAlpha=1}
  for(const el of world.querySelectorAll('.preset span,output,.music-ticks span'))text(el,el.value??el.textContent);
  for(const svg of world.querySelectorAll('button svg')){const s=getComputedStyle(svg),r=svg.getBoundingClientRect();if(r.width&&r.height&&s.display!=='none')drawSvg(svg,r.x,r.y,r.width,r.height,s.color)}
  for(const input of world.querySelectorAll('input[type=range]')){const r=input.getBoundingClientRect(),s=getComputedStyle(input);if(!r.width||s.display==='none')continue;ctx.fillStyle='#536343';ctx.fillRect(r.x,r.y+r.height/2,r.width,1);const t=(Number(input.value)-Number(input.min))/(Number(input.max)-Number(input.min));ctx.fillStyle=getComputedStyle(input.closest('.music')).getPropertyValue('--accent').trim();ctx.fillRect(r.x+t*(r.width-7),r.y+r.height/2-6,7,13)}
 }
 function render(now){if(dead)return;frame=requestAnimationFrame(render);if(document.hidden||now-last<30)return;const feeding=world.querySelector('.field-canvas');if(!feeding&&!dirty)return;last=now;dirty=false;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle=palette.paper;ctx.fillRect(0,0,w,h);ctx.fillStyle='#334331';for(let x=10;x<w;x+=20)for(let y=10;y<h;y+=20)ctx.fillRect(x,y,.7,.7);
  if(feeding)ctx.drawImage(feeding,0,0,w,h);else paintDOM();
  try{gl.bindTexture(gl.TEXTURE_2D,texture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);gl.uniform1f(uniforms.time,now*.001);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);if(!screen.classList.contains('gpu'))screen.classList.add('gpu')}catch(error){screen.classList.remove('gpu');output.style.display='none';strength=0;dead=true;console.warn('CRT display fell back to the native interface.',error.message)}
 }
 const observer=new MutationObserver(makeDirty);observer.observe(world,{subtree:true,attributes:true,childList:true,characterData:true});for(const name of['pointermove','pointerdown','pointerup','input','focusin','focusout'])world.addEventListener(name,makeDirty,{passive:true});frame=requestAnimationFrame(render);
 output.addEventListener('webglcontextlost',event=>{event.preventDefault();screen.classList.remove('gpu');output.style.display='none';strength=0;dead=true;cancelAnimationFrame(frame)});
 return()=>{dead=true;cancelAnimationFrame(frame);observer.disconnect();window.removeEventListener('resize',resize);gl.deleteTexture(texture);gl.deleteBuffer(buffer);gl.deleteProgram(program);gl.deleteShader(vs);gl.deleteShader(fs);output.remove();screen.classList.remove('gpu')};
}
