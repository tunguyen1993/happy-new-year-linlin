// Modular outdoor set pieces for Scenes 7–8 (back-view horizon), Scene 13 (Snowman Honest Pause),
// Scenes 14–15 (Y-Fork + glowing streetlamps + sky lanterns), Scenes 16–17 (Mountain 2026 + 10 glowing stars + Flag2026),
// and Scene 18 (Grand Finale 2027 gifts + "YAY 2027!" sign). All pure functions of time t; hidden when t <= 34.
import * as T from 'three'
import {find} from './rig.mjs'
import {createMountainAct} from './set-mountain.mjs'
import {createArtisanWoodSign} from './artisan-props.mjs'

const V=(...a)=>new T.Vector3(...a),C=c=>new T.Color(c),sin=Math.sin,cos=Math.cos,PI=Math.PI
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x))
const ss=(t,a,b)=>{const x=clamp((t-a)/(b-a));return x*x*(3-2*x)}
const hash=i=>{const s=sin(i*127.1+3.7)*43758.5453;return s-Math.floor(s)}

function makeWoodSignTex(line1,line2=''){
 const c=document.createElement('canvas');c.width=320;c.height=180
 const x=c.getContext('2d')
 x.fillStyle='#d69d64';x.fillRect(0,0,320,180)
 x.strokeStyle='#6e4324';x.lineWidth=10;x.strokeRect(6,6,308,168)
 x.strokeStyle='rgba(110,67,36,.18)';x.lineWidth=3
 for(let i=1;i<6;i++){x.beginPath();x.moveTo(10,i*30);x.lineTo(310,i*30+sin(i)*4);x.stroke()}
 x.fillStyle='#472315';x.textAlign='center';x.textBaseline='middle'
 x.font='800 46px "Be Vietnam Pro",-apple-system,sans-serif'
 if(line2){
  x.fillText(line1,160,62)
  x.fillText(line2,160,122)
 }else x.fillText(line1,160,92)
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex
}

// Reuse story-world's lush multi-branch snowy pine geometry + warm glowing fairy lights!
function makeWorldPine(env,glowTex,seed,lit=true){
 const g=new T.Group()
 const idx=Math.floor(hash(seed*1.7)*env.pineKinds.length)%env.pineKinds.length
 const mesh=new T.Mesh(env.pineKinds[idx],env.treeMat)
 mesh.rotation.y=hash(seed*3.3)*PI*2
 g.add(mesh)
 if(lit){
  const pts=[],cols=[]
  for(let i=0;i<30;i++){
   const f=i/30,a=f*22+seed,r=(1-f*.82)*.68+.06
   pts.push(sin(a)*r,.34+f*1.98,cos(a)*r)
   const col=C('#fff1bd').lerp(C('#ffba54'),hash(i*11+seed)*.5)
   cols.push(col.r,col.g,col.b)
  }
  const pg=new T.BufferGeometry()
  pg.setAttribute('position',new T.Float32BufferAttribute(pts,3))
  pg.setAttribute('color',new T.Float32BufferAttribute(cols,3))
  g.add(new T.Points(pg,new T.PointsMaterial({map:glowTex,size:.28,vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false})))
 }
 return g
}

// Classic European upright winter park lantern (graceful tapered post + 4-sided warm amber glass lantern + pointed Victorian cap — matching 14_yfork_aurora.jpg!)
function makeStreetLamp(glowTex,h=1.85,wooden=false){
 const g=new T.Group()
 const metal=new T.MeshStandardMaterial({color:wooden?'#5b3a25':'#232b3a',roughness:.62,metalness:wooden?.08:.35})
 const trim=new T.MeshStandardMaterial({color:'#384359',roughness:.48,metalness:.42})
 // Molded pedestal base + slender tapered fluted post + ornate neck collar
 const plinth=new T.Mesh(new T.CylinderGeometry(.062,.088,.16,8),metal);plinth.position.y=.08;g.add(plinth)
 const stepRing=new T.Mesh(new T.CylinderGeometry(.046,.064,.08,8),trim);stepRing.position.y=.19;g.add(stepRing)
 const postH=h-.38
 const post=new T.Mesh(new T.CylinderGeometry(.024,.038,postH,8),metal);post.position.y=.22+postH/2;g.add(post)
 const neck=new T.Mesh(new T.CylinderGeometry(.052,.030,.06,6),trim);neck.position.y=h-.18;g.add(neck)
 // Tapered 4-sided warm glowing glass lantern perched cleanly atop the post (no clunky L-arm!)
 const glass=new T.Mesh(new T.CylinderGeometry(.088,.056,.19,4),new T.MeshBasicMaterial({color:'#fff1b8',toneMapped:false}))
 glass.rotation.y=PI/4;glass.position.y=h-.06;g.add(glass)
 // Crisp dark lantern ribs framing the glowing glass
 for(let i=0;i<4;i++){
  const a=i*PI/2+PI/4,rib=new T.Mesh(new T.CylinderGeometry(.006,.006,.20,4),metal)
  rib.position.set(cos(a)*.070,h-.06,sin(a)*.070);rib.rotation.z=-cos(a)*.15;rib.rotation.x=sin(a)*.15;g.add(rib)
 }
 // Pointed Victorian pagoda roof + snow dust cap + tiny finial spike
 const cap=new T.Mesh(new T.ConeGeometry(.125,.10,4),metal);cap.rotation.y=PI/4;cap.position.y=h+.08;g.add(cap)
 const capSnow=new T.Mesh(new T.ConeGeometry(.105,.045,4),new T.MeshStandardMaterial({color:'#dce9fa',roughness:.92}))
 capSnow.rotation.y=PI/4;capSnow.position.y=h+.105;g.add(capSnow)
 const tip=new T.Mesh(new T.SphereGeometry(.016,8,8),trim);tip.position.y=h+.14;g.add(tip)
 // Balanced soft warm amber aura (prevents blinding additive yellow flare when multiple lamps align along the Y-fork!)
 const halo=new T.Sprite(new T.SpriteMaterial({map:glowTex,color:'#ffba4c',transparent:true,opacity:.36,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}))
 halo.position.set(0,h-.05,.02);halo.scale.set(.58,.58,1);g.add(halo)
 return g
}

function makeSkyLanternTex(){
 const c=document.createElement('canvas');c.width=128;c.height=160
 const x=c.getContext('2d')
 // Warm glowing golden-amber outer lantern aura
 const h=x.createRadialGradient(64,86,8,64,86,62)
 h.addColorStop(0,'rgba(255,222,120,.88)')
 h.addColorStop(.42,'rgba(255,152,52,.38)')
 h.addColorStop(.78,'rgba(255,112,28,.08)')
 h.addColorStop(1,'rgba(255,100,20,0)')
 x.fillStyle=h;x.fillRect(0,0,128,160)
 // Classic tapered paper sky lantern silhouette with crisp amber-to-ivory flame gradient + delicate paper ribs
 x.beginPath()
 x.moveTo(42,42);x.quadraticCurveTo(64,30,86,42)
 x.quadraticCurveTo(92,76,78,108);x.lineTo(50,108)
 x.quadraticCurveTo(36,76,42,42);x.closePath()
 const b=x.createLinearGradient(64,34,64,110)
 b.addColorStop(0,'#e86f24');b.addColorStop(.38,'#ffad42');b.addColorStop(.76,'#ffe68e');b.addColorStop(1,'#fffef0')
 x.fillStyle=b;x.fill()
 x.strokeStyle='rgba(166,58,18,.48)';x.lineWidth=1.8;x.stroke()
 // Delicate curved vertical bamboo ribs & glowing bottom flame dot
 x.strokeStyle='rgba(176,72,22,.32)';x.lineWidth=1.2
 x.beginPath();x.moveTo(56,37);x.quadraticCurveTo(51,72,56,108);x.stroke()
 x.beginPath();x.moveTo(72,37);x.quadraticCurveTo(77,72,72,108);x.stroke()
 const fl=x.createRadialGradient(64,104,1,64,104,10)
 fl.addColorStop(0,'#ffffff');fl.addColorStop(.5,'#ffea8a');fl.addColorStop(1,'rgba(255,180,60,0)')
 x.fillStyle=fl;x.beginPath();x.arc(64,104,10,0,PI*2);x.fill()
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex
}

function makeGiftBox(col,ribbonCol,w,h,d){
 const g=new T.Group()
 const m1=new T.MeshStandardMaterial({color:col,roughness:.6})
 const m2=new T.MeshStandardMaterial({color:ribbonCol,roughness:.4})
 const box=new T.Mesh(new T.BoxGeometry(w,h,d),m1);box.position.y=h/2;g.add(box)
 const r1=new T.Mesh(new T.BoxGeometry(w+.012,h+.012,d*.22),m2);r1.position.y=h/2;g.add(r1)
 const r2=new T.Mesh(new T.BoxGeometry(w*.22,h+.012,d+.012),m2);r2.position.y=h/2;g.add(r2)
 for(const s of [-1,1]){
  const bow=new T.Mesh(new T.TorusGeometry(w*.16,.014,6,12),m2)
  bow.position.set(s*w*.13,h+.025,0);bow.rotation.z=s*.4;g.add(bow)
 }
 return g
}

export function createOutdoorActs(kit,glowTex){
 const {scene,props,old,env}=kit

 // ---- A. Scenes 7–8 Back-View Horizon (+Z side when camera orbits behind Em & Anh!)
 // Continuous snow ground is now provided seamlessly by env.ground (z in [-58, +54]) with zero z=+12 seam!
 // Pair it with a 2-layer moonlit alpine ridge whose base dissolves cleanly into env.atmo.mist (ZERO hard horizontal band!).
 const backHorizon=new T.Group();backHorizon.visible=false;scene.add(backHorizon)
 const makeBackRidgeMat=(farAmt,rockLo,rockHi,snowHi)=>new T.ShaderMaterial({
  side:T.DoubleSide,
  uniforms:{
   uMist:env.atmo.mist,uFwCol:env.atmo.fwColor,uFwFlash:env.atmo.fwFlash,
   uRockLo:{value:C(rockLo)},uRockHi:{value:C(rockHi)},uSnowHi:{value:C(snowHi)},uFar:{value:farAmt}
  },
  vertexShader:`attribute float aHf;attribute float aSnow;varying float vHf;varying float vSnow;varying vec3 vN;
   void main(){vHf=aHf;vSnow=aSnow;vN=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform vec3 uMist,uFwCol,uRockLo,uRockHi,uSnowHi;uniform float uFwFlash,uFar;
   varying float vHf;varying float vSnow;varying vec3 vN;
   void main(){
    float lit=clamp(dot(normalize(vN),normalize(vec3(.42,.74,.52)))*.5+.5,0.,1.);
    vec3 rock=mix(uRockLo,uRockHi,lit*(.55+.45*vHf));
    vec3 col=mix(rock,uSnowHi,clamp(vSnow,0.,1.));
    col+=uFwCol*uFwFlash*smoothstep(.25,.92,vHf)*.24;
    // Dissolve base smoothly into ground horizon mist so there is NEVER a hard horizontal line!
    float baseMist=pow(1.-clamp(vHf,0.,1.),1.85);
    float haze=clamp(uFar*.42+baseMist*.88,0.,.97);
    col=mix(col,uMist,haze);
    gl_FragColor=vec4(col,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 })
 for(const [rz,rw,rh,dSpan,seed,farAmt,rLo,rHi,sHi,peaks] of [
  [48,74,5.4,4.8,3.1,.68,'#152544','#2e4b7a','#8db2e0',[[-14,1.25,7.2],[-3.5,1.05,5.8],[7.5,1.32,6.8],[18.5,1.18,7.0]]],
  [35,58,2.6,3.4,8.7,.36,'#11203b','#243e66','#7298c8',[[-9.5,1.15,5.2],[2.2,1.12,4.8],[12.5,1.18,5.4]]]
 ]){
  const g=new T.PlaneGeometry(rw,1,140,22),p=g.attributes.position
  const hf=new Float32Array(p.count),sn=new Float32Array(p.count)
  let maxY=.5
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),v=p.getY(i)+.5
   let horn=0
   for(const [px,amp,rad] of peaks){horn=Math.max(horn,Math.pow(Math.max(0,1-Math.abs(x-px)/rad),1.38)*amp)}
   const r1=1-Math.abs(sin(x*.22+seed))*.62,r2=1-Math.abs(cos(x*.51-seed*1.7))*.48
   const y=Math.pow(v,.88)*rh*(.34+.66*horn)*(.55+.45*r1)*(.78+.22*r2)-.22
   p.setXYZ(i,x,y,rz-(1-v)*dSpan)
   if(y>maxY)maxY=y
  }
  for(let i=0;i<p.count;i++){
   const y=p.getY(i),v=clamp((y+.22)/(maxY+.22),0,1)
   hf[i]=v
   sn[i]=clamp((v-.48)*2.1,0,.78)
  }
  g.setAttribute('aHf',new T.BufferAttribute(hf,1))
  g.setAttribute('aSnow',new T.BufferAttribute(sn,1))
  g.computeVertexNormals()
  // Flip triangle winding so front normals face -Z (directly toward the rear-view camera!)
  const idx=g.index.array
  for(let i=0;i<idx.length;i+=3){const t0=idx[i+1];idx[i+1]=idx[i+2];idx[i+2]=t0}
  g.computeVertexNormals()
  backHorizon.add(new T.Mesh(g,makeBackRidgeMat(farAmt,rLo,rHi,sHi)))
 }
 // Lush snowy lit pines framing +Z horizon well behind camera orbit radius (z >= 10.2 so camera at z=6..9 NEVER clips a tree!)
 for(const [x,z,s,lit] of [
  [-2.15,10.4,1.25,true],[2.15,10.6,1.22,true],
  [-3.45,13.0,1.38,true],[3.50,12.8,1.34,true],
  [-5.1,16.0,1.35,false],[5.0,16.5,1.38,false],
  [-1.2,18.5,.95,false],[1.3,19.2,.98,false],
  [-7.2,20.5,1.30,false],[-3.8,22.0,1.05,false],[0.1,23.5,.88,false],[3.9,21.8,1.08,false],[7.4,20.0,1.32,false],
  // Distant orbit backdrop pines on +X side (47.4s left orbit) AND -X side (59.4-60.0s right return orbit!)
  [8.5,1.8,1.35,true],[9.8,-2.2,1.45,true],[9.2,5.8,1.32,true],[11.2,2.4,1.48,false],[10.4,-6.0,1.35,false],
  [-11.5,1.6,1.42,true],[-13.0,-2.6,1.48,false],[-11.8,6.2,1.36,true],[-14.2,3.4,1.50,false]
 ]){
  const p=makeWorldPine(env,glowTex,x*13+z,lit);p.position.set(x,-.05,z);p.scale.setScalar(s);backHorizon.add(p)
 }

 // ---- B. Scene 13 Snowman Honest Pause ("Nói thẳng nhé! ♥" sign + cozy wooden hanging streetlamps framed neatly!)
 const honestGroup=new T.Group();honestGroup.visible=false;scene.add(honestGroup)
 for(const [x,z,s,rot] of [[-1.18,-2.05,1.0,0],[1.18,-2.05,1.0,PI],[-.72,-5.6,.78,0],[.72,-5.6,.78,PI]]){
  const lm=makeStreetLamp(glowTex,1.90,true);lm.position.set(x,0,z);lm.scale.setScalar(s);lm.rotation.y=rot;honestGroup.add(lm)
 }
 const honestSign=createArtisanWoodSign('Nói thẳng','nhé! ♥',.39,.225)
 honestSign.position.set(0,.28,-1.04);honestGroup.add(honestSign)

 // ---- C. Scenes 14–15 Y-Fork Snowy Split Path (smooth snow-packed Y lane, grounded cast shadows, balanced warm lamps!)
 const yforkGroup=new T.Group();yforkGroup.visible=false;scene.add(yforkGroup)
 // Lush world pine sitting on the snowbank island near the first visible split.
 // Keep the island tree as a frame element while leaving the actual split readable
 // on a tall phone viewport. The fork needs to be felt as a choice in the distance,
 // instead of disappearing behind one oversized foreground silhouette.
 const divPine=makeWorldPine(env,glowTex,99,true);divPine.position.set(.52,-.04,-6.92);divPine.scale.setScalar(.78);yforkGroup.add(divPine)
 // Flanking pines framing the outer walls of the trunk & two diverging paths
 for(const [x,z,s] of [
  [-2.25,-4.6,1.06],[2.25,-4.6,1.06],
  [-2.60,-7.8,1.16],[2.60,-7.8,1.16],
  [-3.45,-11.4,1.24],[3.45,-11.4,1.24],
  [-1.08,-13.6,.92],[1.08,-13.6,.92]
 ]){
  const p=makeWorldPine(env,glowTex,x*7+z,false);p.position.set(x,-.05,z);p.scale.setScalar(s);yforkGroup.add(p)
 }
 // 6 symmetrically framed vintage streetlamps lining the trunk & twin diverging paths (both sides cleanly visible!)
 const yLampDefs=[
  [-1.02,-4.20,0,.88],[1.06,-4.20,PI,.88],
  [-1.52,-6.70,0,.82],[1.52,-6.70,PI,.82],
  [-2.20,-9.55,0,.75],[2.20,-9.55,PI,.75]
 ]
 // Smooth snow-packed Y-fork lane: grounded shadows (receiveShadow=true), low soft drifts (no jagged wall!), warm lamp pools!
 const yPlaneGeo=new T.PlaneGeometry(16,22,110,128).rotateX(-PI/2)
 const yp=yPlaneGeo.attributes.position,yc=[]
 const sampleYForkH=(x,z)=>{
  const split=clamp((-z-3.8)/7.2)
  const forkX=Math.pow(split,1.18)*2.32
  const dL=Math.abs(x+forkX),dR=Math.abs(x-forkX),dMin=Math.min(dL,dR)
  const drift=.05*sin(z*1.1+x*1.5)+.025*cos(z*2.3-x*2.1)
  const roadW=.56-.10*split+drift
  const onRoad=Math.max(1-ss(dL,roadW*.46,roadW*1.38),1-ss(dR,roadW*.46,roadW*1.38))
  const rut=Math.exp(-Math.pow((dMin-.18)/.075,2))*onRoad*.16
  // Gentle low snowbank rise (always >= +0.006 m above base snowfield so ground NEVER pokes through!)
  const foreFade=ss(-z,-1.2,1.6)*(1-ss(-z,14.5,18.2))
  const bankH=(1-onRoad)*ss(-z,2.4,6.4)*.085*clamp(1-Math.abs(x)/6.5)*foreFade+.014*(.5+.5*sin(z*1.4+x*1.8))*(1-onRoad)*foreFade
  const y=.014+bankH-rut*.008
  return {y,onRoad,rut,split,bankH,foreFade}
 }
 for(let i=0;i<yp.count;i++){
  const x=yp.getX(i),z=yp.getZ(i)-7.8 // covers z = +3.2 .. -18.8
  const {y,onRoad,rut,split,bankH}=sampleYForkH(x,z)
  yp.setXYZ(i,x,y,z)
  // Soft moonlit packed-snow lane (NOT garish neon cream!) kissed by warm amber glow pools around each lamp base!
  let lampGlow=0
  for(const [lx,lz] of yLampDefs){
   const d2=(x-lx)*(x-lx)+(z-lz)*(z-lz)
   lampGlow+=Math.exp(-d2*1.05)*.58
  }
  // Soft cozy pool right around Em & Anh walking near z = -1..-5
  const centerPool=Math.exp(-((x*x)/1.6+((z+2.2)*(z+2.2))/6.5))*.30
  const warmMix=clamp(lampGlow+centerPool,0,.82)
  const snowBankCol=C('#5d77a8').lerp(C('#7e99c9'),.38*clamp(bankH*9))
  const packedPathCol=C('#9bb2d8').lerp(C('#c8d7ee'),.42*(1-split*.45)).lerp(C('#7b93bf'),rut)
  const warmAmber=C('#f8d59a')
  const col=snowBankCol.lerp(packedPathCol,onRoad).lerp(warmAmber,warmMix*(.32+.44*onRoad))
  col.toArray(yc,i*3)
 }
 yPlaneGeo.computeVertexNormals();yPlaneGeo.setAttribute('color',new T.Float32BufferAttribute(yc,3))
 const yTimeUni={value:0}
 const yMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.93,metalness:0,envMapIntensity:.28,transparent:true})
 // Powdery snow micro-bump, wind sastrugi, trodden boot texture, icy diamond glints catching streetlamps & seamless edge fade!
 yMat.onBeforeCompile=s=>{
  s.uniforms.uTime=yTimeUni
  s.vertexShader='varying vec3 vYW;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvYW=(modelMatrix*vec4(transformed,1.)).xyz;')
  s.fragmentShader=`varying vec3 vYW;uniform float uTime;
   float yh21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
   float yvn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(yh21(i),yh21(i+vec2(1,0)),f.x),mix(yh21(i+vec2(0,1)),yh21(i+vec2(1,1)),f.x),f.y);}
   float ysH(vec2 p){
    float s1=.022*pow(.5+.5*sin(p.y*2.8+yvn(p*1.2)*3.2),1.5);
    float p1=.010*yvn(p*7.5)+.004*yvn(p*24.);
    // The animated shoe meshes carry the actual steps. Keep this layer as
    // wind-packed powder and fine grain so the ground never becomes a tiled
    // checkerboard of fake footprints.
    float ripple=.0045*sin(p.y*5.1+p.x*1.7+yvn(p*1.1)*4.);
    return s1+p1+ripple;
   }
  `+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   float ye=.015,yh0=ysH(vYW.xz),yhx=ysH(vYW.xz+vec2(ye,0.)),yhz=ysH(vYW.xz+vec2(0.,ye));
   vec3 yBump=normalize(vec3((yh0-yhx)/ye*.85,1.,(yh0-yhz)/ye*.85));
   float yGrain=yvn(vYW.xz*30.);
   float broadDrift=yvn(vYW.xz*.42);
   float windBand=.5+.5*sin(vYW.z*1.35+vYW.x*.55+yvn(vYW.xz*.72)*2.8);
   float powderShade=.94+.10*smoothstep(.18,.82,broadDrift+windBand*.08);
   diffuseColor.rgb*=vec3(powderShade*.98,powderShade,1.+(1.-powderShade)*.18)*(.94+.10*yGrain);
  `).replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize((viewMatrix*vec4(yBump,0.)).xyz);')
  .replace('#include <dithering_fragment>',`
   // Delicate ice-crystal sparkles along the snowy Y-fork banks catching warm streetlamp glow!
   vec2 ysC=floor(vYW.xz*28.);
   vec2 ysF=fract(vYW.xz*28.)-.5;
   float crystal=exp(-dot(ysF,ysF)*150.);
   float ysHsh=yh21(ysC+13.7);
   if(ysHsh>.91){
    float yTw=.45+.55*sin(uTime*4.2+ysHsh*88.);
    float yNear=1.-smoothstep(4.,15.,length(cameraPosition-vYW));
    gl_FragColor.rgb+=vec3(1.,.94,.82)*yTw*yNear*crystal*.26;
   }
   float fx=1.-smoothstep(4.6,7.6,abs(vYW.x));
   float fzFront=smoothstep(2.6,.4,vYW.z);
   float fzBack=1.-smoothstep(-14.2,-18.2,vYW.z);
   gl_FragColor.a*=fx*fzFront*fzBack;
   #include <dithering_fragment>`)
 }
 yMat.customProgramCacheKey=()=>'yfork-ground-v3'
 const yGround=new T.Mesh(yPlaneGeo,yMat)
 yGround.receiveShadow=true
 yforkGroup.add(yGround)

 // Two restrained amber guide trails make the Y split legible from the portrait
 // camera. They sit just above the packed snow and fade in only after the couple
 // has walked far enough for the choice to become the subject of the shot.
 const forkTrails=[]
 const footprintPts=[]
 for(const side of [-1,1]){
  const pts=[]
  for(let i=0;i<=42;i++){
   const u=i/42,z=-4.55-u*9.65
   const split=clamp((-z-3.8)/7.2)
   const x=side*Math.pow(split,1.18)*2.32+side*.022
   pts.push(V(x,sampleYForkH(x,z).y+.026,z))
   if(i>4&&i<41&&i%3===0)footprintPts.push(x+side*.08,sampleYForkH(x,z).y+.032,z)
  }
  const curve=new T.CatmullRomCurve3(pts)
  const halo=new T.Mesh(new T.TubeGeometry(curve,64,.040,6,false),new T.MeshBasicMaterial({color:'#ffd98e',transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}))
  const core=new T.Mesh(new T.TubeGeometry(curve,64,.010,6,false),new T.MeshStandardMaterial({color:'#e8c27c',emissive:'#c98635',emissiveIntensity:1.15,roughness:.58,transparent:true,opacity:0}))
  halo.userData.noAO=core.userData.noAO=true
  yforkGroup.add(halo,core);forkTrails.push({halo,core})
 }
 const footprints=new T.Points(
  new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(footprintPts,3)),
  new T.PointsMaterial({map:glowTex,color:'#d9e8ff',size:.042,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,sizeAttenuation:true})
 )
 footprints.userData.noAO=true;yforkGroup.add(footprints)

 // Small moving boot impressions sit just above the snow and follow both actors.
 // The trail is deliberately short so it reads as fresh steps instead of a decal.
 const printGeo=new T.CircleGeometry(.046,12).rotateX(-PI/2)
 const printMat=new T.MeshBasicMaterial({color:'#425b88',transparent:true,opacity:0,depthWrite:false,toneMapped:false})
 const movingPrints=[0,1].map(()=>{
  const m=new T.InstancedMesh(printGeo,printMat,12)
  m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.userData.noAO=true;m.renderOrder=3;yforkGroup.add(m);return m
 })
 const printPos=V(),printQ=new T.Quaternion(),printS=V(),printM=new T.Matrix4()
 function updateMovingPrints(t){
  const walk=ss(t,90.35,93.0)*(1-ss(t,116.6,118.8))
  movingPrints.forEach((mesh,actorIndex)=>{
   const actor=actorIndex?kit.boy:kit.girl
   if(!actor){mesh.visible=false;return}
   mesh.visible=walk>.01
   if(!mesh.visible)return
    const names=['Sole_L','Sole_R','Foot_L','Foot_R']
    for(let i=0;i<12;i++){
    const side=i%2,age=Math.floor(i/2),bone=actor.bones[names[side]]||actor.bones[names[side+2]]
    if(!bone){printM.makeScale(0,0,0);mesh.setMatrixAt(i,printM);continue}
    bone.getWorldPosition(printPos)
    // The walk is toward -Z in this set, so older impressions sit behind the heel.
    printPos.z+=.10+age*.15+Math.sin(age*1.3+actorIndex)*.022
    printPos.x+=(side?.015:-.015)+Math.sin(age*1.7+actorIndex)*.024
    printPos.y=sampleYForkH(printPos.x,printPos.z).y+.018
    printQ.setFromEuler(new T.Euler(0,(side?.08:-.08)+Math.sin(age*.4)*.035,0,'YXZ'))
    printS.set((1-age*.065)*.86*walk,(1-age*.065)*.54*walk,1)
    printM.compose(printPos,printQ,printS);mesh.setMatrixAt(i,printM)
   }
   mesh.instanceMatrix.needsUpdate=true
  })
  printMat.opacity=.16*walk
 }

 // Warm pools make each lamp feel like a real source reflecting on the blue snow.
 const lampPools=yLampDefs.map(([x,z])=>{
  const p=new T.Mesh(new T.PlaneGeometry(1.35,1.35).rotateX(-PI/2),new T.MeshBasicMaterial({map:glowTex,color:'#ffca76',transparent:true,opacity:.0,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}))
  p.position.set(x,sampleYForkH(x,z).y+.012,z);p.scale.set(1.0,1.16,1);p.userData.noAO=true;yforkGroup.add(p);return p
 })

 for(const [x,z,rot,sc] of yLampDefs){
  const lm=makeStreetLamp(glowTex,1.68,false)
  const hy=sampleYForkH(x,z).y
  lm.position.set(x,Math.max(0,hy-.01),z);lm.rotation.y=rot;lm.scale.setScalar(sc);yforkGroup.add(lm)
 }

 // 3 calm drifting warm golden sky lanterns tucked cleanly to LEFT & RIGHT sides (rich warm amber NormalBlending!)
 const lanternTex=makeSkyLanternTex()
 const skyLanterns=[[-2.45,3.35,-12.8,.58,0],[2.40,4.05,-14.5,.52,2.1],[-1.75,4.95,-16.2,.44,4.2]].map(([x,y,z,sc,ph])=>{
  const sp=new T.Sprite(new T.SpriteMaterial({map:lanternTex,transparent:true,opacity:0,depthWrite:false,toneMapped:false}))
  sp.position.set(x,y,z);sp.scale.set(sc,sc*1.25,1);sp.visible=false;scene.add(sp)
  return {sp,x,y,z,ph}
 })

 // ---- D. Scenes 16–17 Sculpted Painterly Mountain 2026 Peak + Animated Cloth Flag2026 + 10 Glowing Stars + Distant Valley Lights
 const oldFlag=find(props,'Flag2026');oldFlag.visible=false
 const mountainAct=createMountainAct(kit,glowTex,makeWorldPine)

 // ---- E. Scene 18 Grand Finale 2027 Props (gift boxes & "YAY 2027!" sign cleanly framed inside margins!)
 const finaleGroup=new T.Group();finaleGroup.visible=false;scene.add(finaleGroup)
 for(const [x,z,c1,c2,w,h,d,rot] of [
  [-1.08,-.92,'#d24046','#ffd668',.25,.21,.23,.28],
  [-1.28,-1.18,'#3a8262','#fff0c4',.21,.27,.21,-.22],
  [.80,-.42,'#e88b3a','#ffe58f',.25,.21,.23,-.28],
  [.98,-.72,'#c83c54','#fff0c8',.22,.18,.22,.24]
 ]){
  const gb=makeGiftBox(c1,c2,w,h,d);gb.position.set(x,0,z);gb.rotation.y=rot;finaleGroup.add(gb)
 }
 for(const [x,z] of [[-1.05,-1.28],[1.02,-1.18]]){
  const gl=new T.Mesh(new T.CylinderGeometry(.045,.045,.13,6),new T.MeshBasicMaterial({color:'#ffea9e',toneMapped:false}))
  gl.position.set(x,.08,z);finaleGroup.add(gl)
  const cap=new T.Mesh(new T.ConeGeometry(.07,.05,6),new T.MeshStandardMaterial({color:'#382a24',roughness:.7}))
  cap.position.set(x,.165,z);finaleGroup.add(cap)
  const sp=new T.Sprite(new T.SpriteMaterial({map:glowTex,color:'#ffbe58',transparent:true,opacity:.60,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}))
  sp.position.set(x,.10,z+.02);sp.scale.set(.48,.48,1);finaleGroup.add(sp)
 }
 // "YAY 2027!" snow-capped artisan wooden sign placed cleanly LEFT & BELOW Em's waving right arm!
 const yaySign=new T.Group()
 const yPost=new T.Mesh(new T.CylinderGeometry(.012,.014,.48,8),new T.MeshStandardMaterial({color:'#5e391f',roughness:.85}))
 yPost.position.y=.24
 const yBoard=createArtisanWoodSign('YAY','2027!',.36,.205)
 yBoard.position.y=.48
 yaySign.add(yPost,yBoard)
 yaySign.position.set(-.88,0,.16);yaySign.rotation.set(0,.16,-.06);finaleGroup.add(yaySign)

 const E=(x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ'))

 function update(t){
  if(t<=34){
   backHorizon.visible=honestGroup.visible=yforkGroup.visible=finaleGroup.visible=false
   mountainAct.update(t,false)
   skyLanterns.forEach(l=>{l.sp.visible=false})
   return
  }

  // A. Back-view horizon (+Z) visible from 47.0..59.5 s (zero pop-in during 47.5s left orbit, hidden once front camera settles!)
  backHorizon.visible=t>=47.0&&t<59.5

  // B. Scene 13 Snowman Honest Pause. It hands off earlier so external t=105
  // shows the requested back-view Y-fork reference rather than this separate beat.
  const s13=t>=88.2&&t<90.35
  honestGroup.visible=s13
  if(s13){
   old.man.visible=true
   old.man.position.set(0,0,-1.25)
   old.man.quaternion.copy(E(0,0,.02*sin(t*1.6)))
   old.man.scale.setScalar(.96)
  }

  // C. Scenes 14–15 Y-Fork Snowy Path (90.35 -> 119.9 s — ZERO overlap with Snowman!)
  yforkGroup.visible=t>=90.35&&t<119.9
  yTimeUni.value=t
  const forkReveal=ss(t,90.35,93.0)*(1-ss(t,117.8,119.15))
  forkTrails.forEach(({halo,core})=>{
  halo.material.opacity=.10+.22*forkReveal
  core.material.opacity=.24+.44*forkReveal
  })
  footprints.material.opacity=.10+.34*forkReveal
  lampPools.forEach((p,i)=>{p.material.opacity=(.055+.055*Math.sin(t*1.7+i*.8))*(.35+.65*forkReveal)})
  updateMovingPrints(t)

  // Floating golden sky lanterns (Y-Fork 100..119.7 s AND Grand Finale 139.5..159.5 s)
  const lantOp=Math.max(ss(t,100.5,103.0)*(1-ss(t,119.1,119.9)),ss(t,139.9,141.7))
  skyLanterns.forEach(l=>{
   l.sp.visible=lantOp>.01
   if(!l.sp.visible)return
   const drift=((t*.035+l.ph)%1)
   l.sp.position.set(l.x+sin(t*.6+l.ph)*.35,l.y-1.0+drift*3.2,l.z)
   l.sp.material.opacity=lantOp*sin(PI*clamp(drift*1.15,.08,.92))*.88
  })

  // D. Scenes 16–17 Sculpted Painterly Mountain 2026 + Animated Cloth Flag2026 + 10 Glowing Stars (119.7 .. 139.3 s)
  const s16=t>=119.7&&t<139.3
  mountainAct.update(t,s16)
  if(s16){
   old.man.visible=true;old.man.position.set(-.68,0,-.20);old.man.quaternion.copy(E(0,.32,.03*sin(t*2.2)));old.man.scale.setScalar(.94)
   old.sign.visible=false
  }

  // E. Scene 18 Grand Finale 2027 (139.3 .. 159.5 s — Snowman tucked comfortably inside iPhone Safari safe left margin!)
  const s18=t>=139.3
  finaleGroup.visible=s18
  if(s18){
   old.man.visible=true;old.man.position.set(-1.02,0,-.26);old.man.quaternion.copy(E(0,.34,.03*sin(t*2)));old.man.scale.setScalar(.84)
   old.sign.visible=false
  }
 }

 return {update,backHorizon,honestGroup,yforkGroup,finaleGroup,mtnGroup:mountainAct.group,setMountainReferenceBackdropMode:mountainAct.setReferenceBackdropMode}
}
