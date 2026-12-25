// Worked example for story-next.mjs: joined hands (page 5) into raised poppers (page 6). Copy over story-next.mjs to try it.
// It is a technical sample, not final acting: no confetti colours, no fireworks, sky still at dusk.
import * as T from 'three'
import {find,hold} from './rig.mjs'
import {pose,add} from './story-actor.mjs'
export const EXTRA=9
const FIST={Rf:[-.1,.3,1],Rp:[1,0,0],Rc:[1,.9,0],Re:[-1,-.6,-.2]},FISTL={Lf:[.1,.3,1],Lp:[-1,0,0],Lc:[1,.9,0],Le:[1,-.6,-.2]}
const JOY=[1,0,0,0,0,0,.3,.6,0]
export const em=last=>[
 [36.5,last],
 [37.4,pose(last,{...FIST,yaw:[.2],Rh:[-.34,.62,.2],head:[-.05,0,0]})],
 [38.2,pose(last,{...FIST,yaw:[.12],Rh:[-.4,.98,.14],head:[-.12,0,-.05],face:JOY})],
 [43,pose(last,{...FIST,yaw:[.12],Rh:[-.4,.96,.14],head:[-.14,0,-.05],face:JOY})]]
export const boy=last=>[
 [36.7,last],
 [37.6,pose(last,{...FISTL,yaw:[-.2],Lh:[.34,.62,.2],head:[0,0,0]})],
 [38.4,pose(last,{...FISTL,yaw:[-.12],Lh:[.4,1,.14],head:[-.06,0,.05],face:JOY})],
 [43,pose(last,{...FISTL,yaw:[-.12],Lh:[.4,.98,.14],head:[-.08,0,.05],face:JOY})]]
export const cam=(last,shot)=>[
 [35.4,shot([.03,.8,2.2],[.03,.6,.33],24)],[36.6,shot([.03,.8,2.1],[.03,.6,.33],24)],
 [38.4,shot([0,1.25,8.6],[.02,1.05,.2],24)],[43,shot([0,1.25,8.3],[.02,1.05,.2],24)]]
export const lines=[[34.6,36.9,'Thôi, mình làm hòa nhé.<br>Cho anh nắm tay em đón giao thừa.'],[38.6,43,'Chúc mừng năm mới, em!<br>Happy New Year 2027']]
const POP=38.5,poppers=[]
export function init(kit){
 for(const [id,actor,grip] of [['R',kit.girl,'Grip_R'],['L',kit.boy,'Grip_L']]){
  const p=find(kit.props,'Popper_'+id);hold(p,actor.bones[grip]);p.rotation.x=Math.PI/2
  p.traverse(m=>{if(m.isMesh){m.castShadow=true;m.frustumCulled=false}});poppers.push([p,find(p,'Burst_'+id)])
 }
}
export function frame(t,kit){
 poppers.forEach(([p,tip],i)=>{const s=kit.step(t,37,37.3);p.visible=s>.01;p.scale.setScalar(Math.max(.001,s))
  if(t>POP)kit.burst(40,2000+i*100,t-POP,1.6,tip.getWorldPosition(new T.Vector3()),new T.Vector3(i?.2:-.2,1,.2),1.6,.8,.02)})
}
export function reach(t,hands){}
export function look(t,set){}
