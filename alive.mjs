// The layer of life on top of the posed keys: talking, waving, clapping, breathing, and hands that trail behind the arm.
// Everything is a pure function of film time t, so scrubbing and capture always agree.
const sin=Math.sin,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ss=(t,a,b)=>{const x=clamp((t-a)/(b-a));return x*x*(3-2*x)}
const copy=P=>Object.fromEntries(Object.entries(P).map(([k,v])=>[k,Array.isArray(v)?[...v]:v]))
// Syllables: uneven beats with short rests between phrases.
const mouth=t=>{const s=Math.max(0,sin(t*15.7)+.45*sin(t*9.1+1.3)),phrase=ss(sin(t*2.3+.6)+.35*sin(t*3.7),-.75,-.25);return clamp(s*.8)*phrase}
export function alive(P,t,{boy=false,hands=true,lines=[],before=null,after=null,claps=[]}={}){
 const p=copy(P),o=boy?1.9:0,f=p.face
 // --- waving: the forearm swings, the open hand follows a moment later
 if(hands)for(const id of ['L','R']){
  const d=id==='L'?1:-1,h=p[id+'h'],c=p[id+'c'],g=p[id+'f'],w=ss(c[2],.55,.80)*ss(c[0],.6,.95)*ss(h[1],.80,.90)
  if(w>0){const a=t*(boy?7.4:8.1)+o+(d>0?.7:0),k=.80+.20*sin(t*.9+o)
   h[0]+=.055*sin(a)*k*w;h[1]+=.012*sin(a*2+.6)*w;g[0]+=.42*sin(a-.65)*k*w;p.spine[2]+=.012*sin(a)*w*d;p.head[2]+=.020*sin(a*.5)*w}
  // --- the hand trails the movement of the arm and settles after it
  if(before&&after){const v=[0,1,2].map(i=>clamp((after[id+'h'][i]-before[id+'h'][i])/.14,-1.6,1.6));for(let i=0;i<3;i++)g[i]-=v[i]*.34
   c[1]=clamp(c[1]-.10*clamp(Math.hypot(...v)))}
  // --- never perfectly still
  h[0]+=.0045*sin(t*1.13+o+d);h[1]+=.006*sin(t*1.7+o+d*.6);h[2]+=.005*sin(t*.83+o-d);c[1]=clamp(c[1]+.05*sin(t*1.31+o+d*2.))
 }
 // --- clapping: quick together, short stop, relaxed apart
 for(const [a,b] of claps){const w=ss(t,a,a+.5)*(1-ss(t,b-.5,b));if(w<=0)continue
  const q=(t*1.95)%1,open=q<.16?ss(q,0,.16):q<.62?1-.12*sin((q-.16)*6.8):1-ss(q,.62,1),x=.105*open*w
  p.Lh[0]+=x;p.Rh[0]-=x;p.Lh[1]-=.030*open*w;p.Rh[1]-=.018*open*w;p.Lf[0]+=.55*open*w;p.Rf[0]-=.55*open*w;p.spine[0]+=.012*(1-open)*w;p.head[0]+=.016*(1-open)*w}
 // --- breath and weight: the chest rises, the weight wanders from leg to leg
 const b=sin(t*1.55+o),still=1-clamp((Math.abs(p.Lk[2]-p.Rk[2])+Math.abs(p.Lk[1]-p.Rk[1]))*14),lean=(sin(t*.47+o)+.5*sin(t*.29+o*2))*still*(p.hips[1]>-.06?1:0)
 p.spine[0]-=.010*b;p.head[0]+=.007*b;p.hips[0]+=.009*lean;p.tilt[2]-=.012*lean;p.spine[2]+=.016*lean;p.head[2]-=.010*lean
 p.head[1]+=.022*sin(t*.61+o)+.012*sin(t*1.27+o*3);p.head[0]+=.010*sin(t*.83+o)
 // --- faces: whoever has the line says it, the other one listens and answers with the face
 let say=0,start=9,end=9;for(const [a,z,hers] of lines)if(t>a-.3&&t<z+1.4){if(!!hers===!boy)say=Math.max(say,ss(t,a+.05,a+.35)*(1-ss(t,z-1.1,z-.7)));else{start=t-a;end=t-z+.9}}
 const free=(1-ss(f[4],.35,.7))*(1-ss(f[2]+f[3],.25,.6))
 if(say>0){const m=mouth(t)*say*free
  const sad=ss(f[8],.08,.28) // cross or sad words are said with the corners of the mouth down
  f[0]=clamp(f[0]*(1-.80*say*free)+.62*m*(1-sad));f[2]=clamp(f[2]+.20*Math.max(0,sin(t*5.3+1))*say*free*m*(1-sad));f[3]=clamp(f[3]+.42*mouth(t)*say*sad);f[1]=clamp(f[1]*(1-.35*m*(1-sad)))
  f[7]=clamp(f[7]+.16*say*Math.max(0,sin(t*1.9+.4)));p.head[0]+=(.030*sin(t*3.9)+.022*sin(t*2.2+1))*say;p.head[2]+=.022*sin(t*1.45)*say}
 if(start<9){const hear=ss(start,.5,1.1)*(1-ss(start,1.8,2.8)),glad=ss(end,-.6,.1)*(1-ss(end,1.0,1.9))
  f[7]=clamp(f[7]+.22*hear*free);p.head[2]-=.045*hear;p.head[0]+=(.060*sin(clamp((end+.3)/.9)*2*Math.PI))*ss(end,-.3,0)
  f[1]=clamp(f[1]+.25*glad*free);f[0]=clamp(f[0]+.22*glad*free*(f[8]>.15?0:1))}
 // a wide smile lifts the cheeks and narrows the eyes; it also swells and fades instead of freezing
 const laugh=f[0]*free;f[0]=clamp(f[0]*(.90+.10*sin(t*2.1+o)));f[4]=clamp(f[4]+.10*laugh*(.6+.4*sin(t*1.3+o)));f[7]=clamp(f[7]+.05*sin(t*1.1+o)*free)
 return p
}
