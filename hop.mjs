// Em jumping for joy after the snowball: every jump is loaded by the knees, pushed off the toes, flown, and caught by the knees again.
// Pure function of film time t.
import {add} from './story-actor.mjs'
const clamp=x=>Math.min(1,Math.max(0,x)),ss=(t,a,b)=>{const x=clamp((t-a)/(b-a));return x*x*(3-2*x)}
const G=7.2,air=h=>2*Math.sqrt(2*h/G)
// [take-off, height in m]
export const HOPS=[[24.92,.085],[25.72,.120],[26.62,.060],[27.42,.110]]
export const LANDINGS=HOPS.map(([t,h])=>t+air(h))
export function hopping(t,P){
 if(t<24.4||t>28.6)return P
 let y=0,load=0,toe=0,tuck=0,up=0
 for(const [t0,h] of HOPS){
  const T=air(h),u=t-t0,k=Math.min(1,.55+h*4.2)
  if(u<-.42||u>T+.5)continue
  load+=k*ss(u,-.36,-.13)*(1-ss(u,-.12,.01))+k*.92*ss(u,T-.01,T+.10)*(1-ss(u,T+.11,T+.40)) // down to spring, down to catch
  toe=Math.max(toe,ss(u,-.11,0)*(1-ss(u,T*.55,T*.92)))
  if(u>0&&u<T){const x=u/T;y=4*h*x*(1-x);tuck=Math.sin(Math.PI*x)*(.018+h*.42);up=Math.sin(Math.PI*x)}
 }
 load=Math.min(1,load)
 const heel=.060*toe,foot=heel+tuck,swing=.10*up-.115*load
 const p=add(P,{at:[0,y,0],hips:[0,-.092*load+.010*toe,-.040*load],tilt:[.10*load,0,0],spine:[.13*load-.07*up,0,0],head:[-.15*load+.03*up,0,0],
  Lk:[0,foot,-.012*toe-.035*tuck],Rk:[0,foot*.94,-.012*toe-.060*tuck],Lt:[.05*load,.55*toe,0],Rt:[-.05*load,.62*toe,0],
  Lh:[.03*up,swing,-.05*load],Rh:[-.03*up,swing,-.05*load]})
 p.planted=true;p.off=y+tuck+heel*.45 // how high the soles are meant to be off the snow
 return p
}
