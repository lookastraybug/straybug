// All sounds are synthesized locally. No recordings, downloads, or autoplay.
export class InsectAudio {
  constructor(){this.context=null;this.master=null;this.voices=new Set();this.volume=.5;this.muted=false;this.noise=null;this.impulse=null}
  async unlock(){
    const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return false;
    try {
      if(!this.context){
        this.context=new Audio({latencyHint:'interactive'});const c=this.context;
        this.master=c.createGain();this.master.gain.value=this.volume*.35;
        const compressor=c.createDynamicsCompressor();compressor.threshold.value=-15;compressor.knee.value=12;compressor.ratio.value=5;
        this.master.connect(compressor);compressor.connect(c.destination);
        this.noise=c.createBuffer(1,c.sampleRate,c.sampleRate);const data=this.noise.getChannelData(0);let brown=0;for(let i=0;i<data.length;i++){brown=(brown+(Math.random()*2-1)*.045)/1.02;data[i]=brown*3.5}
        this.impulse=c.createBuffer(2,Math.floor(c.sampleRate*.7),c.sampleRate);for(let ch=0;ch<2;ch++){const d=this.impulse.getChannelData(ch);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,3)*.17}
        const reverb=c.createConvolver();reverb.buffer=this.impulse;const wet=c.createGain();wet.gain.value=.22;this.master.connect(reverb);reverb.connect(wet);wet.connect(compressor);
      }
      if(this.context.state==='suspended')await this.context.resume();return this.context.state==='running';
    }catch{return false}
  }
  setVolume(value){this.volume=value;this.master?.gain.setTargetAtTime(this.muted?0:value*.35,this.context.currentTime,.025)}
  setMuted(value){this.muted=value;this.setVolume(this.volume)}
  track(source,nodes,end){this.voices.add(source);source.onended=()=>{this.voices.delete(source);for(const n of nodes)try{n.disconnect()}catch{}};source.stop(end)}
  note(kind,pitch,when=this.context?.currentTime,velocity=1){
    const c=this.context;if(!c||c.state!=='running')return;
    const t=Math.max(when,c.currentTime),gain=c.createGain(),pan=c.createStereoPanner();pan.pan.value=Math.max(-.7,Math.min(.7,Math.log2(pitch/440)*.35));gain.connect(pan);pan.connect(this.master);
    if(kind==='cricket'){
      // A short train of pitched stridulation pulses, softened into a bell-like chirp.
      gain.gain.value=0;
      for(let i=0;i<3;i++){const at=t+i*.062;gain.gain.setValueAtTime(.0001,at);gain.gain.exponentialRampToValueAtTime(.17*velocity,at+.007);gain.gain.exponentialRampToValueAtTime(.0001,at+.05)}
      const carrier=c.createOscillator(),overtone=c.createOscillator(),mod=c.createGain();carrier.type='sine';carrier.frequency.setValueAtTime(pitch*3,t);carrier.frequency.exponentialRampToValueAtTime(pitch*2.94,t+.23);overtone.frequency.value=pitch*1.5;mod.gain.value=pitch*.25;overtone.connect(mod);mod.connect(carrier.frequency);carrier.connect(gain);carrier.start(t);overtone.start(t);this.track(carrier,[carrier,gain,pan],t+.25);this.track(overtone,[overtone,mod],t+.25);
    }else if(kind==='cicada'){
      const source=c.createOscillator(),filter=c.createBiquadFilter(),vibrato=c.createOscillator(),depth=c.createGain();source.type='sawtooth';source.frequency.value=pitch*2;filter.type='bandpass';filter.frequency.value=pitch*3;filter.Q.value=3;source.connect(filter);filter.connect(gain);
      gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(.1*velocity,t+.045);gain.gain.exponentialRampToValueAtTime(.0001,t+.43);vibrato.frequency.value=37;depth.gain.value=.035*velocity;vibrato.connect(depth);depth.connect(gain.gain);vibrato.start(t);source.start(t);this.track(source,[source,filter,gain,pan],t+.46);this.track(vibrato,[vibrato,depth],t+.44);
    }else{
      const source=c.createOscillator();source.type='sine';source.frequency.setValueAtTime(pitch*1.7,t);source.frequency.exponentialRampToValueAtTime(pitch*.5,t+.045);gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(.38*velocity,t+.003);gain.gain.exponentialRampToValueAtTime(.0001,t+.18);source.connect(gain);source.start(t);this.track(source,[source,gain,pan],t+.22);
      const noise=c.createBufferSource(),filter=c.createBiquadFilter(),ng=c.createGain();noise.buffer=this.noise;filter.type='highpass';filter.frequency.value=1900;ng.gain.setValueAtTime(.15*velocity,t);ng.gain.exponentialRampToValueAtTime(.0001,t+.045);noise.connect(filter);filter.connect(ng);ng.connect(this.master);noise.start(t);this.track(noise,[noise,filter,ng],t+.06);
    }
  }
  async tick(kind='beetle',pitch=280,velocity=.3){if(await this.unlock())this.note(kind,pitch,this.context.currentTime,velocity)}
  stop(){for(const source of this.voices)try{source.stop(this.context.currentTime+.015)}catch{}this.voices.clear()}
  dispose(){this.stop();this.context?.close().catch(()=>{})}
}
