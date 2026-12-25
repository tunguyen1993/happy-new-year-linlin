import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import validator from 'gltf-validator'
import {build} from './model.mjs'
import fs from 'node:fs'
globalThis.FileReader=class {async readAsArrayBuffer(blob){this.result=await blob.arrayBuffer();this.onloadend?.()}}
const scene=new T.Scene(),mats=new Map(),pi=Math.PI
function group(name,x,y,z=0){const g=new T.Group();g.name=name;scene.add(g);g.position.set(x,y,z);return g}
function put(g,geom,color,x,y,z,r=.59){
 const id=color+'_'+r
 if(!mats.has(id))mats.set(id,new T.MeshStandardMaterial({color,roughness:r,side:T.DoubleSide}))
 const mesh=new T.Mesh(geom,mats.get(id));g.add(mesh);mesh.position.set(x,y,z);return mesh
}
function oval(g,c,x,y,z,r,h=r,d=r){return put(g,new T.SphereGeometry(1,26,18),c,x,y,z).scale.set(r,h,d)}
function bar(g,c,x,y,z,w,h,d,e=.003){return put(g,new RoundedBoxGeometry(w,h,d,2,e),c,x,y,z)}
const {widgets}=build()
const ball=widgets.Snow;ball.name='Snowball';ball.geometry.center();scene.add(ball);ball.position.set(.22,.09,0)
for(const [i,id] of ['L','R'].entries()){
 const g=group('Popper_'+id,.42+i*.17,.08)
 const horn=widgets.Party.clone();horn.name='Horn_'+id;g.add(horn)
 const tip=new T.Object3D();tip.name='Burst_'+id;tip.position.set(0,.142,0);g.add(tip)
}
const cocoa='#50291c',cream='#ffebca',slate='#272739',red='#bc322f',snow='#ecf5fc'
for(const [id,x,tint,s] of [['Em',-.31,'#589058',-1],['Anh',-.03,'#dd7238',1]]){
 const cup=group('Cup_'+id,x,.084)
 const points=[[0,-.083],[.046,-.083],[.066,-.076],[.076,-.047],[.083,.063],[.081,.079],[.077,.082],[.073,.079],[.072,.056],[.063,-.039],[.056,-.068],[0,-.068]]
 put(cup,new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),56),tint,0,0,0,.23)
 put(cup,new T.TorusGeometry(.077,.0021,8,48),cream,0,.081,0).rotation.x=pi/2
 put(cup,new T.CylinderGeometry(.072,.072,.003,48),cocoa,0,.066,0,.34)
 for(let j=0;j<24;j++)oval(cup,cream,.055*Math.sin(j*.27),.0675,.055*Math.cos(j*.27),.0036+.0016*Math.cos(j*3),.002,.004)
 put(cup,new T.TorusGeometry(.045,.011,12,38),tint,s*.078,-.002,0,.21)
 for(const [name,u,v] of [['Rim',0,.081],['Handle',s*.123,-.002]]){
  const ob=new T.Object3D();ob.name=name+'_'+id;ob.position.set(u,v,0);cup.add(ob)
 }
}
const foam=group('Foam',-.2,.29)
for(let i=-5;i<=5;i++)oval(foam,'#fff6e2',.008*i,.006*Math.sin(i*1.73),0,.013,.01,.0091)
const man=group('Snowman',-.63,0)
oval(man,snow,0,.195,0,.205,.195,.18)
oval(man,snow,0,.518,0,.161,.167,.157)
for(const s of [-1,1]){
 oval(man,slate,.054*s,.548,.143,.013)
 bar(man,'#75452b',.212*s,.265,0,.018,.188,.021).rotation.z=-.92*s
}
for(let j=0;j<9;j++)oval(man,slate,(j-4)*.015,.471+.00148*(j-4)**2,.148,.0059)
for(const y of [.12,.216,.306])oval(man,slate,0,y,.181-.012*(y>.25),.018)
put(man,new T.ConeGeometry(.021,.107,24),'#ee812e',0,.515,.198).rotation.x=pi/2
oval(man,red,0,.642,0,.163,.116,.164);oval(man,snow,.037,.768,0,.047)
for(const [y,r,w] of [[.609,.154,.017],[.38,.128,.041],[.351,.129,.025]])put(man,new T.TorusGeometry(r,w,14,52),red,0,y,0).rotation.x=pi/2
bar(man,red,-.089,.31,.142,.073,.165,.024,.011).rotation.z=-.22
function digits(g,s,cx,cy,z,u,ink){
 const seg={0:'012345',1:'12',2:'01643',6:'056432',7:'012'}
 for(let i=0;i<s.length;i++)for(const n of seg[s[i]]){
  const j=Number(n),[a,b]=[[0,2],[1,1],[1,-1],[0,-2],[-1,-1],[-1,1],[0,0]][j]
  const x=cx+(3.34*(i-(s.length-1)*.5)+a)*u
  bar(g,ink,x,cy+b*u,z,(a===0?2.22:.42)*u,(a===0?.42:2.22)*u,.0018,.0006)
 }
}
const sign=group('Score100',-.307,.437)
bar(sign,'#795035',0,-.113,-.014,.019,.26,.016)
bar(sign,'#d69751',0,0,0,.263,.139,.018,.01)
bar(sign,'#fdcf89',0,0,.008,.24,.118,.005)
for(const i of [-1,1])digits(sign,'100',i*.051,-i*.023,.011,.011,'#60291e')
bar(sign,'#60291e',0,0,.012,.0064,.078,.002).rotation.z=-.68
const note=group('Note',.099,.376);bar(note,'#ffedc9',0,0,0,.31,.164,.004)
digits(note,'2026',-.077,0,.003,.0092,'#67403c');digits(note,'2027',.077,0,.003,.0092,'#67403c')
bar(note,'#8b4240',0,0,.003,.033,.003,.002)
for(const i of [-1,1])bar(note,'#8b4240',.012,.005*i,.003,.015,.003,.002).rotation.z=-i*.7
const flag=group('Flag2026',.371,.326)
bar(flag,'#9f6239',0,.21,0,.015,.585,.015)
oval(flag,'#fdd994',0,.518,0,.018)
bar(flag,'#b93538',.149,.39,0,.298,.198,.007)
digits(flag,'2026',.151,.39,.006,.019,'#ffe392')
for(const o of scene.children){
 const cache=new Map()
 for(const item of o.children.slice())if(item.isMesh&&!item.material.vertexColors){
   const key=item.material
   if(!cache.has(key))cache.set(key,[])
   const geom=item.geometry.index?item.geometry.toNonIndexed():item.geometry.clone()
   geom.deleteAttribute('uv')
   item.updateMatrix()
   geom.applyMatrix4(item.matrix)
   cache.get(key).push(geom)
   o.remove(item)
 }
 for(const [material,list] of cache){
  const {mergeGeometries,mergeVertices}=await import('three/addons/utils/BufferGeometryUtils.js')
  const g=mergeVertices(mergeGeometries(list),1e-6)
  g.normalizeNormals()
  o.add(new T.Mesh(g,material))
 }
}
const bin=await new GLTFExporter().parseAsync(scene,{binary:true})
const bytes=new Uint8Array(bin),{issues}=await validator.validateBytes(bytes)
if(issues.numErrors||issues.numWarnings)throw Error(JSON.stringify(issues.messages.slice(0,3)))
const gltf=await new GLTFLoader().parseAsync(bin,'')
console.log('Props',bytes.length,'0 errors 0 warnings',gltf.scene.children.map(o=>o.name))
fs.writeFileSync('Props.glb',bytes)
