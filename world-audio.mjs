// Physics-coupled procedural Web Audio foley synthesizer for v5 (inspired by OpenAI "Animating worlds"):
//  - Continuous alpine wind bed modulated by live 3D windSpeed (gentle whisper -> mountain breeze -> blizzard roar)
//  - Continuous ski-edge snow carving scrape driven by instantaneous 480 Hz skiSpeed & carveForce (0..8.5 s)
//  - Cozy cocoa-stall warm wooden hearth hum + gentle embers crackle (Scenes 9..12)
//  - Crunchy procedural snow footsteps locked to stride distance zero-crossings
// Zero external audio files, zero CPU cost when muted or headless (?sheet/?t).
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x))

export function createWorldFoley(){
 let ctx=null,bus=null,started=false,muted=false
 let windGain=null,windFilter=null
 let skiGain=null,skiFilter=null
 let hearthGain=null
 let lastEmDist=-1,lastBoyDist=-1,lastCrackleT=0
 let noiseBuf=null

 function init(audioCtx,sfxBus){
  if(started||!audioCtx||!sfxBus)return
  ctx=audioCtx;bus=sfxBus
  try{
   // Create 2.4s seamless looping pink-tinted noise buffer
   const sr=ctx.sampleRate,len=Math.floor(sr*2.4)
   noiseBuf=ctx.createBuffer(1,len,sr)
   const d=noiseBuf.getChannelData(0)
   let b0=0,b1=0,b2=0
   for(let i=0;i<len;i++){
    const w=Math.random()*2-1
    b0=.997*b0+w*.029;b1=.985*b1+w*.032;b2=.950*b2+w*.048
    d[i]=(b0+b1+b2+w*.06)*2.1
   }

   // 1. Alpine Wind Synth (looping noise -> resonant bandpass -> gain)
   const wSrc=ctx.createBufferSource();wSrc.buffer=noiseBuf;wSrc.loop=true
   windFilter=ctx.createBiquadFilter();windFilter.type='bandpass';windFilter.frequency.value=420;windFilter.Q.value=2.4
   windGain=ctx.createGain();windGain.gain.value=.0001
   wSrc.connect(windFilter);windFilter.connect(windGain);windGain.connect(bus)
   wSrc.start()

   // 2. Ski-Edge Snow Carve Scrape Synth (looping noise -> crisp high-mid bandpass -> gain)
   const sSrc=ctx.createBufferSource();sSrc.buffer=noiseBuf;sSrc.loop=true
   skiFilter=ctx.createBiquadFilter();skiFilter.type='bandpass';skiFilter.frequency.value=1650;skiFilter.Q.value=1.5
   skiGain=ctx.createGain();skiGain.gain.value=.0001
   sSrc.connect(skiFilter);skiFilter.connect(skiGain);skiGain.connect(bus)
   sSrc.start()

   // 3. Cozy Cocoa Stall Hearth Warmth (soft lowpass murmur -> gain)
   const hSrc=ctx.createBufferSource();hSrc.buffer=noiseBuf;hSrc.loop=true
   const hFilter=ctx.createBiquadFilter();hFilter.type='lowpass';hFilter.frequency.value=210
   hearthGain=ctx.createGain();hearthGain.gain.value=.0001
   hSrc.connect(hFilter);hFilter.connect(hearthGain);hearthGain.connect(bus)
   hSrc.start()

   started=true
  }catch{}
 }

 function crunchStep(vol=.042){
  if(!ctx||!noiseBuf||!bus||muted||ctx.state!=='running')return
  const t0=ctx.currentTime+.003
  const src=ctx.createBufferSource();src.buffer=noiseBuf
  const f=ctx.createBiquadFilter();f.type='bandpass';f.frequency.setValueAtTime(1150+Math.random()*420,t0);f.Q.value=1.2
  const g=ctx.createGain()
  g.gain.setValueAtTime(.0001,t0)
  g.gain.linearRampToValueAtTime(vol,t0+.018)
  g.gain.exponentialRampToValueAtTime(.0001,t0+.11)
  src.connect(f);f.connect(g);g.connect(bus)
  src.start(t0,Math.random()*1.5,.13)
 }

 function emberPop(){
  if(!ctx||!noiseBuf||!bus||muted||ctx.state!=='running')return
  const t0=ctx.currentTime+.005
  const src=ctx.createBufferSource();src.buffer=noiseBuf
  const f=ctx.createBiquadFilter();f.type='highpass';f.frequency.value=3200
  const g=ctx.createGain()
  g.gain.setValueAtTime(.014+Math.random()*.012,t0)
  g.gain.exponentialRampToValueAtTime(.0001,t0+.032)
  src.connect(f);f.connect(g);g.connect(bus)
  src.start(t0,Math.random()*1.8,.04)
 }

 function update({t,tb,paused,isMuted,telemetry,emDist=0,boyDist=0}){
  muted=!!isMuted
  if(!started||!ctx||ctx.state!=='running')return
  const now=ctx.currentTime
  if(paused||muted){
   windGain.gain.setTargetAtTime(.0001,now,.12)
   skiGain.gain.setTargetAtTime(.0001,now,.08)
   hearthGain.gain.setTargetAtTime(.0001,now,.15)
   return
  }
  const wSpd=telemetry?.windSpeed??0
  const inCafe=!!telemetry?.inCafe
  const skiSpd=telemetry?.skiSpeed??0
  const carve=telemetry?.carveForce??0

  // Modulate wind frequency & gain smoothly from real 3D wind velocity
  const wTarget=clamp(wSpd*.017,0,.11)*(inCafe?.18:1)
  windGain.gain.setTargetAtTime(Math.max(.0001,wTarget),now,.18)
  windFilter.frequency.setTargetAtTime(290+clamp(wSpd,0,5)*165,now,.18)

  // Modulate ski-edge snow carving scrape from real 480 Hz ski speed + lateral carve load
  const skiTarget=(t<8.45&&skiSpd>.08)?clamp((skiSpd/2.5)*(.022+.048*carve),0,.085):0
  skiGain.gain.setTargetAtTime(Math.max(.0001,skiTarget),now,.06)
  skiFilter.frequency.setTargetAtTime(1250+carve*1450+skiSpd*180,now,.06)

  // Cozy cocoa stall hearth warmth + occasional delicate ember crackle
  const hTarget=inCafe?.038:0
  hearthGain.gain.setTargetAtTime(Math.max(.0001,hTarget),now,.25)
  if(inCafe&&now-lastCrackleT>.55&&Math.random()<.08){emberPop();lastCrackleT=now}

  // Footstep snow crunches locked to physical stride distance (every 0.24 m step)
  const strideLen=.24
  if(!inCafe&&t>8.5){
   if(lastEmDist>=0&&emDist>lastEmDist&&emDist-lastEmDist<.45){
    if(Math.floor(emDist/strideLen)>Math.floor(lastEmDist/strideLen))crunchStep(.036)
   }
   if(lastBoyDist>=0&&boyDist>lastBoyDist&&boyDist-lastBoyDist<.45){
    if(Math.floor(boyDist/strideLen)>Math.floor(lastBoyDist/strideLen))crunchStep(.038)
   }
  }
  lastEmDist=emDist;lastBoyDist=boyDist
 }

 return {init,update}
}
