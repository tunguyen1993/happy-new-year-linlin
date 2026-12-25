const shots=[
 ['Gậy trượt tuyết · tay phải',1.2,8.9,'right',.55],
 ['Thả gậy · tay trái',12.8,14.8,'left',.66],
 ['Kéo nhau đứng dậy',14.35,16.85,'pair',.69],
 ['Nhấc mũ · tay phải',16.57,18.52,'right',.76],
 ['Giấu bóng tuyết',19.1,22.6,'right',.56,'armsBack'],
 ['Vung tay và ném',22.32,24.06,'right',.86],
 ['Đưa tay vào nắm',31,33.56,'pair',.63],
 ['Nắm và siết nhẹ',33.4,39.45,'pair',.47],
 ['Cầm ống pháo · Em',38.35,45.96,'right',.54],
 ['Cầm ống pháo · Anh',38.35,45.96,'boyLeft',.54],
 ['Buông tay',57.85,60.78,'pair',.64],
 ['Nắm lại và bước đi',64.35,70.15,'pair',.77,'follow'],
 ['Nắm tay khi xem pháo hoa',39.4,58.5,'pair',.52,'armsBack'],
 ['Tới gần quầy cacao',67.4,69.9,'pair',.52,'follow']
]
const el=id=>document.getElementById(id)
const frame=document.querySelector('iframe')
const rig=el('rig'),play=el('play'),view=el('view'),beat=el('beat'),slider=el('time')
const params=new URLSearchParams(location.search)
for(const [i,[label]] of shots.entries())beat.add(new Option(label,i))
const selected=Number(params.get('beat')??7)
beat.selectedIndex=shots[selected]?selected:7
rig.value=params.get('ai')==='1'?'ai':'std'
let running=!matchMedia('(prefers-reduced-motion:reduce)').matches
let api,shot,t,last=0,dirty=true
function setPlaying(on){
 running=on
 play.textContent=on?'Tạm dừng':'Phát'
 last=0
}
function seek(value){
 t=Math.max(shot[1],Math.min(shot[2],value))
 slider.value=t
 el('clock').textContent=t.toFixed(2)+' s'
 dirty=true
}
function choose(){
 shot=shots[beat.selectedIndex]
 slider.min=shot[1];slider.max=shot[2]
 el('end').textContent=shot[2].toFixed(2)+' s'
 view.value=String(shot[5]??'arms')
 seek(shot[1]);last=0
}
function load(){
 const ai=rig.value==='ai'?'&ai=1':''
 const url='story.html?preview=1'+ai
 el('gift').href=url
 api=null
 el('wait').textContent='Đang tải '+rig.selectedOptions[0].textContent+'…'
 el('wait').hidden=false
 frame.src=url+'&sheet=1'
 last=0
}
function aim(camera){
 if(view.value==='film')return
 const {girl,boy}=api.actors
 const pos=bone=>bone.getWorldPosition(camera.position.clone())
 const focus=shot[3]
 const at=focus==='pair'?pos(girl.bones.Hand_L).lerp(pos(boy.bones.Hand_R),.5):
  pos(focus==='left'?girl.bones.Hand_L:focus==='boyLeft'?boy.bones.Hand_L:girl.bones.Hand_R)
 const wide={arms:0,armsLeft:-45,armsRight:48,armsBack:175}[view.value]
 let width=shot[4]
 if(wide!==undefined){
  const shoulders=focus==='pair'
   ? pos(girl.bones.Arm_L).lerp(pos(boy.bones.Arm_R),.5)
   : pos(focus==='left'?girl.bones.Arm_L:focus==='boyLeft'?boy.bones.Arm_L:girl.bones.Arm_R)
  at.lerp(shoulders,.54)
  width=focus==='pair'?1.68:1.18
  // Give the wide rise a fixed horizon. A wrist-tracking camera
  // otherwise hides the seated actor's feet as the grip travels up.
  if(shot===shots[2]){
   at.set(.086,.715,.38)
   width=2.17
  }
 }
 const tracking=view.value==='follow'
 // Inspection mode only. The authored camera retains the foreground set.
 // The set restores visibility on the next draw before the camera callback.
 if(tracking&&api.cafeGroup)api.cafeGroup.visible=false
 const top=view.value==='top'
 const below=view.value==='below'
 let yaw=top||below?0:(wide??+view.value)*Math.PI/180
 if(tracking){
  const line=pos(boy.bones.Arm_R).sub(pos(girl.bones.Arm_L))
  yaw=focus==='pair'?Math.atan2(-line.z,line.x):0
  const shoulders=pos(girl.bones.Arm_L).lerp(pos(boy.bones.Arm_R),.5)
  if(focus==='pair')at.lerp(shoulders,.46)
  width=focus==='pair'?1.19:1.12
 }
 const distance=width/(2*camera.aspect*Math.tan(Math.PI/12))
 camera.position.set(Math.sin(yaw),top ? 4 : below ? -5.45 : tracking ? .16 : .28,Math.cos(yaw)).normalize().multiplyScalar(distance).add(at)
 camera.up.set(0,1,0);camera.lookAt(at);camera.fov=30;camera.updateProjectionMatrix()
}
frame.onload=()=>{
 const doc=frame.contentDocument
 if(!doc||!doc.querySelector('#frame'))return
 const css=doc.createElement('style')
 css.textContent='#hint,#bar,#line,#actionbtn,#audioctrl,#audio-btn,#music{display:none!important}#frame::after{content:none}#frame{width:100vw}'
 doc.head.append(css)
 frame.contentWindow.dispatchEvent(new Event('resize'))
 const start=performance.now()
 function ready(){
  if(doc!==frame.contentDocument)return
  const s=frame.contentWindow.story
  if(!s?.actors.boy){
   if(performance.now()-start<45000)return setTimeout(ready,100)
   el('wait').textContent='Không tải được nhân vật. Hãy thử tải lại trang.'
   return
  }
  if(Boolean(s.aiActors.loaded&&s.aiActors.active)!==(rig.value==='ai')){
   el('wait').textContent='Không tải đúng bộ nhân vật. Hãy chọn lại Chibi hoặc Rig AI.'
   return
  }
  api=s
  const original=s.director.applyToCamera.bind(s.director)
  s.director.applyToCamera=(cam,...args)=>{original(cam,...args);aim(cam)}
  el('wait').hidden=true
  last=0;dirty=true
 }
 ready()
}
function loop(now){
 if(api){
  if(running&&last){
   const next=t+Math.min(100,now-last)/1000*Number(el('speed').value)
   seek(next>shot[2]?shot[1]:next)
  }
  if(dirty){api.draw(t);dirty=false}
 }
 last=now
 requestAnimationFrame(loop)
}
function step(n){setPlaying(false);seek(t+n/60)}
el('prev').onclick=()=>step(-1)
el('next').onclick=()=>step(1)
slider.oninput=()=>{setPlaying(false);seek(+slider.value)}
play.onclick=()=>setPlaying(!running)
view.onchange=()=>{dirty=true}
rig.onchange=()=>{
 const url=new URL(location.href)
 if(rig.value==='ai')url.searchParams.set('ai','1')
 else url.searchParams.delete('ai')
 history.replaceState(null,'',url)
 load()
}
beat.onchange=choose
addEventListener('resize',()=>{dirty=true})
addEventListener('keydown',e=>{
 if(e.target.matches('select,input,button'))return
 if(e.key===' '){e.preventDefault();setPlaying(!running)}
 if(e.key==='ArrowLeft')step(-1)
 if(e.key==='ArrowRight')step(1)
})
choose()
const at=Number(params.get('at'))
if(params.has('at')&&Number.isFinite(at)&&at>=shot[1]&&at<=shot[2]){
 seek(at)
 running=false
}
const angle=params.get('angle')
if([...view.options].some(option=>option.value===angle))view.value=angle
setPlaying(running);load();requestAnimationFrame(loop)
