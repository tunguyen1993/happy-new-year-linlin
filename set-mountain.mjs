// Studio-Illustration Anime Mountain 2026 for Scenes 16–17 (faithful to 15_mountain_2026.jpg):
//   - High-res sculpted craggy alpine peak (96x56) with 3D Voronoi/faceted granite cliff planes & vertical fissures (analytical gradient, ZERO pixelation!)
//   - Rich exposed alpine granite cliff walls (deep indigo crevices + twilight slate + chiseled warm granite-brown + crisp snow-dusted ledges)
//   - Natural terraced 3D S-curve snow trail + 12 golden month-stars (Tháng 1 → Tháng 12) with 4-point diamond cross-flares ✨ blooming underfoot!
//   - Heroic tall swallowtail cloth Flag2026 (1024x512 ornate gold-trimmed velvet banner + gleaming metallic finial)
//   - Miniature foothill pines + misty alpine valleys + twinkling golden village light ribbons clearly visible on BOTH flanks!
import * as T from 'three'

const V=(...a)=>new T.Vector3(...a),C=c=>new T.Color(c),sin=Math.sin,cos=Math.cos,PI=Math.PI
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x))
const ss=(t,a,b)=>{const x=clamp((t-a)/(b-a));return x*x*(3-2*x)}
const hash=i=>{const s=sin(i*127.1+3.7)*43758.5453;return s-Math.floor(s)}

function h3(x,y,z){const s=sin(x*127.1+y*311.7+z*74.7)*43758.5453;return s-Math.floor(s)}
function vn3(x,y,z){
 const ix=Math.floor(x),iy=Math.floor(y),iz=Math.floor(z)
 let fx=x-ix,fy=y-iy,fz=z-iz
 fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);fz=fz*fz*(3-2*fz)
 const n000=h3(ix,iy,iz),n100=h3(ix+1,iy,iz),n010=h3(ix,iy+1,iz),n110=h3(ix+1,iy+1,iz)
 const n001=h3(ix,iy,iz+1),n101=h3(ix+1,iy,iz+1),n011=h3(ix,iy+1,iz+1),n111=h3(ix+1,iy+1,iz+1)
 const x00=n000+(n100-n000)*fx,x10=n010+(n110-n010)*fx
 const x01=n001+(n101-n001)*fx,x11=n011+(n111-n011)*fx
 return (x00+(x10-x00)*fy)*(1-fz)+(x01+(x11-x01)*fy)*fz
}
function ridge3(x,y,z){
 let v=0,a=.55,f=1
 for(let i=0;i<3;i++){
  const n=1-Math.abs(vn3(x*f,y*f,z*f)*2-1)
  v+=n*n*a;f*=2.12;a*=.48
 }
 return v
}

export const MTN_Z=-2.50
export const MTN_H=1.66

// Timing of Em's 12 footsteps (12 months of 2026: Tháng 1 at 121.20 s -> Tháng 12 summit at 131.65 s!)
export const STEP_T0=121.20
export const STEP_DT=0.95
export const STEP_H=[.04,.13,.22,.31,.40,.49,.58,.67,.76,.84,.92,1.00]

const TRAIL_SPLINE=new T.SplineCurve([
 new T.Vector2(.02,.00),
 new T.Vector2(.16,.14),
 new T.Vector2(-.06,.26),
 new T.Vector2(-.34,.39),
 new T.Vector2(-.07,.53),
 new T.Vector2(.24,.68),
 new T.Vector2(.12,.82),
 new T.Vector2(-.05,.94),
 new T.Vector2(-.06,1.00)
])
const TRAIL_SAMPLES=TRAIL_SPLINE.getPoints(160)
export function trailXAt(h){
 const target=clamp(h,0,1)
 for(let i=1;i<TRAIL_SAMPLES.length;i++){
  const a=TRAIL_SAMPLES[i-1],b=TRAIL_SAMPLES[i]
  if(b.y>=target||i===TRAIL_SAMPLES.length-1){
   const u=clamp((target-a.y)/Math.max(1e-5,b.y-a.y))
   return a.x+(b.x-a.x)*u
  }
 }
 return -.06
}

function cliffRadius(hFrac,ang){
 const u=1-hFrac
 const rxBase=.39+1.52*Math.pow(u,1.26)
 const rzBase=.35+1.04*Math.pow(u,1.24)
 const leftSweep=Math.exp(-Math.pow((ang+1.26)/.72,2))*.48*Math.pow(u,1.08)
 const rightButtress=Math.exp(-Math.pow((ang-1.18)/.55,2))*.22*ss(hFrac,.06,.48)*(1-ss(hFrac,.66,.92))
 const sx=sin(ang)*1.45,sz=cos(ang)*1.45,sy=hFrac*2.8
 const rNoise=(ridge3(sx+3.1,sy+1.4,sz+2.2)-.48)
 const terrace=.052*sin(hFrac*PI*5.4+sin(ang*2.5+.5)*1.25)
 const detailMask=(1-ss(hFrac,.87,1.))*ss(hFrac,0,.08)
 const crag=detailMask*(.46*rNoise+terrace)
 return {
  rx:rxBase+leftSweep+rightButtress+crag*1.08,
  rz:rzBase+leftSweep*.50+rightButtress*.66+crag*.76
 }
}

function cliffPoint(hFrac,ang){
 const {rx,rz}=cliffRadius(hFrac,ang)
 return V(sin(ang)*rx,hFrac*MTN_H,cos(ang)*rz)
}

function solveFrontAng(h,targetX){
 let ang=clamp(targetX/Math.max(.34,cliffRadius(h,0).rx),-.95,.95)
 for(let k=0;k<5;k++){
  const {rx}=cliffRadius(h,ang)
  const err=sin(ang)*rx-targetX
  ang=clamp(ang-err/Math.max(.26,cos(ang)*rx),-1.20,1.20)
 }
 return ang
}

function trailCrestLocal(h){
 const u=clamp((h-.005)/.935,0,1)
 const tx=trailXAt(h)
 const ang=solveFrontAng(h,tx)
 const p=cliffPoint(h,ang)
 const out=V(sin(ang),.24,cos(ang)).normalize()
 const baseFeather=ss(u,0,.10)
 const puff=(.120+.016*sin(u*22.+.01))*(.35+.65*baseFeather)+.012
 const pt=p.clone().addScaledVector(out,puff)
 pt.y+=.038*baseFeather-.018*(1-baseFeather)
 return {pt,ang,out}
}

export function getMountainSteps(){
 return STEP_H.map((h,i)=>{
  const t=STEP_T0+i*STEP_DT
  if(i===STEP_H.length-1){
   return {i,t,h,at:[-.06,1.65,-2.38],yaw:.06,star:[-.06,1.63,-2.08]}
  }
  const {pt,out}=trailCrestLocal(h)
  const wx=pt.x,wy=Math.max(.02,pt.y-.02),wz=MTN_Z+pt.z+.06
  const hNext=STEP_H[Math.min(STEP_H.length-1,i+1)]
  const dx=trailXAt(hNext)-trailXAt(h)
  const yaw=clamp(dx*2.4,-.78,.78)
  const sp=pt.clone().addScaledVector(out,.055)
  return {i,t,h,at:[wx,wy,wz],yaw,star:[sp.x,sp.y+.02,MTN_Z+sp.z]}
 })
}

function makeSwallowtailFlagTex(){
 const c=document.createElement('canvas');c.width=1024;c.height=512
 const x=c.getContext('2d')
 x.clearRect(0,0,1024,512)

 const drawBannerPath=(ctx,inset=0)=>{
  const l=16+inset,r=1004-inset*1.35,notchX=864-inset*.8
  const topY=38+inset,botY=474-inset
  ctx.beginPath()
  ctx.moveTo(l,topY)
  ctx.bezierCurveTo(330,10+inset,680,76+inset,r,42+inset)
  ctx.quadraticCurveTo(920,165,notchX,256)
  ctx.quadraticCurveTo(920,347,r,470-inset)
  ctx.bezierCurveTo(680,502-inset,330,438-inset,l,botY)
  ctx.closePath()
 }

 drawBannerPath(x,0)
 x.save();x.clip()

 const bg=x.createLinearGradient(0,20,1000,490)
 bg.addColorStop(0,'#cf3a32')
 bg.addColorStop(.32,'#bd2c2a')
 bg.addColorStop(.68,'#a32024')
 bg.addColorStop(1,'#7d151b')
 x.fillStyle=bg;x.fillRect(0,0,1024,512)

 const folds=[
  [180,120,'rgba(255,220,180,.18)'],
  [380,115,'rgba(68,8,14,.20)'],
  [585,130,'rgba(255,225,185,.19)'],
  [795,120,'rgba(62,8,14,.22)']
 ]
 for(const [cx,w,col] of folds){
  const g=x.createLinearGradient(cx-w,0,cx+w,0)
  g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.5,col);g.addColorStop(1,'rgba(0,0,0,0)')
  x.fillStyle=g;x.fillRect(0,0,1024,512)
 }
 x.fillStyle='rgba(255,245,225,.028)'
 for(let y=0;y<512;y+=6)x.fillRect(0,y,1024,2)

 const drawTrim=(inset,width,color)=>{
  x.strokeStyle=color;x.lineWidth=width;x.lineCap='round';x.lineJoin='round'
  x.beginPath()
  x.moveTo(22+inset,38+inset)
  x.bezierCurveTo(330,10+inset,680,76+inset,988-inset,42+inset)
  x.stroke()
  x.beginPath()
  x.moveTo(22+inset,474-inset)
  x.bezierCurveTo(330,438-inset,680,502-inset,988-inset,470-inset)
  x.stroke()
 }
 drawTrim(26,22,'rgba(85,18,14,.45)')
 drawTrim(24,18,'#ecc05a')
 drawTrim(24,7,'#fff2b2')
 drawTrim(52,5,'#d79e3e')

 const hg=x.createLinearGradient(16,0,54,0)
 hg.addColorStop(0,'#7c171a');hg.addColorStop(.6,'rgba(120,24,26,.45)');hg.addColorStop(1,'rgba(0,0,0,0)')
 x.fillStyle=hg;x.fillRect(16,0,46,512)

 x.save()
 x.translate(456,262)
 x.rotate(.018)
 x.textAlign='center';x.textBaseline='middle'
 x.font='800 228px "Arial Rounded MT Bold","Hiragino Maru Gothic ProN","Be Vietnam Pro",system-ui,sans-serif'
 x.fillStyle='rgba(66,10,12,.58)'
 x.fillText('2026',7,10)
 x.lineWidth=14;x.strokeStyle='#7a3b14';x.lineJoin='round'
 x.strokeText('2026',0,0)
 const tg=x.createLinearGradient(0,-105,0,108)
 tg.addColorStop(0,'#fff8ce')
 tg.addColorStop(.32,'#ffe17d')
 tg.addColorStop(.68,'#efb242')
 tg.addColorStop(1,'#c97e24')
 x.fillStyle=tg
 x.fillText('2026',0,0)
 x.lineWidth=3.5;x.strokeStyle='rgba(255,252,226,.55)'
 x.strokeText('2026',-1,-2)
 x.restore()

 x.restore()
 drawBannerPath(x,0)
 x.strokeStyle='#5a1216';x.lineWidth=7;x.lineJoin='round';x.stroke()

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

function makeValleyMistTex(){
 const c=document.createElement('canvas');c.width=256;c.height=128
 const x=c.getContext('2d'),g=x.createRadialGradient(128,74,10,128,74,122)
 g.addColorStop(0,'rgba(176,208,248,.52)')
 g.addColorStop(.52,'rgba(122,162,218,.22)')
 g.addColorStop(1,'rgba(85,120,178,0)')
 x.fillStyle=g;x.fillRect(0,0,256,128)
 return new T.CanvasTexture(c)
}

// ---- LAYER 1: Studio-Illustration Craggy Alpine Granite Peak (3D Voronoi Faceted Cliff Planes + Sharp Vertical Fissures!)
function buildAlpineMountain(starCoords){
 const segA=96,segH=56
 const pos=[],hArr=[],crevArr=[],idx=[]
 for(let ih=0;ih<=segH;ih++){
  const h=ih/segH
  for(let ia=0;ia<=segA;ia++){
   const ang=(ia/segA)*PI*2
   const p=cliffPoint(h,ang)
   const rC=ridge3(sin(ang)*1.45+3.1,h*2.8+1.4,cos(ang)*1.45+2.2)
   const py=h>.95?MTN_H-.01*(1-h)/.05:(p.y-.04*(1-h))
   pos.push(p.x,py,p.z)
   hArr.push(h)
   crevArr.push(clamp(rC,0,1))
  }
 }
 for(let ih=0;ih<segH;ih++){
  for(let ia=0;ia<segA;ia++){
   const a=ih*(segA+1)+ia,b=a+segA+1
   idx.push(a,a+1,b,a+1,b+1,b)
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('aH',new T.Float32BufferAttribute(hArr,1))
 geo.setAttribute('aCrev',new T.Float32BufferAttribute(crevArr,1))
 geo.setIndex(idx)
 geo.computeVertexNormals()

 const trailSamples=[]
 for(let i=0;i<16;i++){
  const h=.05+(i/15)*.88
  const tx=trailXAt(h)
  const ang=solveFrontAng(h,tx)
  const p=cliffPoint(h,ang)
  trailSamples.push(V(p.x,p.y,MTN_Z+p.z))
 }

 const uniforms={
  uTime:{value:0},
  uStarPos:{value:starCoords.map(p=>V(...p))},
  uStarOn:{value:new Array(12).fill(0)},
  uTrailPts:{value:trailSamples}
 }

 const mat=new T.ShaderMaterial({
  uniforms,
  vertexShader:`
   attribute float aH;attribute float aCrev;
   varying vec3 vW;varying vec3 vL;varying vec3 vN;varying float vH;varying float vCrev;
   void main(){
    vL=position;vH=aH;vCrev=aCrev;
    vec4 wp=modelMatrix*vec4(position,1.);vW=wp.xyz;
    vN=normalize(mat3(modelMatrix)*normal);
    gl_Position=projectionMatrix*viewMatrix*wp;
   }`,
  fragmentShader:`
   uniform float uTime;
   uniform vec3 uStarPos[12];uniform float uStarOn[12];
   uniform vec3 uTrailPts[16];
   varying vec3 vW;varying vec3 vL;varying vec3 vN;varying float vH;varying float vCrev;

   float h31(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
   vec3 h33(vec3 p){
    p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6)));
    return fract(sin(p)*43758.5453);
   }
   float vn3(vec3 x){
    vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
    return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
               mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);
   }
   // Fast 3D Voronoi cell edge distance (F2 - F1): carves razor-sharp angular granite planes & deep vertical cliff cracks!
   float voronoiEdge(vec3 x){
    vec3 n=floor(x),f=fract(x);
    float d1=8.,d2=8.;
    for(int k=-1;k<=1;k++)for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
     vec3 g=vec3(float(i),float(j),float(k));
     vec3 o=h33(n+g);
     vec3 r=g+o-f;
     float d=dot(r,r);
     if(d<d1){d2=d1;d1=d;}else if(d<d2){d2=d;}
    }
    return sqrt(d2)-sqrt(d1);
   }
   // Fast ridged strata relief for micro-bump gradient (keeps Voronoi to 1x per pixel instead of 8x -> 5x faster on iPhone GPU!)
   float strataField(vec3 p){
    vec3 qs=vec3(p.x*4.4,p.y*3.2+p.x*.72,p.z*4.4);
    float r1=1.-abs(vn3(qs)*2.-1.);
    float r2=1.-abs(vn3(qs*2.25+vec3(4.3,1.7,2.9))*2.-1.);
    return r1*r1*.68 + r2*r2*.32;
   }

   void main(){
    vec3 N0=normalize(vN);
    vec3 Vdir=normalize(cameraPosition-vW);

    // Single crisp 3D Voronoi cell evaluation + fast 3-tap forward-difference strata gradient (cuts per-pixel GPU cost by ~80%!)
    float e=.022;
    float vEdge=voronoiEdge(vec3(vL.x*3.4,vL.y*2.1+vL.x*.48,vL.z*3.4));
    float sf=strataField(vL);
    float rf=smoothstep(0.,.55,vEdge)*.56 + sf*.44;
    vec3 rGrad=vec3(
     strataField(vL+vec3(e,0.,0.))-sf,
     strataField(vL+vec3(0.,e,0.))-sf,
     strataField(vL+vec3(0.,0.,e))-sf
    )/e;
    vec3 tGrad=rGrad - N0*dot(rGrad,N0);
    float rockRough=smoothstep(.82,.32,N0.y)*smoothstep(.04,.18,vH);
    vec3 N=normalize(N0 - tGrad*(.28*rockRough));

    vec3 Lmoon=normalize(vec3(-.58,.64,.50));
    vec3 Lright=normalize(vec3(.66,.22,.72));
    float ndl=dot(N,Lmoon);
    float ndr=dot(N,Lright);

    // Hand-painted anime granite cliff shading (15_mountain_2026.jpg):
    // Crisp dark ink-indigo cliff cracks -> cold slate faces -> sharp moonlit bevel highlights -> warm ochre-brown granite crags!
    float fissureAO=smoothstep(.02,.24,vEdge);
    float crack=smoothstep(.15,.68,rf);
    float strata=vn3(vec3(vL.x*2.6,vL.y*7.4+vL.x*.9,vL.z*2.6));

    vec3 cCrack=vec3(.09,.14,.25);     // deep blue fissure with visible separation
    vec3 cSlate=vec3(.25,.35,.53);     // layered alpine blue-slate
    vec3 cLitSlate=vec3(.50,.62,.78);  // pale granite bevel catching the night light
    vec3 cBrownDark=vec3(.27,.23,.23); // restrained exposed rock shadow
    vec3 cBrownLit=vec3(.50,.43,.40);  // cool umber granite, closer to the reference

    // Semi-stepped painterly light bands so chiseled rock planes feel hand-illustrated!
    float band1=smoothstep(-.22,.16,ndl);
    float band2=smoothstep(.34,.64,ndl);
    vec3 rock=mix(cCrack,cSlate,band1*(.38+.62*crack));
    rock=mix(rock,cLitSlate,band2*crack*.82);

    float graniteZone=smoothstep(.24,.62,vn3(vL*1.55+vec3(2.1,.4,1.3)))*smoothstep(.16,.84,vH);
    float warmCatch=smoothstep(-.10,.56,ndr)*.62 + smoothstep(.22,.74,crack)*.38;
    vec3 graniteCol=mix(cBrownDark,cBrownLit,clamp(warmCatch*(.58+.42*strata),0.,1.));
    rock=mix(rock,graniteCol,graniteZone*smoothstep(.12,.48,crack)*.84);
    // Crisp dark crevice lines along Voronoi rock-slab seams + subtle frosty rim highlight right next to lit rock ridges!
    rock*=mix(.60,1.08,fissureAO);
    float ridgeRim=smoothstep(.22,.06,vEdge)*smoothstep(.22,.65,ndl);
    rock+=vec3(.14,.20,.30)*ridgeRim*.55;

    // SELECTIVE alpine snow ledges (leaves ~68% rich dark chiseled rock exposed so white S-curve trail pops dramatically!)
    float ledgeSignal=smoothstep(.65,.83,N.y) + smoothstep(.64,.80,N0.y)*.24;
    // Keep windblown diagonal snow as a soft secondary layer. The old range
    // made broad white slabs that read like flat geometry on a phone screen.
    float diagStreak=smoothstep(.72,.92,vn3(vec3(vL.x*2.0+vL.y*2.4,vL.y*3.2-vL.x*1.5,vL.z*2.0)))*smoothstep(.36,.62,N.y);
    float gullyPocket=smoothstep(.34,.16,vCrev)*smoothstep(.38,.60,N.y)*.52;
    float snowScore=ledgeSignal*.85 + diagStreak*.46 + gullyPocket + smoothstep(.88,.98,vH)*.92;
    float frostMask=smoothstep(.50,.80,snowScore);
    float snowMask=smoothstep(.72,.96,snowScore);

    vec3 snowShadow=vec3(.48,.64,.86);
    vec3 snowMid=vec3(.79,.88,.98);
    vec3 snowLit=vec3(.98,.99,1.);
    vec3 snow=mix(snowShadow,snowMid,smoothstep(-.32,.18,dot(N,Lmoon)));
    snow=mix(snow,snowLit,smoothstep(.18,.68,dot(N,Lmoon)));
    // Subtle wind-carved snow sastrugi texture + ice-crystal micro-glints on Mountain 2026 snow ledges
    float mSast=vn3(vec3(vL.x*9.5,vL.y*14.,vL.z*9.5));
    snow*=.94+.10*mSast;
    float mIce=smoothstep(.45,.90,1.-vCrev)*(1.-smoothstep(.0,.5,dot(N,Lmoon)))*smoothstep(.15,.85,vH);
    snow=mix(snow,vec3(.30,.64,.90),mIce*.24);
    float mSpark=h31(floor(vL*34.));
    if(mSpark>.945&&snowMask>.6){
     float tw=.55+.45*sin(uTime*4.2+mSpark*75.);
     snow+=vec3(.95,.98,1.)*tw*pow(max(0.,dot(N,Vdir)),2.)*.35;
    }

    vec3 frosted=mix(rock,vec3(.48,.61,.81),.46);
    vec3 col=mix(rock,frosted,frostMask);
    col=mix(col,snow,snowMask);

    // Cool cast shadow on rock immediately underneath the raised S-curve snow trail!
    float underShadow=0.;
    for(int i=0;i<16;i++){
     vec3 d=vW-uTrailPts[i];
     if(d.y<0.&&d.y>-.22){
      float horiz=length(d.xz);
      underShadow=max(underShadow,exp(-horiz*horiz*15.)*smoothstep(-.22,-.03,d.y));
     }
    }
    col*=mix(1.,.64,underShadow*.80);

    // Seamless blend into foreground snowfield at foot (ZERO bottom seam!)
    float footBlend=smoothstep(.13,.01,vH);
    vec3 groundSnow=mix(vec3(.66,.77,.92),vec3(.82,.89,.98),smoothstep(-.3,.5,dot(N0,Lmoon)));
    col=mix(col,groundSnow,footBlend);

    // Delicate silver-blue moonlit rim along craggy peak silhouettes
    float fres=pow(1.-max(0.,dot(N0,Vdir)),2.8);
    col+=vec3(.13,.21,.37)*fres*smoothstep(.20,.86,vH);

    // Warm golden bounce from the 12 month-stars onto adjacent granite cliffs
    for(int i=0;i<12;i++){
     if(uStarOn[i]>.01){
      float d=length(vW-uStarPos[i]);
      col+=vec3(.94,.66,.24)*uStarOn[i]*exp(-d*d*10.)*.30;
     }
    }
    gl_FragColor=vec4(col,1.);
   }`
 })
 const mesh=new T.Mesh(geo,mat)
 mesh.position.set(0,0,MTN_Z)
 mesh.receiveShadow=true
 return {mesh,uniforms}
}

function makeSnowShaderMat(starCoords){
 const uniforms={
  uTime:{value:0},
  uStarPos:{value:starCoords.map(p=>V(...p))},
  uStarOn:{value:new Array(12).fill(0)}
 }
 const mat=new T.ShaderMaterial({
  uniforms,
  vertexShader:`
   varying vec3 vW;varying vec3 vL;varying vec3 vN;varying float vEdge;varying float vH;
   attribute float aEdge;attribute float aH;
   void main(){
    vL=position;vEdge=aEdge;vH=aH;
    vec4 wp=modelMatrix*vec4(position,1.);vW=wp.xyz;
    vN=normalize(mat3(modelMatrix)*normal);
    gl_Position=projectionMatrix*viewMatrix*wp;
   }`,
  fragmentShader:`
   uniform float uTime;uniform vec3 uStarPos[12];uniform float uStarOn[12];
   varying vec3 vW;varying vec3 vL;varying vec3 vN;varying float vEdge;varying float vH;
   float h31(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
   float vn3(vec3 x){
    vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
    return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
               mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);
   }
   void main(){
    vec3 N0=normalize(vN);
    float e=.028;
    // Multi-scale snow micro-normal: wind-sculpted sastrugi ripples + powdery grain crust
    vec3 p1=vL*5.8,p2=vL*16.5;
    vec3 g=vec3(
     (vn3(p1+vec3(e,0.,0.))-vn3(p1-vec3(e,0.,0.)))*.70+(vn3(p2+vec3(e,0.,0.))-vn3(p2-vec3(e,0.,0.)))*.30,
     (vn3(p1+vec3(0.,e,0.))-vn3(p1-vec3(0.,e,0.)))*.70+(vn3(p2+vec3(0.,e,0.))-vn3(p2-vec3(0.,e,0.)))*.30,
     (vn3(p1+vec3(0.,0.,e))-vn3(p1-vec3(0.,0.,e)))*.70+(vn3(p2+vec3(0.,0.,e))-vn3(p2-vec3(0.,0.,e)))*.30
    )/(2.*e);
    vec3 N=normalize(N0-(g-N0*dot(g,N0))*.095);

    vec3 Vdir=normalize(cameraPosition-vW);
    vec3 Lmoon=normalize(vec3(-.52,.76,.40));
    float ndl=dot(N,Lmoon);
    float powder=vn3(vL*26.);
    // Richer painterly snow shading with icy cyan subsurface shadow + powdery grain micro-contrast
    vec3 shadowCol=vec3(.38,.56,.84);
    vec3 midCol=vec3(.74,.85,.97);
    vec3 litCol=vec3(.95,.98,1.);
    vec3 col=mix(shadowCol,midCol,smoothstep(-.34,.20,ndl));
    col=mix(col,litCol,smoothstep(.20,.70,ndl))*(.94+.10*powder);
    // Sculpted cool alpine shadow along outer snow-drift rims hugging dark rock (feathers away cleanly at ground foot)
    float edgeTint=mix(1.,smoothstep(0.,.52,vEdge),smoothstep(.02,.12,vH));
    col*=mix(vec3(.56,.71,.92),vec3(1.),edgeTint);
    float fres=pow(1.-max(0.,dot(N,Vdir)),2.4);
    col+=vec3(.10,.17,.30)*fres;
    // Dual-layer twinkling diamond-dust ice crystals along the snowy 2026 trail!
    float sp1=step(.955,h31(floor(vW*36.)))*(.45+.55*sin(uTime*4.2+h31(floor(vW*36.))*60.));
    float sp2=step(.972,h31(floor(vW*20.)))*(.45+.55*sin(uTime*3.1+h31(floor(vW*20.))*44.));
    col+=vec3(.34,.42,.54)*(sp1*.75+sp2*.55);
    for(int i=0;i<12;i++){
     if(uStarOn[i]>.01){
      float d=length(vW-uStarPos[i]);
      col=min(vec3(.96,.93,.87),col+vec3(.96,.69,.16)*uStarOn[i]*exp(-d*d*18.)*.17);
     }
    }
    gl_FragColor=vec4(col,1.);
   }`
 })
 return {mat,uniforms}
}

function buildSummitSnowCap(snowMat){
 const segA=72,segV=16
 const pos=[],edge=[],hArr=[],idx=[]
 for(let iv=0;iv<=segV;iv++){
  const v=iv/segV
  for(let ia=0;ia<=segA;ia++){
   const ang=(ia/segA)*PI*2
   const frontDip=.058*Math.exp(-Math.pow((ang+.05)/.42,2))
   const cragVar=.052*(ridge3(sin(ang)*2.3+1.3,.9,cos(ang)*2.3+4.2)-.4)
   const skirtDrop=clamp(.088+cragVar+frontDip,.045,.20)
   const h=1.-v*skirtDrop
   const {rx,rz}=cliffRadius(h,ang)
   const rScale=v<.26?(v/.26):1.
   const thick=.046*sin(PI*clamp(v*1.02,.04,.96))+.024*(1-v)
   const px=sin(ang)*(v<.26?rx*rScale:rx+thick)
   const pz=cos(ang)*(v<.26?rz*rScale:rz+thick)
   const py=v<.26?(MTN_H+.018*(1-v/.26)):(h*MTN_H+thick*.42)
   pos.push(px,py,pz)
   edge.push(1.-Math.pow(v,2.0))
   hArr.push(h)
  }
 }
 for(let iv=0;iv<segV;iv++){
  for(let ia=0;ia<segA;ia++){
   const a=iv*(segA+1)+ia,b=a+segA+1
   idx.push(a,b,a+1,a+1,b,b+1)
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('aEdge',new T.Float32BufferAttribute(edge,1))
 geo.setAttribute('aH',new T.Float32BufferAttribute(hArr,1))
 geo.setIndex(idx);geo.computeVertexNormals()
 const mesh=new T.Mesh(geo,snowMat);mesh.position.set(0,0,MTN_Z);return mesh
}

function buildSnowTrail(snowMat){
 const segL=72,segW=14,pos=[],edge=[],hArr=[],idx=[]
 for(let i=0;i<=segL;i++){
  const u=i/segL,h=.005+u*.935
  const tx=trailXAt(h)
  const driftNoise=(vn3(tx*4.4,h*7.8,1.7)-.5)*.095
  const bendBoost=.048*Math.abs(sin(u*PI*3.2))
  const halfW=.135+.16*(1-u)+bendBoost+driftNoise
  const baseFeather=ss(u,0,.10)
  for(let j=0;j<=segW;j++){
   const s=(j/segW)*2-1
   const edgeWobble=(vn3(s*2.6+3.1,h*10.2,2.2)-.5)*.052*Math.abs(s)
   const ang=solveFrontAng(h,tx+(s*halfW+edgeWobble))
   const p=cliffPoint(h,ang)
   const out=V(sin(ang),.24,cos(ang)).normalize()
   const arch=Math.sqrt(Math.max(0,1-s*s))
   const puff=((.120+.018*sin(u*24.+s*3.))*arch+.012-.044*(1-arch))*(.35+.65*baseFeather)
   const pt=p.clone().addScaledVector(out,puff)
   pt.y+=.038*arch*baseFeather-.018*(1-baseFeather)
   pos.push(pt.x,pt.y,pt.z)
   edge.push(arch)
   hArr.push(h)
  }
 }
 for(let i=0;i<segL;i++)for(let j=0;j<segW;j++){
  const a=i*(segW+1)+j,b=a+segW+1
  idx.push(a,a+1,b,a+1,b+1,b)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('aEdge',new T.Float32BufferAttribute(edge,1))
 geo.setAttribute('aH',new T.Float32BufferAttribute(hArr,1))
 geo.setIndex(idx);geo.computeVertexNormals()
 const mesh=new T.Mesh(geo,snowMat);mesh.position.set(0,0,MTN_Z);return mesh
}

function buildClothFlag2026(){
 const g=new T.Group()
 const pole=new T.Mesh(new T.CylinderGeometry(.013,.017,1.16,10),new T.MeshStandardMaterial({color:'#6c4428',roughness:.74}))
 pole.position.y=.58;g.add(pole)
 const goldMat=new T.MeshStandardMaterial({color:'#f8cf62',emissive:'#6e460c',emissiveIntensity:.24,roughness:.24,metalness:.65})
 const collar=new T.Mesh(new T.TorusGeometry(.017,.005,8,16),goldMat)
 collar.rotation.x=PI/2;collar.position.y=1.14;g.add(collar)
 const finial=new T.Mesh(new T.SphereGeometry(.032,14,12),goldMat)
 finial.position.y=1.18;g.add(finial)
 for(const ry of [1.08,.76]){
  const ring=new T.Mesh(new T.TorusGeometry(.018,.004,6,14),goldMat)
  ring.rotation.x=PI/2;ring.position.y=ry;g.add(ring)
 }
 const W=.78,H=.40
 const flagGeo=new T.PlaneGeometry(W,H,32,12);flagGeo.translate(W/2,0,0)
 const basePos=new Float32Array(flagGeo.attributes.position.array)
 const cloth=new T.Mesh(flagGeo,new T.MeshStandardMaterial({
  map:makeSwallowtailFlagTex(),transparent:true,alphaTest:.15,side:T.DoubleSide,
  roughness:.52,metalness:.06,emissive:'#6b1c18',emissiveIntensity:.26
 }))
 cloth.position.set(.010,.92,0);g.add(cloth)
 function animate(t){
  const p=flagGeo.attributes.position,n=flagGeo.attributes.normal
  for(let i=0;i<p.count;i++){
   const bx=basePos[i*3],by=basePos[i*3+1],u=bx/W
   const yWave=.026*sin(u*PI*1.35+.2)*u+.018*sin(t*2.6+u*3.2)*u-.022*u*u
   const zWave=sin(u*5.2-t*3.8)*.048*u+sin(u*9.4-t*6.4)*.014*u*u
   const dzdx=(cos(u*5.2-t*3.8)*5.2*.048*u+sin(u*5.2-t*3.8)*.048)/W
   const invL=1/Math.hypot(dzdx,1)
   p.setXYZ(i,bx-.026*u*u,by+yWave,zWave)
   n.setXYZ(i,-dzdx*invL,0,invL)
  }
  p.needsUpdate=true;n.needsUpdate=true
 }
 return {group:g,animate}
}

// ---- Sleek 3D Alpine Wind Turbine (rises beside Star #4 / Tháng 4 when her 2026 wind-power projects begin!)
function buildWindTurbine(glowTex){
 const g=new T.Group()
 const towerWhite=new T.MeshStandardMaterial({color:'#f2f7fd',emissive:'#466494',emissiveIntensity:.24,roughness:.38,metalness:.14})
 const nacelleMat=new T.MeshStandardMaterial({color:'#e8f0fa',emissive:'#3d5886',emissiveIntensity:.22,roughness:.36,metalness:.18})
 const bladeMat=new T.MeshStandardMaterial({color:'#f7fbff',emissive:'#5878ad',emissiveIntensity:.28,roughness:.30,metalness:.08})
 const redStripeMat=new T.MeshStandardMaterial({color:'#e54b42',emissive:'#8a1c18',emissiveIntensity:.35,roughness:.38})
 const baseMat=new T.MeshStandardMaterial({color:'#8b9bb2',emissive:'#26344a',emissiveIntensity:.18,roughness:.82})
 const snowCapMat=new T.MeshStandardMaterial({color:'#e6f0fc',emissive:'#364f78',emissiveIntensity:.18,roughness:.88})

 // Solid concrete plinth sunk deep into mountain cliff (zero floating base!) + subtle snow collar
 const plinth=new T.Mesh(new T.CylinderGeometry(.078,.105,.26,10),baseMat)
 plinth.position.y=-.08;g.add(plinth)
 const snowCollar=new T.Mesh(new T.SphereGeometry(.095,12,8),snowCapMat)
 snowCollar.scale.set(1.15,.36,1.15);snowCollar.position.y=.04;g.add(snowCollar)

 // Sleek tapered tubular steel tower (1.02 m tall) + iconic red wind-turbine aviation stripe cleanly above rocky ledge
 const H=1.02
 const tower=new T.Mesh(new T.CylinderGeometry(.021,.044,H,16),towerWhite)
 tower.position.y=H/2+.02;g.add(tower)
 const towerBand=new T.Mesh(new T.CylinderGeometry(.035,.037,.058,16),redStripeMat)
 towerBand.position.y=.34;g.add(towerBand)
 const door=new T.Mesh(new T.BoxGeometry(.024,.065,.020),baseMat)
 door.position.set(0,.10,.038);g.add(door)

 // Top yaw ring + streamlined aerodynamic nacelle
 const yawRing=new T.Mesh(new T.CylinderGeometry(.028,.025,.028,14),baseMat)
 yawRing.position.y=H+.025;g.add(yawRing)
 const head=new T.Group();head.position.y=H+.062;g.add(head)
 const nacBody=new T.Mesh(new T.BoxGeometry(.076,.078,.175),nacelleMat)
 nacBody.position.set(0,0,-.015);head.add(nacBody)
 const nacCap=new T.Mesh(new T.CylinderGeometry(.038,.038,.175,12),nacelleMat)
 nacCap.rotation.x=PI/2;nacCap.position.set(0,.012,-.015);head.add(nacCap)
 const nacTail=new T.Mesh(new T.SphereGeometry(.039,10,8),nacelleMat)
 nacTail.scale.set(.96,1.0,.9);nacTail.position.set(0,.005,-.102);head.add(nacTail)

 // Warm blinking aviation beacon on top of nacelle
 const beaconDot=new T.Mesh(new T.SphereGeometry(.014,8,8),new T.MeshBasicMaterial({color:'#ff6858',toneMapped:false}))
 beaconDot.position.set(0,.064,-.062);head.add(beaconDot)
 const beaconHalo=new T.Sprite(new T.SpriteMaterial({map:glowTex,color:'#ff7a60',transparent:true,opacity:.85,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}))
 beaconHalo.position.set(0,.064,-.062);beaconHalo.scale.set(.16,.16,1);head.add(beaconHalo)

 // Rotor assembly: aerodynamic bullet spinner + 3 sculpted tapered airfoil blades with crisp red safety tips!
 const rotor=new T.Group();rotor.position.set(0,.006,.088);head.add(rotor)
 const spinner=new T.Mesh(new T.ConeGeometry(.042,.105,14),towerWhite)
 spinner.rotation.x=PI/2;spinner.position.z=.035;rotor.add(spinner)
 const spinnerBack=new T.Mesh(new T.SphereGeometry(.041,12,10),towerWhite)
 spinnerBack.scale.set(1,1,.65);spinnerBack.position.z=-.01;rotor.add(spinnerBack)

 // Custom tapered airfoil blade shape (length 0.34 m — generous safe phone-edge margin!)
 const bladeLen=.34
 const bShape=new T.Shape()
 bShape.moveTo(-.011,.025)
 bShape.quadraticCurveTo(-.024,.090,-.017,.195)
 bShape.lineTo(-.007,bladeLen)
 bShape.lineTo(.005,bladeLen)
 bShape.lineTo(.011,.185)
 bShape.quadraticCurveTo(.015,.090,.011,.025)
 bShape.closePath()
 const bGeo=new T.ExtrudeGeometry(bShape,{depth:.009,bevelEnabled:true,bevelSize:.0025,bevelThickness:.0025,bevelSegments:2})
 bGeo.translate(0,0,-.0045)

 const tipShape=new T.Shape()
 tipShape.moveTo(-.011,.258);tipShape.lineTo(-.007,bladeLen);tipShape.lineTo(.005,bladeLen);tipShape.lineTo(.008,.258);tipShape.closePath()
 const tipGeo=new T.ExtrudeGeometry(tipShape,{depth:.011,bevelEnabled:true,bevelSize:.002,bevelThickness:.002,bevelSegments:1})
 tipGeo.translate(0,0,-.0055)

 for(let k=0;k<3;k++){
  const arm=new T.Group();arm.rotation.z=k*(2*PI/3)+.28
  const root=new T.Mesh(new T.CylinderGeometry(.011,.013,.045,8),towerWhite)
  root.position.y=.022;arm.add(root)
  const blade=new T.Mesh(bGeo,bladeMat);blade.rotation.y=.22;arm.add(blade)
  const tip=new T.Mesh(tipGeo,redStripeMat);tip.rotation.y=.22;arm.add(tip)
  rotor.add(arm)
 }

 // Soft warm golden bloom halo at foundation when Star #4 activates
 const baseGlow=new T.Sprite(new T.SpriteMaterial({map:glowTex,color:'#ffd670',transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}))
 baseGlow.position.set(0,.08,.06);baseGlow.scale.set(.38,.28,1);g.add(baseGlow)

 // Slight 3/4 turn toward camera so all 3 blades & sleek nacelle silhouette read clearly!
 head.rotation.y=.34

 function update(t,tStart){
  const age=t-tStart
  if(age<-.15){g.visible=false;return}
  g.visible=true
  // Smooth organic rise & subtle elastic settle right as Em steps onto Star #4 (Tháng 4)
  const grow=ss(t,tStart-.12,tStart+.58)
  const bounce=1+.10*Math.exp(-Math.max(0,age-.18)*5.5)*ss(t,tStart+.08,tStart+.35)
  g.scale.set(Math.max(.001,grow),Math.max(.001,grow*bounce),Math.max(.001,grow))
  // Pure-time smooth spin-up from rest into steady winter-breeze rotation (deterministic for scrubbing/shooting!)
  const a=Math.max(0,age)
  const spin=a*2.35-(1-Math.exp(-a*1.75))*1.18
  rotor.rotation.z=-spin
  // Gentle periodic red aviation beacon pulse
  const blink=.35+.65*Math.pow(.5+.5*sin(t*3.8),3)
  beaconHalo.material.opacity=grow*blink*.92
  beaconHalo.scale.setScalar(.11+.08*blink)
  // Golden base birth sparkle fading into subtle steady ground starlight
  const birth=Math.exp(-Math.max(0,age)*1.6)*ss(t,tStart-.08,tStart+.12)
  baseGlow.material.opacity=grow*(.22+.62*birth)
 }

 return {group:g,update}
}

export function createMountainAct(kit,glowTex,makeWorldPine){
 const {scene,env}=kit
 const group=new T.Group();group.visible=false;scene.add(group)

 const steps=getMountainSteps()
 const starCoords=steps.map(s=>s.star)

 const {mesh:mtnMesh,uniforms:mtnUni}=buildAlpineMountain(starCoords)
 const {mat:snowMat,uniforms:snowUni}=makeSnowShaderMat(starCoords)
 const snowCap=buildSummitSnowCap(snowMat)
 const snowTrail=buildSnowTrail(snowMat)
 group.add(mtnMesh,snowCap,snowTrail)

 // Small paired shoe impressions replace the old broad procedural grid in the
 // foreground. They appear one step at a time so the climb leaves a believable
 // path in the powder instead of a repeated decal pattern.
 const printGeo=new T.CircleGeometry(.043,14).rotateX(-PI/2)
 const mountainPrints=[]
 steps.forEach((st,i)=>{
  const stepX=st.at[0],stepY=st.at[1]+.012,stepZ=st.at[2]+.035
  for(const side of [-1,1]){
   const mat=new T.MeshBasicMaterial({color:'#6b84ad',transparent:true,opacity:0,depthWrite:false,toneMapped:false})
   const print=new T.Mesh(printGeo,mat)
   print.position.set(stepX+side*.055,stepY,stepZ-side*.018)
   print.rotation.y=st.yaw+side*.035
   print.scale.set(.88,.58,1)
   group.add(print)
   mountainPrints.push({print,mat,stepTime:st.t})
  }
 })

 const flag2026=buildClothFlag2026()
 flag2026.group.position.set(.32,MTN_H-.03,MTN_Z+.02)
 flag2026.group.rotation.set(0,-.10,-.08)
 group.add(flag2026.group)

 // Sleek 3D Wind Turbine planted solidly on the left alpine cliff ridge right beside Star #4 (Tháng 4 — her 2026 wind-power projects!)
 const turbineStartT=steps[3].t
 const turbH=.41,turbAng=solveFrontAng(turbH,-.78)
 const turbPt=cliffPoint(turbH,turbAng)
 const windTurbine=buildWindTurbine(glowTex)
 windTurbine.group.position.set(turbPt.x,turbPt.y-.02,MTN_Z+turbPt.z)
 windTurbine.group.visible=false
 group.add(windTurbine.group)

 // Luminous blue alpine valley mist & golden twinkling distant village lights clearly visible on BOTH left & right valley flanks!
 const mistTex=makeValleyMistTex()
 for(const [mx,my,mz,sx,sy] of [[-1.95,1.52,-5.8,4.0,1.25],[2.05,1.50,-6.0,4.0,1.25],[0,.95,-5.2,5.6,1.15]]){
  const sp=new T.Sprite(new T.SpriteMaterial({map:mistTex,transparent:true,opacity:.62,depthWrite:false}))
  sp.position.set(mx,my,mz);sp.scale.set(sx,sy,1);group.add(sp)
 }
 const vPts=[],vCols=[]
 for(const side of [-1,1]){
  for(let i=0;i<28;i++){
   const f=i/27,jit=hash(i*29+side*13)
   const vx=side*(1.22+f*1.45)+(jit-.5)*.12
   const vy=1.52+.16*sin(f*4.5+side)+jit*.12
   const vz=-5.4-f*1.8
   vPts.push(vx,vy,vz)
   const c=C('#fff5c4').lerp(C('#ffac3e'),jit*.52)
   vCols.push(c.r,c.g,c.b)
  }
 }
 const vGeo=new T.BufferGeometry()
 vGeo.setAttribute('position',new T.Float32BufferAttribute(vPts,3))
 vGeo.setAttribute('color',new T.Float32BufferAttribute(vCols,3))
 const valleyLights=new T.Points(vGeo,new T.PointsMaterial({map:glowTex,size:.15,vertexColors:true,transparent:true,opacity:.95,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}))
 group.add(valleyLights)

 for(const [px,py,pz,sc] of [
  [-1.78,-.06,-1.6,.86],[1.80,-.06,-1.7,.84],
  [-2.30,-.05,-4.4,.94],[2.34,-.05,-4.6,.92],
  [-1.36,.36,-2.85,.28],[-1.18,.44,-2.72,.22],[-1.52,.26,-3.10,.32],
  [1.24,.34,-2.90,.26],[1.42,.24,-3.12,.30],
  [-.92,.54,-2.48,.19],[.86,.42,-2.65,.18]
 ]){
  const p=makeWorldPine(env,glowTex,px*19+pz,false)
  p.position.set(px,py,pz);p.scale.setScalar(sc);group.add(p)
 }

 // 12 Golden stars (Tháng 1 -> Tháng 12) with 4-point diamond cross-flares ✨ + progressive glowing golden ribbon!
 const starFlareTex=makeStarFlareTex()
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
  mtnUni.uTime.value=t
  snowUni.uTime.value=t
  flag2026.animate(t)
  windTurbine.update(t,turbineStartT)
  valleyLights.material.opacity=.84+.15*sin(t*2.1)

  const prog=clamp((t-STEP_T0)/(11*STEP_DT),0,1)
  const segCount=Math.floor(prog*84)
  trailTubeGeo.setDrawRange(0,Math.min(trailTotalIdx,segCount*6*6))
  trailTubeMat.opacity=ss(t,STEP_T0,STEP_T0+.5)*.82
  dustGeo.setDrawRange(0,Math.floor(prog*76))
  dustMat.opacity=ss(t,STEP_T0,STEP_T0+.5)*(.80+.16*sin(t*4.5))

  mountainPrints.forEach(({mat,stepTime})=>{
   const birth=ss(t,stepTime-.22,stepTime+.18)
   mat.opacity=.15*birth
  })

  mtnStars.forEach(({g,core,rim,halo,i,stepTime})=>{
   const on=ss(t,stepTime-.18,stepTime+.24)
   const pop=1+.34*Math.exp(-Math.max(0,t-stepTime)*4.6)*ss(t,stepTime-.1,stepTime+.08)
   const pulse=1+.12*sin(t*4.2+i*.85)
   g.scale.setScalar(Math.max(.001,on*pulse*pop*(i===11?1.18:1.04)))
   const rot=.18*sin(t*2.4+i)
   core.rotation.z=rot;rim.rotation.z=rot
   halo.material.opacity=on*(.66+.24*sin(t*5+i))
   const lit=on*(.85+.15*sin(t*4+i))
   mtnUni.uStarOn.value[i]=lit
   snowUni.uStarOn.value[i]=lit
  })
 }

 // When the Gemini reference plate supplies the mountain, keep the animated
 // 2026 flag as a live 3D prop so the character, cloth motion and flag remain
 // part of the scene. The plate already contains its own route, turbine and
 // snowman, so the remaining procedural children are hidden for that beat.
 function setReferenceBackdropMode(full){
  for(const child of group.children) child.visible=full?child===flag2026.group:true
  flag2026.group.visible=true
 }

 return {group,update,setReferenceBackdropMode}
}
