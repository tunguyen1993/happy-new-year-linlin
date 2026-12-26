// All distances in metres. Contact is solved after the pose and torso springs,
// before the optional AI mesh's roll compensation. No previous frame required.
import * as T from 'three'
const v=(...a)=>new T.Vector3(...a),q=()=>new T.Quaternion()
const pos=b=>b.getWorldPosition(v()),rot=b=>b.getWorldQuaternion(q())
const ease=(t,a,b)=>T.MathUtils.smoothstep(t,a,b)
const windowAt=(t,a,b,c,d)=>ease(t,a,b)*(1-ease(t,c,d))
const sign=id=>id==='L' ? 1 : -1
const digits=['Index','Middle','Ring','Little','Thumb']
const X=v(1,0,0),Y=v(0,1,0),Z=v(0,0,1)
const axis=(a,r)=>q().setFromAxisAngle(a,r)
function basis(f,n,s){
 const y=f.clone().normalize().negate()
 const x=n.clone().multiplyScalar(-s)
 x.addScaledVector(y,-x.dot(y)).normalize()
 return q().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,v().crossVectors(x,y))).normalize()
}
function chain(actor,id){
 const joint=k=>actor.bones[k+'_'+id]
 const a=joint('Arm'),b=joint('Forearm'),h=joint('Hand')
 const [upper,lower]=actor.armFull||[b.position.length(),h.position.length()] // the drawn arm may be shorter, the reach is not
 return {actor,joint,a,b,h,id,s:sign(id),p:pos(a),upper,lower,span:(upper+lower)*.996}
}
// Transfer the effort to the clavicle. The two angles are measured around
// the actor's own up and forward axes. Refresh the IK origin afterwards.
function shoulder(c,raise,reach){
 const clav=c.joint('Clavicle')
 const swing=axis(c.actor.dir([0,1,0]),-c.s*reach)
  .multiply(axis(c.actor.dir([0,0,1]),c.s*raise))
 c.actor.turn(clav,swing.multiply(rot(clav)))
 c.p=pos(c.a)
}
function swing(c,bone,end,unit,w){
 const before=pos(end).sub(pos(bone)).normalize()
 const delta=q().setFromUnitVectors(before,unit)
 c.actor.turn(bone,q().slerp(delta,w).multiply(rot(bone)))
}
// With a free prop the elbow can lead. Aim both links at their own beats,
// then keep just a fraction of the authored deflection at the wrist.
// The pose is evaluated from scratch even when scrubbing backwards.
function carry(c,w,upper,lower,hand,flex=.23){
 if(!w)return
 const old=rot(c.h)
 swing(c,c.a,c.b,upper.normalize(),w)
 swing(c,c.b,c.h,lower.normalize(),w)
 const palm=Y.clone().negate().applyQuaternion(hand)
 const steer=q().setFromUnitVectors(palm,lower)
 hand.premultiply(q().slerp(steer,1-flex))
 c.actor.turn(c.h,old.slerp(hand,w))
}
// Solve each arm from the current shoulder. Carry the elbow bend through the
// crossfade rather than blending the lengths of two bent arm poses.
function reach(c,target,orient,bend,w,turnWeight=w,open=0,retreat=null){
 if(w<=0)return
 const {actor,a,b,h,p}=c
 const oldQ=rot(h),goal=pos(h).lerp(target,w)
 const dir=goal.clone().sub(p).normalize()
 // The chord between two relaxed wrist poses cuts inside the arm.
 // Take an arc about the shoulder during a release or change of prop.
 if(open>0){
  const d=goal.distanceTo(p)
  const extra=c.span*.878-d
  if(extra>0)goal.addScaledVector(dir,open*extra*extra/(extra+.009))
 }
 if(retreat)goal.add(retreat)
 // Parallel transport the old elbow plane. Projecting the old elbow
 // directly onto the target plane can invert it as the wrist passes.
 const from=pos(h).sub(p).normalize()
 const pole=pos(b).sub(p)
 pole.addScaledVector(from,-from.dot(pole)).applyQuaternion(q().setFromUnitVectors(from,dir))
 if(pole.lengthSq()<1e-8)pole.copy(bend)
 pole.normalize()
 const to=bend.clone().addScaledVector(dir,-dir.dot(bend)).normalize()
 const angle=Math.atan2(dir.dot(v().crossVectors(pole,to)),pole.dot(to))
 pole.applyAxisAngle(dir,angle*w)
 actor.limb(a,b,h,goal,pole)
 actor.turn(h,oldQ.slerp(orient,turnWeight))
}
function limitWrist(c,weight,limit){
 if(weight<=0)return
 const hand=rot(c.h),f=Y.clone().negate().applyQuaternion(hand)
 const fore=pos(c.h).sub(pos(c.b)).normalize()
 const flex=fore.angleTo(f)
 if(flex<=limit)return
 const toward=q().setFromUnitVectors(f,fore)
 c.actor.turn(c.h,hand.premultiply(q().slerp(toward,weight*(1-limit/flex))))
}
function fingers(c,ai,w,shape){
 const {actor,joint,s,h}=c
 for(const [i,name] of digits.entries()){
  const [mcp,tip,spread=0,tilt=0]=shape(i)
  for(const k of [1,2]){
   const b=joint(name+k)
   // AI finger hinges have distinct bind orientations. Chibi GLBs
   // already contain a curl in their presentation pose; do not add it twice.
   const goal=ai ? actor.rest.find(r=>r[0]===b)[2].clone() : q()
   if(k===1)goal.multiply(axis(Y,tilt)).multiply(axis(X,spread))
   goal.multiply(axis(Z,-s*(k===1 ? mcp : tip)))
   b.quaternion.slerp(goal,w)
  }
 }
 h.updateWorldMatrix(false,true)
}
// Project a shared contact centre inside both reach spheres. The radii are
// measured on the active rig. Never scale a forearm to make a pose fit.
function feasible(center,a,b,da,db){
 const p=a.p.clone().sub(da),r=b.p.clone().sub(db)
 const distance=p.distanceTo(r)
 if(distance>a.span+b.span)return center.copy(p).lerp(r,a.span/(a.span+b.span))
 for(let i=0;i<6;i++){
  center.sub(p).clampLength(0,a.span).add(p)
  center.sub(r).clampLength(0,b.span).add(r)
 }
 return center
}
// Offline contact fits for the two glove meshes. span is the vector
// between wrist sockets in mm, angles are in radians. Coordinates of
// the clasp frame are across, up, forward. No mesh queries at runtime.
const HOLD={
 span:[95.5, 27.8, 79.77],
 L:{yaw:0.7579,roll:0.483,flex:-0.0396,curl:1.1717,tip:0.7177,thumb:-0.3794,spread:0.0315},
 R:{yaw:0.7394,roll:0.0992,flex:0.0323,curl:0.2665,tip:-0.1751,thumb:-0.2307,spread:-0.4459}
}
const HOLD_AI={
 span:[95.86, 9.11, 60.1],
 L:{yaw:0.6507,roll:0.4161,flex:-0.0516,curl:1.0033,tip:0.6018,thumb:0.136,spread:0.0157},
 R:{yaw:0.7726,roll:-0.0776,flex:-0.0134,curl:0.3763,tip:-0.0876,thumb:0.6482,spread:0.1193}
}
const RISE={
 span:[99.73, 89.09, 9.23],
 L:{yaw:1.6548,roll:-0.1127,flex:-0.102,curl:-0.3219,tip:0.7572,thumb:-0.3366,spread:-0.1865},
 R:{yaw:1.8067,roll:-0.1149,flex:0.0468,curl:-0.1712,tip:0.8065,thumb:-0.1374,spread:-0.1328}
}
const RISE_AI={
 span:[130.88, 54.6, -11.74],
 L:{yaw:1.5862,roll:-0.0096,flex:-0.0134,curl:0.6564,tip:0.3982,thumb:-0.4193,spread:-0.3641},
 R:{yaw:1.5937,roll:0.1921,flex:0.1031,curl:0.7355,tip:0.4237,thumb:0.0056,spread:0.0401}
}

function palmFrame(c,fit,frame,pull,pressure){
 const {yaw,roll,flex}=fit[c.id]
 const dir=v(c.s*Math.sin(yaw),-Math.cos(yaw),0)
 const hand=basis(dir,Z.clone().multiplyScalar(c.s).applyAxisAngle(dir,-roll),c.s)
 if(pull)hand.premultiply(axis(X,-Math.PI/2))
 return hand.multiply(axis(Z,flex+c.s*pressure)).premultiply(frame)
}
function claspDigits(c,ai,fit,w,pull,close,pressure){
 const pose=fit[c.id]
 fingers(c,ai,w,i=>{
  const settle=close(i)
  if(i===4)return [
   T.MathUtils.lerp(-.08,(ai ? .25 : .005)+pose.thumb,settle),
   .11+settle*(ai ? .05 : .09),(ai ? -.08 : -.23)+pose.spread*settle]
  const base=(pull ? .058 : .07)+pose.curl*((ai ? .14 : .32)+i*.024)
  const tip=(pull ? .05 : .14)+pose.curl*((ai ? .41 : .45)+i*.045)+pose.tip
  return [T.MathUtils.lerp(.025,base,settle)+pressure*(.55+.12*i),
   T.MathUtils.lerp(.09,tip,settle)+pressure*(.8+.15*i),(1.5-i)*.021]
 })
}

// For a straight wrist, the elbow would be one forearm length behind
// the wrist along the palm axis. In the clasp frame this places its centre
// on a sphere. Fit both spheres to the desired beat with a small allowance
// for flexion rather than pinning the wrists and bending the hands to fit.
function supportClasp(center,arms){
 const preferred=center.clone()
 const guides=arms.map(({c,offset,forward})=>({
  origin:c.p.clone().sub(offset).addScaledVector(forward,c.lower),
  radius:c.upper
 }))
 // Damped least squares in the two constraint normals. No frame history.
 for(let i=0;i<5;i++){
  const delta=preferred.clone().sub(center)
  const [u,v]=guides.map(({origin,radius})=>{
   const n=center.clone().sub(origin)
   const diff=n.length()-radius
   n.normalize()
   return {n,error:diff+n.dot(delta)}
  })
  const cross=u.n.dot(v.n),gain=1.51,det=gain*gain-cross*cross
  center.add(delta)
   .addScaledVector(u.n,(cross*v.error-gain*u.error)/det)
   .addScaledVector(v.n,(cross*u.error-gain*v.error)/det)
 }
}
// Holding hands the way couples do: both arms hang, the hands cross palm to palm and each wraps its fingers round the edge of the other.
// Hers lies in front with its back to us, his behind with the palm to us. Lengths in metres, from the wrist.
const GRIP={reach:1.012,palm:.056,tilt:.40,gap:.021,curl:[1.02,1.12],thumb:[.10,.34,-.16]}
// When standing together, both arms hang below the shoulder line. The
// contact frame follows the line between the shoulders, not the camera.
function holdLow(t,a,b,w,walk,ai,close,sq){
 const across=b.p.clone().sub(a.p)
 across.y=0
 const span=across.length()
 across.normalize()
 const front=across.clone().cross(Y)
 // His palm rests over hers. Tilt the entire grip, including the
 // wrist sockets, so rotating the hands cannot open the contact patch.
 const fit=ai ? HOLD_AI : HOLD
 const [sx,sy,sz]=ai?fit.span:[2000*GRIP.palm*Math.sin(GRIP.tilt),0,-2000*GRIP.gap]
 const center=a.p.clone().lerp(b.p,.5)
 // Take a small fraction of the outside legs' travel. Transfer the
 // remainder of the changing reach through both elbows and shoulders.
 const stride=walk ? pos(a.actor.bones.Foot_R).sub(pos(a.actor.bones.Foot_L))
  .add(pos(b.actor.bones.Foot_L).sub(pos(b.actor.bones.Foot_R))).dot(front) : 0
 const gait=walk ? Math.tanh(stride*3.1) : 0
 const breath=Math.sin(2.21*t)
 const swing=walk ? .019*gait : .004*breath
 const z=(walk ? .066 : .052+.020*close)+swing
 const pitch=-.18-.038*sq+.053*gait+.014*breath
 const frame=axis(Y,Math.atan2(-across.z,across.x)).multiply(axis(X,pitch))
 const squeeze=.64*sq+.18*breath+.36*gait
 const spacing=v(sx,sy,sz-.48*squeeze).multiplyScalar(.001).applyAxisAngle(X,pitch)
 const {x:dx,y:dy,z:dz}=spacing
 const offset=across.clone().multiplyScalar(dx*.5).addScaledVector(front,dz*.5)
 offset.y=dy*.5
 const width=(span-dx)*.5
 const extension=.973-.006*close-.008*sq+.009*gait+.003*breath
 const height=(arm,x,depth)=>Math.sqrt(Math.max(.0004,(arm.span*extension*(ai?1:GRIP.reach))**2-x*x-depth*depth))
 let shift=0,y1,y2
 for(let j=0;j<5;j++){
  const l=height(a,width+shift,z-dz*.5),r=height(b,width-shift,z+dz*.5)
  y1=a.p.y-l+dy*.5
  y2=b.p.y-r-dy*.5
  const slope=(width+shift)/l+(width-shift)/r
  if(j<4)shift=T.MathUtils.clamp(shift-(y1-y2)*slope/(slope*slope+.12),-.052,.052)
 }
 center.addScaledVector(across,shift).addScaledVector(front,z)
 center.y=(y1+y2+Math.hypot(y1-y2,.003))*.5
 // As the actors turn to the counter, their free swings cross the
 // grip again. Guide the wrists apart before blending to the new pose.
 const leaving=walk&&t>67
 // Once the fingers are clear, keep the trailing wrists in their own
 // lanes during the first change of facing at the counter.
 const aisle=leaving&&!ai ? .055*windowAt(t,68.12,68.41,68.72,68.86) : 0
 const separate=leaving ? ease(1-w,.055,.22)*(1-ease(1-w,.36,.75)) : 0
 for(const c of [a,b]){
  const s=c===a ? 1 : -1 // which side of the pair, not which hand
  const facing=ai ? palmFrame(c,fit,frame,false,.007*squeeze) : basis(
   v(s*Math.sin(GRIP.tilt),-Math.cos(GRIP.tilt),0),Z.clone().multiplyScalar(-s),c.s).premultiply(frame)
  const target=center.clone().addScaledVector(offset,-s)
   .addScaledVector(across,-s*(.22*w*(1-w)+.034*separate))
   .addScaledVector(front,-s*(ai ? .46 : .237)*w*(1-w))
  const bend=across.clone().multiplyScalar(-s*(ai ? 1 : .55)).addScaledVector(front,ai ? (c===a ? -.34 : .25) : -.75*(front.dot(c.actor.dir([0,0,1]))<0 ? -1 : 1)) // elbows give way backwards
  // Travel through the loose, fingers-down pose so the twist cannot
  // switch direction at the quaternion half-turn during a release.
  const neutral=basis(v(0,-1,0),across.clone().multiplyScalar(-s),c.s)
  const rest=rot(c.h).slerp(neutral,ease(w,0,.48))
  const orientation=rest.slerp(facing,ease(w,.14,.92))
  const free=ease(w,0,.29)*(1-ease(w,.72,.97))
  reach(c,target,orientation,bend,w,1,free*.76,across.clone().multiplyScalar(-s*aisle))
  limitWrist(c,free,.41)
  if(ai)claspDigits(c,ai,fit,w,false,i=>ease(w,.38+.029*i,.92),.015*squeeze)
  else fingers(c,ai,w,i=>{const k=ease(w,.38+.029*i,.92),[m,q]=GRIP.curl;return i===4 ? [GRIP.thumb[0]*k,.11+GRIP.thumb[1]*k,GRIP.thumb[2]*k] : [.03+(m+.03*i+.04*squeeze)*k,.09+(q+.03*squeeze)*k,(1.5-i)*.02]})
 }
}

// The same grip for the later walks, whichever hands are nearest.
export function hold(t,girl,boy,hands){
 if(!boy)return
 for(const [g,b] of [['L','R'],['R','L']]){const w=Math.min(hands.girl[g]?.w||0,hands.boy[b]?.w||0)*(1-ease(t,195.9,196.7));if(w>.001)holdLow(t,chain(girl,g),chain(boy,b),w,g==='R',false,0,0)} // the hug takes over at 196 s
}
export function pair(t,tb,girl,boy,ai){
 if(!boy||t<14.43||tb>=61.89)return
 const pull=windowAt(t,14.43,15.09,16.16,16.81)
 const load=windowAt(t,15.02,15.53,15.65,16.18)
 const peace=windowAt(t,31.14,32.33,59.21,60.49)
 const walk=windowAt(t,64.53,65.53,67.29,68.86)
 const w=Math.max(pull,peace,walk)
 // The second free swing passes the other coat after the clasp is gone.
 // Rotate both arms from the shoulders so the elbows and hands travel
 // together. This guard fades before either character reaches the cups.
 const pass=ai ? 0 : windowAt(t,68.67,68.89,69.19,69.52)
 if(!w&&!pass)return
 const a=chain(girl,'L'),b=chain(boy,'R')
 if(pass){
  const forward=b.p.clone().sub(a.p).cross(Y).normalize()
  for(const c of [a,b])c.actor.turn(c.a,axis(forward,-c.s*.117*pass).multiply(rot(c.a)))
  if(!w)return
 }
 const close=windowAt(t,33.75,35.38,37.95,39.62)
 const sq=windowAt(t,35.85,36.46,37.18,37.94)
 // Protract into the reach, take the partner's weight, then settle.
 for(const c of [a,b]){
  const lift=pull ? (c===a ? .077+.068*load : -.045+.085*load) : -.044+.045*sq
  shoulder(c,lift*w,(pull ? .123+.055*load : .12-.04*close)*w)
 }
 if(!pull)return holdLow(t,a,b,w,walk,ai,close,sq)
 // A supported rise needs a different grip. One actor starts seated,
 // the other leans down to take the weight. Do not use the walking grip.
 const center=a.p.clone().lerp(b.p,(ai ? .468 : .485)+.022*load)
 const shoulders=b.p.clone().sub(a.p)
 const roll=.61+.145*load,fit=ai ? RISE_AI : RISE,gap=fit.span[1]/1000
 const tilt=Math.atan2(shoulders.y-gap*Math.cos(roll),Math.max(.24,shoulders.x))
 const steer=Math.atan2(gap*Math.sin(roll)-shoulders.z,Math.max(.24,shoulders.x))
 const frame=axis(Y,.9*steer).multiply(axis(Z,.89*tilt+.047-.028*load)).multiply(axis(X,roll))
 const along=X.clone().applyQuaternion(frame),normal=Y.clone().applyQuaternion(frame)
 // Lift through a continuous arc as the knees straighten.
 center.y-=.091-.067*ease(t,15.15,15.94)+.046*ease(t,15.95,16.48)
 center.z+=.077-.031*load
 // Curl before taking the load. Ease off at the thumb first.
 const pressure=load-.42
 const span=v(...fit.span).multiplyScalar(.001)
 span.y-=.00068*pressure
 const db=span.multiplyScalar(.5).applyQuaternion(frame),da=db.clone().negate()
 const arms=[a,b].map(c=>{
  const s=c.s,offset=c===a ? da : db
  const facing=palmFrame(c,fit,frame,true,.011*pressure)
  const forward=Y.clone().negate().applyQuaternion(facing)
  return {c,s,offset,facing,forward}
 })
 supportClasp(center,arms)
 feasible(center,a,b,da,db)
 for(const {c,s,offset,facing,forward} of arms){
  // Return the elbow to its natural rest plane before lifting the helmet.
  const lettingGo=ease(t,16.12,16.43)
  const relaxed=v(-s*.54,-.42,-.85).lerp(v(s*.48,-1,-.28),lettingGo)
  const back=forward.clone().negate()
  // Retain a downward elbow crease when the partners lean into the pull.
  back.y-=ai ? .088 : c===b ? .31 : .135
  const bend=relaxed.lerp(back,ease(w,.17,.94))
  // Clear the partner's knuckles while the palm rotates. Fade to zero
  // displacement and velocity at the locked pose and at free motion.
  const entry=ai ? 0 : .32*(1-ease(t,14.66,14.88))
  const exit=ai ? .24*ease(t,16.18,16.49) : 0
  const clearance=entry+.16*ease(t,16.05,16.37)+exit+(ai ? .47 : .287)*ease(t,16.25,16.52)
  // Long fingers need extra room normal to the glove during pronation.
  const open=(ai ? .27 : .18)+exit
  const target=center.clone().add(offset).addScaledVector(normal,-s*open*w*(1-w))
   .addScaledVector(along,-s*clearance*w*(1-w))
  const extend=windowAt(t,16.18,16.39,16.49,16.81)
  // During release her next target is already rising to the helmet.
  // Let his wrist unwind over the full interval, without easing twice.
  const turn=t<16.16 ? ease(w,0,.87) : w
  // Back the wrists out before turning up to reach for the helmet.
  // A blend of the two arm arcs alone can sweep back across the knuckles.
  const retreat=(ai ? .036 : .041)*windowAt(t,16.22,16.44,16.51,16.79)
  reach(c,target,facing,bend,w,turn,extend*(ai ? .71 : .89),
    along.clone().multiplyScalar(-s*retreat))
  // Keep the palm within a soft cone in the free part of the approach.
  const free=ease(w,0,.31)*(1-ease(w,.72,.96))
  limitWrist(c,Math.max(free,extend,windowAt(t,14.43,14.51,14.69,14.86)),.38)
  claspDigits(c,ai,fit,w,true,i=>{
   const j=i*.022+(c===a ? .028 : 0)
   return windowAt(t,14.74+j,14.98+j,16.19-j*.34,16.47-j*.36)
  },.019*pressure)
 }
}

// Closed grip in hand space. +Z runs along a handle towards the index finger.
// Put the spindle inside the curved fingers, outside the solid palm.
function wrap(c,ai,w,closing){
 fingers(c,ai,w,i=>{
  if(i===4)return ai ? [.16+.16*closing,.22,-.1] : [.29+.16*closing,.17,-.28]
  return [.06+closing*((ai ? 0.33 : .22)+i*.03),.1+closing*((ai ? 1.04 : 1.08)+i*.03),0]
 })
}
function grip(c,ai,horn=false){
 const big=ai&&c.id==='L'&&horn
 if(ai)return v(-c.s*(big ? 0.064 : horn ? 0.054 : .051),big ? -.087 : -.062,big ? 0.017 : horn ? 0.007 : -.002)
 return v(-c.s*(horn ? 0.061 : .054),horn ? -.086 : -.074,horn ? 0.031 : .009)
}
export function poles(t,girl,P,ai,items,blend){
 items.forEach(({o,k},i)=>{
  const c=chain(girl,k),start=14+i*.12
  const w=ease(t,start,start+.6),follow=1-ease(t,start+.025,start+.52)
  // Open the free arm for balance through the assisted rise. This keeps
  // the elbow from flipping as the old pole target passes the shoulder.
  const balance=i ? windowAt(t,14.35,14.66,16.04,16.46) : 0
  if(balance){
   const out=windowAt(t,14.69,15.54,15.79,16.32)
   shoulder(c,.065*out*balance,-.09*out*balance)
   const upper=girl.dir([-.50-.44*out,-.83+.71*out,-.12-.17*out])
   const lower=girl.dir([-.24-.35*out,-.76+.51*out,.59])
   const palm=basis(lower,girl.dir([1,-.59*out,.1]),-1)
   carry(c,balance,upper,lower,palm)
  }
  const s=c.s
  // Alternate the two arms as she loses balance. Flex on impact, then
  // settle asymmetrically with a relaxed bend on the snow.
  const flare=windowAt(t,6.65,7.12,7.89,8.52)
  const side=windowAt(t,6.7,7.12,7.13,7.56)-windowAt(t,7.14,7.56,7.6,8.05)
  const sit=ease(t,7.96,8.47)
  const beat=flare*.65+s*side*.40
  const stroke=(1-ease(t,6.5,6.88))*.125*Math.sin(3.88*t+s*.9)
  const arm=girl.dir([s*(.76+.21*sit),-.55+beat+.21*sit+stroke,.10+.20*sit])
  const fore=girl.dir([s*(.12+.36*flare),-.24+.83*beat+stroke+.33*sit+.16*s*sit,1])
  const up=girl.dir(P[k+'q']).negate()
  const frame=q().setFromUnitVectors(Y,up).multiply(girl.root.quaternion)
  const facing=frame.clone().multiply(axis(X,-Math.PI/2))
  if(follow>0){
   shoulder(c,follow*(.13*beat+.03*stroke),.075*follow)
   carry(c,follow,arm,fore,facing,.33)
   wrap(c,ai,follow,1-ease(t,start-.17,start+.16))
  }
  frame.copy(facing).multiply(axis(X,Math.PI/2))
  up.copy(Y).applyQuaternion(frame)
  const p=grip(c,ai).applyQuaternion(facing).add(pos(c.h))
  const len=T.MathUtils.clamp(up.y>.25 ? p.y/up.y : .66,.6,.74)
  // Turn the wrist loop away from the solid palm. Slide the handle
  // around the right thumb on its way to the snow, clear of the cuff.
  if(i)p.addScaledVector(v(.055,0,.161),4*w)
  const loop=axis(Y,Math.PI)
  const from=new T.Matrix4().compose(p,frame.multiply(loop),v(1,len/.62,1))
  const lay=q().setFromUnitVectors(Y,v(.86,.02,i ? 0.5 : .2).normalize()).multiply(loop)
  blend(o,from,i ? v(-.5,.03,.3) : v(-.56,.035,.08),lay,w,.12)
 })
}
// The burst emitter is a child of Grip. Move it before sampling the live tip.
export function poppers(t,girl,boy,ai,pose){
 const w=windowAt(t,38.37,38.88,45.38,45.94)
 if(!w||!boy)return
 const close=windowAt(t,38.74,39.35,44.88,45.47)
 for(const c of [chain(girl,'R'),chain(boy,'L')]){
  if(pose){
   const recoil=windowAt(t,40.51,40.66,40.72,41.06)
   const s=c.s
   shoulder(c,w*(.072+.03*recoil),.085*w)
   carry(c,w,v(s*.89,.11+recoil*.12,.4),v(s*.41,.51+.08*recoil,.81),
     rot(c.h),.45)
   const g=c.joint('Grip')
   g.position.lerp(grip(c,ai,true),w)
   g.updateWorldMatrix(true,true)
  }else wrap(c,ai,w,close)
 }
}

function snowOrientation(t,girl){
 const hide=basis(v(.12,-1,-.06),v(-.22,0,-1),-1).premultiply(girl.root.quaternion)
 const wind=basis(v(-.7,.5,.22),v(.18,.24,1),-1)
 const send=basis(v(.05,.35,1),v(1,.15,0),-1)
 return hide.slerp(wind,ease(t,22.48,23.18)).slerp(send,ease(t,23.14,23.5))
}
export function ballAnchor(t,girl,ai){
 const hand=girl.bones.Hand_R
 // The ball is packed from a small lump. Keep its near surface at the
 // palm while its radius grows, including when seeking into the pickup.
 const growth=ease(t,18.75,19.15)
 const center=ai ? v(.016+.04035*growth,-.069,-.01408) : v(.033+.06818*growth,-.08361,-.00876)
 return center.applyQuaternion(rot(hand)).add(pos(hand))
}
export function catchSnow(t,girl,ai,release){
 const w=windowAt(t,18.33,18.75,24.38,24.77)
 if(!w)return
 const c=chain(girl,'R')
 // In the wind-up the elbow moves first. The forearm follows past
 // release, so the throw continues without a hard stop under the ball.
 const prep=ease(t,22.57,23.16),cast=ease(t,23.01,23.535)
 const trail=ease(t,23.52,24.03)
 const upper=girl.dir([-.42,-.86,-.34]).lerp(v(-.97,-.02,.23),prep)
  .lerp(v(-.38,.31,.87),cast).lerp(v(-.55,-.72,.42),trail)
 const fore=girl.dir([.06,-.98,-.10]).lerp(v(-.82,.02,.54),ease(t,22.62,22.97))
  .lerp(v(-.35,.89,.41),ease(t,22.92,23.24))
  .lerp(v(.40,.28,.91),ease(t,23.155,23.53)).lerp(v(.16,-.75,.64),trail)
 shoulder(c,w*.096*prep*(1-trail),w*(-.08+.25*cast)*(1-trail))
 const cheer=ease(t,23.96,24.55)
 upper.lerp(v(-.85,-.18,.43),cheer)
 fore.lerp(v(.10,.76,.68),cheer)
 const hand=snowOrientation(t,girl)
 hand.slerp(basis(v(-.16,.92,.34),v(.68,-.12,.74),-1),cheer)
 carry(c,w,upper,fore,hand,.28)
 // The index and little finger follow different radii. Wrap the pads
 // around the packed snow, then extend as the ball leaves the hand.
 const curl=windowAt(t,18.75,19.18,release-.023,release+.106)
 const base=ai ? [.237,.338,.212,.394] : [.481,.266,.232,.325]
 const tip=ai ? [.451,.490,.423,.466] : [.560,.433,.392,.444]
 fingers(c,ai,w*(1-cheer),i=>{
  if(i===4)return ai ? [.1+.268*curl,.1+.243*curl,-.192] : [.1+.057*curl,.1+.131*curl,-.535]
  return [T.MathUtils.lerp(.06,base[i],curl),T.MathUtils.lerp(.09,tip[i],curl),(1.5-i)*(.10-.048*curl)]
 })
}

// The rubber ear pads sit at x=±.33 in HelmetAssembly space. Move the
// assembly from the head first, solve both arms to its sides, then release.
export function lift(t,girl,ai,helmet,rest){
 const size=ai ? 0.48 : 1,head=girl.bones.Head
 const up=ease(t,17.10,17.59),tip=ease(t,17.38,17.94)
 const drop=ease(t,17.64,18.41)
 const origin=head.localToWorld(v(0,(ai ? -.055 : 0)+(ai ? 0.136 : .148)*up,(ai ? 0.004 : 0)-.075*tip))
 const brim=rot(head).multiply(axis(X,-.29*tip))
 const land=v(-.99,ai ? -.038 : -.095,-.14).add(rest)
 const final=q().setFromEuler(new T.Euler(.06,.62,.08))
 const p=origin.clone().lerp(land,drop*drop)
 p.x-=.43*drop*(1-drop)
 p.z-=1.64*drop*(1-drop)
 const orient=brim.clone().slerp(final,drop)
 helmet.position.copy(p)
 helmet.quaternion.copy(orient)
 helmet.scale.setScalar(size)
 if(t>18.41&&t<18.7)helmet.position.y+=.018*Math.sin((t-18.41)*Math.PI/.29)*(1-(t-18.41)/.29)
 if(t<=16.46||t>=18.62)return
 for(const id of ['L','R']){
  const c=chain(girl,id),s=c.s
  const w=windowAt(t,16.46,17.065,18.14,18.62)
  const target=v(s*(.327*size+(ai ? 0.020 : .050)),.214*size-(ai ? 0.078 : .076),-.013*size)
  // Once the brim clears the hair the palms open outwards. Keep both
  // wrists forward of the shoulders as they descend, clear of the falling hat.
  const approach=windowAt(t,16.47,16.71,16.79,17.045)
  const exit=ease(t,17.51,18.28)
  const open=windowAt(t,17.51,17.91,17.93,18.42)
  const dropHand=girl.world([s*.335,ai ? 0.696 : .54,.075])
  // Transition out of the helmet's frame before gravity takes over.
  target.applyQuaternion(brim).add(origin)
   .addScaledVector(girl.dir([s,0,0]),.055*open+(ai ? .031 : .096)*approach)
   .lerp(dropHand,exit)
   .addScaledVector(girl.dir([0,0,1]),.189*open)
  const facing=brim.clone().multiply(basis(v(-s*.04,1,0),v(-s,0,0),s))
  const forward=basis(girl.dir([s*.23,.08,1]),girl.dir([-s,.08,0]),s)
  const down=basis(girl.dir([s*.12,-1,.23]),girl.dir([-s,.04,.17]),s)
  facing.slerp(forward,ease(t,17.55,17.99)).slerp(down,ease(t,17.9,18.42))
  const high=windowAt(t,16.48,17.22,17.58,18.34)
  shoulder(c,(ai ? .11 : .25)*high,.11*high)
  const outward=girl.dir([s*.72,-.83,-.21])
  const elbow=outward.lerp(Y.clone().applyQuaternion(facing),.64*high)
  // The supporting hand travels out and up, not through the armpit.
  const transition=id==='L' ? windowAt(t,16.46,16.68,16.78,17.04) : 0
  reach(c,target,facing,elbow,w,w,.86*transition)
  limitWrist(c,transition,.39)
  fingers(c,ai,w,i=>i===4 ? [-.26,.08,-.33] : [ai ? 0.14 : .31,.19,(1.5-i)*.06])
 }
}
