// Accepts glTF.scene roots loaded by Three.js. No animation engine or global scene state.
export function find(root, name) {
  const obj = root.getObjectByName(name)
  if (!obj) throw new Error('Missing node '+name)
  return obj
}
export function face(root, values = {}) {
  const pair = ['Mouth','Eyes'].map(name=>find(root,name))
  const keys = new Set(pair.flatMap(m=>Object.keys(m.morphTargetDictionary)))
  for(const [key,v] of Object.entries(values)){
    if(!keys.has(key) || !Number.isFinite(v))throw new Error('Invalid shape '+key)
  }
  for (const m of pair) for (const [key,i] of Object.entries(m.morphTargetDictionary)){
    m.morphTargetInfluences[i] = Math.min(1,Math.max(0,values[key]??0))
  }
}
// Merge the long-hair option onto the existing Em-Ski rig. Call once at load.
export function prepareEm(skiRoot, hairDonor) {
  const head = find(skiRoot,'Head')
  const hair = find(hairDonor, 'LongHair').clone()
  const short = find(skiRoot,'ShortHair')
  hair.visible=false
  head.add(hair)
  const helmet=new skiRoot.constructor()
  helmet.name='HelmetAssembly'
  helmet.position.set(0,0,0);helmet.quaternion.identity();helmet.scale.setScalar(1)
  head.add(helmet)
  for(const name of ['Helmet','Rubber','AuroraLens']) helmet.add(find(head,name))
  const showLongHair=(on=true)=>{hair.visible=on;short.visible=!on}
  return {head,hair,helmet,short,showLongHair}
}
// Move a mesh under a different parent, keeping its world-space pose.
export function transfer(obj, parent) {
  obj.updateWorldMatrix(true,true)
  parent.updateWorldMatrix(true,false)
  parent.attach(obj)
  obj.updateWorldMatrix(true,true)
  return obj
}
// Align a prop's anchor with a bone. Use transfer() afterwards to detach it.
export function hold(obj, bone, anchor) {
  bone.add(obj)
  obj.position.set(0,0,0);obj.quaternion.identity()
  if(anchor){
    const p=find(obj,anchor)
    if(p.parent!==obj)throw new Error('Use a direct child as anchor')
    obj.position.copy(p.position).multiply(obj.scale).negate()
  }
  obj.updateWorldMatrix(true,true)
  return obj
}
