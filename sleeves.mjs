// Sleeves that bend like sleeves. The model blends two bones across the elbow, which flattens it, and leaves the wrist twist to a single joint.
// Two helper bones per arm fix that: Elbow turns half as far as the forearm, Cuff rolls with the hand. Weights are rebuilt once from the bind pose.
import * as T from 'three'
const clamp=x=>Math.min(1,Math.max(0,x)),ss=(x,a,b)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u)}
const V=()=>new T.Vector3(),Q=()=>new T.Quaternion(),PARTS=new WeakMap()

export function addSleeves(actor){
 const meshes=[];actor.root.traverse(o=>{if(o.isSkinnedMesh)meshes.push(o)})
 const parts=[];PARTS.set(actor,parts)
 for(const side of ['L','R']){
  const arm=actor.bones['Arm_'+side],fore=actor.bones['Forearm_'+side],hand=actor.bones['Hand_'+side]
  const elbow=new T.Bone(),cuff=new T.Bone();elbow.name='Elbow_'+side;cuff.name='Cuff_'+side;arm.add(elbow);fore.add(cuff)
  const P={arm,fore,hand,elbow,cuff};parts.push(P)
  for(const mesh of meshes){
   const sk=mesh.skeleton,at=n=>sk.bones.findIndex(b=>b.name===n+'_'+side),iA=at('Arm'),iF=at('Forearm'),iH=at('Hand');if(iA<0||iF<0||iH<0)continue
   const bind=i=>sk.boneInverses[i].clone().invert(),mA=bind(iA),mF=bind(iF),mH=bind(iH),e=V().setFromMatrixPosition(mF),h=V().setFromMatrixPosition(mH)
   if(!P.elbow0){
    const rel=(a,b)=>Q().setFromRotationMatrix(a.clone().invert().multiply(b))
    P.elbow0=rel(mA,mF);P.hand0=rel(mF,mH);P.axis=h.clone().applyMatrix4(mF.clone().invert()).normalize();P.len=h.distanceTo(e)
   }
   const g=mesh.geometry,pos=g.attributes.position,si=g.attributes.skinIndex,sw=g.attributes.skinWeight,n0=sk.bones.length,dir=h.clone().sub(e).normalize(),p=V(),unbind=mesh.bindMatrix.clone().invert();let used=false
   for(let i=0;i<pos.count;i++){
    let w=0;for(let k=0;k<4;k++){const b=si.getComponent(i,k);if(b===iA||b===iF)w+=sw.getComponent(i,k)}
    if(w<.3)continue
    // The whole sleeve belongs to the arm: its round head turns inside the shoulder instead of being left behind on the back.
    const u=p.fromBufferAttribute(pos,i).applyMatrix4(mesh.bindMatrix).sub(e).dot(dir)
    // slimmer: the padding was as thick as the arm is long
    const slim=.90-.05*ss(u,-.12,-.01)+.035*ss(u,.06,P.len-.03),ax=p.clone().addScaledVector(dir,-u).multiplyScalar(slim).addScaledVector(dir,u).add(e).applyMatrix4(unbind);pos.setXYZ(i,ax.x,ax.y,ax.z)
    const f=ss(u,.004,.062),a=1-ss(u,-.062,-.004),c=ss(u,.05,P.len-.045)
    si.setXYZW(i,iA,n0,iF,n0+1);sw.setXYZW(i,a,1-a-f,f*(1-c),f*c);used=true
   }
   if(!used)continue
   pos.needsUpdate=si.needsUpdate=sw.needsUpdate=true
   const twist=mF.clone().multiply(new T.Matrix4().makeTranslation(...P.axis.clone().multiplyScalar(P.len).toArray()))
   mesh.bind(new T.Skeleton([...sk.bones,elbow,cuff],[...sk.boneInverses,mF.clone().invert(),twist.invert()]),mesh.bindMatrix)
  }
  elbow.position.copy(fore.position);cuff.position.copy(P.axis).multiplyScalar(P.len)
 }
}
const d=Q(),r=Q()
export function updateSleeves(...actors){
 for(const A of actors)if(A)for(const P of PARTS.get(A)||[]){
  P.elbow.position.copy(P.fore.position);P.elbow.quaternion.copy(P.elbow0).slerp(P.fore.quaternion,.5)
  // Only the roll about the forearm, eased so that it never jumps when the hand passes half a turn.
  d.copy(P.hand.quaternion).multiply(r.copy(P.hand0).invert());const roll=2*Math.atan2(d.x*P.axis.x+d.y*P.axis.y+d.z*P.axis.z,d.w)
  P.cuff.quaternion.setFromAxisAngle(P.axis,.95*Math.sin(roll))
 }
}
// The puffed hood behind his shoulders, let down a little so that it no longer shows as a second shoulder.
export function flattenHood(mesh){
 const P=mesh.geometry.attributes.position
 for(let i=0;i<P.count;i++){const z=P.getZ(i),k=ss(-z,.11,.21);if(k>0&&P.getY(i)>.66){P.setX(i,P.getX(i)*(1-.13*k));if(z<-.165)P.setZ(i,-.165+(z+.165)*.62)}}
 P.needsUpdate=true;mesh.geometry.computeVertexNormals()
}
