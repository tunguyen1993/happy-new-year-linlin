// Modular outdoor set pieces for Scenes 7–8 (back-view horizon), Scene 13 (Snowman Honest Pause),
// Scenes 14–15 (Y-Fork + glowing streetlamps + sky lanterns), Scenes 16–17 (Mountain 2026 + 10 glowing stars + Flag2026),
// and Scene 18 (Grand Finale 2027 gifts + "YAY 2027!" sign). All pure functions of time t; hidden when t <= 34.
import * as T from 'three'
import {find} from './rig.mjs'
import {PLATES_ON} from './scene-plates.mjs?v=2027v33'
import {createMountainAct,MAN_BASE} from './set-mountain.mjs?v=2027v33'
import {createArtisanWoodSign} from './artisan-props.mjs'

const V=(...a)=>new T.Vector3(...a),C=c=>new T.Color(c),sin=Math.sin,cos=Math.cos,PI=Math.PI
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x))
const ss=(t,a,b)=>{const x=clamp((t-a)/(b-a));return x*x*(3-2*x)}

// Classic European upright winter park lantern (still used by honestGroup in Scene 13).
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

 // ---- B. Scene 13 Snowman Honest Pause ("Nói thẳng nhé! ♥" sign + cozy wooden hanging streetlamps framed neatly!)
 const honestGroup=new T.Group();honestGroup.visible=false;scene.add(honestGroup)
 for(const [x,z,s,rot] of [[-1.18,-2.05,1.0,0],[1.18,-2.05,1.0,PI],[-.72,-5.6,.78,0],[.72,-5.6,.78,PI]]){
  const lm=makeStreetLamp(glowTex,1.90,true);lm.position.set(x,0,z);lm.scale.setScalar(s);lm.rotation.y=rot;honestGroup.add(lm)
 }
 const honestSign=createArtisanWoodSign('Nói thẳng','nhé! ♥',.39,.225)
 honestSign.position.set(0,.28,-1.04);honestGroup.add(honestSign)

 // ---- C. Floating golden sky lanterns (shared by Y-Fork 100..119.7 s AND Grand Finale 139.5..159.5 s; old 3D yforkGroup removed in favor of set-fork.mjs + set-snow.mjs)
 const lanternTex=makeSkyLanternTex()
 const skyLanterns=[[-2.45,3.35,-12.8,.58,0],[2.40,4.05,-14.5,.52,2.1],[-1.75,4.95,-16.2,.44,4.2]].map(([x,y,z,sc,ph])=>{
  const sp=new T.Sprite(new T.SpriteMaterial({map:lanternTex,transparent:true,opacity:0,depthWrite:false,toneMapped:false}))
  sp.position.set(x,y,z);sp.scale.set(sc,sc*1.25,1);sp.visible=false;scene.add(sp)
  return {sp,x,y,z,ph}
 })

 // ---- D. Scenes 16–17 Sculpted Painterly Mountain 2026 Peak + Animated Cloth Flag2026 + 10 Glowing Stars + Distant Valley Lights
 const oldFlag=find(props,'Flag2026');oldFlag.visible=false
 const mountainAct=createMountainAct(kit,glowTex)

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
 const yPost=new T.Mesh(new T.CylinderGeometry(.012,.014,.34,8),new T.MeshStandardMaterial({color:'#5e391f',roughness:.85}))
 yPost.position.y=.17
 const yBoard=createArtisanWoodSign('YAY','2027!',.36,.205)
 yBoard.position.y=.34
 yaySign.add(yPost,yBoard)
 yaySign.position.set(-.80,0,.10);yaySign.rotation.set(0,.16,-.06);finaleGroup.add(yaySign)

 const E=(x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ'))

 function update(t){
  if(t<=34){
   honestGroup.visible=finaleGroup.visible=false
   mountainAct.update(t,false)
   skyLanterns.forEach(l=>{l.sp.visible=false})
   return
  }


  // B. Scene 13 Snowman Honest Pause. It hands off earlier so external t=105
  // shows the requested back-view Y-fork reference rather than this separate beat.
  const s13=t>=88.2&&t<90.35&&!PLATES_ON
  honestGroup.visible=s13
  if(s13){
   old.man.visible=true
   old.man.position.set(0,0,-1.25)
   old.man.quaternion.copy(E(0,0,.02*sin(t*1.6)))
   old.man.scale.setScalar(.96)
  }

  // C. Floating golden sky lanterns (Y-Fork 100..119.7 s AND Grand Finale 139.5..159.5 s)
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
   old.man.visible=true;old.man.position.set(...MAN_BASE);old.man.quaternion.copy(E(0,.32,.03*sin(t*2.2)));old.man.scale.setScalar(.94)
   old.sign.visible=false
  }

  // E. Scene 18 Grand Finale 2027 (139.3 .. 159.5 s — Snowman tucked comfortably inside iPhone Safari safe left margin!)
  const s18=t>=139.3
  finaleGroup.visible=s18
  if(s18){
   old.man.visible=true;old.man.position.set(-.92,0,-.62);old.man.quaternion.copy(E(0,.34,.03*sin(t*2)));old.man.scale.setScalar(.84)
   old.sign.visible=false
  }
 }

 return {update,honestGroup,finaleGroup,mtnGroup:mountainAct.group,hillReady:mountainAct.ready}
}
