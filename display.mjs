import {build} from './model.mjs'
import {pose} from './present.mjs'
import fs from 'node:fs'
const result={}
for(const name of ['Em','Anh','Em-Ski']){
 const actor=build(name==='Anh',name==='Em-Ski')
 const read=()=>{actor.figure.updateMatrixWorld(true);return actor.bones.map(b=>b.matrixWorld.clone())}
 const original=read()
 pose(actor.figure,actor.boy,name==='Em-Ski')
 const posed=read()
 result[name]=Object.fromEntries(actor.bones.map((b,i)=>[b.name,posed[i].multiply(original[i].invert()).toArray()]))
}
fs.writeFileSync('presentation.json',JSON.stringify(result))
