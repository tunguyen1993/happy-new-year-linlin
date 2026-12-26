// Painted scenery behind the live 3D actors. A picture with `depth` is real terrain: a sheet of geometry whose every point sits
// at its own distance, with the painting projected on it from that scene's hero camera, so the actors stand on it, their shadows
// fall on it and the camera sees true parallax (the 2026 hill). Without `depth` it is a flat far sheet (the scenes still to be rebuilt in 3D are listed in ../webgl-task/TASKS.md).
// Pictures hold no characters and no text. They are layered in the order listed: a later one fades in over an earlier one.
import * as T from 'three'
import {CAFE_X,CAFE_Z} from './set-cafe.mjs?v=2027v33'

// Pictures twice as wide as the frame.
const WIDE=2
const TAN=Math.tan(12*Math.PI/180),RATIO=9/16,FAR=34
const PHONE=1.082,MARGIN=1.045 // tall phones pull the camera back by PHONE; MARGIN is spare picture around the frame
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,w)=>a+(b-a)*w
const ss=(t,a,b)=>{const x=clamp((t-a)/(b-a));return x*x*(3-2*x)}
export const PLATES_ON=!new URLSearchParams(location.search).has('nobackdrop')

// from/to: base-timeline seconds, fi/fo: fades. p/l: hero camera position and target.
// ground:[pad,span] draws the live powder up to pad metres behind the actors, then dissolves it into the painting over span metres
// (ground:{from,to} gives fixed camera distances instead). snow: its lit, middle and shaded colour, matched to the painting.
// Moving shots use a flat far sheet instead (no depth): follow copies the camera's sideways travel, track its turning.
// hides: set pieces the painting already contains. shadow: strength of the actors' shadows on the painted snow.
export const PLATES={
 ski:{file:'ski.webp',from:-2,to:37.6,fi:.1,fo:1.5,p:[.05,1.35,8.1],l:[.04,1.0,0],dy:.035,zoom:1.05,ground:[.8,5.5],snow:['#f6f8fb','#e2e8ef','#a9bfdc'],pan:.03,follow:1,track:.9},
 dusk:{file:'ski-dusk.webp',from:21.2,to:37.6,fi:3.2,fo:1.5,p:[.05,1.35,8.1],l:[.04,1.0,0],dy:.035,zoom:1.05,ground:[.8,5.5],snow:['#dfcaec','#c7b3de','#8f82be'],pan:.03,follow:1,track:.9},
 // The village square, one place from the clasped hands to the hug. The picture is twice as wide as the frame (its outer spruces hide
 // the edge) and lies due north: while the camera walks round the two of them (pano) it stays there and the valley takes over beside it.
 // close: how it is framed behind the hands; it opens to the full view over morph. tint: when its snow colour gives way to the valley's.
 village:{file:'village-wide.webp',from:35.5,to:48.7,fi:1.1,fo:.01,p:[0,1.46,9.9],l:[.01,1.40,.25],close:{p:[.36,.63,2.14],l:[.03,.59,.39],zoom:1.25,dy:-.05,track:.7},morph:[37.3,40.0],pano:[44.6,45.5,99,100],tint:[-2,-1,47.0,48.6],ground:[.8,5],snow:['#eceef4','#c4cadb','#7086b6'],hides:['village','pineLights'],shadow:.36,zoom:1.05,follow:.97,track:.97},
 square:{file:'village-wide.webp',from:58.88,to:87.55,fi:.01,fo:.1,pano:[0,1,60.15,60.9],tint:[58.9,59.6,99,100],p:[0,1.3,8.2],l:[0,1.2,.30],ground:[.8,3.5],snow:['#eceef4','#c4cadb','#7086b6'],zoom:1.14,follow:.97,track:.97,hides:['village','pineLights']},
 fork:{file:'fork-far.webp',ratio:1152/960,ridgeFade:true,from:86.5,to:119.9,fi:.9,fo:.5,p:[0,2.32,10.4],l:[0,2.32,-2],dy:.17,zoom:1.08,ground:{from:44,to:54},snow:['#efe3d9','#c5bdc6','#6f84b0'],hides:['honest','pineLights'],shadow:.3,follow:.94},
 mountain:{file:'mountain-clean.webp',from:119.5,to:139.6,fi:.5,fo:.4,p:[-.02,2.06,10.35],l:[-.02,1.45,-1.35],zoom:1.20,follow:1,ground:{from:14.4,to:16.6},snow:['#edf0f0','#c5cfdc','#6f8fba']},
 finale:{file:'village-wide.webp',from:139.2,to:1e9,fi:.4,p:[0,1.44,10.1],l:[0,1.38,.26],ground:[.8,5],snow:['#eceef4','#c4cadb','#7086b6'],hides:['village','pineLights'],shadow:.36,zoom:1.03},
}

const basis=({p,l},wide=PHONE)=>{
 const aim=new T.Vector3(...l),eye=new T.Vector3(...p).sub(aim).multiplyScalar(wide).add(aim),dir=aim.clone().sub(eye).normalize()
 const right=dir.clone().cross(new T.Vector3(0,1,0)).normalize(),up=right.clone().cross(dir);return {eye,dir,right,up}
}
const rayAt=({dir,right,up},u,v)=>dir.clone().addScaledVector(right,(u-.5)*2*TAN*RATIO*MARGIN).addScaledVector(up,(.5-v)*2*TAN*MARGIN)
function terrain(name){
 const s=PLATES[name],b=basis(s),NX=108,NY=192,pos=[],uv=[],idx=[],flat=k=>{const y=rayAt(b,.5,k).y;return y<-.002?-b.eye.y/y:FAR}
 for(let j=0;j<=NY;j++)for(let i=0;i<=NX;i++){
  const u=i/NX,v=j/NY,p=b.eye.clone().addScaledVector(rayAt(b,u,v),s.depth(u,v,flat));pos.push(p.x,p.y,p.z);uv.push(u,1-v)
  if(i<NX&&j<NY){const a=j*(NX+1)+i,c=a+NX+1;idx.push(a,c,a+1,a+1,c,c+1)}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g
}

// Out of focus while the camera is close on the hands: the evening turns to night back there without two landscapes showing at once.
const softness=tb=>.022*ss(tb,34.0,35.5)*(1-ss(tb,36.9,38.9))
export function createScenePlates({scene,camera,env,isMob=false}){
 const uBlur={value:0}
 const blurTaps=isMob?8:20
 const loader=new T.TextureLoader(),files={},plane=new T.PlaneGeometry(1,1),items=[],look=new T.Vector3(),tmp=new T.Color(),NIGHT=['#cfdef5','#92abd8','#486499']
 const shade=new T.ShadowMaterial({color:'#1b3466',opacity:0})
 const catcher=new T.Mesh(new T.PlaneGeometry(26,26).rotateX(-Math.PI/2),shade);catcher.position.y=.003;catcher.receiveShadow=true;catcher.renderOrder=1;catcher.visible=false;catcher.userData.noAO=true;scene.add(catcher)
 let clearDepthNeeded=false,clearDepthTarget=null
 const onAfterPlate=function(gl){if(clearDepthNeeded&&this===clearDepthTarget)gl.clearDepth()}
 if(PLATES_ON)Object.entries(PLATES).forEach(([name,spec],i)=>{
  // CustomBlending with transparent=false keeps the sheet in the opaque queue: old set first, paintings second, actors last.
  const mat=new T.MeshBasicMaterial({toneMapped:false,fog:false,side:T.DoubleSide,depthTest:false,depthWrite:false,blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor}),fade={value:0}
  mat.onBeforeCompile=s=>{
   s.uniforms.uFade=fade;s.uniforms.uBlur=uBlur
   const tf=spec.topFade??.76
   const topExpr=spec.front?'':spec.ridgeFade
    ?`*(smoothstep(min(.99,(.56+.26*exp(-pow((vMapUv.x-.56)/.19,2.))+.14*exp(-pow((vMapUv.x-.31)/.12,2.))+.12*exp(-pow((vMapUv.x-.79)/.12,2.)))+.14),(.56+.26*exp(-pow((vMapUv.x-.56)/.19,2.))+.14*exp(-pow((vMapUv.x-.31)/.12,2.))+.12*exp(-pow((vMapUv.x-.79)/.12,2.)))-.02,vMapUv.y))`
    :`*smoothstep(1.,${tf.toFixed(2)},vMapUv.y)`
   s.vertexShader='varying vec3 vP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=(modelMatrix*vec4(position,1.)).xyz;')
   s.fragmentShader='uniform float uFade,uBlur;varying vec3 vP;\n'+s.fragmentShader.replace('#include <map_fragment>',`vec4 texel=texture2D(map,vMapUv);
    if(uBlur>.0004){texel=vec4(0.);float lod=max(0.,log2(uBlur*2048.*.42));for(int i=0;i<${blurTaps};i++){float a=float(i)*2.39996,r=sqrt((float(i)+.5)/${blurTaps}.)*uBlur;texel+=texture2D(map,vMapUv+vec2(cos(a)*r*${spec.file.includes('wide')?'.889':'1.778'},sin(a)*r),lod);}texel/=${blurTaps}.;}
    diffuseColor*=texel;`).replace('#include <dithering_fragment>',`#include <dithering_fragment>
    gl_FragColor.a=diffuseColor.a*uFade${topExpr};`)
  }
  mat.customProgramCacheKey=()=>'plate2'+(spec.file.includes('wide')?'w':'')+(spec.front?1:0)+(spec.ridgeFade?'r':'')+(spec.topFade||'')+'t'+blurTaps
  const m=new T.Mesh(spec.depth?terrain(name):plane,mat);m.name='Plate_'+name;m.renderOrder=spec.front?50:-50+i*.1;m.frustumCulled=false;m.visible=false;m.userData.noAO=true
  if(!spec.front)m.onAfterRender=onAfterPlate
  scene.add(m)
  const it={name,spec,m,mat,fade,ready:false}
  if(spec.shadow&&spec.depth){it.sh=new T.Mesh(m.geometry,shade);it.sh.receiveShadow=true;it.sh.renderOrder=1;it.sh.visible=false;it.sh.frustumCulled=false;it.sh.userData.noAO=true;scene.add(it.sh)}
  files[spec.file]??=loader.loadAsync('./backdrops/'+spec.file).then(tx=>{tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=4;return tx})
  it.load=files[spec.file].then(tx=>{mat.map=tx;mat.needsUpdate=true;it.ready=true;it.pix=sampler(tx.image)}).catch(e=>console.warn('plate',spec.file,e))
  items.push(it)
 })
 return {
  items,ready:()=>Promise.all(items.map(i=>i.load)),
  setClearDepth(need){clearDepthNeeded=!!need},
  // Upload the pictures early so no scene change has to wait for the GPU.
  warm:gl=>items.forEach(i=>i.load.then(()=>i.mat.map&&gl.initTexture(i.mat.map))),
  // Everything the paintings replace is drawn before them (groups keep order 0: three.js sorts by group first).
  setBelow(list){for(const o of list)o?.traverse(c=>{if(!c.isGroup)c.renderOrder=Math.min(c.renderOrder,-60)});env.ground.renderOrder=-40},
  update(tb,travel=0,reach=10){
   let top=0,cur=null,ground=1,cut=0,near=1e3,far=2e3
   uBlur.value=softness(tb);env.snow.sector.value.set(0,0)
   const wide=Math.max(1,.5/camera.aspect),tint=env.snow.colors;tint.forEach((c,i)=>c.set(NIGHT[i]))
   const ws=items.map(it=>{const s=it.spec;return it.ready?ss(tb,s.from,s.from+s.fi)*(1-ss(tb,s.to-(s.fo||0),s.to)):0})
   // Cull earlier full-screen plates completely occluded by a later 100%-opaque plate (prevents 3x full-screen 20-tap blur overdraw at 35.5s!)
   let occluderIdx=-1
   for(let idx=items.length-1;idx>=0;idx--){
    const s=items[idx].spec
    if(!s.front&&!s.ridgeFade&&ws[idx]>=.995){occluderIdx=idx;break}
   }
   clearDepthTarget=null
   for(let idx=0;idx<items.length;idx++){
    const it=items[idx],s=it.spec,w=idx<occluderIdx&&!s.front?0:ws[idx]
    it.m.visible=w>.003;it.fade.value=w;if(it.sh)it.sh.visible=false
    if(!it.m.visible)continue
    if(!s.front)clearDepthTarget=it.m
    let dy=0
    if(!s.depth){
     const near0=s.morph?1-ss(tb,s.morph[0],s.morph[1]):0,at=(a,b)=>a+(b-a)*near0,c=s.close,k=s.file.includes('wide')?WIDE:1
     const {eye,dir}=basis(near0?{p:s.p.map((v,i)=>at(v,c.p[i])),l:s.l.map((v,i)=>at(v,c.l[i]))}:s,wide),zoom=near0?at(s.zoom,c.zoom):s.zoom||1,ratio=(s.ratio||RATIO)*k
     const wP=2*FAR*TAN*Math.max(PHONE/wide*MARGIN*RATIO,camera.aspect)*zoom*k,h=wP/ratio
     // Far away: the eye goes along with the camera, but only a tracking picture turns with it.
     const still=s.pano?ss(tb,s.pano[0],s.pano[1])*(1-ss(tb,s.pano[2],s.pano[3])):0,ride=Math.max(still,s.morph?1-ss(tb,40,42.5):0)
     if(ride)eye.lerp(camera.position,ride)
     if(s.follow)eye.x+=(camera.position.x-eye.x)*s.follow
     if(s.track)dir.lerp(camera.getWorldDirection(look),(near0?at(s.track,c.track):s.track)*(1-still)).normalize()
     dy=near0?at(0,c.dy):s.dy||0
     if(still>.5){const e=u=>Math.atan((u-.5)*wP/k/FAR);env.snow.sector.value.set(e(1.22),e(1.42))}
     it.m.position.copy(eye).addScaledVector(dir,FAR);it.m.lookAt(eye)
     it.m.scale.set(wP,h,1);it.m.translateY(h*dy);if(s.pan)it.m.translateX(travel*s.pan)
    }
    if(s.front)continue
    ground*=1-w;cut*=1-w;const cw=w*(s.tint?ss(tb,s.tint[0],s.tint[1])*(1-ss(tb,s.tint[2],s.tint[3])):1);tint.forEach((c,i)=>c.lerp(tmp.set(s.snow?s.snow[i]:NIGHT[i]),cw))
    if(s.ground){ground+=w;cut+=w;if(s.ground.from){near=s.ground.from*wide/PHONE;far=s.ground.to*wide/PHONE}else{near=reach+s.ground[0];far=near+s.ground[1]}}
    if(w>=top){top=w;cur=it}
   }
   env.ground.visible=ground>.01;env.groundFade.value.set(near,far,ground,cut)
   if(cur?.sh)cur.sh.visible=true;catcher.visible=!!cur?.spec.shadow&&!cur.sh&&!cur.spec.ground;shade.opacity=(cur?.spec.shadow||0)*top
   return {w:top,covered:top>.985,spec:cur?.spec??null,it:cur}
  }
 }
}
// Average colour of the picture around (u,v), so live snow can match the painted snow next to it.
function sampler(img){
 const W=72,H=128,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(img,0,0,W,H);const d=x.getImageData(0,0,W,H).data
 return (u,v,out)=>{const i=(clamp(Math.floor(v*H),0,H-1)*W+clamp(Math.floor(u*W),0,W-1))*4;return out.setRGB(d[i]/255,d[i+1]/255,d[i+2]/255,T.SRGBColorSpace)}
}
