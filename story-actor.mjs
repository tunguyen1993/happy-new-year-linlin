// Poses an actor from plain numbers, so every shot can be blended, scrubbed and replayed.
// Hand and foot goals are in the actor's own frame (metres on Em's scale, +Z forward, _L is +X).
import * as T from 'three'
import {find,face} from './rig.mjs'
const V=(...a)=>new T.Vector3(...a),Q=()=>new T.Quaternion()
export const STAND={
 at:[0,0,0],yaw:[0],hips:[0,-.012,0],tilt:[0,0,0],spine:[0,0,0],head:[0,0,0],
 // hand goal, elbow direction, finger direction, palm direction, [explicit wrist, curl, spread]
 Lh:[.29,.5,.05],Le:[.5,0,-1],Lf:[0,-1,0],Lp:[-1,0,0],Lc:[0,.25,0],
 Rh:[-.29,.5,.05],Re:[-.5,0,-1],Rf:[0,-1,0],Rp:[1,0,0],Rc:[0,.25,0],
 // ankle goal, [toe yaw, pitch, roll], knee direction
 Lk:[.112,.066,0],Lt:[.2,0,0],Ln:[.2,0,1],
 Rk:[-.112,.066,0],Rt:[-.2,0,0],Rn:[-.2,0,1],
 // joy, smile, surprise, wail, blink, look x, look y, brow, worry
 face:[0,1,0,0,0,0,0,0,0]
}
export const pose=(base,over)=>({...base,...over})
export const add=(p,over)=>{const o={...p};for(const k in over){const a=p[k],b=over[k],n=a.length,r=new Array(n);for(let i=0;i<n;i++)r[i]=a[i]+(b[i]??0);o[k]=r}return o}
export const mix=(a,b,w)=>{const o={};for(const k in a){const pa=a[k],pb=b[k],n=pa.length,r=new Array(n);for(let i=0;i<n;i++)r[i]=pa[i]+(pb[i]-pa[i])*w;o[k]=r}return o}
const flatSlope=(u,v)=>u*v<=0?0:Math.sign(u)*Math.min(Math.abs(u+v)*.5,3*Math.min(Math.abs(u),Math.abs(v)))
// Smooth path through timed poses. Speed carries through the middle keys instead of stopping on each.
export function through(t,keys){
 if(t<=keys[0][0])return keys[0][1]
 const n=keys.length-1;if(t>=keys[n][0])return keys[n][1]
 let lo=0,hi=n
 while(lo+1<hi){const mid=(lo+hi)>>1;if(keys[mid][0]<=t)lo=mid;else hi=mid}
 const i=lo,[t0,a]=keys[i],[t1,b]=keys[i+1],h=t1-t0,s=(t-t0)/h,pre=keys[i-1],post=keys[i+2]
 const preDt=pre?t0-pre[0]:0,postDt=post?post[0]-t1:0
 const o={}
 for(const k in a){
  const av=a[k],bv=b[k],pv=pre?pre[1][k]:null,nv=post?post[1][k]:null,len=av.length,r=new Array(len)
  for(let c=0;c<len;c++){
   const p=av[c],q=bv[c],d=(q-p)/h
   const m0=pv?flatSlope((p-pv[c])/preDt,d):0,m1=nv?flatSlope(d,(nv[c]-q)/postDt):0
   r[c]=p+s*(h*m0+s*(3*(q-p)-h*(2*m0+m1)+s*(2*(p-q)+h*(m0+m1))))
  }
  o[k]=r
 }
 return o
}
export class Actor{
 constructor(root,rest,boy=false){
  this.root=root;this.k=boy?1.054:1;this.boy=boy;this.motionTime=0;this.motionPhase=boy?1.73:.31;this.bones={};this.rest=[]
  root.traverse(o=>{if(!o.isBone)return;this.bones[o.name]=o;const r=find(rest,o.name);this.rest.push([o,r.position.clone(),r.quaternion.clone()])})
  root.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;o.frustumCulled=false}})
 }
 // Two-bone solve. The chain keeps its rest twist, which suits round sleeves and trousers.
 limb(a,b,c,goal,bend){
  const p=a.getWorldPosition(V()),l=p.distanceTo(b.getWorldPosition(V())),m=b.getWorldPosition(V()).distanceTo(c.getWorldPosition(V()))
  const axis=goal.clone().sub(p),d=T.MathUtils.clamp(axis.length(),Math.abs(l-m)+.004,(l+m)*.997);axis.normalize()
  // A nearly collinear elbow pole makes a two-bone IK solve choose an arbitrary
  // roll. Keep a stable anatomical fallback so the forearm never snaps through
  // the upper arm during a reach or release.
  const side=bend.clone().addScaledVector(axis,-bend.dot(axis))
  if(side.lengthSq()<1e-6){
   side.set(0,1,0).addScaledVector(axis,-axis.y)
   if(side.lengthSq()<1e-6)side.set(1,0,0).addScaledVector(axis,-axis.x)
  }
  side.normalize()
  const along=(l*l-m*m+d*d)/(2*d)
  this.aim(a,b,p.clone().addScaledVector(axis,along).addScaledVector(side,Math.sqrt(Math.max(0,l*l-along*along))))
  this.aim(b,c,p.clone().addScaledVector(axis,d))
 }
 aim(a,b,to){
  const p=a.getWorldPosition(V()),turn=Q().setFromUnitVectors(b.getWorldPosition(V()).sub(p).normalize(),to.clone().sub(p).normalize())
  this.turn(a,turn.multiply(a.getWorldQuaternion(Q())))
 }
 turn(bone,world){bone.quaternion.copy(bone.parent.getWorldQuaternion(Q()).invert().multiply(world));bone.updateWorldMatrix(false,true)}
 world(v){return V(...v).multiplyScalar(this.k).applyMatrix4(this.root.matrixWorld)}
 dir(v){return V(...v).normalize().applyQuaternion(this.root.quaternion)}
 apply(P,reach={}){
  const B=this.bones,E=(x,y,z)=>Q().setFromEuler(new T.Euler(x,y,z,'YXZ'))
  for(const [o,p,q] of this.rest){o.position.copy(p);o.quaternion.copy(q)}
  this.root.position.set(...P.at);this.root.rotation.set(0,P.yaw[0],0)
  B.Hips.position.addScaledVector(V(...P.hips),this.k);B.Hips.quaternion.multiply(E(...P.tilt))
  const part=(n,v,w)=>B[n].quaternion.multiply(E(v[0]*w,v[1]*w,v[2]*w))
  part('Spine',P.spine,.45);part('Chest',P.spine,.55);part('Neck',P.head,.35);part('Head',P.head,.65)
  for(const [id,s] of [['L',1],['R',-1]]){
   const lift=T.MathUtils.clamp((P[id+'h'][1]-.74)*1.5,0,.42);B['Clavicle_'+id].quaternion.multiply(E(0,0,s*lift))
  }
  this.root.updateMatrixWorld(true)
  for(const [id,s] of [['L',1],['R',-1]]){
   const goal=this.world(P[id+'h']),r=reach[id];if(r)goal.lerp(r.to,r.w)
   this.limb(B['Arm_'+id],B['Forearm_'+id],B['Hand_'+id],goal,this.dir(P[id+'e']))
   const [w,curl,spread]=P[id+'c'],hand=B['Hand_'+id]
   if(w>.001){
    // Keep the hand shaft close to the forearm axis. A small blend preserves the
    // authored palm direction while removing the sharp rubber-wrist crease seen
    // when the arm reaches across the body.
    const foreAxis=hand.getWorldPosition(V()).sub(B['Forearm_'+id].getWorldPosition(V())).normalize().negate()
    const y=this.dir(P[id+'f']).negate().lerp(foreAxis,.16).normalize()
    const x=this.dir(P[id+'p']).multiplyScalar(-s);x.addScaledVector(y,-x.dot(y))
    if(x.lengthSq()<1e-6)x.copy(this.dir([s,0,0])).addScaledVector(y,-this.dir([s,0,0]).dot(y))
    x.normalize()
    const z=V().crossVectors(x,y).normalize()
    this.turn(hand,hand.getWorldQuaternion(Q()).slerp(Q().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z)),Math.min(1,w)))
   }
   ;['Index','Middle','Ring','Little'].forEach((n,i)=>{
    // Small staggered tendon response keeps the glove readable at close range.
    // The amplitude is deliberately below the authored grip so contact poses stay locked.
    const wave=.010*Math.sin((this.motionTime??0)*1.9+this.motionPhase+i*.55)
    const cascade=(i-1.5)*.012*curl
    const proximal=curl*(1.045+i*.014)+cascade+wave
    const distal=curl*(1.10+i*.018)+cascade*.62+wave*.55
    B[n+'1_'+id].rotateZ(-s*proximal).rotateX((i-1.5)*-spread*.22);B[n+'2_'+id].rotateZ(-s*distal)
   })
   B['Thumb1_'+id].rotateX(-spread*.35+Math.max(0,curl-.4)*.5+.012*Math.sin((this.motionTime??0)*1.55+this.motionPhase))
   this.limb(B['Thigh_'+id],B['Shin_'+id],B['Foot_'+id],this.world(P[id+'k']),this.dir(P[id+'n']))
   const [ty,tp,tr]=P[id+'t'];this.turn(B['Foot_'+id],this.root.quaternion.clone().multiply(E(tp,ty,tr)))
   hand.updateWorldMatrix(false,true)
  }
  const [joy,smile,gasp,wail,blink,lx,ly,brow,worry]=P.face,open=Math.min(1,Math.max(0,joy)+Math.max(0,gasp)+Math.max(0,wail)),c=v=>Math.min(1,Math.max(0,v))
  // Deterministic involuntary blinks and tiny saccades. Authored blinks and
  // surprise/wail beats always win, while neutral holds gain a natural rhythm.
  const mt=this.motionTime??0,cycle=((mt+this.motionPhase)%4.8+4.8)%4.8
  const autoBlink=cycle<.105?Math.sin(cycle/.105*Math.PI*.5):cycle<.205?Math.cos((cycle-.105)/.10*Math.PI*.5):0
  const gazeGate=1-c(Math.max(Math.abs(gasp),Math.abs(wail))*.85)
  const sx=.018*Math.sin(mt*.73+this.motionPhase*2.1)*gazeGate
  const sy=.012*Math.sin(mt*.57+this.motionPhase*.7+.8)*gazeGate
  const eyeX=c(lx+sx),eyeY=c(ly+sy),blinkValue=c(Math.max(blink,autoBlink*(1-c(open)*.8)))
  const smileValue=c(smile*(.985+.015*Math.sin(mt*1.35+this.motionPhase)))
  face(this.root,{Joy:c(joy),SoftSmile:c(smileValue*(1-open)),Surprise:c(gasp),Wail:c(wail),Blink:blinkValue,LookLeft:eyeX,LookRight:c(-lx-sx),LookUp:eyeY,LookDown:c(-ly-sy),BrowUp:c(brow+.018*Math.sin(mt*.9+this.motionPhase)*gazeGate),Worry:c(worry)})
 }
}
