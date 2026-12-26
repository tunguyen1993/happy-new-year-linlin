// The last talk, in chat bubbles that hang over whoever is speaking. Everything on screen is a pure function of film time t.
// [from, to, hers, text]
export const BUBBLES=[
 [197.6,200.7,0,'Anh ôm Lin Lin nàaaaa!'],
 [201.3,206.9,1,'Đồ đáng ghét!<br>Anh không được ôm em đâu.'],
 [204.7,207.3,1,'…Thôi được, một cái thôi đó.'],
 [209.6,220.4,0,'Mỗi lần gặp em,<br>anh đều sẽ ôm em.'],
 [213.8,220.4,0,'Vì anh không chắc đó có phải<br>lần cuối mình còn gặp nhau không.']
]
export const HUG=[207.3,209.0] // she steps in, the arms close
const TYPE=.75,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ss=(t,a,b)=>{const x=clamp((t-a)/(b-a));return x*x*(3-2*x)}
const spring=x=>x<=0?0:1-Math.exp(-7*x)*Math.cos(11*x)
export function createBubbles(frame){
 const style=document.createElement('style')
 style.textContent=`
 .say{position:absolute;z-index:3;left:0;top:0;box-sizing:border-box;white-space:nowrap;border-radius:1.35em;font-size:clamp(15.5px,4.45cqw,21px);line-height:1.38;font-weight:500;text-align:left;pointer-events:none;opacity:0;will-change:transform,opacity;box-shadow:0 .5em 1.5em #050b1f66}
 .say.anh{color:#fff8ea;background:linear-gradient(160deg,#2c78bd,#1c4f93);border:1px solid #a9d3ff59}
 .say.em{color:#3a2a22;background:linear-gradient(160deg,#fffdf6,#fdebd6);border:1px solid #ffffffcc}
 .say .txt{display:block;overflow:hidden;width:max-content;padding:.62em .95em .68em}
 .say i{position:absolute;top:100%;width:1.15em;height:.8em;margin-top:-1.5px}
 .say i svg{display:block;width:100%;height:100%;overflow:visible}
 .say .dots{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;gap:.34em}
 .say .dots b{width:.42em;height:.42em;border-radius:50%;background:currentColor}`
 document.head.appendChild(style)
 const els=BUBBLES.map(([a,b,hers,txt])=>{
  const d=document.createElement('div');d.className='say '+(hers?'em':'anh');d.setAttribute('aria-live','polite')
  d.innerHTML=`<span class="txt">${txt}</span><span class="dots" aria-hidden="true"><b></b><b></b><b></b></span><i aria-hidden="true"><svg viewBox="0 0 23 16"><path d="M1 0C5 6 7 11 5 16 13 13 19 7 22 0Z" fill="${hers?'#fdebd6':'#1c4f93'}"/></svg></i>`
  frame.appendChild(d);return {d,a,b,hers,txt:d.children[0],dots:d.children[1],tail:d.children[2]}
 })
 // heads(hers) -> [x,y] of the top of that head in frame pixels
 return function update(t,heads){
  const W=frame.clientWidth,tops=[heads(0),heads(1)]
  for(const hers of [0,1]){
   const live=els.filter(e=>e.hers===hers&&t>e.a-TYPE&&t<e.b+.45)
   for(const e of els)if(e.hers===hers&&!live.includes(e)&&e.on){e.d.style.opacity=0;e.on=false}
   if(!live.length)continue
   const hx=tops[hers][0],hy=Math.min(tops[0][1],tops[1][1]);let lift=0 // clear of both heads
   for(const e of live.reverse()){
    const age=t-(e.a-TYPE),typing=1-ss(t,e.a-.10,e.a+.10),out=ss(t,e.b,e.b+.45),fw=e.txt.offsetWidth+2,fh=e.txt.offsetHeight+2,em=parseFloat(getComputedStyle(e.d).fontSize),w=fw+(em*3.7-fw)*typing,h=fh+(em*2.3-fh)*typing
    const grow=spring(age),pop=1+.07*Math.sin(clamp((t-e.a)/.35)*Math.PI),newest=e===live[0]
    // While typing it is a small bubble; the words push it open.
    const k=grow*pop
    e.d.style.width=w+'px';e.d.style.height=h+'px'
    const x=clamp(hx-w*(hers?.42:.58),12,W-w-12),y=hy-h-em*.75-lift-6*out
    const ox=clamp(hx-x,26,w-26)
    e.d.style.transformOrigin=`${ox}px ${h}px`
    e.d.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${k.toFixed(4)})`
    e.d.style.opacity=(clamp(age/.15)*(1-out)*(newest?1:.86)).toFixed(3)
    e.txt.style.opacity=(1-typing).toFixed(3)
    e.dots.style.opacity=typing.toFixed(3)
    ;[...e.dots.children].forEach((b,i)=>{b.style.transform=`translateY(${(-3.2*Math.max(0,Math.sin(t*9-i*.9))).toFixed(1)}px)`})
    e.tail.style.left=(ox-(hers?4:18))+'px';e.tail.style.transform=hers?'':'scaleX(-1)'
    e.tail.style.opacity=newest?1:0
    e.on=true
    // An older bubble of the same person moves up to make room, as in a chat.
    lift+=(h+em*.42)*clamp(grow)
   }
  }
 }
}
