import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import * as T from 'three'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {find,face,prepareEm,transfer,hold} from './rig.mjs'
globalThis.self=globalThis // GLTFLoader reads self.URL once a GLB carries images
globalThis.createImageBitmap??=async()=>({width:128,height:128,close(){}})
const [em,anh,ski,props]=await Promise.all(['Em','Anh','Em-Ski','Props'].map(async x=>{
 const buf=fs.readFileSync(x+'.glb')
 return (await new GLTFLoader().parseAsync(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.length),'')).scene
}))
const world=new T.Scene()
world.add(ski,anh,props)
ski.position.set(-.7,.0294,.5)
ski.rotation.y=.52
anh.position.set(.4,0,.5)
const bones=o=>{const a=[];o.traverse(n=>{if(n.isBone)a.push(n.name)});return a.sort()}
assert.deepEqual(bones(em),bones(anh));assert.deepEqual(bones(ski),bones(anh))
for(const actor of [em,anh,ski]){
 assert.equal(bones(actor).length,45)
 for(const name of ['Eyes','Mouth']){
   const m=find(actor,name)
   for(const k of Object.keys(m.morphTargetDictionary)){
    face(actor,{[k]:1})
    assert.equal(m.morphTargetInfluences[m.morphTargetDictionary[k]],1)
    const attr=m.geometry.morphAttributes.position[m.morphTargetDictionary[k]]
    assert([...attr.array].every(Number.isFinite) && attr.array.some(v=>Math.abs(v)>.0005))
   }
 }
 face(actor)
}
function check(o,to){
 o.updateWorldMatrix(true,true);const before=o.matrixWorld.clone()
 transfer(o,to)
 assert(Math.max(...before.elements.map((e,i)=>Math.abs(e-o.matrixWorld.elements[i])))<1e-6,o.name)
}
const outfit=prepareEm(ski,em)
check(find(ski,'Ski_L'),world)
check(find(ski,'Ski_R'),world)
check(find(ski,'Pole_L'),world)
check(find(ski,'Pole_R'),world)
check(outfit.helmet,find(ski,'Hand_L'))
outfit.showLongHair()
assert(outfit.hair.visible&&!outfit.short.visible)
check(outfit.helmet,world)
const ball=find(props,'Snowball');hold(ball,find(ski,'Grip_R'));check(ball,world)
for(const [o,name] of [[anh,'Anh'],[ski,'Em']]){
 const mug=find(props,'Cup_'+name),grip=find(o,'Grip_L')
 hold(mug,grip,'Handle_'+name)
 assert(find(mug,'Handle_'+name).getWorldPosition(new T.Vector3()).distanceTo(grip.getWorldPosition(new T.Vector3()))<1e-6)
 check(mug,world)
}
console.log('OK · 3 rigs × 45 bones, 27 morph controls, detachable skis, poles, helmet, hair, snowball and mug handles')
