// Scene "2026": the sculpted hill (hill.bin, made by ../webgl-task/build-hill.mjs), Em's 12 steps up its snow trail with a star
// for every month, the cloth flag on the summit and the wind turbine that starts turning in April.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {STEPS,FLAG,TURBINE} from './hill-shape.mjs?v=2027v11'

const V=(...a)=>new T.Vector3(...a),C=c=>new T.Color(c),sin=Math.sin,cos=Math.cos,PI=Math.PI
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x))
const ss=(t,a,b)=>{const x=clamp((t-a)/(b-a));return x*x*(3-2*x)}
const hash=i=>{const s=sin(i*127.1+3.7)*43758.5453;return s-Math.floor(s)}

export const STEP_T0=121.75
export const STEP_DT=0.90

export const SUMMIT=STEPS[11],TRAIL_FOOT=[.02,0,2.42],ANH_BASE=[.74,0,2.45],MAN_BASE=[-.90,0,2.45]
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

// Woven wool bunting: sewn hems, a canvas heading along the pole, numerals cut from cream cloth and stitched on.
function makeFlagTex(){
 const W=1024,H=640,c=document.createElement('canvas');c.width=W;c.height=H
 const x=c.getContext('2d')
 x.fillStyle='#a8232a';x.fillRect(0,0,W,H)
 for(let i=0;i<260;i++){const a=hash(i*3+1)*W,b=hash(i*3+2)*H,r=40+130*hash(i*3+3),g=x.createRadialGradient(a,b,0,a,b,r);g.addColorStop(0,i%2?'rgba(60,4,10,.05)':'rgba(255,150,120,.035)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(a-r,b-r,2*r,2*r)}
 const stitch=(path,col='rgba(70,8,12,.75)')=>{x.strokeStyle=col;x.lineWidth=2.4;x.setLineDash([9,6]);x.beginPath();path();x.stroke();x.setLineDash([])}
 // folded hems
 x.fillStyle='rgba(70,6,12,.24)';x.fillRect(0,0,W,20);x.fillRect(0,H-20,W,20);x.fillRect(W-26,0,26,H)
 stitch(()=>{x.moveTo(60,24);x.lineTo(W-30,24);x.lineTo(W-30,H-24);x.lineTo(60,H-24)})
 // cream band
 x.strokeStyle='#e4cfa0';x.lineWidth=13;x.strokeRect(86,54,W-86-62,H-108)
 stitch(()=>x.rect(79,47,W-72-62,H-94),'rgba(120,84,40,.6)');stitch(()=>x.rect(93,61,W-100-62,H-122),'rgba(120,84,40,.6)')
 x.textAlign='center';x.textBaseline='middle';x.font='700 330px "Times New Roman",Times,serif'
 const cx=W/2+12,cy=H/2+14
 x.fillStyle='rgba(50,4,8,.42)';x.fillText('2026',cx+5,cy+7);x.fillStyle='#eedcb2';x.fillText('2026',cx,cy)
 x.strokeStyle='rgba(118,82,38,.75)';x.lineWidth=2.6;x.setLineDash([8,6]);x.strokeText('2026',cx,cy);x.setLineDash([])
 // canvas heading
 x.fillStyle='#d9cdb4';x.fillRect(0,0,46,H);x.fillStyle='rgba(80,60,40,.25)';x.fillRect(40,0,8,H);stitch(()=>{x.moveTo(34,0);x.lineTo(34,H)},'rgba(120,100,70,.8)')
 for(const y of [40,H-40]){x.fillStyle='#b08d3e';x.beginPath();x.arc(20,y,11,0,7);x.fill();x.fillStyle='#3b2a1a';x.beginPath();x.arc(20,y,5,0,7);x.fill()}
 // weave
 const d=x.getImageData(0,0,W,H),p=d.data
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){const k=(j*W+i)*4,v=1+.055*((i%4<2)===(j%4<2)?1:-1)+.05*(hash(i*.37+j*91.7)-.5);p[k]*=v;p[k+1]*=v;p[k+2]*=v}
 x.putImageData(d,0,0)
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

function buildClothFlag2026(gl,isMob=false){
 const g=new T.Group(),lam=(color,o={})=>new T.MeshStandardMaterial({color,roughness:.75,...o})
 const pole=new T.Mesh(new T.CylinderGeometry(.0115,.016,1.30,12),lam('#7a5233'));pole.position.y=.64;g.add(pole)
 const knob=new T.Mesh(new T.SphereGeometry(.024,14,12),lam('#c9a24a',{roughness:.35,metalness:.6}));knob.position.y=1.305;g.add(knob)
 const drift=new T.Mesh(new T.SphereGeometry(.075,14,8),lam('#dfe8f6',{roughness:.95}));drift.scale.set(1.2,.42,1);drift.position.y=.012;g.add(drift)
 const W=.70,H=.44,NX=44,NY=14,geo=new T.PlaneGeometry(W,H,NX,NY),p=geo.attributes.position,n=geo.attributes.normal,shade=new Float32Array(p.count*3).fill(1)
 geo.setAttribute('color',new T.BufferAttribute(shade,3))
 const flagTex=makeFlagTex();try{gl?.initTexture?.(flagTex)}catch{}
 const cloth=new T.Mesh(geo,new T.MeshStandardMaterial({map:flagTex,vertexColors:true,side:T.DoubleSide,roughness:.88,emissive:'#5a1512',emissiveIntensity:.16}));cloth.frustumCulled=false;cloth.castShadow=!isMob
 cloth.position.set(.012,1.04,0);g.add(cloth)
 // the two lashings that hold it
 for(const y of [1.04+H/2-.028,1.04-H/2+.028]){const r=new T.Mesh(new T.TorusGeometry(.0165,.0036,6,14),lam('#e8dcc0',{roughness:.95}));r.rotation.x=PI/2;r.position.y=y;g.add(r)}
 // Travelling folds that grow towards the free end; every row keeps its length, so the cloth gathers instead of stretching.
 function animate(t){
  const gust=.80+.22*sin(t*.63)+.13*sin(t*1.41+1.2),row=NX+1
  for(let j=0;j<=NY;j++){
   const v=j/NY;let x=0,y=0,z0=0
   for(let i=0;i<=NX;i++){
    const u=i/NX,k=j*row+i,a=u*(1-.30*u)
    const z=gust*(a*(.165*sin(u*7.2-t*5.1+v*1.25)+.050*sin(u*13.5-t*8.3-v*2.1+.8))+.020*u*sin(v*5.+u*4.-t*3.2))+.055*u
    const dy=-(.045+.075*(1-gust*.6)*u)*(1+.55*v)*(.25+u)-.018*gust*Math.cos(u*7.2-t*5.1+v*1.25)*u
    if(i){const dz=z-z0,ds=W/NX;x+=Math.sqrt(Math.max(ds*ds*.12,ds*ds-dz*dz-dy*dy*ds*ds*2.));y+=dy*ds}
    z0=z;p.setXYZ(k,x,H/2-v*H+y,z)
   }
  }
  p.needsUpdate=true;geo.computeVertexNormals()
  for(let k=0;k<p.count;k++){const l=clamp(.70+.95*(n.getX(k)*-.62+n.getY(k)*.25)+.14*n.getZ(k),.30,1.18);shade[k*3]=shade[k*3+1]=shade[k*3+2]=l}
  geo.attributes.color.needsUpdate=true
 }
 return {group:g,animate}
}

// ---- The wind farm: one turbine on her hill, the others out on the ridges. Each one starts to turn as a month goes by, from April on.
const FARM=[ // x, y, z, size, month it starts, turn of the head
 [TURBINE[0]-.02,TURBINE[1]-.02,TURBINE[2],1.18,4,.34],[-2.35,-.30,-8,1.45,5,.30],[2.15,-.25,-8,1.45,6,.20],
 [-1.72,.05,-17,1.35,7,.36],[1.30,.08,-18,1.30,8,.24],[2.55,.18,-22,1.35,9,.18],[-2.95,.20,-24,1.40,10,.32]
]
function buildWindFarm(steps){
 const g=new T.Group(),N=FARM.length,paint=(geo,c)=>{const q=geo.index?geo.toNonIndexed():geo,a=new Float32Array(q.attributes.position.count*3),k=C(c);for(let i=0;i<a.length;i+=3){a[i]=k.r;a[i+1]=k.g;a[i+2]=k.b}q.setAttribute('color',new T.BufferAttribute(a,3));q.deleteAttribute('uv');return q}
 const H=1.10,cyl=(a,b,h,y,c,s=18)=>paint(new T.CylinderGeometry(a,b,h,s).translate(0,y,0),c)
 const tower=mergeGeometries([cyl(.0145,.031,H,H/2,'#eef2f7'),cyl(.0325,.034,.02,.008,'#aab4c2'),cyl(.018,.0185,.05,H*.80,'#c8473f'),paint(new T.BoxGeometry(.011,.034,.006).translate(0,.040,.029),'#7f8a9a')])
 const nacelle=mergeGeometries([paint(new T.CapsuleGeometry(.027,.085,6,14).rotateX(PI/2).scale(1,.92,1).translate(0,0,-.022),'#e9eef5'),cyl(.019,.017,.02,-.028,'#c6cfdb',14),paint(new T.BoxGeometry(.004,.028,.004).translate(0,.034,-.055),'#8f9aab')])
 // one blade: round root, wide shoulder, long taper, with twist
 const blade=(()=>{const L=.50,S=16,R=10,pos=[],col=[],idx=[],w=C('#f4f7fb'),r=C('#cf4a42')
  for(let i=0;i<=S;i++){const u=i/S,ch=u<.05?.0105:u<.20?T.MathUtils.lerp(.0105,.0235,ss(u,.05,.20)):T.MathUtils.lerp(.0235,.0045,Math.pow((u-.20)/.80,.85)),th=ch*(u<.05?1:T.MathUtils.lerp(.34,.16,u)),tw=.42*(1-u)*(1-u)+.06
   for(let k=0;k<R;k++){const a=k/R*2*PI,px=cos(a)*ch*(cos(a)>0?.75:1.35),pz=sin(a)*th;pos.push(px*cos(tw)-pz*sin(tw),.012+u*L,px*sin(tw)+pz*cos(tw)+.012*u*u);const q=u>.80&&u<.90?r:w;col.push(q.r,q.g,q.b)}}
  for(let i=0;i<S;i++)for(let k=0;k<R;k++){const a=i*R+k,b=i*R+(k+1)%R;idx.push(a,a+R,b,b,a+R,b+R)}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(col,3));geo.setIndex(idx);geo.computeVertexNormals();return geo.toNonIndexed()})()
 const rotor=mergeGeometries([paint(new T.SphereGeometry(.022,14,10).scale(1,1,1.35).translate(0,0,.012),'#eef2f7'),...[0,1,2].map(k=>blade.clone().rotateZ(k*2*PI/3))])
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.42,metalness:.05,emissive:'#3e5684',emissiveIntensity:.30,side:T.DoubleSide,transparent:true,blending:T.CustomBlending,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor})
 mat.onBeforeCompile=s=>{s.vertexShader='varying vec2 vF;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvF=vec2(instanceMatrix[3][2],(instanceMatrix*vec4(position,1.)).y);')
  // The far ones stand in the valley mist: no hard foot, paler with distance.
  s.fragmentShader='varying vec2 vF;\n'+s.fragmentShader.replace('#include <dithering_fragment>','#include <dithering_fragment>\nfloat far=smoothstep(-2.,-24.,vF.x);if(vF.x<-2.)gl_FragColor.a*=smoothstep(.02,.62,vF.y-mix(-.25,.18,far))*(1.-.38*far);gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.50,.63,.80),.58*far);')}
 const parts=[tower,nacelle,rotor].map(geo=>{const m=new T.InstancedMesh(geo,mat,N);m.frustumCulled=false;m.castShadow=false;m.userData.noAO=true;g.add(m);return m})
 const haze=C('#8fb0d8'),base=C('#ffffff'),M=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(),S=new T.Vector3(),P=new T.Vector3()
 FARM.forEach(([x,y,z,s],i)=>{const far=clamp((-z-2)/26,0,.62),c=base.clone().lerp(haze,far);for(const m of parts)m.setColorAt(i,c);parts[0].setMatrixAt(i,M.compose(P.set(x,y,z),Q.identity(),S.setScalar(s)))})
 // red lamps on the roofs
 const lampGeo=new T.BufferGeometry(),lp=new Float32Array(N*3),lc=new Float32Array(N*3);FARM.forEach(([x,y,z,s,,h],i)=>{lp[i*3]=x-sin(h)*.055*s;lp[i*3+1]=y+(H+.075)*s;lp[i*3+2]=z-cos(h)*.055*s});lampGeo.setAttribute('position',new T.BufferAttribute(lp,3));lampGeo.setAttribute('color',new T.BufferAttribute(lc,3))
 const lamps=new T.Points(lampGeo,new T.PointsMaterial({size:.085,map:makeStarFlareTex(),vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));lamps.frustumCulled=false;g.add(lamps)
 function update(t){
  FARM.forEach(([x,y,z,s,month,h],i)=>{
   // Spins up slowly like the real thing, then keeps a steady pace.
   const a=Math.max(0,t-steps[month-1].t),rate=1.25+.22*hash(i*7),turn=rate*(a-1.7*(1-Math.exp(-a/1.7)))+i*1.1
   Q.setFromEuler(E.set(0,h,0));parts[1].setMatrixAt(i,M.compose(P.set(x,y+(H+.03)*s,z),Q,S.setScalar(s)))
   P.set(x+sin(h)*.062*s,y+(H+.03)*s,z+cos(h)*.062*s);Q.setFromEuler(E.set(0,h,-turn,'YXZ'));parts[2].setMatrixAt(i,M.compose(P,Q,S))
   const on=ss(a,.1,.8)*(.25+.75*Math.pow(.5+.5*sin(t*3.1+i*.0),4));lc[i*3]=on;lc[i*3+1]=on*.22;lc[i*3+2]=on*.16
  })
  parts[1].instanceMatrix.needsUpdate=parts[2].instanceMatrix.needsUpdate=lampGeo.attributes.color.needsUpdate=true
 }
 return {group:g,update}
}

export function createMountainAct(kit,glowTex){
 const {scene,env,gl,isMob}=kit
 const group=new T.Group();group.visible=false;scene.add(group)
 const steps=getMountainSteps(),starCoords=steps.map(s=>s.star),hill=buildHill(env.atmo);group.add(hill.mesh)

 const flag2026=buildClothFlag2026(gl,isMob);flag2026.group.position.set(...FLAG);flag2026.group.rotation.set(0,-.10,-.04);group.add(flag2026.group)
 const farm=buildWindFarm(steps);group.add(farm.group)

 // 12 Golden stars (Tháng 1 -> Tháng 12) with 4-point diamond cross-flares ✨ + progressive glowing golden ribbon!
 const starFlareTex=makeStarFlareTex();try{gl?.initTexture?.(starFlareTex)}catch{}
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
  farm.update(t)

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
