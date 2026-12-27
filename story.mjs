import * as contact from './hands-gpt.mjs?v=2027v35'
// "Cú ngã 100 điểm": pages 1 to 4 as one continuous take. Everything is a function of time, so any moment can be scrubbed.
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {find} from './rig.mjs'
import {Actor,STAND,pose,add,mix,through} from './story-actor.mjs?v=2027v33'
import {addSleeves,updateSleeves,flattenHood,shortArms} from './sleeves.mjs?v=2027v35'
import {world} from './story-world.mjs?v=2027v33'
import {createWorldPhysics} from './world-physics.mjs?v=2027v33'
import {createWorldDirector} from './world-director.mjs'
import {createWorldPost} from './world-post.mjs?v=2027v32'
import {createArtisanSnowman} from './artisan-props.mjs'
import {createAiActors} from './ai-actors.mjs?v=2027v32'
import * as next from './story-next.mjs?v=2027v35'
import {createScenePlates,PLATES_ON} from './scene-plates.mjs?v=2027v33'
import {createValley} from './set-valley.mjs?v=2027v19'
import {createBubbles,BUBBLES} from './bubbles.mjs?v=2027v31'
import {hopping,LANDINGS} from './hop.mjs?v=2027v19'
import {alive} from './alive.mjs?v=2027v19'
import {createForkSet} from './set-fork.mjs?v=2027v19'
// Pages 1 to 4 end at PART1. Everything after that lives in story-next.mjs.
const PART1=34,LENGTH=PART1+next.EXTRA,V=(...a)=>new T.Vector3(...a),sin=Math.sin,cos=Math.cos,PI=Math.PI
const step=(t,a,b)=>{const x=Math.min(1,Math.max(0,(t-a)/(b-a)));return x*x*(3-2*x)}
const during=(t,a,b,e=.35)=>step(t,a,a+e)*(1-step(t,b-e,b))
const rnd=i=>{const s=sin(i*127.1+3.7)*43758.5453;return s-Math.floor(s)}
const frame=document.querySelector('#frame'),canvas=document.querySelector('canvas'),line=document.querySelector('#line'),bar=document.querySelector('#bar')
const gate=document.querySelector('#gate'),gstat=document.querySelector('#gstat'),gfill=document.querySelector('#gfill'),gbtn=document.querySelector('#gbtn')
const finaleBar=document.querySelector('#finale-bar'),replayBtn=document.querySelector('#replay'),rewishBtn=document.querySelector('#rewish')
const chapBtn=document.querySelector('#chapbtn'),chapMenu=document.querySelector('#chapmenu'),hintEl=document.querySelector('#hint')
const query=new URLSearchParams(location.search),headless=query.has('t')||query.has('sheet')
if(headless){
 for(const el of [gate,chapBtn,chapMenu,finaleBar,document.querySelector('#bufbadge')])if(el)el.style.display='none'
 const v=document.querySelector('#veil');if(v)v.style.opacity='0'
}
const isMob=matchMedia('(pointer:coarse)').matches||innerWidth<600
const forceNoMsaa=query.get('aa')==='fxaa'
const gl=new T.WebGLRenderer({canvas,alpha:false,stencil:false,antialias:!forceNoMsaa,powerPreference:'high-performance',preserveDrawingBuffer:headless})
gl.toneMapping=T.ACESFilmicToneMapping;gl.toneMappingExposure=1.12
const maxAniso=Math.min(8,gl.capabilities.getMaxAnisotropy?.()||1)
const NO_MOB_SHADOW=new Set(['Trim','Scarf','Tail','Rubber','AuroraLens','Hair','Frames','Eyes','Mouth','Alloy','ShortHair','Crown','LongHair'])
const upgradeTextures=root=>{
 if(!root)return
 const slots=['map','normalMap','roughnessMap','metalnessMap','emissiveMap','aoMap','bumpMap']
 root.traverse(o=>{
  if(!o.isMesh||!o.material)return
  if(isMob&&(NO_MOB_SHADOW.has(o.name)||NO_MOB_SHADOW.has(o.material.name)))o.castShadow=false
  if(maxAniso>1)for(const m of [o.material].flat())for(const k of slots){
   const tx=m?.[k]
   if(tx?.isTexture&&tx.anisotropy<maxAniso){tx.anisotropy=maxAniso;tx.needsUpdate=true}
  }
 })
}
const scene=new T.Scene(),camera=new T.PerspectiveCamera(24,.46,.05,120);scene.add(camera)

// Exact neutral hand/arm bone rest quaternions from Em.glb so new Actor(ski, emRest(ski)) matches new Actor(ski, em) 100% without loading Em.glb!
const EM_REST_Q={
 Arm_R:[0,0,-0.263838928,0.964566753],Hand_R:[-0.0227510133,-0.308979995,0.0698206295,0.948229315],Grip_R:[0,0,0,1],
 Index1_R:[0,0,0.104807169,0.994492563],Index2_R:[0,0,0.119712207,0.992808636],Middle1_R:[0,0,0.104807169,0.994492563],Middle2_R:[0,0,0.119712207,0.992808636],
 Ring1_R:[0,0,0.104807169,0.994492563],Ring2_R:[0,0,0.119712207,0.992808636],Little1_R:[0,0,0.104807169,0.994492563],Little2_R:[0,0,0.119712207,0.992808636],Thumb1_R:[0,0,0,1],
 Arm_L:[0,0,0.263838928,0.964566753],Hand_L:[-0.0227510133,0.308979995,-0.0698206295,0.948229315],Grip_L:[0,0,0,1],
 Index1_L:[0,0,-0.104807169,0.994492563],Index2_L:[0,0,-0.119712207,0.992808636],Middle1_L:[0,0,-0.104807169,0.994492563],Middle2_L:[0,0,-0.119712207,0.992808636],
 Ring1_L:[0,0,-0.104807169,0.994492563],Ring2_L:[0,0,-0.119712207,0.992808636],Little1_L:[0,0,-0.104807169,0.994492563],Little2_L:[0,0,-0.119712207,0.992808636],Thumb1_L:[0,0,0,1]
}
const emRest=skiRoot=>({
 getObjectByName(name){
  const o=skiRoot.getObjectByName(name);if(!o)return null
  const rq=EM_REST_Q[name]
  return rq?{position:o.position,quaternion:new T.Quaternion(...rq)}:o
 }
})

// Stage 1 progress tracks Em-Ski.glb (7.8 MB) + Props.glb (2.12 MB)
const s1Prog={'Em-Ski':0,Props:0},s1Weights={'Em-Ski':7.8,Props:2.12},s1TotW=9.92
const bumpProg=()=>{
 if(!gfill||!gstat)return
 const pct=Math.min(99,Math.round((s1Prog['Em-Ski']*s1Weights['Em-Ski']+s1Prog.Props*s1Weights.Props)/s1TotW*100))
 gfill.style.width=pct+'%';gstat.textContent=`Đang mở phong thư mùa đông… ${pct}%`
}
const load=(n,trackS1=false)=>async()=>{
 const l=new GLTFLoader()
 const onP=e=>{if(trackS1&&e.total){s1Prog[n]=Math.min(1,e.loaded/e.total);bumpProg()}}
 if(location.protocol!=='file:'){return (await l.loadAsync(n+'.glb?v=2027v35',onP)).scene}
 const data=await new Promise((ok,no)=>{const x=new XMLHttpRequest;x.open('GET',n+'.glb?v=2027v35');x.responseType='arraybuffer';x.onprogress=onP;x.onload=()=>ok(x.response);x.onerror=no;x.send()})
 return (await l.parseAsync(data,'')).scene
}
const loadGlb=(n,trackS1=false)=>load(n,trackS1)().then(sc=>{upgradeTextures(sc);return sc})

// Build outfit on Em-Ski cleanly; hair can attach immediately (headless) or in Stage 2 (live browser).
function initOutfit(skiRoot,hairDonor=null){
 const head=find(skiRoot,'Head')
 const short=find(skiRoot,'ShortHair')
 const helmet=new skiRoot.constructor()
 helmet.name='HelmetAssembly'
 helmet.position.set(0,0,0);helmet.quaternion.identity();helmet.scale.setScalar(1)
 head.add(helmet)
 for(const name of ['Helmet','Rubber','AuroraLens'])helmet.add(find(head,name))
 const out={
  head,hair:null,helmet,short,
  showLongHair(on=true){
   const can=!!(on&&out.hair)
   if(out.hair)out.hair.visible=can
   short.visible=!can
  }
 }
 if(hairDonor)attachHairToOutfit(out,hairDonor)
 return out
}
function attachHairToOutfit(out,hairDonor){
 if(out.hair||!hairDonor)return null
 const hair=find(hairDonor,'LongHair').clone()
 hair.visible=false
 hair.traverse(m=>{if(m.isMesh){m.castShadow=!isMob;m.receiveShadow=true;m.frustumCulled=false}})
 out.head.add(hair)
 out.hair=hair
 return hair
}

let ski,props,anh=null,hairDonor=null
try{
 if(headless){
  [ski,props,anh,hairDonor]=await Promise.all(['Em-Ski','Props','Anh','Em-LongHair'].map(n=>loadGlb(n,false)))
 }else{
  [ski,props]=await Promise.all([loadGlb('Em-Ski',true),loadGlb('Props',true)])
 }
}catch(err){
 if(gstat)gstat.textContent='Mạng đang hơi chập chờn, tải chưa xong.'
 if(gbtn&&gate){gbtn.textContent='Thử tải lại';gate.classList.add('ready');gbtn.onclick=()=>location.reload()}
 throw err
}

const outfit=initOutfit(ski,hairDonor),girl=new Actor(ski,emRest(ski));addSleeves(girl);shortArms(girl);upgradeTextures(ski)
let boy=null
scene.add(ski)
const env=world(scene,camera,gl)

// ---- props leave their bones and are placed every frame
const free=(o,parent=scene)=>{o.updateWorldMatrix(true,false);const s=o.getWorldScale(V());parent.add(o);o.scale.copy(s);o.traverse(m=>{if(m.isMesh){m.castShadow=m.receiveShadow=true;m.frustumCulled=false}});return o}
const skis=['L','R'].map(k=>{const o=find(ski,'Ski_'+k),bone=o.parent,m=o.matrix.clone();return {o:free(o),bone,m}})
const poles=['L','R'].map(k=>({o:free(find(ski,'Pole_'+k)),k}))
const helmet=free(outfit.helmet),ball=free(find(props,'Snowball')),sign=free(find(props,'Score100'))
{const oldMan=find(props,'Snowman');if(oldMan)oldMan.visible=false}
const man=createArtisanSnowman();man.visible=false;scene.add(man)
{const post=new T.Mesh(new T.CylinderGeometry(.0085,.0085,.62,10),new T.MeshStandardMaterial({color:'#795035',roughness:.7}));post.position.set(0,-.4,-.014);post.castShadow=true;sign.add(post)}
const snowMat=new T.MeshStandardMaterial({color:'#f2f8ff',roughness:.92,metalness:0,envMapIntensity:.3}),lump=new T.IcosahedronGeometry(1,2)
{const lp=lump.attributes.position;for(let i=0;i<lp.count;i++){const x=lp.getX(i),y=lp.getY(i),z=lp.getZ(i),d=1+.14*sin(x*5.1+y*4.3)+.10*cos(z*6.2-x*3.7);lp.setXYZ(i,x*d,y*d,z*d)};lump.computeVertexNormals()}
const cluster=(bone,list)=>{const g=new T.Group();for(const [x,y,z,s] of list){const m=new T.Mesh(lump,snowMat);m.position.set(x,y,z);m.scale.set(s*1.15,s*.8,s);m.userData.s=s;m.castShadow=true;g.add(m)}bone.add(g);return g}
const dust=cluster(girl.bones.Arm_L,[[.05,.05,.03,.03],[.065,.01,.045,.022],[.02,.075,.035,.026],[.075,-.05,.02,.02],[-.02,.075,.06,.02]])
let splat=null,swirl=[]
const attachBoyScene=anhScene=>{
 if(boy||!anhScene)return
 anh=anhScene
 boy=new Actor(anh,anh,true);addSleeves(boy);shortArms(boy)
 flattenHood(find(anh,'Anh_Jacket'))
 upgradeTextures(anh)
 scene.add(anh)
 splat=cluster(boy.bones.Head,[[-.2,.125,.2,.062],[-.245,.16,.165,.05],[-.17,.17,.235,.04],[-.235,.085,.18,.046],[-.16,.085,.24,.038],[-.27,.125,.12,.04],[-.2,.2,.19,.032]])
 splat.visible=false
 // Dizzy spirals cover the lenses.
 swirl=[-1,1].map(s=>{
  const g=new T.Group(),pts=[];for(let i=0;i<=120;i++){const f=i/120,a=f*PI*6.2*s;pts.push(V(cos(a)*(.004+.058*f),sin(a)*(.004+.058*f),.0035))}
  const disc=new T.Mesh(new T.CircleGeometry(1,48),new T.MeshStandardMaterial({color:'#fffdf8',roughness:.5,emissive:'#fff6ea',emissiveIntensity:.16}));disc.scale.set(.087,.077,1)
  const spiral=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),160,.0052,6),new T.MeshStandardMaterial({color:'#3a2422',roughness:.6}))
  g.add(disc,spiral);g.position.set(s*.1233,.2,.2705);g.rotation.y=s*.285;g.visible=false;boy.bones.Head.add(g);return {g,spiral,s}
 })
}
if(anh)attachBoyScene(anh)
const star=(()=>{const s=new T.Shape();for(let i=0;i<10;i++){const a=i*PI/5+PI/2,r=i%2?.021:.045;s[i?'lineTo':'moveTo'](cos(a)*r,sin(a)*r)}s.closePath();return new T.ExtrudeGeometry(s,{depth:.012,bevelEnabled:true,bevelSize:.006,bevelThickness:.006,bevelSegments:3}).center()})()
const starMat=new T.MeshStandardMaterial({color:'#ffd35a',emissive:'#ffb52e',emissiveIntensity:.75,roughness:.35}),stars=Array.from({length:5},()=>{const m=new T.Mesh(star,starMat);m.visible=false;scene.add(m);return m})
// Loose powder: soft torn puffs, drawn as points.
const BITS=420,bitGeo=new T.BufferGeometry(),bitP=new Float32Array(BITS*3),bitS=new Float32Array(BITS)
bitGeo.setAttribute('position',new T.BufferAttribute(bitP,3));bitGeo.setAttribute('aS',new T.BufferAttribute(bitS,1))
const bitMat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,uniforms:{uH:{value:844},uTint:{value:new T.Color('#fff')}},
 vertexShader:'attribute float aS;varying float vK;uniform float uH;void main(){vK=fract(position.x*37.1+aS*911.);vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=aS*2.9*uH*projectionMatrix[1][1]*.5/max(.2,-m.z);}',
 fragmentShader:`varying float vK;uniform vec3 uTint;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  void main(){vec2 p=gl_PointCoord-.5;float r=length(p)*2.,k=n(p*7.+vK*50.)*.6+n(p*15.+vK*90.)*.4,a=smoothstep(1.,.15,r+(k-.5)*.9);if(a<.02)discard;
   gl_FragColor=vec4(uTint*mix(vec3(.80,.87,.98),vec3(1.),clamp(.75-p.y*1.4+k*.2,0.,1.)),a*.82);}`})
const bits=new T.Points(bitGeo,bitMat);bits.frustumCulled=false;bits.userData.noAO=true;scene.add(bits)

// ---- the ride: scroll slows to a stop as she slides out
const YAW=.62,H=V(sin(YAW),0,cos(YAW)),SPEED=2.5,BRAKE=7.1,STOP=2,END=SPEED*(BRAKE+STOP/3)
const ride=t=>t<BRAKE?SPEED*t:SPEED*BRAKE+SPEED*STOP*(1-(1-Math.min(1,(t-BRAKE)/STOP))**3)/3
const lane=s=>.34*sin(s*1.55),slope=s=>.527*cos(s*1.55),turn=s=>-.817*sin(s*1.55)
const ahead=t=>H.clone().multiplyScalar(END-ride(t))

// ---- Em
const SKI=pose(STAND,{at:[0,.0294,0],yaw:[YAW],hips:[0,-.1,-.065],tilt:[.3,0,0],spine:[.2,0,0],head:[-.36,-.34,.05],
 Lh:[.42,.6,.2],Le:[.7,.1,-.8],Lf:[.1,-.25,1],Lp:[-1,-.15,0],Lc:[1,.95,0],Rh:[-.4,.52,.14],Re:[-.7,.1,-.8],Rf:[-.1,-.25,1],Rp:[1,-.15,0],Rc:[1,.95,0],
 Lk:[.107,.066,.02],Lt:[0,0,0],Ln:[.1,0,1],Rk:[-.107,.066,-.02],Rt:[0,0,0],Rn:[-.1,0,1],Lq:[.42,-.8,-.2],Rq:[-.42,-.55,-.62],face:[1,0,0,0,0,0,0,.2,0]})
const SIT=pose(SKI,{at:[-.14,0,.22],yaw:[.2],hips:[0,-.292,-.04],tilt:[-.36,0,-.05],spine:[.2,0,.04],head:[-.02,-.1,.1],
 Lh:[.41,.5,.17],Le:[.7,-.5,-.4],Rh:[-.4,.3,.12],Re:[-.8,.2,-.6],Lk:[.21,.105,.34],Lt:[.35,-1.1,0],Ln:[.35,1,.1],Rk:[-.17,.105,.35],Rt:[-.35,-1.05,0],Rn:[-.3,1,.1],
 Lq:[.22,-.95,.3],Rq:[-.45,-.6,.65],face:[1,0,0,0,0,0,.1,.3,0]})
const HIDE=pose(STAND,{at:[-.36,0,.3],yaw:[.5],spine:[-.04,-.05,.02],head:[-.1,.18,-.09],
 Rh:[-.27,.46,-.12],Re:[-1,.1,-.5],Rf:[.1,-1,-.1],Rp:[-.25,0,-1],Rc:[.8,.7,0],Lh:[.02,.49,-.235],Le:[1,.1,-.6],Lf:[.4,.1,1],Lp:[-1,0,0],Lc:[0,.4,0],face:[.85,.2,0,0,0,.45,.25,.25,0]})
const CHEER=pose(STAND,{at:[-.42,0,.28],yaw:[.28],spine:[-.1,.05,0],head:[-.1,.18,-.05],
 Lh:[.36,.94,.17],Le:[1,-.6,-.2],Lf:[.25,1,.05],Lp:[-.2,.05,1],Lc:[1,.02,.9],Rh:[-.38,.93,.14],Re:[-1,-.6,-.2],Rf:[-.3,1,.05],Rp:[.2,.05,1],Rc:[1,.02,.9],
 Lk:[.17,.066,.05],Lt:[.35,0,0],Rk:[-.17,.066,-.02],Rt:[-.35,0,0],face:[1,0,0,0,0,.5,.1,.5,0]})
const emKeys=[
 [0,SKI],[6.7,SKI],
 // An edge catches: she tips one way, over-corrects, then her feet run away from her.
 [7.12,add(pose(SKI,{Le:[.3,-1,-.3],Re:[-.3,-1,-.3],Lh:[.44,.92,.06],Rh:[-.44,.7,.1],face:[0,0,1,0,0,0,0,1,.4],Lq:[.7,-.4,-.5],Rq:[-.7,-.6,-.3]}),{hips:[-.07,.03,.02],tilt:[-.12,.1,.32],spine:[-.1,0,.12]})],
 [7.55,add(pose(SKI,{Le:[.3,-1,-.3],Re:[-.3,-1,-.3],Lh:[.42,.7,.26],Rh:[-.38,.98,.02],face:[0,0,1,0,0,0,0,1,.6],Lq:[.8,-.5,.2],Rq:[-.8,-.1,-.5]}),{hips:[.08,.02,-.03],tilt:[-.38,-.1,-.34],spine:[-.1,0,-.14],head:[.1,.1,.1]})],
 [8,pose(SIT,{at:[-.06,.06,.1],yaw:[.42],hips:[0,-.13,-.1],tilt:[-.42,0,-.12],spine:[.1,0,0],Lh:[.44,.88,.12],Rh:[-.44,.86,.1],Lk:[.17,.2,.3],Lt:[.2,-.6,0],Rk:[-.15,.16,.32],Rt:[-.2,-.5,0],face:[0,0,1,0,.2,0,0,1,.6],Lq:[.8,-.2,.3],Rq:[-.8,.1,.2]})],
 [8.32,add(pose(SIT,{at:[-.12,0,.18],yaw:[.26],face:[0,.4,0,0,1,0,0,0,.4]}),{hips:[0,-.018,0],tilt:[.24,0,0],spine:[.16,0,0],Lk:[0,.07,-.03],Rk:[0,.09,-.03],head:[.2,0,0]})],
 [8.6,add(pose(SIT,{face:[0,.5,.2,0,.9,0,0,.4,.2]}),{hips:[0,.05,0],Lh:[.02,.1,0],Rh:[-.02,.14,0]})],[8.95,add(pose(SIT,{face:[.2,.4,0,0,0,0,0,.6,0]}),{hips:[0,-.006,0]})],
 [9.5,SIT],[13.6,add(SIT,{head:[-.05,.45,0]})],
 // Poles down, she offers a hand and is pulled up onto her feet.
 [14.6,add(pose(SIT,{Lh:[.3,.42,.26],Lf:[.6,.3,.7],Lp:[-.3,.9,0],Lc:[1,.15,.3],Rh:[-.3,.2,.02],Rf:[-.5,-.5,0],Rp:[0,-1,0],Rc:[1,.1,.2],face:[.75,.2,0,0,0,.7,.4,.3,0]}),{head:[-.12,.7,0]})],
 [15.3,add(pose(SIT,{Lh:[.33,.46,.24],Lf:[.6,.3,.7],Lp:[-.3,.9,0],Lc:[1,.55,0],Rh:[-.3,.15,-.03],Rf:[-.5,-.5,0],Rp:[0,-1,0],Rc:[1,.1,.2],Lk:[.14,.075,.27],Rk:[-.13,.075,.26],Lt:[.2,-.15,0],Rt:[-.2,-.15,0],face:[.6,.4,0,0,0,.7,.4,.3,0]}),{hips:[0,.005,.05],tilt:[.35,0,0],head:[-.1,.6,0]})],
 [15.85,pose(STAND,{at:[-.24,0,.28],yaw:[.35],hips:[0,-.17,-.02],tilt:[.42,0,0],spine:[.2,0,0],head:[-.35,.4,0],Lh:[.32,.62,.2],Lc:[1,.6,0],Lf:[.6,.3,.7],Lp:[-.3,.9,0],Rh:[-.36,.55,.05],Lk:[.13,.07,.14],Rk:[-.13,.07,.13],face:[.6,.4,0,0,.2,.6,.3,.2,0]})],
 [16.4,pose(STAND,{at:[-.33,0,.3],yaw:[.4],hips:[0,-.004,.02],tilt:[-.02,0,0],head:[-.12,.45,-.05],Lh:[.32,.68,.16],Lc:[1,.5,0],Lf:[.6,.3,.7],Lp:[-.3,.9,0],Rf:[-.4,.9,.2],face:[1,0,0,0,0,.6,.3,.4,0]})],
 // Helmet off: both hands lift cleanly off crown -> right hand lowers & sets helmet neatly onto the snow -> silky hair unfurls & shakes loose!
 [17.05,pose(STAND,{at:[-.36,0,.3],yaw:[.32],head:[.10,.02,0],spine:[.04,0,0],Lh:[.315,1.04,.05],Rh:[-.315,1.04,.05],Le:[1,-.2,-.1],Re:[-1,-.2,-.1],Lf:[0,1,0],Rf:[0,1,0],Lp:[-1,0,0],Rp:[1,0,0],Lc:[1,.16,.25],Rc:[1,.16,.25],face:[0,1,0,0,.75,0,0,.1,0]})],
 [17.50,pose(STAND,{at:[-.36,0,.3],yaw:[.32],hips:[0,.004,0],head:[.04,.02,0],spine:[-.05,0,0],Lh:[.29,1.22,.06],Rh:[-.29,1.22,.06],Le:[1,-.2,-.1],Re:[-1,-.2,-.1],Lf:[0,1,0],Rf:[0,1,0],Lp:[-1,0,0],Rp:[1,0,0],Lc:[1,.16,.25],Rc:[1,.16,.25],face:[0,1,0,0,1,0,0,.2,0]})],
 // Right hand swings helmet smoothly down-left onto snow (automatic forearm wrist Rc[0]=0 avoids any wrist flip!); left arm relaxes naturally while head shakes loose!
 [17.85,pose(STAND,{at:[-.36,0,.3],yaw:[.30],head:[.02,.28,.08],spine:[0,.08,0],Lh:[.29,.62,.14],Lf:[.35,.15,.92],Rh:[-.45,.82,.02],Re:[-1,-.2,-.2],Rf:[-.65,.15,.75],Rc:[0,.32,.10],face:[.45,.55,0,0,1,0,0,.28,0]})],
 [18.18,pose(STAND,{at:[-.36,0,.3],yaw:[.36],head:[-.02,-.32,-.09],spine:[0,-.09,0],Lh:[.29,.56,.10],Rh:[-.41,.54,-.04],Re:[-1,-.2,-.3],Rc:[0,.22,.10],face:[.72,.28,0,0,.85,0,0,.3,0]})],
 [18.55,pose(STAND,{at:[-.36,0,.3],yaw:[.44],head:[-.06,.22,.05],spine:[0,.05,0],Lh:[.29,.51,.05],Rh:[-.33,.48,-.06],Rc:[0,.25,0],face:[.95,.05,0,0,0,.4,.2,.3,0]})],
 [19.2,HIDE],[22.3,HIDE],
 // A sly look, a hop back, wind-up and throw.
 [22.75,add(pose(HIDE,{face:[0,1,0,0,0,.9,-.1,.6,0]}),{head:[.12,-.1,-.1],spine:[.08,0,0]})],
 [22.98,pose(STAND,{at:[-.41,0,.28],yaw:[.36],hips:[-.01,-.02,0],spine:[-.02,-.1,.06],head:[.05,.3,-.1],Rh:[-.46,.66,.0],Re:[-1,-.1,-.4],Rf:[-1,-.05,0],Rp:[-.1,-1,0],Rc:[1,.65,0],Lh:[.36,.58,.02],Le:[.5,0,-1],Lf:[.4,.1,1],Lp:[-1,0,0],Lc:[.5,.2,.2],face:[.4,.6,0,0,0,.8,0,.7,0]})],
 [23.25,pose(STAND,{at:[-.46,.0,.26],yaw:[.22],hips:[-.03,-.03,-.02],tilt:[-.04,-.12,.1],spine:[-.1,-.2,.12],head:[0,.62,-.1],Rh:[-.47,.93,.06],Re:[-1,-.4,-.3],Rf:[-.4,1,0],Rp:[.3,.1,1],Rc:[1,.65,0],Lh:[.33,.78,.26],Lf:[.4,.1,1],Lc:[1,.1,.3],Lk:[.13,.1,.12],Rk:[-.13,.066,-.1],face:[.8,.2,0,0,0,.6,0,.7,0]})],
 [23.5,pose(STAND,{at:[-.42,0,.28],yaw:[.72],hips:[.02,-.02,.04],tilt:[.12,.25,0],spine:[.18,.4,0],head:[-.12,.1,0],Rh:[-.25,1.03,.3],Re:[-1,.1,-.3],Rf:[.1,.3,1],Rp:[0,-1,.2],Rc:[1,.05,.6],Lh:[.34,.6,-.05],Lk:[.13,.066,.13],Rk:[-.13,.075,-.1],Rt:[-.2,.3,0],face:[1,0,0,0,0,.5,0,.6,0]})],
 [23.95,pose(STAND,{at:[-.42,0,.28],yaw:[.6],spine:[.1,.2,0],head:[-.04,.25,0],Rh:[-.2,.55,.26],Lh:[.3,.6,.12],face:[0,0,1,0,0,.6,0,1,0]})],
 [24.6,CHEER],[28.6,CHEER],
 [29.5,pose(STAND,{at:[-.38,0,.3],yaw:[.55],spine:[.14,0,0],head:[.02,.2,-.05],Rh:[-.1,.72,.24],Re:[-1,-.2,.2],Rf:[.6,.7,.2],Rp:[0,.1,-1],Rc:[.8,.3,0],Lh:[.24,.52,.1],face:[1,0,0,0,.5,.4,.1,.3,0]})],
 [31.2,pose(STAND,{at:[-.37,0,.32],yaw:[.6],head:[-.1,.18,-.08],Rh:[-.27,.5,.06],Lh:[.3,.52,.1],face:[.3,.8,0,0,0,.5,.2,.2,0]})],[34,pose(STAND,{at:[-.37,0,.32],yaw:[.6],head:[-.1,.18,-.1],Rh:[-.27,.5,.06],Lh:[.3,.52,.1],face:[0,1,0,0,0,.5,.2,.2,0]})]]
emKeys.push(...next.em(emKeys.at(-1)[1]))
for(const [,p] of emKeys){p.Lq??=[.2,-1,0];p.Rq??=[-.2,-1,0]}
// The helper needs room for two forearms. Plant one boot at a time,
// converting the snow-space ankle back to each actor's local IK target.
function plant(p,id,x,z,yaw,side,weight,k=1){
 const dx=(x-p.at[0])/k+side*Math.cos(yaw),dz=(z-p.at[2])/k-side*Math.sin(yaw)
 const a=p.yaw[0],c=Math.cos(a),s=Math.sin(a)
 const [lx,h,lz]=p[id+'k']
 p[id+'k']=[lx+weight*(c*dx-s*dz-lx),h,lz+weight*(s*dx+c*dz-lz)]
}
function rising(t,p){
 const gather=step(t,14.76,15.35)*(1-step(t,15.46,15.94))
 const rise=step(t,15.32,15.86)*(1-step(t,15.91,16.32))
 const settle=step(t,15.9,16.23)*(1-step(t,16.24,16.59))
 // Draw the boots underneath her. Lead with the chest, then extend
 // through the hips. The gaze catches up after the torso is upright.
 p=add(p,{hips:[-.013*gather,-.013*gather+.024*rise-.01*settle,.029*gather],
   tilt:[.094*gather-.07*rise,-.081*gather,.034*gather-.023*rise],
   spine:[-.046*rise,.047*rise,-.04*gather],
   head:[-.067*gather+.083*rise-.055*settle,-.03*rise,.057*settle]})
 for(const [id,s] of [['L',1],['R',-1]]){
  const start=s>0?14.82:15.06
  const weight=step(t,start,start+.72)*(1-step(t,16.14,16.57))
  plant(p,id,-.31,.321,.38,.122*s,weight)
 }
 return p
}
function supporting(t,p){
 // The alternate actors have a much larger seated shoulder-height gap.
 const stance=aiActors.active&&aiActors.loaded ? -.054 : .079
 // Reach from a squat and drive back through the legs *before* she rises.
 const brace=step(t,14.49,15.09)*(1-step(t,15.16,15.58))
 const drive=step(t,15.11,15.52)*(1-step(t,15.55,16.18))
 const take=step(t,15.53,15.97)*(1-step(t,16,16.43))
 // Shift the helper back onto the outside boot. Hold the counterweight
 // until the partner has both feet under her, then step in.
 const catchUp=step(t,15.47,15.99)*(1-step(t,16.02,16.45))
 const lean=aiActors.active&&aiActors.loaded ? .072 : .104
 const leave=step(t,16.24,17.39)
 p=add(p,{at:[stance*step(t,13.54,14.56)*(1-leave)+lean*catchUp,0,0],
  hips:[.012*drive,-.032*brace+.017*drive-.015*take,-.021*brace-.017*drive+.02*take],
  tilt:[-.065*brace+.019*drive-.024*take,.046*brace,-.038*drive],
  spine:[.02*brace-.049*drive,.078*drive,.033*take],
  head:[.111*brace+.055*drive-.074*take,-.06*drive,.03*drive],
  Lh:[.049*drive,-.054*drive,-.084*drive]})
 for(const [id,s] of [['L',1],['R',-1]]){
  const start=s<0?16.21:16.77
  const stepIn=step(t,start,start+.59)
  const w=step(t,14.74,15.1)*(1-step(t,17.36,17.61))
  plant(p,id,.53+stance-(.07+stance)*stepIn,.4-.1*stepIn,-1.25+.45*stepIn,s*.115,w,1.054)
  p[id+'k'][1]+=.046*4*stepIn*(1-stepIn)
 }
 return p
}
// Who speaks when: [from, to, hers]. The signature at the end is written, not spoken.
const SAY=[[.5,6.5],[9.4,13.5],[19,22.6],[24.5,29.6],...next.lines.slice(0,-1).map(([a,b,txt])=>[a,b,/^(Trời lạnh|Thì ra anh)/.test(txt)]),...BUBBLES.map(([a,b,hers],i)=>[a,Math.min(b,BUBBLES[i+1]?.[0]-.3||b),!!hers])]
const CLAPS=[[122.2,126.1],[128.7,134.3]].map(w=>w.map(next.toNewT))
function emAt(t){
 const hill=next.toBaseT(t);let P=through(t,stagedEm);P=next.onHill(hill)?next.climb(hill,P):stride(P,emPace,t,(t>PART1)*unseen(t));const s=ride(t),go=1-step(t,6.8,8)
 if(go>0){const c=turn(s),bob=sin(s*3.1)
  P=add(P,{yaw:[Math.atan(slope(s))*.8*go],hips:[c*.075*go,(-.03+.02*bob)*go,0],tilt:[0,0,-c*.3*go],spine:[0,0,c*.12*go],head:[0,-Math.atan(slope(s))*.62*go,c*.1*go],
   Lh:[c*.05*go,(-c*.1+.02*bob)*go,(.05*cos(s*1.55))*go],Rh:[c*.05*go,(c*.1+.02*bob)*go,(-.05*cos(s*1.55))*go],Lk:[c*.02*go,0,-.03*cos(s*1.55)*go],Rk:[c*.02*go,0,.03*cos(s*1.55)*go],Lt:[0,0,-c*.2*go],Rt:[0,0,-c*.2*go]})}
 const laugh=during(t,9.3,13.8,.5)+during(t,24.4,31,.4),wave=during(t,24.6,28.6,.3)
 const j=sin(t*21)*laugh,b=sin(t*2.2)
 P=add(P,{spine:[.012*j+.012*b,0,0],head:[-.016*j,.03*sin(t*.9),.02*sin(t*1.3)],Lh:[.03*sin(t*9)*wave,.012*j+.03*wave*sin(t*9+1),0],Rh:[.03*sin(t*9+2)*wave,.01*j+.03*wave*sin(t*9+3),0]})
 P=hopping(t,P)
 if(t>14.76&&t<16.59)P=rising(t,P)
 const lid=[2.1,4.9,11.2,12.9,19.9,21.4,25.9,27.3,32.4].reduce((m,a)=>Math.max(m,during(t,a,a+.24,.09)),0)
 P.face[4]=Math.max(P.face[4],lid);return alive(P,t,{hands:t>PART1&&!next.climbing(hill),lines:SAY,before:through(t-.07,stagedEm),after:through(t+.07,stagedEm)})
}

// ---- Anh
const BS=pose(STAND,{head:[.02,0,0],Lh:[.3,.49,.05],Rh:[-.3,.49,.05]}),FOOT={Lk:[.115,.066,0],Rk:[-.115,.066,0]}
const CLAP=pose(BS,{...FOOT,at:[.5,0,-.42],yaw:[-.36],spine:[.08,0,0],head:[.14,-.05,.06],Lh:[.075,.66,.26],Le:[1,-.7,-.2],Lf:[-.15,.75,.65],Lp:[-1,0,.1],Lc:[1,.05,0],Rh:[-.075,.66,.26],Re:[-1,-.7,-.2],Rf:[.15,.75,.65],Rp:[1,0,.1],Rc:[1,.05,0],face:[1,0,0,0,0,-.3,-.2,.4,0]})
const HELP=pose(BS,{...FOOT,at:[.53,0,.4],yaw:[-1.25],hips:[0,-.1,-.05],tilt:[.2,0,0],spine:[.12,0,0],head:[-.1,.12,0],Rh:[-.12,.5,.33],Re:[-1,.2,-.4],Rf:[0,-.3,1],Rp:[.6,-.7,0],Rc:[1,.35,.2],Lh:[.26,.55,.12],face:[.4,.7,0,0,0,-.2,-.3,.3,0]})
const BRUSH=pose(BS,{...FOOT,at:[.4,0,.27],yaw:[-.66],spine:[.05,-.1,0],head:[.12,-.2,.08],Rh:[-.3,.74,.24],Re:[-.8,-1,-.2],Rf:[-.4,.1,1],Rp:[.3,-1,0],Rc:[1,.1,.3],Lh:[.3,.5,.06],face:[0,1,0,0,0,-.5,-.25,.15,0]})
const DIZZY=pose(BS,{at:[.4,0,.2],yaw:[-.3],hips:[.04,-.03,-.03],tilt:[-.12,0,-.13],spine:[-.1,0,-.08],head:[-.02,.12,.06],
 Rh:[-.43,.6,.2],Re:[-.4,-1,-.4],Rf:[-1,-.05,.35],Rp:[0,-.5,1],Rc:[1,0,1],Lh:[.42,.5,.1],Le:[1,.2,-.6],Lf:[.55,-.8,.1],Lp:[-.3,-.1,1],Lc:[1,0,1],
 Lk:[.1,.066,-.02],Lt:[.3,0,0],Rk:[-.25,.17,.2],Rt:[-.6,-.5,.1],Rn:[-.4,.3,1],face:[0,0,0,1,0,0,0,0,1]})
const boyKeys=[
 [0,pose(BS,{...FOOT,at:[1.75,0,-1.15],yaw:[-1]})],[8.4,pose(BS,{...FOOT,at:[1.75,0,-1.15],yaw:[-1.0],face:[0,0,1,0,0,0,0,1,.3]})],
 [9.1,pose(BS,{...FOOT,at:[1.42,0,-.95],yaw:[-1.0],spine:[.1,0,0],face:[0,.2,.7,0,0,0,0,.9,.4]})],[10.3,pose(BS,{...FOOT,at:[.62,0,-.5],yaw:[-.95],spine:[.08,0,0],face:[.7,.3,0,0,0,0,0,.6,0]})],
 [10.8,CLAP],[13.2,CLAP],[13.7,pose(BS,{...FOOT,at:[.56,0,-.3],yaw:[.1],spine:[.06,0,0],head:[.1,-.4,0],face:[.4,.7,0,0,0,-.4,-.3,.2,0]})],
 [14.45,pose(BS,{...FOOT,at:[.56,0,.28],yaw:[-.8],spine:[.12,0,0],head:[.14,-.2,0],Rh:[-.2,.56,.24],Rc:[1,.2,.2],Rf:[0,-.2,1],Rp:[.6,-.7,0],face:[.4,.7,0,0,0,-.3,-.3,.2,0]})],
 [15.1,HELP],[15.55,add(HELP,{hips:[0,.01,-.04],tilt:[-.16,0,0]})],[16.3,pose(HELP,{tilt:[.02,0,0],spine:[.02,0,0],hips:[0,-.012,0],Rh:[-.2,.64,.28],face:[.9,.1,0,0,0,-.4,-.1,.3,0]})],
 [16.95,pose(BS,{...FOOT,at:[.46,0,.3],yaw:[-.8],head:[.08,-.2,0],face:[0,1,0,0,0,-.4,-.1,.3,0]})],[17.6,pose(BS,{...FOOT,at:[.45,0,.28],yaw:[-.8],spine:[-.05,0,0],head:[.04,-.2,.05],face:[0,.3,.6,0,0,-.5,-.1,.9,0]})],
 [18.6,pose(BS,{...FOOT,at:[.43,0,.27],yaw:[-.72],head:[.1,-.2,.08],face:[0,1,0,0,0,-.5,-.2,.35,0]})],[19.3,BRUSH],[22,BRUSH],
 [22.7,pose(BS,{...FOOT,at:[.41,0,.26],yaw:[-.7],head:[.14,-.25,.16],Rh:[-.29,.55,.16],face:[0,.8,0,0,0,-.5,-.4,.7,0]})],
 [23.3,pose(BS,{...FOOT,at:[.42,0,.25],yaw:[-.68],spine:[-.06,0,0],head:[.02,-.2,.05],Rh:[-.32,.66,.24],Rc:[1,0,.6],Rf:[-.2,.5,1],Rp:[0,-.3,1],Lh:[.33,.62,.2],Lc:[1,0,.6],Lf:[.2,.4,1],Lp:[0,-.3,1],face:[0,0,1,0,0,-.5,0,1,.5]})],
 [23.72,pose(BS,{...FOOT,at:[.4,0,.24],yaw:[-.6],spine:[-.1,0,0],head:[-.02,-.15,.05],Rh:[-.34,.8,.26],Rc:[1,0,.8],Rf:[-.2,.8,.6],Rp:[0,0,1],Lh:[.34,.76,.24],Lc:[1,0,.8],Lf:[.2,.8,.6],Lp:[0,0,1],face:[0,0,1,0,.8,0,0,1,.8]})],
 [23.97,add(DIZZY,{tilt:[-.16,.15,-.12],head:[-.25,.5,-.2],hips:[.04,.02,-.02],Rh:[0,.22,0],Lh:[0,.24,0],Rk:[-.02,.06,.03]})],[24.35,add(DIZZY,{tilt:[.05,0,.06],head:[.1,-.1,.05]})],[24.8,DIZZY],[28.2,DIZZY],
 [28.7,pose(BS,{...FOOT,at:[.42,0,.2],yaw:[-.35],hips:[.01,-.03,0],spine:[.1,0,0],head:[.22,.4,0],Rh:[-.3,.52,.1],Lh:[.32,.52,.08],face:[0,.3,0,.3,1,0,0,0,.6]})],
 [28.98,pose(BS,{...FOOT,at:[.42,0,.2],yaw:[-.4],spine:[.08,0,0],head:[.16,-.45,0],face:[0,.6,0,0,1,0,0,0,.3]})],[29.24,pose(BS,{...FOOT,at:[.42,0,.2],yaw:[-.45],spine:[.05,0,0],head:[.12,.3,0],face:[0,.8,0,0,1,0,0,.2,0]})],
 [29.8,pose(BS,{...FOOT,at:[.42,0,.22],yaw:[-.55],spine:[-.04,0,0],head:[.02,-.2,.04],Lh:[.1,.78,.3],Le:[1,-.6,0],Lf:[-.5,.8,.2],Lp:[0,0,-1],Lc:[1,.3,0],face:[.7,.3,0,0,0,-.4,-.1,.5,0]})],
 [31.2,pose(BS,{...FOOT,at:[.4,0,.28],yaw:[-.72],head:[.1,-.18,.09],face:[.6,.5,0,0,0,-.4,-.2,.3,0]})],[34,pose(BS,{...FOOT,at:[.39,0,.28],yaw:[-.72],head:[.1,-.18,.11],face:[0,1,0,0,0,-.4,-.2,.2,0]})]]
boyKeys.push(...next.boy(boyKeys.at(-1)[1]))
// Feet plant and lift with the ground each of them actually covers.
const tread=keys=>{const list=[];let d=0,p=null;for(let i=0;i<=LENGTH*30;i++){const [x,,z]=through(i/30,keys).at;if(p)d+=Math.hypot(x-p[0],z-p[1]);p=[x,z];list.push(d)}
 return t=>{const i=Math.max(0,Math.min(list.length-1.01,t*30)),j=Math.floor(i);return list[j]+(list[j+1]-list[j])*(i-j)}}
// They change places while the camera looks at the sky (t 152.4-158.0 and 180.8-182.7), so nobody needs to run there.
const unseen=t=>1-Math.max(during(t,153.4,157.9,.6),during(t,180.5,183.0,.3))
function stride(P,pace,t,on){
 const v=(pace(t+.06)-pace(t-.06))/.12,w=on*Math.min(1,v/.35);if(w<=.01)return P
 const a=pace(t)*PI/.24
 // Biomechanical heel-strike -> flat stance -> toe-off foot roll + exact clearance lift (zero sole sinking!)
 const foot=q=>{
  q=((q%(2*PI))+2*PI)%(2*PI)
  if(q<PI){
   const z=.12*(1-2*q/PI)
   const hs=1-step(q,0,.34*PI)       // heel touches snow first (dorsiflex -)
   const to=step(q,.66*PI,PI)        // toe pushes off behind (plantarflex +)
   const pitch=(-.16*hs+.20*to)
   return [z,.018*Math.sin(Math.abs(pitch)),pitch]
  }
  const u=step(q,PI,2*PI)
  const z=-.12+.24*u,lift=.078*sin(q-PI)
  const pitch=.20*(1-u)-.16*u        // rolls smoothly from toe-off -> ready for heel-strike!
  return [z,lift+.012*Math.sin(Math.abs(pitch)),pitch]
 }
 const [l,lu,lp]=foot(a),[r,ru,rp]=foot(a+PI)
 // Real pelvic weight shift over planted stance foot + subtle hip-drop roll & hip/chest counter-yaw!
 const sway=sin(a)*w
 const armL=Math.max(0,-l/.12),armR=Math.max(0,-r/.12)
 return add(P,{
  Lk:[0,lu*w,l*w],Rk:[0,ru*w,r*w],
  Lt:[0,lp*w,0],Rt:[0,rp*w,0],
  hips:[-.011*sway,(-.016+.015*Math.abs(sin(a)))*w,0],
  tilt:[0,.055*(l/.12)*w,.026*sway],
  Lh:[0,(.02+.022*armL)*w,-l*.72*w],Rh:[0,(.02+.022*armR)*w,-r*.72*w],
  spine:[0,.32*l*w,-.018*sway]
 })
}
const boyPace=tread(boyKeys),emPace=tread(emKeys)
// Footprints of the three walks on open snow: Anh coming to help, the way to the stall, the way to the fork.
env.snow.setTracks([[emPace,emKeys],[boyPace,boyKeys]].map(([pace,keys])=>({pace,path:t=>{const [x,,z]=through(t,keys).at;return {x,z}}})),[[8.6,34],[64.2,69.6],[101,152.6]])
env.snow.setRide(t=>END-ride(t))
const snow={height:env.snow.height,prints:env.snow.prints}
// Moving the seated pose changes the integrated distance used to time all
// later footsteps. Stage the landing and rise on a separate pose track and
// leave the original keys as the reference for stride, foley and powder.
const stagedEm=emKeys.map(([t,p])=>{
 const x=t===8 ? -.107 : t===8.32 ? -.248 : t>=8.6&&t<=15.3 ? -.294 : t===15.85 ? -.266 : null
 return [t,x===null ? p : pose(p,{at:[x,p.at[1],p.at[2]]})]
})
function boyAt(t){
 let P=stride(through(t,boyKeys),boyPace,t,(t<16||t>PART1)*unseen(t))
 const clap=during(t,10.75,13.35,.25),c=(.5-.5*cos(t*15))*clap,b=sin(t*2.05+1),diz=during(t,24.1,28.4,.5),laugh=during(t,10.6,13.4)+during(t,29.6,31.4),j=sin(t*18+1)*laugh
 P=add(P,{Lh:[.075*c,-.01*c,0],Rh:[-.075*c,-.01*c,0],spine:[.012*b+.014*j,0,.03*sin(t*3.1)*diz],tilt:[.03*sin(t*2.6)*diz,0,.05*sin(t*3.1)*diz],head:[-.012*j+.05*cos(t*3.1)*diz,.03*sin(t*.8),.09*sin(t*3.1+.8)*diz],
  hips:[.018*sin(t*3.1)*diz,0,0],Rk:[0,.02*sin(t*3.1)*diz,.02*cos(t*3.1)*diz]})
 if(diz>0)P=add(P,{Rh:[.02*sin(t*6)*diz,.05*sin(t*5)*diz,0],Lh:[0,.05*sin(t*5+2)*diz,0]})
 if(t>13.54&&t<17.61)P=supporting(t,P)
 const lid=[9.7,12,14.9,20.6,21.7,32.1].reduce((m,a)=>Math.max(m,during(t,a,a+.24,.09)),0);P.face[4]=Math.max(P.face[4],lid);return alive(P,t,{boy:true,hands:t>PART1,lines:SAY,claps:CLAPS,before:through(t-.07,boyKeys),after:through(t+.07,boyKeys)})
}

// ---- camera: follow the ride, drop with the fall, move in for the two of them, open up for the throw
const shot=(p,l,f=24,r=0)=>({p,l,f:[f],r:[r]})
// Bright reference-like ski framing. The first carve fills the portrait frame while
// leaving both poles and the ski tips visible, then the camera opens for the fall.
const camKeys=[[0,shot([.7,1.28,7.15],[.02,1.08,0],24,.055)],[3,shot([-.5,1.18,6.25],[.05,.98,0],24,.07)],[6.6,shot([.25,1.22,6.55],[.06,.98,0],24,.055)],
 [8.3,shot([.1,.96,6.45],[-.02,.76,.1],24,.0)],[9.8,shot([.1,1.46,7.55],[.05,1.08,0],24)],[13.4,shot([.0,1.44,7.20],[.06,1.03,0],24)],
 [15.4,shot([.1,1.24,6.55],[.04,.94,.2],24)],[17.3,shot([-.1,1.34,6.95],[0,1.08,.25],24)],[19.2,shot([.02,1.30,7.75],[-.02,1.04,.25],24)],[22.4,shot([-.1,1.27,7.65],[-.02,1.05,.25],24)],
 [23.25,shot([-.12,1.24,8.5],[-.05,1.03,.2],24)],[24.4,shot([.04,1.3,9.7],[.045,1.09,.2],24)],[28.4,shot([.1,1.3,9.4],[.045,1.08,.2],24)],[31.4,shot([0,1.26,7.2],[.02,1.0,.25],24)],[34,shot([0,1.26,6.9],[.02,1.0,.25],24)]]
const bough=(...b)=>({b:b.flat()}),day=k=>[[-1.75-k,.6,-.12,.5],[1.92+k,.56,.1,.5],[-1.75-k,.62,-.12,.52],[1.86+k,.94,-.05,.5]],eve=k=>[[-1.75-k*.4,-.84-k,.3,.54],[1.75+k*.4,-.78-k,-.3,.54]]
const ridge0=[[-1.75,-.74,.3,.52],[4,.46,.1,.5],[-1.8,.6,-.12,.5],[4,.84,-.05,.5]]
const boughKeys=[[0,bough(...ridge0,...eve(1))],[6.8,bough(...ridge0,...eve(1))],[8.4,bough([-1.9,-1.9,.3,.52],[3,.46,.1,.5],[-1.75,.6,-.12,.52],[3,.84,-.05,.5],...eve(1))],[9.6,bough([-1.9,-1.9,.3,.52],...day(0).slice(1),...eve(1))],
 [22.2,bough([-1.9,-1.9,.3,.52],...day(0).slice(1),...eve(1))],[23.2,bough([-1.9,-1.9,.3,.52],...day(2).slice(1),...eve(1))],[24.6,bough([-1.9,-1.9,.3,.52],...day(2).slice(1),...eve(0))],[34,bough([-1.9,-1.9,.3,.52],...day(2).slice(1),...eve(0))]]
camKeys.push(...next.cam(camKeys.at(-1)[1],shot))

// ---- snow that is kicked, brushed and burst; each burst is solved in closed form
const HIT=23.84,THROW=23.5,BRUSHES=[19.75,20.45,21.15]
const M=new T.Matrix4(),q0=new T.Quaternion(),one=V(1,1,1)
function burst(n,seed,age,life,at,dir,speed,spread,size,out){
 if(age<0||age>life)return
 for(let i=0;i<n;i++){const a=rnd(seed+i)*2*PI,e=rnd(seed+i+50)*spread,v=V(dir.x+cos(a)*e,dir.y+rnd(seed+i+90)*spread*.8,dir.z+sin(a)*e).multiplyScalar(speed*(.45+.75*rnd(seed+i+20)))
  const p=at.clone().addScaledVector(v,age);p.y=Math.max(.004,p.y-4.2*age*age);out.push([p,size*(.35+rnd(seed+i+7))*(1-(age/life)**2.4)])}
}
const place=(o,p,q,s=one)=>{o.position.copy(p);o.quaternion.copy(q);o.scale.copy(s)}
const euler=(x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ'))
const blendTo=(o,fromM,toP,toQ,w,arc,spin=0)=>{const p=V(),q=new T.Quaternion(),s=V();fromM.decompose(p,q,s);p.lerp(toP,w);p.y+=arc*4*w*(1-w);q.slerp(toQ,w);if(spin)q.multiply(euler(spin*w*(1-w)*4,0,0));place(o,p,q,s)}

const physics=createWorldPhysics({height:()=>0,isMob}),director=createWorldDirector(),post=createWorldPost(scene,camera,gl,env)
const aiActors=createAiActors(scene,{autoLoad:query.get('ai')==='1'})
if(query.get('ai')==='1')await aiActors.ready
const kit={scene,camera,gl,isMob,headless,props,free,girl,boy,env,em:null,ski,anh,outfit,old:{skis,poles,helmet,ball,man,sign,dust,splat,swirl,stars},step,during,rnd,place,euler,burst:null,physics,director,fwBounce:{color:new T.Color('#ffd99a'),flash:0}}
next.init(kit)
// Painted plates replace the procedural mountains, pines and snowfield in the composed shots (?nobackdrop=1 compares without them).
const plates=createScenePlates({scene,camera,env,isMob}),valley=createValley({scene,camera,env}),forkSet=createForkSet({scene,camera,env})
let sets
const markSets=()=>{sets=next.sets();plates.setBelow([env.sky,...env.mountains.map(m=>m[0]),...env.trees.map(t=>t[0]),...['village','honest'].flatMap(k=>sets[k])])}
markSets();plates.warm(gl);valley.warm(gl);forkSet.warm(gl)
const prewarmObjs=async list=>{
 for(const o of list){
  if(!o)continue
  try{if(gl.compileAsync)await gl.compileAsync(o,camera,scene);else gl.compile(o,camera,scene)}catch{}
  await new Promise(r=>setTimeout(r,16))
 }
}
kit.prewarmObjs=prewarmObjs
if(!headless){
 Promise.allSettled([plates.ready(),valley.ready,forkSet.ready]).then(async()=>{
  await new Promise(r=>setTimeout(r,30))
  await prewarmObjs([...plates.items.map(i=>i.m),valley.group,forkSet.group])
 })
}
if(headless)await Promise.all([plates.ready(),next.ready(),valley.ready,forkSet.ready])
function updatePlates(tb,t,travel,reach,fork=0){
 const {covered,spec}=plates.update(tb,travel,reach)
 const valleyOn=valley.update(tb)
 if(valleyOn)for(const [m] of [...env.mountains,...env.trees])m.visible=false
 else{
  // set-valley.mjs resets crest to 0 whenever the valley is off; apply the Y-fork snow horizon right after.
  if(fork>.001)env.snow.crest.value.set(33.2,0)
  for(const [m] of env.mountains)m.visible=!covered
 }
 forkSet.update(t,fork)
 if(PLATES_ON)for(const b of env.boughs)b.visible=false
 if(covered){for(const [m] of env.trees)m.visible=false;for(const k of spec.hides||[])for(const o of [sets[k]].flat())if(o)o.visible=false}
 // Avoid mid-frame gl.clearDepth() TBDR MSAA flushes whenever -60 scenery is already hidden
 const belowVisible=!valleyOn&&!covered
 plates.setClearDepth(!belowVisible?false:true)
}

// ---- Stage 2 background progressive loading (Anh.glb + Em-LongHair.glb) in live browser mode
let boyReady=!!boy,hairReady=!!outfit.hair,stage2Ready=boyReady&&hairReady,stage2Promise=null
if(!headless&&!stage2Ready){
 const loadRetry=async(name,tries=3)=>{
  let lastErr
  for(let i=0;i<tries;i++){
   try{return await loadGlb(name,false)}
   catch(err){lastErr=err;await new Promise(r=>setTimeout(r,1200*(i+1)))}
  }
  throw lastErr
 }
 const hairP=loadRetry('Em-LongHair').then(donor=>{
  hairDonor=donor
  attachHairToOutfit(outfit,donor)
  hairReady=!!outfit.hair
 })
 const boyP=loadRetry('Anh').then(anhScene=>{
  attachBoyScene(anhScene)
  kit.boy=boy;kit.anh=anh;kit.old.splat=splat;kit.old.swirl=swirl
  if(window.story)window.story.actors.boy=boy
  boyReady=!!boy
 })
 stage2Promise=Promise.all([hairP,boyP]).then(async()=>{
  if(boyReady&&hairReady){
   await next.initStage2?.(kit);markSets()
   stage2Ready=true
  }
 }).catch(err=>{console.warn('Stage 2 load failed:',err)})
}


function draw(t,liveTime=null){
 t=Math.max(0,Math.min(LENGTH,t))
 const clockTime=liveTime??t
 // Shared clock for the deterministic facial and finger micro-layer in Actor.
 // It follows the scrubbed story time so replay, capture and live playback agree.
 girl.motionTime=t
 if(boy)boy.motionTime=t
 const rest=ahead(t),P=director.applyToPose('em',emAt(t)),B=boy?director.applyToPose('anh',boyAt(t)):null
 if(B)B.at=[B.at[0]+rest.x,B.at[1],B.at[2]+rest.z]
 const tb=next.toBaseT(t),hands={girl:{},boy:{}}
 if(boy&&tb>=62)next.reach(t,hands,P,B)
 aiActors.prepare({girl,boy,ski,anh,kit})
 const aiOn=aiActors.active&&aiActors.loaded
 // Evaluate the release independently of frame order. Restore the normal
 // pose below before computing attachments and procedural secondary motion.
 let release=null,impact=null,throwRotation=null
 const cheek=()=>boy.bones.Head.localToWorld(V(aiOn?-.075:-.23,aiOn?.095:.13,aiOn?.095:.22))
 if(t>=THROW&&t<HIT&&boy){
  const pose=director.applyToPose('em',emAt(THROW))
  girl.apply(pose)
  if(aiOn)aiActors.solve({girl,boy:null,P:pose,B:null,hands:{},tb:THROW,t:THROW})
  contact.catchSnow(THROW,girl,aiOn,THROW)
  release=contact.ballAnchor(THROW,girl,aiOn)
  throwRotation=girl.bones.Hand_R.getWorldQuaternion(new T.Quaternion())
  // Aim at the future cheek, so a recoil cannot drag the flying ball.
  const reaction=director.applyToPose('anh',boyAt(HIT)),atImpact=ahead(HIT)
  reaction.at=[reaction.at[0]+atImpact.x,reaction.at[1],reaction.at[2]+atImpact.z]
  boy.apply(reaction)
  if(aiOn)aiActors.solve({girl:null,boy,P:null,B:reaction,hands:{},tb:HIT,t:HIT})
  impact=cheek()
 }
 girl.apply(P,hands.girl)
 const arm=girl.bones.Arm_L.getWorldPosition(V()).add(V(.07,.03+.028*sin(t*9),.125+.03*cos(t*9)))
 if(boy){
  if(t>19.1&&t<22.2)hands.boy.R={to:arm,w:during(t,19.1,22.2,.45)}
  boy.apply(B,hands.boy)
 }

 let finishAiHands=null
 if(aiOn){
  finishAiHands=aiActors.solve({girl,boy,P,B,hands,tb,t})
 }

 // Skis pop off and land crossed behind her.
 skis.forEach(({o,bone,m},i)=>{
  const from=M.multiplyMatrices(bone.matrixWorld,m).clone(),w=step(t,7.72+i*.08,8.5+i*.1)
  if(aiOn)from.multiply(new T.Matrix4().makeTranslation(0,-.049,0))
  blendTo(o,from,V(-.66+i*.13,.088+i*.034,-.42).add(rest),euler(i?.05:.02,i?.72:1.42,i?.06:0),w,.42,i?.9:-.7)
 })
 // Scalp-locked hair unfurl (ZERO rigid scale squash, ZERO rigid wig rotation! Crown & bangs stay 100% welded to Head!)
 const loose=t>17.24&&!!outfit.hair
 if(outfit.hair){
  outfit.hair.visible=loose
  outfit.hair.scale.set(1,1,1)
  outfit.hair.rotation.set(0,0,0)
 }
 outfit.short.visible=!loose
 const hairUnfurl=loose?step(t,17.24,17.82):0
 // Snowball: packed behind her back, thrown, then all over his cheek.
 const face0=boy?cheek():V(.4,1.0,.2)
 ball.visible=!!boy&&t>18.75&&t<HIT
 if(splat){
  const stick=t<HIT?0:Math.min(1,(t-HIT)/.08),slide=step(t,28.45,28.75);splat.visible=stick*(1-slide)>.01
  splat.children.forEach((m,i)=>m.scale.setScalar(m.userData.s*(1+.3*Math.exp(-(t-HIT)*7))*stick*(1-slide)*(1-.25*step(t,25+i*.3,28))));splat.position.y=-.03*step(t,25,28.4)
 }
 if(swirl.length){
  const spin=step(t,HIT+.06,HIT+.3)*(1-step(t,28.75,28.95));swirl.forEach(({g,spiral,s})=>{g.visible=spin>.02;g.scale.setScalar(Math.max(.001,spin));spiral.rotation.z=-s*t*5.2})
 }
 if(boy){
  const orbit=step(t,HIT+.3,HIT+.8)*(1-step(t,28.3,28.8)),crown=boy.bones.Head.localToWorld(V(0,.62,0))
  stars.forEach((m,i)=>{const a=t*2.7+i*PI*.4;m.visible=orbit>.02;m.position.copy(crown).add(V(cos(a)*.38,.05+.05*sin(a*2+i),sin(a)*.24));m.rotation.set(.2*sin(t*3+i),a*.7,.3*sin(t*2+i));m.scale.setScalar(orbit*(i%2?.75:1.1))})
 }else{
  stars.forEach(m=>{m.visible=false})
 }
 dust.visible=t>8.3&&t<22;dust.children.forEach((m,i)=>m.scale.setScalar(m.userData.s*step(t,8.3,8.5)*(1-step(t,BRUSHES[i%3]+i*.06,BRUSHES[i%3]+.22+i*.06))))
 const rise=a=>t<a?0:1-Math.exp(-6.5*(t-a))*cos((t-a)*12),grow=rise(8.75);place(man,V(-.6,-.5*(1-Math.min(1,grow)),-1.0).add(rest),euler(0,.32,.03*sin(t*1.4)*during(t,10,14)),V(2-Math.max(.4,grow),Math.max(.001,grow),2-Math.max(.4,grow)).multiplyScalar(.95));man.visible=grow>.01
 const pop=rise(9.2);place(sign,V(-.66,1.13*Math.min(1.08,pop),-1.3).add(rest),euler(0,.1,.07+.03*sin(t*2)),V(1,1,1).multiplyScalar(1.7));sign.visible=pop>.01
 // Particles
 const out=[],s=ride(t),moving=t<BRAKE?1:Math.max(0,1-(t-BRAKE)/1.2)
 if(moving>0)for(let i=0;i<150;i++){const life=.6,age=((t+i*.0173)%life),k=i%2?1:-1,side=V(H.z,0,-H.x),c=turn(ride(t-age)),pw=(.35+Math.abs(c)*1.2)*moving
  const p=side.clone().multiplyScalar(k*.12+(-c*1.3+(rnd(i)-.5)*1.1)*age*pw*1.5).addScaledVector(H,-.35-(s-ride(Math.max(0,t-age)))*.75);p.y=.02+age*(1.5+1.3*rnd(i+9))*pw*1.35-3*age*age;if(p.y>0)out.push([p,(.008+.018*rnd(i+4))*pw*(1-age/life)*1.4])}
 burst(90,11,t-8.2,1.1,V(-.12,.05,.1),V(0,1.1,.3),1.55,1.25,.032,out);burst(26,300,t-8.95,.7,V(-.2,.03,.3),V(0,.8,.3),.8,1,.02,out)
 BRUSHES.forEach((b,i)=>burst(16,400+i*40,t-b,.8,arm,V(-.1,.35,.5),.62,.8,.014,out))
 if(boy){
  burst(80,600,t-HIT,1.0,face0,V(-.75,.55,.6),1.5,1.05,.026,out);burst(30,800,t-28.5,.9,face0,V(-.1,.2,.4),.6,.7,.026,out)
 }
 burst(34,950,t-8.78,.8,V(-.6,.05,-.95),V(0,1,.2),1.1,1,.026,out)
 burst(18,900,t-18.35,.6,V(-.78,.04,-.14).add(rest),V(0,.8,.2),.7,1,.018,out)
 // Subtle snow-powder kick puffs right off planted heels during walking (Cocoa walk & Y-Fork walk, zero extra draw calls!)
 {const tbWalk=next.toBaseT(t)
  if((tbWalk>60.55&&tbWalk<61.85)||(tbWalk>97.5&&tbWalk<116.5)){
   for(const [idxA,act,pc] of [[0,girl,emPace],[1,boy,boyPace]]){
    if(!act)continue
    const stepIdx=Math.floor(pc(t)/.24),phase=(pc(t)/.24)-stepIdx
    const ageS=phase*.48
    if(ageS>=0&&ageS<.32){
     const footB=act.bones[stepIdx%2?'Sole_L':'Sole_R']
     if(footB){
      const fp=footB.getWorldPosition(V());fp.y=Math.max(.02,fp.y)
      burst(7,1200+idxA*300+stepIdx*17,ageS,.34,fp,V(0,.65,.15),.45,.85,.011,out)
     }
    }
   }
  }
 }
 LANDINGS.forEach((a,i)=>burst(16,1300+i*31,t-a,.45,V(girl.root.position.x,.03,girl.root.position.z+.05),V(0,.7,.25),.75,1.1,.015,out))
 kit.burst=(n,seed,age,life,at,dir,speed,spread,size)=>burst(n,seed,age,life,at,dir,speed,spread,size,out)
 kit.liveTime=clockTime
 kit.fwBounce.flash=0
 contact.poppers(t,girl,boy,aiOn,true)
 next.frame(t,kit)
 finishAiHands?.()
 // 3-Chain 240 Hz Verlet hair + scarf + 2nd-order body spring + 480 Hz terrain ski suspension + coherent 3D wind + foley audio
 const phys=physics.update({t,tb,animT:clockTime,girl,boy,scroll:s,heading:{x:H.x,y:H.z},turnVal:turn(s),override:director.state,sampleEmPose:emAt,sampleBoyPose:boy?boyAt:null,hairUnfurl})
 contact.poles(t,girl,P,aiOn,poles,blendTo)
 contact.lift(t,girl,aiOn,helmet,rest)
 contact.catchSnow(t,girl,aiOn,THROW)
 if(ball.visible){
  // Ease off the fingertips over the first few frames, then fly free.
  const u=Math.max(0,(t-THROW)/(HIT-THROW))
  const w=u*(1-.38*(1-u)**10)
  const p=release?release.lerp(impact,w):contact.ballAnchor(t,girl,aiOn)
  p.y+=.5*9.81*(HIT-THROW)**2*w*(1-w)
  const gripRotation=throwRotation||girl.bones.Hand_R.getWorldQuaternion(new T.Quaternion())
  place(ball,p,gripRotation.multiply(euler(Math.max(0,t-THROW)*6,0,0)),V(1,1,1).multiplyScalar((aiOn?.62:.92)*step(t,18.75,19.15)))
 }
 contact.poppers(t,girl,boy,aiOn,false)
 contact.pair(t,tb,girl,boy,aiOn)
 if(!aiOn)contact.hold(t,girl,boy,hands)
 updateSleeves(girl,boy)
 kit.updateFoley?.({t,tb,telemetry:phys.telemetry,emDist:emPace(t),boyDist:boyPace(t)})
 const nb=Math.min(BITS,out.length);for(let i=0;i<nb;i++){out[i][0].toArray(bitP,i*3);bitS[i]=out[i][1]}
 bitGeo.setDrawRange(0,nb);bitGeo.attributes.position.needsUpdate=bitGeo.attributes.aS.needsUpdate=true;bitMat.uniforms.uH.value=gl.domElement.height
 // Camera and set (480 Hz spring-damped camera suspension + non-destructive Director camera overrides)
 const c=through(t,camKeys),wide=Math.max(1,.5/camera.aspect),lookAtV=V(...c.l)
 // Ease out to keep his outside shoulder and her balancing hand
 // within the portrait frame during the wider support stance.
 const twoShot=step(t,13.38,14.84)*(1-step(t,16.43,17.96))
 lookAtV.x-=(aiOn ? .077 : .014)*twoShot
 camera.position.set(...c.p)
 camera.position.z+=(aiOn ? 1.97 : 2.65)*twoShot
 // Follow the turn into the stall just long enough to see the release.
 camera.position.x+=1.22*step(t,66.14,67.83)*(1-step(t,68.05,69.71))
 camera.position.sub(lookAtV).multiplyScalar(wide).add(lookAtV)
 camera.position.y+=.008*sin(t*.8);camera.up.set(sin(c.r[0]),cos(c.r[0]),0);camera.lookAt(lookAtV);camera.fov=c.f[0];camera.updateProjectionMatrix();camera.updateMatrixWorld()
 director.applyToCamera(camera,lookAtV,phys);camera.updateMatrixWorld()
 const b=through(t,boughKeys).b,look={time:clockTime,dusk:step(t,21.2,24.4),scroll:s,end:END,heading:{x:H.x,y:H.z},track:t<PART1?1-step(t,18,20)*.6:0,feet:0,frame:[0,4,8,12,16,20].map(i=>b.slice(i,i+4)),wind:phys.wind}
 if(t>PART1)next.look(t,look)
 director.applyToLook(look,kit.fwBounce.color,kit.fwBounce.flash)
 env.update(look)
 updatePlates(tb,t,END-s,Math.max(...[girl,boy].map(A=>A?A.root.position.distanceTo(camera.position):0)),look.fork||0)
 kit.updateAnimeLook?.(tb,{dusk:look.dusk,night:look.night,styleMode:look.styleMode,moodTint:director.state.moodTint,fwColor:look.fwColor,fwFlash:look.fwFlash})
 aiActors.finalize({girl,boy,ski,anh,physics,kit,t})
 // Boots on the ground sink 1.4 cm into the powder; nobody on skis, sitting or up on the hill is touched.
 for(const A of [girl,boy]){
  if(!A?.root||A.root.position.y>.28)continue
  const gap=Math.min(...['Sole_L','Sole_R'].map(n=>{const p=A.bones[n].getWorldPosition(V());return p.y-env.snow.base(p.x,p.z,t)}))
  const off=A===girl?P.off||0:0 // in the middle of a jump the soles belong in the air
  if(gap-off<.045){A.root.position.y-=gap-off+.014;A.root.updateMatrixWorld(true)}
 }
 env.snow.update({t,scroll:s,track:look.track,fork:look.fork||0,actors:[girl,boy]})
 post.render({girl,boy,dusk:look.dusk,night:look.night,styleMode:look.styleMode})
}

// ---- captions appear with the action
const LINES=[[.5,6.5,'Anh vẽ tặng em cả một mùa đông có tuyết.<br>Nào, chậm thôi em ơi!'],[9.4,13.5,'Tiếp đất thì… 1 điểm.<br>Còn nụ cười này, <b>100/100!</b>'],[19,22.6,'Đứng yên nào, anh phủi tuyết cho.<br>Ơ, tay kia em giấu gì đấy?'],[24.5,29.6,'Anh chỉ phủi một chút tuyết thôi mà…<br>Em ném anh cả cục luôn à?'],...next.lines]
let shown=-1
const says=createBubbles(frame),crown=V()
// Where the top of a head is on screen, for the bubble above it.
const headTop=hers=>{const A=hers?girl:boy;if(!A)return [0,0];A.bones.Head.getWorldPosition(crown);crown.y+=.52;crown.project(camera);return [(crown.x*.5+.5)*frame.clientWidth,(.5-crown.y*.5)*frame.clientHeight]}
function caption(t){says(t,headTop);const i=LINES.findIndex(([a,b])=>t>=a&&t<b);if(i===shown)return;shown=i;line.classList.toggle('on',i>=0);if(i>=0)line.innerHTML=LINES[i][2]}
let sharp=2 // drawn pixels per CSS pixel on phones; steps down while the phone cannot keep up
function size(){
 const w=frame.clientWidth,h=frame.clientHeight
 const rawDpr=Math.max(1,devicePixelRatio||1)
 const lowMem=isMob&&((navigator.deviceMemory||8)<=3)
 // 2x DPR + 4x Hardware MSAA delivers razor-smooth zero-jaggies edges at 2.25x faster mobile TBDR fill rate than 3x MSAA
 const maxDpr=isMob?Math.min(sharp,lowMem?1.75:2):2
 const maxPx=isMob?(lowMem?1_500_000:1_850_000):4_200_000
 const dpr=Math.min(rawDpr,maxDpr,Math.sqrt(maxPx/Math.max(1,w*h)))
 gl.setPixelRatio(dpr);gl.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();post.resize(w,h)
}
addEventListener('resize',size);size()
document.body.classList.add('ready')
window.story={part1:PART1,get cafeGroup(){return kit.cafe?.group},draw:t=>{draw(t);caption(t)},length:LENGTH,actors:{girl,boy},gl,camera,scene,physics,director,aiActors,post,snow,fork:env.snow.fork}
if(query.has('t')){story.draw(+query.get('t'));document.title='done'}
else if(!query.has('sheet')){
 let clock=0,liveTime=0,last=performance.now(),playing=false,started=false,ended=false,holding=false,buffering=false,wakeLock=null
 const ACTION_GATES=[
  {id:'cocoa',t:64.25,label:'☕ Nắm tay đi uống cacao nóng',sfx:'sparkle'},
  {id:'mtn2026',t:152.10,label:'✨ Nhìn lại hành trình 2026',sfx:'starChime'}
 ]
 let activeGate=null
 const doneGates=new Set()
 const actionBtn=document.querySelector('#actionbtn')
 const setActiveGate=g=>{
  activeGate=g
  frame.classList.toggle('awaiting-action',!!g)
  if(g){frame.dataset.gate=g.id;if(actionBtn)actionBtn.textContent=g.label}
  else delete frame.dataset.gate
 }
 const confirmGate=()=>{
  if(!activeGate)return
  const g=activeGate
  doneGates.add(g.id);setActiveGate(null)
  window.__playGiftSfx?.(g.sfx,.95)
  holdWake()
 }
 actionBtn?.addEventListener('click',e=>{e.stopPropagation();confirmGate()})
 const veil=document.querySelector('#veil')
 const holdWake=async()=>{try{if('wakeLock'in navigator&&!wakeLock)wakeLock=await navigator.wakeLock.request('screen')}catch{}}
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&started&&playing){wakeLock=null;holdWake()}})
 const syncFinaleUI=()=>{
  const showFinale=started&&(ended||clock>=LENGTH-7)
  finaleBar?.classList.toggle('on',showFinale)
  frame.classList.toggle('finale-actions',showFinale)
 }
 const togglePause=()=>{if(!started||ended)return;playing=!playing;if(!playing){holding=false;frame.classList.remove('holding')}frame.classList.toggle('paused',!playing)}
 window.__toggleStoryPause=togglePause

 // Chapter menu popover controls
 const chapItems=[...(chapMenu?.querySelectorAll('button[data-t]')||[])]
 const chapTimes=chapItems.map(b=>+b.dataset.t)
 const highlightChapter=()=>{
  let active=0
  for(let i=0;i<chapTimes.length;i++)if(clock>=chapTimes[i]-.2)active=i
  chapItems.forEach((b,i)=>b.classList.toggle('active',i===active))
 }
 const closeMenu=()=>{chapMenu?.classList.remove('open');chapBtn?.setAttribute('aria-expanded','false')}
 const toggleMenu=()=>{
  if(!chapMenu)return
  const open=!chapMenu.classList.contains('open')
  if(open)highlightChapter()
  chapMenu.classList.toggle('open',open)
  chapBtn?.setAttribute('aria-expanded',String(open))
 }
 chapBtn?.addEventListener('click',e=>{e.stopPropagation();toggleMenu()})

 let openingGift=false
 const playEnvelopeTap=()=>{
  if(!envCard)return
  envCard.classList.remove('letter-tap');void envCard.offsetWidth;envCard.classList.add('letter-tap')
 }
 const startGift=()=>{
  if(started||openingGift)return
  playEnvelopeTap()
  if(isTimeLocked){shakeLocked();return}
  openingGift=true
  setTimeout(()=>{
   if(started)return
   openingGift=false;started=true;playing=true;ended=false;holding=false;doneGates.clear();setActiveGate(null);clock=0;liveTime=0;last=performance.now()
   window.__startGiftAudio?.()
   holdWake()
   gate?.classList.add('hide')
   chapBtn?.classList.add('on')
   syncFinaleUI()
  },620)
 }

 let jumpSeq=0,setsReady=false,jumping=false // jumping: the film rests under the loading badge until the chosen scene is there
 const jumpTo=async targetT=>{
  const seq=++jumpSeq
  closeMenu()
  if(!started)startGift()
  if(targetT>=8&&!stage2Ready&&stage2Promise){
   jumping=buffering=true;frame.classList.add('buffering')
   try{await stage2Promise}catch{}
   if(seq!==jumpSeq)return
   jumping=buffering=false;frame.classList.remove('buffering')
   if(!stage2Ready)return
  }
  // The pictures of the stall and the hill arrive last. Wait for them too, but never longer than 12 s.
  if(targetT>=8&&!setsReady){
   jumping=buffering=true;frame.classList.add('buffering')
   await Promise.race([Promise.allSettled([plates.ready(),valley.ready,forkSet.ready,next.ready()]),new Promise(r=>setTimeout(r,12000))])
   if(seq!==jumpSeq)return
   setsReady=true
  }
  jumping=buffering=false;frame.classList.remove('buffering')
  clock=Math.max(0,Math.min(LENGTH,targetT))
  ended=clock>=LENGTH
  doneGates.clear();for(const g of ACTION_GATES)if(clock>=g.t+.15)doneGates.add(g.id)
  setActiveGate(null)
  holding=false;playing=true;shown=-1
  frame.classList.remove('paused','holding')
  syncFinaleUI()
  window.__seekGiftAudio?.(clock)
  holdWake()
 }
 chapItems.forEach(b=>b.addEventListener('click',e=>{e.stopPropagation();jumpTo(+b.dataset.t)}))

 // Instagram Story / TikTok style Hold-to-Pause: press & hold (>=220ms without dragging) freezes story & captions while snow/music stay softly alive!
 let holdTimer=null,holdX=0,holdY=0,holdId=null
 const endHold=()=>{
  if(holdTimer){clearTimeout(holdTimer);holdTimer=null}
  holdId=null
  if(holding){
   holding=false
   frame.classList.remove('holding')
   frame.dataset.lastHoldEnd=String(performance.now())
  }
 }
 // First quick tap on canvas hides #hint permanently. A story action waits for its own button, never for a tap elsewhere.
 let tapId=null,tapT=0,tapX=0,tapY=0
 canvas.addEventListener('pointerdown',e=>{if(!started||e.button>0)return;tapId=e.pointerId;tapT=performance.now();tapX=e.clientX;tapY=e.clientY})
 canvas.addEventListener('pointerup',e=>{if(tapId!==e.pointerId)return;tapId=null;if(performance.now()-tapT<260&&Math.hypot(e.clientX-tapX,e.clientY-tapY)<16){if(!activeGate)hintEl?.classList.add('dismissed')}})
 canvas.addEventListener('pointercancel',()=>{tapId=null})

 frame.addEventListener('contextmenu',e=>e.preventDefault())
 frame.addEventListener('pointerdown',e=>{
  if(chapMenu?.classList.contains('open')&&!e.target?.closest?.('#chapmenu,#chapbtn'))closeMenu()
  if(!started||!playing||ended||activeGate||e.button>0||e.onCharacter||e.target?.closest?.('button,#gate,#chapmenu'))return
  endHold()
  holdId=e.pointerId;holdX=e.clientX;holdY=e.clientY
  holdTimer=setTimeout(()=>{
   holdTimer=null
   if(started&&playing&&!ended&&!activeGate){holding=true;frame.classList.add('holding')}
  },220)
 })
 frame.addEventListener('pointermove',e=>{
  if(holdId===null||e.pointerId!==holdId)return
  if(!holding&&Math.hypot(e.clientX-holdX,e.clientY-holdY)>16){
   if(holdTimer){clearTimeout(holdTimer);holdTimer=null}
   holdId=null
  }
 })
 addEventListener('pointerup',e=>{if(holdId!==null&&e.pointerId===holdId)endHold()})
 addEventListener('pointercancel',endHold)
 addEventListener('blur',endHold)

 // ---- Countdown Lock until 00:00 · 31.12.2026 (UTC+7); use ?preview=1 to preview early or ?demo=5 to test live unlock!
 const TARGET_UNLOCK_MS=new Date('2026-12-31T00:00:00+07:00').getTime()
 const PREVIEW_BYPASS=query.get('preview')==='1'||headless
 const DEMO_SEC=Number(query.get('demo'))
 const UNLOCK_MS=PREVIEW_BYPASS?0:(Number.isFinite(DEMO_SEC)&&DEMO_SEC>0?Date.now()+Math.min(3600,DEMO_SEC)*1000:TARGET_UNLOCK_MS)
 const cdPanel=document.querySelector('#cdpanel'),cdLbl=document.querySelector('#cdlbl'),gnote=document.querySelector('#gnote'),envCard=document.querySelector('.env-render-card')||document.querySelector('.envelope')
 const cdD=document.querySelector('#cdd'),cdH=document.querySelector('#cdh'),cdM=document.querySelector('#cdm'),cdS=document.querySelector('#cds')
 const WHISPERS=[
  'Chưa tới ngày cuối năm đâu Linh ơi… Mình đợi thêm chút nữa nhé ♥',
  'Niêm phong sẽ mở vào đúng 00:00 ngày 31.12.2026 nhé ✦',
  'Món quà của Tú vẫn ở đây, chờ em đến ngày cuối 2026 ♥'
 ]
 let isTimeLocked=!PREVIEW_BYPASS&&Date.now()<UNLOCK_MS,whisperI=0,whisperT=null,cdTimer=null
 const pad2=n=>String(Math.max(0,Math.floor(n))).padStart(2,'0')
 const shakeLocked=()=>{
  for(const el of [envCard,gbtn]){if(!el)continue;el.classList.remove('shake');void el.offsetWidth;el.classList.add('shake')}
  if(gnote){
   gnote.classList.add('whisper');gnote.textContent=WHISPERS[whisperI++%WHISPERS.length]
   clearTimeout(whisperT)
   whisperT=setTimeout(()=>{if(isTimeLocked&&gnote){gnote.classList.remove('whisper');gnote.textContent='Đeo tai nghe nhé. Mình hẹn nhau ở ngày cuối cùng của 2026.'}},3200)
  }
 }
 const tickCountdown=()=>{
  const rem=Math.max(0,UNLOCK_MS-Date.now()),was=isTimeLocked
  isTimeLocked=!PREVIEW_BYPASS&&rem>0
  if(isTimeLocked){
   const s=Math.ceil(rem/1000)
   if(cdD)cdD.textContent=pad2(s/86400);if(cdH)cdH.textContent=pad2((s%86400)/3600)
   if(cdM)cdM.textContent=pad2((s%3600)/60);if(cdS)cdS.textContent=pad2(s%60)
   cdPanel?.classList.remove('hidden');cdPanel?.classList.toggle('imminent',s<=10)
   gate?.classList.add('locked')
   if(gbtn)gbtn.textContent='🔒 Hẹn Linh 00:00 · 31.12.2026'
  }else{
   if(cdTimer){clearInterval(cdTimer);cdTimer=null}
   gate?.classList.remove('locked')
   if(gbtn)gbtn.textContent='Mở thư cùng anh ♥'
   if(was){
    if(cdD)cdD.textContent='00';if(cdH)cdH.textContent='00';if(cdM)cdM.textContent='00';if(cdS)cdS.textContent='00'
    cdPanel?.classList.add('imminent')
    if(cdLbl)cdLbl.textContent='✦ Ngày cuối 2026 · Đã mở niêm phong ✦'
    if(gnote){gnote.classList.add('whisper');gnote.textContent='Đến giờ rồi! Chạm vào phong thư để mở món quà của Tú nhé ♥'}
    window.__playGiftSfx?.('sparkle',1)
   }else{
    cdPanel?.classList.add('hidden')
   }
  }
 }
 tickCountdown()
 if(isTimeLocked){
  if(gnote)gnote.textContent='Đeo tai nghe nhé. Mình hẹn nhau ở ngày cuối cùng của 2026.'
  cdTimer=setInterval(tickCountdown,250)
 }

 if(gfill)gfill.style.width='100%'
 if(gstat)gstat.textContent=isTimeLocked?'Thư đã niêm phong sẵn sàng ✨':'Thư đã sẵn sàng ✨'
 gate?.classList.add('ready')
 gbtn?.addEventListener('click',e=>{e.stopPropagation();startGift()})
 envCard?.addEventListener('click',e=>{e.stopPropagation();startGift()})
 envCard?.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();startGift()}})
 replayBtn?.addEventListener('click',e=>{
  e.stopPropagation();closeMenu()
  ended=false;holding=false;doneGates.clear();setActiveGate(null);clock=0;liveTime=0;playing=true;shown=-1
  frame.classList.remove('paused','holding')
  syncFinaleUI()
  window.__restartGiftAudio?.()
  holdWake()
 })
 rewishBtn?.addEventListener('click',e=>{e.stopPropagation();jumpTo(184.0)})

 addEventListener('keydown',e=>{
  if((e.key===' '||e.key==='Enter')&&e.target?.closest?.('button'))return // a focused button answers the key itself
  if(e.key==='Escape'&&chapMenu?.classList.contains('open')){closeMenu();e.preventDefault();return}
  if(!started&&(e.key===' '||e.key==='Enter')){startGift();e.preventDefault();return}
  if(activeGate&&(e.key===' '||e.key==='Enter')){confirmGate();e.preventDefault();return}
  if(e.key===' '){togglePause();e.preventDefault()}
  if(e.key==='ArrowRight'){
   if(activeGate){confirmGate();e.preventDefault();return}
   const cap=stage2Ready?LENGTH:7.95
   ended=false;clock=Math.min(cap,clock+2);for(const g of ACTION_GATES)if(clock>=g.t+.15)doneGates.add(g.id);shown=-1;syncFinaleUI();window.__seekGiftAudio?.(clock)
  }
  if(e.key==='ArrowLeft'){
   setActiveGate(null)
   ended=false;clock=Math.max(0,clock-2);for(const g of ACTION_GATES)if(clock<g.t-.5)doneGates.delete(g.id);shown=-1;syncFinaleUI();window.__seekGiftAudio?.(clock)
  }
 })
 // Bind Director Studio live controls (hidden in default gift; opens via ?studio=1 or Shift+D)
 director.bind({
  getClock:()=>clock,
  setClock:tNew=>{jumpTo(tNew)},
  togglePause,
  isPaused:()=>!playing,
  getLength:()=>LENGTH,
  getTelemetry:()=>physics.telemetry,
  getRenderInfo:()=>gl.info.render,
  redraw:()=>{if(!started){draw(0,liveTime);return}draw(clock,(ended||holding||buffering||activeGate||!playing)?liveTime:clock);caption(clock)}
 })
 // Render first frame smoothly behind the gate so GPU shaders warm up before tap!
 story.draw(0)
 // Phones draw a steady 30 pictures a second: at full speed they heat up within seconds and then fall to 12.
 let seen=0,frames=0
 gl.setAnimationLoop(now=>{
  if(isMob&&now-last<29)return
  const dtStep=(now-last)/1000;last=now
  // The film follows the real clock, so it stays with the music on a slow phone; only a long gap (loading, hidden tab) is cut.
  const dtRaw=dtStep>.25?.05:dtStep
  if(isMob&&started&&playing&&!buffering&&dtStep<=.25){
   seen+=dtStep;frames++
   if(seen>1.5){if(seen/frames>.0385&&sharp>1.5){sharp-=.25;size()}seen=frames=0}
  }
  if(!started){veil.style.opacity='0';director.tickHUD(0);return}
  const dt=dtRaw*(director.state.timeScale||1)
  if(playing){
   liveTime+=dtRaw
   if(!ended&&!holding&&!activeGate){
    // Softly hold clock before Anh (8.0s) or LongHair (17.0s) if Stage 2 is still downloading on ultra-slow 3G
    const needBoy=clock>=7.95&&(!boyReady||!stage2Ready)
    const needHair=clock>=16.95&&!hairReady
    const waitS2=needBoy||needHair||jumping
    if(waitS2!==buffering){buffering=waitS2;frame.classList.toggle('buffering',buffering)}
    if(!waitS2){
     const prevClock=clock
     clock+=dt
     if(!boyReady||!stage2Ready)clock=Math.min(clock,7.95)
     else if(!hairReady)clock=Math.min(clock,16.95)
     for(const g of ACTION_GATES){
      if(!doneGates.has(g.id)&&prevClock<=g.t&&clock>=g.t){
       clock=g.t;setActiveGate(g);endHold();break
      }
     }
     if(clock>=LENGTH){clock=LENGTH;ended=true;endHold()}
    }
    syncFinaleUI()
   }
  }
  veil.style.opacity=1-step(clock,0,.7)
  draw(clock,(ended||holding||buffering||activeGate||!playing)?liveTime:clock)
  caption(clock)
  bar.style.transform=`scaleX(${clock/LENGTH})`
  director.tickHUD(clock)
 })
}
