import './png.mjs'
import {build} from './model.mjs'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {readFileSync,writeFileSync} from 'node:fs'
import validator from 'gltf-validator'
import {pose} from './present.mjs'
import {act} from './act.mjs'
globalThis.FileReader=class {async readAsArrayBuffer(b){this.result=await b.arrayBuffer();this.onloadend()}}
const scene=new T.Scene(),base=[],actors=[],tracks=[],times=[],V=T.Vector3,Q=T.Quaternion
const pos=o=>o.getWorldPosition(new V()),rot=o=>o.getWorldQuaternion(new Q())
for(const boy of [false,true]){
 const name=boy?'Anh':'Em'
 const {figure:r}=build(boy,false)
 scene.add(r);actors.push(r);pose(r,boy);r.position.x=boy?.389:-.389
 r.traverse(o=>{
  if(!o.isBone&&!o.morphTargetInfluences&&!['LongHair','Tail'].includes(o.name))return
  const p=o.position.clone(),q=o.quaternion.clone()
  base.push(()=>{o.position.copy(p);o.quaternion.copy(q)})
  for(const key of !o.morphTargetInfluences?['quaternion','position']:['morphTargetInfluences'])tracks.push({o,key,values:[]})
 })
}
function aim(a,b,target){
 const delta=new Q().setFromUnitVectors(pos(b).sub(pos(a)).normalize(),target.clone().sub(pos(a)).normalize())
 a.quaternion.copy(rot(a.parent).invert().multiply(delta).multiply(rot(a)))
}
function link(r,s,t){
 const get=k=>r.getObjectByName(k+(s===1?'_L':'_R'))
 const a=get('Arm'),b=get('Forearm'),h=get('Hand'),g=get('Grip')
 const target=new V(-s*.052,.573+.013*Math.sin(t*Math.PI/2),.093+s*.027)
 const wrist=new Q().setFromEuler(new T.Euler(-.32,-s*.89,s*.41))
 const end=target.clone()
 const start=pos(a),axis=end.clone().sub(start),d=axis.length(),l=start.distanceTo(pos(b)),m=pos(b).distanceTo(pos(h))
 if(d>l+m)throw Error('reach '+[s,t,d,l+m])
 axis.normalize()
 const along=(l*l-m*m+d*d)/(2*d)
 const bend=new V(-s*.35,0,-1);bend.addScaledVector(axis,-bend.dot(axis)).normalize()
 aim(a,b,start.addScaledVector(axis,along).addScaledVector(bend,Math.sqrt(l*l-along*along)))
 aim(b,h,end);h.quaternion.copy(rot(h.parent).invert().multiply(wrist))
 if(pos(h).distanceTo(target)>.0001)throw Error('grip')
}
for(let i=0;i<=240;i++){
 const t=i/30;times.push(t);base.forEach(reset=>reset())
 act(...actors,t);
 const w=t*Math.PI/4
 actors[1].getObjectByName('Tail').rotateZ(.055*Math.sin(3*w)+.02*Math.sin(5*w)).rotateY(.055*Math.cos(2*w))
 actors[0].getObjectByName('LongHair').rotateX(.018*Math.sin(3*w)).rotateZ(.012*Math.sin(4*w))
 link(actors[0],1,t);link(actors[1],-1,t)
 for(const {o,key,values} of tracks)values.push(...(o[key].toArray?.()??o[key]))
}
scene.traverse(o=>{if(o!==scene)o.name=(actors[0].getObjectById(o.id)?'Em_':'Anh_')+o.name})
for(const r of actors){for(const o of r.children.slice()){if(!o.isSkinnedMesh)o.position.add(r.position);scene.add(o)}scene.remove(r)}
const keys=[]
for(const {o,key,values:v} of tracks){
 const n=v.length/times.length
 if(!v.every(Number.isFinite)||v.slice(-n).some((x,i)=>Math.abs(x-v[i])>1e-4))throw Error('loop '+o.name+' '+key)
 if(v.every((x,i)=>Math.abs(x-v[i%n])<1e-6))continue
 const K=key==='quaternion'?T.QuaternionKeyframeTrack:key==='position'?T.VectorKeyframeTrack:T.NumberKeyframeTrack
 keys.push(new K(o.uuid+'.'+key,times,v))
}
const clip=new T.AnimationClip('AnhNgamEm',8,keys)
const data=await new GLTFExporter().parseAsync(scene,{binary:true,animations:[clip]})
const {issues}=await validator.validateBytes(new Uint8Array(data))
console.log(keys.length,issues.numErrors,issues.numWarnings,issues.messages.slice(0,2))
if(issues.numErrors)throw Error('invalid')
writeFileSync('AnhNgamEm.glb',new Uint8Array(data))
