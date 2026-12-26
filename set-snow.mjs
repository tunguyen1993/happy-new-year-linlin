// The powder everybody stands on: soft wind-blown mounds placed inside each shot, low raking light with long blue shadows,
// carved ski tracks, footprints that stay where they were made and boots that sink in.
// height(x,z,t) is the same formula in JS (feet, tests) and in the shader (what is drawn). Everything is a function of t.
import * as T from 'three'

const MAX=22,PRINTS=40
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ss=(x,a,b)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u)}

// ---- Mounds as [x, z, radius x, radius z, height] in metres. Kept clear of every walking line and of the ski lane.
const FRONT=[[-.70,1.80,.36,.40,.125],[.56,2.70,.40,.46,.165],[-.32,3.65,.36,.40,.12],[-1.05,2.9,.32,.38,.12]]
const HOME=[...FRONT,[.05,-1.62,.58,.55,.085],[1.22,-2.05,.55,.52,.12],[-1.62,-.98,.36,.42,.10],[.48,-3.05,.55,.62,.13],[-.78,-3.25,.46,.55,.115],
 [2.3,-.75,.55,.6,.13],[-1.95,2.15,.46,.5,.105],[-2.75,3.1,.5,.55,.12],[-2.65,-1.75,.55,.55,.12],[1.75,3.9,.6,.6,.12],[.15,-4.6,.6,.7,.13],[-3.4,-1.5,.5,.5,.1]]
const FORK=[[-1.18,1.80,.36,.40,.125],[1.18,2.70,.40,.46,.165],[-1.12,3.65,.36,.40,.12],[-1.25,2.9,.32,.38,.12],
 [-1.68,-2.60,.36,.52,.12],[1.68,-2.60,.36,.55,.13],[-1.52,-4.65,.38,.65,.13],[1.52,-4.65,.38,.65,.14],[1.38,-.45,.34,.42,.11],[-1.38,-.45,.34,.42,.11],
 [2.05,-1.70,.55,.70,.15],[-2.05,-2.60,.55,.70,.15],[1.98,-6.50,.55,.80,.15],[-2.05,-6.60,.55,.80,.14]]

// Single source of truth for the Y-fork snow road: [x, z, width] in world metres, and streetlamp bases [x, z].
// The snow shader, set-fork.mjs, and `story.fork` all read directly from this object.
const FORK_SPLIT=[0,-15]
const FORK_STEM=[[0,10,1.48],[0,2,1.44],[0,-7,1.38],[0,-15,1.34]]
const FORK_LEFT=[[0,-15,1.34],[-.50,-15.82,1.32],[-1.00,-16.93,1.31],[-1.52,-18.38,1.29],[-2.07,-20.18,1.27],[-2.66,-22.36,1.25],[-3.31,-24.96,1.24],[-4.04,-27.99,1.22],[-4.85,-31.50,1.20],[-6.00,-35.50,1.18]]
const FORK_RIGHT=FORK_LEFT.map(([x,z,w])=>[-x,z,w])
// The near pair stands clear of the scarf, which blows out to x = .92 from t = 117 s.
const FORK_LAMPS=[[-1.10,-3.55],[1.10,-3.55],[-1.10,-8.50],[1.10,-8.50]]
export const FORK_ROAD={split:FORK_SPLIT,stem:FORK_STEM,left:FORK_LEFT,right:FORK_RIGHT,lamps:FORK_LAMPS}
const glslPts=arr=>arr.map(([x,z,w])=>`vec3(${x.toFixed(3)},${z.toFixed(3)},${w.toFixed(3)})`).join(',')
const glslLamps=arr=>arr.map(([x,z])=>`vec2(${x.toFixed(3)},${z.toFixed(3)})`).join(',')
const HILL=[[-.10,2.36,.62,.15,.055],[.98,2.50,.40,.22,.11],[-1.05,2.45,.34,.20,.08],[.06,3.10,.40,.28,.15],[-.35,2.85,.16,.12,.035]]
// The hilltop of the fireworks: big soft shoulders along the crest, behind the camera of every other shot.
const TOP=[...HOME,[-4.6,13.2,4.2,2.5,.62],[2.9,14.6,4.6,2.3,.50],[8.6,9.0,3.0,3.6,.60],[-11.6,3.4,2.6,4.2,.62],[11.8,-1.5,2.6,4.0,.55]]
const mounds=t=>t<100?(t>45.4&&t<63.2?TOP:HOME):t<154.6?FORK:t<181.6?HILL:HOME

const LIGHT=[-.88,.475],LOW=.21 // direction towards the low sun on the ground, and its slope
const H=[Math.sin(.62),Math.cos(.62)],PERIOD=9.71 // the ride passes the same mounds twice before it stops among them

export function createSnow({scene,atmo}){
 const uni={
  uM:{value:Array.from({length:MAX},()=>new T.Vector4())},uA:{value:new Array(MAX).fill(0)},uMn:{value:0},
  uP:{value:Array.from({length:PRINTS},()=>new T.Vector4(0,-99,0,1))},uPn:{value:0},
  uB:{value:Array.from({length:4},()=>new T.Vector4(0,-99,0,1))},uBw:{value:new T.Vector4()},
  uGFade:{value:new T.Vector4(1e3,2e3,1,0)},uSector:{value:new T.Vector2()},uScroll:{value:new T.Vector2()},uTrack:{value:0},uFork:{value:0},uCrest:{value:new T.Vector2()},
  uLit:{value:new T.Color('#c3d3f0')},uMid:{value:new T.Color('#8fa6d4')},uShade:{value:new T.Color('#4b64a0')},
  uFwCol:atmo.fwColor,uFwFlash:atmo.fwFlash,uTime:atmo.time,uMist:atmo.mist
 }
 // Where the mounds are at time t: during the ride they come towards us with the ground.
 let scrollLeft=()=>0
 const placed=t=>{
  const left=scrollLeft(t);if(left<=1e-4)return mounds(t)
  return mounds(t).map(([x,z,rx,rz,a])=>{
   const along=x*H[0]+z*H[1],k=(((along+left+PERIOD*.5)%PERIOD)+PERIOD)%PERIOD-PERIOD*.5
   return [x+(k-along)*H[0],z+(k-along)*H[1],rx,rz,a*ss(PERIOD*.5-Math.abs(k),.05,1.1)]
  })
 }
 const shape=(dx,dz,rx,rz)=>{const u=dx/(rx*(dx>0?1.3:.8)),w=dz/rz;return Math.exp(-(u*u+w*w)*1.25)}
 let memoT=null,memo=null
 const base=(x,z,t=0)=>{if(memoT!==t){memoT=t;memo=placed(t)}let h=0;for(const [mx,mz,rx,rz,a] of memo)h+=a*shape(x-mx,z-mz,rx,rz);return h}
 const dent=(x,z,p)=>{const dx=x-p.x,dz=z-p.z,f=dx*p.fx+dz*p.fz,s=dx*p.fz-dz*p.fx,r=Math.hypot(s/(.056+.10*Math.max(-.12,Math.min(.12,f))),f/.105);return r>2.4?0:-.024*(1-ss(r,.55,1.15))+.0035*Math.exp(-(((r-1.35)/.24)**2))}

 // ---- Footprints. A foot is planted every half stride (0.24 m of travel), exactly where the walk cycle puts it down.
 let steps=[]
 const setTracks=(tracks,windows)=>{
  steps=[]
  for(const {pace,path} of tracks)for(const [from,to] of windows){
   let n=Math.floor(pace(from)/.24)+1
   for(let t=from;t<to;t+=1/60)while(pace(t)>=n*.24){
    const a=path(Math.max(from,t-.05)),b=path(Math.min(to,t+.05)),p=path(t),l=Math.hypot(b.x-a.x,b.z-a.z)
    if(l>1e-4){const fx=(b.x-a.x)/l,fz=(b.z-a.z)/l,side=n%2?-.115:.115;steps.push({x:p.x+fx*.115+fz*side,z:p.z+fz*.115-fx*side,fx,fz,born:t,until:to+1})}
    n++
   }
  }
  steps.sort((a,b)=>a.born-b.born)
 }
 const prints=t=>steps.filter(p=>p.born<=t&&t<p.until).slice(-PRINTS)
 const height=(x,z,t=0)=>{let h=base(x,z,t);for(const p of prints(t))h+=dent(x,z,p);return h}

 // ---- Fine grid where the actors play, coarse towards the horizon.
 const axis=(lo,a,b,hi,near,far)=>{const o=[];for(let v=lo;v<a-1e-6;v+=far)o.push(v);const n=Math.round((b-a)/near);for(let i=0;i<=n;i++)o.push(a+(b-a)*i/n);for(let v=b+far;v<=hi;v+=far)o.push(v);return o}
 const xs=[...axis(-41,-15,-5.5,-5.5,.5,4),...axis(-5,-5,3,3,.115,4),...axis(3.5,3.5,15,43,.5,4)],zs=[...axis(-58,-7,5,5,.115,4),...axis(5.5,5.5,19.5,53,.5,4)],pos=[],idx=[]
 zs.forEach((z,j)=>xs.forEach((x,i)=>{pos.push(x,0,z);if(i<xs.length-1&&j<zs.length-1){const a=j*xs.length+i,b=a+xs.length;idx.push(a,b,a+1,a+1,b,b+1)}}))
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('normal',new T.Float32BufferAttribute(pos.map((_,i)=>i%3===1?1:0),3));geo.setIndex(idx)

 const MOUND=`
  uniform vec4 uM[${MAX}];uniform float uA[${MAX}];
  float bell(vec2 d,vec2 r){float u=d.x/(r.x*(d.x>0.?1.3:.8)),w=d.y/r.y;return exp(-(u*u+w*w)*1.25);}
 `
 // ShadowMaterial supplies the live actors' shadow; the snow itself is painted in the colours of the scene's picture.
 const mat=new T.ShadowMaterial();mat.transparent=false;mat.toneMapped=false;mat.fog=false
 mat.blending=T.CustomBlending;mat.blendSrc=T.SrcAlphaFactor;mat.blendDst=T.OneMinusSrcAlphaFactor;mat.blendSrcAlpha=T.ZeroFactor;mat.blendDstAlpha=T.OneFactor
 mat.onBeforeCompile=s=>{
  Object.assign(s.uniforms,uni)
  s.vertexShader='varying vec3 vW;'+MOUND+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   for(int i=0;i<${MAX};i++)if(uA[i]>0.)transformed.y+=uA[i]*bell(transformed.xz-uM[i].xy,uM[i].zw);
   vW=transformed;`)
  s.fragmentShader='varying vec3 vW;\n'+MOUND+`
   uniform vec2 uCrest,uSector;uniform vec4 uP[${PRINTS}],uB[4],uBw,uGFade;uniform int uPn,uMn;uniform vec2 uScroll;uniform float uTrack,uFork,uFwFlash,uTime;uniform vec3 uLit,uMid,uShade,uFwCol,uMist;
   const vec2 HEAD=vec2(${H[0].toFixed(5)},${H[1].toFixed(5)}),SUN=vec2(${LIGHT[0]},${LIGHT[1]});
   const vec3 F_STEM[${FORK_STEM.length}]=vec3[${FORK_STEM.length}](${glslPts(FORK_STEM)});
   const vec3 F_LEFT[${FORK_LEFT.length}]=vec3[${FORK_LEFT.length}](${glslPts(FORK_LEFT)});
   const vec3 F_RIGHT[${FORK_RIGHT.length}]=vec3[${FORK_RIGHT.length}](${glslPts(FORK_RIGHT)});
   const vec2 F_LAMPS[${FORK_LAMPS.length}]=vec2[${FORK_LAMPS.length}](${glslLamps(FORK_LAMPS)});
   float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
   float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
   float lane(float s){return .34*sin(s*1.55);}
   float segSD(vec2 p,vec3 a,vec3 b){vec2 ab=b.xy-a.xy;float t=clamp(dot(p-a.xy,ab)/max(1e-5,dot(ab,ab)),0.,1.);return length(p-(a.xy+ab*t))-mix(a.z,b.z,t)*.5;}
   float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
   // Signed distance to the carved Y-fork road (<0 inside roadbed, 0 at snowbank rim, >0 outside). Independent of camera soft-fade.
   float forkSD(vec2 p){
    float ds=1e4,dl=1e4,dr=1e4;
    if(p.y>-18.5)for(int i=0;i<${FORK_STEM.length-1};i++)ds=min(ds,segSD(p,F_STEM[i],F_STEM[i+1]));
    if(p.y<-12.0&&p.x<2.2)for(int i=0;i<${FORK_LEFT.length-1};i++)dl=min(dl,segSD(p,F_LEFT[i],F_LEFT[i+1]));
    if(p.y<-12.0&&p.x>-2.2)for(int i=0;i<${FORK_RIGHT.length-1};i++)dr=min(dr,segSD(p,F_RIGHT[i],F_RIGHT[i+1]));
    float d=smin(ds,smin(dl,dr,.26),.18);
    // Multi-octave wind-drifted snow breakup along the bank edges so the paths read as real packed winter snow, not rigid rails.
    return d+(vn(p*.42+4.2)-.5)*.14+(vn(p*1.35+11.7)-.5)*.055+(vn(p*3.4+23.1)-.5)*.022;
   }
   // Carved cross-section: recessed 4.2 cm trodden roadbed + soft pillowy 6-8.5 cm snowbanks (gentle wide outer drift, crisp scalloped inner edge) + far snow swells.
   float forkH(vec2 p,float dist,out float sd){
    sd=forkSD(p);
    float inR=1.-smoothstep(-.22,.10,sd);
    float trough=-.042*inR;
    // Steep-ish inner lip (0.20 m) for crisp light-vs-shadow read; wide soft outer snow drift (0.98 m) so there is zero double-rail gutter look!
    float bw=sd<.26?.20:.98;
    float nearSoft=.60+.40*smoothstep(6.,17.,dist);
    float bank=(.060+.026*vn(p*.38+7.3))*nearSoft*exp(-pow((sd-.26)/bw,2.));
    // Subtle trodden snow ripples & faint worn boot-scale depressions along the lane ahead of the actors.
    float ahead=smoothstep(-4.5,-8.5,p.y);
    float wear=(.0052*(vn(p*vec2(3.6,2.8)+1.7)-.5)+.0028*(vn(p*vec2(8.2,6.4)+9.2)-.5))*inR;
    wear-=.0055*smoothstep(.58,.86,vn(p*vec2(3.4,2.5)+14.2))*inR*ahead;
    float swell=.034*(vn(p*vec2(.22,.28)+3.7)-.5)*(1.-inR)*smoothstep(9.,21.,dist);
    return (trough+bank+wear+swell)*uFork;
   }
   float boot(vec2 p,vec4 b){vec2 d=p-b.xy;if(dot(d,d)>.07)return 0.;float f=dot(d,b.zw),s=d.x*b.w-d.y*b.z,r=length(vec2(s/(.056+.10*clamp(f,-.12,.12)),f/.105));float n=vn(p*34.+b.xy*5.);r+=.34*(n-.5);
    return -.024*(1.-smoothstep(.55,1.15,r))*(.8+.4*n)+.0045*exp(-pow((r-1.35)/.24,2.))*smoothstep(.35,.75,vn(p*17.+b.yx*9.));}
   // Everything finer than the mounds: lumps, wind crust, hollows, ski tracks, footprints.
   float fine(vec2 p,float soft,float pack,float dist){
    vec2 q=p+uScroll,w=vec2(q.x*.92+q.y*.39,-q.x*.39+q.y*.92);
    float ps=soft*(1.-.72*pack);
    float h=(.022*vn(w*vec2(1.5,2.2)+3.1)+.009*vn(w*vec2(3.6,4.6)+9.7)+.0022*vn(w*vec2(8.5,10.)))*ps;
    // wind-scooped hollows and crumbs, what makes powder read as powder
    float n=vn(w*vec2(4.2,5.2)+21.3)*.6+vn(w*vec2(9.7,11.)+5.1)*.4,patch0=smoothstep(.46,.72,vn(w*vec2(.9,1.3)+40.));h-=.0052*smoothstep(.50,.80,n)*patch0*ps;
    h+=(.0014*vn(q*24.)+.0007*vn(q*55.))*ps;
    if(uTrack>.01){float s=dot(p,HEAD),d=dot(p,vec2(HEAD.y,-HEAD.x)),sw=dot(q,HEAD),c=lane(sw)-lane(dot(uScroll,HEAD)),on=uTrack*(1.-smoothstep(-.18,.34,s))*exp(-max(0.,-s-.8)*.085);
     for(int i=0;i<2;i++){float e=d-c-(float(i)-.5)*.225;h+=on*(-.026*exp(-e*e/.0022)+.012*exp(-pow(abs(e)-.085,2.)/.0012));}}
    if(dist<14.5){
     for(int i=0;i<${PRINTS};i++){if(i>=uPn)break;h+=boot(p,uP[i]);}
     h+=boot(p,uB[0])*uBw.x+boot(p,uB[1])*uBw.y+boot(p,uB[2])*uBw.z+boot(p,uB[3])*uBw.w;
    }
    return h;}
  `+s.fragmentShader.replace(/gl_FragColor = vec4\([^;]*;/,`
   vec2 p=vW.xz;float dist=length(cameraPosition-vW);
   // Early-out before heavy loops when the snow fades completely into a painted plate or beyond the hilltop crest!
   float north=uSector.y>0.?1.-smoothstep(uSector.x,uSector.y,abs(atan(vW.x-cameraPosition.x,cameraPosition.z-vW.z))):1.;
   float gAlpha=uGFade.z*(1.-north*uGFade.w*smoothstep(uGFade.x,uGFade.y,dist));
   if(gAlpha<.004)discard;
   float top0=1.,crestR=0.,crestLim=0.;
   if(uCrest.x>0.){
    vec2 k=p-vec2(0.,uCrest.y);float an=atan(k.x,k.y);crestR=length(k);
    crestLim=uCrest.x+2.6*sin(an*3.+.8)+1.5*sin(an*7.+2.)+.6*sin(an*17.)+uFork*(2.2*sin(p.x*.52+.9)+1.15*sin(p.x*1.15-.8));
    top0=1.-smoothstep(crestLim-mix(.5,2.2,uFork),crestLim+mix(.5,1.0,uFork),crestR);
    if(top0<.004)discard;
   }
   float h=0.,top=-1.;vec2 g=vec2(0.);
   float roadSD=10.,inRoad=0.,bankRim=0.,fh0=0.,bankShade=0.;
   if(uFork>.001){
    fh0=forkH(p,dist,roadSD);
    inRoad=(1.-smoothstep(-.20,.08,roadSD))*uFork;
    bankRim=exp(-pow((roadSD-.24)/.28,2.))*uFork;
   }
   for(int i=0;i<${MAX};i++){if(i>=uMn)break;float a=uA[i];if(a<=0.)continue;vec2 c=uM[i].xy,r=uM[i].zw,d=p-c;
    float rx=r.x*(d.x>0.?1.3:.8),k=a*bell(d,r);h+=k;g+=-2.5*k*d/vec2(rx*rx,r.y*r.y);
    float s=max(0.,dot(c-p,SUN));top=max(top,a*bell(d+SUN*s,r)-s*${LOW});}
   float soft=1.-smoothstep(9.,26.,dist),e=.012+dist*.0016,f0=fine(p,soft,inRoad,dist);
   g+=vec2(fine(p+vec2(e,0.),soft,inRoad,dist)-f0,fine(p+vec2(0.,e),soft,inRoad,dist)-f0)/e;
   if(uFork>.001){
    // Road relief & soft bank cast-shadow evaluated independently of 'soft' so the split at 24 m and both branches stay readable!
    float er=.026+dist*.0018,sdTmp;
    vec2 rg=vec2(forkH(p+vec2(er,0.),dist,sdTmp)-fh0,forkH(p+vec2(0.,er),dist,sdTmp)-fh0)/er;
    float farBoost=.92+.28*smoothstep(10.,26.,dist);
    g+=rg*farBoost;
    float s1=forkH(p+SUN*.22,dist,sdTmp)-.22*${LOW},s2=forkH(p+SUN*.46,dist,sdTmp)-.46*${LOW};
    bankShade=smoothstep(.008,.048,max(s1,s2)-fh0)*uFork;
   }
   vec3 L=normalize(vec3(SUN.x,${(LOW*1.9).toFixed(3)},SUN.y)),N=normalize(vec3(-g.x,1.,-g.y));
   float lit=smoothstep(L.y-.30,L.y+.26,dot(N,L));
   float shaded=smoothstep(.004,.034,top-h);
   lit*=1.-.80*shaded;
   lit*=1.-.48*bankShade;
   // Deepen snow behind Em & Anh into true winter night-blue (linear space!) matching refs/fork.webp,
   // keeping cozy warm snow near their feet while making the Y-fork and warm golden lamp pools pop vividly!
   float nightZ=smoothstep(1.8,-11.0,p.y)*uFork;
   float deepZ=smoothstep(-9.0,-26.0,p.y)*uFork;
   vec3 nLit=mix(vec3(.23,.34,.56),vec3(.14,.23,.42),deepZ);
   vec3 nMid=mix(vec3(.095,.165,.33),vec3(.055,.105,.24),deepZ);
   vec3 nShade=mix(vec3(.028,.055,.145),vec3(.018,.036,.100),deepZ);
   vec3 fLit=mix(uLit,nLit,nightZ);
   vec3 fMid=mix(uMid,nMid,nightZ);
   vec3 fShade=mix(uShade,nShade,nightZ);
   vec3 col=lit<.5?mix(fShade,fMid,lit*2.):mix(fMid,fLit,lit*2.-1.);
   float man=1.-getShadowMask();
   if(uFork>.001){
    // Recessed packed roadbed reads smoother & deeper midnight indigo; sunlit snowbank rim catches crisp moonlight so the Y-fork stays vivid!
    float farK=smoothstep(9.,24.,dist);
    vec3 bedCol=mix(fShade,fMid,.28)*vec3(.82,.92,1.12);
    float bedWear=.95+.10*vn(p*vec2(2.6,1.8)+5.3);
    col=mix(col,bedCol*bedWear,inRoad*(.24+.42*farK));
    float crease=exp(-pow((roadSD+.02)/.20,2.))*uFork;
    col=mix(col,fShade*.68,crease*(1.-lit)*(.18+.22*farK));
    col=mix(col,fLit*1.52,bankRim*lit*(.30+.36*farK));
    // Distinct warm golden streetlamp light pools projected onto real snow normals (cozy warm candlelight on night-blue snow at BOTH near & far lamps, soft knee prevents blowout!).
    float lSum=0.;
    for(int i=0;i<${FORK_LAMPS.length};i++){
     vec2 dl=F_LAMPS[i]-p;float r2=dot(dl,dl);
     if(r2>12.)continue;
     vec3 toL=normalize(vec3(dl.x,1.72,dl.y));
     float ndl=max(.18,dot(N,toL));
     float flk=.975+.025*sin(uTime*3.1+float(i)*2.3);
     float att=exp(-r2*.56)/(1.+.30*r2);
     lSum+=att*ndl*flk;
    }
    float warm=clamp(lSum*1.12,0.,1.18)*(1.-man*.78)*uFork;
    vec3 poolTarget=mix(col*vec3(1.12,.96,.68),vec3(.60,.41,.175),.48);
    col=mix(col,poolTarget,clamp(warm*.80,0.,1.));
    col+=vec3(.28,.17,.055)*warm*warm*(1.-col*.76)*.46;
   }
   col=mix(col,fShade*.76,man*.78);
   // Snow packed around the boots is a little darker right at the sole.
   float ao=0.;for(int i=0;i<4;i++){vec2 d=p-uB[i].xy;ao=max(ao,uBw[i]*exp(-dot(d,d)*70.));}
   col*=1.-.30*ao;
   vec2 q=p+uScroll;col*=.975+.045*vn(q*46.);
   // Sparse ice glints on the lit side only.
   vec2 gc=floor(q*30.);float gl=h21(gc+19.3);if(gl>.955&&dist<12.){vec2 gf=fract(q*30.)-.5;col+=(.25+.35*sin(uTime*3.6+gl*95.))*exp(-dot(gf,gf)*70.)*lit*(1.-man)*(1.-dist/12.);}
   col+=uFwCol*uFwFlash*.16*(.4+.6*lit);
   // In the Y-fork scene, blend gently into cool deep-blue night valley mist so distant snow merges seamlessly into the dark treeline.
   vec3 mistCol=mix(uMist,mix(fShade,fMid,.45),uFork);
   float mistAmt=mix(smoothstep(18.,46.,dist)*.9,smoothstep(24.,54.,dist)*.45,uFork);
   col=mix(col,mistCol,mistAmt);
   // On the hilltop (or Y-fork horizon), tint the crest softly into the treeline.
   if(uCrest.x>0.){col=mix(col,mix(uLit,mix(fShade,fMid,.22),uFork),.45*smoothstep(crestLim-5.0,crestLim-.4,crestR));}
   gl_FragColor=vec4(col,top0*gAlpha);`)
 }
 mat.customProgramCacheKey=()=>'powder-6'
 const mesh=new T.Mesh(geo,mat);mesh.name='SnowSurface3D';mesh.receiveShadow=true;mesh.frustumCulled=false;mesh.userData.noAO=true;scene.add(mesh)

 const v=new T.Vector3(),q=new T.Quaternion()
 return {mesh,crest:uni.uCrest,fade:uni.uGFade,sector:uni.uSector,colors:[uni.uLit.value,uni.uMid.value,uni.uShade.value],fork:FORK_ROAD,base,height,prints,setTracks,
  setRide(left){scrollLeft=left},
  update({t,scroll,track,fork=0,actors}){
   const list=placed(t);uni.uMn.value=Math.min(MAX,list.length);for(let i=0;i<MAX;i++){const m=list[i];uni.uA.value[i]=m?m[4]:0;if(m)uni.uM.value[i].set(m[0],m[1],m[2],m[3])}
   uni.uScroll.value.set(H[0]*scroll,H[1]*scroll);uni.uTrack.value=track;uni.uFork.value=fork
   const ps=prints(t);uni.uPn.value=ps.length;ps.forEach((p,i)=>uni.uP.value[i].set(p.x,p.z,p.fx,p.fz))
   const w=[0,0,0,0];let i=0
   for(const A of actors)for(const k of ['Sole_L','Sole_R']){
    const b=A?.bones?.[k];if(b){b.getWorldPosition(v);b.getWorldQuaternion(q);const y=v.y;const f=new T.Vector3(0,0,1).applyQuaternion(q),l=Math.hypot(f.x,f.z)||1;uni.uB.value[i].set(v.x,v.z,f.x/l,f.z/l);w[i]=l>.6?1-ss(y-base(v.x,v.z,t),.004,.05):0}
    i++
   }
   uni.uBw.value.set(...w)
  }}
}
