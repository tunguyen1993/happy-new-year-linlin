// Interactive touch/mouse reactions for v5: elastic mochi cheek pinch & bounce, headpat + floating hearts,
// body poke/tickle, Anh's crooked glasses + glint, and tap-sky fireworks. Zero triangle raycasting (<0.02 ms).
import * as T from 'three'
import {find} from './rig.mjs'

const V=(...a)=>new T.Vector3(...a),C=c=>new T.Color(c),sin=Math.sin,cos=Math.cos,PI=Math.PI
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x))
const Q=()=>new T.Quaternion(),E=(x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ'))

function makeHeartGeo(){
 const s=new T.Shape()
 s.moveTo(0,-.024)
 s.bezierCurveTo(.005,-.024,.032,-.002,.032,.016)
 s.bezierCurveTo(.032,.032,.014,.038,0,.022)
 s.bezierCurveTo(-.014,.038,-.032,.032,-.032,.016)
 s.bezierCurveTo(-.032,-.002,-.005,-.024,0,-.024)
 const g=new T.ExtrudeGeometry(s,{depth:.012,bevelEnabled:true,bevelSize:.004,bevelThickness:.004,bevelSegments:2})
 g.center();return g
}

function makeGlintTex(){
 const c=document.createElement('canvas');c.width=c.height=64
 const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32)
 g.addColorStop(0,'rgba(255,255,255,1)')
 g.addColorStop(.18,'rgba(255,244,210,.88)')
 g.addColorStop(.45,'rgba(255,200,145,.22)')
 g.addColorStop(1,'rgba(255,180,120,0)')
 x.fillStyle=g;x.fillRect(0,0,64,64)
 // Sleek tapered 4-point anime star sparkle (✦)
 x.fillStyle='rgba(255,255,255,.96)'
 x.beginPath()
 x.moveTo(32,3);x.quadraticCurveTo(33.5,30.5,61,32);x.quadraticCurveTo(33.5,33.5,32,61)
 x.quadraticCurveTo(30.5,33.5,3,32);x.quadraticCurveTo(30.5,30.5,32,3)
 x.closePath();x.fill()
 return new T.CanvasTexture(c)
}

// Analytical ray-vs-sphere distance (returns t >= 0 or -1 on miss)
function hitSphere(ray,center,radius){
 const oc=center.clone().sub(ray.origin)
 const b=oc.dot(ray.direction),c=oc.dot(oc)-radius*radius
 if(c<=0)return 0
 if(b<0)return -1
 const d=b*b-c;if(d<0)return -1
 return Math.max(0,b-Math.sqrt(d))
}

export function setupInteract(kit,animeLook,audio){
 const q=new URLSearchParams(location.search)
 const headless=q.has('sheet')||q.has('t')
 const {scene,camera,girl,boy,ski,anh,outfit}=kit
 const frameEl=document.querySelector('#frame')
 const canvas=document.querySelector('canvas')
 if(!headless&&canvas)canvas.style.touchAction='none'

 const makeBoyEntry=(b,a)=>b&&a?{id:'boy',isBoy:true,actor:b,root:a,k:1.054,eyes:find(a,'Eyes'),mouth:find(a,'Mouth'),frames:a.getObjectByName('Frames')}:null
 const actors=[
  {id:'girl',isBoy:false,actor:girl,root:ski,k:1.0,eyes:find(ski,'Eyes'),mouth:find(ski,'Mouth'),frames:null},
  makeBoyEntry(boy,anh)
 ]
 const syncBoy=(b=kit.boy,a=kit.anh)=>{if(!actors[1]&&b&&a)actors[1]=makeBoyEntry(b,a)}
 const dismissHint=()=>{document.querySelector('#hint')?.classList.add('dismissed')}

 // Per-actor live spring state (strictly zero until user interacts -> zero impact on non-interactive playback!)
 const mkState=()=>({
  pinchActive:false,pinchSide:1,
  pinchPos:V(16,12,18),pinchTarget:V(0,0,0),pinchCur:V(0,0,0),pinchVel:V(0,0,0),
  pinchAfter:0, // post-release happy giggle timer
  patTimer:0,patRub:0,patPhase:0,
  pokeTimer:0,pokeSide:1,
  glassTimer:0,glassSign:1,
  noseTimer:0,pinchRad:7.8,
  blush:0,
  lookX:0,lookY:0
 })
 const states=[mkState(),mkState()]

 // Floating 3D pink hearts & anime sparkle sprites
 const heartGeo=makeHeartGeo()
 const heartMats=['#ff7aa2','#ff9ec0','#ffd468'].map(col=>new T.MeshBasicMaterial({color:col,transparent:true,opacity:1,toneMapped:false}))
 const hearts=Array.from({length:14},(_,i)=>{
  const m=new T.Mesh(heartGeo,heartMats[i%heartMats.length]);m.visible=false;m.frustumCulled=false;scene.add(m)
  return {m,age:99,life:1,p0:V(),vx:0,vy:0,vz:0,spin:0,sc:1}
 })
 let heartIdx=0
 const spawnHearts=(worldPos,count=3,gold=false)=>{
  for(let i=0;i<count;i++){
   const h=hearts[heartIdx++%hearts.length]
   h.age=0;h.life=1.05+Math.random()*.45
   h.p0.copy(worldPos).add(V((Math.random()-.5)*.14,(Math.random()-.3)*.06,(Math.random()-.5)*.08))
   h.vx=(Math.random()-.5)*.22;h.vy=.34+Math.random()*.22;h.vz=(Math.random()-.5)*.10
   h.spin=(Math.random()-.5)*4;h.sc=.65+Math.random()*.55
   h.m.material=heartMats[gold?2:(i%2)]
   h.m.visible=true
  }
 }

 const glintTex=makeGlintTex()
 const glints=Array.from({length:8},()=>{
  const sp=new T.Sprite(new T.SpriteMaterial({map:glintTex,color:'#fff8d6',transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}))
  sp.visible=false;scene.add(sp);return {sp,age:99,life:.55,pos:V(),maxS:.22}
 })
 let glintIdx=0
 const spawnGlint=(worldPos,maxS=.22)=>{
  const g=glints[glintIdx++%glints.length]
  g.age=0;g.life=.52;g.pos.copy(worldPos);g.maxS=maxS;g.sp.visible=true
 }

 // Interactive user-tapped grand sky fireworks (sparks + silky trails + soft sky bloom!)
 const maxUfw=480
 const ufwP=new Float32Array(maxUfw*3),ufwC=new Float32Array(maxUfw*3),ufwS=new Float32Array(maxUfw)
 const ufwGeo=new T.BufferGeometry()
 ufwGeo.setAttribute('position',new T.BufferAttribute(ufwP,3))
 ufwGeo.setAttribute('color',new T.BufferAttribute(ufwC,3))
 ufwGeo.setAttribute('aSize',new T.BufferAttribute(ufwS,1))
 const ufwPts=new T.Points(ufwGeo,new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,
  uniforms:{uMap:{value:glintTex},uScale:{value:420}},
  vertexShader:`attribute vec3 color;attribute float aSize;varying vec3 vC;uniform float uScale;
   void main(){vC=color;vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=aSize*uScale/max(1.,-mv.z);}`,
  fragmentShader:`uniform sampler2D uMap;varying vec3 vC;
   void main(){vec4 t=texture2D(uMap,gl_PointCoord);if(t.a<.02)discard;gl_FragColor=vec4(vC*t.rgb,t.a);}`
 }))
 ufwPts.frustumCulled=false;ufwPts.visible=false;scene.add(ufwPts)
 const ufwLP=new Float32Array(maxUfw*6),ufwLC=new Float32Array(maxUfw*6)
 const ufwLGeo=new T.BufferGeometry()
 ufwLGeo.setAttribute('position',new T.BufferAttribute(ufwLP,3))
 ufwLGeo.setAttribute('color',new T.BufferAttribute(ufwLC,3))
 const ufwLines=new T.LineSegments(ufwLGeo,new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.92,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}))
 ufwLines.frustumCulled=false;ufwLines.visible=false;scene.add(ufwLines)
 const userFws=[]
 let ufwSeq=0
 const spawnSkyFirework=(ray)=>{
  // Works regardless of camera direction (both -Z front shots and +Z back-view shots in Scenes 7–8!)
  const pos=ray.origin.clone().addScaledVector(ray.direction,28)
  pos.y=Math.max(3.2,Math.min(7.8,pos.y))
  const kinds=lastStoryT>=139?['willow','crown','willow']:['heart','willow','crown'],kind=kinds[ufwSeq++%3]
  const pals={heart:['#fff0f6','#ff88b2','#ffd488','#ff5c93'],willow:['#fffce8','#ffe484','#ffba44','#ff942e'],crown:['#fff9e2','#7ce8ff','#ff82ae','#ffd866','#a4ffbe']}
  const pal=pals[kind],n=kind==='heart'?84:110,sparks=[]
  for(let i=0;i<n;i++){
   let vx,vy,vz,grav,drag,sz=1.1
   if(kind==='heart'){
    const ring=i<n*.36?.62:1.0,a=(i/(n*(ring<1?.36:.64)))*2*PI
    const hx=16*Math.pow(sin(a),3)/17,hy=(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a))/17
    vx=hx*3.1*ring;vy=hy*3.1*ring;vz=(Math.random()-.5)*.35;grav=.42;drag=1.45;sz=ring<1?.9:1.18
   }else if(kind==='willow'){
    const th=Math.random()*2*PI,ph=Math.acos(2*Math.random()-1),sp=1.9+Math.random()*2.5
    vx=sin(ph)*cos(th)*sp;vy=cos(ph)*sp*.9+.4;vz=sin(ph)*sin(th)*sp*.55;grav=1.22;drag=1.18;sz=1.08
   }else{
    const th=Math.random()*2*PI,ph=Math.acos(2*Math.random()-1),ring=i<n*.34?.54:1.0,sp=(2.8+Math.random()*1.1)*ring
    vx=sin(ph)*cos(th)*sp;vy=cos(ph)*sp;vz=sin(ph)*sin(th)*sp*.6;grav=.72;drag=1.42;sz=ring<1?.9:1.15
   }
   const col=C(pal[i%pal.length])
   sparks.push({vx,vy,vz,r:col.r,g:col.g,b:col.b,grav,drag,sz,phase:Math.random()*20,life:2.1+Math.random()*.55})
  }
  userFws.push({pos,age:0,sparks})
  if(userFws.length>4)userFws.shift()
  spawnGlint(pos,3.6)
  audio?.play('fwBoom',1.0)
 }

 // ---- Discreet Pause/Play button beside the speaker button (so tapping characters NEVER pauses!)
 if(!headless&&frameEl){
  const pBtn=document.createElement('button')
  pBtn.type='button';pBtn.title='Tạm dừng / chạy tiếp'
  pBtn.style.cssText=`position:absolute;z-index:4;right:56px;bottom:14px;width:36px;height:36px;border-radius:50%;border:1px solid #ffffff33;background:${kit.isMob?'#13234de6':'#13234dcc'};color:#fff6e8;font-size:14px;display:grid;place-items:center;cursor:pointer;padding:0;${kit.isMob?'':'backdrop-filter:blur(6px);'}opacity:.62;transition:opacity .25s`
  const syncPauseIcon=()=>{pBtn.textContent=frameEl.classList.contains('paused')?'▶':'⏸'}
  syncPauseIcon()
  pBtn.addEventListener('click',e=>{
   e.stopPropagation()
   window.__toggleStoryPause?.()
   setTimeout(syncPauseIcon,0)
  })
  new MutationObserver(()=>{
   syncPauseIcon()
   if(frameEl.classList.contains('holding'))skyTap=null
  }).observe(frameEl,{attributes:true,attributeFilter:['class']})
  frameEl.appendChild(pBtn)
 }

 // ---- Hit test ray against Em & Anh's cheeks, glasses, head crown, and body
 const raycaster=new T.Raycaster(),ndc=new T.Vector2()
 const pointerToRay=e=>{
  const rect=canvas.getBoundingClientRect()
  ndc.set(((e.clientX-rect.left)/rect.width)*2-1,-((e.clientY-rect.top)/rect.height)*2+1)
  raycaster.setFromCamera(ndc,camera)
  return {ray:raycaster.ray.clone(),ndc:ndc.clone()}
 }

 // Thick limbs as a row of spheres between two joints.
 const hitLimb=(ray,a,b,rad)=>{let best=-1;for(let i=0;i<=5;i++){const d=hitSphere(ray,a.clone().lerp(b,i/5),rad);if(d>=0&&(best<0||d<best))best=d}return best}
 // What is under the finger: the whole visible figure answers, and the place on the head decides how.
 function testHit(ray){
  syncBoy()
  let best=null
  const keep=(d,ai,zone,side,center)=>{if(d>=0&&(!best||d<best.d))best={d,ai,zone,side,center}}
  actors.forEach((A,ai)=>{
   if(!A||!A.root.visible)return
   const B=A.actor.bones,H=B.Head,k=A.k,at=n=>B[n].getWorldPosition(V()),hc=H.localToWorld(V(0,.27*k,-.01*k)),d=hitSphere(ray,hc,.295*k)
   if(d>=0){
    const p=H.worldToLocal(ray.origin.clone().addScaledVector(ray.direction,d)).divideScalar(k),ax=Math.abs(p.x),front=p.z>.10&&ax<.23,side=p.x>=0?1:-1
    const nose=A.isBoy?.126:.139
    let zone='head'
    if(front&&ax<.055&&p.y<nose+.055)zone='nose'
    else if(front&&p.y<.17)zone='cheek'
    else if(front&&A.isBoy&&p.y<.275)zone='glasses'
    keep(d,ai,zone,side,H.localToWorld(V(p.x*k,p.y*k,p.z*k)))
   }
   // her long hair down the back
   if(!A.isBoy&&outfit?.hair?.visible)keep(hitLimb(ray,H.localToWorld(V(0,.12,-.15)),H.localToWorld(V(0,-.22,-.17)),.185),ai,'head',0,hc)
   const chest=at('Chest')
   keep(hitLimb(ray,at('Hips'),B.Neck.getWorldPosition(V()).lerp(chest,.35),.195*k),ai,'body',0,chest)
   for(const [n,s] of [['L',1],['R',-1]]){
    keep(Math.max(hitLimb(ray,at('Arm_'+n),at('Forearm_'+n),.075*k),hitLimb(ray,at('Forearm_'+n),at('Middle1_'+n),.075*k)),ai,'body',s,chest)
    keep(Math.max(hitLimb(ray,at('Thigh_'+n),at('Shin_'+n),.10*k),hitLimb(ray,at('Shin_'+n),at('Foot_'+n),.095*k)),ai,'body',s,chest)
   }
  })
  // Whatever stands behind the counter is not touched through it.
  if(best&&kit.cafe?.group?.visible){raycaster.ray.copy(ray);const w=raycaster.intersectObject(kit.cafe.group,true).find(h=>h.object.isMesh&&h.object.visible&&!h.object.material.transparent);if(w&&w.distance<best.d-.02)return null}
  return best
 }

 // ---- Pointer / Touch handlers
 let drag=null,skyTap=null,lastStoryT=0
 const isConfession=()=>lastStoryT>=87.8&&lastStoryT<=119.5
 const startPinch=(ai,side,clientX,clientY,center)=>{
  const st=states[ai],A=actors[ai]
  if(!A)return
  st.pinchActive=true;st.pinchSide=side
  st.pinchPos.set(side*16.2,12.0,18.2);st.pinchRad=7.8;st.noseTimer=0
  // Immediate cute squish-tug outward even on a quick tap!
  st.pinchTarget.set(side*2.8,.4,1.2)
  st.blush=Math.max(st.blush,.85)
  st.lookX=side*.75;st.lookY=-.15
  drag={type:'cheek',ai,side,x0:clientX,y0:clientY,moved:false,worldPos:center.clone()}
  audio?.play('boing',.65)
  if(canvas)canvas.style.cursor='grabbing'
 }

 // A finger on the nose: it gives way, the eyes shut, then it springs back with a giggle.
 const nosePress=ai=>{const st=states[ai],A=actors[ai];if(!A)return
  st.noseTimer=.85;st.pinchPos.set(0,A.isBoy?12.6:13.9,25);st.pinchRad=3.0;st.pinchTarget.set(0,0,-1.5);st.blush=Math.max(st.blush,.8)
  spawnGlint(A.actor.bones.Head.localToWorld(V(0,(A.isBoy?.126:.139)*A.k,.30*A.k)),.08);audio?.play('boop',1)}
 if(!headless&&canvas){
  canvas.addEventListener('pointerdown',e=>{
   if(e.button>0)return
   // Let interactive story action prompts handle taps cleanly without poking or firing fireworks!
   if(frameEl?.classList.contains('awaiting-action')){skyTap=null;return}
   // Emotional guardrail: keep heartfelt confession scenes (tb 87.8..119.5) completely calm for hold-to-read!
   if(isConfession()){skyTap=null;return}
   const {ray,ndc:pNdc}=pointerToRay(e)
   const hit=testHit(ray)
   if(hit){
    e.onCharacter=true // the frame below must not take this press for hold-to-pause
    const st=states[hit.ai],A=actors[hit.ai]
    if(!A)return
    dismissHint()
    canvas.setPointerCapture?.(e.pointerId)
    if(hit.zone==='cheek'){
     startPinch(hit.ai,hit.side,e.clientX,e.clientY,hit.center)
    }else if(hit.zone==='nose'){
     nosePress(hit.ai)
     drag={type:'nose',ai:hit.ai}
    }else if(hit.zone==='glasses'){
     st.glassTimer=1.25;st.glassSign=(Math.random()>.5?1:-1);st.blush=Math.max(st.blush,.65)
     spawnGlint(A.actor.bones.Head.localToWorld(V(.12*A.k,.22*A.k,.30*A.k)),.26)
     audio?.play('ting',1)
    }else if(hit.zone==='head'){
     st.patTimer=1.35;st.patRub=1;st.blush=Math.max(st.blush,.90)
     drag={type:'head',ai:hit.ai,x0:e.clientX,y0:e.clientY,lastX:e.clientX,heartAcc:0}
     spawnHearts(A.actor.bones.Head.localToWorld(V(0,.56*A.k,.05*A.k)),3)
     audio?.play('sparkle',.9)
    }else if(hit.zone==='body'){
     const localHit=A.root.worldToLocal(hit.center.clone())
     st.pokeTimer=1.05;st.pokeSide=hit.side||(localHit.x>=0?1:-1);st.blush=Math.max(st.blush,.55)
     spawnGlint(hit.center,.20);spawnHearts(A.actor.bones.Head.localToWorld(V(0,.52*A.k,.05*A.k)),2,true)
     audio?.play('boop',1)
    }
   }else if(lastStoryT>34.4&&pNdc.y>-.15){
    // Defer sky firework until quick release (<220ms) so holding the sky to pause & read NEVER misfires a firework!
    skyTap={t0:performance.now(),x0:e.clientX,y0:e.clientY,ray:ray.clone()}
   }
  })

  canvas.addEventListener('pointerup',e=>{
   if(frameEl?.classList.contains('awaiting-action')){skyTap=null;return}
   if(skyTap){
    const dt=performance.now()-skyTap.t0,d=Math.hypot(e.clientX-skyTap.x0,e.clientY-skyTap.y0)
    const tap=skyTap;skyTap=null
    const lhe=frameEl?.dataset.lastHoldEnd?+frameEl.dataset.lastHoldEnd:-1e9
    const wasHolding=frameEl?.classList.contains('holding')||(performance.now()-lhe)<120
    if(dt<220&&d<14&&!wasHolding&&!isConfession()){
     dismissHint();spawnSkyFirework(tap.ray)
    }
   }
  })
  canvas.addEventListener('pointercancel',()=>{skyTap=null})

  canvas.addEventListener('pointermove',e=>{
   if(!drag){if(e.pointerType==='mouse')canvas.style.cursor=!frameEl?.classList.contains('awaiting-action')&&!isConfession()&&testHit(pointerToRay(e).ray)?'pointer':'default';return}
   const rect=canvas.getBoundingClientRect()
   const dx=(e.clientX-drag.x0)/Math.min(rect.width,rect.height)
   const dy=-(e.clientY-drag.y0)/Math.min(rect.width,rect.height)
   const st=states[drag.ai],A=actors[drag.ai]
   if(!A)return
   if(drag.type==='cheek'){
    drag.moved=drag.moved||Math.hypot(e.clientX-drag.x0,e.clientY-drag.y0)>4
    // Convert camera-plane drag into Head-local elastic cheek pull (in cm, clamped softly like mochi!)
    const camR=V(1,0,0).applyQuaternion(camera.quaternion)
    const camU=V(0,1,0).applyQuaternion(camera.quaternion)
    const worldPull=camR.multiplyScalar(dx*18).addScaledVector(camU,dy*18)
    const headInv=A.actor.bones.Head.getWorldQuaternion(Q()).invert()
    const localPull=worldPull.applyQuaternion(headInv)
    // Add outward cheek lift so pulling away feels genuinely squishy and bouncy!
    localPull.x=clamp(localPull.x+drag.side*2.2,-5.6,5.6)
    localPull.y=clamp(localPull.y,-3.2,3.4)
    localPull.z=clamp(localPull.z+1.4,-.8,3.6)
    st.pinchTarget.copy(localPull)
    st.blush=Math.min(1,.85+Math.hypot(dx,dy)*1.5)
    st.lookX=clamp(localPull.x*.18,-1,1);st.lookY=clamp(localPull.y*.2,-.6,.6)
   }else if(drag.type==='head'){
    const stepX=Math.abs(e.clientX-drag.lastX)
    drag.lastX=e.clientX;drag.heartAcc+=stepX
    st.patTimer=Math.max(st.patTimer,1.1);st.patRub=1;st.patPhase+=stepX*.07
    st.blush=Math.min(1,st.blush+.01*stepX)
    if(drag.heartAcc>42){
     drag.heartAcc=0
     spawnHearts(A.actor.bones.Head.localToWorld(V((Math.random()-.5)*.22,.56*A.k,.05*A.k)),2)
     audio?.play('sparkle',.55)
    }
   }
  })

  const endDrag=()=>{
   if(!drag)return
   const st=states[drag.ai],A=actors[drag.ai]
   if(drag.type==='cheek'){
    st.pinchActive=false
    // Kick spring velocity inward on release -> juicy mochi boing-boing bounce + happy giggle!
    st.pinchVel.addScaledVector(st.pinchCur,-8.5)
    st.pinchTarget.set(0,0,0)
    st.pinchAfter=1.25
    if(A){
     spawnHearts(A.actor.bones.Head.localToWorld(V(drag.side*.22*A.k,.24*A.k,.16*A.k)),3)
     spawnGlint(A.actor.bones.Head.localToWorld(V(drag.side*.19*A.k,.15*A.k,.24*A.k)),.18)
    }
    audio?.play('boing',1)
   }else if(drag.type==='head'){
    st.patRub=0
   }
   drag=null
   if(canvas)canvas.style.cursor='default'
  }
  canvas.addEventListener('pointerup',endDrag)
  canvas.addEventListener('pointercancel',endDrag)
 }

 // ---- Morph blending helper (adds/blends cleanly on top of current story pose)
 const blendMorph=(mesh,name,target,w)=>{
  const i=mesh.morphTargetDictionary?.[name]
  if(i===undefined||w<=.001)return
  const cur=mesh.morphTargetInfluences[i]
  mesh.morphTargetInfluences[i]=clamp(cur+(target-cur)*clamp(w))
 }

 let lastNow=performance.now()
 function update(t){
  if(window.story&&!window.story.interact)window.story.interact=api
  lastStoryT=t
  syncBoy()
  if(isConfession()){
   skyTap=null
   if(drag){
    const st=states[drag.ai]
    st.pinchActive=false;st.pinchTarget.set(0,0,0);st.patRub=0;drag=null
    if(canvas)canvas.style.cursor='default'
   }
  }
  const now=performance.now()
  const dt=Math.min(.04,Math.max(.001,(now-lastNow)/1000))
  lastNow=now

  // Update each actor's springs & apply additive bone + morph + elastic shader overlays
  let anyActive=false
  actors.forEach((A,ai)=>{
   if(!A)return
   const st=states[ai]
   // Spring physics for elastic cheek pinch (stiff when dragging, bouncy underdamped spring on release!)
   const stiff=st.pinchActive?220:260,damp=st.pinchActive?18:9.5
   const acc=st.pinchTarget.clone().sub(st.pinchCur).multiplyScalar(stiff).addScaledVector(st.pinchVel,-damp)
   st.pinchVel.addScaledVector(acc,dt)
   st.pinchCur.addScaledVector(st.pinchVel,dt)
   if(!st.pinchActive&&st.pinchCur.lengthSq()<1e-5&&st.pinchVel.lengthSq()<1e-4){st.pinchCur.set(0,0,0);st.pinchVel.set(0,0,0)}

   st.pinchAfter=Math.max(0,st.pinchAfter-dt)
   if(!st.patRub)st.patTimer=Math.max(0,st.patTimer-dt)
   st.pokeTimer=Math.max(0,st.pokeTimer-dt)
   st.glassTimer=Math.max(0,st.glassTimer-dt)
   if(st.noseTimer>0){st.noseTimer=Math.max(0,st.noseTimer-dt);if(st.noseTimer<.62&&!st.pinchActive)st.pinchTarget.set(0,0,0)}
   if(!st.pinchActive&&st.patTimer<=0&&st.pokeTimer<=0&&st.glassTimer<=0&&st.pinchAfter<=0&&st.noseTimer<=0){
    st.blush=Math.max(0,st.blush-dt*1.1)
   }

   const pinchMag=st.pinchCur.length()
   const active=st.pinchActive||pinchMag>.01||st.pinchAfter>0||st.patTimer>0||st.pokeTimer>0||st.glassTimer>0||st.noseTimer>0||st.blush>.005
   animeLook?.setFaceReact(A.isBoy,{pinchPos:st.pinchPos,pinchVec:st.pinchCur,pinchRad:st.pinchRad,blushBoost:st.blush})
   if(!active)return
   anyActive=true

   const B=A.actor.bones
   // 0. Nose
   if(st.noseTimer>0){
    const p=1-st.noseTimer/.85,shut=clamp(p/.10)*(1-clamp((p-.42)/.2)),glad=clamp((p-.40)/.18)*(1-clamp((p-.80)/.2))
    B.Head.quaternion.multiply(E(-.10*shut+.05*glad,0,.05*sin(p*22)*glad))
    blendMorph(A.eyes,'Blink',1,shut);blendMorph(A.eyes,'BrowUp',.8,Math.max(shut,glad*.7))
    blendMorph(A.mouth,'Surprise',.9,shut);blendMorph(A.mouth,'Joy',0,shut);blendMorph(A.mouth,'SoftSmile',0,Math.max(shut,glad));blendMorph(A.mouth,'Joy',.95,glad);blendMorph(A.mouth,'Surprise',0,glad)
   }

   // 1. Cheek pinch & boing head tilt + cute surprised/giggling face
   if(st.pinchActive||pinchMag>.02){
    const pull=clamp(pinchMag/4.5)
    B.Head.quaternion.multiply(E(-st.pinchCur.y*.035,st.pinchCur.x*.045,-st.pinchCur.x*.052))
    B.Neck.quaternion.multiply(E(0,st.pinchCur.x*.02,-st.pinchCur.x*.022))
    if(st.pinchActive){
     blendMorph(A.mouth,'Surprise',.78,pull*.95);blendMorph(A.mouth,'Joy',0,pull*.9);blendMorph(A.mouth,'SoftSmile',0,pull*.9)
     blendMorph(A.eyes,'BrowUp',.7,pull*.85);blendMorph(A.eyes,'Worry',.55,pull*.85)
     blendMorph(A.eyes,st.lookX>0?'LookLeft':'LookRight',Math.abs(st.lookX),pull*.9)
    }
   }
   if(!st.pinchActive&&st.pinchAfter>0){
    const w=clamp(st.pinchAfter/.5)*clamp((1.25-st.pinchAfter)/.15)
    B.Head.quaternion.multiply(E(.04*sin(st.pinchAfter*18)*w,0,.06*sin(st.pinchAfter*14)*w))
    blendMorph(A.mouth,'Joy',1,w*.92);blendMorph(A.mouth,'SoftSmile',0,w*.92);blendMorph(A.mouth,'Surprise',0,w*.92)
    blendMorph(A.eyes,'Blink',.85*clamp(st.pinchAfter-.55,0,.7)/.7,w*.75)
   }

   // 2. Headpat happy squish + closed blissful smile + swaying hair!
   if(st.patTimer>0){
    const w=clamp(st.patTimer/.45)
    const bob=st.patRub?sin(st.patPhase)*.08:sin(st.patTimer*10)*.05
    B.Hips.position.y-=.018*A.k*w
    B.Head.quaternion.multiply(E(.09*w,bob*.7*w,bob*w))
    B.Spine.quaternion.multiply(E(.04*w,0,bob*.3*w))
    if(!A.isBoy&&outfit?.hair)outfit.hair.rotation.z+=bob*.18*w
    blendMorph(A.eyes,'Blink',1,w*.95);blendMorph(A.eyes,'BrowUp',.35,w*.6)
    blendMorph(A.mouth,'Joy',.72,w*.88);blendMorph(A.mouth,'SoftSmile',0,w*.8)
   }

   // 3. Body poke / tickle startled wiggle & giggle!
   if(st.pokeTimer>0){
    const p=1-st.pokeTimer/1.05,env=Math.sin(PI*clamp(p/.85))*clamp(st.pokeTimer/.25)
    const wig=sin(p*28)*env
    B.Hips.position.y+=Math.max(0,sin(p*PI*2))*.024*A.k*env
    B.Spine.quaternion.multiply(E(-.08*env,st.pokeSide*.14*env,-st.pokeSide*.11*env+.05*wig))
    B.Head.quaternion.multiply(E(-.06*env,st.pokeSide*.16*env,.08*wig))
    if(p<.28){
     blendMorph(A.mouth,'Surprise',.85,env);blendMorph(A.eyes,'BrowUp',.9,env)
    }else{
     blendMorph(A.mouth,'Joy',1,env);blendMorph(A.mouth,'Surprise',0,env);blendMorph(A.mouth,'SoftSmile',0,env)
     blendMorph(A.eyes,'Blink',1,clamp(env*1.6))
    }
   }

   // 4. Anh's glasses playful tilt & spring-back!
   if(A.frames){
    if(st.glassTimer>0){
     const age=1.25-st.glassTimer,tilt=st.glassSign*.22*Math.exp(-3.4*age)*cos(age*14)
     A.frames.rotation.set(0,0,tilt)
     const w=clamp(st.glassTimer/.4)
     blendMorph(A.eyes,'BrowUp',.85,w*.85);blendMorph(A.mouth,'Surprise',.65,clamp(st.glassTimer-.55,0,.7)/.7)
    }else A.frames.rotation.set(0,0,0)
   }

   A.root.updateMatrixWorld(true)
  })

  // Update floating 3D hearts
  for(const h of hearts){
   if(h.age>=h.life){h.m.visible=false;continue}
   h.age+=dt;const u=h.age/h.life
   h.m.visible=true
   h.m.position.set(h.p0.x+h.vx*h.age+sin(h.age*5.5)*.025,h.p0.y+h.vy*h.age,h.p0.z+h.vz*h.age)
   h.m.rotation.set(.15*sin(h.age*4),h.age*h.spin,.12*cos(h.age*5))
   const s=h.sc*clamp(u/.15)*(1-clamp((u-.65)/.35))
   h.m.scale.setScalar(Math.max(.001,s))
  }

  // Update anime glint stars
  for(const g of glints){
   if(g.age>=g.life){g.sp.visible=false;continue}
   g.age+=dt;const u=g.age/g.life
   g.sp.visible=true;g.sp.position.copy(g.pos)
   g.sp.scale.setScalar(g.maxS*sin(PI*u))
   g.sp.material.opacity=sin(PI*u)
   g.sp.material.rotation=u*2.4
  }

  // Update user-tapped grand sky fireworks (sparks + silky velocity trails)
  if(userFws.length){
   ufwPts.material.uniforms.uScale.value=.33*(kit.gl?.domElement?.height||1278)
   let pi=0,li=0
   for(let i=userFws.length-1;i>=0;i--){
    const fw=userFws[i];fw.age+=dt
    let alive=0
    for(const sp of fw.sparks){
     if(fw.age>=sp.life)continue;alive++
     if(pi>=maxUfw)continue
     const k=sp.drag,ef=(1-Math.exp(-k*fw.age))/k
     const x=fw.pos.x+sp.vx*ef,y=fw.pos.y+sp.vy*ef-.5*sp.grav*fw.age*fw.age,z=fw.pos.z+sp.vz*ef
     const prog=fw.age/sp.life,tw=prog>.42?.55+.45*sin(fw.age*26+sp.phase):1
     const br=Math.pow(1-prog,1.35)*tw
     ufwP[pi*3]=x;ufwP[pi*3+1]=y;ufwP[pi*3+2]=z
     ufwC[pi*3]=sp.r*br;ufwC[pi*3+1]=sp.g*br;ufwC[pi*3+2]=sp.b*br
     ufwS[pi]=sp.sz*(.52+.52*(1-prog))*1.2;pi++
     const dt0=Math.max(0,fw.age-.17),ef0=(1-Math.exp(-k*dt0))/k
     ufwLP[li*6]=x;ufwLP[li*6+1]=y;ufwLP[li*6+2]=z
     ufwLP[li*6+3]=fw.pos.x+sp.vx*ef0;ufwLP[li*6+4]=fw.pos.y+sp.vy*ef0-.5*sp.grav*dt0*dt0;ufwLP[li*6+5]=fw.pos.z+sp.vz*ef0
     ufwLC[li*6]=sp.r*br*.94;ufwLC[li*6+1]=sp.g*br*.94;ufwLC[li*6+2]=sp.b*br*.94
     ufwLC[li*6+3]=sp.r*br*.08;ufwLC[li*6+4]=sp.g*br*.08;ufwLC[li*6+5]=sp.b*br*.08;li++
    }
    if(!alive)userFws.splice(i,1)
   }
   ufwPts.visible=pi>0;ufwLines.visible=li>0
   ufwGeo.setDrawRange(0,pi);ufwGeo.attributes.position.needsUpdate=true;ufwGeo.attributes.color.needsUpdate=true;ufwGeo.attributes.aSize.needsUpdate=true
   ufwLGeo.setDrawRange(0,li*2);ufwLGeo.attributes.position.needsUpdate=true;ufwLGeo.attributes.color.needsUpdate=true
  }else{ufwPts.visible=false;ufwLines.visible=false}
 }

 // Expose clean test/debug API on window.story (works for visual testing in headless Chrome too!)
 const api={
  update,
  attachBoy(b,a){syncBoy(b??kit.boy,a??kit.anh)},
  syncStage2(k){syncBoy(k?.boy??kit.boy,k?.anh??kit.anh)},
  pinch(who='girl',side='L',dx=4.5,dy=.6){
   syncBoy()
   const ai=who==='boy'?1:0,s=side==='L'?1:-1,st=states[ai]
   if(!actors[ai])return
   st.pinchActive=true;st.pinchSide=s;st.pinchPos.set(s*16.2,12.0,18.2);st.pinchRad=7.8
   st.pinchTarget.set(s*dx,dy,1.6);st.pinchCur.copy(st.pinchTarget);st.blush=.95;st.lookX=s*.8
  },
  headpat(who='girl'){
   syncBoy()
   const ai=who==='boy'?1:0,A=actors[ai],st=states[ai]
   if(!A)return
   st.patTimer=1.2;st.patRub=1;st.blush=.95
   spawnHearts(A.actor.bones.Head.localToWorld(V(0,.56*A.k,.05*A.k)),4)
   hearts.forEach(h=>{if(h.age<h.life)h.age=.28})
  },
  nose(who='girl'){syncBoy();nosePress(who==='boy'?1:0)},
  hit(x,y){const r=canvas.getBoundingClientRect(),h=testHit(pointerToRay({clientX:r.left+x*r.width,clientY:r.top+y*r.height}).ray);return h&&[h.ai,h.zone,h.side]},
  glasses(){
   syncBoy()
   const st=states[1],A=actors[1]
   if(!A)return
   st.glassTimer=1.18;st.glassSign=1;st.blush=.75
   spawnGlint(A.actor.bones.Head.localToWorld(V(.12*A.k,.22*A.k,.30*A.k)),.28)
   glints.forEach(g=>{if(g.age<g.life)g.age=.24})
  },
  poke(who='girl'){
   syncBoy()
   const ai=who==='boy'?1:0,st=states[ai],A=actors[ai]
   if(!A)return
   st.pokeTimer=.88;st.pokeSide=1;st.blush=.65
   spawnHearts(A.actor.bones.Head.localToWorld(V(0,.52*A.k,.05*A.k)),3,true)
   hearts.forEach(h=>{if(h.age<h.life)h.age=.25})
  },
  reset(){
   states.forEach((st,i)=>{Object.assign(st,mkState());animeLook?.setFaceReact(i===1,{pinchVec:V(0,0,0),blushBoost:0})})
   hearts.forEach(h=>{h.age=99;h.m.visible=false});glints.forEach(g=>{g.age=99;g.sp.visible=false})
   if(actors[1]?.frames)actors[1].frames.rotation.set(0,0,0)
  }
 }
 return api
}
