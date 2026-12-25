// A stationary modelling pose used only by the inspection viewer.
export function pose(root,boy,ski=false){
 const get=n=>root.getObjectByName(n)
 const side=boy?1:-1
 if(ski){
  const thigh=.74,shin=.426
  get('Hips').position.set(0,.066+.2*Math.cos(thigh)+.19*Math.cos(shin),-.2*Math.sin(thigh)+.19*Math.sin(shin))
  get('Spine').rotation.set(.218,-.096,.193)
  get('Chest').rotateX(.105)
  get('Head').rotation.set(-.293,.407,-.143)
  for(const s of [-1,1]){
   const k=s===1?'L':'R'
   get('Thigh_'+k).rotation.x=-thigh
   get('Shin_'+k).rotation.x=thigh+shin
   get('Foot_'+k).rotation.x=-shin
   get('Arm_'+k).rotation.set(s>0?.06:-.18,0,s*(s>0?.88:.64),'ZXY')
   get('Forearm_'+k).rotation.x=s>0?-.63:-1.02
   get('Hand_'+k).rotateY(-s*.24)
   const grip=get('Grip_'+k)
   const stick=get('Pole_'+k)
   const pivot=grip.getWorldPosition(grip.position.clone())
   const length=.62*stick.scale.y
   const y=Math.min(.94,(pivot.y-root.position.y+.019)/length)
   const axis=pivot.clone().set(s*(s>0?.73:.51),0,-.84).normalize().multiplyScalar(Math.sqrt(1-y*y))
   axis.y=-y
   const q=grip.parent.getWorldQuaternion(grip.quaternion.clone()).invert()
   grip.quaternion.copy(q).multiply(q.clone().setFromUnitVectors(axis.clone().set(0,-1,0),axis))
  }
  return
 }
 get('Head').rotateZ(side*.074)
 get('Head').rotateY(-side*.158)
 get('Head').rotateX(boy?.01:-.046)
 get('Chest').rotateY(-side*.053)
 get('Chest').rotateZ(-side*.021)
 for(const s of [-1,1]){
   const k=s===1?'L':'R'
   const outer=s===side
   get('Arm_'+k).rotateZ(-s*(outer?.274:.288))
   get('Arm_'+k).rotateX(outer?.19:.11)
   get('Forearm_'+k).rotateX(outer?-.426:-.241)
   get('Hand_'+k).rotateZ(s*.041)
   get('Hand_'+k).rotateY(-s*.28)
   get('Thigh_'+k).rotateY(s*(outer?.205:.105))
   for(const d of ['Index','Middle','Ring','Little']){
    get(d+'1_'+k).rotateZ(-s*.34)
    get(d+'2_'+k).rotateZ(-s*.31)
   }
 }
}
