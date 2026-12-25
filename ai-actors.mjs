// Real 45-bone (39 deforming: 19 body + 20 per-finger-axis) Dual-Quaternion SkinnedMesh binding
// for 4.3–4.5-head Pixar-Proportioned Hunyuan3D V3.6 PBR actors (Em-5F-Rigged-v5.glb & Anh-5F-Rigged-v5.glb)!
// Features:
//  1) Full 2K BaseColor + 1K MetallicRoughness + 2K Normal PBR textures preserved 100% + DQS shadow depth map!
//  2) Single-Source-of-Truth measured 39-bone lower-body + upper-body + individual 5-finger anatomical axes
//  3) True Human Lower-Body Retargeting & Biomechanical Gait (heel-strike -> flat stance -> toe-off, pelvic weight shift & counter-yaw, ground-exact boots)
//  4) Complete All-Scenes Hand & Finger Solver (Pull-up, Clasp 34-58s, Poppers 42.5s, Cocoa Walk 64-70s, Cocoa Mugs 70-91s, Y-Fork Walk 114-152s, Finale Clasp & Hug 184-203.5s)
//  5) True 55% Forearm Axial Roll + 2:1 Scapulohumeral Rhythm + Natural Living 5-Finger Cascade + Lossless Toggle Restore!
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'

const BONE_NAMES=[
 'Hips','Spine','Chest','Neck','Head',
 'Thigh_R','Shin_R','Foot_R','Clavicle_R','Arm_R','Forearm_R','Hand_R','Grip_R','Sole_R',
 'Index1_R','Index2_R','Middle1_R','Middle2_R','Ring1_R','Ring2_R','Little1_R','Little2_R','Thumb1_R','Thumb2_R',
 'Thigh_L','Shin_L','Foot_L','Clavicle_L','Arm_L','Forearm_L','Hand_L','Grip_L','Sole_L',
 'Index1_L','Index2_L','Middle1_L','Middle2_L','Ring1_L','Ring2_L','Little1_L','Little2_L','Thumb1_L','Thumb2_L',
 'MouthSocket','HatSocket'
]

const BODY_PARTS=new Set(['Eyes','Mouth','ShortHair','LongHair','Frames','Crown','Scarf','Tail'])
const isOrigBody=o=>o.isMesh&&(o.isSkinnedMesh||BODY_PARTS.has(o.name))
const FINGER_NAMES=['Index','Middle','Ring','Little','Thumb']

const V=(...a)=>new T.Vector3(...a)
const Q=()=>new T.Quaternion()
const E=(x,y,z)=>Q().setFromEuler(new T.Euler(x,y,z,'YXZ'))
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x))
const ss=(x,a,b)=>T.MathUtils.smoothstep(x,a,b)

// GLSL Dual-Quaternion Skinning (Kavan et al., 2007)
const DQS_COMMON_GLSL=`
struct DualQuat { vec4 r; vec4 d; };

vec4 aiMat3ToQuat(mat3 m) {
 float tr = m[0][0] + m[1][1] + m[2][2];
 vec4 q;
 if (tr > 0.0) {
  float s = sqrt(max(tr + 1.0, 1e-8)) * 2.0;
  q = vec4((m[1][2] - m[2][1]) / s, (m[2][0] - m[0][2]) / s, (m[0][1] - m[1][0]) / s, 0.25 * s);
 } else if (m[0][0] > m[1][1] && m[0][0] > m[2][2]) {
  float s = sqrt(max(1.0 + m[0][0] - m[1][1] - m[2][2], 1e-8)) * 2.0;
  q = vec4(0.25 * s, (m[1][0] + m[0][1]) / s, (m[2][0] + m[0][2]) / s, (m[1][2] - m[2][1]) / s);
 } else if (m[1][1] > m[2][2]) {
  float s = sqrt(max(1.0 + m[1][1] - m[0][0] - m[2][2], 1e-8)) * 2.0;
  q = vec4((m[1][0] + m[0][1]) / s, 0.25 * s, (m[2][1] + m[1][2]) / s, (m[2][0] - m[0][2]) / s);
 } else {
  float s = sqrt(max(1.0 + m[2][2] - m[0][0] - m[1][1], 1e-8)) * 2.0;
  q = vec4((m[2][0] + m[0][2]) / s, (m[2][1] + m[1][2]) / s, 0.25 * s, (m[0][1] - m[1][0]) / s);
 }
 return normalize(q);
}

DualQuat aiMat4ToDQ(mat4 M) {
 vec4 qr = aiMat3ToQuat(mat3(M));
 vec3 t = M[3].xyz;
 vec4 qd = 0.5 * vec4(
   t.x * qr.w + t.y * qr.z - t.z * qr.y,
  -t.x * qr.z + t.y * qr.w + t.z * qr.x,
   t.x * qr.y - t.y * qr.x + t.z * qr.w,
  -t.x * qr.x - t.y * qr.y - t.z * qr.z
 );
 return DualQuat(qr, qd);
}

vec3 aiQuatRot(vec4 q, vec3 v) {
 return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v);
}

vec3 aiDQPos(DualQuat dq, vec3 v) {
 vec3 t = 2.0 * (dq.d.xyz * dq.r.w - dq.r.xyz * dq.d.w + cross(dq.r.xyz, dq.d.xyz));
 return aiQuatRot(dq.r, v) + t;
}
`

const DQS_BLEND_GLSL=`
DualQuat dqX = aiMat4ToDQ(boneMatX);
DualQuat dqY = aiMat4ToDQ(boneMatY);
DualQuat dqZ = aiMat4ToDQ(boneMatZ);
DualQuat dqW = aiMat4ToDQ(boneMatW);
if (dot(dqX.r, dqY.r) < 0.0) { dqY.r = -dqY.r; dqY.d = -dqY.d; }
if (dot(dqX.r, dqZ.r) < 0.0) { dqZ.r = -dqZ.r; dqZ.d = -dqZ.d; }
if (dot(dqX.r, dqW.r) < 0.0) { dqW.r = -dqW.r; dqW.d = -dqW.d; }
DualQuat dqBlend;
dqBlend.r = dqX.r * skinWeight.x + dqY.r * skinWeight.y + dqZ.r * skinWeight.z + dqW.r * skinWeight.w;
dqBlend.d = dqX.d * skinWeight.x + dqY.d * skinWeight.y + dqZ.d * skinWeight.z + dqW.d * skinWeight.w;
float dqLen = max(length(dqBlend.r), 1e-6);
dqBlend.r /= dqLen;
dqBlend.d /= dqLen;
`

export function createAiActors(scene,{autoLoad=false}={}){
 const loader=new GLTFLoader()
 let active=autoLoad,loaded=false,loading=null
 let emData=null,boyData=null
 let emSkinned=null,boySkinned=null
 const savedOrigRest=new WeakMap()   // actor -> Map(bone -> {p, q})
 const savedFittedRest=new WeakMap() // actor -> Map(bone -> {p, q})
 const savedBindHandQ=new WeakMap()  // actor -> {L: Quat, R: Quat}
 const actorRig=new WeakMap()        // actor -> gltf asset.extras.rig
 const savedOrigVis=new WeakMap()    // root  -> Map(mesh -> boolean)
 const fittedActors=new WeakSet()
 let liveCupTargets={em:null,anh:null,emW:0,anhW:0,emQ:null,anhQ:null}

 const emPhysUniforms={
  uArmColL:{value:new T.Vector4(10,10,10,0.001)},
  uArmColR:{value:new T.Vector4(10,10,10,0.001)},
  uForeColL:{value:new T.Vector4(10,10,10,0.001)},
  uForeColR:{value:new T.Vector4(10,10,10,0.001)},
  uHairDispL:{value:new T.Vector3(0,0,0)},
  uHairDispB:{value:new T.Vector3(0,0,0)},
  uHairDispR:{value:new T.Vector3(0,0,0)}
 }

 function extractAsset(glb){
  let geo=null,mat=null
  glb.scene.traverse(o=>{if(o.isMesh&&!geo){geo=o.geometry;mat=o.material}})
  const rig=glb.parser?.json?.asset?.extras?.rig||null
  return {geo,mat,rig}
 }

 function makeMaterial(baseMat,isGirl){
  const mat=baseMat&&baseMat.isMeshStandardMaterial?baseMat.clone():new T.MeshStandardMaterial({color:0xffffff})
  mat.vertexColors=false
  mat.roughness=1.0
  mat.metalness=1.0
  mat.envMapIntensity=0.72
  if(mat.normalMap)mat.normalScale=new T.Vector2(1.12,1.12)
  mat.side=T.DoubleSide
  mat.customProgramCacheKey=()=>isGirl?'ai-dqs-pbr-em-v5':'ai-dqs-pbr-anh-v5'
  mat.onBeforeCompile=shader=>{
   if(isGirl){
    shader.uniforms.uArmColL=emPhysUniforms.uArmColL
    shader.uniforms.uArmColR=emPhysUniforms.uArmColR
    shader.uniforms.uForeColL=emPhysUniforms.uForeColL
    shader.uniforms.uForeColR=emPhysUniforms.uForeColR
    shader.uniforms.uHairDispL=emPhysUniforms.uHairDispL
    shader.uniforms.uHairDispB=emPhysUniforms.uHairDispB
    shader.uniforms.uHairDispR=emPhysUniforms.uHairDispR
   }
   shader.vertexShader=shader.vertexShader.replace(
    '#include <common>',
    `#include <common>\n${DQS_COMMON_GLSL}\n`+(isGirl?`
    attribute vec2 uv1;
    uniform vec4 uArmColL;
    uniform vec4 uArmColR;
    uniform vec4 uForeColL;
    uniform vec4 uForeColR;
    uniform vec3 uHairDispL;
    uniform vec3 uHairDispB;
    uniform vec3 uHairDispR;
    vec3 aiPushSphere(vec3 p, vec4 sp, float w) {
     if (w <= 0.001 || sp.w <= 0.005) return p;
     vec3 d = p - sp.xyz;
     float dist = length(d);
     if (dist < sp.w && dist > 1e-5) {
      p += (d / dist) * (sp.w - dist) * w;
     }
     return p;
    }
    `:'')
   )
   shader.vertexShader=shader.vertexShader.replace(
    '#include <skinnormal_vertex>',
    `#ifdef USE_SKINNING
     ${DQS_BLEND_GLSL}
     objectNormal = normalize(aiQuatRot(dqBlend.r, objectNormal));
     #ifdef USE_TANGENT
      objectTangent = normalize(aiQuatRot(dqBlend.r, objectTangent));
     #endif
    #endif`
   )
   shader.vertexShader=shader.vertexShader.replace(
    '#include <skinning_vertex>',
    `#ifdef USE_SKINNING
     vec3 dqsPos = aiDQPos(dqBlend, transformed);
     `+(isGirl?`
     float hairW = uv1.x;
     if (hairW > 0.01) {
      float sideS = uv1.y;
      float wL = max(sideS, 0.0);
      float wR = max(-sideS, 0.0);
      float wB = max(1.0 - abs(sideS), 0.0);
      vec3 strandDisp = uHairDispL * wL + uHairDispB * wB + uHairDispR * wR;
      dqsPos += strandDisp * (hairW * hairW * 0.42);
      dqsPos = aiPushSphere(dqsPos, uArmColL, hairW);
      dqsPos = aiPushSphere(dqsPos, uArmColR, hairW);
      dqsPos = aiPushSphere(dqsPos, uForeColL, hairW);
      dqsPos = aiPushSphere(dqsPos, uForeColR, hairW);
     }
     `:'')+`
     transformed = dqsPos;
    #endif`
   )
   // Subtle Pixar rim separation & velvet night clarity so charcoal gloves/trousers stay sculpted under night fireworks!
   shader.fragmentShader=shader.fragmentShader.replace(
    '#include <opaque_fragment>',
    `vec3 aiN = normalize(normal);
     vec3 aiV = normalize(vViewPosition);
     float aiRim = pow(1.0 - max(0.0, dot(aiN, aiV)), 2.8);
     outgoingLight += (diffuseColor.rgb * 0.14 + vec3(0.045, 0.055, 0.072)) * aiRim;
     #include <opaque_fragment>`
   )
  }
  return mat
 }

 // True DQS Shadow Depth Material so cast shadows match bent knees/wrists/fingers 100%!
 function makeDepthMaterial(){
  const dMat=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking})
  dMat.customProgramCacheKey=()=>'ai-dqs-depth-v5'
  dMat.onBeforeCompile=shader=>{
   shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>\n${DQS_COMMON_GLSL}\n`)
   shader.vertexShader=shader.vertexShader.replace(
    '#include <skinning_vertex>',
    `#ifdef USE_SKINNING
     ${DQS_BLEND_GLSL}
     transformed = aiDQPos(dqBlend, transformed);
    #endif`
   )
  }
  return dMat
 }

 function saveOriginalRest(actor){
  if(savedOrigRest.has(actor))return
  const m=new Map()
  for(const [b,p,q] of actor.rest)m.set(b,{p:p.clone(),q:q.clone()})
  savedOrigRest.set(actor,m)
 }

 function restoreOriginalRest(actor){
  if(!actor||!savedOrigRest.has(actor)||!fittedActors.has(actor))return
  const m=savedOrigRest.get(actor)
  for(const entry of actor.rest){
   const orig=m.get(entry[0])
   if(orig){
    entry[1].copy(orig.p);entry[2].copy(orig.q)
    entry[0].position.copy(orig.p);entry[0].quaternion.copy(orig.q)
   }
  }
  fittedActors.delete(actor)
  actor.root.updateMatrixWorld(true)
 }

 function applyCachedFittedRest(actor){
  if(!savedFittedRest.has(actor))return false
  const cached=savedFittedRest.get(actor)
  for(const entry of actor.rest){
   const f=cached.get(entry[0])
   if(f){
    entry[1].copy(f.p);entry[2].copy(f.q)
    entry[0].position.copy(f.p);entry[0].quaternion.copy(f.q)
   }
  }
  fittedActors.add(actor)
  actor.root.updateMatrixWorld(true)
  return true
 }

 // Exact world basis quaternion for Hand or individual Finger bone:
 //  -Y points along fdir (parent -> child / knuckle -> tip)
 //  -s*X points along pnorm (out of palm)
 //   Z = X × Y lies in palm plane perpendicular to finger shaft -> rotateZ(-s * curl) curls cleanly INTO PALM!
 function handBasisQuat(hSpec,s){
  const fdir=V(...hSpec.fdir).normalize()
  const pnorm=V(...hSpec.pnorm).normalize()
  const y=fdir.clone().negate()
  const x=pnorm.clone().multiplyScalar(-s)
  x.addScaledVector(y,-x.dot(y))
  // Palm and finger axes can briefly become parallel during a hand-off. A
  // stable fallback keeps the wrist basis finite and prevents a 180° roll.
  if(x.lengthSq()<1e-6){
   x.set(1,0,0).addScaledVector(y,-y.x)
   if(x.lengthSq()<1e-6)x.set(0,1,0).addScaledVector(y,-y.y)
  }
  x.normalize()
  const z=V().crossVectors(x,y).normalize()
  return Q().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z))
 }

 function limbBasisQuat(fromW,toW){
  const y=fromW.clone().sub(toW).normalize()
  const z=V(0,0,1)
  z.addScaledVector(y,-z.dot(y))
  if(z.lengthSq()<1e-4)z.set(0,1,0).addScaledVector(y,-y.y)
  z.normalize()
  const x=V().crossVectors(y,z).normalize()
  return Q().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z))
 }

 function setBoneWorldPos(actor,name,targetW){
  const b=actor.bones[name];if(!b||!b.parent)return
  b.parent.updateMatrixWorld(true)
  b.position.copy(b.parent.worldToLocal(targetW.clone()))
  b.updateMatrixWorld(true)
 }

 function setBoneWorldQuat(actor,name,worldQ){
  const b=actor.bones[name];if(!b||!b.parent)return
  b.parent.updateMatrixWorld(true)
  const pQ=b.parent.getWorldQuaternion(Q())
  b.quaternion.copy(pQ.invert().multiply(worldQ))
  b.updateMatrixWorld(true)
 }

 function bindToActor(asset,actor,name,isGirl){
  if(!asset?.geo||!actor?.bones)return null
  saveOriginalRest(actor)

  const savedRootP=actor.root.position.clone()
  const savedRootQ=actor.root.quaternion.clone()
  const savedRootS=actor.root.scale.clone()
  const savedPose=actor.rest.map(([b])=>[b,b.position.clone(),b.quaternion.clone()])

  actor.root.position.set(0,0,0)
  actor.root.quaternion.identity()
  actor.root.scale.set(1,1,1)
  const origM=savedOrigRest.get(actor)
  for(const [b] of actor.rest){
   const o=origM.get(b)
   b.position.copy(o.p);b.quaternion.copy(o.q)
  }
  actor.root.updateMatrixWorld(true)

  const k=actor.k
  const rig=asset.rig
  if(rig?.bones){
   const posOf=bn=>V(...rig.bones[bn]).multiplyScalar(k)
   const idQ=Q()
   // 1. Torso & Head chain (strict parent -> child order!)
   for(const bn of ['Hips','Spine','Chest','Neck','Head']){
    if(rig.bones[bn]){
     setBoneWorldPos(actor,bn,posOf(bn))
     setBoneWorldQuat(actor,bn,idQ)
    }
   }
   // 2. Lower body legs: Thigh -> Shin -> Foot -> Sole (true anatomical hip/knee/ankle!)
   for(const side of ['L','R']){
    if(rig.bones['Thigh_'+side]&&rig.bones['Shin_'+side]&&rig.bones['Foot_'+side]){
     const pTh=posOf('Thigh_'+side),pKn=posOf('Shin_'+side),pFt=posOf('Foot_'+side)
     setBoneWorldPos(actor,'Thigh_'+side,pTh)
     setBoneWorldQuat(actor,'Thigh_'+side,limbBasisQuat(pTh,pKn))
     setBoneWorldPos(actor,'Shin_'+side,pKn)
     setBoneWorldQuat(actor,'Shin_'+side,limbBasisQuat(pKn,pFt))
     setBoneWorldPos(actor,'Foot_'+side,pFt)
     setBoneWorldQuat(actor,'Foot_'+side,idQ)
     if(rig.bones['Sole_'+side]){
      setBoneWorldPos(actor,'Sole_'+side,posOf('Sole_'+side))
      setBoneWorldQuat(actor,'Sole_'+side,idQ)
     }
    }
   }
   // 3. Upper body arms + per-finger anatomical axes!
   for(const [side,s] of [['L',1],['R',-1]]){
    const pClav=posOf('Clavicle_'+side)
    const pArm=posOf('Arm_'+side)
    const pElb=posOf('Forearm_'+side)
    const pWri=posOf('Hand_'+side)
    const pGrp=posOf('Grip_'+side)
    const qArm=limbBasisQuat(pArm,pElb)
    const qElb=limbBasisQuat(pElb,pWri)
    const qHnd=handBasisQuat(rig.hands[side],s)

    setBoneWorldPos(actor,'Clavicle_'+side,pClav)
    setBoneWorldQuat(actor,'Clavicle_'+side,idQ)
    setBoneWorldPos(actor,'Arm_'+side,pArm)
    setBoneWorldQuat(actor,'Arm_'+side,qArm)
    setBoneWorldPos(actor,'Forearm_'+side,pElb)
    setBoneWorldQuat(actor,'Forearm_'+side,qElb)
    setBoneWorldPos(actor,'Hand_'+side,pWri)
    setBoneWorldQuat(actor,'Hand_'+side,qHnd)
    setBoneWorldPos(actor,'Grip_'+side,pGrp)
    setBoneWorldQuat(actor,'Grip_'+side,qHnd)

    for(const fn of FINGER_NAMES){
     const b1=fn+'1_'+side,b2=fn+'2_'+side
     const fAxis=rig.fingerAxes?.[side]?.[fn]||rig.hands[side]
     const qFin=handBasisQuat(fAxis,s)
     if(rig.bones[b1]){
      setBoneWorldPos(actor,b1,posOf(b1))
      setBoneWorldQuat(actor,b1,qFin)
     }
     if(rig.bones[b2]){
      setBoneWorldPos(actor,b2,posOf(b2))
      setBoneWorldQuat(actor,b2,qFin)
     }
    }
   }
  }
  actor.root.updateMatrixWorld(true)

  // Compute exact inverseBindMatrices in exact sculpted mesh bind pose (0.0000 mm rest deformation!)
  const bones=[],invBinds=[]
  for(const bn of BONE_NAMES){
   const b=actor.bones[bn]||actor.bones.Hips
   bones.push(b)
   invBinds.push(b.matrixWorld.clone().invert())
  }

  const bindHandQ={}
  for(const side of ['L','R']){
   const hb=actor.bones['Hand_'+side]
   if(hb)bindHandQ[side]=hb.quaternion.clone()
  }
  savedBindHandQ.set(actor,bindHandQ)
  actorRig.set(actor,rig)

  // Set actor.rest Hand_L/R to natural palm-inward neutral orientation (matching Em-Ski.glb)
  if(rig?.hands){
   for(const [side,s] of [['L',1],['R',-1]]){
    const qRelax=handBasisQuat({fdir:rig.hands[side].fdir,pnorm:[-0.96*s,-0.22,0.16]},s)
    setBoneWorldQuat(actor,'Hand_'+side,qRelax)
   }
  }
  actor.root.updateMatrixWorld(true)

  const fittedMap=new Map()
  for(const entry of actor.rest){
   const b=entry[0]
   entry[1].copy(b.position)
   entry[2].copy(b.quaternion)
   fittedMap.set(b,{p:b.position.clone(),q:b.quaternion.clone()})
  }
  savedFittedRest.set(actor,fittedMap)
  fittedActors.add(actor)

  actor.root.position.copy(savedRootP)
  actor.root.quaternion.copy(savedRootQ)
  actor.root.scale.copy(savedRootS)
  for(const [b,p,q] of savedPose){
   if(!fittedMap.has(b)){b.position.copy(p);b.quaternion.copy(q)}
  }
  actor.root.updateMatrixWorld(true)

  const mesh=new T.SkinnedMesh(asset.geo,makeMaterial(asset.mat,isGirl))
  mesh.name=name
  mesh.castShadow=true
  mesh.receiveShadow=true
  mesh.customDepthMaterial=makeDepthMaterial()
  mesh.frustumCulled=false
  const skel=new T.Skeleton(bones,invBinds)
  mesh.bind(skel,new T.Matrix4())
  mesh.visible=false
  scene.add(mesh)
  return mesh
 }

 // Biomechanical 55% Forearm Axial Roll Distribution (keeps Hand + Grip + 5 fingers at exact world orientation!)
 const tmpRestInv=Q(),tmpDelta=Q(),tmpPart=Q(),tmpWHand=Q(),tmpWFore=Q()
 function applyForearmRoll(actor,t){
  if(!actor?.bones||!savedBindHandQ.has(actor))return
  const bindQ=savedBindHandQ.get(actor)
  for(const side of ['L','R']){
   const fore=actor.bones['Forearm_'+side]
   const hand=actor.bones['Hand_'+side]
   const q0=bindQ[side]
   if(!fore||!hand||!q0)continue
   tmpRestInv.copy(q0).invert()
   tmpDelta.copy(hand.quaternion).multiply(tmpRestInv).normalize()
   const ty=tmpDelta.y,tw=tmpDelta.w
   const len=Math.hypot(ty,tw)
   if(len<1e-6)continue
   const sgn=tw<0?-1:1
   const twistAngle=2*Math.atan2(ty*sgn,Math.abs(tw))
   const absDeg=Math.abs(twistAngle)*180/Math.PI
   const taper=1-ss(absDeg,155,178)
   // During contact a smooth periodic twist avoids a fast reversal near π.
   // Keep the original sleeve roll on later chapters.
   const contactRoll=ss(t,13.32,13.76)*(1-ss(t,69.8,70.25))
   const roll=(1-contactRoll)*.55*twistAngle*taper+contactRoll*.62*Math.sin(twistAngle)
   if(Math.abs(roll)<1e-4)continue
   tmpPart.setFromAxisAngle(V(0,1,0),roll)
   hand.getWorldQuaternion(tmpWHand)
   fore.quaternion.multiply(tmpPart)
   fore.updateWorldMatrix(false,true)
   fore.getWorldQuaternion(tmpWFore)
   hand.quaternion.copy(tmpWFore.invert().multiply(tmpWHand))
   hand.updateWorldMatrix(false,true)
  }
 }

 const tmpShW=V(),tmpElW=V(),tmpMid=V()
 function updateEmHairCollision(girl,physics){
  if(!girl?.bones)return
  const setSeg=(u,bA,bB,tLerp,rad)=>{
   if(!bA||!bB){u.value.set(10,10,10,0.001);return}
   bA.getWorldPosition(tmpShW);bB.getWorldPosition(tmpElW)
   tmpMid.copy(tmpShW).lerp(tmpElW,tLerp)
   u.value.set(tmpMid.x,tmpMid.y,tmpMid.z,rad)
  }
  const k=girl.k
  setSeg(emPhysUniforms.uArmColL,girl.bones.Arm_L,girl.bones.Forearm_L,0.50,0.075*k)
  setSeg(emPhysUniforms.uArmColR,girl.bones.Arm_R,girl.bones.Forearm_R,0.50,0.075*k)
  setSeg(emPhysUniforms.uForeColL,girl.bones.Forearm_L,girl.bones.Hand_L,0.60,0.065*k)
  setSeg(emPhysUniforms.uForeColR,girl.bones.Forearm_R,girl.bones.Hand_R,0.60,0.065*k)
  if(physics?.uniforms?.uHairB?.value?.[5]&&girl.bones.Head){
   girl.bones.Head.getWorldQuaternion(tmpWHand)
   emPhysUniforms.uHairDispL.value.copy(physics.uniforms.uHairL.value[5]).applyQuaternion(tmpWHand)
   emPhysUniforms.uHairDispB.value.copy(physics.uniforms.uHairB.value[5]).applyQuaternion(tmpWHand)
   emPhysUniforms.uHairDispR.value.copy(physics.uniforms.uHairR.value[5]).applyQuaternion(tmpWHand)
  }else{
   emPhysUniforms.uHairDispL.value.set(0,0,0)
   emPhysUniforms.uHairDispB.value.set(0,0,0)
   emPhysUniforms.uHairDispR.value.set(0,0,0)
  }
 }

 // Full-Body Biomechanical Retargeting + All-Scenes Hand/Leg Realism Solver (AI-only, 100% deterministic!)
 function solve({girl,boy,P,B,hands,tb,t=0}){
  const finish=[]
  liveCupTargets={em:null,anh:null,emW:0,anhW:0,emQ:null,anhQ:null}

  const win=(a,b,c,d)=>ss(tb,a,b)*(1-ss(tb,c,d))
  const pull=win(14.75,15.25,16.35,16.90)
  const pop=win(38.45,38.85,45.40,45.90)
  const dizzy=win(23.80,24.50,28.20,28.75)
  const back=win(45.90,46.60,58.50,59.15)
  const cocoaMug=win(61.92,62.75,78.00,78.95)
  const clinkW=win(63.00,63.85,64.50,65.40)
  const sipW=win(68.20,69.20,70.90,71.80)
  const holdFork=win(96.80,97.80,118.30,118.90)
  const mtnClimb=win(120.20,121.00,131.05,131.65)
  const finClasp=win(140.40,141.40,148.60,150.00)
  const finHug=ss(tb,150.00,152.60)
  const sq=win(35.90,36.50,37.40,38.00)
  const close5=win(34.00,35.20,37.80,39.00)
  const pos=bone=>bone.getWorldPosition(V())

  // ---- PHASE 1: TRUE HUMAN LOWER-BODY, PELVIS & TORSO BIOMECHANICS (for BOTH Em & Anh!) ----
  for(const [a,p,s] of [[girl,P,1],[boy,B,-1]]){
   if(!a||!p||!savedFittedRest.has(a)||!actorRig.has(a))continue
   const rest=savedFittedRest.get(a)
   const rig=actorRig.get(a)
   const meta=rig.meta
   const Bns=a.bones

   // Reset ALL fitted bones to clean rest before retargeting so zero double-transform occurs
   for(const [bn,r] of rest.entries()){bn.position.copy(r.p);bn.quaternion.copy(r.q)}
   // During Scene 18 Finale Hug, step slimmer 4.3-4.5H characters +14.5cm closer into a genuine warm cheek-to-cheek embrace!
   if(finHug>0.001){
    a.root.position.x+=s*0.145*finHug
    a.root.position.z+=(s>0?-0.015:0.015)*finHug
   }

   // 1a. Retarget Hips drop from Em-Ski (legLen=0.39, hipsY=0.456) -> Pixar 4.3-4.5H (legLen=0.515, hipsY=0.658)
   const hy0=p.hips[1]
   const sitW=ss(-hy0,0.12,0.27)
   const legRatio=meta.legLen/0.390
   const sitRatio=(meta.crotchY-0.055)/0.292
   const yScale=legRatio+(sitRatio-legRatio)*sitW
   const hx=p.hips[0],hy=hy0*yScale,hz=p.hips[2]*1.15

   // 1b. Detect real walking stride from P.Lk/P.Rk for pelvic weight-shift, hip-drop & counter-rotation!
   const liftL=Math.max(0,p.Lk[1]-0.066),liftR=Math.max(0,p.Rk[1]-0.066)
   const strideZ=p.Lk[2]-p.Rk[2]
   const walkMag=Math.abs(strideZ)+(liftL+liftR)*1.5
   const walkW=ss(walkMag,0.018,0.065)*(1-ss(-hy0,0.06,0.14))*(s<0?(1-dizzy):1)
   const stanceBias=clamp((liftR-liftL)/0.042,-1,1) // +1 when standing on Left (+X), -1 when standing on Right (-X)
   const latShift=0.016*stanceBias*walkW
   const hipRoll=-0.042*stanceBias*walkW
   const hipYaw=0.062*clamp(strideZ/0.14,-1,1)*walkW
   const walkBob=(0.008-0.010*Math.abs(clamp(strideZ/0.14,-1,1)))*walkW

   // Keep feet solidly planted (micro-knee softness -0.008 in stand so legs never look locked stiff!)
   Bns.Hips.position.addScaledVector(V(hx+latShift,hy+walkBob,hz),a.k)
   Bns.Hips.quaternion.multiply(E(p.tilt[0],p.tilt[1]+hipYaw,p.tilt[2]+hipRoll))

   const part=(n,v,w,ey=0)=>Bns[n].quaternion.multiply(E(v[0]*w,v[1]*w+ey,v[2]*w))
   part('Spine',p.spine,.45,-0.55*hipYaw)
   part('Chest',p.spine,.55,-0.45*hipYaw)
   part('Neck',p.head,.35)
   part('Head',p.head,.65)

   // Natural 2:1 scapulohumeral clavicle elevation for raised arms (prevents shoulder puffiness!)
   for(const [id,d] of [['L',1],['R',-1]]){
    const lift=clamp((p[id+'h'][1]-0.70)*0.85,0,0.42)
    Bns['Clavicle_'+id].quaternion.multiply(E(0,0,d*lift))
   }
   a.root.updateMatrixWorld(true)

   // 1c. Ground-Exact Human Foot IK + Real Heel-Strike / Flat-Stance / Toe-Off Ankle Pitch!
   for(const [id,d] of [['L',1],['R',-1]]){
    const fk=p[id+'k'],ft=p[id+'t'],fn=p[id+'n']
    const lift=Math.max(0,fk[1]-0.066)
    const restFootX=Math.abs(rig.bones['Foot_'+id][0])
    const restFootZ=rig.bones['Foot_'+id][2]
    // Blend lateral foot stance from Em-Ski ±0.112 cleanly onto our anatomical stance width!
    const fx=d*restFootX+(fk[0]-d*0.112)*0.95
    // Scale stride/sit Z cleanly for longer human legs
    const fz=restFootZ+fk[2]*(1.18+0.26*sitW)

    // Biomechanical heel-strike (dorsiflex toe UP -) -> flat stance (0) -> toe-off push (plantarflex toe DOWN +)
    let extraPitch=0
    if(walkW>0.01){
     const swingZ=fk[2]
     const heelStrike=ss(swingZ,0.015,0.095)*(1-ss(lift,0.018,0.055))
     const toeOff=ss(-swingZ,0.015,0.095)*(1-ss(lift,0.025,0.065))
     const midSwing=ss(lift,0.020,0.060)
     extraPitch=(-0.22*heelStrike+0.26*toeOff-0.06*midSwing)*walkW
    }
    // Raise ankle pivot proportionally when boot pitches so sole heel/toe edge NEVER sinks below snow y=0!
    const pitchLift=0.036*Math.sin(Math.abs(extraPitch))
    const fy=meta.footY+lift*(1.05+0.20*sitW)+pitchLift
    const footGoal=a.world([fx,fy,fz])
    const kneePole=a.dir([fn[0]*0.85,fn[1]*0.6,Math.max(0.5,fn[2])])
    a.limb(Bns['Thigh_'+id],Bns['Shin_'+id],Bns['Foot_'+id],footGoal,kneePole)
    const [ty,tp,tr]=ft
    a.turn(Bns['Foot_'+id],a.root.quaternion.clone().multiply(E(tp+extraPitch,ty,tr)))
   }
   a.root.updateMatrixWorld(true)

   // 1d. Retarget ALL standard arms cleanly to 4.3-4.5H slim-torso human proportions (ZERO A-pose scarecrow hang!)
   const dShY=meta.shoulderY-0.816
   const isSkiing=s>0?1-ss(tb,13.95,14.65):0
   const isThrow=s>0?win(22.38,22.93,23.85,24.4):0
   for(const [id,d] of [['L',1],['R',-1]]){
    const arm=Bns['Arm_'+id],fore=Bns['Forearm_'+id],hand=Bns['Hand_'+id]
    const rh=p[id+'h'],re=p[id+'e']
    const sitDamp=1-sitW*0.58
    const hyAdj=Math.max(0.14,rh[1]+dShY*sitDamp)
    // Pull Em-Ski wide chibi arm-hang (±0.29..0.34m) smoothly inward to slim human hip line (±0.205m)!
    const wideAmt=ss(Math.abs(rh[0]),0.22,0.30)*(1-ss(rh[1],0.62,0.82))*(1-isSkiing-isThrow)
    const hxAdj=rh[0]-d*0.088*wideAmt
    // Natural human elbow bend + forward swing pump when walking!
    const swingFwd=walkW>0.01?clamp((id==='L'?-strideZ:strideZ)/0.14,-1,1):0
    const goal=a.world([hxAdj,hyAdj+0.018*Math.max(0,swingFwd)*walkW,rh[2]+0.025*wideAmt+0.048*swingFwd*walkW])
    const r=hands?.[s>0?'girl':'boy']?.[id]
    const hasCustom=(
     (s>0&&(mtnClimb>0.01))||
     (s===d&&(finClasp>0.01||finHug>0.01))||
     (s===-d&&(holdFork>0.01||finHug>0.01))
    )
    if(r&&!hasCustom){
     const rAdj=r.to.clone();rAdj.y+=dShY*0.75
     goal.lerp(rAdj,r.w)
    }
    const pole=a.dir([
     re[0]*(1-0.45*wideAmt)+d*0.26*wideAmt,
     re[1]-0.24*Math.max(walkW,wideAmt),
     Math.min(re[2],-0.65*wideAmt)-0.30*walkW
    ])
    a.limb(arm,fore,hand,goal,pole)
    const [w]=p[id+'c']
    if(w>0.001){
     const foreAxis=hand.getWorldPosition(V()).sub(fore.getWorldPosition(V())).normalize().negate()
     const y=a.dir(p[id+'f']).negate().lerp(foreAxis,.16).normalize(),x=a.dir(p[id+'p']).multiplyScalar(-d)
     x.addScaledVector(y,-x.dot(y))
     if(x.lengthSq()<1e-6)x.copy(a.dir([d,0,0])).addScaledVector(y,-a.dir([d,0,0]).dot(y))
     x.normalize()
     a.turn(hand,hand.getWorldQuaternion(Q()).slerp(Q().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,V().crossVectors(x,y))),Math.min(1,w)))
    }
    hand.updateWorldMatrix(false,true)
   }
  }

  // ---- PHASE 2: CALIBRATED WORLD-SPACE HAND CONTACT & PROP SOLVER (ALL 9 INTERACTION WINDOWS!) ----
  for(const [a,p,s] of [[girl,P,1],[boy,B,-1]]){
   if(!a||!p||!savedFittedRest.has(a)||!actorRig.has(a))continue
   const rest=savedFittedRest.get(a)
   const meta=actorRig.get(a).meta

   for(const [id,d] of [['L',1],['R',-1]]){
    const innerFront=(s===d)
    const innerFork=(s===-d)

    const wClimb=(s>0)?mtnClimb:0
    const wFork=innerFork&&boy?holdFork:0
    const wFinC=innerFront&&boy?finClasp:0
    const wHug=boy?finHug:0
    const wFire=(!innerFront)?pop:0
    const wMug=(innerFront?cocoaMug:(cocoaMug*sipW))
    const wFree=(!innerFront)?Math.max(back,pull):0
    const wStun=(s<0)?dizzy:0

    const w=Math.max(wClimb,wFork,wFinC,wHug,wFire,wMug,wFree,wStun)
    const [cl,arm,el,h]=['Clavicle','Arm','Forearm','Hand'].map(n=>a.bones[n+'_'+id])
    if(!cl||!arm||!el||!h)continue

    if(w>0.001){
     const original=h.getWorldQuaternion(Q())
     const curTarget=pos(h)
     let target=curTarget.clone()
     let pole=a.dir(p[id+'e'])
     let f=null,n=null
     let clavZ=0,clavY=0

     if(wClimb>0.001){
      // Natural athletic mountain stair-climbing arm pump (ZERO scarecrow T-pose arms! Bent human elbows swinging cleanly opposite legs!)
      const stepPhase=(tb-121.20)*Math.PI/0.95
      const pump=Math.sin(stepPhase)*(id==='L'?1:-1)
      const reachUp=ss(tb,128.8,131.2)*0.16
      // Hands stay neatly beside waist/ribcage (x=±0.205m, bent forward z=+0.11..+0.20m, natural climbing pump!)
      const tx=d*(0.205+0.025*reachUp)
      const ty=0.77+0.075*Math.max(-0.4,pump)+reachUp
      const tz=0.115+0.085*pump+0.03*reachUp
      target.lerp(a.world([tx,ty,tz]),wClimb)
      // Elbows tucked naturally back-and-down (NEVER chicken-wing sideways!)
      pole.lerp(a.dir([d*0.26,-0.66,-0.72]),wClimb)
      clavZ=d*(0.04+0.08*reachUp)*wClimb
      // Forearm-aligned natural neutral palms facing inward toward torso!
      f=a.dir([-d*0.08,-0.28+0.42*Math.max(0,pump)+0.55*reachUp,0.92]).normalize()
      n=a.dir([-d*0.95,0.16,0.18]).normalize()
     }else if(wFire>0.001){
      target.lerp(a.world([d*0.42,1.16,0.20]),wFire*0.85)
      pole.lerp(a.dir([d*0.85,-0.55,-0.55]),wFire)
      clavZ=d*0.26*wFire
     }else if(wFinC>0.001){
      const wJ=wFinC
      const pEmSh=girl.bones.Arm_L.getWorldPosition(V()),pAnSh=boy.bones.Arm_R.getWorldPosition(V())
      const shMid=pEmSh.clone().lerp(pAnSh,0.48)
      const isClose=wFinC
      // Natural waist-high clasp (centered nicely in Scene 5 close-up camera & snug on 15.8s pull-up!)
      const claspY=(shMid.y-0.255-0.045*close5)
      const claspZ=shMid.z+(isClose?(0.14+0.02*ss(tb,38,39.6)):0.18)
      const center=V(shMid.x,claspY,claspZ)
      const dx=isClose?0.068:0.056
      const dy=isClose?(0.018-0.002*sq):0.012
      const dz=isClose?(-s*0.008):0
      target.lerp(center.add(V(-s*dx,-s*dy,dz)),wJ)
      pole.lerp(isClose?V(-s*0.78,-0.55,-0.52):V(-s*0.65,-0.40,0.85),wJ)
      clavY=-d*0.16*wJ
      // Warm overhand clasp: BOTH thumbs upright +Y, Anh wraps warmly over Em's cupped palm!
      if(s>0){f=V(0.92,0.10,0.26).normalize();n=V(-0.16,0.86,0.48).normalize()}
      else{f=V(-0.90,-0.22,0.28).normalize();n=V(0.16,-0.88,0.44).normalize()}
     }else if(wFork>0.001){
      // Scenes 14-15 Y-Fork walk facing -Z holding Em.Hand_R + Anh.Hand_L (ZERO 10-finger blob!)
      const pEmSh=girl.bones.Arm_R.getWorldPosition(V()),pAnSh=boy.bones.Arm_L.getWorldPosition(V())
      const shMid=pEmSh.clone().lerp(pAnSh,0.48)
      const sw=0.045*Math.sin(t*4.6)*win(97.6,98.6,115.8,117.1)
      const center=V(shMid.x,shMid.y-0.275,shMid.z-0.04+sw)
      // Facing -Z: Em is at x=-0.38 (her R is +X toward center), Anh is at x=+0.38 (his L is -X toward center)!
      const dx=0.064,dy=0.016
      target.lerp(center.add(V(-s*dx,-s*dy,-s*0.006)),wFork)
      pole.lerp(V(-s*0.68,-0.58,0.52),wFork) // elbows trail slightly behind (+Z) when walking -Z!
      clavY=d*0.14*wFork
      // Em.R (s=+1, d=-1) extends +X with cupped palm up; Anh.L (s=-1, d=+1) extends -X wrapping warmly over Em!
      if(s>0){f=V(0.92,0.10,-0.26).normalize();n=V(-0.16,0.86,-0.48).normalize()}
      else{f=V(-0.90,-0.22,-0.28).normalize();n=V(0.16,-0.88,-0.44).normalize()}
     }else if(wHug>0.001){
      // Scene 18 Grand Finale Warm Close Human Embrace (Em & Anh stepped close together, natural relaxed wraps, ZERO wrist twist!)
      const pEmChest=girl.bones.Chest.getWorldPosition(V()),pAnChest=boy.bones.Chest.getWorldPosition(V())
      if(s>0&&id==='L'){
       // Em's inner left arm wraps warmly behind Anh's upper back/shoulder!
       target.lerp(pAnChest.clone().add(V(0.03,0.02,-0.125)),wHug)
       pole.lerp(V(-0.65,-0.45,-0.65),wHug)
       f=V(0.84,0.16,-0.50).normalize();n=V(-0.22,0.08,0.96).normalize()
      }else if(s<0&&id==='R'){
       // Anh's inner right arm wraps warmly behind Em's mid-back!
       target.lerp(pEmChest.clone().add(V(-0.04,-0.04,-0.125)),wHug)
       pole.lerp(V(0.65,-0.45,-0.65),wHug)
       f=V(-0.84,0.10,-0.52).normalize();n=V(0.22,0.08,0.96).normalize()
      }else if(s>0&&id==='R'){
       // Em's outer right hand rests tenderly on Anh's side chest/waist!
       target.lerp(pAnChest.clone().add(V(-0.10,-0.08,0.115)),wHug)
       pole.lerp(V(-0.85,-0.55,-0.25),wHug)
       f=V(0.76,0.28,0.58).normalize();n=V(-0.42,0.20,-0.88).normalize()
      }else{
       // Anh's outer left hand rests warmly on Em's outer shoulder/upper arm!
       target.lerp(pEmChest.clone().add(V(-0.09,0.02,0.105)),wHug)
       pole.lerp(V(0.85,-0.45,0.25),wHug)
       f=V(-0.78,0.22,0.58).normalize();n=V(0.42,0.15,-0.88).normalize()
      }
     }else if(wMug>0.001){
      // Scenes 9-11 Cozy Cocoa Mugs: handle rotated toward holding hand (+X for Em.L, -X for Anh.R) -> ZERO mug wall piercing!
      const CAFE_X=-3.4,CAFE_Z=0.30
      const baseHold=s>0?V(CAFE_X-0.31,0.88,CAFE_Z+0.27):V(CAFE_X+0.31,0.92,CAFE_Z+0.27)
      const clinkP=V(CAFE_X-s*0.078,0.98,CAFE_Z+0.29)
      const sipP=s>0?V(CAFE_X-0.32,1.06,CAFE_Z+0.32):V(CAFE_X+0.32,1.12,CAFE_Z+0.34)
      const cupP=baseHold.clone().lerp(clinkP,clinkW).lerp(sipP,sipW)
      // Rotate Em's cup by +PI so handle faces +X (Em.Hand_L!); Anh's cup by +PI so handle faces -X (Anh.Hand_R!)
      const cupQ=E(0,s*0.25+Math.PI,-s*0.16*clinkW-s*0.14*sipW)
      if(innerFront){
       if(s>0){liveCupTargets.em=cupP.clone();liveCupTargets.emW=wMug;liveCupTargets.emQ=cupQ}
       else{liveCupTargets.anh=cupP.clone();liveCupTargets.anhW=wMug;liveCupTargets.anhQ=cupQ}
       // Place wrist cleanly on the HANDLE side (+s*0.088 -> +X for Em.L, -X for Anh.R) with palm facing INWARD (-s) around handle!
       target.lerp(cupP.clone().add(V(s*0.088,-0.012,-0.020)),wMug)
       pole.lerp(V(s*0.72,-0.62,-0.45),wMug)
       f=V(-s*0.25,0.05,0.96).normalize()
       n=V(-s*0.95,0.10,-0.25).normalize()
      }else{
       // Outer supporting hand cups the opposite warm side (-s*0.072) cleanly during CocoaSip!
       target.lerp(cupP.clone().add(V(-s*0.072,-0.015,-0.010)),wMug)
       pole.lerp(V(-s*0.80,-0.55,-0.45),wMug)
       f=V(s*0.32,0.06,0.94).normalize()
       n=V(s*0.93,0.08,-0.32).normalize()
      }
     }else if(wFree>0.001){
      target.lerp(a.world([d*0.205,0.68,0.055]),wFree)
      pole.lerp(a.dir([d*0.26,-0.55,-0.80]),wFree)
     }else if(wStun>0.001){
      target.lerp(a.world([d*0.30,0.78,0.10]),wStun)
      pole.lerp(a.dir([d*0.52,-0.48,-0.78]),wStun)
     }

     const qClav=rest.get(cl).q.clone()
      .multiply(Q().setFromAxisAngle(V(0,0,1),clavZ))
      .multiply(Q().setFromAxisAngle(V(0,1,0),clavY))
     cl.quaternion.slerp(qClav,w)
     arm.quaternion.copy(rest.get(arm).q)
     el.quaternion.copy(rest.get(el).q)
     cl.updateWorldMatrix(true,true)

     a.limb(arm,el,h,target,pole)
     if(!f){
      f=pos(h).sub(pos(el)).normalize()
      n=a.dir([-d,-0.15,0.18])
      if(wFire>0.001){
       f.lerp(a.dir([d*0.28,0.34,0.92]),0.75)
       n=a.dir([-d,0.55,0.05])
      }
     }
     // Keep the contact wrist aligned with the live forearm before building the
     // palm basis. This removes a visible hinge at the cuff during pull and clasp.
     f.lerp(pos(h).sub(pos(el)).normalize(),.14).normalize()
     const goalQ=handBasisQuat({fdir:f.toArray(),pnorm:n.toArray()},d)
     a.turn(h,original.slerp(goalQ,w))

     if(wFire>0.001){
      const grip=a.bones['Grip_'+id]
      if(grip)grip.position.lerp(V(-d*0.048,-0.058,0.030),wFire)
     }
    }

    // ---- PHASE 3: POST-`next.frame()` LIVING 5-FINGER ANATOMICAL SCULPTING (ALL 203.5 s!) ----
    finish.push(()=>{
     const [,pCurl,pSpread]=p[id+'c']
     const isOpenWave=(pCurl<0.12&&pSpread>0.40&&!wMug&&!wFire&&!wFork&&!wFinC)
     const breath=0.025*Math.sin(t*2.1+(s>0?0:1.4))
    const gripPulse=.018*Math.sin(t*1.7+(s>0?0:.9))*(.80*wFinC+.58*wFork+.42*wHug+.32*wMug+.22*wFire)

     FINGER_NAMES.forEach((fname,i)=>{
      for(const k of [1,2]){
       const b=a.bones[fname+k+'_'+id]
       if(!b||!rest.has(b))continue
       let ang
       if(i===4){
        // THUMB (uses its own 45-deg pronated CMC opposition axis -> wraps cleanly ACROSS palm!)
        if(wClimb>0.3)ang=(k===1?0.32:0.26)
        else if(wMug>0.3)ang=(k===1?0.36:0.28)
        else if(wFinC>0.3||wFork>0.3){
         ang=(k===1?(s<0?0.34:0.24):(s<0?0.28:0.20))+0.08*sq
        }else if(isOpenWave)ang=(k===1?0.06:0.05)
        else ang=(k===1?0.24:0.18)+breath*0.4 // natural relaxed living human thumb opposition!
       }else{
        // 4 FINGERS (Index=0, Middle=1, Ring=2, Little=3 — natural human cascade!)
        if(wClimb>0.3)ang=k===1?(0.42+0.07*i):(0.58+0.08*i)
        else if(wMug>0.3)ang=innerFront?(k===1?(0.68+0.05*i):(1.15+0.06*i)):(k===1?(0.34+0.05*i):(0.48+0.06*i))
        else if(wFinC>0.3||wFork>0.3){
         // Genuine warm finger wrap around partner's hand!
         const base1=s<0?0.42:0.32,base2=s<0?0.78:0.64
         ang=(k===1?base1:base2)+(k===1?0.06:0.08)*i+(k===1?0.09:0.12)*sq
        }else if(wHug>0.3){
         ang=k===1?(0.24+0.05*i):(0.30+0.06*i)
        }else if(isOpenWave){
         // Soft organic waving fingers (NEVER stiff flat paddles!)
         ang=k===1?(0.06+0.03*i):(0.10+0.04*i)
        }else{
         // Natural relaxed human resting cascade (Index straightest -> Little most curled!)
         const curlBoost=Math.max(0,pCurl-0.25)*0.75
         ang=(k===1?(0.24+0.09*i+curlBoost):(0.30+0.11*i+curlBoost*1.1))+breath
        }
       // A soft grip pulse travels from the proximal joint into the fingertip.
       // It is small enough to preserve contact and removes the frozen rubber-glove look.
       ang+=gripPulse*(k===1?.42:1)*(1+i*.08)
       }
       // Apply curl around finger's OWN anatomical hinge axis (Z) + subtle spread on MCP (k=1)
       const sp=(k===1&&i<4)?(i-1.5)*-(isOpenWave?0.10:0.025):0
       const qTarget=rest.get(b).q.clone()
        .multiply(Q().setFromAxisAngle(V(0,0,1),-d*ang))
        .multiply(Q().setFromAxisAngle(V(1,0,0),sp))
       b.quaternion.copy(qTarget)
      }
     })
     h.updateWorldMatrix(false,true)
    })
   }
  }

  return ()=>{for(const fn of finish)fn()}
 }

 function ensureLoaded(){
  if(loaded)return Promise.resolve(true)
  if(loading)return loading
  loading=Promise.all([
   loader.loadAsync('./ai-models/Em-5F-Rigged-v5.glb?v=7'),
   loader.loadAsync('./ai-models/Anh-5F-Rigged-v5.glb?v=7')
  ]).then(([emG,anhG])=>{
   emData=extractAsset(emG)
   boyData=extractAsset(anhG)
   loaded=true
   return true
  }).catch(err=>{
   console.warn('AI V3.6 v5 PBR rigged models failed to load:',err)
   loading=null
   return false
  })
  return loading
 }

 const ready=autoLoad?ensureLoaded():Promise.resolve(false)

 function hideOriginalMeshes(root){
  if(!root)return
  let m=savedOrigVis.get(root)
  if(!m){m=new Map();savedOrigVis.set(root,m)}
  root.traverse(o=>{
   if(!isOrigBody(o))return
   if(!m.has(o))m.set(o,o.visible)
   o.visible=false
  })
 }

 function restoreOriginalMeshes(root){
  if(!root||!savedOrigVis.has(root))return
  const m=savedOrigVis.get(root)
  for(const [o,vis] of m.entries())o.visible=vis
  savedOrigVis.delete(root)
 }

 // Sync AI-only prop placements (Cocoa mugs, Anh's dizzy spirals & snowball splat) cleanly to 4.3-4.5H anatomy!
 function syncAiProps(kit,girl,boy){
  if(!kit)return
  // 1. Cocoa Mugs (70-91s): sync to exact hand hold/clink/sip target so zero wall piercing!
  const cafe=kit.cafe
  if(cafe){
   if(liveCupTargets.emW>0.01&&cafe.cupEm?.visible){
    cafe.cupEm.position.lerp(liveCupTargets.em,liveCupTargets.emW)
    if(liveCupTargets.emQ)cafe.cupEm.quaternion.slerp(liveCupTargets.emQ,liveCupTargets.emW)
    cafe.cupEm.scale.setScalar(0.88)
   }
   if(liveCupTargets.anhW>0.01&&cafe.cupAnh?.visible){
    cafe.cupAnh.position.lerp(liveCupTargets.anh,liveCupTargets.anhW)
    if(liveCupTargets.anhQ)cafe.cupAnh.quaternion.slerp(liveCupTargets.anhQ,liveCupTargets.anhW)
    cafe.cupAnh.scale.setScalar(0.88)
   }
  }
  // 2. Anh's dizzy spirals & snowball splat scaled cleanly onto his 4.5-head Pixar glasses & cheek!
  if(kit.old?.swirl?.length){
   for(const sw of kit.old.swirl){
    sw.g.position.set(sw.s*0.036,0.072,0.098)
    if(sw.g.visible)sw.g.scale.multiplyScalar(0.34)
   }
  }
  if(kit.old?.splat&&kit.old.splat.visible){
   kit.old.splat.scale.setScalar(0.45)
   kit.old.splat.position.set(0.015,0.035,-0.015)
  }
  if(kit.old?.dust&&kit.old.dust.visible){
   kit.old.dust.scale.setScalar(0.55)
   kit.old.dust.position.set(-0.025,-0.025,0.005)
  }
 }

 function restoreOrigProps(kit){
  if(!kit)return
  if(kit.old?.swirl?.length){
   for(const sw of kit.old.swirl)sw.g.position.set(sw.s*0.1233,0.2,0.2705)
  }
  if(kit.old?.splat){
   kit.old.splat.scale.setScalar(1)
   kit.old.splat.position.set(0,0,0)
  }
  if(kit.old?.dust){
   kit.old.dust.scale.setScalar(1)
   kit.old.dust.position.set(0,0,0)
  }
 }

 function prepare({girl,boy,ski,anh,kit}){
  const showAi=active&&loaded
  if(!showAi){
   if(emSkinned&&emSkinned.visible)emSkinned.visible=false
   if(boySkinned&&boySkinned.visible)boySkinned.visible=false
   if(girl&&fittedActors.has(girl))restoreOriginalRest(girl)
   if(boy&&fittedActors.has(boy))restoreOriginalRest(boy)
   if(ski&&savedOrigVis.has(ski))restoreOriginalMeshes(ski)
   if(anh&&savedOrigVis.has(anh))restoreOriginalMeshes(anh)
   restoreOrigProps(kit)
   return false
  }
  if(girl&&!emSkinned&&emData)emSkinned=bindToActor(emData,girl,'Em_AI_Skinned',true)
  else if(girl&&!fittedActors.has(girl))applyCachedFittedRest(girl)
  if(boy&&!boySkinned&&boyData)boySkinned=bindToActor(boyData,boy,'Anh_AI_Skinned',false)
  else if(boy&&!fittedActors.has(boy))applyCachedFittedRest(boy)
  return true
 }

 function finalize({girl,boy,ski,anh,physics,kit,t=0}){
  const showAi=active&&loaded
  if(!showAi)return false
  if(ski)hideOriginalMeshes(ski)
  if(anh)hideOriginalMeshes(anh)
  syncAiProps(kit,girl,boy)
  if(emSkinned&&girl){
   applyForearmRoll(girl,t)
   girl.root.updateMatrixWorld(true)
   updateEmHairCollision(girl,physics)
   emSkinned.visible=true
  }
  if(boySkinned&&boy){
   applyForearmRoll(boy,t)
   boy.root.updateMatrixWorld(true)
   boySkinned.visible=true
  }
  return true
 }

 return {
  ready,
  get active(){return active},
  get loaded(){return loaded},
  async setActive(on){
   active=!!on
   if(active)await ensureLoaded()
   return active&&loaded
  },
  prepare,
  solve,
  finalize,
  update(ctx){prepare(ctx);return finalize(ctx)}
 }
}
