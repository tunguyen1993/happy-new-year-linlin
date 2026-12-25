import {build} from './model.mjs'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {Scene, Vector3, Box3} from 'three'
import {writeFileSync} from 'node:fs'
import validator from 'gltf-validator'
import assert from 'node:assert/strict'
import {deflateSync,crc32} from 'node:zlib'
globalThis.self=globalThis // GLTFLoader reads self.URL once a GLB carries images
// GLTFExporter needs a canvas to embed the cloth and hair normal maps. Node only has to write them as PNG.
const chunk=(type,data)=>{const b=Buffer.concat([Buffer.from(type),data]),n=Buffer.alloc(4),c=Buffer.alloc(4);n.writeUInt32BE(data.length);c.writeUInt32BE(crc32(b));return Buffer.concat([n,b,c])}
globalThis.ImageData=class{constructor(data,width,height){Object.assign(this,{data,width,height})}}
globalThis.OffscreenCanvas=class{
 getContext(){return {translate(){},scale(){},putImageData:d=>{this.d=d}}}
 async convertToBlob(){
  const {data,width:w,height:h}=this.d,raw=Buffer.alloc((w*3+1)*h),head=Buffer.alloc(13)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)for(let c=0;c<3;c++)raw[y*(w*3+1)+1+x*3+c]=data[(y*w+x)*4+c]
  head.writeUInt32BE(w,0);head.writeUInt32BE(h,4);head[8]=8;head[9]=2
  return new Blob([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',head),chunk('IDAT',deflateSync(raw,{level:9})),chunk('IEND',Buffer.alloc(0))],{type:'image/png'})
 }
}
// The round-trip check below only inspects geometry and joints, so decoding is stubbed.
globalThis.createImageBitmap=async()=>({width:128,height:128,close(){}})
globalThis.FileReader=class {async readAsArrayBuffer(blob){this.result=await blob.arrayBuffer();this.onloadend?.()}}
const report=[]
for(const id of ['Em','Anh','Em-Ski']){
 const {figure,rig,bones}=build(id==='Anh',id==='Em-Ski')
 const root=new Scene()
 root.name=id
 root.add(...figure.children.slice())
 const data=await new GLTFExporter().parseAsync(root,{binary:true})
 const bytes=new Uint8Array(data)
 const {issues}=await validator.validateBytes(bytes)
 assert.equal(issues.numErrors+issues.numWarnings,0,id)
 console.log(id,bytes.length,issues.numErrors,issues.numWarnings,issues.messages.slice(0,3))
 const {scene,animations}=await new GLTFLoader().parseAsync(data,'')
 scene.updateMatrixWorld(true)
 const bounds=new Box3().setFromObject(scene,true)
 let tris=0,skinned=0
 const shapes={},names=new Set()
 scene.traverse(m=>{
   assert(!names.has(m.name),m.name);names.add(m.name)
   if(m.isSkinnedMesh){
    skinned++;const w=m.geometry.attributes.skinWeight
    for(let i=0;i<w.count;i++)assert(Math.abs(w.getX(i)+w.getY(i)+w.getZ(i)+w.getW(i)-1)<1e-6)
   }
   if(m.isMesh)tris+=m.geometry.index.count/3
   if(m.morphTargetDictionary)shapes[m.name]=Object.keys(m.morphTargetDictionary)
 })
 const joints=bones.map(b=>{const o=scene.getObjectByName(b.name);assert(o.isBone,b.name);return {name:o.name,parent:o.parent.name,position:o.position.toArray(),quaternion:o.quaternion.toArray()}})
 console.log(tris,skinned,bounds.min.toArray(),bounds.max.toArray(),shapes)
 assert.equal(animations.length,0)
 report.push({id,bytes:bytes.length,triangles:tris,skinned,shapes,bounds:[bounds.min.toArray(),bounds.max.toArray()],errors:issues.numErrors,warnings:issues.numWarnings,joints})
 writeFileSync(id+'.glb',bytes)
}
writeFileSync('validation.json',JSON.stringify(report,null,2))
