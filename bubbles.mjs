// The last talk, in chat bubbles that hang over whoever is speaking. Everything on screen is a pure function of film time t.
// [from, to, hers, text]
export const BUBBLES=[
 [197.6,200.7,0,'Anh ôm<br>Lin Lin nàaaaa!'],
 [201.3,206.9,1,'Đồ đáng ghét!<br>Anh không được<br>ôm em đâu.'],
 [204.7,207.3,1,'…Thôi được,<br>một cái thôi đó.'],
 [209.6,220.4,0,'Mỗi lần gặp em,<br>anh đều sẽ ôm em.'],
 [213.8,220.4,0,'Vì anh không chắc<br>đó có phải lần cuối<br>mình còn gặp nhau không.']
]
// Coloured like the moonlit snow of that scene (PLATES.finale.snow), so they belong to the night.
export const HUG=[207.3,209.0] // she steps in, the arms close
const TYPE=.75,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ss=(t,a,b)=>{const x=clamp((t-a)/(b-a));return x*x*(3-2*x)}
const spring=x=>x<=0?0:1-Math.exp(-7*x)*Math.cos(11*x)
export function createBubbles(frame){
 const style=document.createElement('style')
 style.textContent=`
 .say{position:absolute;z-index:3;left:0;top:0;box-sizing:border-box;white-space:nowrap;border-radius:46%/50%;font-family:'Be Vietnam Pro','Helvetica Neue',Arial,sans-serif;font-size:clamp(17px,5cqw,24px);line-height:1.27;font-weight:700;text-align:center;color:#17234c;background:linear-gradient(180deg,#e6eaf6,#d3daee 55%,#b4c0df);box-shadow:inset 0 -.42em .6em #7086b68c,inset 0 .14em .26em #f6f8ff;filter:drop-shadow(0 .28em .55em #060d2a80);pointer-events:none;opacity:0;will-change:transform,opacity}
 .say .txt{display:block;overflow:hidden;width:max-content;padding:1.02em 1.55em 1.08em}
 .say i{position:absolute;width:1.15em;height:1.35em;margin-left:-.575em}
 .say i svg{display:block;width:100%;height:100%;overflow:visible}
 .say .dots{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;gap:.34em}
 .say .dots b{width:.42em;height:.42em;border-radius:50%;background:currentColor}`
 document.head.appendChild(style)
 const els=BUBBLES.map(([a,b,hers,txt])=>{
  const d=document.createElement('div');d.className='say';d.setAttribute('aria-live','polite')
  d.innerHTML=`<span class="txt">${txt}</span><span class="dots" aria-hidden="true"><b></b><b></b><b></b></span><i aria-hidden="true"><svg viewBox="0 0 23 27"><path d="M1 0C4 9 5 17 6 26C6.3 27.4 7.6 27.5 8.4 26.4C14 19 19 9 22 0Z" fill="#a3b1d4"/></svg></i>`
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
    const age=t-(e.a-TYPE),typing=1-ss(t,e.a-.10,e.a+.10),out=ss(t,e.b,e.b+.45),em=parseFloat(getComputedStyle(e.d).fontSize),fw=e.txt.offsetWidth,fh=e.txt.offsetHeight,w=fw+(em*4.6-fw)*typing,h=fh+(em*3-fh)*typing
    const grow=spring(age),pop=1+.07*Math.sin(clamp((t-e.a)/.35)*Math.PI),newest=e===live[0],j=t-e.a,squash=j>0?.07*Math.exp(-5*j)*Math.sin(15*j):0
    // While typing it is a small bubble; the words push it open.
    const k=grow*pop
    e.d.style.width=w+'px';e.d.style.height=h+'px'
    // his hair stands up, so his bubble hangs higher
    const x=clamp(hx-w*(hers?.42:.58),12,W-w-12),y=hy-h-em*(hers?1.2:2.9)-lift-6*out
    const ox=clamp(hx-x,w*.26,w*.74),bow=h/2*(1-Math.sqrt(1-(Math.max(0,Math.abs(ox/w-.5)-.04)/.46)**2)) // the outline rises towards the sides
    e.d.style.transformOrigin=`${ox}px ${h}px`
    e.d.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${(k*(1+squash)).toFixed(4)},${(k*(1-squash)).toFixed(4)})`
    e.d.style.opacity=(clamp(age/.15)*(1-out)*(newest?1:.95)).toFixed(3)
    e.txt.style.opacity=(1-typing).toFixed(3)
    e.dots.style.opacity=typing.toFixed(3)
    ;[...e.dots.children].forEach((b,i)=>{b.style.transform=`translateY(${(-3.2*Math.max(0,Math.sin(t*9-i*.9))).toFixed(1)}px)`})
    e.tail.style.left=ox+'px';e.tail.style.top=(h-bow-em*.22)+'px';e.tail.style.transform=hers?'':'scaleX(-1)'
    e.tail.style.opacity=newest?1:0
    e.on=true
    // An older bubble of the same person moves up to make room, as in a chat.
    lift+=(h+em*.25)*clamp(grow)
   }
  }
 }
}
