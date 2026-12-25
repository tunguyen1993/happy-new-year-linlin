// The hilltop where they watch the fireworks (t 47-61). The camera swings all the way round them, so this is a real place:
// a ring of distant mountains with the village, snow-laden spruces standing around the hill, and the crest of the snowfield.
import * as T from 'three'

const V='?v=2027v11',MID=[0,.30],RING=40,PAIRS=10,ARC=Math.PI/PAIRS // ten pairs of panels (the range, then the range mirrored without its village) close the circle
export const VALLEY={from:46.95,to:60.05,crest:17}
// [x, z, height, which tree, mirrored]. Tall ones frame the two long shots, small ones stay below the heads.
const TREES=[
 [-1.92,10.9,3.05,0,0],[-3.9,13.2,3.3,0,1],[-5.4,11.4,3.6,2,0],[1.72,13.2,1.75,0,1],[1.0,15.8,1.2,1,0],
 [4.42,11.8,3.1,1,1],[6.4,14.2,3.3,2,0],[7.7,10.4,3.5,0,1],[-.55,16.0,1.2,2,0],
 [10.6,5.6,3.4,0,0],[12.4,2.4,3.8,1,0],[11.2,-1.6,3.3,2,1],[13.0,-4.6,3.6,0,1],[9.9,8.4,3.0,2,0],
 [-9.9,8.2,3.3,0,0],[-12.6,4.6,3.7,1,1],[-13.6,.4,3.4,2,0],[-12.2,-4.4,3.6,0,1],[-14.6,7.0,3.2,1,0],
 [-7.6,-10.8,3.5,1,0],[-3.6,-13.4,3.3,2,1],[.4,-15.2,3.0,0,0],[4.1,-13.2,3.4,1,1],[8.3,-10.6,3.6,2,0]
]

// Measured on the pictures: horizon and village on the ring; the two trees as [u0,v0,u1,v1,width/height] on the sheet.
const CUT={ratio:2.338,horizon:.415,village:.375,trees:[[0,0,.533,1,.559],[.545,0,.99,1,.467]]}

export function createValley({scene,camera,env}){
 const group=new T.Group();group.visible=false;scene.add(group)
 const loader=new T.TextureLoader(),flash={uCol:env.atmo.fwColor,uFlash:env.atmo.fwFlash}
 // Painted pictures in the opaque queue: straight alpha over what is behind them, picture stays opaque.
 const paint=(extra='')=>{
  const m=new T.MeshBasicMaterial({toneMapped:false,fog:false,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor})
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,flash);s.fragmentShader='uniform vec3 uCol;uniform float uFlash;\n'+s.fragmentShader.replace('#include <dithering_fragment>',`#include <dithering_fragment>
   gl_FragColor.rgb+=uCol*uFlash*${extra||'.22'}*dot(gl_FragColor.rgb,vec3(.33));gl_FragColor.a=diffuseColor.a;`)}
  m.customProgramCacheKey=()=>'valley'+extra;return m
 }
 const far=new T.Mesh(new T.CylinderGeometry(RING,RING,1,120,1,true),paint());far.material.depthTest=false;far.renderOrder=-50;far.frustumCulled=false;far.userData.noAO=true
 far.position.set(MID[0],0,MID[1]);group.add(far)
 const wood=paint('.30');wood.color.set('#cfdcfa');const spots=new T.MeshBasicMaterial({color:'#2c4684',transparent:false,toneMapped:false,depthTest:false,depthWrite:false,blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor})
 spots.onBeforeCompile=s=>{s.vertexShader='varying vec2 vQ;\n#define USE_UV\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvQ=uv-.5;');s.fragmentShader='varying vec2 vQ;\n'+s.fragmentShader.replace('#include <dithering_fragment>','gl_FragColor.a=.62*smoothstep(.5,.05,length(vQ));')}
 let trees=[],ready=false
 const load=n=>loader.loadAsync('./backdrops/'+n+V).then(t=>{t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t})
 const loaded=Promise.all([load('valley-ring.webp'),load('spruces.webp'),CUT]).then(([ring,wall,cut])=>{
  // ring: the picture's horizon goes to eye level, its height follows from the arc it covers (stretched a little sideways)
  ring.wrapS=T.RepeatWrapping;ring.repeat.x=PAIRS;ring.offset.x=cut.village/2-12.7/360*PAIRS // the village lies straight ahead in "Anh ngắm em"
  const h=RING*ARC/cut.ratio*1.2;far.scale.y=h;far.position.y=1.8+(cut.horizon-.5)*h;far.material.map=ring;far.material.needsUpdate=true
  wood.map=wall;wood.needsUpdate=true
  for(const [x,z,tall,k,flip] of TREES){
   const [u0,v0,u1,v1,aspect]=cut.trees[k%2],g=new T.PlaneGeometry(tall*aspect,tall).translate(0,tall*.5-tall*.07,0),uv=g.attributes.uv
   for(let i=0;i<uv.count;i++){const u=flip?1-uv.getX(i):uv.getX(i);uv.setXY(i,u0+(u1-u0)*u,1-(v1+(v0-v1)*uv.getY(i)))}
   const m=new T.Mesh(g,wood);const y=env.snow.base(x,z,50);m.position.set(x,y,z);m.userData.noAO=true
   const s=new T.Mesh(new T.PlaneGeometry(tall*aspect*1.75,tall*aspect*.95).rotateX(-Math.PI/2),spots);s.position.set(x+tall*aspect*.30,y+.02,z-.16);s.renderOrder=-38;s.userData.noAO=true
   group.add(m,s);trees.push(m)
  }
  ready=true
 }).catch(e=>console.warn('valley',e))
 return {group,ready:loaded,warm:gl=>loaded.then(()=>{for(const m of [far.material,wood])if(m.map)gl.initTexture(m.map)}),
  update(tb){
   const on=ready&&tb>=VALLEY.from&&tb<VALLEY.to;group.visible=on;env.snow.crest.value.set(on?VALLEY.crest:0,MID[1])
   if(!on)return false
   for(const m of trees){const dx=camera.position.x-m.position.x,dz=camera.position.z-m.position.z;m.rotation.y=Math.atan2(dx,dz);m.renderOrder=-22-Math.hypot(dx,dz)*.2}
   return true
  }}
}
