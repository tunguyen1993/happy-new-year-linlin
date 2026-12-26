// "CaCao Nóng 2027", the snow-roofed cocoa stall of scenes 9 to 12, with its mugs, toy train and the "2026 → 2027" card.
import * as T from 'three'
import {find} from './rig.mjs'
import SHAPE from './cafe-shape.mjs?v=2027v11'

export const CAFE_X=-3.4,CAFE_Z=.30
const V=(...a)=>new T.Vector3(...a),sin=Math.sin,cos=Math.cos,PI=Math.PI
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x))
const ss=(t,a,b)=>{const x=clamp((t-a)/(b-a));return x*x*(3-2*x)}
const hash=i=>{const s=sin(i*127.1+3.7)*43758.5453;return s-Math.floor(s)}

// Textured vintage parchment note ("2026 → 2027") with warm paper fiber grain & delicate handwritten ink flourish
function makeNoteTex(){
 const c=document.createElement('canvas');c.width=512;c.height=240
 const x=c.getContext('2d')
 const g=x.createLinearGradient(0,0,512,240)
 g.addColorStop(0,'#fff8e4');g.addColorStop(.55,'#f7e7c2');g.addColorStop(1,'#ebd2a0')
 x.fillStyle=g;x.fillRect(0,0,512,240)
 // Subtle handmade paper fibers
 x.fillStyle='rgba(145,105,60,.06)'
 for(let i=0;i<60;i++)x.fillRect(hash(i*13)*512,hash(i*29)*240,12+hash(i*7)*26,1.5)
 // Delicate sepia double border + corner stars
 x.strokeStyle='#b9925a';x.lineWidth=5;x.strokeRect(12,12,488,216)
 x.strokeStyle='rgba(185,146,90,.45)';x.lineWidth=2;x.strokeRect(21,21,470,198)
 x.fillStyle='#4a2814';x.textAlign='center';x.textBaseline='middle'
 x.font='800 68px "Arial Rounded MT Bold","Be Vietnam Pro",sans-serif'
 x.fillText('2026 → 2027',256,124)
 // Tiny delicate gold-brown sparkles flanking the years
 x.fillStyle='#c98e3b';x.font='700 26px sans-serif'
 x.fillText('✦',48,122);x.fillText('✦',464,122)
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex
}

function makeSteamTex(){
 const c=document.createElement('canvas');c.width=c.height=64
 const x=c.getContext('2d'),g=x.createRadialGradient(32,32,2,32,32,30)
 g.addColorStop(0,'rgba(255,250,240,.52)');g.addColorStop(.55,'rgba(255,245,230,.20)');g.addColorStop(1,'rgba(255,245,230,0)')
 x.fillStyle=g;x.fillRect(0,0,64,64);return new T.CanvasTexture(c)
}

// ---- Detailed Vintage Christmas Toy Steam Locomotive (brass dome, headlamp, cowcatcher, red cab windows, spoked wheels & tender!)
function makeToyTrain(steamTex){
 const g=new T.Group()
 const red=new T.MeshStandardMaterial({color:'#c2332c',roughness:.40})
 const redDark=new T.MeshStandardMaterial({color:'#8b1f1c',roughness:.52})
 const iron=new T.MeshStandardMaterial({color:'#232630',roughness:.46,metalness:.25})
 const brass=new T.MeshStandardMaterial({color:'#f0c258',roughness:.28,metalness:.65})
 const winGlow=new T.MeshBasicMaterial({color:'#ffeeb8',toneMapped:false})

 // Chassis frame + front slanted cowcatcher grille
 const chassis=new T.Mesh(new T.BoxGeometry(.29,.022,.096),iron);chassis.position.set(.02,.028,0);g.add(chassis)
 const cow=new T.Mesh(new T.ConeGeometry(.052,.065,4),redDark);cow.rotation.set(0,PI/4,-PI/2);cow.position.set(.185,.028,0);g.add(cow)
 // Main cylindrical boiler + brass rings + brass steam dome + flared chimney stack
 const boiler=new T.Mesh(new T.CylinderGeometry(.044,.044,.165,14),red);boiler.rotation.z=PI/2;boiler.position.set(.055,.074,0);g.add(boiler)
 const frontCap=new T.Mesh(new T.CylinderGeometry(.045,.045,.038,14),iron);frontCap.rotation.z=PI/2;frontCap.position.set(.138,.074,0);g.add(frontCap)
 for(const bx of [.01,.065,.118]){
  const ring=new T.Mesh(new T.CylinderGeometry(.047,.047,.010,14),brass);ring.rotation.z=PI/2;ring.position.set(bx,.074,0);g.add(ring)
 }
 const dome=new T.Mesh(new T.SphereGeometry(.024,10,10),brass);dome.scale.set(1,1.25,1);dome.position.set(.042,.122,0);g.add(dome)
 const stack=new T.Mesh(new T.CylinderGeometry(.025,.014,.068,10),iron);stack.position.set(.126,.138,0);g.add(stack)
 const stackRim=new T.Mesh(new T.TorusGeometry(.024,.005,6,12),brass);stackRim.rotation.x=PI/2;stackRim.position.set(.126,.170,0);g.add(stackRim)
 // Warm glowing brass front headlamp
 const lampCase=new T.Mesh(new T.CylinderGeometry(.016,.016,.024,10),brass);lampCase.rotation.z=PI/2;lampCase.position.set(.162,.088,0);g.add(lampCase)
 const lampBulb=new T.Mesh(new T.SphereGeometry(.014,8,8),winGlow);lampBulb.position.set(.174,.088,0);g.add(lampBulb)
 // Cozy wooden-trimmed red engineer cab with glowing side window & arched overhang roof!
 const cab=new T.Mesh(new T.BoxGeometry(.105,.128,.102),red);cab.position.set(-.068,.094,0);g.add(cab)
 const cabTrim=new T.Mesh(new T.BoxGeometry(.108,.014,.106),brass);cabTrim.position.set(-.068,.082,0);g.add(cabTrim)
 for(const wz of [-.052,.052]){
  const win=new T.Mesh(new T.PlaneGeometry(.052,.042),winGlow);win.position.set(-.068,.116,wz);if(wz<0)win.rotation.y=PI;g.add(win)
 }
 const cabRoof=new T.Mesh(new T.BoxGeometry(.124,.018,.118),iron);cabRoof.position.set(-.068,.164,0);g.add(cabRoof)
 // Brass-rimmed wheels + connecting steel side rod!
 for(const [wx,rad] of [[-.085,.028],[-.020,.028],[.052,.024],[.118,.020]])for(const wz of [-.052,.052]){
  const wh=new T.Mesh(new T.CylinderGeometry(rad,rad,.012,12),redDark);wh.rotation.x=PI/2;wh.position.set(wx,rad,wz);g.add(wh)
  const hub=new T.Mesh(new T.CylinderGeometry(rad*.46,rad*.46,.015,10),brass);hub.rotation.x=PI/2;hub.position.set(wx,rad,wz);g.add(hub)
 }
 for(const wz of [-.058,.058]){
  const rod=new T.Mesh(new T.BoxGeometry(.16,.008,.005),brass);rod.position.set(-.018,.028,wz);g.add(rod)
 }
 // Soft puffing steam rising from chimney
 const puff=new T.Sprite(new T.SpriteMaterial({map:steamTex,transparent:true,opacity:.55,depthWrite:false}))
 puff.position.set(.126,.22,0);puff.scale.set(.15,.15,1);g.add(puff)
 g.userData.puff=puff
 return g
}

// ---- The stall. Its surfaces are the cocoa painting, cut into parts (plate-tools/cocoa_parts.py) and laid on real geometry:
// timber front, counter box, posts with thickness, a rounded roof of snow with depth behind it, a lantern that sways, two wreaths,
// and a rear window that looks out on the painted valley. HERO is the camera the painting was made for, so from there it reads as painted,
// and from anywhere else the parts slide over each other and the two of them walk in and out behind real wood.
const TAN=Math.tan(PI/15)*1.045,HERO=(()=>{ // 24 degree lens, 1.045 = spare picture around the frame (same numbers as scene-plates.mjs)
 const aim=V(0,1.47,0),eye=V(0,1.36,7.02-CAFE_Z).sub(aim).multiplyScalar(1.082).add(aim),dir=aim.sub(eye).normalize(),right=V(1,0,0);return {eye,dir,right,up:right.clone().cross(dir)}
})()
const TOP=.658,WALL=.42,OPEN=.39,SILL=.797 // counter height, depth of the front wall, and the painting's own window top and window sill
// Stall-space point seen at (u,v) of the painting, at depth z.
const at=(u,v,z)=>{const d=HERO.dir.clone().addScaledVector(HERO.right,(u-.5)*2*TAN*9/16).addScaledVector(HERO.up,(.5-v)*2*TAN);return d.multiplyScalar((z-HERO.eye.z)/d.z).add(HERO.eye)}
const vAt=(y,z)=>{let a=0,b=1.2;for(let i=0;i<30;i++){const m=(a+b)/2;at(.5,m,z).y>y?a=m:b=m}return a}
const SILL_AT=vAt(TOP,.48),squeeze=v=>v<=OPEN?v:OPEN+(v-OPEN)*(SILL_AT-OPEN)/(SILL-OPEN) // the real counter is a little higher than the painted one

// Grid over parameter lists; put(a,b) returns [point,texture u,texture v (down)].
function sheet(as,bs,put,mat){
 const pos=[],uv=[],idx=[],n=as.length
 bs.forEach((b,j)=>as.forEach((a,i)=>{const [p,s,t]=put(a,b);pos.push(p.x,p.y,p.z);uv.push(s,1-t);if(i&&j){const k=j*n+i;idx.push(k-n-1,k-1,k-n,k-n,k-1,k)}}))
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals()
 const m=new T.Mesh(g,mat);m.userData.noAO=!!mat.transparent;return m // cut-outs would close their own holes in the contact-shadow pass
}
const span=(a,b,n)=>Array.from({length:n+1},(_,i)=>a+(b-a)*i/n)

function buildStall(group,glowTex,gl,isMob=false){
 const loader=new T.TextureLoader(),files=[]
 const load=(file,...mats)=>files.push(loader.loadAsync('./backdrops/'+file).then(x=>{x.colorSpace=T.SRGBColorSpace;x.anisotropy=8;for(const m of mats){if(m.uniforms)m.uniforms.map.value=x;else m.map=x;m.needsUpdate=true}try{gl?.initTexture?.(x)}catch{}return x}).catch(e=>console.warn('cafe',file,e)))
 const paint=o=>new T.MeshBasicMaterial({toneMapped:false,fog:false,side:T.DoubleSide,...o})
 // Cut-outs keep soft edges, write depth where they are solid, and leave the canvas alpha alone.
 const cutout=o=>paint({transparent:true,alphaTest:.02,blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,...o})
 const wood=paint(),front=cutout(),parts=cutout(),glowing=cutout()
 load('cafe-front.webp',wood,front);load('cafe-parts.webp',parts,glowing)
 const add=(m,order=0)=>{m.renderOrder=order;group.add(m);return m}

 // Front wall: posts and beam stand forward of the boards, the jambs step back.
 const us=[.013,.0915,.0945,.110,.1275,...span(.16,.84,14),.8725,.890,.9055,.9085,.985],vs=[...span(.095,.300,8),.3045,.3085,.340,.3465,.350,.385,...span(.42,SILL,8)]
 const post=u=>u<.093||u>.907,depth=(u,v)=>v>.3425?(post(u)?.48:v<.42?.41:.38):v>.3065?.50:WALL
 add(sheet(us,vs,(u,v)=>[at(u,squeeze(v),depth(u,v)),u,v],front),2)
 // Below the counter: boards, with the hanging sign in front of them.
 const lowV=v=>.590-(v-.857)*3.43,low=(u0,u1,v0,v1,z)=>sheet([u0,u1],[v0,v1],(u,v)=>{const p=at(u,.9,z);p.y=lowV(v);return [p,u,v]},wood)
 add(low(0,1,.857,1.05,.50));add(low(.176,.829,.8755,.998,.535))
 // Counter: a real board. Its top and its edge take the painted top and the painted edge.
 const cx=.955,cu=x=>.5+x/(2*cx),counter=new T.Group();counter.name='CafeCounter';group.add(counter)
 counter.add(sheet(span(-cx,cx,6),[.06,.68],(x,z)=>[V(x,TOP,z),cu(x),z<.1?.7935:.8315],wood),sheet([-cx,cx],[TOP,.584],(x,y)=>[V(x,y,.68),cu(x),y===TOP?.8325:.8565],wood))
 for(const s of [-1,1])counter.add(sheet([.06,.68],[TOP,.584],(z,y)=>[V(s*cx,y,z),.3+z*.3,y===TOP?.834:.855],wood))
 const catcher=new T.Mesh(new T.PlaneGeometry(cx*2,.62).rotateX(-PI/2),new T.ShadowMaterial({color:'#1c0d05',opacity:.42}));catcher.position.set(0,TOP+.0015,.37);catcher.receiveShadow=true;catcher.userData.noAO=true;add(catcher,1)

 // Thickness: posts, rear posts, the closed left wall, rafters. All cut from the same boards.
 const board=(x0,z0,x1,z1,y0,y1,u0,u1,v0=.42,v1=.78)=>add(sheet([0,1],[0,1],(a,b)=>[V(x0+(x1-x0)*a,y1+(y0-y1)*b,z0+(z1-z0)*a),u0+(u1-u0)*a,v0+(v1-v0)*b],wood))
 for(const s of [-1,1]){
  const xo=s*at(.985,.6,.48).x,xi=s*at(.907,.6,.48).x,u=s<0?.03:.93
  board(xo,.475,xi,.475,TOP,2.0,u,u+.05) // solid behind the painted front, so nobody's contact shadow prints through
  board(xo,.48,xo,.34,0,2.02,u,u+.05);board(xi,.48,xi,.30,TOP,2.0,u+.05,u+.02);board(xo,.34,xi,.34,0,2.0,u,u+.05)
  const r=s*.88;board(r,-.46,r,-.58,0,2.2,u,u+.05);board(r-s*.1,-.46,r,-.46,0,2.0,u,u+.05);board(r-s*.1,-.46,r-s*.1,-.58,0,2.0,u+.05,u)
  board(xo,.45,r,-.58,1.92,2.24,.01,.09,.42,.60)
 }
 board(-.75,.405,.75,.405,at(.5,.384,.405).y,at(.5,.312,.405).y,.10,.90,.312,.384)
 for(let i=0;i<7;i++){const z=.34-i*.13;board(-.87,z,-.87,z-.13,0,2.0,i%2?.075:.02,i%2?.02:.075)}

 // Rear window: a portal. Every point looks through to a picture standing well behind the stall, so it is the same valley from the first step in to the last step out.
 const view=new T.ShaderMaterial({uniforms:{map:{value:null},eye:{value:V(CAFE_X,0,CAFE_Z).add(HERO.eye)},range:{value:new T.Vector4(...SHAPE.view)}},side:T.DoubleSide,toneMapped:false,
  vertexShader:`varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`uniform sampler2D map;uniform vec3 eye;uniform vec4 range;varying vec3 vW;
   vec2 hit(vec3 e){vec3 d=vW-e;return e.xy+d.xy*((-9.-e.z)/d.z);}
   void main(){
    vec2 h=hit(eye),p=h+(hit(cameraPosition)-h)*vec2(.30,.12);
    vec2 s=(p-eye.xy)/(eye.z+9.);                               // slope from the painting's own camera
    vec2 q=vec2(.5+s.x/${(2*TAN*9/16).toFixed(6)},.5-(s.y-${(HERO.dir.y/-HERO.dir.z).toFixed(6)})/${(2*TAN).toFixed(6)});
    q=(q-range.xy)/(range.zw-range.xy);q.x=1.-abs(1.-mod(q.x,2.));q.y=clamp(q.y,.004,.996);
    gl_FragColor=texture2D(map,vec2(q.x,1.-q.y));
    #include <colorspace_fragment>
   }`})
 load('cafe-view.webp',view)
 const win=new T.Mesh(new T.PlaneGeometry(1.70,1.62),view);win.position.set(0,1.31,-.56);win.userData.noAO=true;add(win)

 // Roof snow: pillow over the front edge following the painted outline, icicles hanging from it, and the blanket running back over the roof.
 const N=SHAPE.snow.length-1,E=SHAPE.edge,uOf=i=>E+(1-2*E)*i/N,[AW,AH]=SHAPE.size,[r0,r1]=SHAPE.roofV,rb=SHAPE.box.roof,cols=span(0,N,N)
 const Z0=.50,rows=[-.12,...span(0,1,12),2]
 const pillow=(i,k)=>{const [a,b]=SHAPE.snow[i],half=(b-a)/2,edge=Math.min(1,Math.min(i,N-i)/5),v=k===2?r1:a+(b-a)*clamp(k,-.12,1),c=k===2?1:clamp(k)*2-1;return [v,Z0+half*3.4*Math.sqrt(Math.max(0,1-c*c))*Math.sqrt(edge*(2-edge))]}
 add(sheet(cols,rows,(i,k)=>{const [v,z]=pillow(i,k);return [at(uOf(i),v,z),i/N*rb[2]/AW,((v-r0)/(r1-r0))*rb[3]/AH]},parts),6)
 const lit=new T.Color('#c9d7ee'),dim=new T.Color('#6f8fc0'),under=new T.Color('#2b190e'),col=[]
 const ring=i=>{const [a,b]=SHAPE.snow[i],m=(b-a);return [a+m*.10,a+m*.45,b-m*.10]}
 const back=sheet(cols,[0,1,2,3,4,5],(i,j)=>{const v=ring(i),e=Math.min(1,Math.min(i,N-i)/13),r=Math.sqrt(e*(2-e)),m=v[1],p=at(uOf(i),m+(v[j<3?2-j:j-3]-m)*(j<3?.35+.65*r:r),Z0);p.z=j<3?Z0:Z0-1.22*(.12+.88*r);const c=j===0||j===5?under:j===1||j===4?dim:lit;col.push(c.r,c.g,c.b);return [p,0,0]},paint({vertexColors:true}))
 back.geometry.setAttribute('color',new T.Float32BufferAttribute(col,3));back.castShadow=!isMob;add(back)

 // Lantern on its ring, and the wreaths, each rounded towards the camera.
 const piece=(key,mat,z,bulge,pivot,order)=>{const [u0,v0,u1,v1]=SHAPE[key],[x,y,w,h]=SHAPE.box[key],o=at(...pivot,z);const m=sheet(span(0,1,18),span(0,1,18),(a,b)=>[at(u0+(u1-u0)*a,v0+(v1-v0)*b,z+bulge(a*2-1,b*2-1)).sub(o),(x+a*w)/AW,(y+b*h)/AH],mat);m.position.copy(o);return add(m,order)}
 const lantern=piece('lant',glowing,.56,(x)=>.085*Math.sqrt(Math.max(0,1-(x/.82)**2)),[.501,.268],4)
 const ringy=(x,y)=>.045*Math.sqrt(Math.max(0,1-((Math.hypot(x*.98,(y-.08)*1.05)-.68)/.34)**2))
 piece('wl',parts,.525,ringy,[.185,.34],5);piece('wr',parts,.525,ringy,[.815,.34],5)

 // Light: a soft halo round the lantern and a slow twinkle on the painted bulbs.
 const spark=(size,color)=>new T.PointsMaterial({map:glowTex,size,color,transparent:true,opacity:.5,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false})
 const bulbs=[[.298,.3645],[.366,.3615],[.433,.3535],[.5675,.354],[.6345,.3615],[.702,.364],[.164,.354],[.107,.345],[.252,.3315],[.2345,.3025],[.19,.384],[.148,.383],[.836,.354],[.774,.345],[.888,.3315],[.863,.3025],[.826,.384],[.79,.383]]
 const twinkle=[0,1].map(k=>{const m=new T.Points(new T.BufferGeometry().setFromPoints(bulbs.filter((_,i)=>i%2===k).map(([u,v])=>at(u,v,.60))),spark(.11,'#ffd27a'));return add(m,7).material})
 const halo=new T.Sprite(new T.SpriteMaterial({map:glowTex,color:'#f0a848',transparent:true,opacity:.3,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}));halo.position.copy(at(.501,.36,.66));halo.scale.set(.95,.95,1);add(halo,7)

 return {lantern,halo,glowing,twinkle,ready:Promise.all(files)}
}

export function createCafe(kit,glowTex){
 const {scene,props,girl,boy,gl,isMob}=kit
 const steamTex=makeSteamTex();try{gl?.initTexture?.(steamTex)}catch{}
 const group=new T.Group();group.position.set(CAFE_X,0,CAFE_Z);group.visible=false;scene.add(group)
 const stall=buildStall(group,glowTex,gl,isMob)
 // Reuse pre-registered scene PointLights (constant NUM_POINT_LIGHTS=5 from Frame 0 -> eliminates the 2.7s mid-film shader recompile freeze!)
 const warmLight=kit.cafeLights?.warmLight||new T.PointLight('#fff0d8',0,5.6,1.5)
 const bounceLight=kit.cafeLights?.bounceLight||new T.PointLight('#ffddb0',0,3.0,1.6)
 if(!kit.cafeLights){warmLight.position.set(CAFE_X,1.64,CAFE_Z+.90);bounceLight.position.set(CAFE_X,.78,CAFE_Z+.88);scene.add(warmLight,bounceLight)}

 // Toy steam engine on the left end of the counter
 const train=makeToyTrain(steamTex);train.position.set(-.57,.658,.50);train.rotation.y=.28;train.scale.setScalar(.54);group.add(train);train.name='ToyTrain'


 // Props: Cup_Em, Cup_Anh, twin Foam mustaches, and textured "2026 → 2027" parchment card!
 const cupEm=find(props,'Cup_Em'),cupAnh=find(props,'Cup_Anh'),foamEm=find(props,'Foam'),origNote=find(props,'Note')
 origNote.visible=false
 const foamAnh=foamEm.clone();foamAnh.name='Foam_Anh'
 for(const o of [cupEm,cupAnh,foamEm,foamAnh]){
  o.traverse(m=>{if(m.isMesh){m.castShadow=!isMob;m.receiveShadow=true;m.frustumCulled=false}})
  o.visible=false
 }
 const msEm=find(girl.root,'MouthSocket'),msAnh=find(boy.root,'MouthSocket')
 msEm.add(foamEm);foamEm.position.set(0,.030,.017);foamEm.scale.setScalar(1.08)
 msAnh.add(foamAnh);foamAnh.position.set(0,.032,.019);foamAnh.scale.setScalar(1.12)
 scene.add(cupEm,cupAnh)

 const note=new T.Group()
 const noteTex=makeNoteTex();try{gl?.initTexture?.(noteTex)}catch{}
 const noteCard=new T.Mesh(new T.BoxGeometry(.36,.175,.006),new T.MeshStandardMaterial({color:'#f4e3bc',roughness:.85}))
 const noteFace=new T.Mesh(new T.PlaneGeometry(.345,.162),new T.MeshBasicMaterial({map:noteTex}))
 noteFace.position.z=.004;note.add(noteCard,noteFace)
 note.visible=false;scene.add(note)

 const steams=Array.from({length:8},(_,i)=>{
  const sp=new T.Sprite(new T.SpriteMaterial({map:steamTex,transparent:true,opacity:0,depthWrite:false}))
  sp.visible=false;scene.add(sp);return {sp,cup:i%2,ph:i*.85}
 })
 const clinkSp=new T.Sprite(new T.SpriteMaterial({map:glowTex,color:'#fff4b2',transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}))
 clinkSp.visible=false;scene.add(clinkSp)

 const gripEm=girl.bones.Grip_L,gripAnh=boy.bones.Grip_R
 const pEm=V(),pAnh=V(),E=(x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ'))

 function update(t){
  // Show stall only AFTER the 58.3..59.3 +X return orbit settles in front (fixes brown back-wall flash behind Em/Anh at 59.4-60.0s!)
  const vis=t>=59.35&&t<91.5
  group.visible=vis
  const lightFade=vis?ss(t,59.4,60.4)*(1-ss(t,88.8,91.0)):0
  warmLight.intensity=1.12*lightFade
  bounceLight.intensity=.58*lightFade
  if(vis){
   const f=.5+.3*sin(t*5.3)+.2*sin(t*8.9+1)
   stall.lantern.rotation.z=.022*sin(t*1.6);stall.glowing.color.setScalar(.96+.06*f);stall.halo.material.opacity=.13+.05*f
   stall.twinkle.forEach((m,k)=>{m.opacity=.30+.24*sin(t*2.1+k*PI)})
   train.userData.puff.position.y=.22+((t*.18)%1)*.15
   train.userData.puff.material.opacity=.48*(1-((t*.18)%1))
  }

  if(t<60.0||t>96.2){
   cupEm.visible=cupAnh.visible=foamEm.visible=foamAnh.visible=note.visible=clinkSp.visible=false
   steams.forEach(s=>{s.sp.visible=false})
   return
  }

  const counterEm=V(CAFE_X-.33,.744,CAFE_Z+.32),counterAnh=V(CAFE_X+.40,.744,CAFE_Z+.32)
  const clinkW=ss(t,63.0,63.85)*(1-ss(t,64.5,65.4))
  const sipW=ss(t,68.2,69.2)*(1-ss(t,70.9,71.8))
  const afterSip=ss(t,71.8,72.4)*(1-ss(t,77.6,78.2))
  const setDown=ss(t,78.2,79.4),rest=.744+.022*sin(PI*setDown) // never through the board while being put down

  // Both mugs wait on the counter and are picked up from there.
  const waiting=1-ss(t,61.7,62.35)
  const showEmCup=t>=60&&t<88.8
  cupEm.visible=showEmCup
  if(showEmCup){
   const sc=1-ss(t,88.2,88.8)
   gripEm.getWorldPosition(pEm)
   pEm.add(V(.075,.01,.04))
   const clinkP=V(CAFE_X-.078,.84,CAFE_Z+.26)
   const sipP=V(CAFE_X-.26,.855,CAFE_Z+.33)
   pEm.lerp(clinkP,clinkW).lerp(sipP,sipW).lerp(counterEm,Math.max(waiting,setDown))
   pEm.y-=.025*afterSip;if(setDown>0)pEm.y=Math.max(pEm.y,rest)
   cupEm.position.copy(pEm)
   cupEm.quaternion.copy(E(0,.25,-.16*clinkW-.14*sipW).slerp(E(0,.35,0),setDown))
   cupEm.scale.setScalar(Math.max(.001,sc*1.04))
  }

  const showAnhCup=t>=60&&t<95.8
  cupAnh.visible=showAnhCup
  if(showAnhCup){
   const sc=1-ss(t,95.0,95.8)
   gripAnh.getWorldPosition(pAnh)
   pAnh.add(V(-.075,.01,.04))
   const clinkP=V(CAFE_X+.078,.84,CAFE_Z+.26)
   const sipP=V(CAFE_X+.26,.895,CAFE_Z+.35)
   if(t<87.6){
    pAnh.lerp(clinkP,clinkW).lerp(sipP,sipW).lerp(counterAnh,Math.max(waiting,setDown))
    pAnh.y-=.025*afterSip;if(setDown>0)pAnh.y=Math.max(pAnh.y,rest)
    cupAnh.quaternion.copy(E(0,-.25,.16*clinkW+.14*sipW).slerp(E(0,-.35,0),setDown))
   }else{
    const heldOut=boy.bones.Chest.localToWorld(V(0,.02,.28))
    // He takes it with his right hand, then carries it in both.
    gripAnh.getWorldPosition(pAnh).add(V(.05,.02,.07).applyAxisAngle(V(0,1,0),boy.root.rotation.y))
    pAnh.lerp(heldOut,ss(t,88.4,88.9)).lerp(counterAnh,1-ss(t,87.6,87.85))
    cupAnh.quaternion.copy(E(0,-.3,0))
   }
   cupAnh.position.copy(pAnh)
   cupAnh.scale.setScalar(Math.max(.001,sc*1.04))
  }

  const foamVis=ss(t,70.9,71.3)*(1-ss(t,77.6,78.2))
  foamEm.visible=foamVis>.01;foamAnh.visible=foamVis>.01
  if(foamVis>.01){foamEm.scale.setScalar(1.08*foamVis);foamAnh.scale.setScalar(1.12*foamVis)}

  const noteVis=ss(t,79.3,79.9)*(1-ss(t,87.1,87.7))
  note.visible=noteVis>.01
  if(note.visible){
   note.position.set(CAFE_X,.692,CAFE_Z+.46)
   note.rotation.set(-.76,0,0)
   note.scale.setScalar(Math.max(.001,noteVis))
  }

  const ca=t-63.82
  clinkSp.visible=ca>0&&ca<.70
  if(clinkSp.visible){
   const u=ca/.70
   clinkSp.position.set(CAFE_X,.93,CAFE_Z+.32)
   clinkSp.scale.setScalar((.14+.24*u)*sin(PI*u))
   clinkSp.material.opacity=.75*sin(PI*u)
  }

  steams.forEach(s=>{
   const cup=s.cup?cupAnh:cupEm
   if(!cup.visible){s.sp.visible=false;return}
   const u=(t*.45+s.ph)%1
   s.sp.visible=true
   s.sp.position.set(cup.position.x+sin(t*2.4+s.ph*6)*.03,cup.position.y+.11+u*.24,cup.position.z)
   s.sp.scale.setScalar(.09+u*.14)
   s.sp.material.opacity=sin(PI*u)*.52
  })
 }

 return {group,update,cupEm,cupAnh,note,cocoaReady:stall.ready}
}
