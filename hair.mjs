// Hair built lock by lock over each skull, in the Head bone's space (+z is the face, +x is on the right of the screen when she looks at us).
// Every lock is a closed, lens-shaped ribbon that follows the skull, with the direction of its strands stored for the shading (anime-look.mjs).
// The mesh names stay LongHair and ShortHair, so the wind, the helmet and the unfurling keep working on them.
import * as T from 'three'
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),PI=Math.PI,D=PI/180,sin=Math.sin,cos=Math.cos
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),lerp=(a,b,u)=>a+(b-a)*u,ss=(x,a,b)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u)}
const rnd=(i,k=0)=>{const s=sin(i*127.1+k*311.7+13.3)*43758.5453;return s-Math.floor(s)},r2=(i,k)=>rnd(i,k)*2-1
// Skulls: half width, height of the widest ring, height above it, squareness.
const EM={a:.252,c:.25,h:.325,p:2.3}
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
    c.setRGB(...tint).multiplyScalar((.95+.10*rnd(id,5))*(1+.10*u));this.col.push(c.r,c.g,c.b)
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
const over=(S,a,b,c,lift,n=20,base=.0125)=>Array.from({length:n+1},(_,i)=>{const u=i/n,q=skull(S,bez(a,b,c,u).normalize());q.p.addScaledVector(q.n,lerp(base,lift(u),root(u)));return q})
// The same, then hanging free from the widest ring down to height y. rad(v) is the distance from the axis on the way down.
function hang(S,a,b,az,y,lift,rad,{n=30,sway=0}={}){
 const L=S.c-y,arc=S.a*1.45,k=arc/(arc+L)
 return Array.from({length:n+1},(_,i)=>{const u=i/n
  if(u<k){const q=skull(S,bez(a,b,dir(az,89.9),u/k).normalize());q.p.addScaledVector(q.n,lerp(.0125,lift(u/k),root(u/k)));return q}
  const v=(u-k)/(1-k),z=(az+sway*v*v)*D,r=S.a+lift(1)+rad(v),o=V(sin(z),0,cos(z));return {p:V(o.x*r,S.c-L*v,o.z*r),n:o}})
}
const taper=(w,start,from,p=1.5)=>u=>w*(start+(1-start)*ss(u,0,.35))*(u<from?1:Math.max(.012,1-((u-from)/(1-from))**p))

// ---- Em: long and sleek, parted on the right of the picture, the fringe swept across in tapering wedges.
const INK=[.0150,.0125,.0120]
// The parting: from the crown over the top to the hairline.
const CROWN=dir(180,17),FRONT=dir(24,41),part=f=>CROWN.clone().lerp(FRONT,f).normalize()
const hairline=y=>Math.acos(clamp((y-EM.c)/EM.h,-1,1)**(EM.p/2))/D
function emFront(M,short){
 const S=EM,sweep=(f,s,m,az,y,w,d,o={})=>M.lock(hang(S,part(f).add(V(-s*.024,0,0)).normalize(),m,az,y,u=>d+.010*sin(PI*u*.95),v=>.012*ss(v,0,.4)+.004*v+.018*ss(v,.62,1),{sway:o.sway??s*4}),
  taper(w,.50,o.from??.84,2.6),u=>(o.t??.013)*(1-.45*u),{id:id++,tint:INK,ring:12})
 M.cap(S,.013,az=>{const a=Math.abs(az);return a<50?lerp(48,56,a/50):a<80?lerp(58,74,(a-50)/30):a<105?74:lerp(76,short?112:118,ss(a,105,140))},INK)
 let id=1
 // from the whole length of the parting over the temples and down behind the ears, both sides
 for(const s of [-1,1])for(let i=0;i<8;i++){const k=i/7;sweep(lerp(.92,.24,k),s,dir(s*lerp(62,100,k),lerp(80,52,k)),s*lerp(101,130,k),lerp(-.105,-.135,k),.112,.019+.0015*(i%2),{t:.009})}
 // no fringe. On the left of the picture the hair is swept off the forehead in one arch and tucked behind the ear ...
 for(const [f,a,p,d,w] of [[1,-10,58,.021,.092],[.99,-22,67,.025,.100],[.97,-34,77,.029,.098]])sweep(f,-1,dir(a,p),-101,-.10,w,d)
 // ... on the right it falls beside the face, past the cheek to the shoulder
 for(const [f,a,p,az,y,d,w] of [[1,36,56,78,-.105,.021,.096],[.99,36,66,69,-.115,.026,.100],[.98,34,76,61,-.075,.030,.074]])sweep(f,1,dir(a,p),az,y,w,d,{t:.017,sway:-5})
 return id
}
export function longHair(){
 const M=new Mesher(),S=EM;let id=emFront(M,false)
 // down the back to the shoulders: broad flat locks in two rows, the ends turned out a little
 for(const [n,d,y0,w,off] of [[13,.026,-.142,.156,0],[12,.034,-.136,.150,.5]])for(let i=0;i<n;i++){
  const az=lerp(98,262,(i+off)/(n-1+off)),side=Math.abs(az-180)/82,y=y0+.006*r2(id,1)+.018*side
  M.lock(hang(S,part(lerp(.02,.42,ss(side,.25,1))),dir(lerp(180,az,.92),50),az,y,u=>d+.010*sin(PI*u*.9),v=>.020*ss(v,.0,.4)+.012*v+.022*ss(v,.62,1),{sway:r2(id,3)*4}),
   taper(w*(1+.08*r2(id,4)),.45,.90,3.2),u=>.011*(1-.45*u),{id:id++,tint:INK,bend:.29,ring:12})
 }
 return M.geometry()
}
export function shortHair(){
 const M=new Mesher(),S=EM;let id=emFront(M,true)
 for(let i=0;i<12;i++){const az=lerp(92,268,i/11);M.lock(hang(S,part(.05),dir(az,54),az,-.06+.02*r2(id,1),u=>.018,v=>.010*v,{n:22}),taper(.108,.4,.78,2.0),u=>.012*(1-.5*u),{id:id++,tint:INK})}
 return M.geometry()
}

// The puffed hood behind his shoulders, let down a little so that it no longer shows as a second shoulder.
export function flattenHood(mesh){
 const P=mesh.geometry.attributes.position
 for(let i=0;i<P.count;i++){const z=P.getZ(i),k=ss(-z,.11,.21);if(k>0&&P.getY(i)>.66){P.setX(i,P.getX(i)*(1-.13*k));if(z<-.165)P.setZ(i,-.165+(z+.165)*.62)}}
 P.needsUpdate=true;mesh.geometry.computeVertexNormals()
}
