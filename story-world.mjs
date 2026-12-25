// Snowy mountain set: sky, ridges, pines with string lights, drifting snow. `update` takes dusk 0..1 and the ground scroll.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
const rnd=(()=>{let s=7;return ()=>(s=(s*16807)%2147483647)/2147483647})()
const C=c=>new T.Color(c),lerp=T.MathUtils.lerp
const NOISE=`
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+17.1;a*=.5;}return s;}`
export function world(scene,camera,gl){
 // Rich Pixar alpine studio reflections for eyes, iridescent goggles, helmet, puffer nylon, and boots.
 const room=new T.Scene();room.background=C('#6b84a8')
 const panel=(p,s,c,k)=>{const m=new T.Mesh(new T.PlaneGeometry(s,s),new T.MeshBasicMaterial({color:C(c).multiplyScalar(k)}));m.position.set(...p);m.lookAt(0,0,0);room.add(m)}
 panel([-4,5,4],5.5,'#fff4e4',5.6);panel([5,2.5,3],4.5,'#d8e8ff',2.8);panel([2,4.5,-5],5.5,'#cfe4ff',4.4);panel([0,-4,0],12,'#e6f0fc',1.35)
 const gen=new T.PMREMGenerator(gl);scene.environment=gen.fromScene(room,.03).texture;gen.dispose();scene.environmentIntensity=.58
 const hemi=new T.HemisphereLight('#fff','#fff',1);scene.add(hemi)
 const sun=new T.DirectionalLight('#fff',2);sun.position.set(-3.2,5.2,4.6);sun.castShadow=true;scene.add(sun,sun.target)
 const isMob=typeof window!=='undefined'&&(matchMedia('(pointer:coarse)').matches||innerWidth<600)
 const sm=isMob?1024:2048
 sun.shadow.mapSize.set(sm,sm);Object.assign(sun.shadow.camera,{left:-2.6,right:2.6,top:2.6,bottom:-2.6,near:1,far:16});sun.shadow.normalBias=.0115;sun.shadow.bias=-.0004;sun.shadow.radius=isMob?2:5.5
 const back=new T.DirectionalLight('#fff',1.6);back.position.set(3.4,3.4,-4.5);scene.add(back)
 gl.shadowMap.enabled=true;gl.shadowMap.type=isMob?T.PCFShadowMap:T.PCFSoftShadowMap
 // Painted sky, drawn behind everything in screen space (tracks upward camera pitch so sky-tilt transitions stay starry & aurora-lit!).
 const sky=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{dusk:{value:0},night:{value:0},aurora:{value:0},time:{value:0},pan:{value:0},aspect:{value:.46},pitch:{value:0}},
  vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}',
  fragmentShader:`varying vec2 v;uniform float dusk,night,aurora,time,pan,aspect,pitch;${NOISE}
  vec3 ramp(float y,vec3 a,vec3 b,vec3 c,vec3 d){return y>.72?mix(c,d,smoothstep(.72,1.,y)):y>.5?mix(b,c,smoothstep(.5,.72,y)):mix(a,b,smoothstep(.36,.5,y));}
  float starCell(vec2 uv,float scale,float thresh,float sharp){
   vec2 sp=uv*vec2(aspect,1.)*scale,id=floor(sp),fp=fract(sp)-.5;
   float h=h21(id);if(h<thresh)return 0.;
   vec2 off=(vec2(h21(id+11.3),h21(id+27.7))-.5)*.55;
   float d=length(fp-off),tw=.65+.35*sin(time*(1.6+h*2.6)+h*60.);
   return smoothstep(sharp,0.,d)*tw*(.5+.5*fract(h*91.7));
  }
  void main(){
   // Unclamped sky-pitch offset for stars/noise (prevents vertical stripe clamping at top of frame when tilting skyward at 155s & 182.5s!)
   float sy=v.y+pitch*.52;
   float syC=clamp(sy,0.,1.);
   vec2 sv=vec2(v.x,sy);
   vec3 day=ramp(syC,vec3(.92,.96,.99),vec3(.66,.84,.96),vec3(.28,.56,.86),vec3(.10,.25,.55));
   vec3 eve=ramp(syC,vec3(1.,.80,.60),vec3(.96,.60,.60),vec3(.56,.40,.63),vec3(.16,.19,.41));
   vec3 nite=ramp(syC,vec3(.15,.25,.42),vec3(.09,.18,.36),vec3(.05,.12,.25),vec3(.02,.05,.12));
   vec3 col=mix(mix(day,eve,dusk),nite,night);
   vec2 q=vec2(v.x*aspect*5.2+pan*.25+time*.008+3.7,sy*11.);
   float f=fbm(q+vec2(0.,.4*fbm(q*1.7)));
   float band=smoothstep(.42,.6,sy)*(1.-smoothstep(.8,.97,sy));
   float cl=smoothstep(.47,.74,f)*band;
   float lit=clamp(fbm(q+vec2(-.16,.2))-f+.5,0.,1.);
   vec3 clDay=mix(vec3(.80,.88,.95),vec3(1.),lit),clEve=mix(vec3(.40,.31,.52),vec3(1.,.68,.60),lit),clNite=mix(vec3(.06,.11,.22),vec3(.17,.26,.44),lit);
   col=mix(col,mix(mix(clDay,clEve,dusk),clNite,night),cl*mix(mix(.86,.78,dusk),.22,night));
   vec2 g=vec2((v.x-.95)*aspect,sy-mix(.74,.42,dusk));
   col+=mix(vec3(1.,.93,.78)*.26,vec3(1.,.62,.36)*.24,dusk)*exp(-dot(g,g)*mix(9.,14.,dusk))*(1.-night);
   float ray=pow(max(0.,sin(atan(g.y,g.x)*9.+.6)),5.5)*exp(-length(g)*2.8);col+=vec3(1.,.96,.86)*ray*.16*(1.-dusk)*(1.-night);
   vec2 sp=sv*vec2(aspect,1.)*70.;float st=step(.985,h21(floor(sp)))*smoothstep(.35,.0,length(fract(sp)-.5));
   col+=st*dusk*smoothstep(.62,.95,syC)*.7*(.6+.4*sin(time*2.+h21(floor(sp))*40.));
   if(night>.001){
    float skyMask=smoothstep(.34,.56,syC);
    float mwD=(v.x-.46)*aspect*.86-(sy-.68)*.46;
    float mwBand=exp(-mwD*mwD*17.)*smoothstep(.36,.66,syC);
    float mw1=fbm(vec2(v.x*aspect*4.4+1.3,sy*6.2));
    float mw2=fbm(vec2(v.x*aspect*8.6+3.9,sy*10.4)+.35*mw1);
    col+=night*mwBand*(vec3(.12,.21,.40)*mw1+vec3(.22,.28,.48)*smoothstep(.36,.78,mw2)*.55);
    float fine=starCell(sv,145.,.92-mwBand*.12,.28)+starCell(sv+vec2(.13,.07),92.,.955,.32)*1.2;
    vec2 hs=sv*vec2(aspect,1.)*28.,hid=floor(hs),hfp=fract(hs)-.5;float hh=h21(hid+5.1);
    float hero=0.;
    if(hh>.94){
     vec2 hp=hfp-(vec2(h21(hid+19.),h21(hid+31.))-.5)*.5;
     float tw=.7+.3*sin(time*2.2+hh*50.);
     hero=(smoothstep(.16,0.,length(hp))+exp(-abs(hp.x)*26.)*exp(-abs(hp.y)*7.)*.45+exp(-abs(hp.y)*26.)*exp(-abs(hp.x)*7.)*.45)*tw;
    }
    vec3 sCol=mix(vec3(.82,.91,1.),vec3(1.,.95,.82),h21(floor(sv*vec2(aspect,1.)*92.)+3.3));
    col+=night*skyMask*(sCol*fine*.72+vec3(.96,.98,1.)*hero*.95);
    for(int i=0;i<2;i++){
     float fi=float(i),cy=mod(time*.22+fi*.52,1.),act=smoothstep(0.,.06,cy)*(1.-smoothstep(.18,.3,cy));
     vec2 p0=vec2(fi<.5?.82:.28,fi<.5?.86:.66),dir=normalize(vec2(-.88,-.42));
     vec2 head=p0+dir*(cy*1.05),rel=(sv-head)*vec2(aspect,1.),d2=normalize(dir*vec2(aspect,1.));
     float along=dot(rel,d2),perp=abs(rel.x*d2.y-rel.y*d2.x);
     float streak=smoothstep(-.11,0.,along)*step(along,.004)*exp(-perp*320.)*smoothstep(-.11,0.,along);
     col+=night*act*streak*vec3(.85,.93,1.)*.75*skyMask;
    }
    if(aurora>.001){
     float aMask=smoothstep(.40,.62,sy)*(1.-smoothstep(.96,1.18,sy));
     float at=time*.11;
     float n1=fbm(vec2(v.x*aspect*2.2+at,sy*1.5));
     float n2=fbm(vec2(v.x*aspect*4.6-at*.7,sy*2.4));
     float w1=sin(v.x*aspect*4.2+at*1.9+n1*2.9);
     float w2=cos(v.x*aspect*2.9-at*1.3+n2*2.3);
     float b1=exp(-pow((sy-(.76+w1*.065))*6.2,2.));
     float b2=exp(-pow((sy-(.62+w2*.055))*6.8,2.))*.82;
     float b3=exp(-pow((sy-(.96+w1*.055))*5.8,2.))*.58*smoothstep(.12,.42,pitch);
     float rays=.48+.52*vn(vec2(v.x*aspect*24.+n1*3.2,sy*1.6-at*.9));
     vec3 aCol1=mix(vec3(.20,.96,.74),vec3(.58,.42,1.0),smoothstep(.62,.96,sy));
     vec3 aCol2=mix(vec3(.28,.90,.84),vec3(.96,.78,.48),.32);
     col+=night*aurora*aMask*rays*(aCol1*(b1*.76+b3)+aCol2*b2*.54);
    }
   }
   gl_FragColor=vec4(col,1.);
  }`}))
 sky.frustumCulled=false;sky.renderOrder=-100;sky.userData.noAO=true;scene.add(sky)
 // Shared atmospheric haze, physical wind, aurora/firework bounce & look mode uniforms updated across day / dusk / night.
 const atmo={
  mist:{value:C('#b9d6f0')},peak:{value:C('#fff5e4')},
  dusk:{value:0},night:{value:0},aurora:{value:0},sunWarmth:{value:0},
  fwColor:{value:C('#ffd896')},fwFlash:{value:0},
  wind:{value:new T.Vector3(.2,0,.1)},time:{value:0},styleMode:{value:0}
 }
 // ---- Ultra-detailed 4-layer procedural Alpine Mountains (Matterhorn knife-edge arêtes, glacial couloirs, rock strata, spindrift plumes)
 const hash=(x,y)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)}
 const vn=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g);return lerp(lerp(hash(i,j),hash(i+1,j),u),lerp(hash(i,j+1),hash(i+1,j+1),u),v)}
 const fbm2=(x,y)=>{let a=.5,s=0;for(let i=0;i<5;i++){s+=a*vn(x,y);const nx=x*1.72-y*1.08+3.7,ny=x*1.08+y*1.72+1.9;x=nx;y=ny;a*=.5}return s}
 // Domain-warped sharp ridged multifractal (carves razor-sharp alpine arêtes & pyramidal horns instead of soft domes)
 const ridge=(x,y)=>{
  const wx=fbm2(x*.75+1.3,y*.75+4.1)-.5,wy=fbm2(x*.75+7.7,y*.75+2.3)-.5
  let px=x+wx*.85,py=y+wy*.85,a=.54,s=0,w=1
  for(let i=0;i<6;i++){
   const r=Math.pow(1-Math.abs(vn(px,py)*2-1),1.82)*w
   s+=a*r;w=T.MathUtils.clamp(r*1.55,.22,1)
   const nx=px*1.78-py*1.06+3.1,ny=px*1.06+py*1.78+1.7
   px=nx;py=ny;a*=.48
  }
  return s
 }
 // Custom per-pixel alpine shader: micro-faceted granite cliffs, diagonal snow couloirs, glacier ice veins, crisp sunlit/cobalt split, aurora & firework bounce!
 const makeAlpineMat=(near,baseY,spanY,seed,rockDark,rockLit,snowTint)=>new T.ShaderMaterial({
  side:T.DoubleSide,
  uniforms:{
   uMist:atmo.mist,uPeak:atmo.peak,uDusk:atmo.dusk,uNight:atmo.night,uAurora:atmo.aurora,uSunWarmth:atmo.sunWarmth,
   uFwCol:atmo.fwColor,uFwFlash:atmo.fwFlash,uTime:atmo.time,uStyle:atmo.styleMode,
   uNear:{value:near},uBaseY:{value:baseY},uSpanY:{value:spanY},uSeed:{value:seed},
   uRockDark:{value:C(rockDark)},uRockLit:{value:C(rockLit)},uSnowTint:{value:C(snowTint)}
  },
  vertexShader:`
   attribute float aHf;attribute float aCrest;attribute float aGully;
   varying vec3 vW;varying vec3 vL;varying vec3 vN;
   varying float vHf;varying float vCrest;varying float vGully;
   void main(){
    vL=position;vHf=aHf;vCrest=aCrest;vGully=aGully;
    vec4 wp=modelMatrix*vec4(position,1.);vW=wp.xyz;
    vN=normalize(mat3(modelMatrix)*normal);
    gl_Position=projectionMatrix*viewMatrix*wp;
   }`,
  fragmentShader:`
   uniform vec3 uMist,uPeak,uFwCol,uRockDark,uRockLit,uSnowTint;
   uniform float uDusk,uNight,uAurora,uSunWarmth,uFwFlash,uTime,uStyle,uNear,uBaseY,uSpanY,uSeed;
   varying vec3 vW,vL,vN;varying float vHf,vCrest,vGully;
   ${NOISE}
   float ridged2(vec2 p){
    float s=0.,a=.55,w=1.;
    for(int i=0;i<4;i++){
     float n=1.-abs(vn(p)*2.-1.);
     n=n*n*w;s+=n*a;w=clamp(n*1.6,.2,1.);
     p=mat2(.82,-.57,.57,.82)*p*2.08+vec2(3.1,1.7);
     a*=.48;
    }
    return s;
   }
   // Per-pixel micro-terrain relief: tilted granite strata + jagged vertical fissures + eroded snow couloirs + wind sastrugi
   float alpineRelief(vec2 p){
    vec2 q=p+vec2(uSeed*1.9,uSeed*.7);
    float crag=ridged2(q*.46);
    float chute=ridged2(vec2(q.x*1.15+q.y*.42,q.y*.38-q.x*.18));
    float strata=sin(q.y*3.6+fbm(q*.65)*3.4)*.5+.5;
    float fine=vn(q*3.4);
    return crag*.52+chute*.26+strata*.14+fine*.08;
   }
   void main(){
    vec3 N0=normalize(vN);
    vec3 V=normalize(cameraPosition-vW);
    float farAmt=clamp(1.-uNear,0.,1.);

    // 3-tap analytical micro-normal perturbation (gives razor-sharp faceted granite cliffs & couloir edges per pixel!)
    vec2 sp=vec2(vL.x,vL.y*1.25+vL.z*.25);
    float eps=mix(.14,.065,uNear);
    float h0=alpineRelief(sp);
    float hx=alpineRelief(sp+vec2(eps,0.));
    float hy=alpineRelief(sp+vec2(0.,eps));
    vec2 grad=vec2(hx-h0,hy-h0)/eps;
    // Keep relief visible while avoiding the hard low-poly facets in the distant ranges.
    float rockAmp=mix(.24,.40,uNear)*smoothstep(.03,.24,vHf);
    vec3 N=normalize(N0+vec3(-grad.x*rockAmp,-grad.y*rockAmp*.62,0.));

    // Dynamic alpine light direction (crisp morning sun -> low coral-gold alpenglow sunset -> crisp silver moonlight)
    vec3 Lday=normalize(vec3(-.62,.54,.57));
    vec3 Leve=normalize(vec3(-.82,.26,.51));
    vec3 Lnite=normalize(vec3(-.50,.66,.56));
    vec3 L=normalize(mix(mix(Lday,Leve,uDusk),Lnite,uNight));
    float ndl=dot(N,L);
    float ndlMacro=dot(N0,L);

    // Geomorphology-driven snowpack vs. exposed granite cliff walls:
    //  - Snow clings to ledges (high N.y), summit cornices (high vCrest/vHf), and fills carved diagonal couloirs (vGully + chute)
    //  - Steep vertical rock ribs (low N.y) stay dramatically exposed with crisp dark fissures & strata bands!
    float strataBand=smoothstep(.42,.82,sin(vL.y*3.2+fbm(sp*.55)*4.2)*.5+.5);
    float chuteFill=smoothstep(.44,.78,ridged2(vec2(sp.x*1.05+sp.y*.38,sp.y*.32)))*(.45+.55*vGully);
    float driftNoise=fbm(sp*.75+vec2(uSeed,2.4));
    float snowScore=
      smoothstep(.34,.74,N.y)*.82
      + smoothstep(.42,.82,N0.y)*.30
      + vCrest*.42
      + chuteFill*.46
      + strataBand*smoothstep(.26,.58,N.y)*.28
      + smoothstep(.62,.96,vHf)*.34
      + (driftNoise-.45)*.38;
    float snowMask=smoothstep(.76,1.02,snowScore);
    float frostEdge=smoothstep(.58,.80,snowScore)*(1.-snowMask);

    // 1) Exposed Alpine Granite Cliff Shading (linear-space PBR radiance for ACESFilmic + sRGB output!)
    float fissure=smoothstep(.16,.66,h0);
    float rockLitW=smoothstep(-.22,.48,ndl)*(.38+.62*fissure);
    vec3 rDarkDay=uRockDark*vec3(.72,.84,1.02);
    vec3 rLitDay=uRockLit*vec3(1.08,1.12,1.18);
    vec3 rDarkEve=uRockDark*vec3(.65,.46,.76);
    vec3 rLitEve=mix(uRockLit,vec3(.44,.19,.28),.52);
    vec3 rDarkNite=uRockDark*vec3(.34,.40,.56);
    vec3 rLitNite=uRockLit*vec3(.42,.52,.70);
    vec3 rDark=mix(mix(rDarkDay,rDarkEve,uDusk),rDarkNite,uNight);
    vec3 rLit=mix(mix(rLitDay,rLitEve,uDusk),rLitNite,uNight);
    vec3 rockCol=mix(rDark,rLit,rockLitW);
    // Warm sunlit granite crag highlight on steep lit rock faces
    float warmCrag=smoothstep(.35,.85,ndl)*smoothstep(.3,.7,strataBand)*(1.-uNight*.88);
    rockCol=mix(rockCol,rockCol+vec3(.12,.065,.038)*(1.+uSunWarmth*.8),warmCrag*.52);
    rockCol*=mix(.60,1.10,smoothstep(.12,.68,fissure));

    // 2) Sculpted Glacial Snow Shading (all colors in TRUE LINEAR radiance so night stays velvety sapphire-indigo!)
    float sunSplit=smoothstep(-.18,.36,ndl*.72+ndlMacro*.28);
    float sastrugi=vn(vec2(sp.x*2.6+sp.y*.4,sp.y*6.2));
    vec3 sLitDay=uSnowTint*vec3(.96,.98,1.02);
    vec3 sShdDay=mix(vec3(.20,.36,.68),vec3(.13,.25,.54),smoothstep(.2,.8,1.-vHf));
    vec3 sLitEve=mix(vec3(.95,.62,.46),vec3(1.,.44,.26),clamp(.45+uSunWarmth*.55,0.,1.));
    vec3 sShdEve=vec3(.14,.11,.31);
    // Moonlit alpine night: deep velvety sapphire shadows + crisp moonlit silver-blue lit ridges!
    vec3 sLitNite=vec3(.18,.30,.56);
    vec3 sShdNite=vec3(.045,.085,.22);
    vec3 snowLit=mix(mix(sLitDay,sLitEve,uDusk),sLitNite,uNight);
    vec3 snowShd=mix(mix(sShdDay,sShdEve,uDusk),sShdNite,uNight);
    vec3 snowCol=mix(snowShd,snowLit,sunSplit)*(.92+.12*sastrugi);
    // Glacial blue-ice vein sheen inside deep shadowed couloirs & crevasses
    float iceCrev=smoothstep(.45,.92,vGully)*(1.-sunSplit*.75)*smoothstep(.18,.78,vHf);
    snowCol=mix(snowCol,mix(vec3(.10,.36,.68),vec3(.025,.12,.30),uNight),iceCrev*.38);

    vec3 col=mix(rockCol,mix(rockCol,snowShd,.56),frostEdge);
    col=mix(col,snowCol,snowMask);

    // 3) Lower-slope alpine spruce treeline skirt (linear-space deep evergreen connecting foreground 3D pines!)
    if(uNear>.30){
     float treeEdge=.20+.10*fbm(vec2(vL.x*.95+uSeed,2.3))+.04*vn(vec2(vL.x*7.5,vL.y*2.2));
     float treeMask=(1.-smoothstep(treeEdge-.055,treeEdge+.015,vHf))*smoothstep(.28,.65,uNear)*smoothstep(.25,.72,N0.y+.25);
     float canopyTex=.60+.40*vn(vec2(vL.x*8.5,vL.y*9.5));
     vec3 pineBase=mix(mix(vec3(.025,.085,.075),vec3(.032,.038,.085),uDusk),vec3(.008,.024,.055),uNight)*canopyTex;
     vec3 pineFrosted=mix(pineBase,snowShd*.78,smoothstep(.55,.88,vn(vec2(vL.x*5.2,vL.y*6.8)))*.55);
     col=mix(col,pineFrosted,treeMask*.80);
    }

    // 4) Alpenglow / Moonlit Knife-Edge Crest Rim + Shimmering Aurora & Firework Light Bounce (linear radiance!)
    float crestLit=smoothstep(.38,.96,vHf)*(smoothstep(.15,.75,vCrest)*.65+max(0.,ndl)*.35);
    float rimEdge=pow(1.-max(0.,dot(N,V)),2.6)*smoothstep(.44,.95,vHf);
    col+=uPeak*crestLit*(1.-uNight*.84)*mix(.10,.22,farAmt)*(1.+uSunWarmth*.65);
    col+=mix(vec3(.75,.72,.68),vec3(.16,.30,.64),uNight)*rimEdge*(.12+uNight*.26)*snowMask;
    // Dynamic Aurora emerald-cyan reflection bathing snow peaks when Northern Lights are active!
    if(uAurora>.001){
     float aurWave=.62+.38*sin(vW.x*.18+uTime*.55+vW.y*.3);
     vec3 aurTint=mix(vec3(.03,.68,.46),vec3(.18,.22,.85),smoothstep(.45,.95,vHf));
     col+=aurTint*uAurora*uNight*aurWave*smoothstep(.26,.92,vHf)*(.07+.18*snowMask)*(max(0.,N.y*.65+.35));
    }
    // Dynamic colored Firework sky-flash illuminating alpine snow chutes & ridges!
    col+=uFwCol*uFwFlash*smoothstep(.18,.92,vHf)*(.10+.22*snowMask)*max(0.,N.y*.65+.35);
    // Faint sunlit/moonlit snow micro-glints on crisp upper facets
    float spH=h21(floor(sp*9.5));
    if(spH>.945&&snowMask>.65){
     float spTw=.5+.5*sin(uTime*3.6+spH*80.);
     col+=mix(vec3(.9,.95,1.),vec3(.32,.52,.85),uNight)*pow(max(0.,ndl),3.)*spTw*smoothstep(.38,.92,vHf)*(.18+uNight*.12);
    }

    // 5) Studio Look Mode parity (Blender Sculpted Clay / Cinema Rim / Frost Crystal — linear light!)
    if(uStyle>.01&&uStyle<3.5){
     if(uStyle<=1.5){
      float cw=clamp(uStyle,0.,1.);
      float clayDiff=smoothstep(-.35,.82,ndl);
      vec3 clayCol=mix(vec3(.12,.11,.10),vec3(.56,.52,.48),clayDiff)*(.70+.36*fissure);
      col=mix(col,clayCol,cw);
     }else if(uStyle<=2.5){
      float cw=clamp(uStyle-1.,0.,1.);
      vec3 cine=col*mix(vec3(.68,.74,.92),vec3(1.22,1.14,1.06),smoothstep(-.15,.55,ndl));
      cine+=uPeak*rimEdge*.22;
      col=mix(col,cine,cw);
     }else{
      float cw=clamp(uStyle-2.,0.,1.);
      vec3 ice=mix(col*vec3(.74,.92,1.16),vec3(.38,.66,.98),rimEdge*.48+.18*snowMask);
      col=mix(col,ice,cw);
     }
    }

    // 6) Layered alpine valley mist & aerial perspective separating all 4 ranges cleanly
    float wisp=.85+.15*sin(vW.x*.19+uNear*7.1+uTime*.08)+.08*cos(vW.x*.47-uNear*4.3);
    float valleyFog=pow(1.-vHf,2.05)*mix(.38,.78,farAmt)*wisp;
    float airHaze=farAmt*mix(.12,.38,1.-vHf);
    float mtMist=clamp(valleyFog+airHaze*.54,0.,.80);
    col=mix(col,uMist,mtMist);
    gl_FragColor=vec4(col,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 })

 // 4 sculpted glacial alpine ranges (Cathedral Matterhorn Wall -> Serrated Mid-Far -> Craggy Spurs -> Near Foothills)
 const mountains=[],summitAnchors=[]
 const RANGE_SPECS=[
  // [z, width, height, depthSpan, segX, segY, seed, baseOffset, rockDark, rockLit, snowTint, peaks]
  [-66,58,10.6,9.5,240,56,2.2,1.8,'#2c4166','#5f7da6','#f9fcff',[[-11.5,1.38,5.8],[1.2,1.18,5.2],[12.8,1.44,6.1],[-22.5,1.12,5.5],[23.5,1.22,5.8]]],
  [-48,46,6.3,8.0,200,48,9.4,1.0,'#24395c','#4f6f98','#eef6ff',[[-9.8,1.28,4.6],[6.4,1.34,4.9],[-1.6,.92,4.2],[16.8,1.18,4.8],[-18.2,1.10,4.5]]],
  [-34,36,3.5,6.5,176,40,5.7,.35,'#1d3150','#416187','#dceaf9',[[-7.4,1.24,3.8],[7.8,1.28,3.9],[-13.8,1.10,3.6],[14.2,1.08,3.6]]],
  [-24,30,1.55,5.0,128,28,13.1,-.15,'#1a2d48','#385678','#d4e6f8',[[-5.6,1.12,3.4],[6.0,1.16,3.5],[-11.5,1.04,3.2],[11.8,1.05,3.2]]]
 ]
 for(let ri=0;ri<RANGE_SPECS.length;ri++){
  const [z,w,h,dSpan,segX,segY,seed,base,rockDark,rockLit,snowTint,peaks]=RANGE_SPECS[ri]
  const g=new T.PlaneGeometry(w,1,segX,segY),p=g.attributes.position
  const hfArr=new Float32Array(p.count),crestArr=new Float32Array(p.count),gullyArr=new Float32Array(p.count)
  let minY=1e9,maxY=-1e9
  const ys=new Float32Array(p.count)
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),v=p.getY(i)+.5,depth=(1-v)*dSpan
   // Compose dramatic sculptural glacial horns/pyramids + jagged domain-warped ridged multifractal
   let horn=0
   for(const [px,amp,rad] of peaks){
    const dx=Math.abs(x-px)
    // Sharp pyramidal triangular falloff (Matterhorn silhouette!) instead of soft bell curves
    const tri=Math.max(0,1-dx/rad)
    horn=Math.max(horn,Math.pow(tri,1.38)*amp)
   }
   const rMacro=ridge(x*.15+seed,depth*.18+seed)
   const rFine=ridge(x*.42+seed*2.3,depth*.44+seed*1.7)
   // Down-slope eroded glacial couloirs (chutes carved from peak downward into valley)
   const gullyVal=1-Math.abs(vn(x*.72+v*.85+seed*3.1,v*1.45+seed)-.5)*2
   const gullyCut=Math.pow(gullyVal,2.2)*(1-v*.65)*Math.pow(v,.45)*.22
   const terrace=.045*Math.sin(v*Math.PI*7+vn(x*.35+seed,seed)*2.4)*v
   const env=.42+.62*horn+.32*vn(x*.19+seed*3,seed)
   const crestProf=Math.pow(v,.86)
   const y=crestProf*h*env*(.32+.88*rMacro+.24*rFine-gullyCut+terrace)+base*.3-.42
   const pz=z+depth-horn*v*1.6 // Slight 3D depth protrusion on hero peaks for genuine parallax & oblique shading!
   p.setXYZ(i,x,y,pz)
   ys[i]=y;if(y<minY)minY=y;if(y>maxY)maxY=y
   crestArr[i]=T.MathUtils.clamp(Math.pow(v,2.6)*(.45+.55*rMacro)+Math.max(0,horn-.45)*v*.5,0,1)
   gullyArr[i]=T.MathUtils.clamp(gullyVal*v,0,1)
  }
  const span=Math.max(.5,maxY-minY)
  for(let i=0;i<p.count;i++)hfArr[i]=T.MathUtils.clamp((ys[i]-minY)/span,0,1)
  // Collect tallest summit anchors on the 2 grandest ranges for wind-blown spindrift snow plumes!
  if(ri<2){
   const stride=Math.floor(segX/12)
   for(let col=1;col<segX;col+=stride){
    let bestI=-1,bestY=-1e9
    for(let row=Math.floor(segY*.72);row<=segY;row++){
     const idx=row*(segX+1)+col
     if(ys[idx]>bestY){bestY=ys[idx];bestI=idx}
    }
    if(bestI>=0&&(bestY-minY)/span>.64){
     summitAnchors.push({x:p.getX(bestI),y:bestY,z:p.getZ(bestI)+.35,near:(z+80)/60,seed:bestI*.17})
    }
   }
  }
  g.setAttribute('aHf',new T.BufferAttribute(hfArr,1))
  g.setAttribute('aCrest',new T.BufferAttribute(crestArr,1))
  g.setAttribute('aGully',new T.BufferAttribute(gullyArr,1))
  g.computeVertexNormals()
  const near=(z+80)/60
  const mtMat=makeAlpineMat(near,minY,span,seed,rockDark,rockLit,snowTint)
  const m=new T.Mesh(g,mtMat);scene.add(m);mountains.push([m,near])
 }
 // Wind-driven Alpine Summit Spindrift Plumes (translucent snow banners blowing off tallest glacial crests!)
 const spinPerPeak=14,spinCount=summitAnchors.length*spinPerPeak
 const spinPos=new Float32Array(spinCount*3),spinSize=new Float32Array(spinCount),spinAlpha=new Float32Array(spinCount)
 const spinGeo=new T.BufferGeometry()
 spinGeo.setAttribute('position',new T.BufferAttribute(spinPos,3))
 spinGeo.setAttribute('aSize',new T.BufferAttribute(spinSize,1))
 spinGeo.setAttribute('aAlpha',new T.BufferAttribute(spinAlpha,1))
 const spinMat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  uniforms:{uCol:{value:C('#eef6ff')},uOp:{value:.24}},
  vertexShader:`attribute float aSize;attribute float aAlpha;varying float vA;
   void main(){vA=aAlpha;vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=aSize*280./max(10.,-mv.z);}`,
  fragmentShader:`uniform vec3 uCol;uniform float uOp;varying float vA;
   void main(){
    // Wind-stretched thin spindrift plume streak (never chunky cotton circles!)
    vec2 q=(gl_PointCoord-.5)*vec2(2.0,6.2);
    q.y+=.35*sin(q.x*3.2);
    float d=dot(q,q);if(d>1.)discard;
    float soft=pow(1.-d,2.4);
    gl_FragColor=vec4(uCol,soft*vA*uOp);
   }`
 })
 const spindrift=new T.Points(spinGeo,spinMat);spindrift.frustumCulled=false;scene.add(spindrift)
 // Snowfield: real 3D rolling perimeter snowdrifts + multi-scale wind sastrugi, granular powder micro-bump, subsurface ice scattering, carved ski tracks & dual-layer diamond-dust sparkles!
 const field={scroll:{value:new T.Vector2()},heading:{value:new T.Vector2(.5,.86)},track:{value:0},ski:{value:0},tint:{value:C('#fff')},shade:{value:C('#fff')},feet:{value:0}}
 const snow=new T.MeshStandardMaterial({color:'#e2eaf4',roughness:.93,envMapIntensity:.32})
 snow.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{uScroll:field.scroll,uHead:field.heading,uTrack:field.track,uSki:field.ski,uTint:field.tint,uShade:field.shade,uFeet:field.feet,uMist:atmo.mist,uFwCol:atmo.fwColor,uFwFlash:atmo.fwFlash,uTime:atmo.time,uStyle:atmo.styleMode,uNight:atmo.night,uAurora:atmo.aurora,uDusk:atmo.dusk})
  s.vertexShader='varying vec3 vW;varying float vGDist;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvec4 _gw=modelMatrix*vec4(transformed,1.);vW=_gw.xyz;vGDist=length(cameraPosition-_gw.xyz);')
  s.fragmentShader='varying vec3 vW;varying float vGDist;uniform vec2 uScroll,uHead;uniform float uTrack,uSki,uFeet,uFwFlash,uTime,uStyle,uNight,uAurora,uDusk;uniform vec3 uTint,uShade,uMist,uFwCol;'+NOISE+`
  float lane(float s){return .34*sin(s*1.55);}
  // Multi-scale snow micro-relief: rolling drifts + anisotropic wind-carved sastrugi + fine powdery snow crust + crisp ski/boot carvings!
  float hgt(vec2 p){
   vec2 q=p+uScroll;
   // Broad, low-frequency powder drifts read as soft snow on a phone screen.
   // Keep the relief shallow so the ground does not turn into hard horizontal ridges.
   float macro=.17*fbm(q*.42)+.045*fbm(q*1.45);
   // Anisotropic wind-sculpted snow sastrugi waves (aligned obliquely across the slope)
   vec2 sq=vec2(q.x*.84+q.y*.54,-q.x*.54+q.y*.84);
   float sastrugi=.014*pow(.5+.5*sin(sq.y*2.8+fbm(sq*1.05)*3.0),1.45)*(.65+.35*vn(sq*2.2));
   // Tactile powdery snow crust & fine crystal grain
   float powder=.007*fbm(q*5.8)+.0025*vn(q*20.);
   float h=macro+sastrugi+powder;
   float s=dot(p,uHead),d=dot(p,vec2(uHead.y,-uHead.x)),sw=dot(q,uHead);
   float c=lane(sw)-lane(dot(uScroll,uHead)),behind=1.-smoothstep(-.18,.34,s),fade=exp(-max(0.,-s-.8)*.085);
   float pN=.82+.36*vn(vec2(sw*4.5,d*9.5));
   for(int i=0;i<2;i++){
    float e=d-c-(float(i)-.5)*.225;
    float gr=exp(-e*e/.0025),bm=exp(-pow(abs(e)-.088,2.)/.0013)*pN;
    h+=uTrack*behind*fade*(-.038*gr+.019*bm);
   }
   // Crisp sculpted boot footprints with raised powdery rims
   vec2 g=q*vec2(2.6,1.7),id=floor(g),f=(fract(g)-.5-.3*(vec2(h21(id),h21(id+7.))-.5))*vec2(1.,1.5);
   float fDist=dot(f,f),fOn=uFeet*step(.70,h21(id+3.));
   h+=fOn*(-.034*exp(-fDist*46.)+.011*exp(-pow(sqrt(fDist)-.18,2.)*160.));
   return h;}
  `+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   float e=.009+length(vW.xz)*.0018,h0=hgt(vW.xz),hx=hgt(vW.xz+vec2(e,0.)),hz=hgt(vW.xz+vec2(0.,e));
   vec3 bump=normalize(vec3((h0-hx)/e*.58,1.,(h0-hz)/e*.58));
   float slope=(hgt(vW.xz+vec2(-.05,.07))-h0)/.086;
   float grain=vn((vW.xz+uScroll)*32.);
   float driftShade=smoothstep(-.42,.30,-slope*1.85+1.05*(h0-.14));
   // Cold snow subsurface scattering (SSS): icy azure-cobalt in hollows, creamy bright powder on sunlit/moonlit crests!
   vec3 sssTint=mix(uShade*vec3(.86,.95,1.08),uTint*vec3(1.02,1.02,1.03),driftShade);
   diffuseColor.rgb*=sssTint*(.955+.070*grain);
   vec2 sq=vW.xz+uScroll;
   float ss0=dot(vW.xz,uHead),sd0=dot(vW.xz,vec2(uHead.y,-uHead.x)),ssw=dot(sq,uHead);
   float sc0=lane(ssw)-lane(dot(uScroll,uHead));
   float sBehind=1.-smoothstep(-.18,.34,ss0),sFade=exp(-max(0.,-ss0-.8)*.09);
   float skiSpan=smoothstep(-.54,-.28,ss0)*(1.-smoothstep(.26,.54,ss0));
   float grOcc=0.,bmLift=0.,skiAO=0.;
   for(int i=0;i<2;i++){
    float se=sd0-sc0-(float(i)-.5)*.225;
    grOcc+=exp(-se*se/.0034);
    bmLift+=exp(-pow(abs(se)-.090,2.)/.0016);
    skiAO+=exp(-se*se/.0052);
   }
   float bootAO=exp(-pow(sd0-sc0,2.)/.034)*smoothstep(-.26,-.04,ss0)*(1.-smoothstep(.04,.24,ss0))*.44;
   vec2 fg0=sq*vec2(2.6,1.7),fid=floor(fg0),ff=(fract(fg0)-.5-.3*(vec2(h21(fid),h21(fid+7.))-.5))*vec2(1.,1.5);
   float footOcc=uFeet*step(.70,h21(fid+3.))*exp(-dot(ff,ff)*42.);
   float footRim=uFeet*step(.70,h21(fid+3.))*exp(-pow(length(ff)-.18,2.)*140.);
   float contact=clamp(uTrack*sBehind*sFade*grOcc*.38+uSki*(skiSpan*skiAO*.28+bootAO*.28)+footOcc*.26,0.,.52);
   diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*uShade*vec3(.78,.88,1.04),contact);
   diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*uTint*1.08,clamp(uTrack*sBehind*sFade*bmLift*.22+footRim*.14,0.,.26));
`)
  .replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize((viewMatrix*vec4(bump,0.)).xyz);')
  .replace('#include <tonemapping_fragment>',`
   // Grazing frosty snow sheen (simulates forward-scattering backlit powder rim!)
   vec3 viewD=normalize(cameraPosition-vW);
   float graz=pow(1.-max(0.,dot(bump,viewD)),3.2);
   vec3 sheenCol=mix(mix(vec3(.78,.90,1.),vec3(1.,.78,.68),uDusk),vec3(.24,.42,.74),uNight);
   gl_FragColor.rgb+=sheenCol*graz*(1.-smoothstep(8.,26.,vGDist))*.16;
   // Dual-scale physical micro-facet ice crystal diamond dust sparkles (fine crisp glints + subtle warm/cool twinkle!)
   if(vGDist<18.){
    float nearFade=(1.-smoothstep(3.5,16.5,vGDist));
    vec2 sp1=floor((vW.xz+uScroll)*36.);
    vec2 sf1=fract((vW.xz+uScroll)*36.)-.5;
    float crystal1=exp(-dot(sf1,sf1)*180.);
    float h1=h21(sp1+19.3);
    float glintTot=0.;
    if(h1>.905){
     vec3 fN=normalize(vec3(h21(sp1+3.1)-.5,1.15,h21(sp1+7.7)-.5));
     float g1=pow(max(0.,dot(reflect(-normalize(vec3(-.32,.84,.44)),fN),viewD)),34.);
     glintTot+=g1*crystal1*(.52+.48*sin(uTime*4.8+h1*95.));
    }
    vec2 sp2=floor((vW.xz+uScroll)*18.);
    vec2 sf2=fract((vW.xz+uScroll)*18.)-.5;
    float crystal2=exp(-dot(sf2,sf2)*92.);
    float h2=h21(sp2+71.7);
    if(h2>.94){
     vec3 fN2=normalize(vec3(h21(sp2+11.1)-.5,1.25,h21(sp2+29.3)-.5));
     float g2=pow(max(0.,dot(reflect(-normalize(vec3(.28,.80,.52)),fN2),viewD)),28.);
     glintTot+=g2*crystal2*(.45+.55*sin(uTime*3.3+h2*72.))*.85;
    }
    // Keep the Y-fork powder soft. Its own sparse shoe prints carry the detail,
    // so the broad snowfield should not become a tiled field of bright squares.
    glintTot*=mix(.28,1.,clamp(uFeet,0.,1.));
    vec3 spCol=mix(vec3(1.,.98,.94),mix(vec3(.80,.92,1.),uFwCol,clamp(uFwFlash,0.,1.)),uNight);
    if(uAurora>.01)spCol=mix(spCol,vec3(.55,1.,.88),uAurora*uNight*.45);
    gl_FragColor.rgb+=spCol*glintTot*nearFade*(.95+uNight*.55+uFwFlash*1.05);
   }
   // Dynamic aurora & firework sky light bounce across snowfield drifts
   float fwArea=exp(-length(vW.xz-vec2(0.,-1.))*.055);
   gl_FragColor.rgb+=uFwCol*uFwFlash*fwArea*.30;
   if(uAurora>.01)gl_FragColor.rgb+=vec3(.04,.24,.20)*uAurora*uNight*fwArea*.36;
   if(uStyle>.01&&uStyle<=1.5){
    float clayW=clamp(uStyle,0.,1.),lum=dot(gl_FragColor.rgb,vec3(.299,.587,.114));
    gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.54,.51,.48)*(.38+.82*lum),clayW);
   }
   float gMist=smoothstep(19.,43.,vGDist)*.88;
   gl_FragColor.rgb=mix(gl_FragColor.rgb,uMist,gMist);
   #include <tonemapping_fragment>`)
 }
 snow.customProgramCacheKey=()=>'world-snow-v5'
 // Continuous 360-deg subdivided snowfield (z in [-58, +54], x in [-42, +42]): eliminates the z=+12 horizon seam during 48-60s +Z orbit!
 // Dead-flat across the entire foreground/stage/cafe/Y-fork corridor (ZERO poke-through!), softly billowing snowbanks along outer flanks & far horizons!
 const groundGeo=new T.PlaneGeometry(84,112,84,104).rotateX(-Math.PI/2)
 {
  const gp=groundGeo.attributes.position
  for(let i=0;i<gp.count;i++){
   const x=gp.getX(i),z=gp.getZ(i)-2
   const corridorFlat=(1-T.MathUtils.smoothstep(Math.abs(x),5.8,9.2))*(1-T.MathUtils.smoothstep(-z,15.0,21.0))*(1-T.MathUtils.smoothstep(z,12.0,20.0))
   const mask=1-corridorFlat
   const drift=(.18*fbm2(x*.14+2.1,z*.14+4.3)+.07*vn(x*.34+7.3,z*.34+1.2)-.06)*mask
   gp.setY(i,Math.max(0,drift))
  }
  groundGeo.computeVertexNormals()
 }
 const ground=new T.Mesh(groundGeo,snow);ground.position.z=-2;ground.receiveShadow=true;scene.add(ground)
 // Pines: 5 varied organic alpine species with feathery drooping spruce boughs and pillowy 3D snow cushions.
 const PINE_SPECS=[
  {tiers:7,h:2.48,baseR:.66,baseY:.44,taper:.88,droop:.44,snowCov:.92,snowThick:1.02,leanX:.022,leanZ:-.015,asym:.18,dark:'#0b221b',mid:'#173d30',tip:'#2d5c4a',bark:'#553b2b'},
  {tiers:8,h:2.64,baseR:.57,baseY:.46,taper:.95,droop:.46,snowCov:.84,snowThick:.90,leanX:-.028,leanZ:.018,asym:.20,dark:'#0b2026',mid:'#173b43',tip:'#325e64',bark:'#4e382d'},
  {tiers:6,h:2.34,baseR:.72,baseY:.42,taper:.81,droop:.50,snowCov:1.00,snowThick:1.16,leanX:.034,leanZ:.020,asym:.23,dark:'#091e17',mid:'#143729',tip:'#285241',bark:'#5c402f'},
  {tiers:7,h:2.52,baseR:.63,baseY:.47,taper:.86,droop:.42,snowCov:.88,snowThick:.98,leanX:-.044,leanZ:-.024,asym:.30,dark:'#0e2623',mid:'#1f4640',tip:'#3d6b63',bark:'#543e32'},
  {tiers:6,h:2.28,baseR:.62,baseY:.41,taper:.79,droop:.44,snowCov:.95,snowThick:1.06,leanX:.016,leanZ:-.026,asym:.20,dark:'#0c251b',mid:'#1c4533',tip:'#34664d',bark:'#5e4432'}
 ]
 function pine(seed,specIdx=0){
  const sp=PINE_SPECS[specIdx%PINE_SPECS.length],parts=[]
  const r=(i,k)=>vn(i*3.17+seed*11.3+specIdx*7.1,k*5.31+seed*2.7)
  const cDark=C(sp.dark),cMid=C(sp.mid),cTip=C(sp.tip),cFrost=C('#8db3b0')
  const cSnowTop=C('#f9fcff'),cSnowMid=C('#d8e8f8'),cSnowLow=C('#9ebce0'),tmp=new T.Color()
  const cx=y=>sp.leanX*Math.pow(Math.max(0,y/sp.h),1.4),cz=y=>sp.leanZ*Math.pow(Math.max(0,y/sp.h),1.4)
  const mkGeo=(pos,col,idx)=>{
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
   g.setAttribute('color',new T.Float32BufferAttribute(col,3))
   g.setIndex(idx);g.computeVertexNormals();return g
  }
  const addGeo=(pos,col,idx)=>parts.push(mkGeo(pos,col,idx))
  // Organic gently curved tapered trunk
  {
   const tr=new T.CylinderGeometry(.024,.082,sp.h*.85,7,5),tp=tr.attributes.position,tc=[]
   const cBark=C(sp.bark),cBarkDark=cBark.clone().multiplyScalar(.60)
   for(let i=0;i<tp.count;i++){
    const y=tp.getY(i)+sp.h*.425-.06,hf=T.MathUtils.clamp(y/sp.h,0,1)
    tp.setXYZ(i,tp.getX(i)+cx(y),y,tp.getZ(i)+cz(y))
    cBarkDark.clone().lerp(cBark,T.MathUtils.smoothstep(hf,.05,.45)).toArray(tc,i*3)
   }
   tr.deleteAttribute('uv');tr.setAttribute('color',new T.Float32BufferAttribute(tc,3));tr.computeVertexNormals();parts.push(tr)
  }
  // Dark interior evergreen shadow core so sky never peeks harshly through bough gaps
  {
   const co=new T.CylinderGeometry(.024,sp.baseR*.38,sp.h-sp.baseY-.16,7,3),cp=co.attributes.position,cc=[]
   for(let i=0;i<cp.count;i++){
    const y=cp.getY(i)+(sp.h+sp.baseY-.10)*.5,hf=T.MathUtils.clamp((y-sp.baseY)/(sp.h-sp.baseY),0,1)
    const w=1-.18*hf
    cp.setXYZ(i,cp.getX(i)*w+cx(y),y,cp.getZ(i)*w+cz(y))
    cDark.clone().multiplyScalar(.50+.24*hf).toArray(cc,i*3)
   }
   co.deleteAttribute('uv');co.setAttribute('color',new T.Float32BufferAttribute(cc,3));co.computeVertexNormals();parts.push(co)
  }
  // Helper: closed rounded pillowy 3D snow cushion hugging a curved bough spine
  const addSnowPillow=(spineFn,vX,vZ,t0,t1,hwMax,hMax,phase,nL=4,nC=7)=>{
   const pos=[],col=[],idx=[]
   const s0=spineFn(t0),s1=spineFn(t1)
   pos.push(s0[0],s0[1]+hMax*.14,s0[2]);cSnowMid.clone().multiplyScalar(.88).toArray(col,col.length)
   pos.push(s1[0],s1[1]+hMax*.10,s1[2]);cSnowMid.clone().multiplyScalar(.96).toArray(col,col.length)
   for(let i=1;i<nL;i++){
    const u=i/nL,t=lerp(t0,t1,u),spPt=spineFn(t)
    const env=Math.pow(Math.sin(u*Math.PI),.52)
    const lump=1+.22*Math.sin(u*Math.PI*2.6+phase)+.09*Math.cos(u*Math.PI*4.3+phase*1.7)
    const rx=hwMax*env*lump,ry=hMax*env*lump
    const depthLit=.84+.16*u
    for(let j=0;j<nC;j++){
     const th=j/nC*Math.PI*2,ct=Math.cos(th),st=Math.sin(th)
     const lat=rx*ct
     const drape=-.22*(ct*ct)*ry
     const dy=(st>=0?ry*Math.pow(st,.76):ry*.12*st)+drape
     pos.push(spPt[0]+vX*lat,spPt[1]+dy,spPt[2]+vZ*lat)
     const upW=T.MathUtils.smoothstep(st,-.16,.66)
     if(st<0)tmp.copy(cSnowLow).lerp(cSnowMid,T.MathUtils.smoothstep(st,-1,0))
     else tmp.copy(cSnowMid).lerp(cSnowTop,upW)
     tmp.multiplyScalar(depthLit).toArray(col,col.length)
    }
   }
   const ring=(i,j)=>2+(i-1)*nC+(j%nC)
   for(let j=0;j<nC;j++)idx.push(0,ring(1,j+1),ring(1,j))
   for(let i=1;i<nL-1;i++)for(let j=0;j<nC;j++){
    const a=ring(i,j),b=ring(i+1,j),c=ring(i,j+1),d=ring(i+1,j+1)
    idx.push(a,c,b,c,d,b)
   }
   for(let j=0;j<nC;j++)idx.push(1,ring(nL-1,j),ring(nL-1,j+1))
   addGeo(pos,col,idx)
  }
  // Helper: finely feathered serrated multi-tuft drooping evergreen bough spray
  const addBough=(ox,oy,oz,ang,len,hw,drp,tipLift,sway,armTone,armSeed,withSnow,covScale)=>{
   const uX=Math.sin(ang),uZ=Math.cos(ang),vX=Math.cos(ang),vZ=-Math.sin(ang)
   const archH=.030+.048*len
   const spine=t=>{
    const rad=len*t,sw=sway*Math.sin(t*Math.PI)
    const y=oy-drp*Math.pow(t,1.52)+tipLift*Math.pow(Math.max(0,t-.72)/.28,2.)+archH*(1-.46*t)
    return [ox+uX*rad+vX*sw,y,oz+uZ*rad+vZ*sw]
   }
   const nU=4,nV=10,pos=[],col=[],idx=[]
   // Alternating needle-spray tuft profile: 5 sharp feathered pine tips with deep notches between them
   const lobeReach=[.64,.95,.68,1.02,.76,1.06,.76,1.02,.68,.95,.64]
   const tuftDrop=[.05,.10,.02,.08,.01,.05,.01,.08,.02,.10,.05]
   for(let i=0;i<=nU;i++){
    const t=i/nU,wEnv=hw*(.22+.88*Math.sin(Math.pow(t,.70)*Math.PI*.86))*(.92+.12*Math.sin(t*12.+armSeed))
    const sw=sway*Math.sin(t*Math.PI)
    for(let j=0;j<=nV;j++){
     const s=j/nV*2-1,as=Math.abs(s)
     const reach=lerp(1,lobeReach[j],Math.pow(t,.85))*len*t
     const lat=s*wEnv*(1+.09*(j%2?1:-1)*t)+sw
     const fringeDrop=(.045+.15*len)*Math.pow(as,1.38)*(.30+.70*t)
     const hangTuft=tuftDrop[j]*len*Math.pow(t,1.35)
     const y=oy-drp*Math.pow(t,1.52)+tipLift*Math.pow(Math.max(0,t-.72)/.28,2.)+archH*(1-as*as)*(1-.44*t)-fringeDrop-hangTuft
     pos.push(ox+uX*reach+vX*lat,y,oz+uZ*reach+vZ*lat)
     const isTip=(j%2===1||j===5)&&i>=3
     const tipW=T.MathUtils.smoothstep(t*.82+as*.35+(isTip?.16:0),.46,1.05)
     tmp.copy(cDark).lerp(cMid,T.MathUtils.smoothstep(t,.14,.70)).lerp(cTip,tipW*.82)
     if(withSnow){
      const frost=(1-as*.95)*T.MathUtils.smoothstep(t,.16,.80)*.14
      tmp.lerp(cFrost,frost)
     }
     const grooveShd=(j%2===0&&j!==0&&j!==nV)?.84:1.0
     tmp.multiplyScalar((.52+.52*t)*(1-as*.12)*grooveShd*armTone).toArray(col,col.length)
    }
   }
   for(let i=0;i<nU;i++)for(let j=0;j<nV;j++){
    const a=i*(nV+1)+j,b=a+nV+1,c=a+1,d=b+1
    idx.push(a,b,c,c,b,d)
   }
   addGeo(pos,col,idx)
   if(withSnow&&covScale>.25){
    const t0=.14+.08*r(armSeed,1.3),t1=Math.min(.90,.78+.11*r(armSeed,2.9))
    const hMax=(.038+.078*len)*sp.snowThick*(.84+.28*r(armSeed,4.1))
    const snowSpine=t=>{const p=spine(t);return [p[0],p[1]+.010+hMax*.16,p[2]]}
    addSnowPillow(snowSpine,vX,vZ,t0,t1,hw*.56*covScale,hMax,armSeed*2.3,4,7)
    // Occasional secondary clustered snow puff nestled on a lateral spray
    if(len>.35&&r(armSeed,6.7)>.38){
     const side=r(armSeed,8.1)>.5?1:-1,ts=.54+.18*r(armSeed,9.4),ps=spine(ts)
     const puffOff=hw*.40*side,pAng=ang+side*.36
     const puX=Math.sin(pAng),puZ=Math.cos(pAng),pvX=Math.cos(pAng),pvZ=-Math.sin(pAng)
     const puffLen=len*.30,pHMax=(.028+.050*len)*sp.snowThick
     const puffBase=[ps[0]+vX*puffOff,ps[1]-.010*len+pHMax*.16,ps[2]+vZ*puffOff]
     const puffSpine=u=>[puffBase[0]+puX*puffLen*(u-.45),puffBase[1]-.038*len*u*u,puffBase[2]+puZ*puffLen*(u-.45)]
     addSnowPillow(puffSpine,pvX,pvZ,0,1,hw*.30*covScale,pHMax,armSeed*5.1,3,6)
    }
   }
  }
  // 6..8 staggered asymmetric branch whorls
  const windDir=seed*2.1+specIdx*1.3,tierSpan=sp.h-sp.baseY-.34,tierStep=tierSpan/Math.max(1,sp.tiers-1)
  for(let k=0;k<sp.tiers;k++){
   const f=sp.tiers>1?k/(sp.tiers-1):0
   const baseTierY=sp.baseY+Math.pow(f,.92)*tierSpan
   const baseTierR=sp.baseR*Math.pow(1-f*.80,sp.taper)+.12
   const arms=Math.max(5,Math.min(8,Math.round(lerp(8.0,5.0,f)+(r(k,1.1)-.5)*1.1)))
   const whorlRot=k*2.39996+seed*1.7+specIdx*.9
   for(let arm=0;arm<arms;arm++){
    const aSeed=k*19+arm*3.7+seed*5.1
    const ang=whorlRot+(arm/arms)*Math.PI*2+(r(arm,k+2)-.5)*(Math.PI*2/arms)*.46
    const y=baseTierY+(r(arm+3,k)-.5)*tierStep*.42
    const len=baseTierR*(1+(r(arm+7,k)-.5)*2*sp.asym+.09*Math.cos(ang-windDir))
    const hw=len*(.44+.12*r(arm+11,k))*(1+.16*(1-f))
    const drp=len*sp.droop*(.82+.36*r(arm+13,k))*(1-.20*f)
    const tipLift=len*(.04+.045*r(arm+17,k))
    const sway=len*(r(arm+21,k)-.5)*.16
    const tone=.90+.18*r(arm+25,k)
    const cov=sp.snowCov*(.70+.46*r(arm+29,k))*(.90+.16*f)
    addBough(cx(y),y,cz(y),ang,len,hw,drp,tipLift,sway,tone,aSeed,true,cov)
   }
  }
  // Slender layered evergreen crown spire + delicate snow-tufted tip (no bulky white candle!)
  {
   const topY=sp.h-.34
   for(let sub=0;sub<2;sub++){
    const sy=topY+sub*.14,sr=.20-.07*sub,cnt=5-sub
    for(let j=0;j<cnt;j++){
     const a=j/cnt*Math.PI*2+seed*1.4+sub*1.1+(r(j,90+sub)-.5)*.35
     addBough(cx(sy),sy+.02*(j%2),cz(sy),a,sr*(.88+.24*r(j,80+sub)),sr*.46,sr*.34,sr*.04,0,.98,90+sub*7+j,true,sp.snowCov*(.78-.12*sub))
    }
   }
   const spireBase=sp.h-.14,capH=.22,capR=.048*sp.snowCov
   // Slender dark evergreen leader inside the apex tip
   const ldr=new T.ConeGeometry(.044,.22,6,1),lp=ldr.attributes.position,lc=[]
   for(let i=0;i<lp.count;i++){
    const y=lp.getY(i)+spireBase+.06,hf=T.MathUtils.clamp((y-spireBase)/.22,0,1)
    lp.setXYZ(i,lp.getX(i)+cx(y),y,lp.getZ(i)+cz(y))
    cMid.clone().lerp(cTip,hf).toArray(lc,i*3)
   }
   ldr.deleteAttribute('uv');ldr.setAttribute('color',new T.Float32BufferAttribute(lc,3));ldr.computeVertexNormals();parts.push(ldr)
   // Delicate soft snow cap perched on the very spire tip
   const nL=4,nC=7,pos=[],col=[],idx=[]
   const tipBase=spireBase+.07
   pos.push(cx(tipBase),tipBase,cz(tipBase));cSnowLow.toArray(col,col.length)
   pos.push(cx(tipBase+capH)+sp.leanX*.18,tipBase+capH,cz(tipBase+capH)+sp.leanZ*.18);cSnowTop.toArray(col,col.length)
   for(let i=1;i<nL;i++){
    const u=i/nL,y=tipBase+u*capH,rad=capR*Math.pow(Math.sin(u*Math.PI),.58)*(1-.52*u)
    const sx=cx(y)+sp.leanX*.18*u,sz=cz(y)+sp.leanZ*.18*u
    for(let j=0;j<nC;j++){
     const th=j/nC*Math.PI*2,jit=.90+.20*r(j+31,i+seed)
     pos.push(sx+Math.cos(th)*rad*jit,y,sz+Math.sin(th)*rad*jit)
     tmp.copy(cSnowLow).lerp(cSnowMid,T.MathUtils.smoothstep(u,0,.45)).lerp(cSnowTop,T.MathUtils.smoothstep(u,.30,.85)).toArray(col,col.length)
    }
   }
   const ring=(i,j)=>2+(i-1)*nC+(j%nC)
   for(let j=0;j<nC;j++)idx.push(0,ring(1,j),ring(1,j+1))
   for(let i=1;i<nL-1;i++)for(let j=0;j<nC;j++){
    const a=ring(i,j),b=ring(i+1,j),c=ring(i,j+1),d=ring(i+1,j+1)
    idx.push(a,b,c,c,b,d)
   }
   for(let j=0;j<nC;j++)idx.push(1,ring(nL-1,j+1),ring(nL-1,j))
   addGeo(pos,col,idx)
  }
  return mergeGeometries(parts)
 }
 const glow=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.16,'rgba(255,238,196,.95)');g.addColorStop(.42,'rgba(255,196,104,.3)');g.addColorStop(1,'rgba(255,170,70,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new T.CanvasTexture(c)})()
 const lampMat=new T.PointsMaterial({map:glow,size:.13,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false})
 const treeMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.88,side:T.DoubleSide})
 treeMat.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{uMist:atmo.mist,uFwCol:atmo.fwColor,uFwFlash:atmo.fwFlash,uWind:atmo.wind,uTime:atmo.time,uStyle:atmo.styleMode,uNight:atmo.night})
  s.vertexShader='varying vec3 vTreeW;varying float vTreeDist;varying vec3 vTreeCol;uniform vec3 uWind;uniform float uTime;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   vTreeCol=color;
   float swayH=clamp(position.y/2.4,0.,1.);
   float swayPh=uTime*2.3+modelMatrix[3][0]*.7+modelMatrix[3][2]*.4;
   float gust=.55+.45*sin(swayPh)+.22*cos(swayPh*1.8+position.y*2.);
   transformed.x+=uWind.x*swayH*swayH*.075*gust;
   transformed.z+=uWind.z*swayH*swayH*.065*gust;
   vec4 _tw=modelMatrix*vec4(transformed,1.);vTreeW=_tw.xyz;vTreeDist=length(cameraPosition-_tw.xyz);`)
  s.fragmentShader='varying vec3 vTreeW;varying float vTreeDist;varying vec3 vTreeCol;uniform vec3 uMist,uFwCol;uniform float uFwFlash,uStyle,uNight,uTime;'+NOISE+'\n'+s.fragmentShader.replace('#include <tonemapping_fragment>',`
   // Tactile powdery snow-cushion micro-grain, subsurface icy shadow & pinpoint ice glints on snowy pine boughs!
   float isSnowPill=smoothstep(.42,.68,min(vTreeCol.r,vTreeCol.g));
   if(isSnowPill>.05&&vTreeDist<22.){
    float sGrain=vn(vTreeW.xz*26.+vTreeW.y*18.);
    gl_FragColor.rgb*=mix(1.,.93+.13*sGrain,isSnowPill);
    vec2 tc=floor(vTreeW.xz*28.+vTreeW.y*20.);
    float th=h21(tc+31.7);
    if(th>.925){
     float tw=.5+.5*sin(uTime*4.4+th*85.);
     gl_FragColor.rgb+=vec3(.92,.97,1.)*isSnowPill*tw*(1.-smoothstep(6.,20.,vTreeDist))*(.24+uNight*.22);
    }
   }
   gl_FragColor.rgb+=uFwCol*uFwFlash*smoothstep(.4,2.4,vTreeW.y)*(.18+.20*isSnowPill);
   if(uStyle>.01&&uStyle<=1.5){
    float clayW=clamp(uStyle,0.,1.),lum=dot(gl_FragColor.rgb,vec3(.299,.587,.114));
    gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.52,.49,.46)*(.38+.78*lum),clayW);
   }
   float tBase=mix(1.18,.78,smoothstep(0.,2.5,vTreeW.y));
   float tMist=clamp(smoothstep(18.5,35.5,vTreeDist)*tBase,0.,.70);
   gl_FragColor.rgb=mix(gl_FragColor.rgb,uMist,tMist);
   #include <tonemapping_fragment>`)
 }
 treeMat.customProgramCacheKey=()=>'world-tree-v4'
 const kinds=[0,1,2,3,4].map(i=>pine((i+1)*1.7,i)),trees=[]
 const lampGeo=new T.BufferGeometry().setFromPoints(Array.from({length:46},(_,i)=>{const f=i/46,a=f*27,R=(1-f)*.68+.08;return new T.Vector3(Math.sin(a)*R,.3+f*2.05-.12*R,Math.cos(a)*R)}))
 const nearOrder=[0,2,1,3,4,0,4,1,2,3]
 let treeIdx=0
 // Keep the hero ski lane clear. The side pines still frame the scene but do not
 // cover the crouched skier or the dominant mountain peak in the portrait crop.
 for(const [x,z,s,far] of [[-2.25,-7,1.02,1],[-3.0,-8.4,1.12,1],[-2.10,-11,1.00,1],[2.25,-7.6,1.00,1],[3.05,-9.4,1.12,1],[2.15,-12,1.02,1],[-3.9,-10,1.16,1],[4.2,-11,1.18,1],[5.2,-9,1.08,1],[-5.2,-8,1.08,1],
  ...Array.from({length:52},(_,i)=>{
   const gx=(i-26)*.46+rnd()*.5,gz=-14.6-Math.pow(rnd(),.88)*12.2
   const ridgeCluster=.82+.34*vn(i*.34,2.1),valleyDip=.86+.22*T.MathUtils.smoothstep(Math.abs(gx),1.8,7.5)
   return [gx,gz,(.45+rnd()*.44)*ridgeCluster*valleyDip,0]
  })]){
  const kIdx=far?nearOrder[treeIdx%nearOrder.length]:Math.floor(rnd()*kinds.length)
  const t=new T.Mesh(kinds[kIdx],treeMat)
  const wVar=far?(.92+rnd()*.16):(.84+rnd()*.30),hVar=far?(.96+rnd()*.08):(.88+rnd()*.26)
  t.position.set(x,far?-.05:-.05-rnd()*.06,z)
  t.scale.set(s*wVar,s*hVar,s*wVar*(.94+rnd()*.12))
  t.rotation.set((rnd()-.5)*(far?.025:.07),rnd()*Math.PI*2,(rnd()-.5)*(far?.035:.09))
  scene.add(t)
  if(far){t.add(new T.Points(lampGeo,lampMat));t.castShadow=false}
  trees.push([t,x,z]);treeIdx++
 }
 // Foreground boughs frame the corners and travel with the camera.
 const needle=new T.ConeGeometry(.0048,.07,4).translate(0,.035,0),blob=new T.SphereGeometry(1,14,10),boughs=[]
 function bough(){
  const g=new T.Group(),twigs=[],up=new T.Vector3(0,1,0)
  const main=new T.QuadraticBezierCurve3(new T.Vector3(0,0,0),new T.Vector3(.24,.05,.02),new T.Vector3(.5,-.1,.04));twigs.push(main)
  for(let i=1;i<7;i++)for(const s of [-1,1]){const p=main.getPoint(i/7.4),l=.2*(1.15-i/8);twigs.push(new T.QuadraticBezierCurve3(p,p.clone().add(new T.Vector3(l*.55,s*l*.42,.02)),p.clone().add(new T.Vector3(l,s*l*.66-.04,.03))))}
  const list=[];twigs.forEach((c,ti)=>{const n=ti?26:46;for(let i=0;i<n;i++){const f=i/n,p=c.getPoint(f),d=c.getTangent(f),a=i*2.4,side=new T.Vector3(Math.cos(a),Math.sin(a),Math.sin(a*1.3)*.8);list.push([p,d.multiplyScalar(.85).addScaledVector(side,.75).normalize(),.7+rnd()*.5])}})
  const needles=new T.InstancedMesh(needle,new T.MeshStandardMaterial({roughness:.8}),list.length),m=new T.Matrix4(),q=new T.Quaternion()
  list.forEach(([p,d,s],i)=>{needles.setMatrixAt(i,m.compose(p,q.setFromUnitVectors(up,d),new T.Vector3(s,s,s)));needles.setColorAt(i,C('#24503d').lerp(C('#5f8f6d'),rnd()*.6))})
  g.add(needles)
  const caps=[];twigs.forEach((c,ti)=>{for(let i=0;i<(ti?2:6);i++){const p=c.getPoint((i+.6)/(ti?3:7)),s=(ti?.019:.026)*(.7+rnd()*.6);caps.push(blob.clone().scale(s*1.7,s*.72,s*1.25).translate(p.x,p.y+.022,p.z+.012))}})
  g.add(new T.Mesh(mergeGeometries(caps),new T.MeshStandardMaterial({color:'#f6faff',roughness:.9})))
  const pts=[];for(const c of twigs.filter((_,i)=>i%3===0))pts.push(c.getPoint(.95).add(new T.Vector3(0,-.02,.05)),c.getPoint(.4).add(new T.Vector3(0,-.03,.05)))
  g.add(new T.Points(new T.BufferGeometry().setFromPoints(pts),new T.PointsMaterial({map:glow,size:.04,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false})))
  camera.add(g);boughs.push(g);return g
 }
 for(let i=0;i<6;i++)bough()
 // ---- 3-Layer Cinematic Snowfall: 4 intricate 6-point dendritic crystal snowflakes + tumbling spin + soft foreground lens bokeh + low skimming ground powder veil!
 const dot=(()=>{const c=document.createElement('canvas');c.width=c.height=32;const x=c.getContext('2d'),g=x.createRadialGradient(16,16,0,16,16,16);g.addColorStop(0,'rgba(255,255,255,.95)');g.addColorStop(.5,'rgba(255,255,255,.6)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,32,32);return new T.CanvasTexture(c)})()
 const flakeAtlas=(()=>{
  const c=document.createElement('canvas');c.width=c.height=256
  const x=c.getContext('2d')
  const drawCrystal=(cx,cy,kind)=>{
   x.save();x.translate(cx,cy)
   // Soft translucent icy halo behind crystal core
   const rg=x.createRadialGradient(0,0,2,0,0,50)
   rg.addColorStop(0,'rgba(255,255,255,.92)');rg.addColorStop(.32,'rgba(232,245,255,.42)');rg.addColorStop(1,'rgba(220,240,255,0)')
   x.fillStyle=rg;x.beginPath();x.arc(0,0,50,0,Math.PI*2);x.fill()
   x.strokeStyle='rgba(255,255,255,.96)';x.lineCap='round'
   if(kind===0){
    // Classic 6-arm stellar dendritic snowflake
    for(let a=0;a<6;a++){
     x.save();x.rotate(a*Math.PI/3)
     x.lineWidth=3.6;x.beginPath();x.moveTo(0,0);x.lineTo(0,-46);x.stroke()
     x.lineWidth=2.4
     for(const [d,l] of [[16,14],[28,16],[38,10]]){
      x.beginPath();x.moveTo(0,-d);x.lineTo(-l,-d-l*.62);x.moveTo(0,-d);x.lineTo(l,-d-l*.62);x.stroke()
     }
     x.restore()
    }
   }else if(kind===1){
    // Hexagonal frosted plate crystal with 6 star tips
    x.fillStyle='rgba(240,248,255,.62)';x.beginPath()
    for(let a=0;a<6;a++){const th=a*Math.PI/3;x[a?'lineTo':'moveTo'](Math.cos(th)*22,Math.sin(th)*22)}
    x.closePath();x.fill();x.lineWidth=3.2;x.stroke()
    for(let a=0;a<6;a++){
     x.save();x.rotate(a*Math.PI/3)
     x.lineWidth=3.2;x.beginPath();x.moveTo(0,-18);x.lineTo(0,-46);x.stroke()
     x.lineWidth=2.2;x.beginPath();x.moveTo(0,-31);x.lineTo(-11,-39);x.moveTo(0,-31);x.lineTo(11,-39);x.stroke()
     x.restore()
    }
   }else if(kind===2){
    // Delicate fern-star 6-point crystal with tiny diamond tips
    for(let a=0;a<6;a++){
     x.save();x.rotate(a*Math.PI/3)
     x.lineWidth=3.0;x.beginPath();x.moveTo(0,0);x.lineTo(0,-44);x.stroke()
     x.lineWidth=2.0;x.beginPath();x.moveTo(0,-20);x.lineTo(-10,-28);x.moveTo(0,-20);x.lineTo(10,-28);x.stroke()
     x.fillStyle='#ffffff';x.beginPath();x.arc(0,-44,3.8,0,Math.PI*2);x.fill()
     x.restore()
    }
   }else{
    // Soft powdery snow-cluster fluff (for natural depth & near-camera bokeh!)
    const g2=x.createRadialGradient(0,0,4,0,0,46)
    g2.addColorStop(0,'rgba(255,255,255,.95)');g2.addColorStop(.52,'rgba(244,250,255,.68)');g2.addColorStop(.82,'rgba(225,240,255,.18)');g2.addColorStop(1,'rgba(220,238,255,0)')
    x.fillStyle=g2;x.beginPath();x.arc(0,0,46,0,Math.PI*2);x.fill()
   }
   x.restore()
  }
  drawCrystal(64,64,0);drawCrystal(192,64,1);drawCrystal(64,192,2);drawCrystal(192,192,3)
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex
 })()

 const flakes=1400,seeds=Array.from({length:flakes},(_,i)=>[rnd(),rnd(),rnd(),rnd(),i%4,(rnd()-.5)*4.2,rnd()>.89?1:0])
 const fp=new Float32Array(flakes*3),fSize=new Float32Array(flakes),fMeta=new Float32Array(flakes*3)
 const fg=new T.BufferGeometry()
 fg.setAttribute('position',new T.BufferAttribute(fp,3))
 fg.setAttribute('aSize',new T.BufferAttribute(fSize,1))
 fg.setAttribute('aMeta',new T.BufferAttribute(fMeta,3)) // x=variant(0..3), y=angle, z=opacity/bokeh
 const fallMat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  uniforms:{uAtlas:{value:flakeAtlas},uTint:{value:C('#ffffff')},uScale:{value:430},uOp:{value:.95}},
  vertexShader:`
   attribute float aSize;attribute vec3 aMeta;
   varying vec3 vMeta;varying float vNear;
   uniform float uScale;
   void main(){
    vMeta=aMeta;
    vec4 mv=modelViewMatrix*vec4(position,1.);
    float dist=max(.65,-mv.z);
    vNear=1.-smoothstep(1.8,4.6,dist);
    gl_Position=projectionMatrix*mv;
    gl_PointSize=clamp(aSize*uScale/dist,2.2,46.);
   }`,
  fragmentShader:`
   uniform sampler2D uAtlas;uniform vec3 uTint;uniform float uOp;
   varying vec3 vMeta;varying float vNear;
   void main(){
    // Rotate each crystal flake smoothly around its center!
    vec2 p=gl_PointCoord-.5;
    float c=cos(vMeta.y),s=sin(vMeta.y);
    vec2 rp=vec2(p.x*c-p.y*s,p.x*s+p.y*c)+.5;
    if(rp.x<0.||rp.x>1.||rp.y<0.||rp.y>1.)discard;
    // Near-camera flakes smoothly shift into soft glowing out-of-focus bokeh (tile 3)!
    float kind=vNear>.62?3.:floor(vMeta.x+.5);
    vec2 cell=vec2(mod(kind,2.),floor(kind*.5));
    vec4 tx=texture2D(uAtlas,(cell+rp)*.5);
    float alpha=tx.a*uOp*vMeta.z*(1.-vNear*.38);
    if(alpha<.015)discard;
    gl_FragColor=vec4(tx.rgb*uTint,alpha);
   }`
 })
 const fall=new T.Points(fg,fallMat);fall.frustumCulled=false;scene.add(fall)

 // Low ground-skimming blowing snow-powder drift veil (sweeps 3..26 cm above the snowfield in the 3D wind!)
 const driftN=110,driftSeeds=Array.from({length:driftN},()=>[rnd(),rnd(),rnd(),rnd()])
 const dp=new Float32Array(driftN*3),dSz=new Float32Array(driftN),dAl=new Float32Array(driftN)
 const dg=new T.BufferGeometry()
 dg.setAttribute('position',new T.BufferAttribute(dp,3))
 dg.setAttribute('aSize',new T.BufferAttribute(dSz,1))
 dg.setAttribute('aAlpha',new T.BufferAttribute(dAl,1))
 const driftMat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  uniforms:{uCol:{value:C('#eaf3ff')},uOp:{value:.24}},
  vertexShader:`attribute float aSize;attribute float aAlpha;varying float vA;
   void main(){vA=aAlpha;vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(aSize*280./max(1.2,-mv.z),4.,58.);}`,
  fragmentShader:`uniform vec3 uCol;uniform float uOp;varying float vA;
   void main(){
    vec2 q=(gl_PointCoord-.5)*vec2(1.9,5.4);
    q.y+=.25*sin(q.x*3.5);
    float d=dot(q,q);if(d>1.)discard;
    gl_FragColor=vec4(uCol,pow(1.-d,2.2)*vA*uOp);
   }`
 })
 const groundDrift=new T.Points(dg,driftMat);groundDrift.frustumCulled=false;scene.add(groundDrift)
 const mixc=(a,b,w)=>C(a).lerp(C(b),w)
 function update({time,dusk,night=0,aurora=0,hideCenterTrees=false,hideTrees=false,scroll,end,heading,track,feet,frame,wind=null,snowDensity=1,fwColor=null,fwFlash=0,styleMode=0,sunWarmth=0}){
  const wx=wind?.x??.2,wz=wind?.z??.1,wMag=Math.hypot(wx,wz)
  sky.material.uniforms.dusk.value=dusk;sky.material.uniforms.night.value=night;sky.material.uniforms.aurora.value=aurora;sky.material.uniforms.time.value=time;sky.material.uniforms.pan.value=scroll*.05;sky.material.uniforms.aspect.value=camera.aspect
  sky.material.uniforms.pitch.value=Math.max(0,-camera.matrixWorld.elements[9])
  hemi.color.copy(mixc('#dcebff','#c6c4e6',dusk)).lerp(C('#9ab4e6'),night);hemi.groundColor.copy(mixc('#cfdcf0','#9a93bd',dusk)).lerp(C('#8f8498'),night);hemi.intensity=lerp(lerp(1.25,1.12,dusk),1.08,night)
  sun.color.copy(mixc('#fff0dc','#ffd2b8',dusk)).lerp(C('#ffe7cd'),night);if(sunWarmth>0)sun.color.lerp(C('#ffae68'),Math.min(1,sunWarmth));sun.intensity=lerp(lerp(2.1,1.55,dusk),1.52,night)*(1+sunWarmth*.22)
  back.color.copy(mixc('#fff3d8','#ff9c66',dusk)).lerp(C('#9fc4ff'),night);back.intensity=lerp(lerp(1.5,2.2,dusk),1.75,night);scene.environmentIntensity=lerp(lerp(.5,.4,dusk),.38,night)
  field.tint.value.copy(mixc('#f7fbff','#e2dff0',dusk)).lerp(C('#d2e1f6'),night);field.shade.value.copy(mixc('#9dbbe6','#8492cc',dusk)).lerp(C('#6a84b8'),night)
  field.scroll.value.set(heading.x*scroll,heading.y*scroll);field.heading.value.set(heading.x,heading.y);field.track.value=track;field.feet.value=feet
  field.ski.value=track*T.MathUtils.clamp((end-scroll)/1.8,0,1)
  atmo.mist.value.copy(mixc('#b8d4ef','#cc98a4',dusk)).lerp(C('#182a4c'),night)
  atmo.peak.value.copy(mixc('#fff5e0','#ffb382',dusk)).lerp(C('#86a8dc'),night)
  atmo.dusk.value=dusk
  atmo.night.value=night
  atmo.aurora.value=aurora
  atmo.sunWarmth.value=sunWarmth
  atmo.time.value=time
  atmo.wind.value.set(wx,wind?.y??0,wz)
  if(fwColor)atmo.fwColor.value.copy(fwColor)
  atmo.fwFlash.value=fwFlash
  atmo.styleMode.value=styleMode
  for(const [m,near] of mountains){m.position.x=-scroll*.02*near}
  // Animate wind-blown summit spindrift snow banners off the tallest peaks
  const spDirX=wMag>.05?wx/wMag:1,spReach=1.6+Math.min(4.8,wMag*1.85),spRate=.18+Math.min(.55,wMag*.20)
  let si=0
  for(const anc of summitAnchors){
   const baseX=anc.x-scroll*.02*anc.near
   for(let j=0;j<spinPerPeak;j++){
    const f=((time*spRate+anc.seed+j/spinPerPeak)%1)
    const rise=Math.sin(f*Math.PI)*.42+.18*f+Math.sin(time*1.6+anc.seed*7+j)*.14*f
    spinPos[si*3]=baseX+spDirX*f*spReach
    spinPos[si*3+1]=anc.y+rise-.12*f*f
    spinPos[si*3+2]=anc.z+f*.6
    spinSize[si]=(.95+f*2.65)*(1+Math.min(.55,wMag*.2))
    spinAlpha[si]=Math.sin(f*Math.PI)*(1-f*.35)
    si++
   }
  }
  spinGeo.attributes.position.needsUpdate=true
  spinGeo.attributes.aSize.needsUpdate=true
  spinGeo.attributes.aAlpha.needsUpdate=true
  spinMat.uniforms.uCol.value.copy(mixc('#f6fbff','#ffd4be',dusk)).lerp(C('#7ca2d6'),night)
  spinMat.uniforms.uOp.value=Math.min(.42,(.12+wMag*.10)*(1-night*.35))
  for(const [t,x,z] of trees){
   const w=z<-13?24:11,far=z<-13?.35:1
   const px=((x-(scroll-end)*heading.x*far+w/2)%w+w*9)%w-w/2
   t.position.x=px
   t.visible=!hideTrees&&!(hideCenterTrees&&Math.abs(px)<3.6&&z>-18)
  }
  treeMat.color.copy(mixc('#eef3fb','#9fa0cc',dusk)).lerp(C('#6f82ac'),night);lampMat.size=lerp(.13+.05*dusk,.36,night);lampMat.opacity=lerp(.75+.25*dusk,1.,night);lampMat.color.copy(C('#ffffff').lerp(C('#ffe4a8'),night))
  const h=2*Math.tan(camera.fov*Math.PI/360)*2.2,w=h*camera.aspect
  const boughWind=1+Math.min(2.8,wMag*.85)
  boughs.forEach((g,i)=>{const [x,y,r,s,on]=frame[i];g.position.set(x*w/2,y*h/2,-2.2);g.scale.set(i%2?-s:s,s,s);g.rotation.z=r+.02*boughWind*Math.sin(time*(.9+wMag*.4)+i);g.visible=on!==0})
  const activeFlakes=Math.max(0,Math.min(flakes,Math.round(560*snowDensity)))
  const fallSpd=1+Math.min(2.2,wMag*.52),driftX=wx*.16
  const sizeBoost=1+Math.min(.55,Math.max(0,snowDensity-1)*.42)
  for(let i=0;i<activeFlakes;i++){
   const [a,b,c,d,kind,spin,isBokeh]=seeds[i]
   const y=1-((b+time*(.048+.052*d)*fallSpd)%1)
   const swirl=.024*Math.sin(time*(.7+d+wMag*.32)+c*20)+.012*Math.cos(time*1.4+a*17)
   const x=((a+swirl+time*driftX-scroll*.06)%1+100)%1
   const zPos=isBokeh?(1.6+c*2.6):(c*7.2-4.4)
   fp[i*3]=(x-.5)*(isBokeh?4.2:6.2);fp[i*3+1]=y*4.3-.1;fp[i*3+2]=zPos
   fSize[i]=(isBokeh?(.115+.085*d):(.062+.054*d))*sizeBoost
   fMeta[i*3]=isBokeh?3:kind
   fMeta[i*3+1]=time*spin+a*6.28
   fMeta[i*3+2]=(isBokeh?.46:(.72+.28*d))*Math.sin(Math.min(1,Math.max(0,y))*Math.PI)
  }
  fg.setDrawRange(0,activeFlakes)
  fg.attributes.position.needsUpdate=true
  fg.attributes.aSize.needsUpdate=true
  fg.attributes.aMeta.needsUpdate=true
  fallMat.uniforms.uTint.value.copy(mixc('#ffffff','#ffeae0',dusk)).lerp(C('#dceaff'),night)
  if(fwFlash>.05&&fwColor)fallMat.uniforms.uTint.value.lerp(fwColor,Math.min(.38,fwFlash*.35))
  fallMat.uniforms.uOp.value=Math.min(.98,.92+Math.max(0,snowDensity-1)*.06)

  // Low skimming ground-drift snow powder swept across snowfield surface in the 3D wind!
  const gActive=Math.min(driftN,Math.round(driftN*Math.min(1.4,.55+wMag*.45)*Math.min(1.2,snowDensity)))
  const gDir=wMag>.05?wx/wMag:1,gSpd=.14+Math.min(.55,wMag*.20)
  for(let i=0;i<gActive;i++){
   const [a,b,c,d]=driftSeeds[i]
   const f=((a+time*gSpd*(.7+.6*d))%1)
   dp[i*3]=(f-.5)*7.5*gDir
   dp[i*3+1]=.035+.18*b+.04*Math.sin(time*2.2+c*15)
   dp[i*3+2]=(c-.5)*6.5-1.2
   dSz[i]=.18+.22*d+(wMag>.8?.12:0)
   dAl[i]=Math.sin(f*Math.PI)*(.45+.55*d)
  }
  dg.setDrawRange(0,gActive)
  dg.attributes.position.needsUpdate=true;dg.attributes.aSize.needsUpdate=true;dg.attributes.aAlpha.needsUpdate=true
  driftMat.uniforms.uCol.value.copy(mixc('#f4f9ff','#ffd8c6',dusk)).lerp(C('#8cb0e0'),night)
  driftMat.uniforms.uOp.value=Math.min(.46,(.11+wMag*.11)*(1-night*.22))
 }
 return {update,sun,dot,glow,hemi,back,sky,fall,trees,mountains,ground,atmo,pineKinds:kinds,treeMat,lampGeo,lampMat}
}
