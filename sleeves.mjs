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
  const P={arm,fore,hand,elbow,cuff,fore0:fore.position.length()};parts.push(P)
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
  P.cuff.position.copy(P.axis).multiplyScalar(P.len*P.fore.position.length()/P.fore0);P.elbow.position.copy(P.fore.position);P.elbow.quaternion.copy(P.elbow0).slerp(P.fore.quaternion,.5)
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
// Short round arms, as small round people have. The film was posed with long ones, which pushed the elbows out and looked eerily human.
// While a hand touches something (the other's hand, a mug, the flag pole) it stays exactly where the film put it; otherwise it is drawn in towards the shoulder.
const FREE=.74,SHORT=.62,TOUCH={ // seconds in which a hand touches something, girl and boy, left and right
 girl:{L:[[14.5,18.5],[31.3,60.2],[64.7,103.5],[166.5,181.5]],R:[[70,103.5]]},boy:{L:[[70,103.5]],R:[[14.5,16.8],[31.3,60.2],[64.7,103.5]]}}
export function shortArms(actor){
 const B=actor.bones,limb=actor.limb.bind(actor),pose=actor.apply.bind(actor),home=new Map(actor.rest.map(([b,p])=>[b,p])),S=V(),G=V(),mine=TOUCH[actor.boy?'boy':'girl'];let touch=null
 actor.armFull=[home.get(B.Forearm_L).length(),home.get(B.Hand_L).length()]
 const near=(t,l)=>l.reduce((m,[a,b])=>Math.max(m,ss(t,a-.9,a)*(1-ss(t,b,b+.9))),0)
 actor.apply=(P,reach={})=>{const t=actor.motionTime;touch={L:Math.max(near(t,mine.L),clamp((reach.L?.w||0)*2.2)),R:Math.max(near(t,mine.R),clamp((reach.R?.w||0)*2.2))};pose(P,reach);touch=null}
 actor.limb=(a,b,c,goal,bend)=>{
  const id=a===B.Arm_L?'L':a===B.Arm_R?'R':'';if(!id)return limb(a,b,c,goal,bend)
  const p=home.get(b),q=home.get(c),full=p.length()+q.length();a.getWorldPosition(S);G.copy(goal)
  if(touch){const loose=1-touch[id];G.sub(S).multiplyScalar(1-(1-FREE)*loose);const d=G.length(),least=full*SHORT*.60;if(d<least&&d>1e-4)G.multiplyScalar(1+(least/d-1)*loose);G.add(S)}
  const k=Math.min(1,Math.max(SHORT,S.distanceTo(G)/full*1.05))
  b.position.copy(p).multiplyScalar(k);c.position.copy(q).multiplyScalar(k);a.updateWorldMatrix(true,true)
  limb(a,b,c,G.clone(),bend.clone().add(V(0,-.45,0)).normalize())
 }
 // The cloth shortens with the arm, so the cuff always ends at the wrist.
 const seen=new Set(),M=new T.Matrix4(),C=new T.Matrix4()
 actor.root.traverse(o=>{const sk=o.isSkinnedMesh&&o.skeleton;if(!sk||seen.has(sk))return;seen.add(sk)
  const sides=['_L','_R'].map(s=>{const ix=n=>sk.bones.findIndex(b=>b.name===n+s),at=n=>V().setFromMatrixPosition(sk.boneInverses[ix(n)].clone().invert());if(['Arm','Forearm','Hand','Cuff'].some(n=>ix(n)<0))return null
   const A=at('Arm'),E=at('Forearm'),H=at('Hand'),d1=E.clone().sub(A).normalize(),d2=H.clone().sub(E).normalize(),dm=d1.clone().add(d2).normalize(),f=B['Forearm'+s]
   return {f,len:home.get(f).length(),parts:[['Arm',A,d1],['Elbow',E,dm],['Forearm',E,d2],['Cuff',H,d2]].map(([n,p,d])=>[ix(n),p,d])}}).filter(Boolean)
  if(!sides.length)return
  const update=sk.update;sk.update=function(){update.call(this);for(const q of sides){const c=1-q.f.position.length()/q.len;if(c<.002)continue
   for(const [i,p,d] of q.parts){const e=C.elements,v=[d.x,d.y,d.z],w=c*p.dot(d);for(let a=0;a<3;a++){for(let b=0;b<3;b++)e[b*4+a]=(a===b?1:0)-c*v[a]*v[b];e[12+a]=w*v[a]}M.fromArray(this.boneMatrices,i*16).multiply(C).toArray(this.boneMatrices,i*16)}}}
 })
}
