// Hair built lock by lock over each skull, in the Head bone's space (+z is the face, +x is on the right of the screen when she looks at us).
// Every lock is a closed, lens-shaped ribbon that follows the skull, with the direction of its strands stored for the shading (anime-look.mjs).
// The mesh names stay LongHair, ShortHair and Crown, so the wind, the helmet and the unfurling keep working on them.
import * as T from 'three'
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),PI=Math.PI,D=PI/180,sin=Math.sin,cos=Math.cos
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),lerp=(a,b,u)=>a+(b-a)*u,ss=(x,a,b)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u)}
const rnd=(i,k=0)=>{const s=sin(i*127.1+k*311.7+13.3)*43758.5453;return s-Math.floor(s)},r2=(i,k)=>rnd(i,k)*2-1
// Skulls: half width, height of the widest ring, height above it, squareness.
const EM={a:.252,c:.25,h:.325,p:2.3},ANH={a:.268,c:.28,h:.352,p:2.3}
const dir=(az,phi)=>V(sin(az*D)*sin(phi*D),cos(phi*D),cos(az*D)*sin(phi*D))
// Where a direction from the middle of the head meets the skull, and the way out there.
function skull(S,d){
 const r=Math.hypot(d.x,d.z),k=d.y>0?((r/S.a)**S.p+(d.y/S.h)**S.p)**(-1/S.p):S.a/Math.max(r,1e-4)
 const p=d.clone().multiplyScalar(k),nr=(Math.hypot(p.x,p.z)/S.a)**(S.p-1)/S.a,ny=d.y>0?(p.y/S.h)**(S.p-1)/S.h:0
 const n=V(d.x/Math.max(r,1e-4)*nr,ny,d.z/Math.max(r,1e-4)*nr).normalize();p.y+=S.c;return {p,n}
}
const bez=(a,b,c,u)=>a.clone().multiplyScalar((1-u)*(1-u)).addScaledVector(b,2*u*(1-u)).addScaledVector(c,u*u)

class Mesher{
 constructor(){this.pos=[];this.col=[];this.tan=[];this.info=[];this.idx=[]}
 // pts: [{p,n}], w: width along it, t: thickness, bend: radius it is wrapped round
 lock(pts,w,t,{id,tint,bend=.27,ring=10}){
  const N=pts.length-1,o=this.pos.length/3,c=new T.Color()
  pts.forEach(({p,n},i)=>{
   const u=i/N,f=pts[Math.min(N,i+1)].p.clone().sub(pts[Math.max(0,i-1)].p).normalize(),out=n.clone().addScaledVector(f,-n.dot(f)).normalize(),b=f.clone().cross(out),W=w(u)/2,H=t(u)*lerp(.35,1,ss(u,0,.10))*lerp(.12,1,ss(1-u,0,.28))
   for(let k=0;k<ring;k++){
    const a=k/ring*2*PI,x=cos(a),y=sin(a),q=p.clone().addScaledVector(b,x*W).addScaledVector(out,(y>0?y*H:y*H*.35)-(x*W)**2/(2*bend))
    this.pos.push(q.x,q.y,q.z);this.tan.push(f.x,f.y,f.z);this.info.push(x*W,u,id,y>0?.62+.38*y*(1-.25*x*x):.40)
    c.setRGB(...tint).multiplyScalar((.86+.28*rnd(id,5))*(1+.22*u));this.col.push(c.r,c.g,c.b)
   }
  })
  for(let i=0;i<N;i++)for(let k=0;k<ring;k++){const a=o+i*ring+k,b=o+i*ring+(k+1)%ring;this.idx.push(a,b,a+ring,b,b+ring,a+ring)}
  for(const [e,s] of [[0,1],[N,0]])for(let k=1;k<ring-1;k++){const a=o+e*ring;s?this.idx.push(a,a+k+1,a+k):this.idx.push(a,a+k,a+k+1)}
 }
 // The layer underneath, so no scalp shows between locks. end(az) = how far down it goes, in degrees from the top.
 cap(S,d,end,tint){
  const A=72,R=22,o=this.pos.length/3
  for(let j=0;j<=R;j++)for(let i=0;i<=A;i++){const az=i/A*360-180,phi=lerp(.5,end(az),j/R),q=skull(S,dir(az,Math.min(phi,89.9))),drop=Math.max(0,phi-90)*D*S.a
   const e=ss(j/R,.82,1);q.p.addScaledVector(q.n,d*(1-e*.8));q.p.y-=drop;this.pos.push(q.p.x,q.p.y,q.p.z);this.tan.push(sin(az*D)*cos(phi*D),-sin(phi*D),cos(az*D)*cos(phi*D));this.info.push(az*D*S.a,j/R,99,.55);this.col.push(...tint.map(v=>v*.8))}
  for(let j=0;j<R;j++)for(let i=0;i<A;i++){const a=o+j*(A+1)+i,b=a+A+1;this.idx.push(a,b,a+1,a+1,b,b+1)}
 }
 geometry(){
  const g=new T.BufferGeometry(),f=(n,a,k)=>g.setAttribute(n,new T.Float32BufferAttribute(a,k))
  f('position',this.pos,3);f('color',this.col,3);f('aStrand',this.tan,3);f('aLock',this.info,4);g.setIndex(this.idx);g.computeVertexNormals();return g
 }
}
// A path over the skull from one direction to another, lifted off it by lift(u).
const root=u=>ss(u,0,.22)
const over=(S,a,b,c,lift,n=20)=>Array.from({length:n+1},(_,i)=>{const u=i/n,q=skull(S,bez(a,b,c,u).normalize());q.p.addScaledVector(q.n,lerp(.0125,lift(u),root(u)));return q})
// The same, then hanging free from the widest ring down to height y. rad(v) is the distance from the axis on the way down.
function hang(S,a,b,az,y,lift,rad,{n=30,sway=0}={}){
 const L=S.c-y,arc=S.a*1.45,k=arc/(arc+L)
 return Array.from({length:n+1},(_,i)=>{const u=i/n
  if(u<k){const q=skull(S,bez(a,b,dir(az,89.9),u/k).normalize());q.p.addScaledVector(q.n,lerp(.0125,lift(u/k),root(u/k)));return q}
  const v=(u-k)/(1-k),z=(az+sway*v*v)*D,r=S.a+lift(1)+rad(v),o=V(sin(z),0,cos(z));return {p:V(o.x*r,S.c-L*v,o.z*r),n:o}})
}
const taper=(w,start,from,p=1.5)=>u=>w*(start+(1-start)*ss(u,0,.35))*(u<from?1:Math.max(.012,1-((u-from)/(1-from))**p))

// ---- Em: long and sleek, parted on the right of the picture, the fringe swept across in tapering wedges.
const BROWN=[.047,.0285,.0225]
// The parting: from the crown over the top to the hairline.
const CROWN=dir(180,17),FRONT=dir(24,41),part=f=>CROWN.clone().lerp(FRONT,f).normalize()
const hairline=y=>Math.acos(clamp((y-EM.c)/EM.h,-1,1)**(EM.p/2))/D
function emFront(M,short){
 const S=EM
 M.cap(S,.013,az=>{const a=Math.abs(az);return a<50?lerp(50,58,a/50):a<80?lerp(58,74,(a-50)/30):a<105?74:lerp(76,short?112:118,ss(a,105,140))},BROWN)
 let id=1
 // over the temples, round behind the ears and down with the rest: nothing ends above an ear
 for(const s of [-1,1])for(let i=0;i<7;i++){const k=i/6,f=lerp(.86,.30,k),d=.018+.003*(i%2)
  M.lock(hang(S,part(f).add(V(-s*.030,0,0)).normalize(),dir(s*lerp(58,100,k),lerp(56,50,k)),s*lerp(101,130,k),short?.03-.03*k:lerp(-.06,-.20,k),u=>d+.010*sin(PI*u*.9),v=>.010*ss(v,0,.4)+.010*v,{sway:s*4}),
   taper(.080,.40,.60,1.7),u=>.012*(1-.6*u),{id:id++,tint:BROWN})
 }
 // fringe: [where it starts along the parting, where it ends: azimuth, height; width, how far out]
 for(const [f,az,y,w,d] of [[1,9,.366,.080,.020],[.98,-6,.338,.098,.024],[.96,-23,.318,.106,.028],[.93,-40,.282,.100,.032],[.88,-54,.205,.080,.030],
  [1,36,.338,.086,.021],[.95,52,.225,.082,.027]]){
  const e=dir(az,hairline(Math.max(y,S.c+.012))),m=dir(lerp(24,az,.82),lerp(40,70,.40)),low=y<S.c+.012?S.c+.012-y:0
  const pts=over(S,part(f).add(V(az<24?.022:-.022,0,0)).normalize(),m,e,u=>d+.014*sin(PI*u)-.006*u*u,24);pts.forEach((q,i)=>{q.p.y-=low*(i/24)**2})
  M.lock(pts,taper(w,.45,.56,1.35),u=>.014*(1-.72*u),{id:id++,tint:BROWN})
 }
 // locks in front of the ears
 for(const s of [-1,1])for(const [az,y,w,d] of [[s*62,-.080,.064,.027],[s*70,-.03,.054,.021]])
  M.lock(hang(S,part(.84),dir(lerp(24,az,.8),50),az,short?y+.03:y,u=>d+.010*sin(PI*u),v=>-.005-.018*v+.012*v*v,{sway:-s*8}),taper(w,.40,.45,1.3),u=>.015*(1-.6*u),{id:id++,tint:BROWN})
 return id
}
export function longHair(){
 const M=new Mesher(),S=EM;let id=emFront(M,false)
 // the sheet down the back: broad flat locks lying over one another in two rows
 for(const [n,d,y0,w,off] of [[17,.026,-.320,.112,0],[16,.036,-.290,.104,.5]])for(let i=0;i<n;i++){
  const az=lerp(98,262,(i+off)/(n-1+off)),side=Math.abs(az-180)/82,y=y0+.030*r2(id,1)+.030*side
  M.lock(hang(S,part(lerp(.02,.42,ss(side,.25,1))),dir(lerp(180,az,.92),50),az,y,u=>d+.010*sin(PI*u*.9),v=>.022*ss(v,.0,.4)+(.040+.012*side)*v,{sway:r2(id,3)*6+(180-az)*.10}),
   taper(w*(1+.10*r2(id,4)),.40,.62,1.9),u=>.013*(1-.5*u),{id:id++,tint:BROWN,bend:.29})
 }
 return M.geometry()
}
export function shortHair(){
 const M=new Mesher(),S=EM;let id=emFront(M,true)
 for(let i=0;i<15;i++){const az=lerp(92,268,i/14);M.lock(hang(S,part(.05),dir(az,54),az,.02+.02*r2(id,1),u=>.018,v=>.008*sin(PI*v)-.012*v,{n:22}),taper(.082,.4,.70,1.6),u=>.012*(1-.5*u),{id:id++,tint:BROWN})}
 return M.geometry()
}

// ---- Anh: thick wavy curls on top, each one an S or a comma, thrown forward and to one side; clipped short below.
const BLACK=[.034,.0275,.0225]
export function curls(){
 const M=new Mesher(),S=ANH;let id=200
 M.cap(S,.014,az=>{const a=Math.abs(az);return a<48?46:a<75?lerp(46,66,(a-48)/27):lerp(66,74,ss(a,75,140))},BLACK)
 const curl=(a0,p0,a1,p1,{w=.085,t=.040,d=.03,lift=.03,wave=.02,flip=.02,turn=0})=>{
  const A=dir(a0,p0),E=dir(a1,p1),mid=dir(lerp(a0,a1,.4)+turn,lerp(p0,p1,.55)),ph=rnd(id,7)>.5?1:-1
  const pts=over(S,A,mid,E,u=>d+lift*sin(PI*clamp(u*1.05))+flip*u*u*u,26)
  // the S: sideways along the surface, more towards the tip
  const P=pts.map(q=>q.p.clone());pts.forEach((q,i)=>{const u=i/(pts.length-1),f=P[Math.min(P.length-1,i+1)].clone().sub(P[Math.max(0,i-1)]).normalize(),b=f.cross(q.n).normalize();q.p.addScaledVector(b,ph*wave*(sin(u*PI*2.05+.25)*(.30+.80*u)))})
  M.lock(pts,taper(w*(1+.14*r2(id,8)),.50,.50,1.55),u=>t*(1-.55*u),{id:id++,tint:BLACK,bend:.085,ring:12})
 }
 const J=k=>r2(id,k)
 // back and sides, two rows
 for(let i=0;i<13;i++){const az=lerp(100,260,i/12)+J(1)*4;curl(az+J(2)*8,46,az+J(3)*9,86+J(4)*5,{w:.080,t:.032,d:.020,lift:.018,wave:.026,flip:.014})}
 for(const s of [-1,1])for(let i=0;i<4;i++){const az=s*(66+i*12);curl(az-s*8+J(1)*4,42,az+J(2)*6,71+J(3)*4,{w:.078,t:.032,d:.020,lift:.022,wave:.028,flip:.020})}
 for(let i=0;i<14;i++){const az=lerp(72,288,i/13)+J(1)*5;curl(az+J(2)*12,24,az+J(3)*10,60+J(4)*5,{w:.090,t:.040,d:.032,lift:.026,wave:.034,flip:.022})}
 // top, swirling out from the crown
 for(let i=0;i<11;i++){const az=i/11*360+J(1)*8;curl(az+40,5,az-18,36+J(2)*5,{w:.092,t:.044,d:.044,lift:.030,wave:.036,flip:.030,turn:12})}
 // front: rises, then falls towards the left of the picture; two layers
 for(let i=0;i<9;i++){const az=lerp(-64,58,i/8)+J(1)*3;curl(az+26,30,az-10,60+J(2)*4+(Math.abs(az)>45?5:0),{w:.086,t:.040,d:.030,lift:.040,wave:.034,flip:.004,turn:8})}
 for(let i=0;i<7;i++){const az=lerp(-50,46,i/6)+J(1)*4;curl(az+34,14,az-6,46+J(2)*4,{w:.094,t:.046,d:.036,lift:.050,wave:.038,flip:.006,turn:10})}
 return M.geometry()
}
// The puffed hood behind his shoulders, let down a little so that it no longer shows as a second shoulder.
export function flattenHood(mesh){
 const P=mesh.geometry.attributes.position
 for(let i=0;i<P.count;i++){const z=P.getZ(i),k=ss(-z,.11,.21);if(k>0&&P.getY(i)>.66){P.setX(i,P.getX(i)*(1-.13*k));if(z<-.165)P.setZ(i,-.165+(z+.165)*.62)}}
 P.needsUpdate=true;mesh.geometry.computeVertexNormals()
}
// The clipped sides: the skin-tight mesh fades out towards its own edge, so it ends like stubble and not like paper.
export function fade(mesh,width=.055){
 const g=mesh.geometry,P=g.attributes.position,C=g.attributes.color,ix=g.index.array,key=new Map(),id=[],n=new Map()
 for(let i=0;i<P.count;i++){const s=[P.getX(i),P.getY(i),P.getZ(i)].map(v=>Math.round(v*5000)).join();if(!key.has(s))key.set(s,key.size);id.push(key.get(s))}
 for(let i=0;i<ix.length;i+=3)for(let k=0;k<3;k++){const a=id[ix[i+k]],b=id[ix[i+(k+1)%3]],e=a<b?a+'_'+b:b+'_'+a;n.set(e,(n.get(e)||0)+1)}
 const rep=[];id.forEach((v,i)=>rep[v]??=i);const edge=[];for(const [e,c] of n)if(c===1)for(const v of e.split('_'))edge.push(rep[v])
 const p=V(),q=V(),out=new Float32Array(P.count*4)
 for(let i=0;i<P.count;i++){p.fromBufferAttribute(P,i);let m=9;for(const e of edge){const d=p.distanceToSquared(q.fromBufferAttribute(P,e));if(d<m)m=d}
  out.set([C.getX(i),C.getY(i),C.getZ(i),ss(Math.sqrt(m),.002,width)*ss(Math.abs(Math.atan2(p.x,p.z)/D),50,90)*.94],i*4)}
 g.setAttribute('color',new T.BufferAttribute(out,4))
 const m=mesh.material;m.transparent=true;m.depthWrite=false;m.blending=T.CustomBlending;m.blendSrc=T.SrcAlphaFactor;m.blendDst=T.OneMinusSrcAlphaFactor;m.blendSrcAlpha=T.ZeroFactor;m.blendDstAlpha=T.OneFactor
 return edge.length
}
