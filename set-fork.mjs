// Y-fork night scenery (t 101-153): snow-laden spruces cut from spruces.webp and glowing streetlamps cut from lamp.webp,
// billboarded toward the camera with soft ground shadows and planted directly onto env.snow.base(x, z, t) (same pattern as set-valley.mjs).
import * as T from 'three'

const V='?v=2027v14'
// Same cut coordinates as set-valley.mjs: [u0, v0, u1, v1, width/height]
const TREE_CUT=[[0,0,.533,1,.559],[.545,0,.99,1,.467]]
const LAMP_ASPECT=93/1071,LAMP_H=2.14,LAMP_GLASS=.875

// [x, z, height, kind(0|1), flip(0|1)].
// Per TASKS.md: 1 hero spruce centered right behind the [0, -15] split + 10 flanking spruces
// (5 left, 5 right) framing the outside/ends of both diverging paths, shrinking with distance,
// leaving wide open misty-valley windows on both sides of the center tree and 0% road occlusion in t 122-133.
const TREES=[
 [ 0.05,-19.2,3.80,0,0],
 [-1.62,-23.6,3.30,1,0],[-2.18,-25.6,2.65,0,1],[-2.78,-27.4,2.20,1,1],[-3.25,-28.8,1.88,0,0],[-4.80,-20.5,2.95,1,0],
 [ 1.70,-24.2,3.20,0,1],[ 2.28,-26.2,2.55,1,0],[ 2.86,-27.8,2.15,0,0],[ 3.38,-29.2,1.85,1,1],[ 4.90,-20.8,2.90,0,1],
]

function makeHaloTex(){
 const c=document.createElement('canvas');c.width=c.height=128
 const x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64)
 g.addColorStop(0,'rgba(255,232,162,.85)')
 g.addColorStop(.28,'rgba(255,192,92,.48)')
 g.addColorStop(.60,'rgba(255,148,52,.14)')
 g.addColorStop(1,'rgba(255,125,38,0)')
 x.fillStyle=g;x.fillRect(0,0,128,128)
 const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;return tx
}

export function createForkSet({scene,camera,env}){
 const group=new T.Group();group.visible=false;scene.add(group)
 const loader=new T.TextureLoader(),uFade={value:0}
 // Opaque-alpha-preserving straight alpha blend (matches set-valley.mjs so canvas alpha never punches holes).
 const makeCutMat=(tint,id,bury)=>{ // bury: [height, wave, waves per metre, softness, side fade ends sooner]
  const m=new T.MeshBasicMaterial({color:tint,transparent:false,toneMapped:false,fog:false,depthWrite:false,side:T.DoubleSide,
   blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor})
  m.onBeforeCompile=s=>{
   s.uniforms.uFade=uFade
   // `cut` is the place on the card, 0..1 each way: drifted snow hides the straight lower edge of the picture.
   s.vertexShader='attribute vec2 cut;varying vec2 vC;varying float vX;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvC=cut;vX=position.x+modelMatrix[3].x*3.;')
   s.fragmentShader='uniform float uFade;varying vec2 vC;varying float vX;\n'+s.fragmentShader.replace('#include <dithering_fragment>',`#include <dithering_fragment>
    float drift=${bury[0].toFixed(3)}+${bury[1].toFixed(3)}*(sin(vX*${bury[2].toFixed(1)})+.6*sin(vX*${(bury[2]*2.3).toFixed(1)}+1.7));
    gl_FragColor.a=diffuseColor.a*uFade*smoothstep(drift-${bury[3].toFixed(3)},drift+${bury[3].toFixed(3)},vC.y)*smoothstep(0.,.08,min(vC.x,1.-vC.x)+${bury[4].toFixed(1)}*max(0.,vC.y-.2));`)
  }
  m.customProgramCacheKey=()=>'fork-cut-'+id
  return m
 }
 // Soft ground contact shadows under tree trunks and lamp pedestals (renderOrder -38, right above SnowSurface3D).
 const spots=new T.MeshBasicMaterial({color:'#1d335f',transparent:false,toneMapped:false,fog:false,depthTest:false,depthWrite:false,
  blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor})
 spots.onBeforeCompile=s=>{
  s.uniforms.uFade=uFade
  s.vertexShader='varying vec2 vQ;\n#define USE_UV\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvQ=uv-.5;')
  s.fragmentShader='uniform float uFade;varying vec2 vQ;\n'+s.fragmentShader.replace('#include <dithering_fragment>','gl_FragColor.a=.58*uFade*smoothstep(.5,.06,length(vQ));')
 }
 spots.customProgramCacheKey=()=>'fork-spot'

 // Additive warm glow halo around each lantern glass (preserves opaque destination alpha!).
 const haloTex=makeHaloTex()
 const haloMat=new T.MeshBasicMaterial({map:haloTex,transparent:false,toneMapped:false,fog:false,depthWrite:false,side:T.DoubleSide,
  blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor})
 const uHaloPulse={value:1}
 haloMat.onBeforeCompile=s=>{
  s.uniforms.uFade=uFade;s.uniforms.uPulse=uHaloPulse
  s.fragmentShader='uniform float uFade,uPulse;\n'+s.fragmentShader.replace('#include <dithering_fragment>',`#include <dithering_fragment>
   gl_FragColor.a=diffuseColor.a*uFade*uPulse*.42;`)
 }
 haloMat.customProgramCacheKey=()=>'fork-halo'

 const treeMats=['#a8c2e4','#86a4ce','#6a88b5'].map((c,i)=>makeCutMat(c,i,[.112,.018,5,.022,.3]))
 const lampMat=makeCutMat('#f2ede6',3,[.030,.0022,38,.004,99])
 const trees=[],lamps=[],halos=[]
 let ready=false

 const load=n=>loader.loadAsync('./backdrops/'+n+V).then(tx=>{tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=4;return tx})
 const loaded=Promise.all([load('spruces.webp'),load('lamp.webp')]).then(([spruceTex,lampTex])=>{
  for(const m of treeMats){m.map=spruceTex;m.needsUpdate=true}
  lampMat.map=lampTex;lampMat.needsUpdate=true

  // Build spruces with distance-matched cool night-blue atmospheric tone so distant pines blend smoothly into fork-far.webp.
  for(const [x,z,tall,k,flip] of TREES){
   const [u0,v0,u1,v1,aspect]=TREE_CUT[k%2]
   const g=new T.PlaneGeometry(tall*aspect,tall).translate(0,tall*.5-tall*.07,0),uv=g.attributes.uv;g.setAttribute('cut',uv.clone())
   for(let i=0;i<uv.count;i++){const u=flip?1-uv.getX(i):uv.getX(i);uv.setXY(i,u0+(u1-u0)*u,1-(v1+(v0-v1)*uv.getY(i)))}
   const tier=z<-27.0?2:z<-22.5?1:0
   const m=new T.Mesh(g,treeMats[tier])
   const y=env.snow.base(x,z,125)
   m.position.set(x,y,z);m.userData.noAO=true
   const s=new T.Mesh(new T.PlaneGeometry(tall*aspect*1.65,tall*aspect*.88).rotateX(-Math.PI/2),spots)
   s.position.set(x+tall*aspect*.26,y+.02,z-.14);s.renderOrder=-38;s.userData.noAO=true
   group.add(m,s);trees.push({m,s,x,z,tall,aspect})
  }

  // Build streetlamps from the shared single source of truth env.snow.fork.lamps.
  const lampGeo=new T.PlaneGeometry(LAMP_H*LAMP_ASPECT,LAMP_H).translate(0,LAMP_H*.5-.045,0);lampGeo.setAttribute('cut',lampGeo.attributes.uv)
  const haloGeo=new T.PlaneGeometry(.48,.48)
  for(const [x,z] of env.snow.fork.lamps){
   const y=env.snow.base(x,z,125)
   const m=new T.Mesh(lampGeo,lampMat)
   m.position.set(x,y,z);m.userData.noAO=true
   const s=new T.Mesh(new T.PlaneGeometry(.46,.34).rotateX(-Math.PI/2),spots)
   s.position.set(x+.08,y+.016,z-.04);s.renderOrder=-38;s.userData.noAO=true
   const h=new T.Mesh(haloGeo,haloMat)
   h.position.set(x,y+LAMP_H*LAMP_GLASS-.045,z);h.userData.noAO=true
   group.add(m,s,h);lamps.push({m,s,h,x,z});halos.push(h)
  }
  ready=true
 }).catch(e=>console.warn('forkSet',e))

 return {
  group,ready:loaded,
  warm:gl=>loaded.then(()=>{for(const m of [...treeMats,lampMat,haloMat])if(m.map)gl.initTexture(m.map)}),
  update(t,forkWeight){
   const on=ready&&forkWeight>.003
   group.visible=on
   if(!on)return false
   uFade.value=forkWeight
   uHaloPulse.value=.96+.04*Math.sin(t*2.9)
   const cx=camera.position.x,cz=camera.position.z
   for(const it of trees){
    const dx=cx-it.x,dz=cz-it.z,d=Math.hypot(dx,dz)
    const y=env.snow.base(it.x,it.z,t)
    it.m.position.y=y;it.s.position.y=y+.02
    it.m.rotation.y=Math.atan2(dx,dz)
    it.m.renderOrder=-22-d*.2
   }
   for(const it of lamps){
    const dx=cx-it.x,dz=cz-it.z,d=Math.hypot(dx,dz)
    const y=env.snow.base(it.x,it.z,t)
    const ang=Math.atan2(dx,dz)
    it.m.position.y=y;it.s.position.y=y+.016
    it.m.rotation.y=ang
    // Draw lamps after actors (renderOrder > 0) with depthTest:true so actors naturally pass behind AND in front of lamps!
    it.m.renderOrder=2+(40-d)*.1
    // Nudge halo 3 cm toward camera so it softly embraces the lantern glass without Z-fighting.
    const nx=dx/Math.max(1e-4,d),nz=dz/Math.max(1e-4,d)
    it.h.position.set(it.x+nx*.03,y+LAMP_H*LAMP_GLASS-.045,it.z+nz*.03)
    it.h.rotation.y=ang
    it.h.renderOrder=it.m.renderOrder+.04
   }
   return true
  }
 }
}
