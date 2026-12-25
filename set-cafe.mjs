// Artisan "Cocoa Ấm · 2027" snow-roofed wooden cocoa stall for Scenes 9–12 (faithful to 09_cocoa_clink .. 12_paper_2026):
//   - Hand-painted procedural cedar wood-grain textures + bump maps (vertical wall planks, grained counter slab, weathered timber rafters)
//   - Full timber cabin framing (corner pillars, gable rafters, king-post lantern bracket, warm fairy-light eaves garland)
//   - Continuous organically sculpted snow-blanket roof eaves + glistening crystal icicle clusters (zero sphere blobs!)
//   - Ornate 6-sided antique brass hanging lantern with glowing candle core inside
//   - Lush multi-tuft evergreen Christmas wreaths with golden ribbon wrap, holly berry clusters, curved ribbon bows & warm micro-lights
//   - Hand-lettered slate chalkboard "Cocoa Ấm · 2027" with brass studs + detailed vintage toy steam train + counter snow dusting
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {find} from './rig.mjs'

export const CAFE_X=-3.4,CAFE_Z=.30
const V=(...a)=>new T.Vector3(...a),sin=Math.sin,cos=Math.cos,PI=Math.PI
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x))
const ss=(t,a,b)=>{const x=clamp((t-a)/(b-a));return x*x*(3-2*x)}
const hash=i=>{const s=sin(i*127.1+3.7)*43758.5453;return s-Math.floor(s)}

// ---- Procedural Hand-Painted Wood Plank Texture + Bump Map (warm painterly cedar grain, knots, plank seams & wooden pegs!)
function makeWoodTex({w=512,h=512,planks=6,horizontal=false,base='#885535',dark='#5b351e',hi='#a96f48',seam='#2f190c',repeatX=1,repeatY=1}={}){
 const c=document.createElement('canvas');c.width=w;c.height=h
 const x=c.getContext('2d')
 const bc=document.createElement('canvas');bc.width=w;bc.height=h
 const bx=bc.getContext('2d')
 x.fillStyle=base;x.fillRect(0,0,w,h)
 bx.fillStyle='#808080';bx.fillRect(0,0,w,h)

 const span=horizontal?h:w,len=horizontal?w:h,pw=span/planks
 for(let p=0;p<planks;p++){
  const p0=p*pw,shade=(hash(p*17+3)-.5)*.14
  // Subtle plank-to-plank warm tone variation
  const g=horizontal?x.createLinearGradient(0,p0,0,p0+pw):x.createLinearGradient(p0,0,p0+pw,0)
  g.addColorStop(0,dark);g.addColorStop(.14,base);g.addColorStop(.52,shade>0?hi:base);g.addColorStop(.86,base);g.addColorStop(1,dark)
  x.fillStyle=g
  if(horizontal)x.fillRect(0,p0,w,pw);else x.fillRect(p0,0,pw,h)

  // Flowing cedar wood grain fibers + subtle dark ring lines
  for(let k=0;k<22;k++){
   const off=(k/22)*pw,amp=1.5+hash(p*41+k*7)*3.8,freq=.012+hash(p*29+k*13)*.016,ph=hash(p*53+k)*10
   const col=k%3===0?'rgba(48,24,10,.22)':(k%2===0?'rgba(218,162,110,.12)':'rgba(65,34,16,.15)')
   x.strokeStyle=col;x.lineWidth=1.2+hash(k*9+p)*1.8
   bx.strokeStyle=k%2?'rgba(210,210,210,.25)':'rgba(65,65,65,.25)';bx.lineWidth=1.5
   x.beginPath();bx.beginPath()
   for(let s=0;s<=len;s+=16){
    const wv=sin(s*freq+ph)*amp+sin(s*freq*2.3+ph)*.8
    const cx=horizontal?s:clamp(p0+off+wv,p0+2,p0+pw-2)
    const cy=horizontal?clamp(p0+off+wv,p0+2,p0+pw-2):s
    if(s===0){x.moveTo(cx,cy);bx.moveTo(cx,cy)}else{x.lineTo(cx,cy);bx.lineTo(cx,cy)}
   }
   x.stroke();bx.stroke()
  }

  // Occasional painterly timber knot
  if(hash(p*31+9)>.38){
   const kl=len*(.20+hash(p*43+5)*.60),kp=p0+pw*(.30+hash(p*19+11)*.40)
   const kx=horizontal?kl:kp,ky=horizontal?kp:kl
   for(let r=3;r>=1;r--){
    x.strokeStyle=r===1?'rgba(38,18,8,.42)':'rgba(54,28,12,.22)';x.lineWidth=2
    x.beginPath();x.ellipse(kx,ky,horizontal?r*8:r*4,horizontal?r*4:r*8,0,0,PI*2);x.stroke()
   }
  }

  // Crisp recessed bevel seam between planks (both diffuse & bump!)
  x.fillStyle=seam;bx.fillStyle='#141414'
  if(horizontal){
   x.fillRect(0,p0,w,3.5);bx.fillRect(0,p0,w,4)
   x.fillStyle='rgba(255,220,175,.14)';x.fillRect(0,p0+3.5,w,2)
  }else{
   x.fillRect(p0,0,3.5,h);bx.fillRect(p0,0,4,h)
   x.fillStyle='rgba(255,220,175,.14)';x.fillRect(p0+3.5,0,2,h)
  }
  // Tiny dark wood pegs near ends of planks
  x.fillStyle='rgba(36,18,8,.48)'
  for(const endPos of [22,len-22]){
   const px=horizontal?endPos:p0+pw*.5,py=horizontal?p0+pw*.5:endPos
   x.beginPath();x.arc(px,py,3.2,0,PI*2);x.fill()
  }
 }
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(repeatX,repeatY);map.anisotropy=4
 const bumpMap=new T.CanvasTexture(bc);bumpMap.wrapS=bumpMap.wrapT=T.RepeatWrapping;bumpMap.repeat.set(repeatX,repeatY)
 return {map,bumpMap}
}

// Hand-lettered warm chalkboard sign ("Cocoa Ấm · 2027") with subtle slate chalk grain & ornate warm gold double border
function makeSignTex(text){
 const c=document.createElement('canvas');c.width=640;c.height=200
 const x=c.getContext('2d')
 const bg=x.createLinearGradient(0,0,640,200)
 bg.addColorStop(0,'#222c32');bg.addColorStop(.5,'#1a2328');bg.addColorStop(1,'#151d22')
 x.fillStyle=bg;x.fillRect(0,0,640,200)
 // Soft chalk dust smudge across dark slate
 for(let i=0;i<24;i++){
  const gx=hash(i*17+3)*640,gy=hash(i*29+5)*200,gr=45+hash(i*11)*85
  const sg=x.createRadialGradient(gx,gy,4,gx,gy,gr)
  sg.addColorStop(0,'rgba(240,248,250,.032)');sg.addColorStop(1,'rgba(240,248,250,0)')
  x.fillStyle=sg;x.fillRect(gx-gr,gy-gr,gr*2,gr*2)
 }
 // Crisp double cream-gold chalkboard inner trim with corner dots
 x.strokeStyle='#e0c590';x.lineWidth=4.5;x.strokeRect(14,14,612,172)
 x.strokeStyle='rgba(224,197,144,.42)';x.lineWidth=1.8;x.strokeRect(24,24,592,152)
 x.fillStyle='#f0d59e'
 for(const [dx,dy] of [[24,24],[616,24],[24,176],[616,176]]){x.beginPath();x.arc(dx,dy,4.5,0,PI*2);x.fill()}
 // Warm hand-chalked lettering
 x.textAlign='center';x.textBaseline='middle'
 x.font='700 64px "Be Vietnam Pro",-apple-system,sans-serif'
 x.fillStyle='rgba(0,0,0,.35)';x.fillText(text,322,104)
 x.fillStyle='#fff6df';x.fillText(text,320,101)
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex
}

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

// Subtle dark-blue twilight to warm-wood shadow atmospheric vignette across the open rear window
function makeTwilightDepthTex(){
 const c=document.createElement('canvas');c.width=c.height=256
 const x=c.getContext('2d')
 // Soft midnight-indigo winter twilight veil calming bright snow behind Em & Anh
 const vg=x.createLinearGradient(0,0,0,256)
 vg.addColorStop(0,'rgba(16,24,48,.34)')
 vg.addColorStop(.32,'rgba(18,30,60,.20)')
 vg.addColorStop(.74,'rgba(22,34,64,.14)')
 vg.addColorStop(1,'rgba(44,26,14,.26)')
 x.fillStyle=vg;x.fillRect(0,0,256,256)
 // Warm shadowed timber vignette along left & right cabin edges
 const hg=x.createLinearGradient(0,0,256,0)
 hg.addColorStop(0,'rgba(42,22,10,.44)')
 hg.addColorStop(.16,'rgba(42,22,10,.14)')
 hg.addColorStop(.26,'rgba(42,22,10,0)')
 hg.addColorStop(.74,'rgba(42,22,10,0)')
 hg.addColorStop(.84,'rgba(42,22,10,.14)')
 hg.addColorStop(1,'rgba(42,22,10,.44)')
 x.fillStyle=hg;x.fillRect(0,0,256,256)
 // Deep snug eaves shadow along top edge
 const tg=x.createLinearGradient(0,0,0,58)
 tg.addColorStop(0,'rgba(30,16,8,.42)');tg.addColorStop(1,'rgba(30,16,8,0)')
 x.fillStyle=tg;x.fillRect(0,0,256,58)
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex
}

// Soft interior side-wall ambient-occlusion gradient (warmer & deeper toward the rear corners)
function makeSideVignetteTex(){
 const c=document.createElement('canvas');c.width=c.height=128
 const x=c.getContext('2d')
 const g=x.createLinearGradient(0,0,128,0)
 g.addColorStop(0,'rgba(26,13,6,.36)')
 g.addColorStop(.55,'rgba(26,13,6,.16)')
 g.addColorStop(1,'rgba(26,13,6,.04)')
 x.fillStyle=g;x.fillRect(0,0,128,128)
 const vt=x.createLinearGradient(0,0,0,128)
 vt.addColorStop(0,'rgba(24,12,5,.32)');vt.addColorStop(.24,'rgba(24,12,5,0)')
 vt.addColorStop(.80,'rgba(24,12,5,0)');vt.addColorStop(1,'rgba(24,12,5,.26)')
 x.fillStyle=vt;x.fillRect(0,0,128,128)
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex
}

// ---- Lush Artisan Pine Christmas Wreath (36 layered evergreen pine needle tufts + golden ribbon wrap + holly berry clusters + sculpted bow!)
function makeWreath(glowTex){
 const g=new T.Group()
 const pineDark=new T.MeshStandardMaterial({color:'#1d4830',roughness:.88})
 const pineMid=new T.MeshStandardMaterial({color:'#2b6442',roughness:.85})
 const pineTip=new T.MeshStandardMaterial({color:'#3f7c54',roughness:.82})
 const redMat=new T.MeshStandardMaterial({color:'#cc2c32',roughness:.44})
 const redDeep=new T.MeshStandardMaterial({color:'#961d24',roughness:.52})
 const goldRibbon=new T.MeshStandardMaterial({color:'#e8be5a',roughness:.36,metalness:.32})
 const snowDust=new T.MeshStandardMaterial({color:'#e6f0fc',roughness:.92})

 // Core evergreen base ring (hidden inside dense pine tufts)
 g.add(new T.Mesh(new T.TorusGeometry(.145,.034,8,20),pineDark))

 // 36 overlapping angled pine needle clusters giving rich feathery evergreen silhouette!
 const tuftGeo=new T.ConeGeometry(.032,.092,5)
 for(let i=0;i<36;i++){
  const a=(i/36)*PI*2,r=.144+((i%3)-1)*.014,zOff=.016+((i%2)?.018:0)
  const mat=i%3===0?pineDark:(i%3===1?pineMid:pineTip)
  const tuft=new T.Mesh(tuftGeo,mat)
  tuft.position.set(cos(a)*r,sin(a)*r,zOff)
  tuft.rotation.set(.32+((i%2)?.16:-.10),0,a+PI*.18+((i%3)-1)*.32)
  tuft.scale.set(1.0,.95+.22*(i%2),.65)
  g.add(tuft)
 }
 // Delicate golden ribbon spiral wrapped around the pine garland
 for(let i=0;i<8;i++){
  const a=(i/8)*PI*2+.15
  const wrap=new T.Mesh(new T.TorusGeometry(.044,.008,6,14),goldRibbon)
  wrap.position.set(cos(a)*.146,sin(a)*.146,.012)
  wrap.rotation.set(PI/2,a,.35)
  g.add(wrap)
 }
 // 8 clustered holly berry trios + tiny pine snow flecks
 for(let i=0;i<8;i++){
  const a=(i/8)*PI*2+.35,bx=cos(a)*.148,by=sin(a)*.148
  for(let k=0;k<3;k++){
   const ba=k*2.1+a,berry=new T.Mesh(new T.SphereGeometry(.012,8,8),redMat)
   berry.position.set(bx+cos(ba)*.013,by+sin(ba)*.013,.048);g.add(berry)
  }
  if(i%2===0){
   const sn=new T.Mesh(new T.SphereGeometry(.016,6,6),snowDust)
   sn.scale.set(1.3,.6,.7);sn.position.set(cos(a+.18)*.158,sin(a+.18)*.158,.040);g.add(sn)
  }
 }
 // Sculpted curved velvet bow at top (torus-loop bow wings + gracefully angled tails + center knot!)
 const bow=new T.Group();bow.position.set(0,.156,.056);g.add(bow)
 for(const s of [-1,1]){
  const wing=new T.Mesh(new T.TorusGeometry(.034,.014,8,16),redMat)
  wing.scale.set(1.35,.82,.65);wing.position.set(s*.044,.008,0);wing.rotation.z=s*.28;bow.add(wing)
  const tail=new T.Mesh(new T.PlaneGeometry(.028,.095,2,5),redDeep)
  const tp=tail.geometry.attributes.position
  for(let j=0;j<tp.count;j++){const y=tp.getY(j);tp.setZ(j,sin((y+.05)*28)*.008)}
  tail.geometry.computeVertexNormals()
  tail.material.side=T.DoubleSide
  tail.position.set(s*.028,-.058,-.006);tail.rotation.z=-s*.26;bow.add(tail)
 }
 const knot=new T.Mesh(new T.SphereGeometry(.022,10,10),redMat);knot.scale.set(1.1,.95,.85);bow.add(knot)

 // 14 warm twinkling micro fairy lights nestled among the pine needles
 const pts=[];for(let i=0;i<14;i++){const a=(i/14)*PI*2+.12;pts.push(V(cos(a)*.148,sin(a)*.148,.064))}
 g.add(new T.Points(new T.BufferGeometry().setFromPoints(pts),new T.PointsMaterial({map:glowTex,size:.082,color:'#ffe69e',transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false})))
 return g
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

// ---- Sculpted Continuous Organic Snow Roof Blanket (smooth billowing eaves — ZERO sphere blobs!)
function buildSnowEavesBlanket(snowMat){
 const g=new T.Group()
 // Build left & right sculpted sloped snow blankets with organic wavy dripping snow eaves!
 for(const s of [-1,1]){
  const segX=28,segZ=10,pos=[],idx=[]
  const slopeLen=1.58,depth=1.42
  for(let iz=0;iz<=segZ;iz++){
   const uz=iz/segZ,z=-.72+uz*depth // -0.72 (back) .. +0.70 (front eave)
   for(let ix=0;ix<=segX;ix++){
    const ux=ix/segX // 0 (ridge apex) .. 1 (outer eave)
    const x=s*(ux*slopeLen*.92)
    // Natural thick pillowy snow blanket: slightly thicker near eaves, soft wavy overhang droop along front edge!
    const frontLip=ss(uz,.72,1.)
    const wave=.042*sin(ux*PI*5.2+s*1.1)+.020*cos(ux*PI*9.4)
    const thick=(.115+.035*sin(ux*PI)+.030*frontLip)*(1-.22*(1-frontLip))
    const baseY=2.50-ux*.64
    const y=baseY+thick-(frontLip>.1?(.055*frontLip*frontLip+wave*frontLip):0)+.014*sin(uz*PI)*sin(ux*PI)
    pos.push(x,y,z)
   }
  }
  for(let iz=0;iz<segZ;iz++)for(let ix=0;ix<segX;ix++){
   const a=iz*(segX+1)+ix,b=a+segX+1
   if(s>0)idx.push(a,b,a+1,a+1,b,b+1)
   else idx.push(a,a+1,b,a+1,b+1,b)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setIndex(idx);geo.computeVertexNormals()
  g.add(new T.Mesh(geo,snowMat))

  // Thick rounded front fascia lip curling cleanly over the wooden roof edge (gives rich painterly 3D snow overhang!)
  const lipPts=[]
  for(let i=0;i<=26;i++){
   const u=i/26,x=s*(u*slopeLen*.92)
   const wave=.028*sin(u*PI*5.2+s*1.1)+.014*cos(u*PI*9.4)
   const y=2.53-u*.64+wave
   lipPts.push(V(x,y,.68+.018*sin(u*PI*4)))
  }
  const lipCurve=new T.CatmullRomCurve3(lipPts)
  const lipGeo=new T.TubeGeometry(lipCurve,36,.078,10,false)
  const lp=lipGeo.attributes.position
  for(let i=0;i<lp.count;i++){
   const lx=lp.getX(i),ly=lp.getY(i),lz=lp.getZ(i)
   const bulge=.88+.22*sin(lx*7.5+ly*4.)
   lp.setY(i,ly+(bulge-1)*.03)
   lp.setZ(i,lz+.015*(bulge-1))
  }
  lipGeo.computeVertexNormals()
  g.add(new T.Mesh(lipGeo,snowMat))
 }
 return g
}

export function createCafe(kit,glowTex){
 const {scene,props,girl,boy}=kit
 const steamTex=makeSteamTex()
 const group=new T.Group();group.position.set(CAFE_X,0,CAFE_Z);group.visible=false;scene.add(group)

 // Artisan hand-painted wood textures + bump maps (256x256 on mobile = 4x faster Canvas synth & GPU upload with identical phone crispness!)
 const ts=kit.isMob?256:512
 const wallTex=makeWoodTex({w:ts,h:ts,planks:8,horizontal:false,base:'#7e4f32',dark:'#522e19',hi:'#9c6642',seam:'#281409',repeatX:2.2,repeatY:1})
 const interiorTex=makeWoodTex({w:ts,h:ts,planks:6,horizontal:false,base:'#59341e',dark:'#371d0f',hi:'#704327',seam:'#1c0d05',repeatX:1.6,repeatY:1})
 const gableTex=makeWoodTex({w:ts,h:ts,planks:7,horizontal:false,base:'#895738',dark:'#5a341d',hi:'#ab704a',seam:'#2c160a',repeatX:1.6,repeatY:1})
 const counterTex=makeWoodTex({w:ts,h:ts,planks:4,horizontal:true,base:'#a46d46',dark:'#6f4427',hi:'#be865a',seam:'#3a2010',repeatX:2.2,repeatY:1})
 const timberTex=makeWoodTex({w:ts,h:ts,planks:3,horizontal:false,base:'#5e3922',dark:'#3b2112',hi:'#784c30',seam:'#241108',repeatX:1,repeatY:1.8})

 const woodWall=new T.MeshStandardMaterial({map:wallTex.map,bumpMap:wallTex.bumpMap,bumpScale:.018,roughness:.78})
 const woodInterior=new T.MeshStandardMaterial({map:interiorTex.map,bumpMap:interiorTex.bumpMap,bumpScale:.018,roughness:.84})
 const woodGable=new T.MeshStandardMaterial({map:gableTex.map,bumpMap:gableTex.bumpMap,bumpScale:.016,roughness:.76})
 const counterMat=new T.MeshStandardMaterial({map:counterTex.map,bumpMap:counterTex.bumpMap,bumpScale:.014,roughness:.60})
 const timberMat=new T.MeshStandardMaterial({map:timberTex.map,bumpMap:timberTex.bumpMap,bumpScale:.020,roughness:.82})
 const darkTrimMat=new T.MeshStandardMaterial({map:timberTex.map,bumpMap:timberTex.bumpMap,bumpScale:.018,color:'#c6a68c',roughness:.86})
 const brassMat=new T.MeshStandardMaterial({color:'#dfb45c',roughness:.32,metalness:.58})
 const ironMat=new T.MeshStandardMaterial({color:'#262a34',roughness:.52,metalness:.45})
 const snowBump=(()=>{
  const c=document.createElement('canvas');c.width=c.height=128
  const x=c.getContext('2d');x.fillStyle='#808080';x.fillRect(0,0,128,128)
  for(let i=0;i<520;i++){
   const sx=((Math.sin(i*12.9)*43758.5)%1+1)%1*128,sy=((Math.sin(i*78.2)*19341.3)%1+1)%1*128
   const r=1.5+((Math.sin(i*37.1)*9123.7)%1+1)%1*4.5,v=106+Math.floor((((Math.sin(i*53.3)*5321.1)%1+1)%1)*48)
   const g=x.createRadialGradient(sx,sy,0,sx,sy,r);g.addColorStop(0,`rgba(${v},${v},${v},.45)`);g.addColorStop(1,`rgba(${v},${v},${v},0)`)
   x.fillStyle=g;x.beginPath();x.arc(sx,sy,r,0,Math.PI*2);x.fill()
  }
  const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(4,3);return t
 })()
 const snowMat=new T.MeshStandardMaterial({color:'#eaf3ff',roughness:.93,bumpMap:snowBump,bumpScale:.006})
 const iceMat=new T.MeshStandardMaterial({color:'#d8f0ff',emissive:'#5888ba',emissiveIntensity:.16,roughness:.12,metalness:.08,transparent:true,opacity:.86})

 // 1. Richly grained wooden counter bar with beveled front molding, underside corbels & deep planked front apron (snug under snowy eaves!)
 const counterTop=new T.Mesh(new T.BoxGeometry(2.76,.072,.52),counterMat)
 counterTop.position.set(0,.622,.36);counterTop.receiveShadow=true;counterTop.castShadow=true;group.add(counterTop)
 // Beveled timber trim lip right underneath counter edge
 const counterLip=new T.Mesh(new T.BoxGeometry(2.80,.044,.56),timberMat)
 counterLip.position.set(0,.572,.36);group.add(counterLip)
 const frontWall=new T.Mesh(new T.BoxGeometry(2.76,1.90,.10),woodWall)
 frontWall.position.set(0,-.34,.50);group.add(frontWall)
 // Decorative carved timber corbel brackets under counter overhang
 for(const cx of [-.66,-.34,.34,.66,-1.10,1.10]){
  const corb=new T.Mesh(new T.BoxGeometry(.055,.14,.10),timberMat)
  corb.position.set(cx,.50,.54);corb.rotation.x=.22;group.add(corb)
 }
 // Soft painterly snow drifts dusted onto right corner of wooden counter (just like 10_cocoa_sip.jpg & 12_paper_2026.jpg!)
 for(const [sx,sz,rx,ry,rz] of [[.56,.54,.085,.022,.048],[.66,.50,.065,.018,.040],[.49,.56,.042,.012,.028]]){
  const sn=new T.Mesh(new T.SphereGeometry(1,10,8),snowMat)
  sn.scale.set(rx,ry,rz);sn.position.set(sx,.660,sz);group.add(sn)
 }

 // Hand-lettered chalkboard sign "Cocoa Ấm · 2027" in thick beveled wooden frame with wrought-iron straps & brass studs!
 const signGrp=new T.Group();signGrp.position.set(0,.33,.57);group.add(signGrp)
 const signFrame=new T.Mesh(new T.BoxGeometry(1.06,.33,.046),timberMat);signGrp.add(signFrame)
 const signBevel=new T.Mesh(new T.BoxGeometry(1.01,.28,.052),new T.MeshStandardMaterial({color:'#352014',roughness:.85}));signGrp.add(signBevel)
 const signFace=new T.Mesh(new T.PlaneGeometry(.97,.255),new T.MeshBasicMaterial({map:makeSignTex('Cocoa Ấm · 2027')}))
 signFace.position.z=.029;signGrp.add(signFace)
 for(const sx of [-.38,.38]){
  const strap=new T.Mesh(new T.CylinderGeometry(.009,.009,.24,6),ironMat)
  strap.position.set(sx,.22,0);signGrp.add(strap)
  const stud=new T.Mesh(new T.SphereGeometry(.014,8,8),brassMat)
  stud.position.set(sx,.135,.028);signGrp.add(stud)
 }

 // 2. Sturdy framed timber window pillars neatly visible inside phone margins (x = ±0.72) + diagonal knee braces + rear balustrade!
 for(const s of [-1,1]){
  const postF=new T.Mesh(new T.BoxGeometry(.12,2.14,.14),timberMat);postF.position.set(s*.74,1.02,.42);group.add(postF)
  const postOuter=new T.Mesh(new T.BoxGeometry(.12,2.14,.14),timberMat);postOuter.position.set(s*1.26,1.02,.42);group.add(postOuter)
  // Diagonal timber knee-brace tying pillar into upper beam (authentic alpine cabin carpentry!)
  const brace=new T.Mesh(new T.BoxGeometry(.26,.065,.09),timberMat)
  brace.position.set(s*.62,1.82,.42);brace.rotation.z=s*.78;group.add(brace)
  const postB=new T.Mesh(new T.BoxGeometry(.11,2.14,.11),timberMat);postB.position.set(s*.88,1.02,-.52);group.add(postB)
  const postOuterB=new T.Mesh(new T.BoxGeometry(.11,2.14,.11),timberMat);postOuterB.position.set(s*1.26,1.02,-.52);group.add(postOuterB)
  const sideRail=new T.Mesh(new T.BoxGeometry(.08,.64,.96),woodWall);sideRail.position.set(s*.88,.32,-.05);group.add(sideRail)
 }
 // Subtle twilight-tinted snow drift hugging the outer base corners of the wooden stall so it sits grounded in the snow!
 const baseSnowMat=new T.MeshStandardMaterial({color:'#c4d8ee',roughness:.92})
 for(const s of [-1,1]){
  const bank=new T.Mesh(new T.SphereGeometry(1,12,8),baseSnowMat)
  bank.scale.set(.24,.055,.15);bank.position.set(s*1.28,.02,.51);group.add(bank)
 }
 const backRail=new T.Mesh(new T.BoxGeometry(2.36,.075,.10),timberMat);backRail.position.set(0,.68,-.52);group.add(backRail)
 const backBase=new T.Mesh(new T.BoxGeometry(2.36,.64,.07),woodWall);backBase.position.set(0,.32,-.52);group.add(backBase)

 // 2b. Cozy warm cabin interior depth (side walls/shutters, interior sill, upper mullions/valance, corner shelves & twilight depth tint)
 // Center open window x ∈ [-0.58, +0.58] remains wide open so snowy winter pines & falling snow glow romantically behind Em & Anh!
 const sideVigTex=makeSideVignetteTex()
 const sideVigMat=new T.MeshBasicMaterial({map:sideVigTex,transparent:true,depthWrite:false})
 const ceramicCream=new T.MeshStandardMaterial({color:'#ead8be',roughness:.38})
 const ceramicTerracotta=new T.MeshStandardMaterial({color:'#b5563c',roughness:.44})
 const tinRed=new T.MeshStandardMaterial({color:'#a93732',roughness:.42,metalness:.18})
 const tinSage=new T.MeshStandardMaterial({color:'#3b6850',roughness:.46,metalness:.16})
 const corkMat=new T.MeshStandardMaterial({color:'#7d5131',roughness:.86})
 const teaFlameMat=new T.MeshBasicMaterial({color:'#ffe49e',toneMapped:false})
 const shelfGeo=new T.BoxGeometry(.16,.022,.16),bracketGeo=new T.BoxGeometry(.022,.085,.09)
 const jarGeo=new T.CylinderGeometry(.026,.029,.078,10),jarBandGeo=new T.CylinderGeometry(.0285,.0295,.018,10),lidGeo=new T.CylinderGeometry(.023,.024,.016,10)
 const tinGeo=new T.CylinderGeometry(.025,.025,.068,10),tinLidGeo=new T.CylinderGeometry(.0265,.0265,.012,10)
 const miniMugGeo=new T.CylinderGeometry(.018,.016,.038,8),votiveGeo=new T.CylinderGeometry(.013,.011,.020,8),teaBeadGeo=new T.SphereGeometry(.0075,6,6)
 const teaGlowPts=[]

 for(const s of [-1,1]){
  // Inner receding cabin timber wall (x = ±0.765, z = -0.50..+0.40) + warm AO corner shadow plane (darker toward back corner)
  const sideWallIn=new T.Mesh(new T.BoxGeometry(.05,1.92,.90),woodInterior)
  sideWallIn.position.set(s*.765,.96,-.05);group.add(sideWallIn)
  const vigGeo=new T.PlaneGeometry(.88,1.12)
  if(s<0){const uv=vigGeo.attributes.uv;for(let i=0;i<uv.count;i++)uv.setX(i,1-uv.getX(i))}
  const sideShadow=new T.Mesh(vigGeo,sideVigMat)
  sideShadow.position.set(s*.736,1.32,-.05);sideShadow.rotation.y=-s*PI/2;group.add(sideShadow)

  // Outer cabin side bay planks & louvered timber shutter (solid planked wall x = ±0.74..±1.30, z = +0.36..+0.41)
  const sideBay=new T.Mesh(new T.BoxGeometry(.56,1.94,.07),woodInterior)
  sideBay.position.set(s*1.02,.97,.36);group.add(sideBay)
  const shutter=new T.Group();shutter.position.set(s*.98,1.32,.405);group.add(shutter)
  shutter.add(new T.Mesh(new T.BoxGeometry(.32,.96,.026),darkTrimMat))
  for(let k=0;k<6;k++){
   const slat=new T.Mesh(new T.BoxGeometry(.27,.072,.018),woodInterior)
   slat.position.set(0,-.33+k*.132,.012);slat.rotation.x=.28;shutter.add(slat)
  }
  for(const hy of [-.33,.33]){
   const hinge=new T.Mesh(new T.BoxGeometry(.085,.022,.014),ironMat)
   hinge.position.set(-s*.12,hy,.018);shutter.add(hinge)
  }

  // Folded interior wood shutter leaf tucked right inside front jamb for snug 3D relief
  const innerShut=new T.Mesh(new T.BoxGeometry(.024,1.02,.30),woodInterior)
  innerShut.position.set(s*.732,1.32,.14);group.add(innerShut)
  for(const by of [.96,1.68]){
   const batten=new T.Mesh(new T.BoxGeometry(.032,.042,.28),darkTrimMat)
   batten.position.set(s*.730,by,.14);group.add(batten)
  }

  // Rear interior corner post + side interior sill connecting rear sill to front counter
  const cornerPostB=new T.Mesh(new T.BoxGeometry(.09,1.94,.09),darkTrimMat)
  cornerPostB.position.set(s*.755,.97,-.49);group.add(cornerPostB)
  const sideSill=new T.Mesh(new T.BoxGeometry(.085,.046,.82),counterMat)
  sideSill.position.set(s*.705,.775,-.07);group.add(sideSill)

  // Upper-side dark wood window mullions (strictly outside x ∈ [-0.58, +0.58]!)
  const mullV=new T.Mesh(new T.BoxGeometry(.026,.34,.028),darkTrimMat)
  mullV.position.set(s*.594,1.71,-.47);group.add(mullV)
  for(const [my,mh] of [[1.55,.024],[1.71,.018]]){
   const mullH=new T.Mesh(new T.BoxGeometry(.16,mh,.026),darkTrimMat)
   mullH.position.set(s*.668,my,-.47);group.add(mullH)
  }
  const mullGusset=new T.Mesh(new T.BoxGeometry(.14,.028,.026),darkTrimMat)
  mullGusset.position.set(s*.635,1.805,-.47);mullGusset.rotation.z=s*.62;group.add(mullGusset)
  // Recessed sloped cabin ceiling soffit under roof eaves
  const soffit=new T.Mesh(new T.BoxGeometry(.96,.045,.88),woodInterior)
  soffit.position.set(s*.44,2.08,-.08);soffit.rotation.z=-s*.34;group.add(soffit)

  // Charming corner interior shelves (x = ±0.64..±0.67, y = 1.15..1.55, z = -0.35) with cocoa jars/tins & warm tea-lights
  for(let si=0;si<2;si++){
   const sy=si===0?1.20:1.48
   const sh=new T.Mesh(shelfGeo,counterMat);sh.position.set(s*.665,sy,-.35);group.add(sh)
   const br=new T.Mesh(bracketGeo,darkTrimMat);br.position.set(s*.715,sy-.052,-.35);br.rotation.z=s*.32;group.add(br)

   // Miniature ceramic cocoa jar + vintage cocoa tin (alternating per side/tier for artisan variety)
   const swap=(si+(s>0?1:0))%2===0
   const jx=s*(swap?.635:.690),tx=s*(swap?.692:.638)
   const jar=new T.Mesh(jarGeo,ceramicCream);jar.position.set(jx,sy+.050,-.355);group.add(jar)
   const jBand=new T.Mesh(jarBandGeo,ceramicTerracotta);jBand.position.set(jx,sy+.052,-.355);group.add(jBand)
   const jLid=new T.Mesh(lidGeo,corkMat);jLid.position.set(jx,sy+.096,-.355);group.add(jLid)

   const tin=new T.Mesh(tinGeo,si===0?tinRed:tinSage);tin.position.set(tx,sy+.045,-.372);group.add(tin)
   const tLid=new T.Mesh(tinLidGeo,brassMat);tLid.position.set(tx,sy+.084,-.372);group.add(tLid)

   if(si===0){
    const mug=new T.Mesh(miniMugGeo,ceramicCream);mug.position.set(s*.662,sy+.030,-.305);group.add(mug)
   }
   // Tiny brass tea-light votive + warm amber flame dot tucked at front inner corner of shelf
   const vx=s*.618,vz=-.302
   const vot=new T.Mesh(votiveGeo,brassMat);vot.position.set(vx,sy+.021,vz);group.add(vot)
   const tBead=new T.Mesh(teaBeadGeo,teaFlameMat);tBead.scale.set(.85,1.35,.85);tBead.position.set(vx,sy+.036,vz);group.add(tBead)
   teaGlowPts.push(V(vx,sy+.038,vz+.012))
  }
 }
 group.add(new T.Points(new T.BufferGeometry().setFromPoints(teaGlowPts),new T.PointsMaterial({map:glowTex,size:.12,color:'#f2a84a',transparent:true,opacity:.44,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false})))

 // Warm wooden interior rear window sill + wainscot wall below (cleanly clear behind Em & Anh at z = -0.48)
 const rearSill=new T.Mesh(new T.BoxGeometry(1.56,.050,.15),counterMat);rearSill.position.set(0,.775,-.48);group.add(rearSill)
 const rearSillTrim=new T.Mesh(new T.BoxGeometry(1.56,.032,.11),darkTrimMat);rearSillTrim.position.set(0,.738,-.49);group.add(rearSillTrim)
 const rearWainscot=new T.Mesh(new T.BoxGeometry(1.56,.74,.05),woodInterior);rearWainscot.position.set(0,.37,-.51);group.add(rearWainscot)

 // Upper dark-wood rear header, interior cross-rafters & scalloped wooden eaves valance
 const rearHeader=new T.Mesh(new T.BoxGeometry(1.58,.13,.08),darkTrimMat);rearHeader.position.set(0,1.925,-.48);group.add(rearHeader)
 const eavesValance=new T.Mesh(new T.BoxGeometry(1.52,.052,.04),darkTrimMat);eavesValance.position.set(0,1.855,-.465);group.add(eavesValance)
 for(const rz of [.06,-.24]){
  const iBeam=new T.Mesh(new T.BoxGeometry(1.52,.062,.072),darkTrimMat);iBeam.position.set(0,1.94,rz);group.add(iBeam)
 }
 for(let i=-5;i<=5;i++){
  const tooth=new T.Mesh(new T.BoxGeometry(.055,.028,.032),darkTrimMat)
  tooth.position.set(i*.132,1.820,-.465);group.add(tooth)
 }

 // Subtle dark-blue-to-warm-wood atmospheric twilight depth tint plane behind rear window frame
 const depthTintPlane=new T.Mesh(new T.PlaneGeometry(1.52,1.10),new T.MeshBasicMaterial({map:makeTwilightDepthTex(),transparent:true,depthWrite:false}))
 depthTintPlane.position.set(0,1.33,-.525);group.add(depthTintPlane)

 // 3. Rich timber gable roof with visible diagonal rafters, carved king-post, sculpted snow blanket & crystal icicle clusters!
 const tri=new T.Shape();tri.moveTo(-1.38,0);tri.lineTo(1.38,0);tri.lineTo(0,.56);tri.closePath()
 const gable=new T.Mesh(new T.ExtrudeGeometry(tri,{depth:.12,bevelEnabled:false}),woodGable)
 gable.position.set(0,1.94,.32);group.add(gable)
 // Heavy rustic horizontal tie-beam + king-post + diagonal truss struts framing the gable triangle!
 const beam=new T.Mesh(new T.BoxGeometry(2.64,.095,.16),timberMat);beam.position.set(0,1.94,.42);group.add(beam)
 const kingPost=new T.Mesh(new T.BoxGeometry(.11,.54,.14),timberMat);kingPost.position.set(0,2.21,.42);group.add(kingPost)
 for(const s of [-1,1]){
  const truss=new T.Mesh(new T.BoxGeometry(.48,.062,.10),timberMat)
  truss.position.set(s*.24,2.14,.43);truss.rotation.z=-s*.52;group.add(truss)
  const fascia=new T.Mesh(new T.BoxGeometry(1.64,.10,1.46),timberMat)
  fascia.position.set(s*.72,2.20,-.02);fascia.rotation.z=-s*.38;group.add(fascia)
  // Exposed protruding timber rafter ends under roof eaves
  for(let r=0;r<4;r++){
   const f=(r+.4)/4,rx=s*(.22+f*1.02),ry=2.40-f*.45
   const raf=new T.Mesh(new T.BoxGeometry(.055,.072,.26),timberMat)
   raf.position.set(rx,ry,.54);group.add(raf)
  }
 }
 // Continuous sculpted snow blanket (ZERO sphere balls!)
 group.add(buildSnowEavesBlanket(snowMat))
 // Asymmetric natural crystal icicle clusters glistening beneath left & right snow eaves!
 for(const [ix,iy,rad,len] of [
  [-.68,2.16,.019,.24],[-.62,2.19,.013,.14],[-.55,2.22,.016,.18],[-.42,2.28,.011,.10],
  [.44,2.27,.012,.11],[.56,2.21,.017,.20],[.63,2.18,.013,.13],[.69,2.15,.020,.25],
  [-.92,2.05,.021,.22],[.94,2.04,.020,.23]
 ]){
  const ic=new T.Mesh(new T.ConeGeometry(rad,len,6),iceMat)
  ic.rotation.x=PI;ic.position.set(ix,iy-len*.5,.69);group.add(ic)
 }

 // Cozy micro fairy-light garland draped along the underside of the main timber beam!
 const fgPts=[]
 for(let i=0;i<=12;i++){
  const u=i/12,fx=-.66+u*1.32,sag=.055*sin(u*PI*2)
  fgPts.push(V(fx,1.89-Math.abs(sag),.50))
 }
 group.add(new T.Points(new T.BufferGeometry().setFromPoints(fgPts),new T.PointsMaterial({map:glowTex,size:.085,color:'#ffdf8c',transparent:true,opacity:.92,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false})))

 // 4. Ornate 6-sided antique brass hanging lantern with inner candle flame core + warm cream light!
 const lantern=new T.Group();lantern.position.set(0,1.98,.48);group.add(lantern)
 // Iron hanging chain links
 for(let k=0;k<3;k++){
  const lk=new T.Mesh(new T.TorusGeometry(.016,.0045,6,10),ironMat)
  lk.position.y=.12-k*.032;lk.rotation.y=k%2?PI/2:0;lantern.add(lk)
 }
 // Double-tiered antique brass hood & chimney ring
 const hoodTop=new T.Mesh(new T.ConeGeometry(.075,.055,6),brassMat);hoodTop.position.y=.035;lantern.add(hoodTop)
 const hoodWide=new T.Mesh(new T.ConeGeometry(.145,.075,6),ironMat);hoodWide.position.y=-.008;lantern.add(hoodWide)
 const hoodRim=new T.Mesh(new T.TorusGeometry(.138,.008,6,12),brassMat);hoodRim.rotation.x=PI/2;hoodRim.position.y=-.042;lantern.add(hoodRim)
 // Tapered 6-sided frosted warm amber glass + gentle inner candle core (warm antique brass glow, never blown-out white!)
 const glass=new T.Mesh(new T.CylinderGeometry(.092,.066,.185,6),new T.MeshBasicMaterial({color:'#f5cb78',transparent:true,opacity:.78,depthWrite:false}))
 glass.position.y=-.132;lantern.add(glass)
 const candleStub=new T.Mesh(new T.CylinderGeometry(.011,.013,.046,8),new T.MeshStandardMaterial({color:'#ead2a8',roughness:.75}))
 candleStub.position.y=-.178;lantern.add(candleStub)
 const flame=new T.Mesh(new T.SphereGeometry(.024,10,10),new T.MeshBasicMaterial({color:'#fff4cc',toneMapped:false}))
 flame.scale.set(.76,1.34,.76);flame.position.y=-.138;lantern.add(flame)
 for(let i=0;i<6;i++){
  const a=i*PI/3,rib=new T.Mesh(new T.CylinderGeometry(.006,.006,.19,5),ironMat)
  rib.position.set(cos(a)*.079,-.132,sin(a)*.079);rib.rotation.z=cos(a)*.12;rib.rotation.x=-sin(a)*.12;lantern.add(rib)
 }
 const capBot=new T.Mesh(new T.CylinderGeometry(.072,.042,.042,6),ironMat);capBot.position.y=-.240;lantern.add(capBot)
 const finial=new T.Mesh(new T.SphereGeometry(.018,8,8),brassMat);finial.position.y=-.272;lantern.add(finial)
 const lHalo=new T.Sprite(new T.SpriteMaterial({map:glowTex,color:'#f0a848',transparent:true,opacity:.36,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}))
 lHalo.position.set(0,-.135,.10);lHalo.scale.set(.70,.70,1);lantern.add(lHalo)
 // Reuse pre-registered scene PointLights (constant NUM_POINT_LIGHTS=5 from Frame 0 -> eliminates the 2.7s mid-film shader recompile freeze!)
 const warmLight=kit.cafeLights?.warmLight||new T.PointLight('#fff0d8',0,5.6,1.5)
 const bounceLight=kit.cafeLights?.bounceLight||new T.PointLight('#ffddb0',0,3.0,1.6)
 if(!kit.cafeLights){warmLight.position.set(CAFE_X,1.64,CAFE_Z+.90);bounceLight.position.set(CAFE_X,.78,CAFE_Z+.88);scene.add(warmLight,bounceLight)}

 // 5. Two lush evergreen Christmas wreaths neatly framed INSIDE the timber pillars & high above Em/Anh's hair!
 for(const s of [-1,1]){
  const w=makeWreath(glowTex);w.position.set(s*.52,1.90,.49);w.scale.setScalar(.82);group.add(w)
 }

 // 6. Detailed vintage toy steam locomotive tucked 100% INSIDE left counter edge with generous gap clear of Em's green mug!
 const train=makeToyTrain(steamTex);train.position.set(-.57,.658,.50);train.rotation.y=.28;train.scale.setScalar(.54);group.add(train)

 // 6b. Merge all purely static stall meshes by material (~380 draw calls -> ~25 draw calls for silky 60fps on iPhone!)
 group.updateMatrixWorld(true)
 const invGroup=group.matrixWorld.clone().invert(),relM=new T.Matrix4()
 const isUnder=(o,anc)=>{for(let p=o;p;p=p.parent)if(p===anc)return true;return false}
 const buckets=new Map(),toRemove=[]
 group.traverse(m=>{
  if(!m.isMesh||Array.isArray(m.material)||isUnder(m,lantern))return
  const mat=m.material
  let b=buckets.get(mat)
  if(!b){b={geos:[],cast:false,recv:false};buckets.set(mat,b)}
  let g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone()
  for(const k of Object.keys(g.attributes))if(k!=='position'&&k!=='normal'&&k!=='uv')g.deleteAttribute(k)
  if(!g.attributes.normal)g.computeVertexNormals()
  relM.multiplyMatrices(invGroup,m.matrixWorld)
  g.applyMatrix4(relM)
  b.geos.push(g);b.cast=b.cast||m.castShadow;b.recv=b.recv||m.receiveShadow
  toRemove.push(m)
 })
 toRemove.forEach(m=>{m.parent?.remove(m)})
 for(const [mat,b] of buckets){
  const hasUv=b.geos.every(g=>!!g.attributes.uv)
  if(!hasUv)b.geos.forEach(g=>{if(g.attributes.uv)g.deleteAttribute('uv')})
  const merged=mergeGeometries(b.geos,false)
  b.geos.forEach(g=>g.dispose())
  if(merged){
   const mm=new T.Mesh(merged,mat)
   mm.castShadow=b.cast&&!kit.isMob;mm.receiveShadow=b.recv
   group.add(mm)
  }
 }

 // 7. Props: Cup_Em, Cup_Anh, twin Foam mustaches, and textured "2026 → 2027" parchment card!
 const cupEm=find(props,'Cup_Em'),cupAnh=find(props,'Cup_Anh'),foamEm=find(props,'Foam'),origNote=find(props,'Note')
 origNote.visible=false
 const foamAnh=foamEm.clone();foamAnh.name='Foam_Anh'
 for(const o of [cupEm,cupAnh,foamEm,foamAnh]){
  o.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true;m.frustumCulled=false}})
  o.visible=false
 }
 const msEm=find(girl.root,'MouthSocket'),msAnh=find(boy.root,'MouthSocket')
 msEm.add(foamEm);foamEm.position.set(0,.030,.017);foamEm.scale.setScalar(1.08)
 msAnh.add(foamAnh);foamAnh.position.set(0,.032,.019);foamAnh.scale.setScalar(1.12)
 scene.add(cupEm,cupAnh)
 for(const o of [cupEm,cupAnh])o.traverse(m=>{m.renderOrder=60})

 const note=new T.Group()
 const noteCard=new T.Mesh(new T.BoxGeometry(.36,.175,.006),new T.MeshStandardMaterial({color:'#f4e3bc',roughness:.85}))
 const noteFace=new T.Mesh(new T.PlaneGeometry(.345,.162),new T.MeshBasicMaterial({map:makeNoteTex()}))
 noteFace.position.z=.004;note.add(noteCard,noteFace)
 note.visible=false;scene.add(note);note.traverse(m=>{m.renderOrder=60})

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
   lantern.rotation.z=.032*sin(t*1.6)
   flame.scale.set(.76+.06*sin(t*9),1.32+.11*sin(t*11),.76)
   train.userData.puff.position.y=.22+((t*.18)%1)*.15
   train.userData.puff.material.opacity=.48*(1-((t*.18)%1))
  }

  if(t<60.0||t>96.2){
   cupEm.visible=cupAnh.visible=foamEm.visible=foamAnh.visible=note.visible=clinkSp.visible=false
   steams.forEach(s=>{s.sp.visible=false})
   return
  }

  const counterEm=V(CAFE_X-.33,.725,CAFE_Z+.32),counterAnh=V(CAFE_X+.40,.725,CAFE_Z+.32)
  const clinkW=ss(t,63.0,63.85)*(1-ss(t,64.5,65.4))
  const sipW=ss(t,68.2,69.2)*(1-ss(t,70.9,71.8))
  const afterSip=ss(t,71.8,72.4)*(1-ss(t,77.6,78.2))
  const setDown=ss(t,78.2,79.4)

  const showEmCup=t>=61.82&&t<88.8
  cupEm.visible=showEmCup
  if(showEmCup){
   const sc=ss(t,61.82,62.18)*(1-ss(t,88.2,88.8))
   gripEm.getWorldPosition(pEm)
   pEm.add(V(.075,.01,.04))
   const clinkP=V(CAFE_X-.078,.84,CAFE_Z+.26)
   const sipP=V(CAFE_X-.26,.855,CAFE_Z+.33)
   pEm.lerp(clinkP,clinkW).lerp(sipP,sipW).lerp(counterEm,setDown)
   pEm.y-=.025*afterSip
   cupEm.position.copy(pEm)
   cupEm.quaternion.copy(E(0,.25,-.16*clinkW-.14*sipW).slerp(E(0,.35,0),setDown))
   cupEm.scale.setScalar(Math.max(.001,sc*1.04))
  }

  const showAnhCup=t>=61.82&&t<95.8
  cupAnh.visible=showAnhCup
  if(showAnhCup){
   const sc=ss(t,61.82,62.18)*(1-ss(t,95.0,95.8))
   gripAnh.getWorldPosition(pAnh)
   pAnh.add(V(-.075,.01,.04))
   const clinkP=V(CAFE_X+.078,.84,CAFE_Z+.26)
   const sipP=V(CAFE_X+.26,.895,CAFE_Z+.35)
   if(t<87.6){
    pAnh.lerp(clinkP,clinkW).lerp(sipP,sipW).lerp(counterAnh,setDown)
    pAnh.y-=.025*afterSip
    cupAnh.quaternion.copy(E(0,-.25,.16*clinkW+.14*sipW).slerp(E(0,-.35,0),setDown))
   }else{
    const heldOut=boy.bones.Chest.localToWorld(V(0,.02,.28))
    pAnh.copy(counterAnh).lerp(heldOut,ss(t,87.6,88.8))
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
   clinkSp.scale.setScalar((.26+.58*u)*sin(PI*u))
   clinkSp.material.opacity=sin(PI*u)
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

 return {group,update,cupEm,cupAnh,note}
}
