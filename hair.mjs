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
const BROWN=[.0350,.0215,.0175]
// The parting: from the crown over the top to the hairline.
const CROWN=dir(180,17),FRONT=dir(24,41),part=f=>CROWN.clone().lerp(FRONT,f).normalize()
const hairline=y=>Math.acos(clamp((y-EM.c)/EM.h,-1,1)**(EM.p/2))/D
function emFront(M,short){
 const S=EM
 M.cap(S,.013,az=>{const a=Math.abs(az);return a<50?lerp(50,58,a/50):a<80?lerp(58,74,(a-50)/30):a<105?74:lerp(76,short?112:118,ss(a,105,140))},BROWN)
 let id=1
 // over the temples, round behind the ears and down with the rest: nothing ends above an ear
 for(const s of [-1,1])for(let i=0;i<8;i++){const k=i/7,f=lerp(.90,.24,k),d=.019+.0015*(i%2)
  M.lock(hang(S,part(f).add(V(-s*.030,0,0)).normalize(),dir(s*lerp(60,100,k),lerp(80,52,k)),s*lerp(101,130,k),short?.03-.03*k:lerp(-.06,-.20,k),u=>d+.008*sin(PI*u*.9),v=>.010*ss(v,0,.4)+.010*v,{sway:s*4}),
   taper(.112,.55,.60,1.8),u=>.008*(1-.5*u),{id:id++,tint:BROWN})
 }
 // fringe, swept across: [where it starts along the parting, where it ends: azimuth, height; width, how far out]
 for(const [f,az,y,w,d] of [[1,17,.392,.090,.020],[.99,5,.350,.112,.024],[.97,-11,.318,.124,.028],[.94,-28,.284,.124,.031],[.90,-45,.236,.110,.033],
  [1,41,.330,.094,.022],[.95,55,.215,.092,.027]]){
  const e=dir(az,hairline(Math.max(y,S.c+.012))),m=dir(lerp(27,az,az<24?.62:.82),lerp(40,70,az<24?.30:.40)),low=y<S.c+.012?S.c+.012-y:0
  const pts=over(S,part(f).add(V(az<24?.022:-.022,0,0)).normalize(),m,e,u=>d+.013*sin(PI*u)-.009*u*u,24);pts.forEach((q,i)=>{q.p.y-=low*(i/24)**2})
  M.lock(pts,taper(w,.50,.62,1.5),u=>.015*(1-.70*u),{id:id++,tint:BROWN})
 }
 // the long locks in front of the ears, down past the chin
 for(const s of [-1,1])for(const [az,y,w,d] of [[s*63,-.135,.088,.028],[s*72,-.075,.076,.021]])
  M.lock(hang(S,part(.84),dir(lerp(24,az,.8),50),az,short?y+.07:y,u=>d+.010*sin(PI*u),v=>-.002-.030*v+.024*v*v,{sway:-s*7}),taper(w,.45,.52,1.7),u=>.019*(1-.55*u),{id:id++,tint:BROWN})
 return id
}
export function longHair(){
 const M=new Mesher(),S=EM;let id=emFront(M,false)
 // the sheet down the back: broad flat locks lying over one another in two rows
 for(const [n,d,y0,w,off] of [[13,.026,-.320,.150,0],[12,.034,-.296,.142,.5]])for(let i=0;i<n;i++){
  const az=lerp(98,262,(i+off)/(n-1+off)),side=Math.abs(az-180)/82,y=y0+.022*r2(id,1)+.030*side
  M.lock(hang(S,part(lerp(.02,.42,ss(side,.25,1))),dir(lerp(180,az,.92),50),az,y,u=>d+.010*sin(PI*u*.9),v=>.022*ss(v,.0,.4)+(.040+.012*side)*v,{sway:r2(id,3)*4+(180-az)*.10}),
   taper(w*(1+.08*r2(id,4)),.45,.70,2.2),u=>.011*(1-.45*u),{id:id++,tint:BROWN,bend:.29,ring:12})
 }
 return M.geometry()
}
export function shortHair(){
 const M=new Mesher(),S=EM;let id=emFront(M,true)
 for(let i=0;i<12;i++){const az=lerp(92,268,i/11);M.lock(hang(S,part(.05),dir(az,54),az,.02+.02*r2(id,1),u=>.018,v=>.008*sin(PI*v)-.012*v,{n:22}),taper(.108,.4,.72,1.8),u=>.012*(1-.5*u),{id:id++,tint:BROWN})}
 return M.geometry()
}

// ---- Anh: a few big sculpted locks. They rise from a parting over his brow and roll to both sides, one comma falls on the forehead,
// the rest lie back over the crown in broad leaves whose tips stand up a little. Below that the head is clipped (painted on the skin).
const BLACK=[.0235,.0178,.0158]
export function curls(){
 const M=new Mesher(),S=ANH;let id=200
 M.cap(S,.010,az=>{const a=Math.abs(az);return a<46?54:a<75?lerp(54,62,(a-46)/29):lerp(60,68,ss(a,75,140))},BLACK)
 // from, over, to: [azimuth, angle from the top]. curl: how far the tip hooks to the left of its own way down.
 const leaf=([a0,p0],[a1,p1],[a2,p2],{w=.13,t=.050,d=.024,lift=.030,flip=0,curl=0,from=.46,start=.55})=>{
  const pts=over(S,dir(a0,p0),dir(a1,p1),dir(a2,p2),u=>d+lift*sin(PI*Math.min(1,u*1.04))+flip*u*u*u,26)
  const P=pts.map(q=>q.p.clone());pts.forEach((q,i)=>{const u=i/26,f=P[Math.min(26,i+1)].clone().sub(P[Math.max(0,i-1)]).normalize();q.p.addScaledVector(f.cross(q.n).normalize(),curl*(u*u*u-.35*sin(PI*u)))})
  M.lock(pts,taper(w,start,from,1.55),u=>t*(1-.45*u),{id:id++,tint:BLACK,bend:.12,ring:14})
 }
 const J=k=>r2(id,k)
 // low row, lying on the clipped sides and the back of the head
 for(let i=0;i<11;i++){const az=lerp(84,276,i/10),s=Math.sign(180-az)*Math.min(1,Math.abs(180-az)/40);leaf([az-s*16,36],[az-s*4,54],[az+s*10+J(1)*5,75+J(2)*3],{w:.140,t:.042,d:.014,lift:.016,flip:-.008,curl:J(3)*.022})}
 // middle row
 for(let i=0;i<10;i++){const az=lerp(70,290,i/9),s=Math.sign(180-az)*Math.min(1,Math.abs(180-az)/40);leaf([az-s*26,16],[az-s*8,34],[az+s*10+J(1)*6,57+J(2)*4],{w:.150,t:.050,d:.026,lift:.022,flip:.000,curl:J(3)*.028})}
 // front, away from the parting: to the right of the picture ...
 leaf([18,50],[62,26],[90,68],{w:.140,t:.048,d:.022,lift:.028,curl:-.020})
 leaf([17,54],[46,29],[68,76],{w:.146,t:.054,d:.024,lift:.034,flip:-.006,curl:.020})
 leaf([15,57],[31,30],[46,80],{w:.136,t:.056,d:.024,lift:.042,flip:-.010,curl:.030,from:.42})
 leaf([13,58],[20,32],[27,81],{w:.108,t:.050,d:.030,lift:.048,flip:-.014,curl:.034,from:.38})
 // ... and to the left, rolling down over the temple
 leaf([4,50],[-54,26],[-88,68],{w:.140,t:.048,d:.022,lift:.028,curl:.020})
 leaf([5,54],[-40,29],[-68,80],{w:.146,t:.054,d:.024,lift:.034,flip:-.010,curl:-.022})
 leaf([7,57],[-21,30],[-46,79],{w:.136,t:.056,d:.024,lift:.042,flip:-.010,curl:-.018,from:.42})
 leaf([9,58],[-6,32],[-25,71],{w:.116,t:.050,d:.030,lift:.046,flip:-.010,curl:-.024,from:.38})
 // top: broad leaves flowing back from the parting
 for(const [a0,p0,a1,p1,a2,p2,w,flip,curl] of [[20,38,60,12,116,38,.140,.012,.02],[0,38,-50,12,-114,40,.140,.012,-.02],[12,40,30,8,168,34,.140,.016,.02],[34,42,72,20,96,48,.130,.010,-.02],[-20,42,-58,20,-92,50,.130,.010,.02]])
  leaf([a0,p0],[a1,p1],[a2,p2],{w,t:.044,d:.034,lift:.026,flip,curl,from:.40})
 // and a few tousled ones coming forward over them, their tips standing up
 for(const [a0,p0,a1,p1,a2,p2,flip,curl,w] of [[158,40,120,14,-20,17,.085,.030,.120],[-168,42,-150,14,-58,24,.080,-.025,.120],[128,42,100,20,40,20,.075,-.030,.115],[-140,44,-118,24,-96,34,.055,.020,.115]])
  leaf([a0,p0],[a1,p1],[a2,p2],{w,t:.050,d:.030,lift:.030,flip,curl,from:.30})
 return M.geometry()
}
// The puffed hood behind his shoulders, let down a little so that it no longer shows as a second shoulder.
export function flattenHood(mesh){
 const P=mesh.geometry.attributes.position
 for(let i=0;i<P.count;i++){const z=P.getZ(i),k=ss(-z,.11,.21);if(k>0&&P.getY(i)>.66){P.setX(i,P.getX(i)*(1-.13*k));if(z<-.165)P.setZ(i,-.165+(z+.165)*.62)}}
 P.needsUpdate=true;mesh.geometry.computeVertexNormals()
}
