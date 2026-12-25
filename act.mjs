// "Anh ngắm em" · seamless 8 s acting loop. Call on freshly posed roots every frame.
import {face} from './rig.mjs'
const LOOP=8,TAU=Math.PI*2
const ease=x=>x*x*x*(x*(6*x-15)+10)
// Eased track [time,value,...]. Holds outside its ends, so first value must equal last value.
function key(t,...k){
 if(t<=k[0])return k[1]
 for(let i=2;i<k.length;i+=2)if(t<k[i])return k[i-1]+(k[i+1]-k[i-1])*ease((t-k[i-2])/(k[i]-k[i-2]))
 return k[k.length-1]
}
// Gaze track: every [time,value] is a 70 ms jump followed by a fixation.
function saccade(t,...k){
 let v=k[1]
 for(let i=0;i<k.length;i+=2)v+=(k[i+1]-(i?k[i-1]:k[1]))*ease(Math.min(1,Math.max(0,(t-k[i])/.07)))
 return v
}
// Lids drop fast and open slower.
const blink=(t,...at)=>Math.max(...at.map(a=>key(t,a,0,a+.075,1,a+.11,1,a+.29,0)))
const wave=(t,cycles,phase=0)=>Math.sin(TAU*(cycles*t/LOOP+phase))
const breath=(t,cycles,phase)=>{const p=TAU*(cycles*t/LOOP+phase);return Math.sin(p+.4*Math.sin(p))}

// d is the side the partner stands on: girl +1 (+X), boy -1 (-X). Positive yaw and lean go toward them.
function body(root,d,c){
 const get=n=>root.getObjectByName(n),k=d>0?'R':'L'
 const rot=(name,x=0,y=0,z=0)=>get(name).rotateY(d*y).rotateX(x).rotateZ(-d*z)
 rot('Spine',c.bow*.35-c.air*.006,c.spine,c.lean)
 rot('Chest',c.bow*.65-c.air*.014+c.laugh*.016,c.chest,c.lean*.5)
 rot('Neck',c.nod*.35+c.air*.007,c.neck,c.tilt*.35)
 rot('Head',c.nod*.65+c.air*.008-c.laughLate*.02,c.head,c.tilt*.65)
 // Outside arm only. The inside arm belongs to the IK pass.
 rot('Clavicle_'+k,0,0,c.shrug+c.air*.014+c.laugh*.014)
 rot('Arm_'+k,-c.reach*.3,c.reach*c.inward,c.reach*c.elbow)
 rot('Forearm_'+k,-c.reach*c.bend-c.air*.012-c.laughLate*.018)
 rot('Hand_'+k,c.wrist,c.reach*.18)
 ;['Index','Middle','Ring','Little'].forEach((n,i)=>{
  const curl=c.curl(i*.055)
  get(n+'1_'+k).rotateZ(d*curl)
  get(n+'2_'+k).rotateZ(d*curl*.8)
 })
 // Eyes cover whatever the turn has not reached yet, so they lead and then recentre by themselves.
 const eye=d*Math.tanh((c.gaze-c.spine-c.chest-c.neck-c.head)/.42)
 face(root,{
  Blink:c.lid,LookLeft:(1-c.lid)*Math.max(0,eye),LookRight:(1-c.lid)*Math.max(0,-eye),
  LookUp:Math.max(0,c.rise),LookDown:Math.max(0,-c.rise),
  BrowUp:c.brow,SoftSmile:c.smile*(1-Math.min(1,c.joy*2.5)),Joy:c.joy,Surprise:c.gasp??0
 })
}

function boyActs(root,t){
 // Turns to her, stays, and is the last one to look away.
 const turn=lag=>key(t-lag,1.08,0,2.02,1,6.22,1,7.3,0)
 const giggle=q=>key(q,4.45,0,4.75,1,5,1,5.6,0)*Math.sin(TAU*3.3*(q-4.45))
 const hand=lag=>key(t-lag,2.3,0,3.15,1,4.1,.8,4.7,1,5.9,1,7.1,0)
 body(root,-1,{
  neck:.15*turn(0),head:.27*turn(.09),chest:.09*turn(.25),spine:.06*turn(.4),
  gaze:saccade(t,0,0,.72,.4,.98,.92,2.55,.86,3.45,.94,4.95,.6,5.3,.92,6.12,.48,6.5,.2,6.95,0),
  rise:saccade(t,0,.1,.72,0,2.55,-.12,3.45,0,4.95,-.55,5.3,0,6.12,-.15,6.95,.1),
  lean:.024*turn(.45)+.005*wave(t,1,.1),
  bow:key(t,1.4,0,2.6,.03,6.3,.03,7.4,0),
  // A small dip carries each turn on an arc.
  nod:key(t,1.1,0,1.5,.045,2.15,.012,4.7,.012,5.02,.06,5.5,.02,6.2,.02,6.7,.05,7.4,0)+.005*wave(t,2,.3),
  tilt:key(t,2,0,3.2,.06,6.2,.06,7.4,0)+.007*wave(t,1,.35),
  air:breath(t,2,.04),laugh:giggle(t),laughLate:giggle(t-.07),
  shrug:key(t,1.5,0,2.1,.03,3.1,-.035,4.5,-.035,4.95,.03,5.7,-.02,7.2,0),
  reach:hand(0),bend:.52,inward:.3,elbow:.05,
  wrist:.12*hand(.14)-.06*hand(0)+.012*wave(t,2,.6),
  curl:lag=>.03+.2*hand(.1+lag)+.05*key(t-lag,4.8,0,5.05,1,5.5,0)+.02*wave(t-lag,2),
  lid:Math.max(blink(t,1.02,3.3,6.14,7.55),key(t,4.5,0,4.8,.12,5.2,.12,5.7,0)),
  brow:key(t,.95,.05,1.3,.3,2.6,.14,3.5,.14,3.85,.4,4.8,.18,6.2,.18,7.2,.05),
  smile:key(t,1.5,.97,2.9,1,6.2,1,7.6,.97),
  joy:key(t,4.3,0,4.75,.42,5.05,.42,5.8,0)
 })
}

function girlActs(root,t){
 // Feels his look, peeks, looks down shyly, then turns and laughs with him.
 const turn=lag=>key(t-lag,3.62,0,4.42,1,5.86,1,6.95,0)
 const giggle=q=>key(q,4.2,0,4.5,1,5,.85,5.65,0)*Math.sin(TAU*3.7*(q-4.2))
 const hand=lag=>key(t-lag,3.45,0,4.35,1,5.35,1,6.7,0)
 body(root,1,{
  neck:.13*turn(0),head:.23*turn(.09),chest:.07*turn(.25),spine:.045*turn(.4),
  gaze:saccade(t,0,0,.55,-.12,1.75,.06,2.72,.42,2.98,.85,3.28,.16,3.56,.86,4.95,.55,5.22,.86,5.76,.42,6.15,.16,6.6,0),
  rise:saccade(t,0,.12,.55,.28,1.75,.12,2.72,0,2.98,.12,3.28,-.6,3.56,.1,4.95,-.4,5.22,.08,5.76,-.35,6.6,.12),
  lean:.018*turn(.45)-.012*key(t,3,0,3.4,1,4.1,0)+.005*wave(t,1,.6),
  bow:key(t,3.9,0,4.55,.05,5.1,.045,6.3,0),
  nod:key(t,2.85,0,3.1,-.015,3.45,.085,4.1,.02,4.62,.085,5.35,.025,5.85,.025,6.35,.06,7.2,0)+.005*wave(t,3,.1),
  tilt:key(t,3.1,0,3.5,-.03,4.5,.06,5.8,.05,7.1,0)+.007*wave(t,1,.85),
  air:breath(t,3,.2),laugh:giggle(t),laughLate:giggle(t-.07),
  shrug:key(t,2.95,0,3.4,.07,4,.03,4.5,.075,5.3,.04,6.6,0),
  reach:hand(0),bend:1.15,inward:.55,elbow:.06,
  wrist:.2*hand(.14)-.1*hand(0)+.012*wave(t,3,.4),
  curl:lag=>.03+.26*hand(.1+lag)+.02*wave(t-lag,2,.5),
  lid:Math.max(blink(t,.5,2.05,3.24,5.78,7.3),key(t,4.42,0,4.56,1,4.84,1,5.04,0)),
  brow:key(t,2.7,.06,2.95,.5,3.4,.2,4.3,.42,5.2,.25,6.8,.06),
  smile:key(t,2.98,.97,3.6,1,6,1,7.4,.97),
  joy:key(t,3.95,0,4.45,.8,4.95,.7,5.85,0),
  gasp:key(t,2.8,0,2.98,.16,3.3,0)
 })
}

export function act(girl,boy,t){
 t=((t%LOOP)+LOOP)%LOOP
 girlActs(girl,t)
 boyActs(boy,t)
}
