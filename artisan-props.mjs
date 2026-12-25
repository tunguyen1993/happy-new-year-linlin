// Artisan sculpted 3D props for v5 (matching Em/Anh & set-cafe.mjs studio-illustration quality):
//  1) createArtisanSnowman(): cute packed-snow anime snowman (rosy blush cheeks, sparkling anime eyes,
//     curved ribbed carrot nose, cable-knit crimson beanie with holly/berries & fluffy yarn pom-pom,
//     striped knit wool scarf with fringed tails, walnut buttons & natural forked birch-twig arms)
//  2) createAlpineChalet(glowTex, seed): detailed Swiss/Nordic winter timber chalet (horizontal cedar log walls,
//     river-stone foundation & chimney with animated rising smoke wisps, sculpted pillowy snow roof + crystal icicles,
//     warm hearth-gradient multi-pane windows with shutters & snow sills, arched door with Christmas wreath & fairy lights)
//  3) createArtisanWoodSign(line1, line2, w, h): cedar plank sign with chamfered frame, brass studs & 3D snow cap
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

const V=(...a)=>new T.Vector3(...a),C=c=>new T.Color(c),sin=Math.sin,cos=Math.cos,PI=Math.PI
const hash=i=>{const s=sin(i*127.1+3.7)*43758.5453;return s-Math.floor(s)}

// ---- Procedural canvas textures (cached once, zero external downloads) ----
let _texCache=null
function getSharedTextures(){
 if(_texCache)return _texCache

 // 1. Soft packed-snow micro-bump texture (matte organic snow pack, zero plastic glare!)
 const sbC=document.createElement('canvas');sbC.width=sbC.height=128
 const sbx=sbC.getContext('2d')
 sbx.fillStyle='#808080';sbx.fillRect(0,0,128,128)
 for(let i=0;i<650;i++){
  const x=hash(i*3.1)*128,y=hash(i*7.7)*128,r=1.5+hash(i*11.3)*5.5
  const v=108+Math.floor(hash(i*17.9)*42)
  const g=sbx.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,`rgba(${v},${v},${v},.45)`);g.addColorStop(1,`rgba(${v},${v},${v},0)`)
  sbx.fillStyle=g;sbx.beginPath();sbx.arc(x,y,r,0,PI*2);sbx.fill()
 }
 const snowBump=new T.CanvasTexture(sbC)
 snowBump.wrapS=snowBump.wrapT=T.RepeatWrapping;snowBump.repeat.set(3,3)

 // 2. Cable-ribbed crimson wool knit texture (color + bump) for snowman beanie
 const knC=document.createElement('canvas');knC.width=256;knC.height=128
 const knx=knC.getContext('2d')
 const kbC=document.createElement('canvas');kbC.width=256;kbC.height=128
 const kbx=kbC.getContext('2d')
 knx.fillStyle='#c42d37';knx.fillRect(0,0,256,128)
 kbx.fillStyle='#787878';kbx.fillRect(0,0,256,128)
 for(let x=0;x<256;x+=8){
  const g=knx.createLinearGradient(x,0,x+8,0)
  g.addColorStop(0,'#8d1822');g.addColorStop(.45,'#db3d46');g.addColorStop(1,'#8d1822')
  knx.fillStyle=g;knx.fillRect(x,0,8,128)
  const gb=kbx.createLinearGradient(x,0,x+8,0)
  gb.addColorStop(0,'#454545');gb.addColorStop(.5,'#e0e0e0');gb.addColorStop(1,'#454545')
  kbx.fillStyle=gb;kbx.fillRect(x,0,8,128)
  // Tiny V-stitch knit chevrons
  knx.strokeStyle='rgba(255,205,195,.16)';knx.lineWidth=1.2
  for(let y=4;y<128;y+=8){
   knx.beginPath();knx.moveTo(x+1,y);knx.lineTo(x+4,y+4);knx.lineTo(x+7,y);knx.stroke()
  }
 }
 // Cozy Nordic snowflake-dot band near upper cuff
 knx.fillStyle='rgba(255,244,226,.85)'
 for(let x=8;x<256;x+=16){
  knx.beginPath();knx.arc(x,86,2.2,0,PI*2);knx.fill()
  knx.fillRect(x-1,74,2,6);knx.fillRect(x-3,76,6,2)
 }
 const knitMap=new T.CanvasTexture(knC);knitMap.colorSpace=T.SRGBColorSpace;knitMap.wrapS=knitMap.wrapT=T.RepeatWrapping
 const knitBump=new T.CanvasTexture(kbC);knitBump.wrapS=knitBump.wrapT=T.RepeatWrapping

 // 3. Striped cream-and-berry scarf knit texture
 const scC=document.createElement('canvas');scC.width=256;scC.height=64
 const scx=scC.getContext('2d')
 for(let x=0;x<256;x+=32){
  scx.fillStyle='#c93239';scx.fillRect(x,0,16,64)
  scx.fillStyle='#f7ead0';scx.fillRect(x+16,0,10,64)
  scx.fillStyle='#2c6e58';scx.fillRect(x+26,0,6,64)
 }
 scx.strokeStyle='rgba(70,22,18,.18)';scx.lineWidth=1.5
 for(let y=0;y<64;y+=6){scx.beginPath();scx.moveTo(0,y);scx.lineTo(256,y);scx.stroke()}
 const scarfMap=new T.CanvasTexture(scC);scarfMap.colorSpace=T.SRGBColorSpace;scarfMap.wrapS=scarfMap.wrapT=T.RepeatWrapping;scarfMap.repeat.set(3,1)

 // 4. Hand-painted honey-cedar horizontal cabin logs (color + bump) for Swiss Alpine Chalets
 const lgC=document.createElement('canvas');lgC.width=256;lgC.height=256
 const lgx=lgC.getContext('2d')
 const lbC=document.createElement('canvas');lbC.width=256;lbC.height=256
 const lbx=lbC.getContext('2d')
 const rows=8,rh=256/rows
 for(let r=0;r<rows;r++){
  const y=r*rh,shade=(hash(r*11.7)-.5)*16
  const g=lgx.createLinearGradient(0,y,0,y+rh)
  g.addColorStop(0,`rgb(${86+shade},${52+shade*.6},${30+shade*.4})`)
  g.addColorStop(.28,`rgb(${144+shade},${95+shade*.7},${58+shade*.5})`)
  g.addColorStop(.72,`rgb(${126+shade},${80+shade*.6},${48+shade*.4})`)
  g.addColorStop(1,`rgb(${68+shade},${40+shade*.5},${22+shade*.3})`)
  lgx.fillStyle=g;lgx.fillRect(0,y,256,rh)
  // Subtle wood grain streaks
  lgx.strokeStyle='rgba(58,32,16,.24)';lgx.lineWidth=1.1
  for(let k=0;k<4;k++){
   const gy=y+6+k*(rh-10)/3.5
   lgx.beginPath();lgx.moveTo(0,gy);lgx.bezierCurveTo(85,gy+sin(r+k)*3,170,gy-sin(r+k)*3,256,gy);lgx.stroke()
  }
  const gb=lbx.createLinearGradient(0,y,0,y+rh)
  gb.addColorStop(0,'#262626');gb.addColorStop(.25,'#dcdcdc');gb.addColorStop(.75,'#c8c8c8');gb.addColorStop(1,'#222222')
  lbx.fillStyle=gb;lbx.fillRect(0,y,256,rh)
 }
 const logMap=new T.CanvasTexture(lgC);logMap.colorSpace=T.SRGBColorSpace;logMap.wrapS=logMap.wrapT=T.RepeatWrapping
 const logBump=new T.CanvasTexture(lbC);logBump.wrapS=logBump.wrapT=T.RepeatWrapping

 // 5. Alpine river-stone cobblestone masonry texture for cabin foundation & chimney
 const stC=document.createElement('canvas');stC.width=128;stC.height=128
 const stx=stC.getContext('2d')
 stx.fillStyle='#3b4252';stx.fillRect(0,0,128,128)
 for(let row=0;row<6;row++){
  const y=row*21+2,off=(row%2)*14
  for(let col=0;col<5;col++){
   const x=(col*28+off-10)%128,w=22+hash(row*7+col)*5,h=16+hash(row*13+col)*3
   const tone=92+Math.floor(hash(row*19+col*5)*42)
   stx.fillStyle=`rgb(${tone},${tone+3},${tone+12})`
   stx.beginPath();stx.roundRect(x,y,w,h,4);stx.fill()
   stx.strokeStyle='rgba(255,255,255,.15)';stx.lineWidth=1;stx.stroke()
  }
 }
 const stoneMap=new T.CanvasTexture(stC);stoneMap.colorSpace=T.SRGBColorSpace;stoneMap.wrapS=stoneMap.wrapT=T.RepeatWrapping

 // 6. Warm hearth-lit multi-pane window interior gradient texture (NEVER flat solid yellow!)
 const wnC=document.createElement('canvas');wnC.width=128;wnC.height=128
 const wnx=wnC.getContext('2d')
 const wg=wnx.createRadialGradient(64,88,6,64,74,84)
 wg.addColorStop(0,'#fffbe6')
 wg.addColorStop(.32,'#ffd87a')
 wg.addColorStop(.68,'#ef9836')
 wg.addColorStop(1,'#8c3e18')
 wnx.fillStyle=wg;wnx.fillRect(0,0,128,128)
 // Soft cozy interior curtain drapes in upper corners
 wnx.fillStyle='rgba(110,38,24,.38)'
 wnx.beginPath();wnx.moveTo(0,0);wnx.lineTo(38,0);wnx.quadraticCurveTo(22,42,0,76);wnx.closePath();wnx.fill()
 wnx.beginPath();wnx.moveTo(128,0);wnx.lineTo(90,0);wnx.quadraticCurveTo(106,42,128,76);wnx.closePath();wnx.fill()
 // Frosty crystal vignette along bottom glass edge
 const fg=wnx.createLinearGradient(0,104,0,128)
 fg.addColorStop(0,'rgba(220,238,255,0)');fg.addColorStop(1,'rgba(218,236,255,.55)')
 wnx.fillStyle=fg;wnx.fillRect(0,104,128,24)
 const winMap=new T.CanvasTexture(wnC);winMap.colorSpace=T.SRGBColorSpace

 // 7. Soft curling smoke puff texture for chalet chimneys
 const smC=document.createElement('canvas');smC.width=smC.height=64
 const smx=smC.getContext('2d'),smg=smx.createRadialGradient(32,32,2,32,32,30)
 smg.addColorStop(0,'rgba(235,244,255,.65)');smg.addColorStop(.5,'rgba(210,226,248,.28)');smg.addColorStop(1,'rgba(190,210,240,0)')
 smx.fillStyle=smg;smx.fillRect(0,0,64,64)
 const smokeTex=new T.CanvasTexture(smC)

 _texCache={snowBump,knitMap,knitBump,scarfMap,logMap,logBump,stoneMap,winMap,smokeTex}
 return _texCache
}

// ============================================================================
// 1. ARTISAN CUTE ANIME SNOWMAN (exact 0..0.82 m scale matching Props.glb Snowman)
// ============================================================================
export function createArtisanSnowman(){
 const {snowBump,knitMap,knitBump,scarfMap}=getSharedTextures()
 const g=new T.Group();g.name='ArtisanSnowman'

 // Soft matte hand-packed snow shader material (subtle cool alpine shadow + zero plastic chin highlight!)
 const snowMat=new T.MeshStandardMaterial({
  color:'#f2f7ff',roughness:.95,metalness:0,envMapIntensity:.22,
  bumpMap:snowBump,bumpScale:.0045
 })
 const snowSkirtMat=new T.MeshStandardMaterial({color:'#e5effc',roughness:.96,bumpMap:snowBump,bumpScale:.003})
 const eyeMat=new T.MeshStandardMaterial({color:'#191012',roughness:.18,metalness:.05})
 const glintMat=new T.MeshBasicMaterial({color:'#ffffff',toneMapped:false})
 const coalMat=new T.MeshStandardMaterial({color:'#241b1a',roughness:.82})
 const blushMat=new T.MeshBasicMaterial({color:'#ff6b80',transparent:true,opacity:.64,depthWrite:false})
 const carrotMat=new T.MeshStandardMaterial({color:'#f27824',roughness:.74,bumpMap:snowBump,bumpScale:.002})
 const hatMat=new T.MeshStandardMaterial({map:knitMap,bumpMap:knitBump,bumpScale:.007,roughness:.88})
 const cuffMat=new T.MeshStandardMaterial({color:'#a81e28',map:knitMap,bumpMap:knitBump,bumpScale:.009,roughness:.90})
 const pomMat=new T.MeshStandardMaterial({color:'#fff9ef',roughness:.96,bumpMap:snowBump,bumpScale:.006})
 const scarfMat=new T.MeshStandardMaterial({map:scarfMap,bumpMap:knitBump,bumpScale:.006,roughness:.88})
 const twigMat=new T.MeshStandardMaterial({color:'#4f301e',roughness:.92,bumpMap:snowBump,bumpScale:.003})
 const buttonMat=new T.MeshStandardMaterial({color:'#3d2316',roughness:.70})
 const hollyMat=new T.MeshStandardMaterial({color:'#236b3e',roughness:.68})
 const berryMat=new T.MeshStandardMaterial({color:'#e02834',roughness:.32})

 // Sculpted gently lumpy organic snow sphere helper
 const makeSnowBall=(rx,ry,rz,seg=28,seed=1)=>{
  const geo=new T.SphereGeometry(1,seg,Math.round(seg*.75))
  const p=geo.attributes.position
  for(let i=0;i<p.count;i++){
   let x=p.getX(i),y=p.getY(i),z=p.getZ(i)
   // Subtle hand-packed organic irregularity + soft flat-bottom gravity settle
   const lump=1+.026*sin(x*5.2+seed)+.020*cos(y*4.8-z*4.1+seed*2)+.014*sin((x+z)*8.3)
   if(y<-.55)y=-.55+(y+.55)*.68
   p.setXYZ(i,x*rx*lump,y*ry*lump,z*rz*lump)
  }
  geo.computeVertexNormals()
  const m=new T.Mesh(geo,snowMat);m.castShadow=m.receiveShadow=true;return m
 }

 // Soft nestled ground snow-mound skirt so snowman sits warmly IN the snowdrift (never floating!)
 const moundGeo=new T.CylinderGeometry(.17,.265,.065,24,2)
 {
  const mp=moundGeo.attributes.position
  for(let i=0;i<mp.count;i++){
   const x=mp.getX(i),y=mp.getY(i),z=mp.getZ(i)
   const a=Math.atan2(z,x),r=Math.hypot(x,z)
   const w=1+.08*sin(a*3+1.2)+.05*cos(a*5-.7)
   mp.setXYZ(i,x*w,y+.032+(r>.20?-.015:0),z*w)
  }
  moundGeo.computeVertexNormals()
 }
 const mound=new T.Mesh(moundGeo,snowSkirtMat);mound.receiveShadow=true;g.add(mound)

 // Chubby pear-shaped belly + adorable round anime head
 const belly=makeSnowBall(.205,.192,.192,30,1.4)
 belly.position.set(0,.192,0);g.add(belly)
 const head=makeSnowBall(.152,.138,.145,30,4.7)
 head.position.set(0,.488,0);g.add(head)

 // ---- Adorable Anime Snowman Face (glossy sparkling eyes + rosy cheek blush + curved ribbed carrot nose + pebble smile!)
 for(const s of [-1,1]){
  // Glossy dark espresso oval eye (scaled cleanly for crisp anime readability on mobile!)
  const eye=new T.Mesh(new T.SphereGeometry(.0215,16,12),eyeMat)
  eye.scale.set(.92,1.15,.62)
  eye.position.set(s*.052,.520,.135);eye.rotation.y=s*.28;g.add(eye)
  // Big crisp anime primary star catchlight + secondary lower catchlight ✨
  const gl1=new T.Mesh(new T.SphereGeometry(.0072,10,8),glintMat)
  gl1.position.set(s*.052-.0062,.529,.1475);g.add(gl1)
  const gl2=new T.Mesh(new T.SphereGeometry(.0034,8,6),glintMat)
  gl2.position.set(s*.052+.0055,.513,.1468);g.add(gl2)
  // Soft rosy pink anime cheek blush oval nestled right below eyes (matching Em & Anh!)
  const blush=new T.Mesh(new T.CircleGeometry(.027,16),blushMat)
  blush.scale.set(1.32,.76,1)
  blush.position.set(s*.085,.486,.126)
  blush.rotation.set(.08,s*.52,0);g.add(blush)
 }
 // Sculpted curved organic carrot nose with tiny ring ridges
 const carrotCurve=new T.CatmullRomCurve3([V(0,.498,.138),V(.003,.496,.182),V(.008,.491,.226),V(.013,.485,.252)])
 const noseSegs=14,noseRad=12,nPos=[],nIdx=[]
 const cFrames=carrotCurve.computeFrenetFrames(noseSegs,false)
 for(let i=0;i<=noseSegs;i++){
  const u=i/noseSegs,pt=carrotCurve.getPoint(u)
  const rib=1+.08*sin(u*PI*9)
  const r=Math.max(.0022,.020*(1-Math.pow(u,.86))*rib)
  for(let j=0;j<=noseRad;j++){
   const th=(j/noseRad)*PI*2
   const off=cFrames.normals[i].clone().multiplyScalar(cos(th)*r).addScaledVector(cFrames.binormals[i],sin(th)*r)
   nPos.push(pt.x+off.x,pt.y+off.y,pt.z+off.z)
  }
 }
 for(let i=0;i<noseSegs;i++)for(let j=0;j<noseRad;j++){
  const a=i*(noseRad+1)+j,b=a+noseRad+1;nIdx.push(a,b,a+1,a+1,b,b+1)
 }
 const noseGeo=new T.BufferGeometry()
 noseGeo.setAttribute('position',new T.Float32BufferAttribute(nPos,3));noseGeo.setIndex(nIdx);noseGeo.computeVertexNormals()
 const nose=new T.Mesh(noseGeo,carrotMat);nose.castShadow=true;g.add(nose)

 // Happy curved smile of 7 cozy charcoal pebbles
 for(let i=-3;i<=3;i++){
  const u=i/3,a=u*.46
  const pb=new T.Mesh(new T.DodecahedronGeometry(.0078-.0012*Math.abs(u),1),coalMat)
  pb.scale.set(1.1,.95,.75)
  pb.position.set(sin(a)*.144,.456+.018*u*u,cos(a)*.142-.004)
  g.add(pb)
 }

 // ---- Jaunty Hand-Knitted Cable-Ribbed Crimson Beanie + Holly & Berries + Fluffy Yarn Pom-Pom ----
 const hatGroup=new T.Group()
 hatGroup.position.set(0,.568,-.005)
 hatGroup.rotation.set(-.10,.08,-.13) // Cute jaunty tilt!
 const domeGeo=new T.SphereGeometry(.152,26,18,0,PI*2,0,PI*.58)
 {
  const dp=domeGeo.attributes.position
  for(let i=0;i<dp.count;i++){
   const x=dp.getX(i),y=dp.getY(i),z=dp.getZ(i)
   const h=Math.max(0,y/.152)
   // Slightly slouchy knitted dome silhouette
   const slouch=1+.05*sin(Math.atan2(z,x)*12)*(1-h)
   dp.setXYZ(i,x*slouch,y*(1.05+.12*h),z*slouch-.022*h*h)
  }
  domeGeo.computeVertexNormals()
 }
 const dome=new T.Mesh(domeGeo,hatMat);dome.castShadow=true;hatGroup.add(dome)
 // Thick rolled ribbed knit cuff around brow
 const cuff=new T.Mesh(new T.TorusGeometry(.146,.032,12,28),cuffMat)
 cuff.rotation.x=PI/2;cuff.scale.set(1.02,1.02,1.18);cuff.position.y=.006;cuff.castShadow=true;hatGroup.add(cuff)
 // Multi-tuft fluffy cream-white yarn pom-pom at crown
 const pomGroup=new T.Group();pomGroup.position.set(0,.185,-.028)
 const pomParts=[new T.SphereGeometry(.044,14,12)]
 for(let i=0;i<11;i++){
  const a=i*2.399,el=(hash(i*5.1)-.4)*1.3,r=.030
  pomParts.push(new T.SphereGeometry(.019+.006*hash(i*9.3),8,6).translate(cos(a)*cos(el)*r,sin(el)*r,sin(a)*cos(el)*r))
 }
 const pom=new T.Mesh(mergeGeometries(pomParts),pomMat);pom.castShadow=true;pomGroup.add(pom);hatGroup.add(pomGroup)
 // Tiny Christmas holly sprig + 2 bright red winter berries tucked into beanie cuff!
 const holly=new T.Group();holly.position.set(.108,.024,.106);holly.rotation.set(.2,.6,-.2)
 for(const ang of [-.42,.42]){
  const lf=new T.Mesh(new T.ConeGeometry(.015,.046,4),hollyMat)
  lf.scale.set(1,1,.32);lf.rotation.z=ang+PI/2;lf.position.set(cos(ang)*.018,sin(ang)*.014,0);holly.add(lf)
 }
 for(const [bx,by,bz] of [[0,0,.008],[.011,.008,.006],[-.008,.010,.006]]){
  const br=new T.Mesh(new T.SphereGeometry(.0075,8,8),berryMat);br.position.set(bx,by,bz);holly.add(br)
 }
 hatGroup.add(holly)
 g.add(hatGroup)

 // ---- Cozy Knitted Striped Wool Scarf + Soft Draped Fringed Tails ----
 const neckScarf=new T.Mesh(new T.TorusGeometry(.134,.034,12,28),scarfMat)
 neckScarf.rotation.x=PI/2;neckScarf.position.set(0,.365,0);neckScarf.scale.set(1.04,1.02,1.16);neckScarf.castShadow=true;g.add(neckScarf)
 const knot=new T.Mesh(new T.SphereGeometry(.035,12,10),scarfMat)
 knot.scale.set(1.15,.9,.85);knot.position.set(-.075,.355,.130);g.add(knot)
 // Two softly curving draped scarf ends with cute little yarn fringe tassels
 const addTail=(pts,w)=>{
  const curve=new T.CatmullRomCurve3(pts)
  const tube=new T.TubeGeometry(curve,14,w,8,false)
  tube.scale(1.15,1,.48)
  const m=new T.Mesh(tube,scarfMat);m.castShadow=true;g.add(m)
  const end=pts.at(-1)
  for(let k=-2;k<=2;k++){
   const fr=new T.Mesh(new T.CylinderGeometry(.003,.0025,.024,4),pomMat)
   fr.position.set(end.x+k*.009,end.y-.014,end.z);fr.rotation.z=k*.14;g.add(fr)
  }
 }
 addTail([V(-.075,.35,.134),V(-.112,.29,.152),V(-.125,.21,.158),V(-.115,.15,.150)],.024)
 addTail([V(-.065,.345,.132),V(-.048,.285,.156),V(-.040,.225,.162)],.021)

 // ---- 3 Carved Dark-Walnut Belly Buttons with Tiny Thread Cross-Stitch ----
 const stitchMat=new T.MeshBasicMaterial({color:'#e8d5b8'})
 for(const [y,z] of [[.285,.186],[.212,.200],[.140,.192]]){
  const btn=new T.Mesh(new T.CylinderGeometry(.0165,.0175,.011,14),buttonMat)
  btn.rotation.x=PI/2+(y-.21)*1.4;btn.position.set(0,y,z);g.add(btn)
  for(const r of [PI/4,-PI/4]){
   const st=new T.Mesh(new T.BoxGeometry(.011,.0025,.003),stitchMat)
   st.position.set(0,y,z+.006);st.rotation.z=r;g.add(st)
  }
 }

 // ---- Natural Curved Birch-Twig Arms with 3 Forked Twig Fingers! ----
 for(const s of [-1,1]){
  const armCurve=new T.CatmullRomCurve3([
   V(s*.175,.285,.015),V(s*.245,.312,.038),V(s*.310,.356,.052)
  ])
  const arm=new T.Mesh(new T.TubeGeometry(armCurve,10,.0095,7,false),twigMat)
  arm.castShadow=true;g.add(arm)
  // 3 natural forked twig fingers at each hand tip
  const tip=V(s*.305,.352,.050)
  for(const [dx,dy,dz,len] of [[.042,.034,.010,.048],[.020,.052,.005,.046],[.046,-.012,.015,.038]]){
   const fCurve=new T.CatmullRomCurve3([tip,tip.clone().add(V(s*dx*.55,dy*.55,dz*.55)),tip.clone().add(V(s*dx,dy,dz))])
   const fg=new T.Mesh(new T.TubeGeometry(fCurve,6,.0048,5,false),twigMat)
   fg.castShadow=true;g.add(fg)
  }
 }

 return g
}

// ============================================================================
// 2. ARTISAN SWISS ALPINE TIMBER CHALET (replaces flat brown box cabins!)
// ============================================================================
export function createAlpineChalet(glowTex,seed=1){
 const {snowBump,logMap,logBump,stoneMap,winMap,smokeTex}=getSharedTextures()
 const g=new T.Group();g.name='AlpineChalet'

 const logMat=new T.MeshStandardMaterial({map:logMap,bumpMap:logBump,bumpScale:.014,roughness:.84})
 const darkWood=new T.MeshStandardMaterial({color:'#3b2316',roughness:.82,bumpMap:logBump,bumpScale:.006})
 const trimWood=new T.MeshStandardMaterial({color:'#5a3622',roughness:.80})
 const stoneMat=new T.MeshStandardMaterial({map:stoneMap,bumpMap:snowBump,bumpScale:.010,roughness:.92})
 const snowRoofMat=new T.MeshStandardMaterial({color:'#e8f1fc',roughness:.93,bumpMap:snowBump,bumpScale:.006})
 const icicleMat=new T.MeshStandardMaterial({color:'#d8f0ff',roughness:.14,metalness:.08,transparent:true,opacity:.86})
 const winMat=new T.MeshBasicMaterial({map:winMap,toneMapped:false})
 const shutterMat=new T.MeshStandardMaterial({color:'#2d4d42',roughness:.78})
 const wreathMat=new T.MeshStandardMaterial({color:'#1f5c3a',roughness:.82})
 const bowMat=new T.MeshStandardMaterial({color:'#d43038',roughness:.55})

 // ---- Helper to batch static meshes per material inside a chalet (cuts draw calls ~85% for 60fps mobile!)
 const buckets=new Map()
 const put=(mat,geo,pos,rot,sc)=>{
  const gg=geo.index?geo.toNonIndexed():geo.clone()
  if(gg.attributes.uv&&mat!==logMat&&mat!==stoneMat&&mat!==winMat&&mat!==snowRoofMat&&mat!==darkWood)gg.deleteAttribute('uv')
  const m=new T.Matrix4().compose(
   pos?V(...pos):V(0,0,0),
   rot?new T.Quaternion().setFromEuler(new T.Euler(...rot)):new T.Quaternion(),
   sc?V(...sc):V(1,1,1)
  )
  gg.applyMatrix4(m)
  if(!buckets.has(mat))buckets.set(mat,[])
  buckets.get(mat).push(gg)
 }

 // 1. Soft snowdrift skirt + alpine river-stone cobblestone foundation plinth
 put(snowRoofMat,new T.CylinderGeometry(.76,.98,.11,16),[0,.04,0],null,[1.12,1,.88])
 put(stoneMat,new T.BoxGeometry(1.26,.19,.98),[0,.10,0])

 // 2. Horizontal cedar-log main body + notched dark-walnut corner log joints
 put(logMat,new T.BoxGeometry(1.20,.76,.92),[0,.56,0])
 for(const sx of [-1,1])for(const sz of [-1,1]){
  put(darkWood,new T.BoxGeometry(.09,.78,.09),[sx*.60,.56,sz*.46])
  for(let r=0;r<5;r++){
   put(trimWood,new T.CylinderGeometry(.038,.038,.12,7),[sx*.635,.26+r*.145,sz*.44],[0,0,PI/2])
  }
 }

 // 3. Triangular cedar gable + exposed A-frame timber truss beams under overhanging roof!
 const tri=new T.Shape();tri.moveTo(-.62,0);tri.lineTo(.62,0);tri.lineTo(0,.58);tri.closePath()
 put(logMat,new T.ExtrudeGeometry(tri,{depth:.92,bevelEnabled:false}),[0,.93,-.46])
 put(darkWood,new T.BoxGeometry(1.30,.055,.06),[0,.93,.48])
 put(darkWood,new T.BoxGeometry(.052,.52,.055),[0,1.20,.48])
 for(const s of [-1,1])put(darkWood,new T.BoxGeometry(.26,.042,.045),[s*.15,1.06,.48],[0,0,s*.72])

 // 4. Thick sculpted organic pillowy snow-blanket roof + timber bargeboards + glistening icicles!
 const makeRoofSnowGeo=()=>{
  const geo=new T.BoxGeometry(.96,.13,1.20,10,2,10),p=geo.attributes.position
  for(let i=0;i<p.count;i++){
   let x=p.getX(i),y=p.getY(i),z=p.getZ(i)
   const u=x/.48,v=z/.60,puff=(1-.25*u*u)*(1-.18*v*v)
   const wave=.018*sin(z*8.5+seed)+.014*cos(x*7.2+seed*2)
   if(y>0)y=y*(.72+.52*puff)+wave;else y=y-.012*(1-Math.abs(u))
   p.setXYZ(i,x,y,z)
  }
  geo.computeVertexNormals();return geo
 }
 for(const s of [-1,1]){
  put(snowRoofMat,makeRoofSnowGeo(),[s*.35,1.23,0],[0,0,-s*.74])
  put(darkWood,new T.BoxGeometry(.94,.065,1.14),[s*.34,1.16,0],[0,0,-s*.74])
  for(let k=0;k<6;k++){
   const f=(k+.5)/6,ix=s*(.08+f*.64),iy=1.44-f*.58
   const iLen=.045+.055*hash(seed*11+k*7+s)
   put(icicleMat,new T.ConeGeometry(.012,iLen,5),[ix,iy-iLen*.5,.58],[PI,0,0])
  }
 }
 put(snowRoofMat,new T.CylinderGeometry(.072,.072,1.20,10),[0,1.53,0],[PI/2,0,0])

 // 5. Stacked cobblestone river-stone chimney + snow rim cap + animated rising chimney smoke wisps!
 put(stoneMat,new T.BoxGeometry(.21,.48,.21),[.32,1.38,-.16])
 put(darkWood,new T.BoxGeometry(.25,.055,.25),[.32,1.62,-.16])
 put(snowRoofMat,new T.CylinderGeometry(.12,.145,.065,10),[.32,1.66,-.16],null,[1.1,1,1.1])
 const smokePuffs=[]
 for(let i=0;i<5;i++){
  const sp=new T.Sprite(new T.SpriteMaterial({map:smokeTex,transparent:true,opacity:0,depthWrite:false}))
  sp.position.set(.32,1.72,-.16);g.add(sp)
  smokePuffs.push({sp,ph:i/5+hash(seed*5.3)*.4})
 }

 // 6. Recessed cozy hearth-lit multi-pane windows + shutters + snow-dusted sills!
 const addWindow=(wx,wy,w,h,withShutters=true)=>{
  put(darkWood,new T.BoxGeometry(w+.065,h+.065,.045),[wx,wy,.462])
  put(winMat,new T.PlaneGeometry(w,h),[wx,wy,.486])
  put(darkWood,new T.BoxGeometry(.020,h,.016),[wx,wy,.490])
  put(darkWood,new T.BoxGeometry(w,.020,.016),[wx,wy,.490])
  put(trimWood,new T.BoxGeometry(w+.11,.036,.075),[wx,wy-h/2-.022,.485])
  put(snowRoofMat,new T.SphereGeometry(1,10,8),[wx,wy-h/2+.002,.50],null,[(w+.09)*.52,.024,.035])
  if(withShutters){
   for(const s of [-1,1])put(shutterMat,new T.BoxGeometry(w*.34,h+.02,.022),[wx+s*(w*.68+.025),wy,.476])
  }
 }
 addWindow(-.34,.58,.24,.24,true)
 addWindow(.34,.58,.24,.24,true)
 addWindow(0,1.16,.20,.20,false)

 // 7. Arched timber front door + covered mini porch awning + miniature Christmas wreath + warm porch lantern!
 put(darkWood,new T.BoxGeometry(.29,.48,.045),[0,.42,.465])
 put(trimWood,new T.BoxGeometry(.23,.44,.03),[0,.41,.478])
 put(winMat,new T.PlaneGeometry(.11,.13),[0,.50,.496])
 put(wreathMat,new T.TorusGeometry(.045,.014,6,14),[0,.49,.502])
 put(bowMat,new T.BoxGeometry(.028,.018,.012),[0,.535,.512])
 put(snowRoofMat,new T.BoxGeometry(.42,.055,.22),[0,.70,.56],[.22,0,0])
 put(darkWood,new T.BoxGeometry(.40,.03,.20),[0,.67,.55],[.22,0,0])
 for(const sx of [-1,1])put(darkWood,new T.CylinderGeometry(.016,.020,.50,7),[sx*.18,.42,.63])
 for(const [mat,list] of buckets){
  const merged=mergeGeometries(list,false)
  const mesh=new T.Mesh(merged,mat)
  if(mat===logMat||mat===snowRoofMat){mesh.castShadow=mesh.receiveShadow=true}
  g.add(mesh)
 }
 // Warm golden porch lamp beside the door
 const pLamp=new T.Mesh(new T.SphereGeometry(.024,8,8),new T.MeshBasicMaterial({color:'#ffefad',toneMapped:false}))
 pLamp.position.set(.175,.57,.51);g.add(pLamp)

 // 8. Warm golden fairy-light eaves garland + soft cozy cabin glow halo
 const ePts=[]
 for(let i=-7;i<=7;i++){
  const u=i/7,sag=.03*sin(Math.abs(u)*PI*3)
  ePts.push(V(u*.70,1.48-Math.abs(u)*.62-sag,.60))
 }
 const eMat=new T.PointsMaterial({map:glowTex,size:.16,color:'#ffe5a3',transparent:true,opacity:1,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false})
 g.add(new T.Points(new T.BufferGeometry().setFromPoints(ePts),eMat))
 const halo=new T.Sprite(new T.SpriteMaterial({map:glowTex,color:'#ffb24a',transparent:true,opacity:.26,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}))
 halo.position.set(0,.56,.78);halo.scale.set(2.0,1.3,1);g.add(halo)

 g.userData={
  seed,
  update(t,windX=.25){
   for(let i=0;i<smokePuffs.length;i++){
    const s=smokePuffs[i],f=((t*.19+s.ph)%1)
    s.sp.position.set(.32+f*(.24+windX*.22)+sin(t*1.6+i*2.1)*.04,1.72+f*.78,-.16+cos(t*1.2+i)*.04)
    const sc=.10+f*.26
    s.sp.scale.set(sc,sc,1)
    s.sp.material.opacity=sin(PI*f)*.42
   }
  }
 }
 return g
}

// ============================================================================
// 3. ARTISAN SNOW-CAPPED CEDAR WOOD SIGN ("Nói thẳng nhé! ♥", "YAY 2027!")
// ============================================================================
export function createArtisanWoodSign(line1,line2='',w=.39,h=.225){
 const {snowBump}=getSharedTextures()
 const g=new T.Group()
 const c=document.createElement('canvas');c.width=384;c.height=224
 const x=c.getContext('2d')
 // Warm honey-cedar plank gradient
 const bg=x.createLinearGradient(0,0,0,224)
 bg.addColorStop(0,'#e2b27b');bg.addColorStop(.5,'#d2995f');bg.addColorStop(1,'#bc7f47')
 x.fillStyle=bg;x.fillRect(0,0,384,224)
 // Delicate horizontal wood-grain lines
 x.strokeStyle='rgba(92,50,24,.15)';x.lineWidth=2.5
 for(let i=1;i<8;i++){
  const y=i*28;x.beginPath();x.moveTo(10,y);x.bezierCurveTo(130,y+sin(i)*4,260,y-sin(i)*4,374,y);x.stroke()
 }
 // Carved double border frame + brass corner rivets
 x.strokeStyle='#5a3118';x.lineWidth=14;x.strokeRect(7,7,370,210)
 x.strokeStyle='rgba(255,232,195,.42)';x.lineWidth=3;x.strokeRect(17,17,350,190)
 for(const [nx,ny] of [[28,28],[356,28],[28,196],[356,196]]){
  x.fillStyle='#593218';x.beginPath();x.arc(nx+1,ny+2,5.5,0,PI*2);x.fill()
  x.fillStyle='#f0c46c';x.beginPath();x.arc(nx,ny,4.8,0,PI*2);x.fill()
 }
 // Crisp dark-espresso lettering with subtle warm highlight
 x.textAlign='center';x.textBaseline='middle'
 x.font='800 54px "Be Vietnam Pro",-apple-system,sans-serif'
 const drawLine=(txt,yy)=>{
  x.fillStyle='rgba(255,236,204,.45)';x.fillText(txt,192,yy+2)
  x.fillStyle='#3d1c0f';x.fillText(txt,192,yy)
 }
 if(line2){drawLine(line1,82);drawLine(line2,148)}
 else drawLine(line1,114)
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4

 const board=new T.Mesh(new T.BoxGeometry(w,h,.026),new T.MeshStandardMaterial({color:'#6b3f22',roughness:.84}))
 const face=new T.Mesh(new T.PlaneGeometry(w-.018,h-.018),new T.MeshStandardMaterial({map:tex,roughness:.76}))
 face.position.z=.014
 g.add(board,face)
 // Cute sculpted 3D snow cushion perched along the top edge of the sign!
 const snowMat=new T.MeshStandardMaterial({color:'#eef6ff',roughness:.94,bumpMap:snowBump,bumpScale:.003})
 for(const [ox,rx,ry] of [[-w*.28,.085,.020],[0,.105,.024],[w*.27,.082,.019]]){
  const cap=new T.Mesh(new T.SphereGeometry(1,12,8),snowMat)
  cap.scale.set(rx,ry,.024);cap.position.set(ox,h/2+.006,.004);g.add(cap)
 }
 return g
}
