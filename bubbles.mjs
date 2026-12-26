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
 .say{position:absolute;z-index:3;left:0;top:0;box-sizing:border-box;white-space:nowrap;border-radius:2.1em;font-family:ui-rounded,'SF Pro Rounded','Nunito','Be Vietnam Pro',-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;font-size:clamp(15.5px,4.4cqw,21px);line-height:1.36;font-weight:600;text-align:center;pointer-events:none;opacity:0;will-change:transform,opacity}
 .say.anh{color:#fff;--c:#2f7fd4;background:linear-gradient(180deg,#5fabf2,#3a8be0 60%,#2f7fd4);border:.15em solid #fff;box-shadow:0 .45em 1.3em #06103a59,inset 0 -.3em .5em #1f63b03d}
 .say.em{color:#6b3a48;--c:#ffdfe8;background:linear-gradient(180deg,#fffdfd,#ffeef3 60%,#ffdfe8);border:.15em solid #fff;box-shadow:0 .45em 1.3em #06103a59,inset 0 -.3em .5em #ff9db82e}
 .say.anh .txt{text-shadow:0 .06em .12em #16488a80}
 .say::before{content:'';position:absolute;top:.3em;left:1.15em;width:1.5em;height:.42em;border-radius:50%;background:#fff;opacity:.55;transform:rotate(-9deg)}
 .say .txt{display:block;overflow:hidden;width:max-content;padding:.72em 1.35em .78em}
 .say i{position:absolute;top:calc(100% - 1px);width:1.5em;height:1.15em;margin-left:-.75em}
 .say i svg{display:block;width:100%;height:100%;overflow:visible}
 .say .dots{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;gap:.34em}
 .say .dots b{width:.42em;height:.42em;border-radius:50%;background:currentColor}`
 document.head.appendChild(style)
 const els=BUBBLES.map(([a,b,hers,txt])=>{
  const d=document.createElement('div');d.className='say '+(hers?'em':'anh');d.setAttribute('aria-live','polite')
  d.innerHTML=`<span class="txt">${txt}</span><span class="dots" aria-hidden="true"><b></b><b></b><b></b></span><i aria-hidden="true"><svg viewBox="0 0 30 23"><path d="M4 0C6 8 5 13 2.5 17.5C1.2 20 3 21.8 5.6 21C15 18 23 10 26 0" fill="var(--c)" stroke="#fff" stroke-width="3" stroke-linecap="butt" stroke-linejoin="round"/></svg></i>`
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
    const age=t-(e.a-TYPE),typing=1-ss(t,e.a-.10,e.a+.10),out=ss(t,e.b,e.b+.45),em=parseFloat(getComputedStyle(e.d).fontSize),fw=e.txt.offsetWidth+em*.3,fh=e.txt.offsetHeight+em*.3,w=fw+(em*4-fw)*typing,h=fh+(em*2.6-fh)*typing
    const grow=spring(age),pop=1+.07*Math.sin(clamp((t-e.a)/.35)*Math.PI),newest=e===live[0],j=t-e.a,squash=j>0?.07*Math.exp(-5*j)*Math.sin(15*j):0
    // While typing it is a small bubble; the words push it open.
    const k=grow*pop
    e.d.style.width=w+'px';e.d.style.height=h+'px'
    const x=clamp(hx-w*(hers?.42:.58),12,W-w-12),y=hy-h-em*1.05-lift-6*out
    const ox=clamp(hx-x,em*1.9,w-em*1.9)
    e.d.style.transformOrigin=`${ox}px ${h}px`
    e.d.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${(k*(1+squash)).toFixed(4)},${(k*(1-squash)).toFixed(4)})`
    e.d.style.opacity=(clamp(age/.15)*(1-out)*(newest?1:.86)).toFixed(3)
    e.txt.style.opacity=(1-typing).toFixed(3)
    e.dots.style.opacity=typing.toFixed(3)
    ;[...e.dots.children].forEach((b,i)=>{b.style.transform=`translateY(${(-3.2*Math.max(0,Math.sin(t*9-i*.9))).toFixed(1)}px)`})
    e.tail.style.left=ox+'px';e.tail.style.transform=hers?'':'scaleX(-1)'
    e.tail.style.opacity=newest?1:0
    e.on=true
    // An older bubble of the same person moves up to make room, as in a chat.
    lift+=(h+em*.42)*clamp(grow)
   }
  }
 }
}
