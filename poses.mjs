import fs from 'node:fs'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import * as T from 'three'
import {find} from './rig.mjs'
import assert from 'node:assert/strict'
globalThis.self=globalThis // GLTFLoader reads self.URL once a GLB carries images
globalThis.createImageBitmap??=async()=>({width:128,height:128,close(){}})
const d=[]
for(const id of ['Em','Anh','Em-Ski']){
 const b=fs.readFileSync(id+'.glb'),{scene}=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')
 scene.updateMatrixWorld(true)
 const torso=find(scene,(id==='Anh'?'Anh':'Em')+'_Jacket')
 const base=torso.skeleton.boneInverses.map(b=>b.elements)
 if(id==='Em')d.push(base)
 if(id==='Em-Ski')assert.deepEqual(base,d[0])
 const weighted=new Set()
 scene.traverse(m=>{
  if(!m.isSkinnedMesh)return
  const {skinIndex:i,skinWeight:w}=m.geometry.attributes
  for(let j=0;j<i.count;j++)for(let c=0;c<4;c++)if(w.getComponent(j,c)>.01)weighted.add(m.skeleton.bones[i.getComponent(j,c)].name)
 })
 const desc=(m)=>{let names=[];m.traverse(q=>{if(q.isBone)names.push(q.name)});return names}
 const joints=desc(scene),unweighted=joints.filter(k=>!weighted.has(k))
 console.log(id,'deform',weighted.size,'no direct mesh weight',unweighted)
 const v=new T.Vector3()
 for(const boneName of ['Hand_L','Hand_R','Thumb1_L','Middle2_R','Head','Arm_L','Shin_L','Foot_R']){
  const bone=find(scene,boneName)
  const idx=torso.skeleton.bones.indexOf(bone)
  let samples=[]
  scene.traverse(m=>{
   if(!m.isSkinnedMesh||samples.length>=40)return
   const {skinIndex:i,skinWeight:w}=m.geometry.attributes
   for(let j=0;j<i.count&&samples.length<40;j++)if(i.getX(j)===idx&&w.getX(j)>.95)samples.push([m,j,m.getVertexPosition(j,new T.Vector3())])
  })
  const q=bone.quaternion.clone()
  bone.rotateX(.64)
  scene.updateMatrixWorld(true)
  const max=Math.max(...samples.map(([m,j,p])=>m.getVertexPosition(j,v).distanceTo(p)))
  assert(max>.001,boneName+' '+max)
  bone.quaternion.copy(q);scene.updateMatrixWorld(true)
 }
}
console.log('Matching Em inverse bind matrices and all 24 deformation checks OK.')
