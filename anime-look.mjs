// Runtime 2D-anime character look upgrade for v5 (zero GLB rebuild, keeps all bones, morphs, and animations intact).
// Applies warm flat cel-skin, delicate cheek blush + hatch lines, sparkling anime eyes/mouth, soft hair sheen, and thin warm-ink contours.
import * as T from 'three'

const C=c=>new T.Color(c)

export function setupAnimeLook(kit){
 const {ski,anh}=kit
 const shared={
  uKeyDir:{value:new T.Vector3(-.32,.52,.79).normalize()},
  uMood:{value:C('#ffffff')},
  uNight:{value:0}
 }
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

   // Remove ugly dark shadows cast by Anh's glasses across his eyes & cheeks.
   if(oName==='Frames'||mName==='Frames'){obj.castShadow=false}

   // Soften harsh glossy specular reflection on black gloves/mittens (clearcoat + roughness)
   if(/^(Mittens|Glove)$/i.test(mName)||/(Mittens|Glove)/i.test(oName)){
    if('roughness'in mat)mat.roughness=Math.max(mat.roughness??.5,.78)
    if('metalness'in mat)mat.metalness=Math.min(mat.metalness??0,.05)
    if('clearcoat'in mat)mat.clearcoat=0
    if('specularIntensity'in mat)mat.specularIntensity=Math.min(mat.specularIntensity??1,.32)
    mat.needsUpdate=true
    return
   }

   // ---- 1. SKIN: Bright warm 2D anime peach, soft coral shadow (zero gray mud), cheek blush + delicate hatch strokes, thin ink jawline
   if(mName==='Skin'||oName.endsWith('_Skin')){
    obj.receiveShadow=false
    mat.onBeforeCompile=s=>{
     Object.assign(s.uniforms,{
      uKeyDir:shared.uKeyDir,uMood:shared.uMood,uNight:shared.uNight,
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
       // Protect eye sockets and mouth center so mochi cheek stretching never clips Eyes/Mouth overlays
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
      uniform vec3 uKeyDir,uMood;
      uniform float uNight,uScale,uIsBoy,uNoseY,uBlushBoost;
     `+s.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 N=normalize(normal);
      vec3 V=normalize(vViewPosition);
      vec3 L=normalize((viewMatrix*vec4(uKeyDir,0.)).xyz);
      float ndl=dot(N,L);
      float ndv=max(0.,dot(N,V));

      // Rest-pose face coordinates in cm (head origin at y=86.1cm, z=1.1cm on Em scale)
      vec3 fp=vec3(vRestPos.x/uScale*100.,(vRestPos.y/uScale-.861)*100.,(vRestPos.z/uScale-.011)*100.);
      float ax=abs(fp.x);
      float isFace=smoothstep(6.,14.,fp.z);

      // Clean luminous warm anime peach base matching 03_helmet_off & 06_front_poppers
      vec3 base=diffuseColor.rgb;
      if(uIsBoy>.5){
       base=mix(base,vec3(1.,.64,.44),.18)*vec3(1.10,1.08,1.04);
      }else{
       base=base*vec3(1.04,1.00,.97);
      }

      // Soft rosy cheek blush oval + delicate diagonal anime blush hatch strokes (///) under both eyes
      float bx=(ax-13.6)/3.9,by=(fp.y-12.4)/2.1;
      float blushOval=exp(-(bx*bx+by*by))*isFace;
      float hbx=(ax-13.6)/2.6,hby=(fp.y-12.4)/1.3;
      float hatchMask=exp(-(hbx*hbx+hby*hby)*1.25)*isFace;
      float diag=sin((fp.x*1.55+fp.y*1.15)*2.55);
      float hatch=smoothstep(.58,.90,diag)*hatchMask*((uIsBoy>.5?.20:.28)+uBlushBoost*.26);
      vec3 blushCol=vec3(.96,.30,.28);
      base=mix(base,blushCol,clamp(blushOval*((uIsBoy>.5?.21:.26)+uBlushBoost*.38)+hatch,0.,.62));

      // Tiny delicate anime nose accent dot (replaces 3D gray lump shading with clean 2D nose cue)
      float nx=fp.x/.58,ny=(fp.y-(uNoseY-.32))/.38;
      float noseDot=exp(-(nx*nx+ny*ny))*smoothstep(22.,25.,fp.z);
      base=mix(base,base*vec3(.76,.56,.52),noseDot*.38);

      // Soft inner ear hollow & rim definition so Anh's & Em's ears never blend flatly into cheeks in side profile (Scenes 8 & 15)!
      float earZone=smoothstep(18.0,21.5,ax)*smoothstep(11.0,4.0,fp.z)*smoothstep(-5.0,1.0,fp.z);
      float earCup=exp(-pow((fp.y-13.8)/3.8,2.))*earZone;
      float earRim=smoothstep(.15,.55,1.-abs(N.x))*earCup;
      base=mix(base,base*vec3(.82,.64,.59),clamp(earCup*.32+earRim*.26,0.,.48));

      // Soft 2-tone anime cel shading: warm luminous cream-peach on lit side, gentle warm coral-peach on shadow side (NEVER gray!)
      float cel=smoothstep(-.38,.30,ndl);
      vec3 celCol=base*mix(vec3(.93,.79,.75),vec3(1.04,1.03,1.02),cel);
      // Soft top-front anime glow keeps lower chin/cheeks fresh & clean
      celCol*=mix(vec3(.96,.90,.89),vec3(1.02),smoothstep(-.4,.5,N.y));

      // Blend subtly with scene lighting mood (day / dusk / moonlit night) so face integrates naturally without ever going muddy
      vec3 animeFace=celCol*uMood;
      // Thin warm-espresso anime ink contour strictly along outer silhouette edges (fine-liner jawline & outer ears)
      float notNose=1.-smoothstep(4.,1.5,ax)*smoothstep(20.,24.,fp.z);
      float ink=(1.-smoothstep(.07,.20,ndv))*notNose;
      vec3 inkCol=vec3(.075,.028,.024);
      outgoingLight=mix(animeFace,inkCol,ink*.64);
      #include <opaque_fragment>
     `)
    }
    mat.customProgramCacheKey=()=>'anime_skin_'+(isBoy?'b':'g')
    mat.needsUpdate=true
    return
   }

   // ---- 2. EYES: Crisp pure white sclera & sparkling white glints, warm honey-chestnut lower iris, deep espresso lashes
   if(oName==='Eyes'||mName==='Eyes'){
    obj.receiveShadow=false;obj.castShadow=false
    mat.onBeforeCompile=s=>{
     Object.assign(s.uniforms,{uMood:shared.uMood})
     s.fragmentShader='uniform vec3 uMood;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 c=diffuseColor.rgb;
      float mn=min(c.r,min(c.g,c.b)),mx=max(c.r,max(c.g,c.b));
      // Pure white glints & clean luminous sclera (never dull gray at night!)
      float isWhite=smoothstep(.58,.86,mn);
      // Warm lower iris honey-chestnut crescent boost
      float isIris=smoothstep(.04,.14,c.r)*(1.-smoothstep(.45,.68,mn))*smoothstep(.02,.10,c.r-c.b);
      vec3 eyeCol=c;
      eyeCol=mix(eyeCol,eyeCol*vec3(1.30,1.14,1.02)+vec3(.04,.018,.01),isIris*.75);
      eyeCol=mix(eyeCol,mix(c*1.08,vec3(1.02),smoothstep(.82,.96,mn)*.65),isWhite);
      // 88% clean anime eye + 12% subtle scene mood so eyes sparkle brightly day & night
      outgoingLight=eyeCol*mix(vec3(1.),uMood,.38);
      #include <opaque_fragment>
     `)
    }
    mat.customProgramCacheKey=()=>'anime_eyes_'+(isBoy?'b':'g')
    mat.needsUpdate=true
    return
   }

   // ---- 3. MOUTH: Fresh bright coral-pink tongue, clean ivory teeth, crisp chestnut lip line
   if(oName==='Mouth'||mName==='Mouth'){
    obj.receiveShadow=false;obj.castShadow=false
    mat.onBeforeCompile=s=>{
     Object.assign(s.uniforms,{uMood:shared.uMood})
     s.fragmentShader='uniform vec3 uMood;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 c=diffuseColor.rgb;
      float mn=min(c.r,min(c.g,c.b));
      float isTeeth=smoothstep(.65,.88,mn);
      float isPink=smoothstep(.12,.30,c.r)*(1.-isTeeth);
      vec3 mCol=c;
      mCol=mix(mCol,mCol*vec3(1.18,1.10,1.12)+vec3(.03,.01,.015),isPink*.7);
      mCol=mix(mCol,vec3(.99,.97,.95),isTeeth*.6);
      outgoingLight=mCol*mix(vec3(1.),uMood,.42);
      #include <opaque_fragment>
     `)
    }
    mat.customProgramCacheKey=()=>'anime_mouth_'+(isBoy?'b':'g')
    mat.needsUpdate=true
    return
   }

   // ---- 4. HAIR (LongHair, ShortHair, Crown, Hair): Soft anime cel luster + gentle crown highlight + crisp espresso ink edge
   if(/^(LongHair|ShortHair|Crown|Hair)$/.test(mName)||/^(LongHair|ShortHair|Crown)$/.test(oName)){
    const isFade=mName==='Hair'&&!/^(LongHair|ShortHair|Crown)$/.test(oName)
    mat.onBeforeCompile=s=>{
     Object.assign(s.uniforms,{uKeyDir:shared.uKeyDir,uMood:shared.uMood,uScale:{value:scale},uIsBoy:{value:isBoy?1:0},uIsFade:{value:isFade?1:0}})
     s.vertexShader='varying vec3 vHPos;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvHPos=position;')
     s.fragmentShader='varying vec3 vHPos;uniform vec3 uKeyDir,uMood;uniform float uScale,uIsBoy,uIsFade;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 N=normalize(normal),V=normalize(vViewPosition);
      vec3 L=normalize((viewMatrix*vec4(uKeyDir,0.)).xyz);
      float ndl=dot(N,L),ndv=max(0.,dot(N,V));
      float cel=smoothstep(-.25,.42,ndl);
      vec3 base=diffuseColor.rgb*(uIsFade>.5?1.04:(uIsBoy>.5?1.18:1.22));
      vec3 celHair=base*mix(vec3(.78,.72,.74),vec3(1.14,1.08,1.04),cel)*uMood;
      // Soft anime crown highlight ribbon across upper hair locks (head-local meters: ~0.46 m on Em, ~0.50 m on Anh; skipped on side fade)
      float hy=vHPos.y/uScale;
      float bandY=uIsBoy>.5?.50:.46;
      float band=exp(-pow((hy-bandY)/.055,2.))*smoothstep(.25,.75,ndv)*smoothstep(-.1,.6,N.y)*(1.-uIsFade);
      celHair+=mix(vec3(.20,.15,.13),vec3(.14,.13,.13),uIsBoy)*band*(uIsBoy>.5?.42:.58);
      vec3 col=mix(outgoingLight,celHair,uIsFade>.5?.32:.62);
      float ink=1.-smoothstep(.08,.21,ndv);
      outgoingLight=mix(col,vec3(.025,.016,.016),ink*(uIsFade>.5?.42:.74));
      #include <opaque_fragment>
     `)
    }
    mat.customProgramCacheKey=()=>'anime_hair_'+(isBoy?'b':'g')+'_'+mName+(isFade?'_f':'')
    mat.needsUpdate=true
    return
   }

   // ---- 5. CLOTHING & GLASSES (Jacket, Scarf, Tail, Charcoal, Boot, Frames): Cohesive soft anime cel lift + subtle thin contour
   if(/^(Jacket|Scarf|Tail|Charcoal|Boot|Frames)$/.test(mName)){
    const isFrames=mName==='Frames'
    mat.onBeforeCompile=s=>{
     Object.assign(s.uniforms,{uKeyDir:shared.uKeyDir,uMood:shared.uMood,uIsFrames:{value:isFrames?1:0}})
     s.fragmentShader='uniform vec3 uKeyDir,uMood;uniform float uIsFrames;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 N=normalize(normal),V=normalize(vViewPosition);
      vec3 L=normalize((viewMatrix*vec4(uKeyDir,0.)).xyz);
      float ndl=dot(N,L),ndv=max(0.,dot(N,V));
      float cel=smoothstep(-.22,.38,ndl);
      vec3 celCloth=diffuseColor.rgb*mix(vec3(.72,.74,.80),vec3(1.08,1.07,1.06),cel)*uMood;
      vec3 col=mix(outgoingLight,celCloth,uIsFrames>.5?.55:.36);
      float ink=1.-smoothstep(.07,.21,ndv);
      outgoingLight=mix(col,vec3(.022,.018,.024),ink*(uIsFrames>.5?.68:.58));
      #include <opaque_fragment>
     `)
    }
    mat.customProgramCacheKey=()=>'anime_cloth_'+mName
    mat.needsUpdate=true
   }
  })
 }

 if(ski)patchActor(ski,false)
 if(anh)patchActor(anh,true)

 // Update scene mood tint smoothly from t (daylight -> warm sunset dusk -> cozy warm-moonlit village night)
 const cDay=C('#fffcf8'),cDusk=C('#ffeae0'),cNight=C('#f9efe6')
 const ss=(t,a,b)=>{const x=Math.min(1,Math.max(0,(t-a)/(b-a)));return x*x*(3-2*x)}
 return {
  patchBoy(anhRoot){if(anhRoot)patchActor(anhRoot,true)},
  patchHair(hairObj){if(hairObj)patchActor(hairObj,false)},
  update(t){
   const dusk=ss(t,21.2,24.4),night=t>34?ss(t,34.0,35.5):0
   shared.uMood.value.copy(cDay).lerp(cDusk,dusk).lerp(cNight,night)
   shared.uNight.value=night
  },
  setFaceReact(isBoy,{pinchPos,pinchVec,blushBoost=0}={}){
   const r=react[isBoy?1:0]
   if(pinchPos)r.uPinchPos.value.copy(pinchPos)
   if(pinchVec)r.uPinchVec.value.copy(pinchVec)
   r.uBlushBoost.value=blushBoost
  }
 }
}
