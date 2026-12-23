// Modular outdoor set pieces for Scenes 7–8 (back-view horizon), Scene 13 (Snowman Honest Pause),
// Scenes 14–15 (Y-Fork + glowing streetlamps + sky lanterns), Scenes 16–17 (Mountain 2026 + 10 glowing stars + Flag2026),
// and Scene 18 (Grand Finale 2027 gifts + "YAY 2027!" sign). All pure functions of time t; hidden when t <= 34.
import * as T from 'three'
import {find} from './rig.mjs'
import {createMountainAct} from './set-mountain.mjs'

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
 const halo=new T.Sprite(new T.SpriteMaterial({map:glowTex,color:'#ffbe52',transparent:true,opacity:.72,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}))
 halo.position.set(0,h-.05,.02);halo.scale.set(1.05,1.05,1);g.add(halo)
 return g
}

function makeSkyLanternTex(){
 const c=document.createElement('canvas');c.width=96;c.height=120
 const x=c.getContext('2d')
 const h=x.createRadialGradient(48,62,4,48,62,46)
 h.addColorStop(0,'rgba(255,232,140,.92)');h.addColorStop(.45,'rgba(255,165,64,.35)');h.addColorStop(1,'rgba(255,130,40,0)')
 x.fillStyle=h;x.fillRect(0,0,96,120)
 x.beginPath();x.moveTo(33,34);x.quadraticCurveTo(48,26,63,34);x.quadraticCurveTo(68,58,58,82);x.lineTo(38,82);x.quadraticCurveTo(28,58,33,34);x.closePath()
 const b=x.createLinearGradient(48,28,48,84)
 b.addColorStop(0,'#ff9438');b.addColorStop(.55,'#ffd46a');b.addColorStop(1,'#fff9dc')
 x.fillStyle=b;x.fill()
 return new T.CanvasTexture(c)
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
 const backHorizon=new T.Group();backHorizon.visible=false;scene.add(backHorizon)
 const backSnow=new T.Mesh(new T.PlaneGeometry(75,55).rotateX(-PI/2),new T.MeshStandardMaterial({color:'#8ba3cc',roughness:.92}))
 backSnow.position.set(0,-.008,32);backHorizon.add(backSnow)
 // Crisp low alpine jagged mountain range at z=+38 (leaves upper 65% of starry sky wide open for Milky Way & fireworks!)
 const rGeo=new T.PlaneGeometry(60,4.2,120,14),rp=rGeo.attributes.position,rc=[]
 for(let i=0;i<rp.count;i++){
  const x=rp.getX(i),v=rp.getY(i)/4.2+.5
  const jag=1-Math.abs(sin(x*.26+.7))*.65
  const h=(.6+2.2*Math.abs(sin(x*.17+1.2))*jag+1.4*Math.abs(cos(x*.37-.5)))*v
  rp.setXYZ(i,x,h-.25,38-v*2.2)
  C('#354e7c').lerp(C('#9ebae2'),clamp((v-.38)*1.7)).toArray(rc,i*3)
 }
 rGeo.computeVertexNormals();rGeo.setAttribute('color',new T.Float32BufferAttribute(rc,3))
 backHorizon.add(new T.Mesh(rGeo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})))
 // Lush snowy lit pines framing +Z horizon well behind camera orbit radius (z >= 10.2 so camera at z=6..9 NEVER clips a tree!)
 for(const [x,z,s,lit] of [
  [-2.15,10.4,1.25,true],[2.15,10.6,1.22,true],
  [-3.45,13.0,1.38,true],[3.50,12.8,1.34,true],
  [-5.1,16.0,1.35,false],[5.0,16.5,1.38,false],
  [-1.2,18.5,.95,false],[1.3,19.2,.98,false],
  // Distant orbit backdrop pines on +X side (seen at 47.4 s when camera swings around -X looking +X!)
  [8.5,1.8,1.35,true],[9.8,-2.2,1.45,true],[9.2,5.8,1.32,true],[11.2,2.4,1.48,false],[10.4,-6.0,1.35,false]
 ]){
  const p=makeWorldPine(env,glowTex,x*13+z,lit);p.position.set(x,-.05,z);p.scale.setScalar(s);backHorizon.add(p)
 }

 // ---- B. Scene 13 Snowman Honest Pause ("Nói thẳng nhé! ♥" sign + cozy wooden hanging streetlamps framed neatly!)
 const honestGroup=new T.Group();honestGroup.visible=false;scene.add(honestGroup)
 for(const [x,z,s,rot] of [[-1.18,-2.05,1.0,0],[1.18,-2.05,1.0,PI],[-.72,-5.6,.78,0],[.72,-5.6,.78,PI]]){
  const lm=makeStreetLamp(glowTex,1.90,true);lm.position.set(x,0,z);lm.scale.setScalar(s);lm.rotation.y=rot;honestGroup.add(lm)
 }
 const honestSign=new T.Group()
 const hsBoard=new T.Mesh(new T.BoxGeometry(.38,.22,.022),new T.MeshStandardMaterial({color:'#8b5834',roughness:.8}))
 const hsFace=new T.Mesh(new T.PlaneGeometry(.35,.19),new T.MeshBasicMaterial({map:makeWoodSignTex('Nói thẳng','nhé! ♥')}))
 hsFace.position.z=.013;honestSign.add(hsBoard,hsFace)
 honestSign.position.set(0,.28,-1.04);honestGroup.add(honestSign)

 // ---- C. Scenes 14–15 Y-Fork Snowy Split Path (seamless foreground blend + unmistakably clear twin diverging glowing roads!)
 const yforkGroup=new T.Group();yforkGroup.visible=false;scene.add(yforkGroup)
 // Lush world pine sitting right on the snowbank island dividing left & right trails at z = -9.4!
 const divPine=makeWorldPine(env,glowTex,99,true);divPine.position.set(0,-.04,-9.4);divPine.scale.setScalar(1.18);yforkGroup.add(divPine)
 // Flanking pines framing the outer walls of the trunk & two diverging paths
 for(const [x,z,s] of [
  [-2.25,-4.6,1.06],[2.25,-4.6,1.06],
  [-2.60,-7.8,1.16],[2.60,-7.8,1.16],
  [-3.45,-11.4,1.24],[3.45,-11.4,1.24],
  [-1.08,-13.6,.92],[1.08,-13.6,.92]
 ]){
  const p=makeWorldPine(env,glowTex,x*7+z,false);p.position.set(x,-.05,z);p.scale.setScalar(s);yforkGroup.add(p)
 }
 // High-contrast Y-fork ground overlay: extends forward to z=+3.2 (ZERO foreground edge seam!) & curves twin roads cleanly INSIDE portrait phone width!
 const yPlaneGeo=new T.PlaneGeometry(16,22,88,104).rotateX(-PI/2)
 const yp=yPlaneGeo.attributes.position,yc=[]
 for(let i=0;i<yp.count;i++){
  const x=yp.getX(i),z=yp.getZ(i)-7.8 // covers z = +3.2 .. -18.8
  const split=clamp((-z-3.9)/9.6)
  const forkX=Math.pow(split,1.15)*2.38
  const dL=Math.abs(x+forkX),dR=Math.abs(x-forkX)
  const dMin=Math.min(dL,dR)
  // Subtle organic snow-edge drift wobble + gentle twin trodden snow ruts matching 14_yfork_aurora.jpg!
  const drift=.06*sin(z*1.35+x*1.8)+.03*cos(z*2.7-x*2.4)
  const roadW=.52-.12*split+drift
  const onRoad=Math.max(1-ss(dL,roadW*.52,roadW*1.28),1-ss(dR,roadW*.52,roadW*1.28))
  const rut=Math.exp(-Math.pow((dMin-.18)/.065,2))*onRoad*.18
  const foreFade=ss(-z,-1.8,.6)
  const bankH=(1-onRoad)*ss(-z,1.2,4.6)*.32*clamp(1-Math.abs(x)/7.2)*foreFade+.018*sin(z*1.7+x*2.1)*(1-onRoad)*foreFade
  yp.setXYZ(i,x,.004+.022*foreFade+bankH-rut*.02,z)
  const roadCol=C('#ffe8bd').lerp(C('#dce8f8'),.24+split*.34).lerp(C('#98b0d8'),rut)
  const bankCol=C('#4e699b').lerp(C('#7894c6'),.34*clamp(bankH*3.8))
  bankCol.lerp(roadCol,onRoad).toArray(yc,i*3)
 }
 yPlaneGeo.computeVertexNormals();yPlaneGeo.setAttribute('color',new T.Float32BufferAttribute(yc,3))
 const yGround=new T.Mesh(yPlaneGeo,new T.MeshLambertMaterial({vertexColors:true}))
 yforkGroup.add(yGround)

 // 8 clean slender vintage lamps tucked INSIDE portrait phone margins lining the trunk & twin diverging paths!
 for(const [x,z,rot,sc] of [
  [-1.28,-4.2,0,.92],[1.28,-4.2,PI,.92],
  [-1.62,-7.2,0,.86],[1.62,-7.2,PI,.86],
  [-2.18,-10.4,0,.78],[2.18,-10.4,PI,.78],
  [-2.75,-13.4,0,.70],[2.75,-13.4,PI,.70]
 ]){
  const lm=makeStreetLamp(glowTex,1.70,false);lm.position.set(x,0,z);lm.rotation.y=rot;lm.scale.setScalar(sc);yforkGroup.add(lm)
 }

 // 3 calm drifting golden sky lanterns tucked cleanly to LEFT & RIGHT sides (NEVER crossing behind centered signature!)
 const lanternTex=makeSkyLanternTex()
 const skyLanterns=[[-2.9,3.8,-18,.74,0],[3.0,4.8,-20,.66,2.1],[-2.2,5.6,-22,.56,4.2]].map(([x,y,z,sc,ph])=>{
  const sp=new T.Sprite(new T.SpriteMaterial({map:lanternTex,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}))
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
  [.92,-.38,'#e88b3a','#ffe58f',.26,.22,.24,-.28],
  [1.14,-.66,'#c83c54','#fff0c8',.23,.19,.23,.24]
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
 // "YAY 2027!" wooden sign placed cleanly LEFT & BELOW Em's waving right arm — 100% readable & unblocked inside left margin!
 const yaySign=new T.Group()
 const yPost=new T.Mesh(new T.CylinderGeometry(.011,.012,.48,8),new T.MeshStandardMaterial({color:'#6e462a',roughness:.8}))
 yPost.position.y=.24
 const yBoard=new T.Mesh(new T.BoxGeometry(.35,.20,.022),new T.MeshStandardMaterial({color:'#8b5834',roughness:.8}))
 yBoard.position.y=.48
 const yFace=new T.Mesh(new T.PlaneGeometry(.32,.17),new T.MeshBasicMaterial({map:makeWoodSignTex('YAY','2027!')}))
 yFace.position.set(0,.48,.013);yaySign.add(yPost,yBoard,yFace)
 yaySign.position.set(-.88,0,.16);yaySign.rotation.set(0,.16,-.06);finaleGroup.add(yaySign)

 const E=(x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ'))

 function update(t){
  if(t<=34){
   backHorizon.visible=honestGroup.visible=yforkGroup.visible=finaleGroup.visible=false
   mountainAct.update(t,false)
   skyLanterns.forEach(l=>{l.sp.visible=false})
   return
  }

  // A. Back-view horizon (+Z) ONLY visible while camera is on -Z side (48.0..59.4 s -> never blocks front camera!)
  backHorizon.visible=t>=48.0&&t<59.4

  // B. Scene 13 Snowman Honest Pause (88.2 .. 96.95 s — exits cleanly right before Y-fork appears!)
  const s13=t>=88.2&&t<96.95
  honestGroup.visible=s13
  if(s13){
   old.man.visible=true
   old.man.position.set(0,0,-1.25)
   old.man.quaternion.copy(E(0,0,.02*sin(t*1.6)))
   old.man.scale.setScalar(.96)
  }

  // C. Scenes 14–15 Y-Fork Snowy Path (96.95 -> 119.9 s — ZERO overlap with Snowman!)
  yforkGroup.visible=t>=96.95&&t<119.9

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
   old.sign.visible=true;old.sign.position.set(-.38,.68,-.16);old.sign.quaternion.copy(E(0,.18,-.06+.04*sin(t*2.8)));old.sign.scale.setScalar(1.38)
  }

  // E. Scene 18 Grand Finale 2027 (139.3 .. 159.5 s — Snowman tucked comfortably inside iPhone Safari safe left margin!)
  const s18=t>=139.3
  finaleGroup.visible=s18
  if(s18){
   old.man.visible=true;old.man.position.set(-1.02,0,-.26);old.man.quaternion.copy(E(0,.34,.03*sin(t*2)));old.man.scale.setScalar(.84)
   old.sign.visible=false
  }
 }

 return {update,backHorizon,honestGroup,yforkGroup,finaleGroup,mtnGroup:mountainAct.group}
}
