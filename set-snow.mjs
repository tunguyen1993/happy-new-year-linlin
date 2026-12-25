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
const FORK=[...FRONT,[-1.02,-1.85,.33,.62,.12],[.98,-2.45,.34,.70,.13],[-1.0,-3.65,.34,.75,.13],[1.12,-.75,.36,.50,.11],[1.05,-4.25,.38,.75,.14],[-1.1,-5.4,.42,.8,.14],
 [1.95,-1.7,.55,.7,.15],[-2.0,-2.6,.55,.7,.15],[1.6,-5.9,.6,.9,.15],[0,-6.1,.6,.7,.10]]
const HILL=[[-.10,2.36,.62,.15,.055],[.98,2.50,.40,.22,.11],[-1.05,2.45,.34,.20,.08],[.06,3.10,.40,.28,.15],[-.35,2.85,.16,.12,.035]]
// The hilltop of the fireworks: big soft shoulders along the crest, behind the camera of every other shot.
const TOP=[...HOME,[-4.6,13.2,4.2,2.5,.62],[2.9,14.6,4.6,2.3,.50],[8.6,9.0,3.0,3.6,.60],[-11.6,3.4,2.6,4.2,.62],[11.8,-1.5,2.6,4.0,.55]]
const mounds=t=>t<101?(t>46.9&&t<61.5?TOP:HOME):t<154.6?FORK:t<181.6?HILL:HOME

const LIGHT=[-.88,.475],LOW=.21 // direction towards the low sun on the ground, and its slope
const H=[Math.sin(.62),Math.cos(.62)],PERIOD=9.71 // the ride passes the same mounds twice before it stops among them

export function createSnow({scene,atmo}){
 const uni={
  uM:{value:Array.from({length:MAX},()=>new T.Vector4())},uA:{value:new Array(MAX).fill(0)},
  uP:{value:Array.from({length:PRINTS},()=>new T.Vector4(0,-99,0,1))},uPn:{value:0},
  uB:{value:Array.from({length:4},()=>new T.Vector4(0,-99,0,1))},uBw:{value:new T.Vector4()},
  uGFade:{value:new T.Vector4(1e3,2e3,1,0)},uScroll:{value:new T.Vector2()},uTrack:{value:0},uCrest:{value:new T.Vector2()},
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
  s.fragmentShader='varying vec3 vW;'+MOUND+`
   uniform vec2 uCrest;uniform vec4 uP[${PRINTS}],uB[4],uBw,uGFade;uniform int uPn;uniform vec2 uScroll;uniform float uTrack,uFwFlash,uTime;uniform vec3 uLit,uMid,uShade,uFwCol,uMist;
   const vec2 HEAD=vec2(${H[0].toFixed(5)},${H[1].toFixed(5)}),SUN=vec2(${LIGHT[0]},${LIGHT[1]});
   float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
   float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
   float lane(float s){return .34*sin(s*1.55);}
   float boot(vec2 p,vec4 b){vec2 d=p-b.xy;if(dot(d,d)>.07)return 0.;float f=dot(d,b.zw),s=d.x*b.w-d.y*b.z,r=length(vec2(s/(.056+.10*clamp(f,-.12,.12)),f/.105));float n=vn(p*34.+b.xy*5.);r+=.34*(n-.5);
    return -.024*(1.-smoothstep(.55,1.15,r))*(.8+.4*n)+.0045*exp(-pow((r-1.35)/.24,2.))*smoothstep(.35,.75,vn(p*17.+b.yx*9.));}
   // Everything finer than the mounds: lumps, wind crust, hollows, ski tracks, footprints.
   float fine(vec2 p,float soft){
    vec2 q=p+uScroll,w=vec2(q.x*.92+q.y*.39,-q.x*.39+q.y*.92);
    float h=(.022*vn(w*vec2(1.5,2.2)+3.1)+.009*vn(w*vec2(3.6,4.6)+9.7)+.0022*vn(w*vec2(8.5,10.)))*soft;
    // wind-scooped hollows and crumbs, what makes powder read as powder
    float n=vn(w*vec2(4.2,5.2)+21.3)*.6+vn(w*vec2(9.7,11.)+5.1)*.4,patch0=smoothstep(.46,.72,vn(w*vec2(.9,1.3)+40.));h-=.0052*smoothstep(.50,.80,n)*patch0*soft;
    h+=(.0014*vn(q*24.)+.0007*vn(q*55.))*soft;
    if(uTrack>.01){float s=dot(p,HEAD),d=dot(p,vec2(HEAD.y,-HEAD.x)),sw=dot(q,HEAD),c=lane(sw)-lane(dot(uScroll,HEAD)),on=uTrack*(1.-smoothstep(-.18,.34,s))*exp(-max(0.,-s-.8)*.085);
     for(int i=0;i<2;i++){float e=d-c-(float(i)-.5)*.225;h+=on*(-.026*exp(-e*e/.0022)+.012*exp(-pow(abs(e)-.085,2.)/.0012));}}
    for(int i=0;i<${PRINTS};i++){if(i>=uPn)break;h+=boot(p,uP[i]);}
    h+=boot(p,uB[0])*uBw.x+boot(p,uB[1])*uBw.y+boot(p,uB[2])*uBw.z+boot(p,uB[3])*uBw.w;
    return h;}
  `+s.fragmentShader.replace(/gl_FragColor = vec4\([^;]*;/,`
   vec2 p=vW.xz;float dist=length(cameraPosition-vW),h=0.,top=-1.;vec2 g=vec2(0.);
   for(int i=0;i<${MAX};i++){float a=uA[i];if(a<=0.)continue;vec2 c=uM[i].xy,r=uM[i].zw,d=p-c;
    float rx=r.x*(d.x>0.?1.3:.8),k=a*bell(d,r);h+=k;g+=-2.5*k*d/vec2(rx*rx,r.y*r.y);
    float s=max(0.,dot(c-p,SUN));top=max(top,a*bell(d+SUN*s,r)-s*${LOW});}
   float soft=1.-smoothstep(9.,26.,dist),e=.012+dist*.0016,f0=fine(p,soft);
   g+=vec2(fine(p+vec2(e,0.),soft)-f0,fine(p+vec2(0.,e),soft)-f0)/e;
   vec3 L=normalize(vec3(SUN.x,${(LOW*1.9).toFixed(3)},SUN.y)),N=normalize(vec3(-g.x,1.,-g.y));
   float lit=smoothstep(L.y-.30,L.y+.26,dot(N,L));
   float shaded=smoothstep(.004,.034,top-h);
   lit*=1.-.80*shaded;
   vec3 col=lit<.5?mix(uShade,uMid,lit*2.):mix(uMid,uLit,lit*2.-1.);
   float man=1.-getShadowMask();col=mix(col,uShade*.80,man*.78);
   // Snow packed around the boots is a little darker right at the sole.
   float ao=0.;for(int i=0;i<4;i++){vec2 d=p-uB[i].xy;ao=max(ao,uBw[i]*exp(-dot(d,d)*70.));}
   col*=1.-.30*ao;
   vec2 q=p+uScroll;col*=.975+.045*vn(q*46.);
   // Sparse ice glints on the lit side only.
   vec2 gc=floor(q*30.);float gl=h21(gc+19.3);if(gl>.955&&dist<12.){vec2 gf=fract(q*30.)-.5;col+=(.25+.35*sin(uTime*3.6+gl*95.))*exp(-dot(gf,gf)*70.)*lit*(1.-man)*(1.-dist/12.);}
   col+=uFwCol*uFwFlash*.16*(.4+.6*lit);
   col=mix(col,uMist,smoothstep(18.,46.,dist)*.9);
   // On the hilltop the field ends in a rolling crest with the valley behind it.
   float top0=1.;if(uCrest.x>0.){vec2 k=p-vec2(0.,uCrest.y);float an=atan(k.x,k.y),r=length(k),R=uCrest.x+2.6*sin(an*3.+.8)+1.5*sin(an*7.+2.)+.6*sin(an*17.);top0=1.-smoothstep(R-.5,R+.5,r);col=mix(col,uLit,.35*smoothstep(R-5.,R-.6,r));}
   gl_FragColor=vec4(col,top0*uGFade.z*(1.-uGFade.w*smoothstep(uGFade.x,uGFade.y,dist)));`)
 }
 mat.customProgramCacheKey=()=>'powder-2'
 const mesh=new T.Mesh(geo,mat);mesh.name='SnowSurface3D';mesh.receiveShadow=true;mesh.frustumCulled=false;mesh.userData.noAO=true;scene.add(mesh)

 const v=new T.Vector3(),q=new T.Quaternion()
 return {mesh,crest:uni.uCrest,fade:uni.uGFade,colors:[uni.uLit.value,uni.uMid.value,uni.uShade.value],base,height,prints,setTracks,
  setRide(left){scrollLeft=left},
  update({t,scroll,track,actors}){
   const list=placed(t);for(let i=0;i<MAX;i++){const m=list[i];uni.uA.value[i]=m?m[4]:0;if(m)uni.uM.value[i].set(m[0],m[1],m[2],m[3])}
   uni.uScroll.value.set(H[0]*scroll,H[1]*scroll);uni.uTrack.value=track
   const ps=prints(t);uni.uPn.value=ps.length;ps.forEach((p,i)=>uni.uP.value[i].set(p.x,p.z,p.fx,p.fz))
   const w=[0,0,0,0];let i=0
   for(const A of actors)for(const k of ['Sole_L','Sole_R']){
    const b=A?.bones?.[k];if(b){b.getWorldPosition(v);b.getWorldQuaternion(q);const y=v.y;const f=new T.Vector3(0,0,1).applyQuaternion(q),l=Math.hypot(f.x,f.z)||1;uni.uB.value[i].set(v.x,v.z,f.x/l,f.z/l);w[i]=l>.6?1-ss(y-base(v.x,v.z,t),.004,.05):0}
    i++
   }
   uni.uBw.value.set(...w)
  }}
}
