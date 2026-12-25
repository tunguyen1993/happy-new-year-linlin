// Scene "2026": the sculpted hill (hill.bin, made by ../webgl-task/build-hill.mjs), Em's 12 steps up its snow trail with a star
// for every month, the cloth flag on the summit and the wind turbine that starts turning in April.
import * as T from 'three'
import {STEPS,FLAG,TURBINE} from './hill-shape.mjs?v=2027v11'

const V=(...a)=>new T.Vector3(...a),C=c=>new T.Color(c),sin=Math.sin,cos=Math.cos,PI=Math.PI
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x))
const ss=(t,a,b)=>{const x=clamp((t-a)/(b-a));return x*x*(3-2*x)}
const hash=i=>{const s=sin(i*127.1+3.7)*43758.5453;return s-Math.floor(s)}

export const STEP_T0=121.20
export const STEP_DT=0.95

export const SUMMIT=STEPS[11],TRAIL_FOOT=[.02,0,2.42],ANH_BASE=[.565,0,2.95],MAN_BASE=[-.64,0,2.80]
export const getMountainSteps=()=>STEPS.map(([x,y,z],i)=>({i,t:STEP_T0+i*STEP_DT,at:[x,y,z],yaw:i===11?.06:clamp((STEPS[i+1][0]-x)*2.6,-.7,.7),star:[x,y+.075,z+.13]}))

// ---- The hill: rock and snow painted in the palette of the reference, lit by the low sun, warmed by the stars.
export const STAR_GLOW=Array.from({length:12},()=>new T.Vector4(0,-99,0,0))
function buildHill(atmo){
 const mat=new T.ShadowMaterial();mat.transparent=false;mat.toneMapped=false;mat.fog=false
 mat.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{uGlow:{value:STAR_GLOW},uTime:atmo.time})
  s.vertexShader='attribute vec4 aBake;varying vec4 vB;varying vec3 vP,vN;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvB=aBake;vP=transformed;vN=normal;')
  s.fragmentShader=`varying vec4 vB;varying vec3 vP,vN;uniform vec4 uGlow[12];uniform float uTime;
   float h31(vec3 p){p=fract(p*vec3(.1031,.1030,.0973)*7.);p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
   float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
   vec3 srgb(vec3 c){return pow(c,vec3(2.2));}
  `+s.fragmentShader.replace(/gl_FragColor = vec4\([^;]*;/,`
   vec3 N=normalize(vN),L=normalize(vec3(-.80,.62,.52));float snow=vB.x,ao=vB.y,sun=vB.z;
   // Rock: long vertical fractures and small chips. Snow: a fine crust.
   float a=n3(vP*vec3(30.,8.,30.)),b=n3(vP*vec3(70.,34.,70.)),crack=smoothstep(.62,.70,n3(vP*vec3(19.,3.4,19.)+7.));
   vec3 bump=vec3(n3(vP*vec3(34.,11.,34.)+3.)-.5,n3(vP*vec3(30.,16.,30.)+9.)-.5,n3(vP*vec3(34.,11.,34.)+17.)-.5);
   vec3 Nr=normalize(N+bump*.75),Ns=normalize(N+(vec3(n3(vP*26.),n3(vP*26.+5.),n3(vP*26.+11.))-.5)*.20);
   float lr=clamp(dot(Nr,L)*.62+.34,0.,1.)*mix(.45,1.,sun)*mix(.35,1.,ao);
   vec3 rock=lr<.45?mix(srgb(vec3(.085,.10,.185)),srgb(vec3(.28,.28,.345)),lr/.45):mix(srgb(vec3(.28,.28,.345)),srgb(vec3(.60,.565,.555)),(lr-.45)/.55);
   rock*=.80+.34*a+.16*b;rock*=1.-.42*crack;rock=mix(rock,rock*vec3(1.08,.99,.91),n3(vP*4.)*.7);
   rock=mix(rock,srgb(vec3(.80,.85,.93)),smoothstep(.62,.86,N.y+.35*(b-.5))*.5); // powder caught on flat faces
   float ls=smoothstep(.10,.92,dot(Ns,L)*.60+.40)*mix(.30,1.,sun)*mix(.42,1.,ao);
   vec3 wh=ls<.5?mix(srgb(vec3(.44,.56,.75)),srgb(vec3(.77,.82,.895)),ls*2.):mix(srgb(vec3(.77,.82,.895)),srgb(vec3(.95,.955,.955)),ls*2.-1.);
   wh*=.975+.05*n3(vP*60.);
   vec3 col=mix(rock,wh,snow);
   float man=1.-getShadowMask();col=mix(col,col*vec3(.42,.50,.66),man*.72);
   // Each star warms the snow around it; the light saturates softly, so the trail keeps its grain and never burns out.
   float g=0.;for(int i=0;i<12;i++){vec3 q=vP-uGlow[i].xyz;g+=uGlow[i].w*exp(-dot(q,q)*30.);}g=(1.-exp(-g*.95))*smoothstep(-.02,.15,vP.y);
   col=mix(col,col*vec3(1.10,.84,.46)+vec3(.09,.045,.0)*(.3+.7*snow),g*mix(.35,.84,snow));
   gl_FragColor=vec4(col,1.);`)
 }
 mat.customProgramCacheKey=()=>'hill-1'
 const mesh=new T.Mesh(new T.BufferGeometry(),mat);mesh.receiveShadow=true;mesh.frustumCulled=false;mesh.userData.noAO=true;mesh.visible=false
 const load=async(tries=4)=>{for(let k=1;;k++)try{const r=await fetch('./hill.bin?v=2027v10');if(!r.ok)throw Error(r.status);return await r.arrayBuffer()}catch(e){if(k>=tries)throw e;await new Promise(r=>setTimeout(r,900*k))}}
 const ready=load().then(buf=>{
  const [n,m,w]=new Uint32Array(buf,0,4),g=mesh.geometry,I=(a,k,norm)=>new T.InterleavedBufferAttribute(new T.InterleavedBuffer(a,4),k,0,norm),p=new Float32Array(n*3),raw=new Int16Array(buf,16,n*4)
  for(let i=0;i<n;i++)for(let k=0;k<3;k++)p[i*3+k]=raw[i*4+k]/12000
  g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',I(new Int8Array(buf,16+n*8,n*4),3,true));g.setAttribute('aBake',new T.BufferAttribute(new Uint8Array(buf,16+n*12,n*4),4,true))
  g.setIndex(new T.BufferAttribute(new (w===4?Uint32Array:Uint16Array)(buf,16+n*16,m),1));mesh.visible=true
 }).catch(e=>console.warn('hill',e))
 return {mesh,ready}
}

function makeSwallowtailFlagTex(){
 const c=document.createElement('canvas');c.width=1024;c.height=512
 const x=c.getContext('2d')
 x.clearRect(0,0,1024,512)

 const drawBannerPath=(ctx,inset=0)=>{
  const l=16+inset,r=1004-inset*1.35,notchX=864-inset*.8
  const topY=38+inset,botY=474-inset
  ctx.beginPath()
  ctx.moveTo(l,topY)
  ctx.bezierCurveTo(330,10+inset,680,76+inset,r,42+inset)
  ctx.quadraticCurveTo(920,165,notchX,256)
  ctx.quadraticCurveTo(920,347,r,470-inset)
  ctx.bezierCurveTo(680,502-inset,330,438-inset,l,botY)
  ctx.closePath()
 }

 drawBannerPath(x,0)
 x.save();x.clip()

 const bg=x.createLinearGradient(0,20,1000,490)
 bg.addColorStop(0,'#cf3a32')
 bg.addColorStop(.32,'#bd2c2a')
 bg.addColorStop(.68,'#a32024')
 bg.addColorStop(1,'#7d151b')
 x.fillStyle=bg;x.fillRect(0,0,1024,512)

 const folds=[
  [180,120,'rgba(255,220,180,.18)'],
  [380,115,'rgba(68,8,14,.20)'],
  [585,130,'rgba(255,225,185,.19)'],
  [795,120,'rgba(62,8,14,.22)']
 ]
 for(const [cx,w,col] of folds){
  const g=x.createLinearGradient(cx-w,0,cx+w,0)
  g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.5,col);g.addColorStop(1,'rgba(0,0,0,0)')
  x.fillStyle=g;x.fillRect(0,0,1024,512)
 }
 x.fillStyle='rgba(255,245,225,.028)'
 for(let y=0;y<512;y+=6)x.fillRect(0,y,1024,2)

 const drawTrim=(inset,width,color)=>{
  x.strokeStyle=color;x.lineWidth=width;x.lineCap='round';x.lineJoin='round'
  x.beginPath()
  x.moveTo(22+inset,38+inset)
  x.bezierCurveTo(330,10+inset,680,76+inset,988-inset,42+inset)
  x.stroke()
  x.beginPath()
  x.moveTo(22+inset,474-inset)
  x.bezierCurveTo(330,438-inset,680,502-inset,988-inset,470-inset)
  x.stroke()
 }
 drawTrim(26,22,'rgba(85,18,14,.45)')
 drawTrim(24,18,'#ecc05a')
 drawTrim(24,7,'#fff2b2')
 drawTrim(52,5,'#d79e3e')

 const hg=x.createLinearGradient(16,0,54,0)
 hg.addColorStop(0,'#7c171a');hg.addColorStop(.6,'rgba(120,24,26,.45)');hg.addColorStop(1,'rgba(0,0,0,0)')
 x.fillStyle=hg;x.fillRect(16,0,46,512)

 x.save()
 x.translate(456,262)
 x.rotate(.018)
 x.textAlign='center';x.textBaseline='middle'
 x.font='800 228px "Arial Rounded MT Bold","Hiragino Maru Gothic ProN","Be Vietnam Pro",system-ui,sans-serif'
 x.fillStyle='rgba(66,10,12,.58)'
 x.fillText('2026',7,10)
 x.lineWidth=14;x.strokeStyle='#7a3b14';x.lineJoin='round'
 x.strokeText('2026',0,0)
 const tg=x.createLinearGradient(0,-105,0,108)
 tg.addColorStop(0,'#fff8ce')
 tg.addColorStop(.32,'#ffe17d')
 tg.addColorStop(.68,'#efb242')
 tg.addColorStop(1,'#c97e24')
 x.fillStyle=tg
 x.fillText('2026',0,0)
 x.lineWidth=3.5;x.strokeStyle='rgba(255,252,226,.55)'
 x.strokeText('2026',-1,-2)
 x.restore()

 x.restore()
 drawBannerPath(x,0)
 x.strokeStyle='#5a1216';x.lineWidth=7;x.lineJoin='round';x.stroke()

 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;return tex
}

// Crisp glowing halo WITH delicate 4-point diamond star cross-flare ✨ matching 15_mountain_2026.jpg!
function makeStarFlareTex(){
 const c=document.createElement('canvas');c.width=c.height=128
 const x=c.getContext('2d')
 const g=x.createRadialGradient(64,64,0,64,64,58)
 g.addColorStop(0,'rgba(255,252,216,1)')
 g.addColorStop(.22,'rgba(255,218,108,.85)')
 g.addColorStop(.52,'rgba(255,172,54,.24)')
 g.addColorStop(1,'rgba(255,150,35,0)')
 x.fillStyle=g;x.fillRect(0,0,128,128)
 // Crisp 4-point diamond cross rays ✨
 x.save();x.translate(64,64)
 for(let r=0;r<2;r++){
  x.rotate(r*PI/2)
  const rg=x.createLinearGradient(-56,0,56,0)
  rg.addColorStop(0,'rgba(255,244,190,0)')
  rg.addColorStop(.42,'rgba(255,246,204,.55)')
  rg.addColorStop(.50,'rgba(255,255,240,.95)')
  rg.addColorStop(.58,'rgba(255,246,204,.55)')
  rg.addColorStop(1,'rgba(255,244,190,0)')
  x.fillStyle=rg
  x.beginPath();x.moveTo(-56,0);x.quadraticCurveTo(0,-4.5,56,0);x.quadraticCurveTo(0,4.5,-56,0);x.fill()
 }
 x.restore()
 return new T.CanvasTexture(c)
}

function buildClothFlag2026(){
 const g=new T.Group()
 const pole=new T.Mesh(new T.CylinderGeometry(.013,.017,1.16,10),new T.MeshStandardMaterial({color:'#6c4428',roughness:.74}))
 pole.position.y=.58;g.add(pole)
 const goldMat=new T.MeshStandardMaterial({color:'#f8cf62',emissive:'#6e460c',emissiveIntensity:.24,roughness:.24,metalness:.65})
 const collar=new T.Mesh(new T.TorusGeometry(.017,.005,8,16),goldMat)
 collar.rotation.x=PI/2;collar.position.y=1.14;g.add(collar)
 const finial=new T.Mesh(new T.SphereGeometry(.032,14,12),goldMat)
 finial.position.y=1.18;g.add(finial)
 for(const ry of [1.08,.76]){
  const ring=new T.Mesh(new T.TorusGeometry(.018,.004,6,14),goldMat)
  ring.rotation.x=PI/2;ring.position.y=ry;g.add(ring)
 }
 const W=.78,H=.40
 const flagGeo=new T.PlaneGeometry(W,H,32,12);flagGeo.translate(W/2,0,0)
 const basePos=new Float32Array(flagGeo.attributes.position.array)
 const cloth=new T.Mesh(flagGeo,new T.MeshStandardMaterial({
  map:makeSwallowtailFlagTex(),transparent:true,alphaTest:.15,side:T.DoubleSide,
  roughness:.52,metalness:.06,emissive:'#6b1c18',emissiveIntensity:.26
 }))
 cloth.position.set(.010,.92,0);g.add(cloth)
 function animate(t){
  const p=flagGeo.attributes.position,n=flagGeo.attributes.normal
  for(let i=0;i<p.count;i++){
   const bx=basePos[i*3],by=basePos[i*3+1],u=bx/W
   const yWave=.026*sin(u*PI*1.35+.2)*u+.018*sin(t*2.6+u*3.2)*u-.022*u*u
   const zWave=sin(u*5.2-t*3.8)*.048*u+sin(u*9.4-t*6.4)*.014*u*u
   const dzdx=(cos(u*5.2-t*3.8)*5.2*.048*u+sin(u*5.2-t*3.8)*.048)/W
   const invL=1/Math.hypot(dzdx,1)
   p.setXYZ(i,bx-.026*u*u,by+yWave,zWave)
   n.setXYZ(i,-dzdx*invL,0,invL)
  }
  p.needsUpdate=true;n.needsUpdate=true
 }
 return {group:g,animate}
}

// ---- Sleek 3D Alpine Wind Turbine (rises beside Star #4 / Tháng 4 when her 2026 wind-power projects begin!)
function buildWindTurbine(glowTex){
 const g=new T.Group()
 const towerWhite=new T.MeshStandardMaterial({color:'#f2f7fd',emissive:'#466494',emissiveIntensity:.24,roughness:.38,metalness:.14})
 const nacelleMat=new T.MeshStandardMaterial({color:'#e8f0fa',emissive:'#3d5886',emissiveIntensity:.22,roughness:.36,metalness:.18})
 const bladeMat=new T.MeshStandardMaterial({color:'#f7fbff',emissive:'#5878ad',emissiveIntensity:.28,roughness:.30,metalness:.08})
 const redStripeMat=new T.MeshStandardMaterial({color:'#e54b42',emissive:'#8a1c18',emissiveIntensity:.35,roughness:.38})
 const baseMat=new T.MeshStandardMaterial({color:'#8b9bb2',emissive:'#26344a',emissiveIntensity:.18,roughness:.82})
 const snowCapMat=new T.MeshStandardMaterial({color:'#e6f0fc',emissive:'#364f78',emissiveIntensity:.18,roughness:.88})

 // Solid concrete plinth sunk deep into mountain cliff (zero floating base!) + subtle snow collar
 const plinth=new T.Mesh(new T.CylinderGeometry(.078,.105,.26,10),baseMat)
 plinth.position.y=-.08;plinth.visible=false;g.add(plinth)
 const snowCollar=new T.Mesh(new T.SphereGeometry(.095,12,8),snowCapMat)
 snowCollar.scale.set(1.15,.36,1.15);snowCollar.position.y=.04;g.add(snowCollar)

 // Sleek tapered tubular steel tower (1.02 m tall) + iconic red wind-turbine aviation stripe cleanly above rocky ledge
 const H=1.02
 const tower=new T.Mesh(new T.CylinderGeometry(.021,.044,H,16),towerWhite)
 tower.position.y=H/2+.02;g.add(tower)
 const towerBand=new T.Mesh(new T.CylinderGeometry(.035,.037,.058,16),redStripeMat)
 towerBand.position.y=.34;g.add(towerBand)
 const door=new T.Mesh(new T.BoxGeometry(.024,.065,.020),baseMat)
 door.position.set(0,.10,.038);g.add(door)

 // Top yaw ring + streamlined aerodynamic nacelle
 const yawRing=new T.Mesh(new T.CylinderGeometry(.028,.025,.028,14),baseMat)
 yawRing.position.y=H+.025;g.add(yawRing)
 const head=new T.Group();head.position.y=H+.062;g.add(head)
 const nacBody=new T.Mesh(new T.BoxGeometry(.076,.078,.175),nacelleMat)
 nacBody.position.set(0,0,-.015);head.add(nacBody)
 const nacCap=new T.Mesh(new T.CylinderGeometry(.038,.038,.175,12),nacelleMat)
 nacCap.rotation.x=PI/2;nacCap.position.set(0,.012,-.015);head.add(nacCap)
 const nacTail=new T.Mesh(new T.SphereGeometry(.039,10,8),nacelleMat)
 nacTail.scale.set(.96,1.0,.9);nacTail.position.set(0,.005,-.102);head.add(nacTail)

 // Warm blinking aviation beacon on top of nacelle
 const beaconDot=new T.Mesh(new T.SphereGeometry(.014,8,8),new T.MeshBasicMaterial({color:'#ff6858',toneMapped:false}))
 beaconDot.position.set(0,.064,-.062);head.add(beaconDot)
 const beaconHalo=new T.Sprite(new T.SpriteMaterial({map:glowTex,color:'#ff7a60',transparent:true,opacity:.85,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}))
 beaconHalo.position.set(0,.064,-.062);beaconHalo.scale.set(.16,.16,1);head.add(beaconHalo)

 // Rotor assembly: aerodynamic bullet spinner + 3 sculpted tapered airfoil blades with crisp red safety tips!
 const rotor=new T.Group();rotor.position.set(0,.006,.088);head.add(rotor)
 const spinner=new T.Mesh(new T.ConeGeometry(.042,.105,14),towerWhite)
 spinner.rotation.x=PI/2;spinner.position.z=.035;rotor.add(spinner)
 const spinnerBack=new T.Mesh(new T.SphereGeometry(.041,12,10),towerWhite)
 spinnerBack.scale.set(1,1,.65);spinnerBack.position.z=-.01;rotor.add(spinnerBack)

 // Custom tapered airfoil blade shape (length 0.34 m — generous safe phone-edge margin!)
 const bladeLen=.34
 const bShape=new T.Shape()
 bShape.moveTo(-.011,.025)
 bShape.quadraticCurveTo(-.024,.090,-.017,.195)
 bShape.lineTo(-.007,bladeLen)
 bShape.lineTo(.005,bladeLen)
 bShape.lineTo(.011,.185)
 bShape.quadraticCurveTo(.015,.090,.011,.025)
 bShape.closePath()
 const bGeo=new T.ExtrudeGeometry(bShape,{depth:.009,bevelEnabled:true,bevelSize:.0025,bevelThickness:.0025,bevelSegments:2})
 bGeo.translate(0,0,-.0045)

 const tipShape=new T.Shape()
 tipShape.moveTo(-.011,.258);tipShape.lineTo(-.007,bladeLen);tipShape.lineTo(.005,bladeLen);tipShape.lineTo(.008,.258);tipShape.closePath()
 const tipGeo=new T.ExtrudeGeometry(tipShape,{depth:.011,bevelEnabled:true,bevelSize:.002,bevelThickness:.002,bevelSegments:1})
 tipGeo.translate(0,0,-.0055)

 for(let k=0;k<3;k++){
  const arm=new T.Group();arm.rotation.z=k*(2*PI/3)+.28
  const root=new T.Mesh(new T.CylinderGeometry(.011,.013,.045,8),towerWhite)
  root.position.y=.022;arm.add(root)
  const blade=new T.Mesh(bGeo,bladeMat);blade.rotation.y=.22;arm.add(blade)
  const tip=new T.Mesh(tipGeo,redStripeMat);tip.rotation.y=.22;arm.add(tip)
  rotor.add(arm)
 }

 // Soft warm golden bloom halo at foundation when Star #4 activates
 const baseGlow=new T.Sprite(new T.SpriteMaterial({map:glowTex,color:'#ffd670',transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}))
 baseGlow.position.set(0,.08,.06);baseGlow.scale.set(.38,.28,1);g.add(baseGlow)

 // Slight 3/4 turn toward camera so all 3 blades & sleek nacelle silhouette read clearly!
 head.rotation.y=.34

 function update(t,tStart){
  const age=t-tStart
  if(age<-.15){g.visible=false;return}
  g.visible=true
  // Smooth organic rise & subtle elastic settle right as Em steps onto Star #4 (Tháng 4)
  const grow=ss(t,tStart-.12,tStart+.58)
  const bounce=1+.10*Math.exp(-Math.max(0,age-.18)*5.5)*ss(t,tStart+.08,tStart+.35)
  g.scale.set(Math.max(.001,grow),Math.max(.001,grow*bounce),Math.max(.001,grow))
  // Pure-time smooth spin-up from rest into steady winter-breeze rotation (deterministic for scrubbing/shooting!)
  const a=Math.max(0,age)
  const spin=a*2.35-(1-Math.exp(-a*1.75))*1.18
  rotor.rotation.z=-spin
  // Gentle periodic red aviation beacon pulse
  const blink=.35+.65*Math.pow(.5+.5*sin(t*3.8),3)
  beaconHalo.material.opacity=grow*blink*.92
  beaconHalo.scale.setScalar(.11+.08*blink)
  // Golden base birth sparkle fading into subtle steady ground starlight
  const birth=Math.exp(-Math.max(0,age)*1.6)*ss(t,tStart-.08,tStart+.12)
  baseGlow.material.opacity=grow*(.22+.62*birth)
 }

 return {group:g,update}
}

export function createMountainAct(kit,glowTex){
 const {scene,env}=kit
 const group=new T.Group();group.visible=false;scene.add(group)
 const steps=getMountainSteps(),starCoords=steps.map(s=>s.star),hill=buildHill(env.atmo);group.add(hill.mesh)

 const flag2026=buildClothFlag2026();flag2026.group.position.set(...FLAG);flag2026.group.rotation.set(0,-.10,-.08);group.add(flag2026.group)
 const turbineStartT=steps[3].t,windTurbine=buildWindTurbine(glowTex);windTurbine.group.position.set(...TURBINE);windTurbine.group.visible=false;group.add(windTurbine.group)

 // 12 Golden stars (Tháng 1 -> Tháng 12) with 4-point diamond cross-flares ✨ + progressive glowing golden ribbon!
 const starFlareTex=makeStarFlareTex()
 const starShape=(()=>{const s=new T.Shape();for(let i=0;i<10;i++){const a=i*PI/5+PI/2,r=i%2?.025:.059;s[i?'lineTo':'moveTo'](cos(a)*r,sin(a)*r)}s.closePath();return new T.ExtrudeGeometry(s,{depth:.010,bevelEnabled:true,bevelSize:.004,bevelThickness:.004,bevelSegments:2}).center()})()
 const starEdgeShape=(()=>{const s=new T.Shape();for(let i=0;i<10;i++){const a=i*PI/5+PI/2,r=i%2?.036:.075;s[i?'lineTo':'moveTo'](cos(a)*r,sin(a)*r)}s.closePath();return new T.ShapeGeometry(s)})()
 const trailCurve=new T.CatmullRomCurve3(starCoords.map(p=>V(...p)))
 const trailTubeGeo=new T.TubeGeometry(trailCurve,84,.0085,6,false)
 const trailTotalIdx=trailTubeGeo.index?trailTubeGeo.index.count:trailTubeGeo.attributes.position.count
 const trailTubeMat=new T.MeshBasicMaterial({color:'#ffcb45',transparent:true,opacity:.82,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false})
 const trailTube=new T.Mesh(trailTubeGeo,trailTubeMat)
 group.add(trailTube)

 const dustPts=Array.from({length:76},(_,i)=>{
  const p=trailCurve.getPoint(i/75)
  return V(p.x+(hash(i*11)-.5)*.17,p.y+(hash(i*17)-.5)*.11,p.z+.03+hash(i*23)*.05)
 })
 const dustGeo=new T.BufferGeometry().setFromPoints(dustPts)
 const dustMat=new T.PointsMaterial({map:starFlareTex,size:.10,color:'#ffe484',transparent:true,opacity:.88,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false})
 const dustPoints=new T.Points(dustGeo,dustMat)
 group.add(dustPoints)

 const mtnStars=steps.map(({star,t:stepTime,i})=>{
  const g=new T.Group();g.position.set(...star)
  const rim=new T.Mesh(starEdgeShape,new T.MeshBasicMaterial({color:'#c45f06',side:T.DoubleSide,toneMapped:false}))
  rim.position.z=-.008
  const core=new T.Mesh(starShape,new T.MeshBasicMaterial({color:'#ffe048',toneMapped:false}))
  const halo=new T.Sprite(new T.SpriteMaterial({map:starFlareTex,color:'#ffc43c',transparent:true,opacity:.78,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}))
  halo.scale.set(.32,.32,1)
  g.add(rim,core,halo);g.scale.setScalar(.001);group.add(g)
  return {g,core,rim,halo,i,stepTime}
 })

 function update(t,active){
  group.visible=active
  if(!active)return
  flag2026.animate(t)
  windTurbine.update(t,turbineStartT)

  const prog=clamp((t-STEP_T0)/(11*STEP_DT),0,1)
  const segCount=Math.floor(prog*84)
  trailTubeGeo.setDrawRange(0,Math.min(trailTotalIdx,segCount*6*6))
  trailTubeMat.opacity=ss(t,STEP_T0,STEP_T0+.5)*.82
  dustGeo.setDrawRange(0,Math.floor(prog*76))
  dustMat.opacity=ss(t,STEP_T0,STEP_T0+.5)*(.80+.16*sin(t*4.5))

  mtnStars.forEach(({g,core,rim,halo,i,stepTime})=>{
   const on=ss(t,stepTime-.18,stepTime+.24)
   const pop=1+.34*Math.exp(-Math.max(0,t-stepTime)*4.6)*ss(t,stepTime-.1,stepTime+.08)
   const pulse=1+.12*sin(t*4.2+i*.85)
   g.scale.setScalar(Math.max(.001,on*pulse*pop*(i===11?1.18:1.04)))
   const rot=.18*sin(t*2.4+i)
   core.rotation.z=rot;rim.rotation.z=rot
   halo.material.opacity=on*(.66+.24*sin(t*5+i))
   const lit=on*(.85+.15*sin(t*4+i))
   STAR_GLOW[i].set(g.position.x,g.position.y,g.position.z,lit)
  })
 }

 return {group,update,ready:hill.ready}
}
