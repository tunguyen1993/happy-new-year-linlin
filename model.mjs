import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import fit from './measure.json' with {type:'json'};

const {sin,cos,sqrt,PI,atan2,abs,max,min}=Math;
const TAU=2*PI, clamp=x=>max(0,min(1,x)), V=(...xyz)=>new T.Vector3(...xyz), C=c=>new T.Color(c);
const mix=(a,b,t)=>C(a).lerp(C(b),clamp(t));
const cm=.01;
export function build(boy=false,ski=false){
 const figure=new T.Group();figure.name=boy?'Anh':'Em';
 const bones=[],rig={},parts=[],props=new Map();
 function bone(name,parent,x=0,y=0,z=0){
   const b=new T.Bone();b.name=name;b.position.set(x*cm,y*cm,z*cm);parent.add(b);bones.push(b);rig[name]=b;return b;
 }
 const hips=bone('Hips',figure,0,45.6),spine=bone('Spine',hips,0,5)
 const chest=bone('Chest',spine,0,17),neck=bone('Neck',chest,0,14),head=bone('Head',neck,0,4.5,1.1)
 const sides=[-1,1].map(s=>{
   const id=s===1?'L':'R';
   const thigh=bone('Thigh_'+id,hips,s*10.67),calf=bone('Shin_'+id,thigh,0,-20),foot=bone('Foot_'+id,calf,0,-19)
   const collar=bone('Clavicle_'+id,chest,s*8.22,13.55)
   const arm=bone('Arm_'+id,collar,s*9.48,.45),elbow=bone('Forearm_'+id,arm,0,-18),hand=bone('Hand_'+id,elbow,0,-17)
   const pole=bone('Grip_'+id,hand,-s*3.87,-5.65,1.08)
   bone('Sole_'+id,foot,0,-6.6,4.2)
   const digits=['Index','Middle','Ring','Little'].map((name,i)=>{
    const len=[5.66,6.16,5.62,4.68][i],finger=bone(name+'1_'+id,hand,.11,-6.24,(1.5-i)*2.48)
    const tip=bone(name+'2_'+id,finger,0,-len*.49,0)
    return {finger,tip,len}
   })
   const thumb=bone('Thumb1_'+id,hand,-s*2.1,-2.72,3.66),point=bone('Thumb2_'+id,thumb,-s*1.57,-2.25,.86)
   return {id,s,thigh,calf,foot,arm,elbow,hand,pole,digits,thumb,point}
 })
 bone('MouthSocket',head,0,9,24.2);bone('HatSocket',head,0,35,0)
 figure.updateMatrixWorld(true);
 function prop(name,parent){
   const obj={name,parent,geo:[]};props.set(name,obj);return obj;
 }
 let finish='Jacket';function add(target,g,color,blend){
   if(!g.index)g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i));
   for(const key of Object.keys(g.attributes))if(!['normal','position','uv'].includes(key))g.deleteAttribute(key);
   if(!g.userData.cm){g.computeBoundingSphere();const u=g.attributes.uv,k=g.boundingSphere.radius;for(let i=0;i<u.array.length;i++)u.array[i]*=k}
   if(!g.attributes.normal)g.computeVertexNormals();
   if(target===spine&&!blend&&finish!=='Jacket')blend=(x,y)=>y<10?[hips,clamp((10-y)/16)*.8]:[chest,clamp((y-10)/17)];
   if(target===spine&&!blend&&finish==='Jacket')blend=(x,y)=>[chest,clamp((y-10)/17)];
   g.clearGroups();
   const a=g.attributes.position,cols=[],indices=[],weights=[],idx=bones.indexOf(target),v=V();
   for(let i=0;i<a.count;i++){
     v.fromBufferAttribute(a,i);
     const col=typeof color==='function'?color(v.x,v.y,v.z):color;
     let paint=C(col)
     if(boy&&idx>=0){
       if(finish==='Jacket'){
         const upper=target===spine? v.y>24.66 : target.name.startsWith('Arm_')? v.y>-7.2||v.y<-23.5 : true
         paint=C(upper?'#14284a':'#105479').multiplyScalar(.12+.88*paint.g/C('#1c7a33').g)
       }
       if(finish==='Charcoal')paint.multiplyScalar(.55)
       if(finish==='Boot')paint=col==='#8a5536'?C(col):paint.multiplyScalar(.13)
       if(finish==='Alloy'&&target!==spine)paint.multiplyScalar(.3)
     }
     paint.toArray(cols,3*i);
     if(idx<0)continue;
     const [other,w]=blend?blend(v.x,v.y,v.z):[target,0],j=bones.indexOf(other),frac=clamp(w);
     indices.push(frac===1?0:idx,frac===0?0:j,0,0);weights.push(1-frac,frac,0,0);
   }
   g.setAttribute('color',new T.Float32BufferAttribute(cols,3));
   g.scale(cm,cm,cm);
   if(idx<0){if(target.name==='Scarf'||target.name==='Tail')g.translate(0,-.17,0);target.geo.push(g);return;}
   g.applyMatrix4(target.matrixWorld);
   g.setAttribute('skinIndex',new T.Uint16BufferAttribute(indices,4));
   g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
   g.userData.finish=finish;parts.push(g);
 }
 function oval(b,c,p,r,rot=[0,0,0],n=20,blend){
   const g=new T.SphereGeometry(1,n,Math.max(6,Math.floor(n*.62)));
   g.scale(...r).rotateX(rot[0]).rotateY(rot[1]).rotateZ(rot[2]).translate(...p);add(b,g,c,blend);
 }
 function box(b,c,p,r,edge=.45,rot=[0,0,0]){
   const g=new RoundedBoxGeometry(...r,1,edge);g.rotateX(rot[0]).rotateY(rot[1]).rotateZ(rot[2]).translate(...p);add(b,g,c);
 }
 function line(b,c,r,points,n=12){
   const path=new T.CatmullRomCurve3(points.map(p=>V(...p)));
   add(b,new T.TubeGeometry(path,n,r,8,false),c);
 }
 // Closed tube by default. The seam column is doubled so cloth and hair maps wrap without a smear.
 function grid(rows,cols,get,flip=false,open=false){
   const arr=[],idx=[],uv=[],w=cols+1,at=(i,j)=>V().fromArray(arr,(i*w+j)*3);
   for(let i=0;i<rows;i++)for(let j=0;j<w;j++){
     const c=open?j:j%cols;arr.push(...get(i,c,c*TAU/cols));
     if(i===rows-1||j===cols)continue;
     const a=i*w+j,b=a+1;idx.push(a,b,a+w,b,b+w,a+w);
   }
   let girth=0,len=0;
   for(let i=0;i<rows;i++)for(let j=0;j<cols;j++)girth+=at(i,j).distanceTo(at(i,j+1))/rows;
   const tiles=max(1,Math.round(girth/2));
   for(let i=0;i<rows;i++){
     if(i){let d=0;for(let j=0;j<cols;j+=4)d+=at(i,j).distanceTo(at(i-1,j));len+=d/Math.ceil(cols/4)/2}
     for(let j=0;j<w;j++)uv.push(j/cols*tiles,len);
   }
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(arr,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
   g.setIndex(flip?idx.reverse():idx);g.computeVertexNormals();
   const n=g.attributes.normal,p=V(),q=V();
   if(!open)for(let i=0;i<rows;i++){
     p.fromBufferAttribute(n,i*w).add(q.fromBufferAttribute(n,i*w+cols)).normalize();
     n.setXYZ(i*w,p.x,p.y,p.z);n.setXYZ(i*w+cols,p.x,p.y,p.z);
   }
   g.userData.cm=true;return g;
 }
 function loft(b,c,rings,blend,n=24){
   const pts=[[rings[0][0],.02,.02,rings[0][3],rings[0][4]],...rings,[rings.at(-1)[0],.02,.02,rings.at(-1)[3],rings.at(-1)[4]]];
   add(b,grid(pts.length,n,(i,j,a)=>{
     const [y,w,d=w,x=0,z=0]=pts[i];return [x+w*sin(a),y,z+d*cos(a)];
   }),c,blend);
 }
 const {jacket:leaf,skin,hair,bodyR:w,legR:r}=fit;
 const dark='#233049',rim='#121c34',mint='#a0f5bb',zip='#185747',fabric=mix(leaf,'#007b63',.32);
 const plum='#291e2c',slate=mix(fit.trouser,'#303a60',.45),cream='#fff7ed',metal='#a1b2c7',sole='#242a40';
 const cloth=(x,y,z)=>mix(fabric,leaf,.35+z*.03+y*.008);
 const expSq=(x,k)=>Math.exp(-((x/k)**2))
 function profile(points,y){
  const j=points.findIndex(p=>p[0]>=y)
  if(j<0)return points.at(-1).slice(1)
  if(j===0)return points[0].slice(1)
  const [a,b,c,d]=[points[Math.max(0,j-2)],points[j-1],points[j],points[Math.min(j+1,points.length-1)]],s=(y-b[0])/(c[0]-b[0])
  return b.slice(1).map((_,i)=>hermite(a[i+1],b[i+1],c[i+1],d[i+1],s))
 }
 function hermite(a,b,c,d,t){return b+.5*t*((c-a)+t*((2*a-5*b+4*c-d)+t*(3*(b-c)+d-a)))}
 const pantsTint='#707186'
 finish='Charcoal';oval(hips,(x,y,z)=>mix('#535158','#312f36',clamp((-y-1.86)/3.64)),[0,.47,0],[19.21,6.06,11.98])
 finish='Jacket';const jacketShape=[[-5,19.9,13.6],[-4,21.55,14.94],[-2,21.6,15.2],[2,21.2,15.2],[5,20.3,14.95],[8,20.9,15.6],[14,19.6,14.7],[23,20.6,15.9],[28,21.5,16.3],[31,21,15.8],[34,18.4,14.2],[36,14,12.8],[37,7,9.4]]
 const bodyBlend=(x,y)=>y<10?[hips,clamp((10-y)/16)*.80]:[chest,clamp((y-10)/17)]
 const jacketGeo=grid(104,120,(i,j,t)=>{
  const y=-5+i/103*42,[rx,rz]=profile(jacketShape,y),x=rx*sin(t),a=abs(x),side=abs(sin(t))
  // Fabric gathers at the waist, pulls from the armholes and sinks at every seam.
  const fold=.5*sin(y*1.05+1.9*sin(t*2+.5)+.7*cos(t*3))*expSq(y-5.5,6)*(.3+.7*side)
   +.42*sin(y*.72-a*.62+1.2)*expSq(y-16,7)*expSq(a-12.5,6.5)+.36*expSq(y-9.5-3.2*sin(t*2+.4),1.1)-.24*expSq(y-7.7-3.2*sin(t*2+.4),.75)
  const seam=-.34*expSq(y-24.66,.24)+.16*expSq(y-24.05,.4)-.3*expSq(y+2.5,.24)+.24*expSq(y+3.7,.9)
  const flare=.55*expSq(y+3,5)
  return [(rx+fold+seam+flare)*sin(t),y+.5*sin(3*t)*expSq(y-1,8)*side,(rz+fold*.8+seam+flare*.8)*cos(t)]
 })
 const leafTone=(y,k=1)=>mix('#1a7430','#218a3c',clamp((y+7)/36)).multiplyScalar(k)
 add(spine,jacketGeo,(x,y,z)=>leafTone(y,1-.42*expSq(y-35,5)-.2*expSq(y+5,1.8)-.3*expSq(abs(x)-18.6,2.2)*clamp((y-2)*.2)-.42*expSq(y-24.66,.3)-.38*expSq(y+2.5,.3)-.3*expSq(y-26,6)*clamp((-z-3)*.21)),bodyBlend)
 // Height of the chest surface, used by every applied panel, welt and seam.
 const front=(x,y)=>{const [rx,rz]=profile(jacketShape,y);return rz*sqrt(max(.02,1-(x/rx)**2))}
 function applied(path,half,rise,color,lift=0,edge=.45){
   const curve=new T.CatmullRomCurve3(path.map(([x,y])=>V(x,y,0))),n=max(14,path.length*9)
   add(spine,grid(n+2,14,(i,j,t)=>{
     const k=clamp((i-1)/(n-1)),p=curve.getPoint(k),d=curve.getTangent(k),cap=i===0||i===n+1?.02:1,h=(typeof half==='function'?half(k):half)*cap
     const c=Math.sign(cos(t))*abs(cos(t))**edge,x=p.x-d.y*h*c,y=p.y+d.x*h*c
     return [x,y,front(x,y)+lift+rise*cap*Math.sign(sin(t))*abs(sin(t))**.7]
   }),color)
 }
 loft(spine,zip,[[-5.6,19.9,13.4],[-4.9,20.9,14.6],[-4.4,21.3,14.8]],()=>[hips,.84])
 // A rolled padded hood, thicker at the back, with a recessed lining.
 oval(spine,'#125024',[0,37,2],[13.5,8.6,11.7]);oval(spine,(x,y,z)=>leafTone(16,1-.3*expSq(x,.5)-.25*expSq(y-19,3)),[0,28.11,-10],[22.41,11.84,14.69],undefined,34)
 const hoodSeam=[]
 for(let i=0;i<=15;i++){
   const a=(i/15-.5)*1.78
   hoodSeam.push([19*sin(a),23.61+3.02*sin(a)**2,-10-14.8*sqrt(1-((23.61+3.02*sin(a)**2-28.11)/11.84)**2-(19*sin(a)/22.41)**2)])
 }
 line(spine,'#14592a',.31,hoodSeam,28)

 add(spine,grid(17,84,(i,j,t)=>{
  const a=(i/16-.5)*PI*1.94,ft=max(cos(t),0),open=boy?1-.72*ft**1.5:1
  const outer=2.7*Math.sign(cos(a))*abs(cos(a))**.6*open,v=1-cos(t),tuck=.22*sin(t*9)*sin(a)
  return [(15.6+v*2.1+outer+tuck)*sin(t),34.6+4.7*open*Math.sign(sin(a))*abs(sin(a))**.8+1.1*v-2.3*cos(t)-(boy?2.6*ft**2:1.4*expSq(sin(t),.14)*ft),(14.7+v*(boy?4.15:2.51)+outer*.82+tuck)*cos(t)]
 }),(x,y,z)=>leafTone(y-8,1-.34*expSq(y-31.6+abs(x)*.12,.6)-.3*clamp((14-Math.hypot(x,z))*.4)))
 finish='Trim'
 const seamTone=boy?'#0c1a30':'#0f4a20',welt=boy?'#0d2238':'#125426'
 // Storm flap covers the zip, with a double row of stitching.
 finish='Jacket'
 applied([[0,-4.55],[0,8],[0,20],[0,boy?26:30.6]],2.35,.62,(x,y)=>leafTone(y,1.06-.35*expSq(abs(x)-2.35,.3)),.25,.3)
 finish='Trim'
 for(const q of [-1.72,1.72])line(spine,seamTone,.075,Array.from({length:12},(_,i)=>{const y=-4+i*(boy?2.7:3.1);return [q,y,front(q,y)+.93]}),40)
 for(const s of [-1,1]){
   const cz=boy?(s>0?'#4aaed6':'#e07427'):'#0b2f17',lz=boy?'#56b4dc':'#0b2f17',tab=boy?'#e07427':'#0f3b1c'
   applied([[s*6.7,14],[s*6.7,24]],1.02,.34,welt,.15,.3)
   applied([[s*6.7,14.5],[s*6.7,23.5]],boy?.4:.3,.3,cz,.4)
   applied([[s*13.6,-.4],[s*11.3,9.6]],1.12,.36,welt,.2,.3)
   applied([[s*13.5,.1],[s*11.42,9.1]],boy?.46:.32,.32,lz,.46)
   applied([[s*11.75,7.6],[s*11.2,10.2]],.52,.42,tab,.8,.4)
   if(!boy)applied([[s*6.7,21.6],[s*6.7,24.1]],.42,.4,tab,.66,.4)
   // Raglan and side seams.
   applied([[s*3,24.62],[s*9,24.62],[s*15.4,24.62]],.07,.08,seamTone,.02,1)
   applied([[s*3.1,3.2],[s*9.5,3.7],[s*15.8,2.7]],.07,.07,seamTone,.16,1)
 }
 finish='Alloy'
 for(const s of [-1,1])applied([[s*6.7,22.9],[s*6.7,23.7]],.3,.3,'#c9ced2',.92,.5)
 if(!boy){
   finish='Trim';box(spine,'#0d3a1b',[0,31.4,17.9],[1.25,4.6,.8],.3,[.16,0,0])
   finish='Alloy';box(spine,'#d2d6d8',[0,32.6,18.5],[1,1.15,.5],.2,[.16,0,0]);box(spine,'#c3c8cb',[0,30.4,18.75],[.62,2.5,.34],.16,[.1,0,0])
 }else{
   // Open collar: folded lapels, orange piping and one snap.
   for(const s of [-1,1]){
     const flap=[[13.4,36.4],[10.2,32.6],[6.2,28.7],[2.2,25.4]]
     finish='Jacket';applied(flap.map(([x,y])=>[s*x,y]),k=>1.5+1.9*sin(PI*clamp(.12+k*.8)),.55,(x,y)=>leafTone(20,1.05),1.95,.4)
     finish='Trim';applied(flap.map(([x,y],i)=>[s*(x-[2.3,2.3,2.25,1.55][i]),y+[.9,1.6,1.7,.75][i]]),.27,.3,'#e07427',2.35,1)
   }
   finish='Alloy';oval(spine,'#2b3648',[9.4,29.3,front(9.4,29.3)+2.4],[.95,.95,.45],[0,.45,0],16);oval(spine,'#8d99a8',[9.45,29.3,front(9.4,29.3)+2.7],[.5,.5,.3],[0,.45,0],12)
 }
 // Sculpted cheeks, a short chin, shallow eye wells, nose and smile.
 const faceProfile=boy?[
  [.5,.15,.12,14.6],[1.1,5.6,4.6,13.8],[2.7,10.4,9.6,11],[5.9,16,16.2,5.4],[10.5,20.6,21.4,1.9],[15.1,23,24,.3],[19.6,24.1,24.8,-.23],[24.7,24.8,25.1,-.42],[32.5,25.1,25,-.66],[42,23.4,21.9,-1.4],[49,16.6,16.4,-2.1],[53,8,7,-3.2],[54,.15,.15,-3.2]
 ]:[
  [.5,.15,.12,15],[1.1,6.2,4.6,14],[2.7,11,9.6,11],[5.9,16.6,16.4,5.5],[10.5,21.2,21.6,2],[15.1,23.3,24,.4],[19.6,23.7,24.9,-.2],[24.7,24.5,25.3,-.42],[32.5,24.9,25.1,-.66],[42,23,21.3,-1.7],[49,16,16,-2.3],[53,8,7,-3.2],[54,.15,.15,-3.2]
 ]
 const eyeR=boy?4.85:5.7,eyeT=boy?5.05:5.9,eyeB=boy?4.45:5.1,cy=boy?19.3:20.1,cx=boy?11.2:11.3
 const irisX=boy?3.85:4.5,irisY=boy?4.85:5.65,noseY=boy?12.6:13.9
 function faceZ(x,y){
  const [rw,rd,center]=profile(faceProfile,y),a=abs(x)
  const tip=(boy?.72:.55)*expSq(x,1.05)*expSq(y-noseY,.85)+.2*expSq(x,2.4)*expSq(y-noseY-1,3)
  const hollow=-.3*expSq(a-cx,6.6)*expSq(y-cy,6.4)+.12*expSq(a-cx,6.5)*expSq(y-cy-8.4,2.6)
  const cheek=(boy?.8:1.1)*expSq(a-13,7)*expSq(y-10.8,4.6)+.35*expSq(x,5)*expSq(y-3.4,1.9)
  const lip=-.16*expSq(x,5.6)*expSq(y-7.6,2.6)
  const u=clamp(a/rw)
  return center+Math.pow(max(0,1-u**2.16),.49)*rd+(tip+cheek+hollow+lip)*(1-u**8)
 }
 finish='Skin'
 const maskGeo=grid(66,108,(i,j,t)=>{
  const y=i<=51?.5+i*(34.8/51):35.3+(i-51)*(54-35.3)/14
  const [rx,rz,z]=profile(faceProfile,y)
  const a=(j-54)/54,b=abs(a),theta=Math.sign(a)*(b<.73?b*1.89:1.3797+(b-.73)*6.525528)
  const x=rx*sin(theta)
  return [x,y,cos(theta)>=0?faceZ(x,y):z+rz*cos(theta)]
 })
 add(head,maskGeo,(x,y,z)=>{
  const a=abs(x)
  const cheeks=expSq(a-14.6,4.2)*expSq(y-12,2.5)*(boy?.4:.62)
  const tone=mix(boy?'#ffbe8c':'#ffd2b8','#f4705f',clamp(cheeks+.36*expSq(x,.75)*expSq(y-noseY+.35,.6))*clamp((z-4)*.14))
  return tone.multiplyScalar(1-.1*clamp((y-30)*.12)-.04*expSq(a-cx,6)*expSq(y-cy-6,2)-.09*clamp((a-19.5)*.23)-.07*expSq(y-1.5,3))
 })
 const eyeShell=prop('Eyes',head),lips=prop('Mouth',head)
 // Tall, relaxed eyes. A heavy upper lid always covers the top of the iris.
 const lidTop=u=>eyeT*Math.pow(max(0,1-abs(u/eyeR)**2.35),.6)+.07*u
 const lidLow=u=>-eyeB*Math.pow(max(0,1-abs(u/eyeR)**2.1),.6)+.07*u
 function eyeDepth(x,y){
   const u=(abs(x)-cx)/eyeR,v=(y-cy)/(eyeT+.2)
   return faceZ(x,y)+.13+.5*Math.pow(max(0,1-u*u-v*v),.7)
 }
 function socket(s,u,v){
   u=max(-eyeR*.985,min(eyeR*.985,u));v=max(lidLow(u)+.06,min(lidTop(u)-.06,v))
   return [s*(cx+u),cy+v]
 }
 function patch(s,px,py,rx,ry,offset,paint,role,steps=6,seg=38){
   const raw=[],geo=grid(steps+1,seg,(i,j,t)=>{
      const r=(steps-i+.001)/steps
      let u=px+rx*r*sin(t),v=py+ry*r*cos(t)
      if(role==='white'){u=eyeR*r*sin(t);v=r*(cos(t)>0?lidTop(eyeR*sin(t)):lidLow(eyeR*sin(t)))}
      raw.push([u,v])
      const [x,y]=role==='white'?[s*(cx+u),cy+v]:socket(s,u,v)
      return [x,y,eyeDepth(x,y)+offset]
   },s>0)
   Object.assign(geo.userData,{part:role,raw,s,offset})
   add(eyeShell,geo,paint)
 }
 function ribbon(s,path,radius,color,part,flat=.7,lift=.12){
   const curve=new T.CatmullRomCurve3(path.map(([x,y])=>V(s*x,y,0))),n=part==='brow'?48:34
   const g=grid(n,9,(i,j,t)=>{
     const k=i/(n-1),p=curve.getPoint(k),d=curve.getTangent(k),r=radius(k)
     const x=p.x-d.y*r*cos(t),y=p.y+d.x*r*cos(t)
     return [x,y,(part==='brow'||part==='crease'?faceZ(x,y):eyeDepth(x,y))+lift+sin(t)*r*flat]
   })
   g.userData.part=part;add(eyeShell,g,color)
 }
 for(const s of [-1,1]){
  patch(s,0,0,0,0,0,(x,y)=>mix('#fffdfa','#a58b8d',clamp((y-cy-1.6)/eyeT*1.05)),'white',9,56)
  // Both irises sit slightly inward. Light collects in the lower half like the drawn eyes.
  const ix=boy?-.2:-.36,iy=boy?-.05:-.02
  patch(s,ix,iy,irisX,irisY,.07,(x,y)=>{
    const a=(x*s-cx-ix)/irisX,b=(y-cy-iy)/irisY,th=atan2(b,a),f=Math.hypot(a,b)
    // Dark upper half, warm lower half and a pale pool at the bottom.
    const c=mix('#1c1213',boy?'#54332a':'#5e3b31',clamp(.02-1.5*b))
    c.multiplyScalar(1+.07*sin(th*27)*clamp((f-.45)*3))
    c.lerp(C('#b57f74'),.72*clamp((1-Math.hypot(a/.62,(b+.62)/.27))*3.2))
    c.lerp(C('#120b0c'),clamp((1-Math.hypot(a/.5,(b-.08)/.46))*5))
    return c.lerp(C('#1a1011'),clamp((f-.86)*9))
  },'iris',16,64)
  const g=irisX/4.05
  for(const [x,y,rx,ry,c] of [[-1.05,2.35,1.4,1.7,'#ffffff'],[1.45,.55,.55,.66,'#ffffff'],[1.5,-2.9,.5,.36,'#f6d9cf']])
   patch(s,ix+x*s*g,iy+y*g,rx*g,ry*g,.2,c,'glint',4,20)
  // Upper lash: thin at the inner corner, full over the iris, then a short outward sweep.
  const arc=[];for(let i=0;i<=16;i++){const a=(-.93+1.86*i/16)*PI/2,u=eyeR*1.01*sin(a);arc.push([cx+u,cy+lidTop(min(eyeR*.998,max(-eyeR*.998,u)))])}
  if(!boy)arc.push([cx+eyeR+.95,cy+1.75])
  ribbon(s,arc,k=>min(1,k*9+.08)*(boy?min(1,(1-k)*9+.08):1)*(boy?.46:.66)*(.26+.98*Math.pow(sin(PI*clamp(.06+k*.82)),.8))*(k>.93?(1-k)/.07*.9+.1:1),'#1f1214','lash',.62,.16)
  ribbon(s,Array.from({length:9},(_,i)=>{const u=eyeR*(-.45+1.32*i/8);return [cx+u,cy+lidLow(u)-.03]}),k=>.02+.075*sin(PI*k),'#a8685c','lash',.6,.05)
  if(!boy)for(const [a,b,c] of [[[5.1,2.5],[6.1,2.95],[7.1,3.9]],[[4.5,3.7],[5.4,4.4],[6.15,5.4]]])
    ribbon(s,[a,b,c].map(([u,v])=>[cx+u,cy+v]),k=>.3*(1-k)+.03,'#1f1214','lash',.7,.2)
  // Soft fold of the upper eyelid.
  ribbon(s,Array.from({length:9},(_,i)=>{const u=eyeR*(-.66+1.42*i/8);return [cx+u,cy+lidTop(u*.95)+1.42]}),k=>.02+.085*sin(PI*k),boy?'#c98663':'#e6a48f','crease',.5,.03)
  ribbon(s,Array.from({length:17},(_,i)=>{const q=i/8-1;return [cx+q*eyeR,cy-1.1+1.5*q*q]}),k=>.14+.3*sin(PI*k)**.6,'#2a1719','closed',.8,-1.2)
  ribbon(s,boy?[[5.3,28.1],[8.4,29.5],[12.4,30],[15.6,29.3],[17.9,27.7]]:[[7,28.6],[9.4,29.5],[12.4,29.7],[15.2,28.9],[17,27.6]],
   k=>boy?1.42*sqrt(1-(1-min(1,k*8))**2)*Math.pow(1-k,.36)*(1-.2*k)+.02:.04+.36*sin(PI*Math.pow(k,.8))**.7,boy?'#1b1517':'#3b2524','brow',.3,.1)
  finish='Skin'
 }
 // An inset smile, with separate enamel and tongue. Shape controls are stored on the mesh.
 const mw=boy?5.3:5.6,mTop=boy?8.7:9.4,mDeep=boy?4.6:5
 const bow=q=>.55*q*q-.75*Math.pow(clamp((abs(q)-.72)/.28),2)
 const upper=q=>mTop+bow(q),lower=q=>upper(q)-mDeep*Math.pow(max(0,1-Math.pow(min(1,abs(q)),2.5)),.62)
 function mouthPatch(type,top,low,grow,z0,col,wide=1){
   // Plain columns from lower to upper lip, denser toward the corners.
   const g=grid(9,44,(i,j)=>{
     const q=sin((j/44-.5)*PI),e=grow*Math.pow(1-q**8,.5),lo=low(q)-e,hi=max(lo+.004,top(q)+e)
     const x=(mw*wide+grow)*q,y=lo+(hi-lo)*i/8
     return [x,y,faceZ(x,y)+z0]
   },false,true)
   g.userData.part=type;add(lips,g,col)
 }
 const roof=q=>upper(q)-1.15*Math.pow(max(0,1-abs(q)**4),.5)
 mouthPatch('edge',upper,lower,.2,.1,'#6b2f2b')
 mouthPatch('inside',upper,lower,-.05,.16,(x,y)=>mix('#b9534c','#7d2f2e',clamp((y-mTop+2.6)*.4)))
 mouthPatch('tongue',q=>max(lower(q*.8)+.16,lower(0)+.2+mDeep*.6*sqrt(max(0,1-q*q))),q=>lower(q*.8)+.14,0,.33,(x,y)=>mix('#ef8d80','#e27a6f',expSq(x,.45)*.4),.8)
 mouthPatch('teeth',q=>upper(q*.9)-.12,q=>roof(q*.9),-.05,.4,'#fff8ee')
 function faceShapes(mesh,parts,keys){
   const g=mesh.geometry,p=g.attributes.position
   g.morphTargetsRelative=true
   g.morphAttributes.position=keys.map(key=>{
    const arr=new Float32Array(p.count*3)
    let j=0
    for(const piece of parts)for(let i=0;i<piece.attributes.position.count;i++,j++){
     const role=piece.userData.part,x=p.getX(j)*100,y=p.getY(j)*100,z=p.getZ(j)*100
     let u=x,v=y,w=z
     if(mesh.name==='Eyes'){
       if(role==='closed'){ if(key==='Blink') w+=1.33 }else if(role==='brow'){
        if(key==='BrowUp'){v=y+1.57;w+=faceZ(u,v)-faceZ(x,y)}
        if(key==='Worry'){const e=(abs(x)-cx)/6;v=y+1-2.1*e;w+=faceZ(u,v)-faceZ(x,y)}
       }else if(role==='crease'){
        if(key==='Blink'){v=y-2.1;w+=faceZ(x,v)-faceZ(x,y)}
       }else{
        if(key==='Blink'){
          v=cy-1.1+1.5*((abs(x)-cx)/eyeR)**2+(y-cy)*.012
          w=faceZ(x,v)-.9
        }else if(role==='iris'||role==='glint'){
          // Slide behind the lids: re-clip the untrimmed disc inside the eye opening.
          const {raw,s,offset}=piece.userData,dx={LookLeft:1.1,LookRight:-1.1}[key]||0,dy={LookUp:.7,LookDown:-.9}[key]||0
          ;[u,v]=socket(s,raw[i][0]+dx*s,raw[i][1]+dy);w=eyeDepth(u,v)+offset
        }
       }
     }else{
       const q=x/mw,mid=(upper(q)+lower(max(-1,min(1,q))))/2
       if(key==='SoftSmile'){
         u=x*(boy?.92:.8);v=mTop-2+1.15*q*q+(y-mid)*.08
         w=faceZ(u,v)+(role==='edge'?.12:-.7)
       }
       if(key==='Joy'){
        u=x*1.06;v=mTop+(y-mTop)*1.1+.35*q*q;w=z+faceZ(u,v)-faceZ(x,y)
       }
       if(key==='Wail'){
         u=x*.92;v=mTop-.5-1.9*q*q+(y-upper(q))*.86+.28*sin(q*7);w=z+faceZ(u,v)-faceZ(x,y)
       }
       if(key==='Surprise'){
         u=x*.46;v=mTop-1.9+(y-mid)*.8;w=z+faceZ(u,v)-faceZ(x,y)
       }
     }
     arr[j*3]=(u-x)*cm;arr[j*3+1]=(v-y)*cm;arr[j*3+2]=(w-z)*cm
    }
    const attr=new T.BufferAttribute(arr,3);attr.name=key;return attr
   })
   mesh.updateMorphTargets()
 }
 // Hair is built from layered, pointed locks that ride on a smooth hair surface.
 // Surface sections: height, half width, front depth, back depth.
 finish='Hair'
 let hairNode=head
 const hairForm=boy?[[8,17,12,17.6],[14,22,19,22.4],[20,25.3,25,25],[30,26.6,26,26.4],[38,26.5,25.4,26.8],[44,26.2,24.4,26.2],[50,24.4,22.4,24.2],[55,20.2,19,20],[59,13.6,13.4,13.8],[62,5.5,5.5,5.5],[62.7,.1,.1,.1]]
  :[[-36,30,15,25.6],[-24,30.4,17,28],[-12,30,19,29.6],[0,29.4,21.5,30.4],[10,29.6,24.4,31.2],[20,29.8,26.6,32.2],[30,29.7,27.7,32.4],[36,29.2,27.6,31.6],[42,27.9,26,29.8],[48,25.1,22.8,26.4],[53,21.6,19,22.4],[57,16.2,14.4,16.8],[59.5,10.2,9.2,10.6],[60.6,5.4,5,5.6],[61,.1,.1,.1]]
 function onHair(deg,y,off=0){
   const a=deg*PI/180,[w,f,b]=profile(hairForm,y),c=cos(a),d=c>0?f:b,hi=profile(hairForm,y+1),lo=profile(hairForm,y-1)
   const slope=((hi[0]-lo[0])*sin(a)**2+(hi[c>0?1:2]-lo[c>0?1:2])*c*c)/2
   return V(w*sin(a),y,d*c).addScaledVector(V(sin(a)*d/w,-slope,c).normalize(),off)
 }
 // Hair is sculpted like clay: every lock is a tapered volume, all volumes melt into one mass
 // and only the tips separate. The mass is then meshed once, so there are no strips or cut roots.
 function clump(rows,width,depth,{tip=2.3,belly=.4,root=.55,line=.3,fine=boy?.4:.54}={}){
   const path=new T.CatmullRomCurve3(rows.map(r=>r.isVector3?r:onHair(...r)),false,'centripetal'),n=max(16,Math.round(path.getLength()/2.6)),nodes=[]
   for(let i=0;i<=n;i++){
     const k=i/n,c=path.getPoint(k),d=path.getTangent(k),o=V(c.x*.9,max(0,c.y-28)*.95,c.z+1).normalize()
     // Face away from the head where that is defined; carry the previous frame where a lock stands upright.
     const u=V().crossVectors(o,d),sure=clamp((u.length()-.3)/.45);u.normalize()
     if(i){const last=nodes[i-1].u.clone();last.addScaledVector(d,-last.dot(d)).normalize();if(u.dot(last)<0)u.negate();u.multiplyScalar(sure).addScaledVector(last,1.02-sure).normalize()}
     const v=V().crossVectors(d,u).normalize()
     const f=(root+(1-root)*sin(PI/2*clamp(k/belly)))*Math.pow(max(0,1-Math.pow(k,tip)),.8)
     nodes.push({c,d,u,v,w:max(fine,width*f),h:max(fine,depth*(.35+.65*f)*(k>.9?.4+6*(1-k):1))})
   }
   return {nodes,line,reach:max(width,depth)+2.5}
 }
 function sculpt(target,base,clumps,[x0,y0,z0,x1,y1,z1],cell,melt,hidden,paint){
   const nx=Math.ceil((x1-x0)/cell)+1,ny=Math.ceil((y1-y0)/cell)+1,nz=Math.ceil((z1-z0)/cell)+1,sx=1,sy=nx,sz=nx*ny
   const F=new Float32Array(nx*ny*nz)
   for(let j=0;j<ny;j++){const row=base(y0+j*cell);for(let k=0;k<nz;k++)for(let i=0;i<nx;i++)F[i+j*sy+k*sz]=row(x0+i*cell,z0+k*cell)}
   const p=V(),q=V(),a=V()
   for(const {nodes,line,reach} of clumps){
     const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9]
     for(const {c} of nodes)c.toArray().forEach((t,i)=>{lo[i]=min(lo[i],t-reach);hi[i]=max(hi[i],t+reach)})
     const range=(i,o,n)=>[max(0,Math.floor((lo[i]-o)/cell)),min(n-1,Math.ceil((hi[i]-o)/cell))]
     const [i0,i1]=range(0,x0,nx),[j0,j1]=range(1,y0,ny),[k0,k1]=range(2,z0,nz)
     for(let k=k0;k<=k1;k++)for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
       p.set(x0+i*cell,y0+j*cell,z0+k*cell)
       let best=1e9,bi=0,bt=0
       for(let m=0;m<nodes.length-1;m++){
         const A=nodes[m].c,B=nodes[m+1].c;a.subVectors(B,A);q.subVectors(p,A)
         const t=clamp(q.dot(a)/a.lengthSq()),d=q.addScaledVector(a,-t).lengthSq()
         if(d<best){best=d;bi=m;bt=t}
       }
       if(best>reach*reach)continue
       const A=nodes[bi],B=nodes[bi+1],L=(m,n)=>m+(n-m)*bt,w=L(A.w,B.w),h=L(A.h,B.h),e=min(w,h)
       q.copy(p).sub(a.copy(A.c).lerp(B.c,bt))
       const u=L(q.dot(A.u),q.dot(B.u)),v=L(q.dot(A.v),q.dot(B.v)),l=L(q.dot(A.d),q.dot(B.d))
       const r0=Math.hypot(u/w,v/h,l/e),r1=Math.hypot(u/w/w,v/h/h,l/e/e)
       let d=r1<1e-6?-e:r0*(r0-1)/r1
       if(line&&v>0){const g=(bi+bt)/(nodes.length-1),s=u/w;d+=line*sin(PI*g)*(expSq(s+.36,.13)+.8*expSq(s-.3,.12))}
       const at=i+j*sy+k*sz,f=F[at],m=max(melt-abs(f-d),0)/melt
       F[at]=min(f,d)-m*m*melt*.25
     }
   }
   // Surface nets with normals taken from the field itself.
   const val=(x,y,z)=>{
     x=max(0,min(nx-1.001,(x-x0)/cell));y=max(0,min(ny-1.001,(y-y0)/cell));z=max(0,min(nz-1.001,(z-z0)/cell))
     const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z),o=i+j*sy+k*sz,fx=x-i,fy=y-j,fz=z-k,m=(a,b,t)=>a+(b-a)*t
     return m(m(m(F[o],F[o+1],fx),m(F[o+sy],F[o+sy+1],fx),fy),m(m(F[o+sz],F[o+sz+1],fx),m(F[o+sy+sz],F[o+sy+sz+1],fx),fy),fz)
   }
   const ids=new Int32Array(F.length).fill(-1),pos=[],nor=[],col=[],tri=[],corner=[0,sx,sy,sx+sy,sz,sx+sz,sy+sz,sx+sy+sz]
   const edges=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]],skip=[]
   for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){
     const o=i+j*sy+k*sz;let inside=0;for(const c of corner)if(F[o+c]<0)inside++
     if(!inside||inside===8)continue
     let n=0,ax=0,ay=0,az=0
     for(const [a,b] of edges){
       const fa=F[o+corner[a]],fb=F[o+corner[b]];if(fa<0===fb<0)continue
       const t=fa/(fa-fb),A=[a&1,a>>1&1,a>>2],B=[b&1,b>>1&1,b>>2]
       ax+=A[0]+(B[0]-A[0])*t;ay+=A[1]+(B[1]-A[1])*t;az+=A[2]+(B[2]-A[2])*t;n++
     }
     let x=x0+(i+ax/n)*cell,y=y0+(j+ay/n)*cell,z=z0+(k+az/n)*cell
     const e=cell*.8,g=V(val(x+e,y,z)-val(x-e,y,z),val(x,y+e,z)-val(x,y-e,z),val(x,y,z+e)-val(x,y,z-e)).normalize()
     const d=max(-.4*cell,min(.4*cell,val(x,y,z)));x-=g.x*d;y-=g.y*d;z-=g.z*d
     ids[o]=pos.length/3;pos.push(x,y,z);nor.push(g.x,g.y,g.z);skip.push(hidden(x,y,z))
     // Shade the valleys from the depth of the field above them.
     const open=t=>clamp(val(x+g.x*t,y+g.y*t,z+g.z*t)/t),ao=.5*open(1.1)+.5*open(2.8)
     col.push(...paint(x,y,z,ao,g).toArray())
   }
   const quad=(a,b,c,d,flip)=>{if(min(a,b,c,d)<0||(skip[a]&&skip[b]&&skip[c]&&skip[d]))return;flip?tri.push(a,c,b,b,c,d):tri.push(a,b,c,b,d,c)}
   for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){
     const o=i+j*sy+k*sz,f=F[o]<0
     if(f!==F[o+sx]<0)quad(ids[o-sy-sz],ids[o-sz],ids[o-sy],ids[o],!f)
     if(f!==F[o+sy]<0)quad(ids[o-sx-sz],ids[o-sz],ids[o-sx],ids[o],f)
     if(f!==F[o+sz]<0)quad(ids[o-sx-sy],ids[o-sy],ids[o-sx],ids[o],!f)
   }
   // Drop vertices that only served hidden faces under the skin.
   const map=new Int32Array(pos.length/3).fill(-1),P=[],N=[],K=[]
   for(let i=0;i<tri.length;i++){const v=tri[i];if(map[v]<0){map[v]=P.length/3;for(const [from,to] of [[pos,P],[nor,N],[col,K]])to.push(from[v*3],from[v*3+1],from[v*3+2])}tri[i]=map[v]}
   // Relax the normals so long surfaces read as one brush stroke.
   for(let pass=0;pass<2;pass++){
     const M=Float32Array.from(N)
     for(let i=0;i<tri.length;i+=3)for(let e=0;e<3;e++){const a=tri[i+e]*3,b=tri[i+(e+1)%3]*3;for(let c=0;c<3;c++){M[a+c]+=N[b+c]*.5;M[b+c]+=N[a+c]*.5}}
     for(let i=0;i<M.length;i+=3){const l=Math.hypot(M[i],M[i+1],M[i+2])||1;N[i]=M[i]/l;N[i+1]=M[i+1]/l;N[i+2]=M[i+2]/l}
   }
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(P.length/3*2),2));g.setIndex(tri);g.userData.cm=true
   add(target,g,'#ffffff');g.setAttribute('color',new T.Float32BufferAttribute(K,3))
 }
 // Distance to the smooth hair form, one height at a time.
 // Sections are resampled and blurred once, which removes shading bands and keeps lookups cheap.
 const formTop=hairForm.at(-1)[0],form0=hairForm[0][0]-4,formTable=[]
 for(let y=form0;y<=formTop;y+=.5)formTable.push(profile(hairForm,y))
 for(let pass=0;pass<3;pass++){const old=formTable.map(r=>[...r]);for(let i=2;i<old.length-12;i++)formTable[i]=[0,1,2].map(c=>(old[i-2][c]+old[i-1][c]+old[i][c]+old[i+1][c]+old[i+2][c])/5)}
 const formAt=y=>{const t=max(0,min(formTable.length-1.001,(y-form0)*2)),i=Math.floor(t);return formTable[i].map((v,c)=>v+(formTable[i+1][c]-v)*(t-i))}
 const formRow=(y,shrink=0)=>{
   const [w,f,b]=formAt(y),[w2,f2]=formAt(y+.5),[w1,f1]=formAt(y-.5),k=max(.25,1/Math.hypot(1,max(abs(w2-w1),abs(f2-f1))))
   return (x,z)=>{const r=Math.hypot(x/w,z/(z>0?f:b)),n=r<1e-4?w:Math.hypot(x,z)/r;return max((r-1)*n*k+shrink,y-formTop+shrink)}
 }
 const inSkull=(x,y,z)=>{const [w,d,c]=profile(faceProfile,max(.6,min(53.5,y)));return y>1&&y<53&&Math.hypot(x/(w-1.4),(z-c)/(d-1.6))<1}
 // Ears are one soft volume: a cupped shell, a rolled rim, an inner fold and a lobe.
 finish='Skin'
 for(const s of [-1,1]){
   const e=boy?1:.76,ex=boy?24.3:23,ey=boy?17.2:16.8,at=(a,b,c)=>V(s*(ex+a*e),ey+b*e,c*e)
   const rim=(pts,w)=>clump(pts.map(p=>at(...p)),w*e,w*e,{root:1,belly:.01,tip:14,line:0})
   sculpt(head,y=>(x,z)=>{
     const a=(s*x-ex-2.1*e)/(3.5*e),b=(y-ey-.4*e)/(5.9*e),c=(z+.9*e+.35*(s*x-ex))/(1.55*e),r=Math.hypot(a,b,c)
     const cup=Math.hypot((s*x-ex-2.3*e)/(2.1*e),(y-ey-.2*e)/(3.6*e),(z-1.5*e)/(1.5*e))
     return max((r-1)*1.5*e,(1-cup)*1.4*e)
   },[rim([[-.6,4.4,.7],[1,6.3,.5],[3.4,6.1,.4],[5.3,3.6,.3],[5.4,.4,.2],[4.1,-2.7,.3],[2.3,-4.9,.5],[.3,-5.1,.6]],.95),
      rim([[3.6,3.2,.4],[3.7,.6,.5],[2.5,-1.7,.6],[1.2,-2.4,.7]],.62),rim([[-.2,1.2,1],[.2,-.6,1.2],[-.3,-1.9,1]],.7),rim([[.5,-4.6,.4],[1.7,-5.2,.4]],1.35)],
   [s>0?ex-3:-ex-9,ey-9,-6,s>0?ex+9:-ex+3,ey+9,6],boy?.34:.3,.6,x=>s*x<ex-2.2,(x,y,z,ao)=>mix(boy?'#e08a5e':'#f59a80',boy?'#fab684':'#ffc9ab',clamp(ao*1.5-.25)))
 }
 finish='Hair'
 if(!boy)oval(head,'#1d1415',[0,28.5,-8.4],[27,22,21.8],undefined,30)
 if(boy){
   const frames=prop('Frames',head)
   // Slim panto frame: flat rims, keyhole bridge, small rivets.
   const lensZ=x=>27.6-.0125*x*x,rimAt=(s,t,g)=>{
     const c=cos(t),k=sin(t),x=s*(11.7+(8.7+g)*Math.sign(k)*abs(k)**(c>0?.84:.98)),y=19.3+(c>0?6.9+g:7.7+g)*Math.sign(c)*abs(c)**(c>0?.74:1)+.4*k
     return [x,y,lensZ(x)]
   }
   const tort=(x,y)=>mix('#3a1f1b','#6b3b2a',.5*expSq(sin(x*.9+y*.6),.5))
   for(const s of [-1,1]){
    add(frames,grid(9,72,(i,j,t)=>{
      const a=TAU*i/8,[x,y,z]=rimAt(s,t,.62*Math.sign(cos(a))*abs(cos(a))**.6)
      return [x,y,z+.55*Math.sign(sin(a))*abs(sin(a))**.6]
    }),tort)
    line(frames,'#432420',.56,[[s*20.9,23.1,22],[s*22.9,23.4,19.6],[s*24.9,23.4,13],[s*25.6,23,5],[s*25.2,22.4,.6],[s*24.4,21.6,-1]],30)
    box(frames,'#46261f',[s*20.95,23.05,22.1],[1.8,1.9,1.5],.35,[0,s*.5,0])
    box(frames,'#e2c9a6',[s*19.8,23.5,23.45],[1.05,.34,.3],.12,[0,s*.42,s*.1])
   }
   line(frames,'#432420',.6,[[-3.2,21,27.5],[-2.1,22.5,28],[0,23,28.3],[2.1,22.5,28],[3.2,21,27.5]],24)
   // Tapered sides: a close skin fade that sharpens at the temples.
   const edge=a=>{const d=abs(a)*180/PI,q=(x)=>x*x*(3-2*x);return d<44?42.6+.9*cos(a*4):d<60?43-21.5*q((d-44)/16):d<84?21.5+3.2*q((d-60)/24):d<112?24.7-4.5*q((d-84)/28):20.2-10.8*q(clamp((d-112)/36))}
   add(head,grid(30,120,(i,j,t)=>{
     const a=t>PI?t-TAU:t,k=i/29,lo=edge(a),y=lo+(50-lo)*k,[rw,rd,zc]=profile(faceProfile,y),off=.08+.85*clamp(k*2.4)
     const x=rw*sin(a),z=cos(a)>=0?faceZ(x,y):zc+rd*cos(a)
     return [x+off*sin(a),y,z+off*cos(a)]
   }),(x,y,z)=>{
     const temple=clamp((z-6)*.12),fade=clamp((y-15-temple*4)/19)
     return mix('#8b6e5c','#151210',Math.pow(fade,.5))
   })
   const crown=prop('Crown',head),P=(...rows)=>rows.map(r=>V(...r)),L=[]
   const curl=(rows,w,h=3.1,o={})=>L.push(clump(rows,w,h,{root:.6,belly:.45,tip:2,line:.26,...o}))
   // Short fringe points fall forward and flick to one side.
   for(const [a,y,sw,w] of [[51,45,-8,4],[36,43.6,-13,4.5],[20,42,-15,4.8],[4,43.2,-12,4.3],[-11,40.8,-16,4.9],[-27,42.2,-12,4.3],[-41,40,-15,4.6],[-57,39.4,-11,4.2]])
     curl([[a,54,-3],[a-1,50,.5],[a+sw*.3,46.2,1.7],[a+sw*.8,y+.9,1.5],[a+sw*1.35,y,2.9]],w,2.2,{tip:1.5,belly:.38,line:0})
   // Broad waves part from the crown: one rolls forward, the others fall to either side.
   curl([[24,60,-3],[12,57.2,.9],[0,53,2.5],[-10,48.6,2.5],[-22,47.4,4.2]],6.2,2.7,{tip:1.5,line:.34})
   curl([[-12,60,-3],[-29,56.4,.8],[-45,51.4,2],[-58,46.8,2],[-71,46,4.2]],6,2.6,{tip:1.5,line:.34})
   curl([[47,59,-3],[43,55.6,.8],[36,51.4,2.1],[27,47.6,2.2],[16,46.4,3.9]],5.6,2.5,{tip:1.5,line:.34})
   curl([[56,58,-3],[62,54.2,.6],[66,49.2,1.6],[71,44,1.6],[78,40.4,3.4]],5.6,2.5,{tip:1.5,line:.34})
   // Flicked tips: each one runs along the crown, then curls up like a flame.
   const crownY=(x,z)=>{let y=60;for(;y>40;y-=.25){const [w,f,b]=formAt(y);if(Math.hypot(x/w,z/(z>0?f:b))<=1)break}return y}
   for(const [x,z,dx,dz,rise,w] of [
    [9,9,-16,2,5.2,4.6],[-5,10,-14,1,4.4,4.3],[13,2,-15,-1,6,4.8],[-4,2,-15,-2,4.8,4.4],
    [6,6,14,-1,5.4,4.5],[13,3,12,-3,4.2,4.1],[10,-8,-15,-4,5.2,4.6],[-6,-7,-14,-5,4.4,4.2],[7,-6,14,-6,4.8,4.3],[4,-13,-8,-10,4,4.2]]){
     const at=(k,up)=>{const px=x+dx*k,pz=z+dz*k;return V(px,crownY(px,pz)+up,pz)}
     const e=at(.86,0).y;curl([at(-.3,-2.8),at(.08,.3),at(.4,1.1+rise*.12),V(x+dx*.7,at(.7,0).y+1+rise*.36,z+dz*.7),V(x+dx*.92,e+.8+rise*.86,z+dz*.92),V(x+dx*.99,e+.7+rise*1.5,z+dz)],w*1.22,3.4,{tip:1.45,root:.6,belly:.36,line:.3})
   }
   for(const s of [-1,1])for(const [a,y,e] of [[66,47.5,37.5],[82,47,34.6],[98,46.6,33.4],[113,46.4,31.6]])
     curl([[s*a,y,-1.8],[s*(a+1),y-4,.1],[s*(a+2),(y+e)/2-.8,.8],[s*(a+6),e,2.5]],4.3,2.5)
   // Back: a smooth cap with a jagged edge that drops to a point at the nape.
   for(let i=0;i<9;i++){const a=124+i*14,b=i-4,m=1-abs(b)/4;curl([[a,45,-2],[a-b*.4,38,-.3],[a-b*.8,32.5,.2],[a-b*1.3+(i%2?2:-2),28.4-6.4*m+(i%2)*1.6,1]],5.1,2.5,{line:.18})}
   for(const s of [-1,1])for(const [a,y,da,e,w] of [[62,58,30,46.5,5.6],[92,57.5,28,46,5.6],[126,57.5,24,45.5,5.4]])
     curl([[s*(a-6),y+2,-3],[s*a,y-2.4,.2],[s*(a+da*.45),y-6.4,1.4],[s*(a+da*.85),e+1,1.5],[s*(a+da*1.1),e-1,3]],w,2.5,{tip:1.5,line:.34})
   for(const [a,e] of [[122,38],[143,35],[164,37],[185,34],[206,36.5],[227,37]])curl([[a+17,58,-3.2],[a+12,53.5,-.6],[a+5,47.8,0],[a-2,42,.2],[a-9,e,1.3]],5.8,2.4,{line:.3,tip:1.8})
   const mass=y=>{const row=formRow(y,.1);return (x,z)=>{
     const d=abs(atan2(x,z))*180/PI,q=t=>{t=clamp(t);return t*t*(3-2*t)},low=44.3-4.9*q((d-48)/20)-8.6*q((d-95)/60)
     return max(row(x,z),(low-y)*.8)
   }}
   sculpt(crown,mass,L,[-36,18,-36,36,70,34],.52,.62,inSkull,(x,y,z,ao,g)=>{
     const c=mix('#0c0b0a','#2e2b28',.1+.9*ao),sheen=expSq(y-50-3*sin(atan2(x,z)*4),2.4)*clamp((ao-.6)*3)*clamp(sin(x*.9+z*.6)*1.4)
     return c.lerp(C('#76716a'),.26*sheen)
   })
   hairNode=head
   const scarf=prop('Scarf',chest)

   // Wide woven stripes run across the length of the scarf.
   const stripe=q=>{const c=((q%1)+1)%1;return mix('#d9601a','#f3ddb0',clamp((c-.54)*34)*clamp((.985-c)*34))}
   const wool=turn=>(x,y,z)=>stripe(atan2(x,z)*2.55/PI*1.5+turn+(y-34)*.045).multiplyScalar(1-.3*expSq(y-30.6-turn*3,1.2)+.03*sin(y*6))
   for(let k=0;k<2;k++){
     add(scarf,grid(25,150,(i,j,t)=>{
      const a=i/24*TAU,ft=max(0,cos(t))**1.6,pleat=.26*sin(3*a+t*2+k)+.16*sin(5*a-t*3)
      const v=(1.75+pleat)*Math.sign(cos(a))*abs(cos(a))**.8,h=(k?3.1:3.5)*(1-.12*ft)
      return [(15.1+k*.2+v)*sin(t),(k?37.2:34.8)-(k?2.4:4.4)*ft+(k?-1.7:1.5)*sin(t)*ft+h*sin(a)+.3*cos(t*4),(k?14.6:15.3)*cos(t)+v*cos(t)+ft*(k?.9:1.5)]
     }),wool(k*.45))
   }
   // The crossed end is tucked down into the open collar.
   add(scarf,grid(22,30,(i,j,t)=>{
     const k=i/21,y=25.2+9.3*k,w=.2+(k<.55?8.2*k:4.51+(k-.55)*17),x=w*Math.sign(sin(t))*abs(sin(t))**.7
     return [x,y+.35*sin(x*.9),front(x,min(y,33))+.85+.4*cos(t)*sin(PI*clamp(k*.9+.08))**.5+.22*sin(x*1.6+y*.5)]
   }),(x,y,z)=>stripe(.18+(y-25)*.062+x*.03).multiplyScalar(.8+.2*clamp((y-25)*.25)))
   const tail=prop('Tail',chest)
   add(tail,grid(76,26,(i,j,t)=>{
    const k=i/75
    return [-8-31*k+sin(t)*.46,36-10*k+2.86*sin(k*5)+5.32*sin(t),-16.41-8*k-2*cos(6*k)+cos(t)*1.1+.63*sin(2*t+6*k)]
   }),(x,y,z)=>stripe((-x-8)*.098+.05))
   for(let i=-4;i<=4;i++)line(tail,'#d9601a',.37,[[-38,23.48+i,-26.14],[-40.4,22.18+i,-26.29],[-43.1,21.2+i*1.1,-27.2]])
 }else{
  const longHair=prop('LongHair',head)
  // The face sits in an opening cut through the front of the mass.
  const soft=(a,b,k)=>{const m=max(k-abs(a-b),0)/k;return max(a,b)+m*m*k*.25}
  const mass=y=>{const row=formRow(y,.55);return (x,z)=>{
    const hole=min(max(abs(x)-(22.3-.36*max(0,y-26)),y-43.5,-4-1.1*max(0,5-y)-z),max(y-23.5-.75*max(0,z+3),-3-z)),hem=4-19*clamp((-z-1)/13)-y
    return soft(soft(row(x,z),-hole,2),hem,3)
  }}
  const L=[]
  // Bangs: six broad clumps sweeping from a soft part, then two falling to the other side.
  for(const [rows,w] of [
   [[[8,57,-4.2],[-20,50,-.95],[-38,41,.5],[-48,32,.5],[-51,25,.3]],5.4],
   [[[9,57,-4.2],[-11,50,-.95],[-26,41.5,.8],[-35,34,.8],[-43,27.4,.6]],4.9],
   [[[10,57,-4.2],[-3,50,-.95],[-14,41.5,1.1],[-22,33.5,1],[-31.5,25.6,.9]],4.9],
   [[[11,57,-4.2],[4,49.5,-.95],[-3,41.5,1.2],[-9.5,33.8,1.2],[-20,25.8,1]],4.7],
   [[[12,57,-4.2],[10,49.5,-.95],[5.5,42,1.1],[-.5,34.6,1.2],[-9,27.2,1]],4.3],
   [[[13,57,-4.2],[16,49.5,-.95],[14,43,.9],[8.5,36.4,1.1],[1,30.2,.9]],3.7],
   [[[15,57,-4.2],[23,50,-.95],[28.5,42.5,.8],[32.5,35.5,1],[35,28.5,.7]],4],
   [[[16,57,-4.2],[30,50.5,-.95],[38.5,42.5,.7],[43,34,.9],[44.5,26,.7]],4.2]])L.push(clump(rows,w,2.7,{belly:.55,root:.4,tip:2.1,line:.38}))
  for(const s of [-1,1]){
    // A slim lock frames each cheek, the ear stays visible and the rest is tucked behind it.
    L.push(clump([[s*24,57,-4.2],[s*38,46.5,-.2],[s*46.5,35.5,.8],[s*48.5,24.5,1],[s*47,13.5,.9],[s*42.5,4.5,.8],[s*36.5,-2.4-s*.6,1]],3.9,2.4,{tip:2.6,line:.35}))
    L.push(clump([[s*46,57,-4.2],[s*60,46,-.2],[s*68,36.5,.4],[s*70,28.5,.3],[s*66,22.5,.2]],3.8,2.2,{tip:2.4,line:.3}))
    // Two soft locks close the side: they fall from the temple in front of the ear and over it, down to the shoulder.
    L.push(clump([[s*56,57,-4.2],[s*69,46.5,-.2],[s*77,35.5,.7],[s*80,24.5,.9],[s*80,13.5,.9],[s*77,3.5,1],[s*71,-7-s,1.5]],4.6,2.5,{tip:2.5,line:.35}))
    L.push(clump([[s*66,57,-4.2],[s*83,45.5,-.1],[s*91,34,1.2],[s*94,23,2],[s*94,12,2],[s*92,0,1.8],[s*88,-12+s,2.4]],5.2,2.6,{tip:2.6,line:.35}))
    L.push(clump([[s*60,57,-4.2],[s*80,44,-.4],[s*95,32,.1],[s*103,20,.2],[s*105,5,.5],[s*102,-7,1.4],[s*96,-16-s,3]],5.2,2.9,{tip:2.8,line:.35}))
    L.push(clump([[s*98,46,-3],[s*108,31,-.2],[s*113,15,.2],[s*113,0,.7],[s*116,-11,2],[s*113,-21,4.4],[s*106,-28,7.6]],5.6,3,{tip:2.6,line:.35}))
    L.push(clump([[s*104,24,-1.8],[s*110,10,.2],[s*110,-3,1.3],[s*113,-13,3.6],[s*112,-22,7.4],[s*105,-29.5,11.6]],3.1,2.1,{line:0,tip:2}))
  }
  // Back: broad panels that only part near the ends, with uneven swinging tips.
  for(const [a,bend,end,w,o] of [[106,3,-22,7,3.4],[127,-4,-29,7.6,2.2],[147,4,-25,6.6,1.6],[166,-3,-32,7.8,1.6],[188,3,-27.5,7,1.4],[208,-4,-31.5,7.4,1.8],[230,4,-26,7.4,2.4],[252,-3,-24,6.6,3.6]]){const c=(a-180)*.05
    L.push(clump([[a,47,-3.6],[a+c,32,-1],[a+c+bend*.4,15,-.4],[a+c*1.5+bend,-1,0],[a+c*2.4-bend*.5,-14,.8],[a+c*3.6-bend*2.4,end,o]],w,3.2,{tip:2.7,belly:.5,line:.2}))}
  for(const [a,bend,end] of [[117,5,-25],[138,-5,-31],[157,5,-34],[177,-5,-34.5],[198,5,-33.5],[219,-5,-30],[241,5,-27]])
    L.push(clump([[a,14,-2.4],[a,0,-1.6],[a+bend,-14,-.9],[a+bend*-.8,end,.4]],4.6,2.4,{line:0,tip:2.4}))
  sculpt(longHair,mass,L,[-43,-39,-40,43,64,32],ski?2.6:.68,.9,inSkull,(x,y,z,ao,g)=>{
    const a=atan2(x,z),c=mix('#120d0c','#372b28',.1+.9*ao)
    const band=expSq(y-46-.7*sin(a*11+1),1.7)*clamp(1.3*sin(a*8.3+.6)+.7)*clamp((ao-.5)*3)
    return c.lerp(C('#8a7770'),.26*band).multiplyScalar(.93+.1*clamp((y+20)/60))
  })
  hairNode=prop('ShortHair',head)
 // Chin-length bob from the same sculpted clumps.
 const bobs=[]
 for(let i=0;i<8;i++){const a=92+i*25.2;bobs.push(clump([[a,34,-3],[a,20,-1.6],[a+3*sin(i*2),9,-.6],[a+7*sin(i*1.7),1-2.5*(i%2),2.6]],6.6,3,{tip:3}))}
 for(const s of [-1,1])for(const [rows,w] of [
  [[[s*40,42,-2],[s*49,32,-.4],[s*51.5,21,.2],[s*50,11,.3],[s*45,3,.7]],4],
  [[[s*62,38,-2],[s*68,25,-.6],[s*71,12,0],[s*68,2,.8],[s*61,-3,1.8]],5],
  [[[s*82,34,-2],[s*88,19,-.4],[s*92,7,.8],[s*100,.5,5]],5.2]])bobs.push(clump(rows,w,2.6,{tip:3}))
 for(const [rows,w] of [[[[8,46,-2],[-12,40,-.4],[-29,33.5,.2],[-43,26,.2]],4.8],[[[10,46,-2],[-2,39.6,-.2],[-15,33.4,.4],[-26,27,.3]],4.6],[[[12,46,-2],[7,39.4,0],[-1,33.6,.5],[-9,28.4,.4]],4.2],[[[16,46,-2],[30,39.6,-.4],[40,32.4,.2],[46,26,.2]],4.4]])bobs.push(clump(rows,w,2.2,{tip:3}))
 sculpt(hairNode,y=>{const row=formRow(y,2);return (x,z)=>max(row(x,z),-max(abs(x)-22,y-41,-4-z),7-y,y-45)},bobs,[-39,-8,-38,39,50,31],ski?.62:2.6,1,(x,y,z)=>inSkull(x,y,z)||y>43,(x,y,z,ao)=>mix('#120d0c','#372b28',.1+.9*ao))
 const helmet=prop('Helmet',head),H=fit.headR+3.6
 const rubber=prop('Rubber',head);const shell=(k,t,offset=0)=>{
   const start=-.43+.59*max(0,cos(t))**1.6,a=start+(PI/2-start)*k
   return [(H+offset)*cos(a)*sin(t),31+(H*.95+offset)*sin(a),(H+offset)*cos(a)*cos(t)-1.2]
 }
 add(helmet,grid(37,72,(i,j,t)=>shell(i/36,t)),(x,y,z)=>mix('#48505e','#aeb9ce',(y-22)/38).multiplyScalar(.95+.25*expSq(x+8,10)))
 add(rubber,grid(4,72,(i,j,t)=>shell(-.038+.013*i,t,.29)),'#32303a')
 add(rubber,grid(11,72,(i,j,t)=>{const y=34+i*.98,d=sqrt(1-((y-31)/(H*.95))**2);return [(H+1.13)*d*sin(t),y,(H+1.13)*d*cos(t)-1.2]}),(x,y)=>mix('#1f2030','#4a4d61',.43+.36*expSq(y-42,.36)+.42*expSq(y-35.3,.33)))
 for(const s of [-1,1]){
   oval(rubber,rim,[s*27.4,20.8,-1],[4.9,9.9,10.25])
   oval(rubber,'#555261',[s*29,21.44,-1],[3.55,8.41,8.79])
   oval(rubber,'#353143',[s*31.22,21.22,-1],[1.89,6.7,6.79])
   oval(rubber,'#9a9aa7',[s*32.48,22.41,-.6],[.81,1.6,1.68])
   for(const i of [0,1]){
    const curve=[]
    for(let j=0;j<=6;j++){
      const x=8+i*5+j*.32,z=14-j*1.58
      curve.push([s*x,30.93+H*.95*sqrt(1-(x*x+(z+1.2)**2)/H**2),z])
    }
    line(helmet,'#535366',.57,curve)
   }
   box(helmet,'#20202a',[s*31.33,38.33,10.5],[3.53,10.96,4.46],1.34,[0,s*-.41,.18*s])
 }
 const lensZ=(x,y)=>35.17-x*x*.018-(y-41.75)**2*.023
 function rimPoint(scale,t,depth){
   const x=25.54*Math.sign(sin(t))*abs(sin(t))**.62*scale,v=Math.sign(cos(t))*abs(cos(t))**.55
   const y=43.56+10.58*scale*v-1.62*(x/25.5)**2+6.75*max(0,-v)*expSq(x,4.85)*scale
   return [x,y,lensZ(x,y)+depth]
 }
 const gasket=[[1.03,-8.45],[1.09,-7],[1.106,-4.1],[1.098,-2.25],[1.071,-1],[1.047,-.47],[.997,.36],[.942,.59],[.909,.45],[.888,.3]]
 add(rubber,grid(gasket.length,124,(i,j,t)=>rimPoint(gasket[i][0],t,gasket[i][1]),true),(x,y,z)=>{
  const k=z-lensZ(x,y)
  return mix('#191625','#63596d',expSq(k+.61,.74)*.86+.05)
 })
 const lens=prop('AuroraLens',head)
 add(lens,grid(38,152,(i,j,t)=>rimPoint(.892*(37.002-i)/37,t,.49),true),(x,y)=>{
   const h=(x+23)/46
   const clear=h<.5?mix('#f184c0','#7865fc',h*2):mix('#7865fc','#32e1fd',(h-.5)*2)
   const base=mix('#372451',clear,.36+.51*clamp((y-36)/11)+.15*sin(x*.45+y*.12))
   const fade=clamp((y-38)/8+.2)
   const shine=.48*expSq(x-.43*y+32,1.96)+.29*expSq(x-.43*y+29,1)+.71*expSq(x-.43*y+6,3.4)+.22*expSq(x-.43*y+12,.96)
   return mix(base,'#fff5f3',fade*shine*.21+.08*expSq(y-48.3-.13*x,1.57))
 })

 }
 for(const {s,id,arm,elbow,hand,pole,thigh,calf,foot,digits,thumb,point} of sides){
   // Cloth creases wrap around the flexed joints. A broad transition keeps the limbs full on the outside of the bend.
   finish="Jacket";function sleeve(x,y,z){
     const seam=expSq(y+8.12-.24*z,.36)*.39+clamp((-s*x-3.6)*.18)*.36
     return leafTone(16,1.02).multiplyScalar(1-seam*.55-.3*expSq(y+33,1.1)-.16*expSq(y+17,1.6)-(boy?.35*expSq(y+7.2,.28)+.35*expSq(y+23.5,.28):0))
   }
   const sleeveProfile=[[-34.7,6.16],[-32,7.39],[-30,7.8],[-27,7.4],[-23,7.68],[-20,7.72],[-17,7.7],[-14,7.94],[-9,8.1],[-4,8.15],[1.6,7.45],[4.5,5.9],[6.3,3.64],[7,.1]]
   const sleeveGeo=grid(92,56,(i,j,t)=>{
    const y=-34.7+41.7*i/91
    const fold=(k,a,b)=>expSq(y+k+s*2.73*sin(t+a)+.68*cos(t*2+.91),b)
    const [rad]=profile(sleeveProfile,y),r=rad+.57*fold(31,.61,1.54)-.32*fold(29.4,.48,.84)+.46*fold(21.7,-.8,1.75)-.53*fold(18.8,-.8,1.18)+.62*fold(15,.66,1.5)-.4*fold(12.9,.4,.8)+.3*fold(25.6,1.4,1)-.3*fold(27,1.1,.6)+.26*fold(9.2,1.42,1.1)-(boy?.16*expSq(y+7.2,.25)+.16*expSq(y+23.5,.25):0)
    return [r*sin(t),y,r*cos(t)]
   })
   add(arm,sleeveGeo,sleeve,(x,y)=>y< -9?[elbow,(-y-13.6)/8.8]:[spine,(y+4)/12*.48])
   loft(elbow,zip,[[-18.4,5.7],[-17.8,6.5],[-14.83,7],[-14.6,6.8]])
   loft(elbow,leafTone(20),[[-17.45,6.95],[-16.9,7.01],[-15.5,7.12]])
   box(elbow,'#17672c',[s*6.81,-16.5,0],[1.1,2.9,7.5],.45)
   finish='Trim'
   if(s===1){
    const border=boy?'#243849':'#175141',thread='#f8daa0'
    oval(arm,border,[8.06,-7,0],[.6,3.45,3.02],undefined,22)
    for(let j=0;j<6;j++){
      const a=j*PI/3
      line(arm,thread,.144,[[8.68,-7,0],[8.65,-7+1.22*cos(a),1.22*sin(a)],[8.54,-7+2.01*cos(a),2.01*sin(a)]],4)
    }
   }
   finish='Mittens'
   const glove='#211f24',edge='#2f2c33'
   loft(hand,glove,[[-7.52,1.6,3.74],[-6.6,3.12,5.27],[-4.34,3.96,5.81],[-2.34,4.56,5.67],[.64,4.82,5.38],[2,4.32,4.67]])
   oval(hand,'#2a272e',[s*2.45,-3.1,0],[1.83,3.62,4.48])
   loft(hand,'#19181d',[[-2.44,4.97,5.76],[-1.97,5.56,5.82],[.68,5.72,6.16],[1,5.56,5.89]])
   box(hand,'#35313a',[s*5.42,-.93,1.89],[.78,2.28,4.52],.23)
   for(let i=0;i<4;i++){
    const {finger,tip,len}=digits[i],r=i===3?1.15:1.31
    loft(finger,glove,[[-len*.58,1.46,r*.9],[-len*.42,1.61,r],[-len*.19,1.66,r],[.67,1.55,r]],(x,y)=>[hand,clamp(y+.35)],12)
    loft(tip,i%2?'#222026':'#26232a',[[-len*.57,.33,.26],[-len*.53,.87,.73],[-len*.44,1.35,r*.91],[-len*.24,1.59,r],[-.24,1.57,r],[.86,1.42,r]],(x,y)=>[finger,clamp(y+.41)],12)
   }
   oval(thumb,'#26232a',[-.92*s,-1.01,.41],[1.98,3.18,2.21],[-.23,0,-s*.46],16)
   oval(point,'#242128',[-.82*s,-1.25,.08],[1.73,2.65,1.79],[.17,0,-s*.49],16)
   if(!boy){const stick=prop('Pole_'+id,pole)
   loft(stick,'#4c5265',[[-60,.51],[-58,.55],[-9,.96],[0,1]],undefined,14)
   loft(stick,'#bcdf71',[[-54,.68],[-52,.69],[-45,.71],[-37,.78]],undefined,14)
   loft(stick,'#c2e183',[[-26,.88],[-13,1]],undefined,16)
   loft(stick,rim,[[-62,.09],[-60,.55],[-55,.66]],undefined,12)
   loft(stick,'#262633',[[-10,1.41],[6,1.81],[6.6,2.4],[7.45,2.1]],undefined,14)
   loft(stick,mint,[[-12,1.12],[-10,1.15]])
   loft(stick,dark,[[-54,.93],[-53,3.7],[-52.51,3.6],[-51.8,1]])
   line(stick,'#2c2534',.64,[[s*1,6.4,-1.1],[s*5.8,4.5,-3],[s*9,-1,-4.5],[s*8.3,-5.1,-5],[s*5,-6.5,-3],[s*1,0,-3.8]],22)
   } finish="Charcoal";const legProfile=[[-33.7,8.9,9.9],[-32,9.5,10.1],[-28.5,9,9.7],[-25,8.7,9.6],[-21,8.65,10],[-17,8.9,10.55],[-12,9.2,10.5],[-6,9.6,10.7],[0,9.6,10.95],[5,8.25,9.26]]
   const leg=grid(110,64,(i,j,t)=>{
    const y=-33.7+i*38.7/109,[rx,rz]=profile(legProfile,y)
    const crease=(k,a,b)=>expSq(y+k+2.56*s*sin(t+a)+.43*cos(t*2-a),b)
    const addR=(.68*crease(30,.3,1.24)-.34*crease(28.9,.3,.78))*(.5+.49*sin(t+s)) + .54*crease(24.1,-1,1.87)-.41*crease(22.74,-1,.76)+.5*crease(17.6,.5,1.5)-.42*crease(15.9,.5,.8)+.34*crease(11.6,2.1,1.6)-.24*crease(10.2,2.1,.8)+.34*crease(5.2,2.6,1.4)-.2*expSq(y+13.6-.05*sin(t),.22)
    return [(rx+.67+addR)*sin(t)-s*1.63*expSq(y,10),y,(rz+addR)*cos(t)]
   })
   add(thigh,leg,(x,y,z)=>{
    const inner=clamp((-s*x-2.2-.42*(y+31))/2)*clamp((-y-20)/2)*clamp((abs(x)+2)*.5)+.45*clamp((-y-28)/5)
    const knee=clamp((z-5)/4)*expSq(y+19.1-.12*x,4.9);const base=mix('#55535a','#232127',clamp(inner*1.6+.24*expSq(y+33,1.6)+.17*expSq(y+14,2)+.31*knee+.23*expSq(x-s*6.4,.42)))
    return base.multiplyScalar(1-.25*clamp((y+12)/9)-.26*clamp((-x*s-5)*.23)-.14*expSq(x-6.45*s,.42))
   },(x,y)=>y<-10?[calf,(-y-14.9)/9.9]:[hips,clamp((y+10)/10)*.965])
   if(!boy){
    // Bellows cargo pocket follows the outside of the thigh.
    const at=(d,y)=>[s*sin(1.02)*(9.9+d)-s*.4,y,cos(1.02)*(10.9+d)],r=[0,s*1.02,0]
    box(thigh,'#4b4950',at(.35,-9.4),[7.6,9.6,2.3],.7,r);box(thigh,'#57555c',at(.6,-5.6),[8.3,3.3,2.7],.55,r)
    box(thigh,'#3b393f',at(1.62,-9.9),[.5,7.4,.5],.15,r);oval(thigh,'#77757c',at(2,-6.3),[.55,.55,.3],r,12)
   }
   loft(calf,'#38363d',[[-15.45,8.56,9.52],[-14,10.28,10.2],[-13.4,10.14,10.31]])
   finish="Boot";const boot='#6e6e75'
   loft(foot,'#2b2a32',[[-6.6,7.6,13.4,0,4.05],[-6.13,8.92,14.6,0,4.2],[-4.62,8.94,14.75,0,4.32],[-3.76,8.68,14.32,0,4.22]])
   loft(foot,boot,[[-4.2,8.5,14.4,0,4.3],[-2.66,8.76,14.27,0,4.4],[-.31,8.55,13.5,0,4.2],[1.17,8.01,12.4,0,3.5],[2.6,7.93,10.3,0,2.2],[5.7,7.94,9.3],[7.2,8.16,9.43]])
   loft(foot,boy?'#8a5536':'#5d5d66',[[-4.56,8.79,14.48,0,4.41],[-3.62,8.84,14.62,0,4.41],[-3.37,8.75,14.59,0,4.4]])
   for(let j=0;j<9;j++)box(foot,'#272434',[0,-6.16,-7.2+j*2.8],[11.6+3.88*sin(j*PI/8),.87,1.58],.31)

   // Contoured toe, raised welt, lacing and a small side fastener.
   oval(foot,boot,[0,-1.34,10.94],[8.1,4.2,8.14],undefined,28)
   oval(foot,'#5a5a61',[0,1.78,8.42],[5.36,4.64,5.19],undefined,20)
   for(const sign of [-1,1]){
     line(foot,'#55555c',.38,[[sign*6.12,-2.84,16.53],[sign*6.38,-.37,14.09],[sign*6.15,2.59,10.32],[sign*6.4,4.82,7.18]],14)
   }
   finish='Alloy'
   for(const [y,z] of [[1.64,14.42],[3.47,12.51],[5.15,10.38]]){
    const row=[[-5.54,y-.74,z-1.27],[-3.21,y+.19,z+.37],[.03,y+.56,z+.81],[3.21,y+.19,z+.37],[5.54,y-.74,z-1.27]]
    line(foot,'#434957',.68,row,16)
    line(foot,'#e7e4d7',.42,row.map(([x,y,z])=>[x,y+.26,z+.23]),16)
    box(foot,'#656573',[s*5.27,y-.38,z-1.06],[1.36,1.63,2.61],.52,[.64,s*.29,-s*.36])
   }
   finish='Boot'
   line(foot,'#55555c',.56,[[-7.7,-2.81,11],[-6.15,-2.45,16.22],[0,-2.31,18.97],[6.15,-2.45,16.22],[7.7,-2.81,11]],20)
   if(boy)continue
   const ski=prop('Ski_'+id,foot);
   box(ski,rim,[0,-7,2.1],[13.5,2.5,30],.95);
   box(ski,'#63738e',[0,-5.3,17.25],[10.5,3.7,5.7],1.1);
   // Curved tip and tail
   function blade(shift,height,col){
     const cuts=[[-63.28,.16,2.56],[-63,3,2.6],[-61,6.1,2],[-57,7,.83],[-51,7,.21],[-30,6.8,0],[0,6.55,0],[34,6.7,0],[58,7.95,.07],[64,8,.42],[70,7.72,1.63],[75,6.6,3.86],[78,4.6,6.7],[79,1.2,7.78],[79.2,.13,7.9]];
     const g=grid(cuts.length,12,(i,j,t)=>{
       const [z,width,d]=cuts[i],x=Math.sign(sin(t))*abs(sin(t))**.4*width,y=Math.sign(cos(t))*abs(cos(t))**.55*height;
       return [x,-8.72+shift+d+y,z];
     },true);
     add(ski,g,col);
   }
   blade(-.14,.68,sole);blade(.42,.42,(x,y,z)=>z>74||z< -58||z===58?'#c5ff76':'#315476');
   for(const z of [35,43])line(ski,'#baff85',.82,[[-6,-7.92,z],[0,-7.88,z+5],[6,-7.92,z]],8);
 }
 if(!boy){
   const ball=prop('Snow',rig.Hand_R)
   oval(ball,'#f7fbff',[0,-8.24,3.65],[7.9,7.58,7.88],undefined,26)
   for(let j=0;j<14;j++)oval(ball,'#ecf4ff',[sin(j*2.6)*7.55,-8.24+2*sin(j),3.68+cos(j*2.6)*7.4],[.88,.98,.91],undefined,9)
 }
 const horn=prop('Party',boy?rig.Hand_L:rig.Hand_R)
 loft(horn,(x,y,z)=>mix('#f8bd4a','#0c8466',clamp(sin(y*1.31+x*.27)*7)),[[-5,1.68],[3,2.56],[12.83,5.84]])
 loft(horn,'#ffc44e',[[12.68,5.89],[13.9,6.15],[14.1,5.91]])
 oval(horn,'#9e551f',[0,14.1,0],[5.32,.14,5.27])
 // The glTF exporter ignores sheen intensity, so it is folded into the sheen colour.
 const attributes={
  LongHair:{roughness:.58,specularIntensity:.45},
  ShortHair:{roughness:.58,specularIntensity:.45},Frames:{roughness:.24,clearcoat:.5,clearcoatRoughness:.2},Scarf:{roughness:.88,sheen:1,sheenColor:C('#ffd9b0').multiplyScalar(.4),sheenRoughness:.6},Tail:{roughness:.88,sheen:1,sheenColor:C('#ffd9b0').multiplyScalar(.4),sheenRoughness:.6},
  Snow:{roughness:.79},Party:{roughness:.38,metalness:.41},
  Skin:{roughness:.6,specularIntensity:.5,emissive:C(boy?'#ff9a62':'#ffa588').multiplyScalar(.055),sheen:1,sheenColor:C('#ff9f80').multiplyScalar(.22),sheenRoughness:.5},
  Enamel:{roughness:.23,clearcoat:.64,clearcoatRoughness:.17},
  Trim:{roughness:.67},Crown:{roughness:.6,specularIntensity:.45},Eyes:{roughness:.38,specularIntensity:.6},Mouth:{roughness:.58},Jacket:{roughness:.77,sheen:1,sheenColor:C(boy?'#7fa8cc':'#8fd09c').multiplyScalar(.24),sheenRoughness:.75},
  Charcoal:{roughness:.74,sheen:1,sheenColor:C('#a19bb0').multiplyScalar(.17),sheenRoughness:.8},
  Hair:{roughness:.75,specularIntensity:.3},
  Mittens:{roughness:.61,clearcoat:.12,clearcoatRoughness:.35},
  Boot:{roughness:.36,clearcoat:.39,clearcoatRoughness:.32},
  Alloy:{roughness:.28,metalness:.58},
  Helmet:{roughness:.295,metalness:.25,clearcoat:.59,clearcoatRoughness:.24},
  Rubber:{roughness:.59},
  AuroraLens:{roughness:.152,metalness:.56,clearcoat:1,clearcoatRoughness:.094,iridescence:.46,iridescenceIOR:1.45,iridescenceThicknessRange:[100,400]},
  Ski:{roughness:.265,metalness:.12,clearcoat:.51,clearcoatRoughness:.26},
  Pole:{roughness:.295,metalness:.34}
 }
 // Small tiling normal maps. One tile covers two centimetres of cloth or hair.
 function surface(height,strength){
   const n=128,h=new Float32Array(n*n),data=new Uint8Array(n*n*4)
   for(let y=0;y<n;y++)for(let x=0;x<n;x++)h[y*n+x]=height(x/n,y/n)
   for(let y=0;y<n;y++)for(let x=0;x<n;x++){
     const dx=h[y*n+(x+n-1)%n]-h[y*n+(x+1)%n],dy=h[((y+n-1)%n)*n+x]-h[((y+1)%n)*n+x]
     const v=V(dx*strength,dy*strength,1).normalize(),o=(y*n+x)*4
     data[o]=127.5+127.5*v.x;data[o+1]=127.5+127.5*v.y;data[o+2]=127.5+127.5*v.z;data[o+3]=255
   }
   const t=new T.DataTexture(data,n,n,T.RGBAFormat);t.wrapS=t.wrapT=T.RepeatWrapping
   t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t
 }
 const pits=Array.from({length:42},(_,i)=>[(i*.6180339)%1,(i*.7548777+.13*sin(i*7))%1].map(q=>(q+1)%1))
 const wrap=q=>min(abs(q),1-abs(q))
 const plain=surface((x,y)=>{const a=sin(TAU*8*x),b=sin(TAU*8*y);return (Math.floor(x*8)+Math.floor(y*8))%2?abs(a):abs(b)},1.1)
 const twill=surface((x,y)=>abs(sin(PI*(8*x+8*y)))+.35*abs(sin(TAU*8*(x-y))),1.1)
 const knit=surface((x,y)=>{const c=(x*3)%1,q=abs(c-.5)*2;return sin(PI*clamp(1-abs(q-.5)*1.7))*(.65+.35*sin(TAU*(4*y+q*.7)))},3.2)
 const grain=surface((x,y)=>{let a=9,b=9;for(const [u,v] of pits){const d=Math.hypot(wrap(x-u),wrap(y-v));if(d<a){b=a;a=d}else if(d<b)b=d}return clamp((b-a)*16)},1.4)
 for(const [names,map,k] of [[['Jacket'],plain,.42],[['Charcoal'],twill,.5],[['Scarf','Tail'],knit,.9],[['Mittens','Boot'],grain,.3]])
   for(const name of names)Object.assign(attributes[name],{normalMap:map,normalScale:new T.Vector2(k,k)})
 const materials=Object.fromEntries(Object.entries(attributes).map(([key,args])=>[key,new T.MeshPhysicalMaterial({name:key,vertexColors:true,side:T.DoubleSide,...args})]))
 const skeleton=new T.Skeleton(bones)
 // Explicit tangents keep the woven maps identical in every glTF viewer.
 function joined(list,material){
   const g=mergeGeometries(list)
   if(!material.normalMap){g.deleteAttribute('uv');return g}
   g.computeTangents()
   const t=g.attributes.tangent,n=g.attributes.normal,a=V(),b=V()
   for(let i=0;i<t.count;i++){
     a.fromBufferAttribute(t,i);b.fromBufferAttribute(n,i)
     if(!(a.lengthSq()>.5)){a.set(1,0,0);if(abs(b.x)>.9)a.set(0,1,0);a.addScaledVector(b,-a.dot(b))}
     a.normalize();t.setXYZW(i,a.x,a.y,a.z,t.getW(i)<0?-1:1)
   }
   return g
 }
 let body
 for(const key of Object.keys(attributes)){
   const list=parts.filter(g=>g.userData.finish===key)
   if(!list.length)continue
   const m=new T.SkinnedMesh(joined(list,materials[key]),materials[key])
   m.name=(boy?'Anh_':'Em_')+key
   figure.add(m);m.bind(skeleton);m.frustumCulled=false
   if(key==='Jacket')body=m
 }
 for(const {name,parent,geo} of props.values()){
   const m=new T.Mesh(joined(geo,materials[name.split('_')[0]]),materials[name.split('_')[0]])
   m.name=name;parent.add(m)
   if(name==='Eyes')faceShapes(m,geo,['Blink','LookLeft','LookRight','LookUp','LookDown','BrowUp','Worry'])
   if(name==='Mouth')faceShapes(m,geo,['SoftSmile','Joy','Surprise','Wail'])
 }
 const widgets=Object.fromEntries([...props].map(([n])=>[n,figure.getObjectByName(n)]))
 for(const [name,m] of Object.entries(widgets)){
  if(['Snow','Party'].includes(name)||(!ski&&/^(Helmet|Rubber|AuroraLens|ShortHair|Pole_|Ski_)/.test(name))||(ski&&name==='LongHair'))m.removeFromParent()
 }
 for(const {s,arm,digits,hand,thumb} of sides){
  arm.rotation.z=s*.534
  hand.rotation.z=-s*.147;hand.rotation.y=s*.63
  for(const {finger,tip} of digits){
   finger.rotation.z=-s*.21
   tip.rotation.z=-s*.24
  }
 }
 // Bind the relaxed A stance. The left and right variants share joint names and axes.
 figure.updateMatrixWorld(true)
 const q=new T.Quaternion(),q2=q.clone(),p=V(),v=V()
 for(const m of figure.children)if(m.isSkinnedMesh){
   const g=m.geometry,a=g.attributes.position,n=g.attributes.normal,idx=g.attributes.skinIndex,wt=g.attributes.skinWeight
   const rot=bones.map((b,k)=>q.clone().setFromRotationMatrix(new T.Matrix4().multiplyMatrices(b.matrixWorld,skeleton.boneInverses[k])))
   for(let i=0;i<a.count;i++){
     m.applyBoneTransform(i,p.fromBufferAttribute(a,i))
     a.setXYZ(i,p.x,p.y,p.z)
     q2.copy(rot[idx.getX(i)]).slerp(rot[idx.getY(i)],wt.getY(i))
     v.fromBufferAttribute(n,i).applyQuaternion(q2).normalize()
     n.setXYZ(i,v.x,v.y,v.z)
     if(g.attributes.tangent){v.fromBufferAttribute(g.attributes.tangent,i).applyQuaternion(q2).normalize();g.attributes.tangent.setXYZ(i,v.x,v.y,v.z)}
   }
 }
 skeleton.calculateInverses()
 if(boy){
   for(const b of bones)b.position.multiplyScalar(1.054)
   figure.traverse(m=>{
    if(!m.isMesh)return
    m.geometry.scale(1.054,1.054,1.054)
    for(const a of m.geometry.morphAttributes.position||[])for(let i=0;i<a.array.length;i++)a.array[i]*=1.054
   })
   figure.updateMatrixWorld(true);skeleton.calculateInverses()
 }
 figure.updateMatrixWorld(true)
 if(ski){
  for(const {s,id,pole,hand} of sides){hand.rotation.y=0;pole.rotation.z=-s*.23;pole.rotation.x=.746}
  for(const {s,id,arm,digits} of sides){
   for(const {finger,tip} of digits){finger.rotation.z=-s*1.24;tip.rotation.z=-s*1.28}
   arm.rotation.z=s*.41
   rig['Thumb1_'+id].rotation.x=.32
  }
 }
 figure.updateMatrixWorld(true)
 if(ski){
   for(const {id,pole} of sides){
     const shaft=widgets['Pole_'+id],top=pole.getWorldPosition(V()).y
     shaft.scale.y=(top+.026)/(top-shaft.localToWorld(V(0,-.62,0)).y)
   }
 }
 figure.updateMatrixWorld(true)
 return {figure,rig,body,widgets,bones,sides,boy}
}
