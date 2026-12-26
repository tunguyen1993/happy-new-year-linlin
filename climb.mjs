// Em's climb of 2026, planted foot by planted foot: a boot that is down stays where it was put and carries her, the other one swings.
// Pure function of base time tb. Two footfalls a month, 22 in all, along the same trail as the stars.
import * as T from 'three'
import {STEPS,FLAG,trail} from './hill-shape.mjs?v=2027v11'
import {pose} from './story-actor.mjs'
const sin=Math.sin,cos=Math.cos,PI=Math.PI,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),lerp=(a,b,w)=>a+(b-a)*w
const ss=(t,a,b)=>{const x=clamp((t-a)/(b-a));return x*x*(3-2*x)}
export const CLIMB0=121.75,MONTH=.90,N=22,FALL=MONTH/2,CLIMB1=CLIMB0+(N+1)*FALL
const TURN0=120.85,TURN1=CLIMB0,END0=CLIMB1+.22,END1=END0+1.15,YAW0=.72,YAW2=.18
export const SUMMIT_AT=STEPS[11]
// The trail, continued a little past both ends.
const at=k=>{const s=k/N,p=trail(clamp(s));if(s<0||s>1){const a=trail(s<0?0:.97),b=trail(s<0?.03:1),q=(s<0?s:s-1)/.03;return [p[0]+(b[0]-a[0])*q,p[1]+(s<0?0:0),p[2]+(b[2]-a[2])*q]}return p}
// Which way she faces while walking: along the trail, opened a little towards the camera. Never wraps.
const heading=k=>{const a=at(k-2.7),b=at(k+2.7);return PI-Math.atan2(b[0]-a[0],-(b[2]-a[2])*.45)}
const side=k=>k%2?1:-1 // odd footfalls are the left boot (+x of the actor)
// A boot on the snow. The first and the last pair are simply the way she stands before setting off and after arriving.
const boot=(p,h,s,w,toe)=>({x:p[0]+s*w*cos(h),y:p[1],z:p[2]-s*w*sin(h),yaw:h+s*toe,lift:0,pitch:0})
const foot=k=>k<=0?boot(at(-.5),heading(0),side(k),.112,.2):k>=N?boot(at(N),heading(N),side(k),.112,.2):boot(at(k),heading(k),side(k),.088,.14)
// Turning on the spot: small alternating steps, the body leads and the boots follow.
const shuffle=(p,a,b,u,n)=>{const f=[0,1].map(i=>{let y=a;let lift=0;for(let j=0;j<n;j++)if(j%2===i){const e=ss(u,j/n,(j+1)/n),to=lerp(a,b,Math.min(1,(j+2)/n));y=lerp(y,to,e);lift+=sin(PI*e)*.034}
 const s=i?1:-1;return {x:p[0]+s*.112*cos(y),y:p[1],z:p[2]-s*.112*sin(y),yaw:y+s*.2,lift,pitch:lift*2.2}});return {yaw:lerp(a,b,ss(u,0,.92)),feet:f}}
const gait=tb=>{const x=(tb-CLIMB0)/FALL,k=Math.floor(x);return {k,u:x-k,x}}
export const climbing=tb=>tb>TURN0&&tb<END0
export const onHill=tb=>tb>TURN0-1.6&&tb<138.65
// Where the hips are over the trail; the body waits over the new boot, then pushes up.
const root=x=>{const k=Math.floor(x),u=x-k;if(k<=0)return -.5+u*u*(3-2*u)+.53*(u*u*u-u*u);if(k>=N)return N-.5+.53*(u*u*u-2*u*u+u)+.5*u*u*(3-2*u);return k-.5+u-.075*sin(2*PI*u)}
export function climb(tb,P){
 if(!onHill(tb))return P
 let pos,yaw,feet,g=null,w=0
 if(tb<CLIMB0){const p=at(-.5);pos=[p[0],p[1],p[2]];const s=shuffle(pos,YAW0,heading(0),clamp((tb-TURN0)/(TURN1-TURN0)),4);yaw=s.yaw;feet=s.feet
 }else if(tb<CLIMB1){g=gait(tb);const {k,u,x}=g,r=root(x),p=at(r);pos=[p[0],p[1],p[2]];yaw=heading(clamp(r,0,N));w=ss(tb,CLIMB0,CLIMB0+.7)
  const e=ss(u,.10,.86),from=foot(k-1),land=foot(k+1),pl=foot(k)
  const up=Math.max(0,land.y-from.y),lift=sin(PI*Math.pow(e,.82))*(.058+up*.34)
  const sw={x:lerp(from.x,land.x,e),y:lerp(from.y,land.y,Math.pow(e,.85)),z:lerp(from.z,land.z,e),yaw:lerp(from.yaw,land.yaw,e),lift,pitch:.34*ss(u,0,.16)*(1-ss(u,.22,.55))-.20*ss(u,.45,.70)*(1-ss(u,.84,.98))}
  feet=side(k+1)>0?[pl,sw]:[sw,pl]
 }else{const p=at(N);pos=[p[0],p[1],p[2]];const s=shuffle(pos,heading(N),YAW2,clamp((tb-END0)/(END1-END0)),6);yaw=s.yaw;feet=s.feet;w=1-ss(tb,CLIMB1,CLIMB1+.5)}
 // ankle goals in her own frame
 const c=cos(yaw),n=sin(yaw),loc=(x,y,z)=>{const dx=x-pos[0],dz=z-pos[2];return [dx*c-dz*n,y-pos[1],dx*n+dz*c]}
 const [R,L]=feet,ank=f=>{const q=loc(f.x,f.y,f.z);return [q[0],.066+q[1]+f.lift+.06*Math.abs(sin(f.pitch)),q[2]]}
 const o={at:pos,yaw:[yaw],Lk:ank(L),Rk:ank(R),Lt:[L.yaw-yaw,L.pitch,0],Rt:[R.yaw-yaw,R.pitch,0],planted:true}
 if(g||w>0){
  const x=g?g.x:N,u=g?g.u:0,k=g?g.k:N,s=side(k)
  // She climbs like someone young and determined: back straight, chest open, eyes on the flag, arms swinging from the shoulder.
  // Months 4 to 6 were the hard ones: the arms drive harder and the face sets, but she never stoops.
  const m=x/2,hard=ss(m,2.4,3.4)*(1-ss(m,5.8,7.2)),proud=ss(m,7.5,10.5)
  const carry=s*cos(PI*(u-.5)),sw=-cos(PI*u)*s // weight over the standing boot; -1..1 which arm is forward
  const lz=o.Lk[2],rz=o.Rk[2],drive=clamp((rz-lz)/.26,-1,1)
  const mixv=(a,b)=>a.map((v,i)=>lerp(b?.[i]??0,v,w))
  o.hips=mixv([.024*carry,-.016-.004*hard-.014*cos(2*PI*u),.026],P.hips)
  o.tilt=mixv([.015+.02*hard,.12*drive,-.035*carry],P.tilt)
  o.spine=mixv([-.035+.03*hard-.03*proud,-.26*drive,.03*carry],P.spine)
  // She watches the flag, checks the footing in the hard months, and twice looks back over her shoulder at Anh.
  const back=ss(m,.15,.5)*(1-ss(m,.95,1.3))+ss(m,6.0,6.5)*(1-ss(m,7.3,7.8)),to=-1,open=clamp((yaw-PI)/.55,-1,1)*(1-back)
  o.head=mixv([-.10-.03*cos(2*PI*u)+.06*back,.14*drive+to*.80*back+.92*open,.02*carry-.05*back],P.head)
  o.spine[1]+=(to*.22*back+.10*open)*w
  const arm=(id,d,q)=>{const f=Math.max(0,q),b=Math.max(0,-q);o[id+'h']=mixv([d*(.275-.085*f+.02*b),.535+.27*f+.05*b+.04*hard*f,.045+(.27+.03*hard)*q],P[id+'h']);o[id+'e']=mixv([d*.45,-.55,-1],P[id+'e']);o[id+'c']=[0,lerp(P[id+'c'][1],.78+.12*hard,w),0]}
  arm('L',1,drive);arm('R',-1,-drive)
  const puff=.5+.5*sin(PI*x),smile=.55+.45*proud
  o.face=mixv([clamp(.55*proud+.55*back),clamp(smile-.55*hard*.4),.10*hard*puff,0,0,-.38*back+.25*open,.30*(1-hard)*(1-back)+.05,.30+.30*back+.25*proud,.26*hard],P.face)
 }
 return pose(P,o)
}
// The flag pole at a given height, as a hand goal for someone standing at the summit.
export const poleGrip=(h,yaw)=>{const x=FLAG[0]+sin(.04)*h-SUMMIT_AT[0],z=FLAG[2]-SUMMIT_AT[2],y=FLAG[1]+cos(.04)*h-SUMMIT_AT[1];return [x*cos(yaw)-z*sin(yaw),y,x*sin(yaw)+z*cos(yaw)]}
