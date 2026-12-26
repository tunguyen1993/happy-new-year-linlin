// Runtime Pixar-Chibi 3D & Anime 2D character look upgrade for v5 (zero GLB rebuild, keeps all 45 bones & 27 morphs intact).
// Mode 0 (Default): Pixar-Chibi 3D Vinyl/Plush PBR — dual-lobe SSS skin, airbrushed rosy cheeks, soft bangs forehead shadow,
// glossy resin puppy eyes, volumetric sculpted hair with Kajiya-Kay luster, plush 3D quilted puffer jackets, and iridescent aurora goggles!
// Mode 1: Blender Clay 3D | Mode 2: Rim-Lit Cinema | Mode 3: Frost Crystal | Mode 4: Classic Anime 2D (ink outlines + cel + hatch).
import * as T from 'three'

const C=c=>new T.Color(c)

export function setupAnimeLook(kit,physUniforms=null){
 const {ski,anh}=kit
 const shared={
  uKeyDir:{value:new T.Vector3(-.34,.56,.75).normalize()},
  uMood:{value:C('#ffffff')},
  uNight:{value:0},
  uStyleMode:{value:0}, // 0=Pixar 3D (default), 1=Clay 3D, 2=Cinema Rim, 3=Frost Crystal, 4=Anime 2D
  uFwColor:{value:C('#ffd99a')},
  uFwFlash:{value:0}
 }
 const pUni=physUniforms||{
  uHairL:{value:Array.from({length:6},()=>new T.Vector3())},
  uHairB:{value:Array.from({length:6},()=>new T.Vector3())},
  uHairR:{value:Array.from({length:6},()=>new T.Vector3())},
  uHairCol:{value:[new T.Vector4(0,-.26,0,.20),new T.Vector4(.20,-.18,0,.135),new T.Vector4(-.20,-.18,0,.135)]},
  uHairState:{value:new T.Vector4(1,0,0,0)},
  uScarfDisp:{value:Array.from({length:6},()=>new T.Vector3())},
  uHairWave:{value:new T.Vector4(0,0,0,0)},
  uScarfWave:{value:new T.Vector4(0,0,0,0)}
 }
 // GLSL helper: piecewise-linear sample of 6-node Verlet displacement chain (0=root, 1=free tip)
 const CHAIN_GLSL=`
  vec3 sampleChain6(vec3 d[6],float u){
   float t=clamp(u,0.,1.)*5.;
   int i=int(floor(t));
   float f=fract(t);
   if(i<=0)return mix(d[0],d[1],f);
   if(i==1)return mix(d[1],d[2],f);
   if(i==2)return mix(d[2],d[3],f);
   if(i==3)return mix(d[3],d[4],f);
   if(i==4)return mix(d[4],d[5],f);
   return d[5];
  }
 `
 // GLSL helper: non-destructive live look mode transform (0=Pixar 3D, 1=Clay 3D, 2=Cinema Rim, 3=Frost Crystal, 4=Anime 2D)
 const STYLE_GLSL=`
  vec3 applyLookMode(vec3 col,vec3 N,vec3 V,vec3 L,float mode,vec3 fwCol,float fwFlash,float isSkin){
   float ndv=max(0.,dot(N,V));
   float rim=pow(1.-ndv,2.5);
   col+=fwCol*fwFlash*rim*(isSkin>.5?.22:.36);
   if(mode<.01||mode>3.5)return col;
   float ndl=dot(N,L);
   float ao=.55+.45*max(0.,N.y*.5+.5);
   if(mode<=1.5){
    // Mode 1: Blender Studio Clay Maquette
    float w=clamp(mode,0.,1.);
    vec3 clayBase=isSkin>.5?vec3(.74,.69,.64):vec3(.65,.61,.57);
    float diff=smoothstep(-.38,.82,ndl);
    vec3 clay=clayBase*(.28+.76*diff)*ao+vec3(.95,.90,.84)*rim*.22;
    return mix(col,clay,w);
   }else if(mode<=2.5){
    // Mode 2: Rim-Lit Cinema
    float w=clamp(mode-1.,0.,1.);
    vec3 shadowT=col*vec3(.68,.72,.88);
    vec3 keyT=col*vec3(1.14,1.08,1.02);
    vec3 cine=mix(shadowT,keyT,smoothstep(-.18,.52,ndl));
    vec3 rimCol=mix(vec3(1.,.86,.64),vec3(.62,.84,1.),smoothstep(.2,.8,-L.z));
    cine+=rimCol*rim*(isSkin>.5?.30:.46);
    return mix(col,cine,w);
   }else{
    // Mode 3: Frost Crystal / Winter Porcelain
    float w=clamp(mode-2.,0.,1.);
    vec3 ice=mix(col*vec3(.86,.95,1.10),vec3(.72,.90,1.08),rim*.58);
    float spec=pow(max(0.,dot(reflect(-L,N),V)),22.)*.42;
    ice+=vec3(.85,.96,1.)*(rim*.42+spec);
    return mix(col,ice,w);
   }
  }
 `
 // Per-actor interactive elastic cheek-pinch & blush state (girl=0, boy=1)
 const react=[0,1].map(()=>({
  uPinchPos:{value:new T.Vector3(16,12,18)},
  uPinchVec:{value:new T.Vector3(0,0,0)},
  uPinchRad:{value:7.8},
  uBlushBoost:{value:0}
 }))

 const patchActor=(root,isBoy)=>{
  if(!root)return
  const scale=isBoy?1.054:1.0
  const noseY=isBoy?12.6:13.9
  const rx=react[isBoy?1:0]
  root.traverse(obj=>{
   if(!obj.isMesh||!obj.material||obj.userData.__animePatched)return
   obj.userData.__animePatched=true
   const mat=obj.material,mName=mat.name||'',oName=obj.name||''

   // Keep glasses, eyes, mouth, alloy zippers & hair-fade strips out of shadow map & GTAO G-buffer (huge GPU speedup, cleaner faces!)
   if(oName==='Frames'||mName==='Frames'){obj.castShadow=false}
   if(mName==='Alloy'||oName.endsWith('_Alloy')){
    obj.castShadow=false;obj.userData.noAO=true
    if('roughness'in mat)mat.roughness=0.22
    if('metalness'in mat)mat.metalness=0.78
    return
   }
   if(oName==='ShortHair'||oName==='Crown'){obj.castShadow=false}

   // ---- 0. HELMET, RUBBER & VIVID IRIDESCENT AURORA MIRROR GOGGLES ----
   if(oName==='AuroraLens'||mName==='AuroraLens'){
    if('roughness'in mat)mat.roughness=0.06
    if('metalness'in mat)mat.metalness=0.88
    mat.onBeforeCompile=s=>{
     Object.assign(s.uniforms,{uKeyDir:shared.uKeyDir,uMood:shared.uMood,uStyleMode:shared.uStyleMode,uFwColor:shared.uFwColor,uFwFlash:shared.uFwFlash})
     s.fragmentShader=`uniform vec3 uKeyDir,uMood,uFwColor;uniform float uStyleMode,uFwFlash;\n${STYLE_GLSL}\n`+s.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 N=normalize(normal),V=normalize(vViewPosition);
      vec3 L=normalize((viewMatrix*vec4(uKeyDir,0.)).xyz);
      vec3 H=normalize(L+V);
      float ndv=max(0.,dot(N,V));
      float fr=pow(1.-ndv,2.1);
      // Vivid thin-film iridescent ski-goggle mirror coating (deep royal violet-indigo -> vivid purple-magenta -> electric cyan rim!)
      vec3 cDeep=vec3(.08,.07,.34),cViolet=vec3(.36,.12,.82),cMag=vec3(.78,.18,.74),cCyan=vec3(.06,.72,.96);
      float band=clamp(N.x*.55+N.y*.65+.45,0.,1.);
      vec3 irid=mix(mix(cDeep,cViolet,smoothstep(.10,.62,band)),mix(cMag,cCyan,smoothstep(.25,.85,N.y+.35)),smoothstep(.15,.78,fr+.32*abs(N.x)));
      // Crisp curved sunlit sky-horizon specular sweep across the curved mirror lens
      float skySweep=smoothstep(.28,.75,N.y)*smoothstep(-.35,.55,N.x+.35)*.28;
      float spec1=pow(max(0.,dot(N,H)),72.)*1.15;
      float spec2=pow(max(0.,dot(N,normalize(vec3(.5,.7,.5)+V))),32.)*.28;
      vec3 lensCol=mix(outgoingLight*.35,irid,.85)*uMood+vec3(.78,.88,1.)*skySweep+vec3(1.,.96,1.)*(spec1+spec2);
      outgoingLight=applyLookMode(lensCol,N,V,L,uStyleMode,uFwColor,uFwFlash,0.);
      #include <opaque_fragment>`)
    }
    mat.customProgramCacheKey=()=>'pixar_aurora_lens_v1'
    mat.needsUpdate=true
    return
   }
   if(oName==='Helmet'||mName==='Helmet'||oName==='Rubber'||mName==='Rubber'){
    const isRub=oName==='Rubber'||mName==='Rubber'
    if('roughness'in mat)mat.roughness=isRub?0.80:0.32
    if('metalness'in mat)mat.metalness=isRub?0.04:0.08
    mat.onBeforeCompile=s=>{
     Object.assign(s.uniforms,{uKeyDir:shared.uKeyDir,uMood:shared.uMood,uStyleMode:shared.uStyleMode,uFwColor:shared.uFwColor,uFwFlash:shared.uFwFlash})
     s.fragmentShader=`uniform vec3 uKeyDir,uMood,uFwColor;uniform float uStyleMode,uFwFlash;\n${STYLE_GLSL}\n`+s.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 N=normalize(normal),V=normalize(vViewPosition);
      vec3 L=normalize((viewMatrix*vec4(uKeyDir,0.)).xyz);
      vec3 H=normalize(L+V);
      float ndv=max(0.,dot(N,V)),ndl=dot(N,L);
      float rim=pow(1.-ndv,2.6);
      vec3 hCol=outgoingLight;
      if(${isRub?'true':'false'}){
       hCol=mix(hCol,hCol*vec3(.82,.84,.90),.25)+vec3(.12,.14,.18)*rim;
      }else{
       // Smooth pearl-silver polycarbonate helmet with crisp soft sky reflection & clearcoat glint
       float coat=pow(max(0.,dot(N,H)),36.)*.26;
       hCol=hCol*mix(vec3(.86,.90,.97),vec3(1.06,1.06,1.08),smoothstep(-.2,.6,ndl))+vec3(.78,.88,1.)*rim*.20+vec3(1.)*coat;
      }
      outgoingLight=applyLookMode(hCol,N,V,L,uStyleMode,uFwColor,uFwFlash,0.);
      #include <opaque_fragment>`)
    }
    mat.customProgramCacheKey=()=>'pixar_helmet_'+(isRub?'rub':'shell')
    mat.needsUpdate=true
    return
   }

   // ---- 0b. MITTENS / GLOVES: Tactile 5-finger knit/softshell winter gloves with crisp knuckle & stitching relief ----
   if(/^(Mittens|Glove)$/i.test(mName)||/(Mittens|Glove)/i.test(oName)){
    if('roughness'in mat)mat.roughness=Math.max(mat.roughness??.5,.74)
    if('metalness'in mat)mat.metalness=Math.min(mat.metalness??0,.04)
    if('clearcoat'in mat)mat.clearcoat=0
    if('specularIntensity'in mat)mat.specularIntensity=Math.min(mat.specularIntensity??1,.45)
    if(mat.normalScale)mat.normalScale.set(1.65,1.65)
    mat.onBeforeCompile=s=>{
     Object.assign(s.uniforms,{uKeyDir:shared.uKeyDir,uMood:shared.uMood,uStyleMode:shared.uStyleMode,uFwColor:shared.uFwColor,uFwFlash:shared.uFwFlash})
     s.fragmentShader=`uniform vec3 uKeyDir,uMood,uFwColor;uniform float uStyleMode,uFwFlash;\n${STYLE_GLSL}\n`+s.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 N=normalize(normal),V=normalize(vViewPosition),L=normalize((viewMatrix*vec4(uKeyDir,0.)).xyz);
      vec3 H=normalize(L+V);
      float ndl=dot(N,L),ndv=max(0.,dot(N,V));
      // Wool-fleece grazing Fresnel rim + subtle knuckle catchlight so every finger & seam reads crisply at 37s & 82s!
      float rim=pow(1.-ndv,2.35);
      float knuckle=pow(max(0.,dot(N,H)),18.)*.11*smoothstep(-.15,.75,ndl);
      float topSculpt=mix(.84,1.16,smoothstep(-.45,.65,N.y));
      vec3 mOut=outgoingLight*topSculpt+(vec3(.17,.19,.24)*rim+vec3(.18,.19,.22)*knuckle)*uMood;
      outgoingLight=applyLookMode(mOut,N,V,L,uStyleMode,uFwColor,uFwFlash,0.);
      #include <opaque_fragment>`)
    }
    mat.customProgramCacheKey=()=>'pixar_mitten_v4'
    mat.needsUpdate=true
    return
   }

   // ---- 1. SKIN: Pixar-Chibi Vinyl/SSS Skin (soft warm subsurface scatter, airbrushed rosy cheeks, bangs forehead AO, ZERO comic outline in Mode 0!)
   if(mName==='Skin'||oName.endsWith('_Skin')){
    obj.receiveShadow=true // Allows Em's bangs & helmet to cast soft natural shadows onto her forehead!
    mat.onBeforeCompile=s=>{
     Object.assign(s.uniforms,{
      uKeyDir:shared.uKeyDir,uMood:shared.uMood,uNight:shared.uNight,
      uStyleMode:shared.uStyleMode,uFwColor:shared.uFwColor,uFwFlash:shared.uFwFlash,
      uScale:{value:scale},uIsBoy:{value:isBoy?1:0},uNoseY:{value:noseY},
      uPinchPos:rx.uPinchPos,uPinchVec:rx.uPinchVec,uPinchRad:rx.uPinchRad,uBlushBoost:rx.uBlushBoost
     })
     s.vertexShader=`
      varying vec3 vRestPos;
      uniform float uScale,uPinchRad;
      uniform vec3 uPinchPos,uPinchVec;
     `+s.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      vRestPos=position;
      if(dot(uPinchVec,uPinchVec)>1e-5){
       vec3 fpV=vec3(position.x/uScale*100.,(position.y/uScale-.861)*100.,(position.z/uScale-.011)*100.);
       vec3 dp=fpV-uPinchPos;
       float wP=exp(-dot(dp,dp)/max(1.,uPinchRad*uPinchRad));
       float ex=(abs(fpV.x)-11.2)/4.8,ey=(fpV.y-19.8)/4.8;
       float eyeSafe=1.-.88*exp(-(ex*ex+ey*ey));
       float mx=fpV.x/5.2,my=(fpV.y-8.2)/3.8;
       float mouthSafe=1.-.78*exp(-(mx*mx+my*my));
       float frontSafe=smoothstep(-4.,10.,fpV.z);
       transformed+=(uPinchVec*.01*uScale)*(wP*eyeSafe*mouthSafe*frontSafe);
      }`
     )
     s.fragmentShader=`
      varying vec3 vRestPos;
      uniform vec3 uKeyDir,uMood,uFwColor;
      uniform float uNight,uStyleMode,uFwFlash,uScale,uIsBoy,uNoseY,uBlushBoost;
      ${STYLE_GLSL}
      float hh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float hv(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}
      // Where the hair starts on the skin, as a height for each direction round the head (degrees from the nose).
      float hairline(float a){
       if(uIsBoy>.5)return mix(mix(mix(mix(.472,.215,smoothstep(44.,66.,a)),.262,smoothstep(80.,87.,a)),.115,smoothstep(100.,122.,a)),.030,smoothstep(122.,150.,a));
       return mix(mix(mix(.448,.275,smoothstep(40.,68.,a)),.292,smoothstep(80.,88.,a)),.03,smoothstep(97.,114.,a));
      }
     `+s.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 N=normalize(normal);
      vec3 V=normalize(vViewPosition);
      vec3 L=normalize((viewMatrix*vec4(uKeyDir,0.)).xyz);
      vec3 H=normalize(L+V);
      float ndl=dot(N,L);
      float ndv=max(0.,dot(N,V));
      float isAnime2D=smoothstep(3.5,4.0,uStyleMode);

      // Rest-pose face coordinates in cm (head origin at y=86.1cm, z=1.1cm on Em scale)
      vec3 fp=vec3(vRestPos.x/uScale*100.,(vRestPos.y/uScale-.861)*100.,(vRestPos.z/uScale-.011)*100.);
      float ax=abs(fp.x);
      float isFace=smoothstep(5.,13.,fp.z);

      // Warm creamy Pixar-chibi peach base
      vec3 base=diffuseColor.rgb;
      if(uIsBoy>.5){
       base=mix(base,vec3(1.,.66,.46),.22)*vec3(1.10,1.05,1.00);
      }else{
       base=mix(base,vec3(1.,.74,.62),.13)*vec3(1.05,1.00,.95);
      }

      // Smooth airbrushed 3D rosy cheek blush (Pixar plush warmth; anime /// hatch ONLY in Mode 4 Anime 2D!)
      float bx=(ax-13.2)/4.6,by=(fp.y-12.1)/2.7;
      float blushOval=exp(-(bx*bx+by*by))*isFace;
      float hbx=(ax-13.6)/2.6,hby=(fp.y-12.4)/1.3;
      float hatchMask=exp(-(hbx*hbx+hby*hby)*1.25)*isFace;
      float diag=sin((fp.x*1.55+fp.y*1.15)*2.55);
      float hatch=smoothstep(.58,.90,diag)*hatchMask*((uIsBoy>.5?.20:.28)+uBlushBoost*.24)*isAnime2D;
      vec3 blushCol=vec3(.96,.34,.32);
      base=mix(base,blushCol,clamp(blushOval*((uIsBoy>.5?.27:.34)+uBlushBoost*.38)+hatch,0.,.62));

      // Subtle sculpted 3D nose warmth (warm soft highlight on nose tip in Pixar 3D; tiny anime dot only in Anime 2D)
      float nx=fp.x/1.05,ny=(fp.y-(uNoseY-.18))/.75;
      float noseArea=exp(-(nx*nx+ny*ny))*smoothstep(21.5,24.8,fp.z);
      base=mix(base,base*vec3(1.04,.94,.91),noseArea*.28*(1.-isAnime2D));
      float nx2=fp.x/.58,ny2=(fp.y-(uNoseY-.32))/.38;
      float noseDot=exp(-(nx2*nx2+ny2*ny2))*smoothstep(22.,25.,fp.z);
      base=mix(base,base*vec3(.76,.56,.52),noseDot*.38*isAnime2D);

      // Sculpted inner ear hollow + warm translucent ear-rim glow
      float earZone=smoothstep(18.0,21.5,ax)*smoothstep(11.0,4.0,fp.z)*smoothstep(-5.0,1.0,fp.z);
      float earCup=exp(-pow((fp.y-13.8)/3.8,2.))*earZone;
      float earRim=smoothstep(.15,.55,1.-abs(N.x))*earCup;
      base=mix(base,base*vec3(.80,.60,.55),clamp(earCup*.38+earRim*.26,0.,.52));

      // Soft analytical bangs forehead shadow & under-chin neck occlusion (instant Pixar 3D seated head depth!)
      float browAO=smoothstep(21.5,27.5,fp.y)*isFace*(1.-isAnime2D);
      float chinAO=smoothstep(5.5,-1.5,fp.y)*smoothstep(-2.,16.,fp.z)*(1.-isAnime2D);
      vec3 softAO=mix(vec3(1.),vec3(.88,.76,.74),clamp(browAO*.42+chinAO*.48,0.,.55));

      // Hair growing out of the skin: short strands, dense above and thinning towards the edge, and the shade the hair throws below it.
      vec3 hp=fp*.01*uScale;float deg=degrees(atan(abs(hp.x),hp.z)),sidew=deg*.0045;
      float onEar=smoothstep(.0,.012,length(hp.xz)-(uIsBoy>.5?.276:.259))*smoothstep(.285,.265,hp.y);
      float grain=hv(vec2(sidew*520.,hp.y*95.)),edge=hp.y-hairline(deg)+(hv(vec2(sidew*150.,hp.y*30.))-.5)*.022;
      float dens=smoothstep(-.004,.030,edge);
      float px=length(fwidth(hp))*520.,stub=mix(smoothstep(grain-.30,grain+.30,dens*1.25-.12),dens,smoothstep(.4,1.2,px));
      stub*=smoothstep(.02,.05,hp.y+.02)*(1.-onEar);
      softAO*=mix(vec3(1.),vec3(.80,.66,.62),smoothstep(-.050,.0,edge)*(1.-stub)*(1.-onEar)*(1.-smoothstep(96.,112.,deg)*.7));
      vec3 root=uIsBoy>.5?vec3(.0300,.0205,.0165):vec3(.0165,.0135,.0128);base=base*pow(root/max(base,vec3(.02)),vec3(stub*.96)); // even to the eye, not to the light meter

      // Dual-lobe Pre-Integrated Pixar Subsurface Scattering (SSS) wrap lighting (NEVER flat cel, NEVER muddy gray!)
      float wrapDiff=smoothstep(-.52,.78,ndl);
      float sssBand=exp(-pow((ndl+.05)/.44,2.))*(1.-isAnime2D);
      float earTrans=earZone*pow(1.-ndv,1.8)*(1.-isAnime2D);
      vec3 litSkin=base*mix(vec3(.87,.69,.65),vec3(1.07,1.03,1.00),wrapDiff);
      litSkin+=base*vec3(.28,.075,.052)*(sssBand+earTrans*.55); // Rosy Pixar coral SSS glow across terminator & ears!
      // Soft top-front sculpting + velvety peach-fuzz Fresnel rim + subtle warm nose/cheek satin glint
      litSkin*=mix(vec3(.92,.85,.84),vec3(1.04,1.02,1.01),smoothstep(-.55,.65,N.y))*softAO;
      float skinRim=pow(1.-ndv,2.55)*smoothstep(-.15,.75,N.y);
      float skinSpec=pow(max(0.,dot(N,H)),24.)*.09*(1.-isAnime2D);
      litSkin+=(vec3(.18,.12,.10)*skinRim+vec3(1.,.95,.90)*skinSpec)*(1.-.85*stub);

      // Blend subtly with live Three.js shadowed outgoingLight (keeps real soft hair/helmet shadows on forehead without going gray!)
      float shLum=clamp(dot(outgoingLight,vec3(.299,.587,.114))/max(.08,dot(base,vec3(.299,.587,.114))),.72,1.12);
      vec3 pixarFace=litSkin*mix(1.,shLum,.26*(1.-isAnime2D))*uMood;

      // ZERO black comic outline in Pixar 3D mode (only restored in Mode 4 Anime 2D!)
      float notNose=1.-smoothstep(4.,1.5,ax)*smoothstep(20.,24.,fp.z);
      float ink=(1.-smoothstep(.06,.18,ndv))*notNose*isAnime2D;
      vec3 skinOut=mix(pixarFace,vec3(.11,.048,.040),ink*.44);
      outgoingLight=applyLookMode(skinOut,N,V,L,uStyleMode,uFwColor,uFwFlash,1.);
      #include <opaque_fragment>
     `)
    }
    mat.customProgramCacheKey=()=>'pixar_skin_v14_'+(isBoy?'b':'g')
    mat.needsUpdate=true
    return
   }

   // ---- 2. EYES: Deep Glossy Resin Pixar Puppy Eyes (rich amber lower iris + spherical glass cornea glint + soft eyelid socket shadow!)
   if(oName==='Eyes'||mName==='Eyes'){
    obj.receiveShadow=false;obj.castShadow=false;obj.userData.noAO=true
    mat.onBeforeCompile=s=>{
     Object.assign(s.uniforms,{uKeyDir:shared.uKeyDir,uMood:shared.uMood,uStyleMode:shared.uStyleMode})
     s.fragmentShader='uniform vec3 uKeyDir,uMood;uniform float uStyleMode;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 N=normalize(normal),V=normalize(vViewPosition);
      vec3 L=normalize((viewMatrix*vec4(uKeyDir,0.)).xyz);
      vec3 H=normalize(L+V);
      float isAnime2D=smoothstep(3.5,4.0,uStyleMode);
      vec3 c=diffuseColor.rgb;
      float mn=min(c.r,min(c.g,c.b)),mx=max(c.r,max(c.g,c.b));
      float isWhite=smoothstep(.58,.86,mn);
      float isDark=1.-smoothstep(.06,.24,mx);
      float isIris=smoothstep(.03,.15,c.r)*(1.-smoothstep(.42,.66,mn))*smoothstep(.015,.10,c.r-c.b);
      vec3 eyeCol=c;
      // Rich luminous honey-amber lower iris crescent glow + deep velvety dark-espresso pupil
      eyeCol=mix(eyeCol,eyeCol*vec3(1.42,1.18,.98)+vec3(.065,.028,.012),isIris*.82);
      eyeCol=mix(eyeCol,eyeCol*vec3(.78,.72,.70),isDark*.25*(1.-isAnime2D));
      // Soft 3D upper-eyelid ambient shadow gradient on sclera so eyeballs sit naturally inside 3D sockets!
      float lidAO=mix(.84,1.04,smoothstep(.55,-.25,N.y));
      eyeCol=mix(eyeCol,mix(c*1.06,vec3(1.02),smoothstep(.82,.96,mn)*.68)*mix(1.,lidAO,1.-isAnime2D),isWhite);
      // True glossy Pixar resin cornea reflection (crisp wet specular highlight + delicate alpine sky Fresnel!)
      // Kept faint: each eye is almost flat, so a strong highlight turns the whole pupil white at one angle. The glints are in the texture.
      float corneaSpec=pow(max(0.,dot(N,H)),88.)*.06*(1.-isWhite*.65)*(1.-isAnime2D);
      float skyGlint=pow(1.-max(0.,dot(N,V)),3.2)*smoothstep(-.1,.6,N.y)*.16*(1.-isWhite*.5)*(1.-isAnime2D);
      eyeCol+=vec3(1.,.99,.97)*corneaSpec+vec3(.76,.88,1.)*skyGlint;
      outgoingLight=eyeCol*mix(vec3(1.),uMood,.34);
      #include <opaque_fragment>
     `)
    }
    mat.customProgramCacheKey=()=>'pixar_eyes_v3_'+(isBoy?'b':'g')
    mat.needsUpdate=true
    return
   }

   // ---- 3. MOUTH: Soft warm coral-rose glossy Pixar mouth & clean ivory teeth ----
   if(oName==='Mouth'||mName==='Mouth'){
    obj.receiveShadow=false;obj.castShadow=false;obj.userData.noAO=true
    mat.onBeforeCompile=s=>{
     Object.assign(s.uniforms,{uKeyDir:shared.uKeyDir,uMood:shared.uMood,uStyleMode:shared.uStyleMode})
     s.fragmentShader='uniform vec3 uKeyDir,uMood;uniform float uStyleMode;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 N=normalize(normal),V=normalize(vViewPosition);
      vec3 L=normalize((viewMatrix*vec4(uKeyDir,0.)).xyz);
      vec3 H=normalize(L+V);
      float isAnime2D=smoothstep(3.5,4.0,uStyleMode);
      vec3 c=diffuseColor.rgb;
      float mn=min(c.r,min(c.g,c.b));
      float isTeeth=smoothstep(.65,.88,mn);
      float isPink=smoothstep(.12,.30,c.r)*(1.-isTeeth);
      vec3 mCol=c;
      mCol=mix(mCol,mCol*vec3(1.22,1.08,1.10)+vec3(.04,.012,.015),isPink*.78);
      mCol=mix(mCol,vec3(.99,.97,.95),isTeeth*.65);
      // Soft wet glossy highlight on cheerful open smile
      mCol+=vec3(1.,.94,.92)*pow(max(0.,dot(N,H)),28.)*.18*isPink*(1.-isAnime2D);
      outgoingLight=mCol*mix(vec3(1.),uMood,.40);
      #include <opaque_fragment>
     `)
    }
    mat.customProgramCacheKey=()=>'pixar_mouth_v3_'+(isBoy?'b':'g')
    mat.needsUpdate=true
    return
   }

   // ---- 4. HAIR (LongHair, ShortHair, Crown, Hair): 3-Chain 240Hz Verlet + Scalp-Locked Unfurl + Shoulder Collision + Sculpted Volumetric Pixar Hair!
   if(/^(LongHair|ShortHair|Crown|Hair)$/.test(mName)||/^(LongHair|ShortHair|Crown)$/.test(oName)){
    const isFade=mName==='Hair'&&!/^(LongHair|ShortHair|Crown)$/.test(oName)
    const isLong=/^LongHair$/.test(mName)||/^LongHair$/.test(oName)
    const isShort=/^ShortHair$/.test(mName)||/^ShortHair$/.test(oName)
    const physKind=isLong?1:(isShort?2:0)
    const strands=!!obj.geometry?.attributes?.aStrand // hair built in hair.mjs carries its strand directions
    mat.onBeforeCompile=s=>{
     Object.assign(s.uniforms,{
      uKeyDir:shared.uKeyDir,uMood:shared.uMood,uStyleMode:shared.uStyleMode,uFwColor:shared.uFwColor,uFwFlash:shared.uFwFlash,
      uScale:{value:scale},uIsBoy:{value:isBoy?1:0},uIsFade:{value:isFade?1:0},uPhysKind:{value:physKind},
      uHairL:pUni.uHairL,uHairB:pUni.uHairB,uHairR:pUni.uHairR,uHairCol:pUni.uHairCol,uHairState:pUni.uHairState,uHairWave:pUni.uHairWave
     })
     s.vertexShader=`
      varying vec3 vHPos;${strands?'varying vec3 vStrand;varying vec4 vLock;attribute vec3 aStrand;attribute vec4 aLock;':''}
      uniform float uScale,uPhysKind;
      uniform vec3 uHairL[6],uHairB[6],uHairR[6];
      uniform vec4 uHairCol[3],uHairState,uHairWave;
      ${CHAIN_GLSL}
     `+s.vertexShader.replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
      vec3 _hpN=position/uScale;
      if(uPhysKind>.5&&uPhysKind<1.5&&uHairState.w>.5){
       float _uH=clamp((.22-_hpN.y)/.56,0.,1.);
       float _fg=1.-smoothstep(.04,.17,_hpN.z)*smoothstep(-.02,.20,_hpN.y);
       float _w=pow(_uH,1.6)*_fg;
       if(_w>.01){
        float _wL=smoothstep(-.04,.20,_hpN.x)*smoothstep(-.22,.10,_hpN.z);
        float _wR=smoothstep(-.04,.20,-_hpN.x)*smoothstep(-.22,.10,_hpN.z);
        float _wB=max(.001,1.-.78*(_wL+_wR));
        float _sum=_wL+_wB+_wR;
        vec3 _d0=(_wL*sampleChain6(uHairL,max(0.,_uH-.08))+_wB*sampleChain6(uHairB,max(0.,_uH-.08))+_wR*sampleChain6(uHairR,max(0.,_uH-.08)))/_sum;
        vec3 _d1=(_wL*sampleChain6(uHairL,min(1.,_uH+.08))+_wB*sampleChain6(uHairB,min(1.,_uH+.08))+_wR*sampleChain6(uHairR,min(1.,_uH+.08)))/_sum;
        vec3 _slope=(_d1-_d0)*2.4*_w;
        objectNormal=normalize(objectNormal+vec3(-_slope.x,_slope.y*.35,-_slope.z));
       }
      }`)
     .replace('#include <begin_vertex>',`#include <begin_vertex>
      vec3 hp=position/uScale;
      vHPos=hp;${strands?'vLock=aLock;vStrand=normalize(normalMatrix*aStrand+vec3(0.,1e-5,0.));':''}
      if(uPhysKind>.5&&uHairState.w>.5){
       // 1) Scalp-Locked Unfurl (crown & forehead bangs NEVER move or squash — only hanging hair below y=0.16 unfurls cleanly!)
       if(uPhysKind<1.5&&uHairState.x<.999){
        float below=clamp((.16-hp.y)/.50,0.,1.);
        if(below>.001){
         float unf=smoothstep(0.,1.,uHairState.x);
         float cW=smoothstep(below*.42,below*.42+.58,unf);
         vec3 tucked=vec3(hp.x*(.84+.16*cW),mix(.15-.09*below,hp.y,cW),hp.z*(.86+.14*cW)-.02*(1.-cW));
         transformed=mix(tucked*uScale,transformed,cW);
        }
       }
       // 2) 3-Chain Independent Verlet Strand Physics (Left / Back / Right) + Per-Clump Lag + Centrifugal Splay!
       float uH=uPhysKind<1.5?clamp((.22-hp.y)/.56,0.,1.):clamp((.16-hp.y)/.22,0.,1.)*.42;
       float frontGuard=1.-smoothstep(.04,.17,hp.z)*smoothstep(-.02,.20,hp.y);
       float w=pow(uH,1.6)*frontGuard*(uPhysKind<1.5?smoothstep(.15,.85,uHairState.x):1.)*mix(1.,.22,smoothstep(.0,.09,hp.z)); // the short locks before the ears swing far less than the long hair
       if(w>.001){
        float wL=smoothstep(-.04,.20,hp.x)*smoothstep(-.22,.10,hp.z);
        float wR=smoothstep(-.04,.20,-hp.x)*smoothstep(-.22,.10,hp.z);
        float wB=max(.001,1.-.78*(wL+wR));
        float sumW=wL+wB+wR;
        float az=atan(hp.x,-hp.z);
        float clumpId=floor(az*4.5);
        float clumpLag=(sin(clumpId*2.3+1.1)*.5+.5)*.10;
        float uLag=clamp(uH-clumpLag*uH,0.,1.);
        vec3 chainD=(wL*sampleChain6(uHairL,uLag)+wB*sampleChain6(uHairB,uLag)+wR*sampleChain6(uHairR,uLag))/sumW;
        float strandPh=hp.x*14.5+hp.z*10.2+clumpId*1.9;
        float flutter=(sin(uHairWave.x-uH*5.8+strandPh)*.62+cos(uHairWave.x*1.5-uH*7.6-strandPh)*.38)*uHairWave.y*w;
        vec2 radXZ=normalize(hp.xz+vec2(1e-4,1e-4));
        vec3 splayV=vec3(radXZ.x,.22,radXZ.y)*uHairState.y*.032*w;
        transformed+=(chainD*w+splayV+vec3(flutter,abs(flutter)*.20,-flutter*.68))*uScale;

        // 3) Soft Head-Local Torso & Shoulder Collision Push-Out
        if(uPhysKind<1.5&&uH>.16){
         vec3 tp=transformed/uScale;
         for(int ci=0;ci<3;ci++){
          vec4 col=uHairCol[ci];
          vec3 d=tp-col.xyz;
          float dl=length(d);
          if(dl<col.w&&dl>1e-4){
           vec3 pushDir=normalize(vec3(d.x,max(0.,d.y*.25),d.z-.08));
           tp=mix(tp,col.xyz+pushDir*col.w,smoothstep(.16,.45,uH)*.92*smoothstep(0.,.03,col.w-dl)*(1.-smoothstep(.0,.08,hp.z)));
          }
         }
         transformed=tp*uScale;
        }
       }
      }`)
     s.fragmentShader=`
      varying vec3 vHPos;${strands?'varying vec3 vStrand;varying vec4 vLock;':''}
      float hn(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(fract(sin(i*127.1)*43758.5),fract(sin((i+1.)*127.1)*43758.5),f);}
      uniform vec3 uKeyDir,uMood,uFwColor;
      uniform float uScale,uIsBoy,uIsFade,uStyleMode,uFwFlash;
      ${STYLE_GLSL}
     `+s.fragmentShader.replace('#include <opaque_fragment>',`
      ${strands?`vec3 N0=normalize(normal)*(gl_FrontFacing?1.:1.),V=normalize(vViewPosition);
      vec3 L=normalize((viewMatrix*vec4(uKeyDir,0.)).xyz);
      float isAnime2D=smoothstep(3.5,4.0,uStyleMode);
      vec3 N=N0,hairBody;float ndl=dot(N0,L),ndv=max(0.,dot(N0,V));
      if(uIsFade>.5)hairBody=diffuseColor.rgb*1.02*mix(vec3(.66,.55,.58),vec3(1.24,1.14,1.04),smoothstep(-.52,.64,ndl))*uMood;
      else{
       // Fine strands running along the lock: they tilt the normal sideways and break up the sheen.
       vec3 Tn=normalize(vStrand-N0*dot(vStrand,N0)),B=cross(Tn,N0);float s0=vLock.z*37.7+vLock.y*1.6;
       float fw=fwidth(vLock.x),fine=mix(hn(vLock.x*1150.+s0*3.),.5,smoothstep(.35,1.1,fw*1150.)),mid=mix(hn(vLock.x*330.+s0),.5,smoothstep(.45,1.3,fw*330.)),st=fine*.45+mid*.55;
       N=normalize(N0+B*((fine-.5)*.05+(mid-.5)*.12));ndl=dot(N,L);ndv=max(0.,dot(N,V));
       float wrap=smoothstep(-.55,.75,ndl),ao=vLock.w;
       vec3 base=diffuseColor.rgb*(uIsBoy>.5?.84:.80)*mix(.90,1.08,st)*mix(uIsBoy>.5?.42:.66,1.,ao);
       hairBody=base*mix(vec3(.62,.56,.66),vec3(1.34,1.20,1.06),wrap)*uMood;
       // Two sheens across the strands (Kajiya-Kay): a crisp pale one and a wide warm one nearer the tips; plus a soft one from the sky above.
       vec3 H=normalize(L+V),Hs=normalize(V+normalize((viewMatrix*vec4(.0,1.,.12,0.)).xyz)*1.05),T1=normalize(Tn+N0*((st-.5)*.14+.04)),T2=normalize(Tn+N0*((st-.5)*.18-.24));
       float a1=dot(T1,H),a2=dot(T2,H),a3=dot(T1,Hs),g=smoothstep(-.15,.45,ndl)*ao;
       vec3 tone=mix(vec3(.74,.62,.57),vec3(1.,.72,.56),uIsBoy);
       hairBody+=tone*(.075*pow(max(0.,1.-a1*a1),14.)*g*(.80+.30*st)+.035*pow(max(0.,1.-a2*a2),6.)*g)*uMood;
       hairBody+=mix(vec3(.052,.046,.046),vec3(.070,.050,.040),uIsBoy)*pow(max(0.,1.-a3*a3),12.)*smoothstep(-.1,.6,N0.y+.35)*ao*(.80+.30*st);
       float rim=pow(1.-max(0.,dot(N0,V)),3.)*smoothstep(-.3,.8,N0.y);hairBody+=mix(vec3(.085,.062,.055),vec3(.085,.062,.055),uIsBoy)*rim*ao*uMood;
      }

      vec3 col=mix(outgoingLight,hairBody,uIsFade>.5?.32:.88);`:`vec3 N0=normalize(normal),V=normalize(vViewPosition);
      vec3 L=normalize((viewMatrix*vec4(uKeyDir,0.)).xyz);
      vec3 H=normalize(L+V);
      float isAnime2D=smoothstep(3.5,4.0,uStyleMode);
      float hy=vHPos.y;
      float az=atan(vHPos.x,-vHPos.z);

      // Sculpted fragment-level multi-strand micro-normal perturbation (makes Pixar locks catch crisp individual highlights!)
      float sWave1=sin(az*22.+hy*5.2);
      float sWave2=cos(az*48.-hy*9.5);
      float sDeriv=(cos(az*22.+hy*5.2)*.14-sin(az*48.-hy*9.5)*.06)*(1.-uIsFade)*(1.-isAnime2D);
      vec3 N=normalize(N0+vec3(sDeriv,0.,sDeriv*.45));
      float ndl=dot(N,L),ndv=max(0.,dot(N,V));

      // Rich dark-espresso chocolate base with volumetric strand-groove depth + inner-neck cavity AO
      float groove=.84+.18*sWave1+.08*sWave2;
      float rad=length(vHPos.xz);
      float innerAO=mix(.74,1.06,smoothstep(.15,.30,rad))*(1.-uIsFade)+uIsFade;
      vec3 base=diffuseColor.rgb*(uIsFade>.5?1.02:(uIsBoy>.5?1.18:1.28))*mix(1.,groove,1.-uIsFade)*innerAO;

      // Soft volumetric Pixar Marschner/Kajiya-Kay shading (luminous chestnut even in night scenes — NEVER flat black slab!)
      float wrapDiff=smoothstep(-.52,.64,ndl);
      vec3 hairBody=base*mix(vec3(.66,.55,.58),vec3(1.24,1.14,1.04),wrapDiff)*uMood;

      // Triple silky Kajiya-Kay anisotropic ribbons (crown + mid-back + tip curve — catches moonlight & fireworks!)
      float band1Y=uIsBoy>.5?.49:.44;
      float band1=exp(-pow((hy-band1Y)/.075,2.))*smoothstep(.10,.78,ndv)*smoothstep(-.25,.75,N.y)*(1.-uIsFade);
      float band2=exp(-pow((hy-.14)/.14,2.))*pow(max(0.,dot(N,H)),8.)*(1.-uIsBoy)*(1.-uIsFade);
      float band3=exp(-pow((hy+.08)/.16,2.))*smoothstep(.08,.70,ndv)*(1.-uIsBoy)*(1.-uIsFade);
      float strandBreak=.60+.40*sin(az*28.+hy*6.5);
      vec3 sheenCol=mix(vec3(.44,.29,.21),vec3(.26,.22,.20),uIsBoy);
      hairBody+=sheenCol*band1*strandBreak*(uIsBoy>.5?.62:1.05)+vec3(.24,.16,.12)*(band2*.78+band3*.42)*strandBreak;

      // Luminous backlit warm-chestnut & moonlight Pixar hair rim halo (separates dark hair cleanly against night sky!)
      float hairRim=pow(1.-ndv,2.25)*smoothstep(-.35,.82,N.y)*(1.-uIsFade);
      hairBody+=mix(vec3(.32,.21,.16),vec3(.19,.18,.22),uIsBoy)*hairRim*.82*uMood;

      vec3 col=mix(outgoingLight,hairBody,uIsFade>.5?.32:.84);`}

      // ZERO comic ink outline in Pixar 3D mode (restored only in Mode 4 Anime 2D)
      float ink=(1.-smoothstep(.06,.18,ndv))*isAnime2D;
      vec3 hairOut=mix(col,vec3(.045,.025,.024),ink*(uIsFade>.5?.32:.48));
      outgoingLight=applyLookMode(hairOut,N,V,L,uStyleMode,uFwColor,uFwFlash,0.);
      #include <opaque_fragment>
     `)
    }
    mat.customProgramCacheKey=()=>'hair_v16_'+(obj.geometry?.attributes?.aStrand?'s':'m')+(isBoy?'b':'g')+'_'+mName+(isFade?'_f':'')+'_'+physKind
    mat.needsUpdate=true
    return
   }

   // ---- 5. CLOTHING, PUFFER JACKETS, SCARF, PANTS, BOOTS & GLASSES: Plush 3D Quilted Puffer PBR + Velvet Rim + ZERO Comic Outline!
   if(/^(Jacket|Trim|Scarf|Tail|Charcoal|Boot|Frames)$/.test(mName)){
    const isFrames=mName==='Frames'
    const isTail=mName==='Tail'||oName==='Tail'
    const isJacket=mName==='Jacket'
    const isBoot=mName==='Boot'
    const isKnit=mName==='Scarf'||isTail||mName==='Trim'
    // Boost GLB baked quilted-seam & weave normal maps so puffer baffles & knit scarves pop with tactile 3D plush depth!
    if(mat.normalScale){
     if(isJacket)mat.normalScale.set(2.05,2.05)
     else if(isKnit)mat.normalScale.set(1.75,1.75)
     else if(isBoot)mat.normalScale.set(1.55,1.55)
     else mat.normalScale.set(1.45,1.45)
    }
    if(isJacket&&'roughness'in mat)mat.roughness=0.56
    if(isBoot&&'roughness'in mat)mat.roughness=0.38
    mat.onBeforeCompile=s=>{
     Object.assign(s.uniforms,{
      uKeyDir:shared.uKeyDir,uMood:shared.uMood,uStyleMode:shared.uStyleMode,uFwColor:shared.uFwColor,uFwFlash:shared.uFwFlash,
      uIsFrames:{value:isFrames?1:0},uIsJacket:{value:isJacket?1:0},uIsBoot:{value:isBoot?1:0},uIsKnit:{value:isKnit?1:0},uIsBoy:{value:isBoy?1:0},
      uScarfDisp:pUni.uScarfDisp,uScarfWave:pUni.uScarfWave
     })
     if(isTail){
      s.vertexShader=`
       uniform vec3 uScarfDisp[6];
       uniform vec4 uScarfWave;
       ${CHAIN_GLSL}
      `+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
       if(uScarfWave.w>.5){
        float uS=clamp((-position.x-.08)/.376,0.,1.);
        float w=pow(uS,1.35);
        if(w>.001){
         vec3 chainD=sampleChain6(uScarfDisp,uS);
         float ripple=(sin(uScarfWave.x-uS*6.8+position.y*12.)*.68+cos(uScarfWave.x*1.45-uS*9.5)*.32)*uScarfWave.y*w;
         float curlZ=sin(uScarfWave.x*1.1-uS*5.2)*uScarfWave.y*1.25*w;
         transformed+=chainD*w+vec3(ripple*.28,ripple*.85,curlZ);
        }
       }`)
     }
     s.fragmentShader=`
      uniform vec3 uKeyDir,uMood,uFwColor;
      uniform float uIsFrames,uIsJacket,uIsBoot,uIsKnit,uIsBoy,uStyleMode,uFwFlash;
      ${STYLE_GLSL}
     `+s.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 N=normalize(normal),V=normalize(vViewPosition);
      vec3 L=normalize((viewMatrix*vec4(uKeyDir,0.)).xyz);
      vec3 H=normalize(L+V);
      float ndl=dot(N,L),ndv=max(0.,dot(N,V));
      float isAnime2D=smoothstep(3.5,4.0,uStyleMode);

      // Richer Pixar-chibi saturated fabrics + deep 3D quilted puffer baffle contrast!
      vec3 baseC=diffuseColor.rgb;
      if(uIsJacket>.5){
       baseC=uIsBoy>.5?(baseC*vec3(.88,1.02,1.16)):(baseC*vec3(.90,1.08,.92));
      }
      // Smooth 3D volumetric wrap shading with crisp darker seam crevices (replaces flat cel!)
      float wrap=smoothstep(-.42,.68,ndl);
      float baffleCrevice=mix(.70,1.15,smoothstep(-.38,.58,N.y));
      vec3 pbrCloth=baseC*mix(vec3(.54,.60,.74),vec3(1.16,1.14,1.11),wrap)*mix(1.,baffleCrevice,uIsJacket*.72)*uMood;

      // Tactile surface response: satin nylon puffer sheen / leather boot polish / fuzzy wool-knit rim
      float rim=pow(1.-ndv,2.3)*(1.-uIsFrames);
      float satinSpec=pow(max(0.,dot(N,H)),uIsBoot>.5?32.:16.)*(uIsBoot>.5?.30:(uIsJacket>.5?.20:.06))*smoothstep(-.1,.65,ndl);
      float fuzzBoost=uIsKnit>.5?.34:(uIsJacket>.5?.28:.22);

      vec3 col=mix(outgoingLight,pbrCloth,uIsFrames>.5?.48:(uIsJacket>.5?.50:.38));
      col+=(baseC*rim*fuzzBoost+vec3(.16,.18,.22)*satinSpec)*uMood;
      if(uIsFrames>.5){
       // Subtle glossy tortoise-espresso glasses rim highlight
       col+=vec3(.32,.28,.26)*pow(max(0.,dot(N,H)),42.);
      }

      // ZERO comic ink outline in Pixar 3D mode (restored only in Mode 4 Anime 2D)
      float ink=(1.-smoothstep(.06,.18,ndv))*isAnime2D;
      vec3 clothOut=mix(col,vec3(.032,.026,.034),ink*(uIsFrames>.5?.62:.38));
      outgoingLight=applyLookMode(clothOut,N,V,L,uStyleMode,uFwColor,uFwFlash,0.);
      #include <opaque_fragment>
     `)
    }
    mat.customProgramCacheKey=()=>'pixar_cloth_v4_'+(isBoy?'b':'g')+'_'+mName+(isTail?'_tail':'')
    mat.needsUpdate=true
   }
  })
 }

 if(ski)patchActor(ski,false)
 if(anh)patchActor(anh,true)
 if(kit.old?.helmet)patchActor(kit.old.helmet,false)

 const cDay=C('#fffcf8'),cDusk=C('#ffeae0'),cNight=C('#f9efe6'),cMoodTmp=C('#ffffff')
 const ss=(t,a,b)=>{const x=Math.min(1,Math.max(0,(t-a)/(b-a)));return x*x*(3-2*x)}
 return {
  patchBoy(anhRoot){if(anhRoot)patchActor(anhRoot,true)},
  patchHair(hairObj){if(hairObj)patchActor(hairObj,false)},
  update(t,opts=null){
   const dusk=opts?.dusk??ss(t,21.2,24.4)
   const night=opts?.night??(t>34?ss(t,34.0,35.5):0)
   shared.uMood.value.copy(cDay).lerp(cDusk,dusk).lerp(cNight,night)
   if(opts?.moodTint)shared.uMood.value.multiply(cMoodTmp.set(opts.moodTint))
   shared.uNight.value=night
   shared.uStyleMode.value=opts?.styleMode??0
   if(opts?.fwColor)shared.uFwColor.value.copy(opts.fwColor)
   shared.uFwFlash.value=opts?.fwFlash??0
  },
  setFaceReact(isBoy,{pinchPos,pinchVec,blushBoost=0}={}){
   const r=react[isBoy?1:0]
   if(pinchPos)r.uPinchPos.value.copy(pinchPos)
   if(pinchVec)r.uPinchVec.value.copy(pinchVec)
   r.uBlushBoost.value=blushBoost
  }
 }
}
