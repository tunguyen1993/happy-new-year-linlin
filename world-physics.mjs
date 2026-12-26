// Code-driven 3D world physics engine for v5 (inspired by OpenAI "Animating worlds" + Claude Opus 5.5 audit fixes):
//  1) Coherent 3D turbulent alpine wind field (drives hair, scarf, trees, snow & foley audio simultaneously)
//  2) 3 independent 240 Hz 6-node Verlet strand chains for Em's LongHair (Left / Back / Right) + 1 chain for Anh's Scarf Tail:
//     - Driven by TRUE time-varying Head angular velocity & angular acceleration (tangential whip + centrifugal radial splay ω²·r)
//     - Deterministic time-varying 0.50 s warm-up so scrubbed frames & ?sheet screenshots match live momentum 100%
//     - Scalp-locked unfurl scalar (0->1) during helmet removal (zero crown squash, zero wig rotation!)
//     - 3 Head-local body collision spheres (Chest, Arm_L, Arm_R) so hair glides smoothly over shoulders & never clips jacket!
//  3) 480 Hz terrain-contact ski suspension & spring-damped camera rig solver (0..8.5 s carve + landing impulses)
import * as T from 'three'

const V=(...a)=>new T.Vector3(...a)
const Q=()=>new T.Quaternion()
const sin=Math.sin,cos=Math.cos,PI=Math.PI
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x))
const ss=(t,a,b)=>{const x=clamp((t-a)/(b-a));return x*x*(3-2*x)}

// Analytical 2D value noise matching story-world.mjs snowfield terrain so 480 Hz ski suspension samples true snow drifts
function h21(x,y){const s=sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)}
function vn(x,y){
 const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy
 const u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy)
 const a=h21(ix,iy),b=h21(ix+1,iy),c=h21(ix,iy+1),d=h21(ix+1,iy+1)
 return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v
}
function snowHeight(x,z){
 return .30*(.5*vn(x*.55,z*.55)+.25*vn(x*1.12+17.1,z*1.12+17.1))+.07*vn(x*2.1,z*2.1)+.008*vn(x*14,z*14)
}

// Coherent 3D alpine wind vector (m/s) at world position p and time t
export function sampleWind(x,y,z,t,strength=1,dirAngle=.38){
 const gust=.68+.46*sin(t*.85+x*.22)+.30*sin(t*2.15-z*.35+1.4)+.16*cos(t*4.3+x*.7-y*.4)
 const mag=Math.max(0,strength*gust)
 const curl=.24*sin(t*1.7+y*2.4+z*.8)
 const a=dirAngle+curl
 return V(cos(a)*mag,(.10*sin(t*2.9+x*1.5)+.06*cos(t*1.3-z*.9))*mag,sin(a)*mag*.65)
}

// 6-node Verlet chain with distance constraints, wind drag, dt-invariant damping & delta-gravity Hooke stiffness
class VerletChain{
 constructor(restDirs,segLen,{dampRate=4.6,springK=88,grav=2.2,drag=4.4,maxDisp=.125}={}){
  this.n=restDirs.length
  this.rest=restDirs.map(d=>d.clone().normalize())
  this.restDown=V(0,-1,0)
  this.segLen=segLen
  this.dampRate=dampRate
  this.springK=springK
  this.grav=grav
  this.drag=drag
  this.maxDisp=maxDisp
  this.pos=Array.from({length:this.n},(_,i)=>this.restPos(i))
  this.prev=this.pos.map(p=>p.clone())
  this.disp=Array.from({length:this.n},()=>V())
 }
 restPos(i){
  const p=V()
  for(let k=1;k<=i;k++)p.addScaledVector(this.rest[k],this.segLen)
  return p
 }
 reset(){
  for(let i=0;i<this.n;i++){this.pos[i].copy(this.restPos(i));this.prev[i].copy(this.pos[i]);this.disp[i].set(0,0,0)}
 }
 subStep(dt,localWind,localAccel,localGrav,turbT,phaseOffset=0,colliders=null,rootOffset=null,iters=3){
  const dt2=dt*dt,damp=Math.exp(-this.dampRate*dt),wMag=localWind.length()
  const dgX=localGrav.x-this.restDown.x,dgY=localGrav.y-this.restDown.y,dgZ=localGrav.z-this.restDown.z
  this.pos[0].set(0,0,0);this.prev[0].set(0,0,0)
  for(let i=1;i<this.n;i++){
   const p=this.pos[i],pr=this.prev[i],rp=this.restPos(i)
   const vx=(p.x-pr.x)*damp,vy=(p.y-pr.y)*damp,vz=(p.z-pr.z)*damp
   pr.copy(p)
   const u=i/(this.n-1)
   const kNode=this.springK*(1.32-.56*u)
   const dragU=this.drag*(.42+.98*u)
   const wv=sin(turbT*8.4-i*1.2+phaseOffset)*.58+cos(turbT*13.1-i*1.7+phaseOffset)*.32
   const flt=u*u*wMag*this.drag*.32
   const fx=(rp.x-p.x)*kNode+localWind.x*dragU+localAccel.x*(1.35+1.85*u)+dgX*this.grav+wv*flt
   const fy=(rp.y-p.y)*kNode+localWind.y*dragU+localAccel.y*(1.35+1.85*u)+dgY*this.grav+cos(turbT*7.1-i*1.3+phaseOffset)*flt*.42
   const fz=(rp.z-p.z)*kNode+localWind.z*dragU+localAccel.z*(1.35+1.85*u)+dgZ*this.grav-wv*flt*.70
   p.x+=vx+fx*dt2;p.y+=vy+fy*dt2;p.z+=vz+fz*dt2
  }
  for(let iter=0;iter<iters;iter++){
   this.pos[0].set(0,0,0)
   for(let i=1;i<this.n;i++){
    const a=this.pos[i-1],b=this.pos[i]
    const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z
    const dist=Math.hypot(dx,dy,dz)||1e-5
    const diff=(dist-this.segLen)/dist
    if(i===1){b.x-=dx*diff;b.y-=dy*diff;b.z-=dz*diff}
    else{const w1=.28,w2=.72;a.x+=dx*diff*w1;a.y+=dy*diff*w1;a.z+=dz*diff*w1;b.x-=dx*diff*w2;b.y-=dy*diff*w2;b.z-=dz*diff*w2}
   }
   // Soft CPU collision push-out against Head-local chest & shoulder spheres
   if(colliders&&rootOffset){
    for(let i=2;i<this.n;i++){
     const p=this.pos[i]
     const hx=p.x+rootOffset.x,hy=p.y+rootOffset.y,hz=p.z+rootOffset.z
     for(let c=0;c<3;c++){
      const col=colliders[c];if(col.w<=.001)continue
      const dx=hx-col.x,dy=hy-col.y,dz=hz-col.z
      const d=Math.hypot(dx,dy,dz)
      if(d<col.w&&d>1e-5){
       const push=(col.w-d)/d
       p.x+=dx*push*.85;p.y+=dy*push*.35;p.z+=dz*push*.85
      }
     }
    }
   }
  }
  for(let i=0;i<this.n;i++){
   const rp=this.restPos(i),d=this.disp[i].copy(this.pos[i]).sub(rp)
   const len=d.length()
   if(len>this.maxDisp)d.multiplyScalar(this.maxDisp/len)
  }
 }
}

export function createWorldPhysics({height=snowHeight,isMob=false}={}){
 // 3 independent 6-node Hair strand chains (Left cheek/side, Back cascade, Right cheek/side — natural clump lag & centrifugal fan!)
 const hairL=new VerletChain(
  [V(.08,-1,-.06),V(.06,-1,-.08),V(.04,-1,-.10),V(.02,-1,-.10),V(0,-1,-.08),V(0,-1,-.06)],
  .098,{dampRate:4.9,springK:96,grav:2.0,drag:4.2,maxDisp:.115}
 )
 const hairB=new VerletChain(
  [V(0,-1,-.10),V(0,-1,-.14),V(0,-1,-.16),V(0,-1,-.16),V(0,-1,-.12),V(0,-1,-.08)],
  .108,{dampRate:4.3,springK:76,grav:2.3,drag:4.8,maxDisp:.135}
 )
 const hairR=new VerletChain(
  [V(-.08,-1,-.06),V(-.06,-1,-.08),V(-.04,-1,-.10),V(-.02,-1,-.10),V(0,-1,-.08),V(0,-1,-.06)],
  .098,{dampRate:4.9,springK:96,grav:2.0,drag:4.2,maxDisp:.115}
 )
 // 6-node Scarf Tail ribbon (extends along -X, slightly down -Y & back -Z in Chest-local space)
 const scarfChain=new VerletChain(
  [V(-1,0,0),V(-.92,-.26,-.24),V(-.90,-.30,-.26),V(-.88,-.32,-.24),V(-.90,-.28,-.22),V(-.92,-.24,-.20)],
  .076,{dampRate:3.8,springK:54,grav:1.6,drag:7.2,maxDisp:.19}
 )

 // GPU uniforms shared directly with anime-look.mjs shaders
 const uniforms={
  uHairL:{value:Array.from({length:6},()=>V())},
  uHairB:{value:Array.from({length:6},()=>V())},
  uHairR:{value:Array.from({length:6},()=>V())},
  uHairCol:{value:[new T.Vector4(0,-.26,0,.20),new T.Vector4(.20,-.18,0,.135),new T.Vector4(-.20,-.18,0,.135)]},
  uHairState:{value:new T.Vector4(1,0,0,1)}, // x=unfurl(0..1), y=centrifugalSplay, z=shakeEnergy, w=enabled
  uScarfDisp:{value:Array.from({length:6},()=>V())},
  uHairWave:{value:new T.Vector4(0,0,0,1)},
  uScarfWave:{value:new T.Vector4(0,0,0,1)},
  uWindVec:{value:V(0,0,0)}
 }

 let lastClock=-999,lastAnimT=-999
 const prevChestPos=V(),prevChestVel=V()
 const tmpP=V(),tmpQ=Q(),tmpInvQ=Q(),tmpW=V(),tmpAcc=V(),tmpG=V()
 const tmpAccL=V(),tmpAccB=V(),tmpAccR=V(),tmpColW=V()
 const rootOffL=V(.23,.18,-.04),rootOffB=V(0,.18,-.22),rootOffR=V(-.23,.18,-.04)

 let camSprY=0,camSprVY=0,camSprR=0,camSprVR=0

 // 2nd-Order Spring-Damper secondary body follow-through (gives real Pixar weight & recoil on ski carve, crash, hops & stops!)
 function makeSpring2(wn=14,zeta=0.46){
  let y=0,vy=0
  return {
   reset(){y=0;vy=0},
   step(dt,drive){
    const acc=(drive-y)*wn*wn-2*zeta*wn*vy
    vy+=acc*dt;y+=vy*dt
    return y
   },
   get val(){return y}
  }
 }
 const emSprPitch=makeSpring2(15,0.44),emSprRoll=makeSpring2(13,0.48),emSprHead=makeSpring2(12,0.42)
 const boySprPitch=makeSpring2(14,0.46),boySprRoll=makeSpring2(12,0.50)

 const telemetry={
  hzCloth:240,hzSki:480,windSpeed:0,windDir:.38,
  hairTipCm:0,scarfTipCm:0,
  skiSpeed:0,carveForce:0,skiBumpMm:0,
  camOffsetY:0,camRoll:0,
  inCafe:false,inMountain:false
 }

 function storyWindStrength(t,tb){
  if(tb>=60.2&&tb<=87.8)return .08
  if(t<8.5)return 1.85*(1-ss(t,7.1,8.5))+.45
  if(tb>=119.5&&tb<=139.0)return 1.35
  if(tb>=97.0&&tb<119.5)return .85
  return .58
 }

 // Compute Em's TRUE time-varying Head inertial forcing (linear + tangential angular + centrifugal ω²·r) directly from emAt(tk)!
 // Works identically in real-time AND inside 240Hz warm-up -> zero mismatched oscillators, 100% accurate scrubbed frames!
 function computeHairForcingAt(tk,sampleEmPose,outL,outB,outR){
  outL.set(0,0,0);outB.set(0,0,0);outR.set(0,0,0)
  if(!sampleEmPose)return {splay:0,shake:0}
  const h=.035
  const p0=sampleEmPose(Math.max(0,tk-h))
  const p1=sampleEmPose(tk)
  const p2=sampleEmPose(tk+h)
  if(!p0||!p1||!p2)return {splay:0,shake:0}

  // Head total yaw (body yaw + spine.y + head.y) and roll (tilt.z + spine.z + head.z) + vertical body position
  const yawOf=p=>(p.yaw?.[0]||0)+(p.spine?.[1]||0)+(p.head?.[1]||0)
  const rollOf=p=>(p.tilt?.[2]||0)+(p.spine?.[2]||0)+(p.head?.[2]||0)
  const yOf=p=>(p.at?.[1]||0)+(p.hips?.[1]||0)
  const xOf=p=>(p.at?.[0]||0)+(p.hips?.[0]||0)

  const y0=yawOf(p0),y1=yawOf(p1),y2=yawOf(p2)
  const r0=rollOf(p0),r1=rollOf(p1),r2=rollOf(p2)
  const wYaw=(y2-y0)/(2*h),aYaw=clamp((y2-2*y1+y0)/(h*h),-24,24)
  const wRoll=(r2-r0)/(2*h),aRoll=clamp((r2-2*r1+r0)/(h*h),-20,20)
  const aLinY=clamp((yOf(p2)-2*yOf(p1)+yOf(p0))/(h*h),-14,14)
  const aLinX=clamp((xOf(p2)-2*xOf(p1)+xOf(p0))/(h*h),-14,14)

  // Gravity-drop cascade bounce right as hair finishes unfurling from under the helmet (17.24..17.90 s)
  const dropBounce=(tk>17.24&&tk<18.10)?-Math.exp(-Math.pow((tk-17.62)/.16,2))*2.4+Math.exp(-Math.pow((tk-17.85)/.14,2))*1.2:0

  // Centrifugal outward splay ω²·r (fans hair tips gracefully outward during brisk head-shake!)
  const w2=Math.min(18,wYaw*wYaw+wRoll*wRoll*1.2)
  const centF=w2*.34
  // Tangential angular inertia -α × r (hair lags behind the head's turn, creating authentic follow-through whip!)
  // Left lock (r ≈ +0.23, -0.25, -0.04)
  outL.set(
   -aLinX*.55+aRoll*.42+centF*.95,
   -aLinY*.78+dropBounce+centF*.22,
   +aYaw*.32-centF*.28
  )
  // Back cascade (r ≈ 0, -0.30, -0.24): swings strongly sideways opposite to head yaw acceleration!
  outB.set(
   -aLinX*.55-aYaw*.48+aRoll*.46,
   -aLinY*.86+dropBounce+centF*.32,
   -centF*1.15
  )
  // Right lock (r ≈ -0.23, -0.25, -0.04)
  outR.set(
   -aLinX*.55+aRoll*.42-centF*.95,
   -aLinY*.78+dropBounce+centF*.22,
   -aYaw*.32-centF*.28
  )
  return {splay:clamp(w2/14,0,1),shake:clamp((Math.abs(wYaw)+Math.abs(wRoll))/4.5,0,1)}
 }

 // 480 Hz sub-stepped ski suspension + terrain chatter + spring-damped camera rig
 function solveSkiAndCamera(t,tb,scroll,heading,turnVal,windMult=1){
  const BRAKE=7.1,STOP=2.0,SPEED=2.5
  const speed=t<BRAKE?SPEED:SPEED*Math.pow(1-clamp((t-BRAKE)/STOP),2)
  const skiOn=t<8.55
  let bumpAvg=0,rollAvg=0
  if(skiOn&&speed>.02){
   const N=8,subDt=1/480,sideX=heading.y,sideZ=-heading.x
   for(let k=0;k<N;k++){
    const sk=Math.max(0,scroll-speed*(N-1-k)*subDt)
    const cx=heading.x*sk,cz=heading.y*sk
    const hL=height(cx+sideX*.12,cz+sideZ*.12)
    const hR=height(cx-sideX*.12,cz-sideZ*.12)
    const hF=height(cx+heading.x*.28,cz+heading.y*.28)
    bumpAvg+=(hL+hR)*.5-hF;rollAvg+=(hL-hR)
   }
   bumpAvg/=N;rollAvg/=N
  }
  const carve=skiOn?Math.abs(turnVal)*clamp(speed/SPEED):0
  const crashImp=t>8.18&&t<9.05?Math.exp(-5.5*(t-8.18))*sin((t-8.18)*34)*.028:0
  const hitImp=t>23.82&&t<24.35?Math.exp(-9.0*(t-23.82))*sin((t-23.82)*42)*.012:0
  const skiChatter=skiOn?bumpAvg*.095*(speed/SPEED):0
  const windBuffet=Math.max(0,windMult-1.4)*.005*sin(t*11.3)*cos(t*4.7)

  const targetY=skiChatter+crashImp+hitImp+windBuffet
  const targetR=(skiOn?rollAvg*.18*(speed/SPEED)-turnVal*.016*(speed/SPEED):0)+Math.max(0,windMult-1.5)*.006*sin(t*7.1)
  const kS=120,dS=16,dt=1/60
  camSprVY+=((targetY-camSprY)*kS-camSprVY*dS)*dt;camSprY+=camSprVY*dt
  camSprVR+=((targetR-camSprR)*kS-camSprVR*dS)*dt;camSprR+=camSprVR*dt
  const outY=Math.abs(t-lastClock)>.25?targetY:camSprY
  const outR=Math.abs(t-lastClock)>.25?targetR:camSprR

  telemetry.skiSpeed=speed;telemetry.carveForce=carve
  telemetry.skiBumpMm=Math.abs(bumpAvg)*1000
  telemetry.camOffsetY=outY;telemetry.camRoll=outR
  return {camOffsetY:outY,camRoll:outR,skiSpeed:speed,carveForce:carve}
 }

 function update({t,tb,animT,girl,boy,scroll,heading,turnVal,override,sampleEmPose=null,sampleBoyPose=null,hairUnfurl=1}){
  const windMult=override?.windMult??1.0
  const windDir=override?.windDir??.38
  const enabled=override?.physicsEnabled!==false
  const baseStrength=storyWindStrength(t,tb)
  const effectiveWind=enabled?baseStrength*windMult:0
  const inCafe=tb>=60.2&&tb<=87.8&&!(override?.windMult>1.6)
  const finalWind=inCafe?Math.min(effectiveWind,.09):effectiveWind
  const worldWind=sampleWind(0,1.0,0,animT,finalWind,windDir)
  uniforms.uWindVec.value.copy(worldWind)
  telemetry.windSpeed=worldWind.length()
  telemetry.windDir=windDir;telemetry.inCafe=inCafe;telemetry.inMountain=tb>=119.5&&tb<=139.0

  const skiRes=solveSkiAndCamera(t,tb,scroll,heading,turnVal,windMult)

  const dtWall=animT-lastAnimT
  const jumped=Math.abs(t-lastClock)>.22||dtWall<=0||dtWall>.80
  const subDt=isMob?(1/120):(1/240)
  const maxSteps=isMob?6:16
  const iters=isMob?2:3

  // 1. Update 3 Head-local body collision spheres (Chest, Arm_L, Arm_R) so Em's hair glides OVER shoulders & jacket!
  if(girl?.bones?.Head){
   const Hbone=girl.bones.Head
   Hbone.updateWorldMatrix(true,false)
   Hbone.getWorldPosition(tmpP);Hbone.getWorldQuaternion(tmpQ);tmpInvQ.copy(tmpQ).invert()
   const setCol=(idx,bone,offY,offZ,rad)=>{
    if(!bone)return
    bone.getWorldPosition(tmpColW)
    tmpColW.y+=offY;tmpColW.z+=offZ
    tmpColW.sub(tmpP).applyQuaternion(tmpInvQ)
    uniforms.uHairCol.value[idx].set(tmpColW.x,tmpColW.y,tmpColW.z,rad)
   }
   setCol(0,girl.bones.Chest,-.05,-.02,.205)
   setCol(1,girl.bones.Arm_L,-.02,0,.135)
   setCol(2,girl.bones.Arm_R,-.02,0,.135)

   const localWind=tmpW.copy(worldWind).applyQuaternion(tmpInvQ)
   const localGrav=tmpG.set(0,-1,0).applyQuaternion(tmpInvQ)
   let splay=0,shake=0

   if(!enabled){
    hairL.reset();hairB.reset();hairR.reset()
   }else if(jumped){
    // Deterministic 0.50s warm-up evaluating TRUE time-varying head motion sampleEmPose(tk) every 4 sub-steps (fixes A6!)
    hairL.reset();hairB.reset();hairR.reset()
    const steps=isMob?48:120
    const wDt=isMob?(1/120):(1/240)
    for(let k=0;k<steps;k++){
     const tk=Math.max(0,t-(steps-1-k)*wDt)
     const atk=animT-(steps-1-k)*wDt
     if(k%4===0){
      const res=computeHairForcingAt(tk,sampleEmPose,tmpAccL,tmpAccB,tmpAccR)
      splay=res.splay;shake=res.shake
     }
     const wk=sampleWind(tmpP.x,tmpP.y,tmpP.z,atk,finalWind,windDir).applyQuaternion(tmpInvQ)
     hairL.subStep(wDt,wk,tmpAccL,localGrav,atk,.3,uniforms.uHairCol.value,rootOffL,iters)
     hairB.subStep(wDt,wk,tmpAccB,localGrav,atk,1.1,uniforms.uHairCol.value,rootOffB,iters)
     hairR.subStep(wDt,wk,tmpAccR,localGrav,atk,2.0,uniforms.uHairCol.value,rootOffR,iters)
    }
   }else{
    const steps=Math.max(1,Math.min(maxSteps,Math.round(dtWall/subDt)))
    const res=computeHairForcingAt(t,sampleEmPose,tmpAccL,tmpAccB,tmpAccR)
    splay=res.splay;shake=res.shake
    for(let k=0;k<steps;k++){
     const atk=animT+k*subDt
     hairL.subStep(subDt,localWind,tmpAccL,localGrav,atk,.3,uniforms.uHairCol.value,rootOffL,iters)
     hairB.subStep(subDt,localWind,tmpAccB,localGrav,atk,1.1,uniforms.uHairCol.value,rootOffB,iters)
     hairR.subStep(subDt,localWind,tmpAccR,localGrav,atk,2.0,uniforms.uHairCol.value,rootOffR,iters)
    }
   }

   for(let i=0;i<6;i++){
    uniforms.uHairL.value[i].copy(hairL.disp[i])
    uniforms.uHairB.value[i].copy(hairB.disp[i])
    uniforms.uHairR.value[i].copy(hairR.disp[i])
   }
   uniforms.uHairState.value.set(clamp(hairUnfurl,0,1),splay,shake,enabled?1:0)
   telemetry.hairTipCm=Math.max(hairL.disp[5].length(),hairB.disp[5].length(),hairR.disp[5].length())*100
   uniforms.uHairWave.value.set(animT*(3.0+finalWind*1.5+shake*2.6),clamp(.0035+finalWind*.008+shake*.010,0,.038),finalWind,enabled?1:0)
  }

  // 2. Anh's Scarf Tail 240 Hz Verlet chain
  if(boy?.bones?.Chest){
   boy.bones.Chest.getWorldPosition(tmpP)
   boy.bones.Chest.getWorldQuaternion(tmpQ)
   tmpInvQ.copy(tmpQ).invert()
   if(!jumped&&dtWall>.001){
    const vx=(tmpP.x-prevChestPos.x)/dtWall,vy=(tmpP.y-prevChestPos.y)/dtWall,vz=(tmpP.z-prevChestPos.z)/dtWall
    tmpAcc.set(clamp((vx-prevChestVel.x)/dtWall,-10,10),clamp((vy-prevChestVel.y)/dtWall,-10,10),clamp((vz-prevChestVel.z)/dtWall,-10,10)).multiplyScalar(-.38)
    prevChestVel.set(vx,vy,vz)
   }else{
    tmpAcc.set(0,0,0);prevChestVel.set(0,0,0)
   }
   prevChestPos.copy(tmpP)
   const localWind=tmpW.copy(worldWind).applyQuaternion(tmpInvQ)
   const localAcc=tmpAcc.applyQuaternion(tmpInvQ)
   const localGrav=tmpG.set(0,-1,0).applyQuaternion(tmpInvQ)

   if(!enabled){
    scarfChain.reset()
   }else if(jumped){
    scarfChain.reset()
    const steps=isMob?48:110
    const wDt=isMob?(1/120):(1/240)
    for(let k=0;k<steps;k++){
     const tk=animT-(steps-1-k)*wDt
     const wk=sampleWind(tmpP.x,tmpP.y,tmpP.z,tk,finalWind,windDir).applyQuaternion(tmpInvQ)
     scarfChain.subStep(wDt,wk,localAcc,localGrav,tk,1.7,null,null,iters)
    }
   }else{
    const steps=Math.max(1,Math.min(maxSteps,Math.round(dtWall/subDt)))
    for(let k=0;k<steps;k++)scarfChain.subStep(subDt,localWind,localAcc,localGrav,animT+k*subDt,1.7,null,null,iters)
   }
   for(let i=0;i<6;i++)uniforms.uScarfDisp.value[i].copy(scarfChain.disp[i])
   telemetry.scarfTipCm=scarfChain.disp[5].length()*100
   uniforms.uScarfWave.value.set(animT*(4.4+finalWind*2.2),clamp(.005+finalWind*.014,0,.055),finalWind,enabled?1:0)
  }

  // 3. Deterministic 2nd-Order Spring-Damper Secondary Body Follow-Through (muted automatically during tight contacts!)
  const quietContact=Math.max(
   ss(t,23.12,23.4)*(1-ss(t,23.6,23.95)), // let the hand and launch sample coincide
   ss(tb,33.8,35.0)*(1-ss(tb,58.6,59.4)), // Scene 5-8 clasp
   ss(tb,67.6,68.6)*(1-ss(tb,73.0,74.0)), // Scene 10 cocoa sip
   ss(tb,149.2,151.0)                     // Scene 18 cheek-to-cheek hug
  )
  const springOn=enabled?(1-quietContact):0
  if(springOn>0.01&&girl?.bones?.Spine&&sampleEmPose){
   const driveAt=(fn,tk)=>{
    const h=.04,p0=fn(Math.max(0,tk-h)),p1=fn(tk),p2=fn(tk+h)
    if(!p0||!p1||!p2)return [0,0]
    const y0=(p0.at?.[1]||0)+(p0.hips?.[1]||0),y1=(p1.at?.[1]||0)+(p1.hips?.[1]||0),y2=(p2.at?.[1]||0)+(p2.hips?.[1]||0)
    const x0=(p0.at?.[0]||0)+(p0.hips?.[0]||0),x1=(p1.at?.[0]||0)+(p1.hips?.[0]||0),x2=(p2.at?.[0]||0)+(p2.hips?.[0]||0)
    const ay=clamp((y2-2*y1+y0)/(h*h),-12,12),ax=clamp((x2-2*x1+x0)/(h*h),-12,12)
    return [clamp(-ay*0.0042,-0.032,0.032),clamp(-ax*0.0048,-0.032,0.032)]
   }
   const sDt=1/60
   if(jumped){
    emSprPitch.reset();emSprRoll.reset();emSprHead.reset()
    boySprPitch.reset();boySprRoll.reset()
    for(let k=0;k<24;k++){
     const tk=Math.max(0,t-(23-k)*sDt)
     const [dp,dr]=driveAt(sampleEmPose,tk)
     emSprPitch.step(sDt,dp);emSprRoll.step(sDt,dr);emSprHead.step(sDt,dp*1.15)
     if(sampleBoyPose){const [bp,br]=driveAt(sampleBoyPose,tk);boySprPitch.step(sDt,bp);boySprRoll.step(sDt,br)}
    }
   }else{
    const dtC=clamp(dtWall,0.001,0.05)
    const [dp,dr]=driveAt(sampleEmPose,t)
    emSprPitch.step(dtC,dp);emSprRoll.step(dtC,dr);emSprHead.step(dtC,dp*1.15)
    if(sampleBoyPose){const [bp,br]=driveAt(sampleBoyPose,t);boySprPitch.step(dtC,bp);boySprRoll.step(dtC,br)}
   }
   const ep=clamp(emSprPitch.val,-0.032,0.032)*springOn,er=clamp(emSprRoll.val,-0.032,0.032)*springOn
   const eh=clamp(emSprHead.val,-0.028,0.028)*springOn
   girl.bones.Spine.rotation.x+=ep*0.55;girl.bones.Chest.rotation.x+=ep*0.45
   girl.bones.Spine.rotation.z+=er*0.45;girl.bones.Chest.rotation.z+=er*0.55
   girl.bones.Head.rotation.x+=eh*0.65
   girl.root.updateMatrixWorld(true)
   if(boy?.bones?.Spine&&sampleBoyPose){
    const bp=clamp(boySprPitch.val,-0.028,0.028)*springOn,br=clamp(boySprRoll.val,-0.028,0.028)*springOn
    boy.bones.Spine.rotation.x+=bp*0.55;boy.bones.Chest.rotation.x+=bp*0.45
    boy.bones.Spine.rotation.z+=br*0.45;boy.bones.Chest.rotation.z+=br*0.55
    boy.root.updateMatrixWorld(true)
   }
  }

  lastClock=t;lastAnimT=animT
  return {wind:worldWind,windMag:finalWind,telemetry,...skiRes}
 }

 return {uniforms,telemetry,update}
}
