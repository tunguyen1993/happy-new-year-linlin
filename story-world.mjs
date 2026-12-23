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
 // Soft studio reflections for cloth, goggles and boots.
 const room=new T.Scene();room.background=C('#5f7089')
 const panel=(p,s,c,k)=>{const m=new T.Mesh(new T.PlaneGeometry(s,s),new T.MeshBasicMaterial({color:C(c).multiplyScalar(k)}));m.position.set(...p);m.lookAt(0,0,0);room.add(m)}
 panel([-4,5,4],5,'#fff1df',5);panel([5,2,3],4,'#dfeaff',2.4);panel([2,4,-5],5,'#cfe2ff',4);panel([0,-4,0],10,'#dfe9f7',.9)
 const gen=new T.PMREMGenerator(gl);scene.environment=gen.fromScene(room,.03).texture;gen.dispose();scene.environmentIntensity=.5
 const hemi=new T.HemisphereLight('#fff','#fff',1);scene.add(hemi)
 const sun=new T.DirectionalLight('#fff',2);sun.position.set(-3.2,5.2,4.6);sun.castShadow=true;scene.add(sun,sun.target)
 const isMob=typeof window!=='undefined'&&(matchMedia('(pointer:coarse)').matches||innerWidth<600)
 const sm=isMob?1024:2048
 sun.shadow.mapSize.set(sm,sm);Object.assign(sun.shadow.camera,{left:-2.6,right:2.6,top:2.6,bottom:-2.6,near:1,far:16});sun.shadow.normalBias=.0085;sun.shadow.bias=-.0005;sun.shadow.radius=isMob?2:6
 const back=new T.DirectionalLight('#fff',1.6);back.position.set(3.4,3.4,-4.5);scene.add(back)
 gl.shadowMap.enabled=true;gl.shadowMap.type=isMob?T.PCFShadowMap:T.PCFSoftShadowMap
 // Painted sky, drawn behind everything in screen space.
 const sky=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{dusk:{value:0},night:{value:0},aurora:{value:0},time:{value:0},pan:{value:0},aspect:{value:.46}},
  vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}',
  fragmentShader:`varying vec2 v;uniform float dusk,night,aurora,time,pan,aspect;${NOISE}
  vec3 ramp(float y,vec3 a,vec3 b,vec3 c,vec3 d){return y>.72?mix(c,d,smoothstep(.72,1.,y)):y>.5?mix(b,c,smoothstep(.5,.72,y)):mix(a,b,smoothstep(.36,.5,y));}
  float starCell(vec2 uv,float scale,float thresh,float sharp){
   vec2 sp=uv*vec2(aspect,1.)*scale,id=floor(sp),fp=fract(sp)-.5;
   float h=h21(id);if(h<thresh)return 0.;
   vec2 off=(vec2(h21(id+11.3),h21(id+27.7))-.5)*.55;
   float d=length(fp-off),tw=.65+.35*sin(time*(1.6+h*2.6)+h*60.);
   return smoothstep(sharp,0.,d)*tw*(.5+.5*fract(h*91.7));
  }
  void main(){
   vec3 day=ramp(v.y,vec3(.93,.96,.98),vec3(.71,.86,.95),vec3(.33,.6,.85),vec3(.12,.28,.53));
   vec3 eve=ramp(v.y,vec3(1.,.80,.60),vec3(.96,.60,.60),vec3(.56,.40,.63),vec3(.16,.19,.41));
   vec3 nite=ramp(v.y,vec3(.15,.25,.42),vec3(.09,.18,.36),vec3(.05,.12,.25),vec3(.02,.05,.12));
   vec3 col=mix(mix(day,eve,dusk),nite,night);
   vec2 q=vec2(v.x*aspect*5.2+pan*.25+time*.008+3.7,v.y*11.);
   float f=fbm(q+vec2(0.,.4*fbm(q*1.7)));
   float band=smoothstep(.42,.6,v.y)*(1.-smoothstep(.8,.97,v.y));
   float cl=smoothstep(.47,.74,f)*band;
   float lit=clamp(fbm(q+vec2(-.16,.2))-f+.5,0.,1.);
   vec3 clDay=mix(vec3(.80,.88,.95),vec3(1.),lit),clEve=mix(vec3(.40,.31,.52),vec3(1.,.68,.60),lit),clNite=mix(vec3(.06,.11,.22),vec3(.17,.26,.44),lit);
   col=mix(col,mix(mix(clDay,clEve,dusk),clNite,night),cl*mix(mix(.86,.78,dusk),.22,night));
   vec2 g=vec2((v.x-.95)*aspect,v.y-mix(.74,.42,dusk));
   col+=mix(vec3(1.,.93,.78)*.26,vec3(1.,.62,.36)*.24,dusk)*exp(-dot(g,g)*mix(9.,14.,dusk))*(1.-night);
   float ray=pow(max(0.,sin(atan(g.y,g.x)*9.+.6)),6.)*exp(-length(g)*3.);col+=vec3(1.,.95,.82)*ray*.09*(1.-dusk)*(1.-night);
   vec2 sp=v*vec2(aspect,1.)*70.;float st=step(.985,h21(floor(sp)))*smoothstep(.35,.0,length(fract(sp)-.5));
   col+=st*dusk*smoothstep(.62,.95,v.y)*.7*(.6+.4*sin(time*2.+h21(floor(sp))*40.));
   if(night>.001){
    float skyMask=smoothstep(.36,.58,v.y);
    float mwD=(v.x-.46)*aspect*.86-(v.y-.68)*.46;
    float mwBand=exp(-mwD*mwD*17.)*smoothstep(.38,.66,v.y);
    float mw1=fbm(vec2(v.x*aspect*4.4+1.3,v.y*6.2));
    float mw2=fbm(vec2(v.x*aspect*8.6+3.9,v.y*10.4)+.35*mw1);
    col+=night*mwBand*(vec3(.12,.21,.40)*mw1+vec3(.22,.28,.48)*smoothstep(.36,.78,mw2)*.55);
    float fine=starCell(v,145.,.92-mwBand*.12,.28)+starCell(v+vec2(.13,.07),92.,.955,.32)*1.2;
    vec2 hs=v*vec2(aspect,1.)*28.,hid=floor(hs),hfp=fract(hs)-.5;float hh=h21(hid+5.1);
    float hero=0.;
    if(hh>.94){
     vec2 hp=hfp-(vec2(h21(hid+19.),h21(hid+31.))-.5)*.5;
     float tw=.7+.3*sin(time*2.2+hh*50.);
     hero=(smoothstep(.16,0.,length(hp))+exp(-abs(hp.x)*26.)*exp(-abs(hp.y)*7.)*.45+exp(-abs(hp.y)*26.)*exp(-abs(hp.x)*7.)*.45)*tw;
    }
    vec3 sCol=mix(vec3(.82,.91,1.),vec3(1.,.95,.82),h21(floor(v*vec2(aspect,1.)*92.)+3.3));
    col+=night*skyMask*(sCol*fine*.72+vec3(.96,.98,1.)*hero*.95);
    for(int i=0;i<2;i++){
     float fi=float(i),cy=mod(time*.22+fi*.52,1.),act=smoothstep(0.,.06,cy)*(1.-smoothstep(.18,.3,cy));
     vec2 p0=vec2(fi<.5?.82:.28,fi<.5?.86:.66),dir=normalize(vec2(-.88,-.42));
     vec2 head=p0+dir*(cy*1.05),rel=(v-head)*vec2(aspect,1.),d2=normalize(dir*vec2(aspect,1.));
     float along=dot(rel,d2),perp=abs(rel.x*d2.y-rel.y*d2.x);
     float streak=smoothstep(-.11,0.,along)*step(along,.004)*exp(-perp*320.)*smoothstep(-.11,0.,along);
     col+=night*act*streak*vec3(.85,.93,1.)*.75*skyMask;
    }
    if(aurora>.001){
     float aMask=smoothstep(.46,.66,v.y)*(1.-smoothstep(.90,1.,v.y));
     float at=time*.11;
     float n1=fbm(vec2(v.x*aspect*2.2+at,v.y*1.5));
     float n2=fbm(vec2(v.x*aspect*4.6-at*.7,v.y*2.4));
     float w1=sin(v.x*aspect*4.2+at*1.9+n1*2.9);
     float w2=cos(v.x*aspect*2.9-at*1.3+n2*2.3);
     float b1=exp(-pow((v.y-(.74+w1*.065))*6.8,2.));
     float b2=exp(-pow((v.y-(.64+w2*.055))*7.6,2.))*.78;
     float rays=.48+.52*vn(vec2(v.x*aspect*24.+n1*3.2,v.y*1.6-at*.9));
     vec3 aCol1=mix(vec3(.20,.96,.74),vec3(.58,.42,1.0),smoothstep(.64,.90,v.y));
     vec3 aCol2=mix(vec3(.28,.90,.84),vec3(.96,.78,.48),.32);
     col+=night*aurora*aMask*rays*(aCol1*b1*.76+aCol2*b2*.54);
    }
   }
   gl_FragColor=vec4(col,1.);
  }`}))
 sky.frustumCulled=false;sky.renderOrder=-100;scene.add(sky)
 // Shared atmospheric haze uniforms updated across day / dusk / night.
 const atmo={mist:{value:C('#b9d6f0')},peak:{value:C('#fff5e4')},night:{value:0}}
 // Ridges: jagged height fields with sunlit snow crests, blue rock shadows and valley alpine mist.
 const hash=(x,y)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)}
 const vn=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g);return lerp(lerp(hash(i,j),hash(i+1,j),u),lerp(hash(i,j+1),hash(i+1,j+1),u),v)}
 const ridge=(x,y)=>{let a=.5,s=0;for(let i=0;i<6;i++){s+=a*(1-Math.abs(vn(x,y)*2-1))**1.6;x=x*2.07+3.1;y=y*2.07+1.7;a*=.5}return s}
 const patchMt=(near,baseY,spanY)=>s=>{
  Object.assign(s.uniforms,{uMist:atmo.mist,uPeak:atmo.peak,uNight:atmo.night,uNear:{value:near},uBaseY:{value:baseY},uSpanY:{value:spanY}})
  s.vertexShader='varying vec3 vMtW,vMtN;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvMtW=(modelMatrix*vec4(transformed,1.)).xyz;vMtN=normalize(mat3(modelMatrix)*normal);')
  s.fragmentShader='varying vec3 vMtW,vMtN;uniform vec3 uMist,uPeak;uniform float uNight,uNear,uBaseY,uSpanY;\n'+s.fragmentShader.replace('#include <tonemapping_fragment>',`
   float hf=clamp((vMtW.y-uBaseY)/max(.5,uSpanY),0.,1.);
   float farAmt=clamp(1.-uNear,0.,1.);
   float sunFace=max(0.,dot(normalize(vMtN),normalize(vec3(-.38,.82,.34))));
   float crest=smoothstep(.38,.92,hf)*sunFace*(1.-uNight*.76);
   gl_FragColor.rgb+=uPeak*crest*mix(.08,.18,farAmt);
   float wisp=.88+.12*sin(vMtW.x*.22+uNear*7.1)+.06*cos(vMtW.x*.51-uNear*4.3);
   float valleyFog=pow(1.-hf,2.05)*mix(.38,.70,farAmt)*wisp;
   float airHaze=farAmt*mix(.14,.38,1.-hf);
   float mtMist=clamp(valleyFog+airHaze*.56,0.,.74);
   gl_FragColor.rgb=mix(gl_FragColor.rgb,uMist,mtMist);
   #include <tonemapping_fragment>`)
 }
 const mountains=[]
 for(const [z,w,h,seed,snow,rock,base] of [[-62,46,8.6,2.2,'#f8fbff','#5c7da9',2.2],[-44,36,4.6,9.4,'#edf4fc','#456795',1.1],[-31,28,2.1,5.7,'#d3e4f3','#35587d',.3]]){
  const g=new T.PlaneGeometry(w,1,168,48),p=g.attributes.position,col=[]
  let minY=1e9,maxY=-1e9
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),v=p.getY(i)+.5,depth=(1-v)*7,env=.5+.5*vn(x*.21+seed*3,seed)
   const y=v*h*env*(.35+1.05*ridge(x*.17+seed,depth*.2+seed))+base*.3-.4,pz=z+depth
   p.setXYZ(i,x,y,pz);if(y<minY)minY=y;if(y>maxY)maxY=y
  }
  g.computeVertexNormals();const n=g.attributes.normal
  const cRock=C(rock),cSnow=C(snow),cDeep=cRock.clone().multiplyScalar(.76)
  for(let i=0;i<p.count;i++){
   const y=p.getY(i),hf=T.MathUtils.clamp((y-minY)/Math.max(.5,maxY-minY),0,1)
   const q=T.MathUtils.smoothstep(n.getY(i)*.92+.44*n.getX(i)+.55*(vn(p.getX(i)*2.1,y*2.1)-.5)+hf*.28,.26,.62)
   cDeep.clone().lerp(cRock,T.MathUtils.smoothstep(hf,0,.55)).lerp(cSnow,q).toArray(col,i*3)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(col,3))
  const near=(z+80)/60,mtMat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  mtMat.onBeforeCompile=patchMt(near,minY,maxY-minY);mtMat.customProgramCacheKey=()=>'world-mt-v2'
  const m=new T.Mesh(g,mtMat);scene.add(m);mountains.push([m,near])
 }
 // Snowfield. Drifts, soft carved ski tracks, ski/boot contact occlusion and distant horizon mist.
 const field={scroll:{value:new T.Vector2()},heading:{value:new T.Vector2(.5,.86)},track:{value:0},ski:{value:0},tint:{value:C('#fff')},shade:{value:C('#fff')},feet:{value:0}}
 const snow=new T.MeshStandardMaterial({color:'#dfe6f0',roughness:.92,envMapIntensity:.35})
 snow.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{uScroll:field.scroll,uHead:field.heading,uTrack:field.track,uSki:field.ski,uTint:field.tint,uShade:field.shade,uFeet:field.feet,uMist:atmo.mist})
  s.vertexShader='varying vec3 vW;varying float vGDist;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvec4 _gw=modelMatrix*vec4(transformed,1.);vW=_gw.xyz;vGDist=length(cameraPosition-_gw.xyz);')
  s.fragmentShader='varying vec3 vW;varying float vGDist;uniform vec2 uScroll,uHead;uniform float uTrack,uSki,uFeet;uniform vec3 uTint,uShade,uMist;'+NOISE+`
  float lane(float s){return .34*sin(s*1.55);}
  float hgt(vec2 p){
   vec2 q=p+uScroll;float h=.3*fbm(q*.55)+.07*fbm(q*2.1)+.004*vn(q*17.);
   float s=dot(p,uHead),d=dot(p,vec2(uHead.y,-uHead.x)),sw=dot(q,uHead);
   float c=lane(sw)-lane(dot(uScroll,uHead)),behind=1.-smoothstep(-.18,.34,s),fade=exp(-max(0.,-s-.8)*.085);
   float pN=.84+.32*vn(vec2(sw*4.2,d*8.5));
   for(int i=0;i<2;i++){
    float e=d-c-(float(i)-.5)*.225;
    float gr=exp(-e*e/.0028),bm=exp(-pow(abs(e)-.088,2.)/.0014)*pN;
    h+=uTrack*behind*fade*(-.031*gr+.014*bm);
   }
   vec2 g=q*vec2(2.6,1.7),id=floor(g),f=(fract(g)-.5-.3*(vec2(h21(id),h21(id+7.))-.5))*vec2(1.,1.5);
   h-=uFeet*step(.72,h21(id+3.))*.028*exp(-dot(f,f)*42.);
   return h;}
  `+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   float e=.012+length(vW.xz)*.0022,h0=hgt(vW.xz),hx=hgt(vW.xz+vec2(e,0.)),hz=hgt(vW.xz+vec2(0.,e));
   vec3 bump=normalize(vec3((h0-hx)/e*.78,1.,(h0-hz)/e*.78));
   float slope=(hgt(vW.xz+vec2(-.05,.07))-h0)/.086;
   diffuseColor.rgb*=mix(uShade,uTint,smoothstep(-.42,.34,-slope*1.5+.9*(h0-.12)));
   vec2 sq=vW.xz+uScroll;
   float ss0=dot(vW.xz,uHead),sd0=dot(vW.xz,vec2(uHead.y,-uHead.x)),ssw=dot(sq,uHead);
   float sc0=lane(ssw)-lane(dot(uScroll,uHead));
   float sBehind=1.-smoothstep(-.18,.34,ss0),sFade=exp(-max(0.,-ss0-.8)*.09);
   float skiSpan=smoothstep(-.54,-.28,ss0)*(1.-smoothstep(.26,.54,ss0));
   float grOcc=0.,bmLift=0.,skiAO=0.;
   for(int i=0;i<2;i++){
    float se=sd0-sc0-(float(i)-.5)*.225;
    grOcc+=exp(-se*se/.0038);
    bmLift+=exp(-pow(abs(se)-.092,2.)/.0018);
    skiAO+=exp(-se*se/.0052);
   }
   float bootAO=exp(-pow(sd0-sc0,2.)/.034)*smoothstep(-.26,-.04,ss0)*(1.-smoothstep(.04,.24,ss0))*.42;
   vec2 fg0=sq*vec2(2.6,1.7),fid=floor(fg0),ff=(fract(fg0)-.5-.3*(vec2(h21(fid),h21(fid+7.))-.5))*vec2(1.,1.5);
   float footOcc=uFeet*step(.72,h21(fid+3.))*exp(-dot(ff,ff)*38.);
   float contact=clamp(uTrack*sBehind*sFade*grOcc*.34+uSki*(skiSpan*skiAO*.26+bootAO*.26)+footOcc*.20,0.,.46);
   diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*uShade*.84,contact);
   diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*uTint*1.05,clamp(uTrack*sBehind*sFade*bmLift*.16,0.,.20));
`)
  .replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize((viewMatrix*vec4(bump,0.)).xyz);')
  .replace('#include <tonemapping_fragment>',`
   float gMist=smoothstep(24.,52.,vGDist)*.72;
   gl_FragColor.rgb=mix(gl_FragColor.rgb,uMist,gMist);
   #include <tonemapping_fragment>`)
 }
 snow.customProgramCacheKey=()=>'world-snow-v2'
 const ground=new T.Mesh(new T.PlaneGeometry(70,60,1,1).rotateX(-Math.PI/2),snow);ground.position.z=-18;ground.receiveShadow=true;scene.add(ground)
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
  Object.assign(s.uniforms,{uMist:atmo.mist})
  s.vertexShader='varying vec3 vTreeW;varying float vTreeDist;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvec4 _tw=modelMatrix*vec4(transformed,1.);vTreeW=_tw.xyz;vTreeDist=length(cameraPosition-_tw.xyz);')
  s.fragmentShader='varying vec3 vTreeW;varying float vTreeDist;uniform vec3 uMist;\n'+s.fragmentShader.replace('#include <tonemapping_fragment>',`
   float tBase=mix(1.18,.78,smoothstep(0.,2.5,vTreeW.y));
   float tMist=clamp(smoothstep(18.5,35.5,vTreeDist)*tBase,0.,.70);
   gl_FragColor.rgb=mix(gl_FragColor.rgb,uMist,tMist);
   #include <tonemapping_fragment>`)
 }
 treeMat.customProgramCacheKey=()=>'world-tree-v2'
 const kinds=[0,1,2,3,4].map(i=>pine((i+1)*1.7,i)),trees=[]
 const lampGeo=new T.BufferGeometry().setFromPoints(Array.from({length:46},(_,i)=>{const f=i/46,a=f*27,R=(1-f)*.68+.08;return new T.Vector3(Math.sin(a)*R,.3+f*2.05-.12*R,Math.cos(a)*R)}))
 const nearOrder=[0,2,1,3,4,0,4,1,2,3]
 let treeIdx=0
 for(const [x,z,s,far] of [[-1.5,-7,1.12,1],[-2.35,-8.4,1.3,1],[-1.25,-11,1.05,1],[1.55,-7.6,1.05,1],[2.4,-9.4,1.35,1],[1.45,-12,1.1,1],[-3.6,-10,1.3,1],[3.9,-11,1.4,1],[5,-9,1.2,1],[-5,-8,1.2,1],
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
 // Falling snow wraps inside a box around the shot.
 const flakes=520,seeds=Array.from({length:flakes},()=>[rnd(),rnd(),rnd(),rnd()]),fp=new Float32Array(flakes*3),fg=new T.BufferGeometry();fg.setAttribute('position',new T.BufferAttribute(fp,3))
 const dot=(()=>{const c=document.createElement('canvas');c.width=c.height=32;const x=c.getContext('2d'),g=x.createRadialGradient(16,16,0,16,16,16);g.addColorStop(0,'rgba(255,255,255,.95)');g.addColorStop(.5,'rgba(255,255,255,.6)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,32,32);return new T.CanvasTexture(c)})()
 const fall=new T.Points(fg,new T.PointsMaterial({map:dot,size:.045,transparent:true,opacity:.9,depthWrite:false}));fall.frustumCulled=false;scene.add(fall)
 const mixc=(a,b,w)=>C(a).lerp(C(b),w)
 function update({time,dusk,night=0,aurora=0,hideCenterTrees=false,hideTrees=false,scroll,end,heading,track,feet,frame}){
  sky.material.uniforms.dusk.value=dusk;sky.material.uniforms.night.value=night;sky.material.uniforms.aurora.value=aurora;sky.material.uniforms.time.value=time;sky.material.uniforms.pan.value=scroll*.05;sky.material.uniforms.aspect.value=camera.aspect
  hemi.color.copy(mixc('#dcebff','#c6c4e6',dusk)).lerp(C('#9ab4e6'),night);hemi.groundColor.copy(mixc('#cfdcf0','#9a93bd',dusk)).lerp(C('#8f8498'),night);hemi.intensity=lerp(lerp(1.25,1.12,dusk),1.08,night)
  sun.color.copy(mixc('#fff0dc','#ffd2b8',dusk)).lerp(C('#ffe7cd'),night);sun.intensity=lerp(lerp(2.1,1.55,dusk),1.52,night)
  back.color.copy(mixc('#fff3d8','#ff9c66',dusk)).lerp(C('#9fc4ff'),night);back.intensity=lerp(lerp(1.5,2.2,dusk),1.75,night);scene.environmentIntensity=lerp(lerp(.5,.4,dusk),.38,night)
  field.tint.value.copy(mixc('#f7fbff','#e2dff0',dusk)).lerp(C('#d2e1f6'),night);field.shade.value.copy(mixc('#9dbbe6','#8492cc',dusk)).lerp(C('#6a84b8'),night)
  field.scroll.value.set(heading.x*scroll,heading.y*scroll);field.heading.value.set(heading.x,heading.y);field.track.value=track;field.feet.value=feet
  field.ski.value=track*T.MathUtils.clamp((end-scroll)/1.8,0,1)
  atmo.mist.value.copy(mixc('#b8d4ef','#cc98a4',dusk)).lerp(C('#182a4c'),night)
  atmo.peak.value.copy(mixc('#fff5e0','#ffb382',dusk)).lerp(C('#86a8dc'),night)
  atmo.night.value=night
  for(const [m,near] of mountains){m.position.x=-scroll*.02*near;m.material.color.copy(mixc('#c8d7ec','#949cc9',dusk)).lerp(C('#5a74a6'),night);m.material.emissive.copy(mixc('#a6c6eb','#b58894',dusk)).lerp(C('#2a4576'),night).multiplyScalar(lerp(.18,.07,near)*lerp(lerp(1,.72,dusk),.78,night))}
  for(const [t,x,z] of trees){
   const w=z<-13?24:11,far=z<-13?.35:1
   const px=((x-(scroll-end)*heading.x*far+w/2)%w+w*9)%w-w/2
   t.position.x=px
   t.visible=!hideTrees&&!(hideCenterTrees&&Math.abs(px)<3.6&&z>-18)
  }
  treeMat.color.copy(mixc('#eef3fb','#9fa0cc',dusk)).lerp(C('#6f82ac'),night);lampMat.size=lerp(.13+.05*dusk,.36,night);lampMat.opacity=lerp(.75+.25*dusk,1.,night);lampMat.color.copy(C('#ffffff').lerp(C('#ffe4a8'),night))
  const h=2*Math.tan(camera.fov*Math.PI/360)*2.2,w=h*camera.aspect
  boughs.forEach((g,i)=>{const [x,y,r,s,on]=frame[i];g.position.set(x*w/2,y*h/2,-2.2);g.scale.set(i%2?-s:s,s,s);g.rotation.z=r+.02*Math.sin(time*.9+i);g.visible=on!==0})
  seeds.forEach(([a,b,c,d],i)=>{const y=1-((b+time*(.05+.05*d))%1),x=(a+.02*Math.sin(time*(.6+d)+c*20)-scroll*.06+99)%1;fp[i*3]=(x-.5)*6;fp[i*3+1]=y*4.2-.1;fp[i*3+2]=c*7-4})
  fg.attributes.position.needsUpdate=true
 }
 return {update,sun,dot,glow,hemi,back,fall,trees,mountains,ground,pineKinds:kinds,treeMat,lampGeo,lampMat}
}
