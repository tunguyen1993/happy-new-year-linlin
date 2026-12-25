// Interactive local "Animating Worlds" Director Studio for v5 (inspired by OpenAI GPT-Ada / 11-Prompt & Character Studio):
//  - Completely hidden in default gift mode (?preview=1 without ?studio=1); activate via ?studio=1 or Shift+D.
//  - Non-destructive layered overrides: Atmosphere/Weather, Material Look Mode (Anime / Clay / Cinema / Crystal),
//    240 Hz Cloth/Hair Wind & Physics toggle, Character Facial Rig overrides, Camera Lens/Offset, Slow-Mo 0.25x,
//    and Natural-Language Vietnamese/English Prompt Mutator with Undo history & JSON Patch export.
import * as T from 'three'

const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
const C=c=>new T.Color(c)

export const WORLD_PRESETS={
 default:{
  label:'Mặc định',
  dusk:null,night:null,aurora:null,sunWarmth:0,windMult:1.0,snowDensity:1.0,
  styleMode:0,moodTint:null,fwBoost:0,fwColor:null
 },
 sunset:{
  label:'Hoàng hôn',
  dusk:1.0,night:0.0,aurora:0.0,sunWarmth:1.0,windMult:1.15,snowDensity:.75,
  styleMode:2,moodTint:'#ffdcb8',fwBoost:0,fwColor:null
 },
 blizzard:{
  label:'Bão tuyết',
  dusk:.45,night:.35,aurora:0.0,sunWarmth:0,windMult:3.2,snowDensity:2.2,
  styleMode:0,moodTint:'#d4e5fa',fwBoost:0,fwColor:null
 },
 aurora:{
  label:'Cực quang',
  dusk:1.0,night:1.0,aurora:1.0,sunWarmth:0,windMult:1.45,snowDensity:.95,
  styleMode:2,moodTint:'#daf7f0',fwBoost:.22,fwColor:'#58f2cc'
 },
 fireworks:{
  label:'Pháo hoa',
  dusk:1.0,night:1.0,aurora:.25,sunWarmth:0,windMult:.95,snowDensity:.85,
  styleMode:2,moodTint:'#ffeeda',fwBoost:.65,fwColor:'#ffc978'
 },
 hearth:{
  label:'Quán ấm',
  dusk:1.0,night:.85,aurora:0.0,sunWarmth:.85,windMult:.25,snowDensity:.45,
  styleMode:2,moodTint:'#ffe3bf',fwBoost:.18,fwColor:'#ffaa58'
 }
}

const STYLE_LABELS=['Pixar 3D','Clay 3D','Điện ảnh','Pha lê','Anime 2D']
const FACE_KEYS=['Joy','SoftSmile','Surprise','Wail','Blink','LookX','LookY','BrowUp','Worry']

export function createWorldDirector(opts={}){
 const q=new URLSearchParams(location.search)
 const headless=q.has('sheet')||q.has('t')
 const wantOpen=q.get('studio')==='1'

 // Mutable live state (pure defaults = ZERO effect on default film!)
 const state={
  preset:'default',
  dusk:null,night:null,aurora:null,sunWarmth:0,
  windMult:1.0,windDir:.38,snowDensity:1.0,
  physicsEnabled:true,
  styleMode:0,moodTint:null,
  fwBoost:0,fwColor:null,
  timeScale:1.0,
  cam:{fovDelta:0,zoom:1.0,panX:0,panY:0},
  faceOverride:{em:null,anh:null}, // sparse arrays [0..8] when active
  history:[] // prompt mutation trail (like OpenAI's 11-prompt sequence)
 }

 const snapshot=()=>JSON.parse(JSON.stringify({
  preset:state.preset,dusk:state.dusk,night:state.night,aurora:state.aurora,sunWarmth:state.sunWarmth,
  windMult:state.windMult,windDir:state.windDir,snowDensity:state.snowDensity,
  physicsEnabled:state.physicsEnabled,styleMode:state.styleMode,moodTint:state.moodTint,
  fwBoost:state.fwBoost,fwColor:state.fwColor,timeScale:state.timeScale,
  cam:{...state.cam},faceOverride:{em:state.faceOverride.em?[...state.faceOverride.em]:null,anh:state.faceOverride.anh?[...state.faceOverride.anh]:null}
 }))
 const restore=snap=>{Object.assign(state,snap);state.cam={...snap.cam};state.faceOverride={em:snap.faceOverride.em?[...snap.faceOverride.em]:null,anh:snap.faceOverride.anh?[...snap.faceOverride.anh]:null}}

 const hooks={getClock:()=>0,setClock:()=>{},togglePause:()=>{},isPaused:()=>false,getLength:()=>203.5,getTelemetry:()=>null,getRenderInfo:()=>null,redraw:()=>{}}
 let panel=null,isOpen=false,activeTab='world',activeActor='em',els={}

 function pushHistory(label,prev){
  if(state.history.length&&state.history[state.history.length-1].label===label)return
  state.history.push({label:String(label).slice(0,24),prev})
  if(state.history.length>20)state.history.shift()
 }

 function applyPreset(name,recordLabel=null){
  const p=WORLD_PRESETS[name]
  if(!p)return false
  if(recordLabel)pushHistory(recordLabel,snapshot())
  state.preset=name
  state.dusk=p.dusk;state.night=p.night;state.aurora=p.aurora;state.sunWarmth=p.sunWarmth
  state.windMult=p.windMult;state.snowDensity=p.snowDensity
  state.styleMode=p.styleMode;state.moodTint=p.moodTint
  state.fwBoost=p.fwBoost;state.fwColor=p.fwColor
  syncUI();hooks.redraw();return true
 }

 // Natural-language deterministic Vietnamese/English prompt mutator (11-prompt style!)
 function prompt(rawText){
  const text=String(rawText||'').trim()
  if(!text)return {ok:false,msg:'Nhập lệnh đạo diễn…'}
  const s=text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
  const prev=snapshot()
  const notes=[]

  if(/\b(reset|mac dinh|default|goc|ban dau)\b/.test(s)){
   applyPreset('default')
   state.cam={fovDelta:0,zoom:1,panX:0,panY:0}
   state.faceOverride={em:null,anh:null}
   state.physicsEnabled=true;state.timeScale=1
   state.history=[]
   syncUI();hooks.redraw()
   return {ok:true,msg:'Đã khôi phục toàn bộ cảnh về bản gốc.'}
  }
  if(/hoang hon|sunset|chieu ta|nang chieu|golden/.test(s)){
   state.preset='sunset';state.dusk=1;state.night=0;state.aurora=0;state.sunWarmth=1;state.moodTint='#ffdcb8';notes.push('Hoàng hôn rực')
  }
  if(/bao tuyet|blizzard|tuyet day|tuyet roi manh|storm/.test(s)){
   state.preset='blizzard';state.windMult=3.2;state.snowDensity=2.2;state.dusk=.45;state.night=.35;state.moodTint='#d4e5fa';notes.push('Bão tuyết gió 3.2x')
  }
  if(/cuc quang|aurora|bac cuc/.test(s)){
   state.preset='aurora';state.dusk=1;state.night=1;state.aurora=1;state.moodTint='#daf7f0';state.fwBoost=.22;state.fwColor='#58f2cc';notes.push('Cực quang rực rỡ')
  }
  if(/ban dem|troi dem|night|dem sao/.test(s)){
   state.dusk=1;state.night=1;notes.push('Trời đêm sao')
  }
  if(/ban ngay|sang|daylight|day\b/.test(s)){
   state.dusk=0;state.night=0;state.aurora=0;state.moodTint=null;notes.push('Ánh sáng ban ngày')
  }
  if(/phao hoa|firework/.test(s)){
   state.dusk=1;state.night=1;state.fwBoost=.75;state.fwColor='#ffd07a';notes.push('Ánh pháo hoa hắt sáng')
  }
  if(/quan am|hearth|am ap|warm|den vang/.test(s)){
   state.sunWarmth=.9;state.moodTint='#ffe2bc';state.fwBoost=.2;state.fwColor='#ffad5a';notes.push('Ánh ấm quán gỗ')
  }
  if(/clay|dat set|blender|maquette|chua to mau/.test(s)){
   state.styleMode=1;notes.push('Vật liệu Clay 3D (Blender)')
  }else if(/dien anh|cinema|rim|dramatic|film/.test(s)){
   state.styleMode=2;notes.push('Ánh sáng Điện ảnh Rim-lit')
  }else if(/pha le|bang|crystal|ice|frost|su/.test(s)){
   state.styleMode=3;notes.push('Vật liệu Pha lê băng')
  }else if(/anime|2d|to mau/.test(s)){
   state.styleMode=0;notes.push('Vật liệu Anime 2D')
  }
  if(/gio manh|windy|gio lon|gust/.test(s)){state.windMult=2.8;notes.push('Gió mạnh 2.8x')}
  else if(/lang gio|calm|khong gio|tat gio/.test(s)){state.windMult=.15;notes.push('Lặng gió 0.15x')}
  else{
   const m=s.match(/gio\s*(\d+(?:\.\d+)?)/)
   if(m){state.windMult=clamp(+m[1],0,3.5);notes.push(`Gió ${state.windMult.toFixed(1)}x`)}
  }
  if(/tat vat ly|physics off|cung/.test(s)){state.physicsEnabled=false;notes.push('Tắt vật lý tóc/khăn')}
  else if(/bat vat ly|physics on/.test(s)){state.physicsEnabled=true;notes.push('Bật vật lý 240Hz')}
  if(/zoom can|can mat|close|zoom in|lai gan/.test(s)){state.cam.zoom=.68;state.cam.panY=.08;notes.push('Zoom cận cảnh')}
  else if(/toan canh|zoom out|ra xa|wide/.test(s)){state.cam.zoom=1.35;state.cam.panY=0;notes.push('Góc máy rộng')}
  if(/cham|slow|0\.25/.test(s)){state.timeScale=.25;notes.push('Slow-mo 0.25x')}
  else if(/binh thuong|1x|normal speed/.test(s)){state.timeScale=1;notes.push('Tốc độ 1x')}

  // Facial quick mutations
  const who=/\banh\b|boy|nam/.test(s)?'anh':'em'
  if(/cuoi tuoi|happy|joy|vui/.test(s)){
   state.faceOverride[who]=[1,0,0,0,0,0,0,.35,0];notes.push(`${who==='em'?'Em':'Anh'} cười tươi`)
  }else if(/ngac nhien|surprise|bat ngo/.test(s)){
   state.faceOverride[who]=[0,0,1,0,0,0,0,.85,0];notes.push(`${who==='em'?'Em':'Anh'} ngạc nhiên`)
  }else if(/nham mat|blink|sleep/.test(s)){
   state.faceOverride[who]=[0,.8,0,0,1,0,0,.1,0];notes.push(`${who==='em'?'Em':'Anh'} nhắm mắt`)
  }else if(/mim cuoi|soft smile|diu/.test(s)){
   state.faceOverride[who]=[0,1,0,0,0,0,0,.15,0];notes.push(`${who==='em'?'Em':'Anh'} mỉm cười`)
  }

  if(!notes.length){const msg='Thử: "hoàng hôn", "bão tuyết", "cực quang", "clay", "điện ảnh", "pha lê", "gió mạnh", "zoom cận", "em cười tươi", "reset"';if(els.msg)els.msg.textContent=msg;return {ok:false,msg}}
  pushHistory(text,prev)
  const msg=notes.join(' · ')
  if(els.msg)els.msg.textContent=msg
  syncUI();hooks.redraw()
  return {ok:true,msg}
 }

 function undo(){
  const last=state.history.pop()
  if(!last)return false
  restore(last.prev);syncUI();hooks.redraw();return true
 }

 // Query-param preset/style support so headless tools/shoot.mjs can capture any World Director mode cleanly!
 const qPreset=q.get('preset'),qStyle=q.get('style'),qPrompt=q.get('prompt')
 if(qPreset&&WORLD_PRESETS[qPreset])applyPreset(qPreset)
 if(qStyle!=null&&Number.isFinite(+qStyle))state.styleMode=clamp(+qStyle,0,3)
 if(qPrompt)prompt(qPrompt)

 // Apply overrides onto frame look, pose, and camera
 function applyToLook(look,fwColor,fwFlash){
  if(state.dusk!=null)look.dusk=state.dusk
  if(state.night!=null)look.night=state.night
  if(state.aurora!=null)look.aurora=state.aurora
  look.sunWarmth=state.sunWarmth
  look.snowDensity=state.snowDensity
  look.styleMode=state.styleMode
  const boost=state.fwBoost||0
  const totalFlash=Math.min(1.4,(fwFlash||0)+boost)
  look.fwFlash=totalFlash
  if(state.fwColor&&boost>(fwFlash||0)*.5)look.fwColor=C(state.fwColor)
  else if(fwColor)look.fwColor=fwColor
  return look
 }

 function applyToPose(who,P){
  const ov=state.faceOverride[who]
  if(ov&&P?.face)for(let i=0;i<9;i++)if(ov[i]!=null)P.face[i]=ov[i]
  return P
 }

 function applyToCamera(camera,lookAtVec,physicsCam){
  const {fovDelta,zoom,panX,panY}=state.cam
  if(physicsCam){
   camera.position.y+=physicsCam.camOffsetY
   if(physicsCam.camRoll){
    const up=camera.up.clone(),dir=lookAtVec.clone().sub(camera.position).normalize()
    up.applyAxisAngle(dir,physicsCam.camRoll)
    camera.up.copy(up)
   }
  }
  if(zoom!==1||panX||panY||fovDelta){
   const target=lookAtVec.clone().add(new T.Vector3(panX,panY,0))
   camera.position.sub(target).multiplyScalar(zoom).add(target)
   camera.lookAt(target)
   camera.fov=clamp(camera.fov+fovDelta,14,52)
   camera.updateProjectionMatrix()
  }
 }

 function exportPatchJSON(){
  return JSON.stringify({
   atSeconds:+hooks.getClock().toFixed(2),
   preset:state.preset,
   atmosphere:{dusk:state.dusk,night:state.night,aurora:state.aurora,sunWarmth:state.sunWarmth,snowDensity:state.snowDensity},
   physics:{enabled:state.physicsEnabled,windMult:state.windMult,windDir:state.windDir},
   look:{styleMode:STYLE_LABELS[state.styleMode],moodTint:state.moodTint,fwBoost:state.fwBoost,fwColor:state.fwColor},
   camera:state.cam,
   faceOverride:state.faceOverride
  },null,2)
 }

 // ---- Build clean docked Director Studio UI (ONLY injected when opened via ?studio=1 or Shift+D; never in default gift!)
 function ensureUI(){
  if(panel||headless)return
  const style=document.createElement('style')
  style.textContent=`
   #aw-studio{position:fixed;top:12px;right:12px;bottom:12px;width:min(336px,calc(100vw - 24px));z-index:999;display:flex;flex-direction:column;gap:8px;padding:12px;border-radius:16px;background:rgba(10,17,34,.92);border:1px solid rgba(244,211,152,.28);color:#f4ecdc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;font-size:12px;backdrop-filter:blur(14px);box-shadow:0 20px 50px rgba(0,0,0,.6);overflow:auto}
   #aw-studio.hidden{display:none}
   #aw-studio *{box-sizing:border-box}
   .aw-top{display:flex;align-items:center;justify-content:space-between;gap:8px;border-bottom:1px solid rgba(255,255,255,.1);padding-bottom:8px}
   .aw-title{font-weight:700;font-size:13px;letter-spacing:.02em;color:#ffe4a8}
   .aw-sub{font-size:10.5px;color:#93acd3;margin-top:1px}
   .aw-x{background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.15);color:#fff;border-radius:8px;width:26px;height:26px;cursor:pointer}
   .aw-prompt-row{display:flex;gap:5px}
   .aw-prompt-row input{flex:1;min-width:0;padding:7px 9px;border-radius:10px;border:1px solid rgba(244,211,152,.32);background:rgba(6,12,26,.85);color:#fff;font-size:12px;outline:none}
   .aw-prompt-row input:focus{border-color:#f4d398}
   .aw-btn{padding:6px 10px;border-radius:9px;border:1px solid rgba(244,211,152,.35);background:rgba(244,211,152,.14);color:#ffe8b8;font-size:11.5px;font-weight:600;cursor:pointer;white-space:nowrap}
   .aw-btn:hover{background:rgba(244,211,152,.24)}
   .aw-btn.on{background:#f4d398;color:#151d30;border-color:#fff2cf}
   .aw-msg{font-size:11px;color:#8ee8c8;min-height:14px}
   .aw-trail{display:flex;flex-wrap:wrap;gap:4px}
   .aw-chip{font-size:10.5px;padding:2px 7px;border-radius:999px;background:rgba(120,175,255,.16);border:1px solid rgba(140,195,255,.28);color:#cfe4ff}
   .aw-tabs{display:grid;grid-template-columns:repeat(3,1fr);gap:4px}
   .aw-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:5px}
   .aw-grid4{display:grid;grid-template-columns:repeat(4,1fr);gap:4px}
   .aw-sec{display:flex;flex-direction:column;gap:6px;padding:8px;border-radius:11px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.07)}
   .aw-lbl{font-size:10.5px;text-transform:uppercase;letter-spacing:.08em;color:#9eb5dc;display:flex;justify-content:space-between}
   .aw-row{display:flex;align-items:center;gap:6px}
   .aw-row input[type=range]{flex:1;accent-color:#f4d398}
   .aw-val{font-variant-numeric:tabular-nums;min-width:36px;text-align:right;color:#ffe6b2;font-size:11px}
   .aw-hud{display:grid;grid-template-columns:1fr 1fr;gap:4px 8px;font-variant-numeric:tabular-nums;font-size:11px;color:#b8cceb}
   .aw-hud b{color:#ffe6aa;font-weight:600}
   #aw-fab{position:fixed;right:12px;top:12px;z-index:998;padding:6px 11px;border-radius:999px;border:1px solid rgba(244,211,152,.45);background:rgba(14,24,48,.88);color:#ffe6aa;font-size:11.5px;font-weight:600;cursor:pointer;backdrop-filter:blur(8px)}
   #aw-fab.hidden{display:none}
  `
  document.head.appendChild(style)

  const fab=document.createElement('button')
  fab.id='aw-fab';fab.type='button';fab.textContent='✦ Studio 3D';fab.className='hidden'
  fab.onclick=()=>setOpen(true)
  document.body.appendChild(fab)

  panel=document.createElement('aside')
  panel.id='aw-studio';panel.className='hidden'
  panel.innerHTML=`
   <div class="aw-top">
    <div><div class="aw-title">✦ Animating Worlds · Local Studio</div><div class="aw-sub">240Hz Verlet Cloth/Hair · 480Hz Ski · Live Mutator</div></div>
    <button class="aw-x" id="aw-close" title="Đóng (Shift+D)">✕</button>
   </div>
   <div class="aw-prompt-row">
    <input id="aw-prompt" placeholder='Gõ lệnh: "bão tuyết", "cực quang", "clay", "em cười"...'/>
    <button class="aw-btn" id="aw-go">Áp dụng</button>
    <button class="aw-btn" id="aw-undo" title="Hoàn tác">↶</button>
   </div>
   <div class="aw-msg" id="aw-msg">Sẵn sàng — Shift+D để ẩn/hiện Studio.</div>
   <div class="aw-trail" id="aw-trail"></div>

   <div class="aw-sec">
    <div class="aw-lbl"><span>Timeline & Vật lý</span><span id="aw-tval">0.0s</span></div>
    <div class="aw-row"><input id="aw-scrub" type="range" min="0" max="203.5" step="0.1" value="0"/></div>
    <div class="aw-grid4">
     <button class="aw-btn" id="aw-play">⏯ Chạy</button>
     <button class="aw-btn" id="aw-slow">0.25x</button>
     <button class="aw-btn on" id="aw-phys">Vật lý ON</button>
     <button class="aw-btn" id="aw-reset">Reset</button>
    </div>
    <div class="aw-hud" id="aw-hud">
     <span>Tóc 240Hz: <b id="aw-hcm">0.0 cm</b></span>
     <span>Khăn 240Hz: <b id="aw-scm">0.0 cm</b></span>
     <span>Gió 3D: <b id="aw-wspd">0.0 m/s</b></span>
     <span>Trượt 480Hz: <b id="aw-ski">0.0 m/s</b></span>
     <span>Tam giác: <b id="aw-tri">0</b></span>
     <span>Draw calls: <b id="aw-dc">0</b></span>
    </div>
   </div>

   <div class="aw-tabs">
    <button class="aw-btn on" data-tab="world">Thế giới</button>
    <button class="aw-btn" data-tab="face">Nhân vật</button>
    <button class="aw-btn" data-tab="cam">Camera</button>
   </div>

   <div class="aw-sec" id="aw-tab-world">
    <div class="aw-lbl"><span>Khí hậu & Ánh sáng (Non-destructive)</span></div>
    <div class="aw-grid" id="aw-presets"></div>
    <div class="aw-lbl"><span>Chất liệu Render</span></div>
    <div class="aw-grid4" id="aw-styles"></div>
    <div class="aw-lbl"><span>Gió 3D (Tóc + Khăn + Cây + Tuyết + Audio)</span><span class="aw-val" id="aw-wind-v">1.0x</span></div>
    <div class="aw-row"><input id="aw-wind" type="range" min="0" max="3.5" step="0.05" value="1"/></div>
    <div class="aw-lbl"><span>Mật độ tuyết rơi</span><span class="aw-val" id="aw-snow-v">1.0x</span></div>
    <div class="aw-row"><input id="aw-snow" type="range" min="0" max="2.4" step="0.05" value="1"/></div>
    <div class="aw-lbl"><span>Cực quang (Aurora)</span><span class="aw-val" id="aw-aur-v">Auto</span></div>
    <div class="aw-row"><input id="aw-aur" type="range" min="-0.05" max="1" step="0.05" value="-0.05"/></div>
   </div>

   <div class="aw-sec" id="aw-tab-face" style="display:none">
    <div class="aw-row" style="justify-content:space-between">
     <div class="aw-row">
      <button class="aw-btn on" data-who="em">Em (Linh)</button>
      <button class="aw-btn" data-who="anh">Anh (Tú)</button>
     </div>
     <button class="aw-btn" id="aw-face-clr">Bỏ ghi đè</button>
    </div>
    <div id="aw-face-sliders" style="display:flex;flex-direction:column;gap:5px"></div>
   </div>

   <div class="aw-sec" id="aw-tab-cam" style="display:none">
    <div class="aw-lbl"><span>Zoom khoảng cách</span><span class="aw-val" id="aw-cz-v">1.00x</span></div>
    <div class="aw-row"><input id="aw-cz" type="range" min="0.55" max="1.65" step="0.02" value="1"/></div>
    <div class="aw-lbl"><span>FOV Ống kính</span><span class="aw-val" id="aw-cf-v">+0°</span></div>
    <div class="aw-row"><input id="aw-cf" type="range" min="-10" max="20" step="1" value="0"/></div>
    <div class="aw-lbl"><span>Dịch khung X / Y</span><span class="aw-val" id="aw-cp-v">0, 0</span></div>
    <div class="aw-row"><input id="aw-cpx" type="range" min="-1.2" max="1.2" step="0.02" value="0"/><input id="aw-cpy" type="range" min="-0.6" max="0.8" step="0.02" value="0"/></div>
    <button class="aw-btn" id="aw-copy">📋 Sao chép Patch JSON</button>
   </div>
  `
  document.body.appendChild(panel)
  els={
   fab,msg:panel.querySelector('#aw-msg'),trail:panel.querySelector('#aw-trail'),
   input:panel.querySelector('#aw-prompt'),scrub:panel.querySelector('#aw-scrub'),tval:panel.querySelector('#aw-tval'),
   slow:panel.querySelector('#aw-slow'),phys:panel.querySelector('#aw-phys'),
   wind:panel.querySelector('#aw-wind'),windV:panel.querySelector('#aw-wind-v'),
   snow:panel.querySelector('#aw-snow'),snowV:panel.querySelector('#aw-snow-v'),
   aur:panel.querySelector('#aw-aur'),aurV:panel.querySelector('#aw-aur-v'),
   cz:panel.querySelector('#aw-cz'),czV:panel.querySelector('#aw-cz-v'),
   cf:panel.querySelector('#aw-cf'),cfV:panel.querySelector('#aw-cf-v'),
   cpx:panel.querySelector('#aw-cpx'),cpy:panel.querySelector('#aw-cpy'),cpV:panel.querySelector('#aw-cp-v'),
   presetsBox:panel.querySelector('#aw-presets'),stylesBox:panel.querySelector('#aw-styles'),
   faceBox:panel.querySelector('#aw-face-sliders'),
   hcm:panel.querySelector('#aw-hcm'),scm:panel.querySelector('#aw-scm'),wspd:panel.querySelector('#aw-wspd'),
   ski:panel.querySelector('#aw-ski'),tri:panel.querySelector('#aw-tri'),dc:panel.querySelector('#aw-dc')
  }

  // Preset buttons
  for(const [k,p] of Object.entries(WORLD_PRESETS)){
   const b=document.createElement('button')
   b.className='aw-btn';b.dataset.preset=k;b.textContent=p.label
   b.onclick=()=>{applyPreset(k,p.label);els.msg.textContent='Preset: '+p.label}
   els.presetsBox.appendChild(b)
  }
  // Style buttons
  STYLE_LABELS.forEach((lbl,i)=>{
   const b=document.createElement('button')
   b.className='aw-btn';b.dataset.style=String(i);b.textContent=lbl
   b.onclick=()=>{pushHistory(lbl,snapshot());state.styleMode=i;els.msg.textContent='Chất liệu: '+lbl;syncUI();hooks.redraw()}
   els.stylesBox.appendChild(b)
  })
  // Face morph sliders
  FACE_KEYS.forEach((k,idx)=>{
   const isLook=k==='LookX'||k==='LookY'
   const wrap=document.createElement('div')
   wrap.innerHTML=`<div class="aw-lbl"><span>${k}</span><span class="aw-val" data-fv="${idx}">Auto</span></div>
    <div class="aw-row"><input type="range" data-fi="${idx}" min="${isLook?-1:0}" max="1" step="0.05" value="0"/></div>`
   const inp=wrap.querySelector('input')
   inp.oninput=()=>{
    if(!state.faceOverride[activeActor])state.faceOverride[activeActor]=Array(9).fill(null)
    state.faceOverride[activeActor][idx]=+inp.value
    syncUI();hooks.redraw()
   }
   els.faceBox.appendChild(wrap)
  })

  const runPrompt=()=>{
   const r=prompt(els.input.value)
   els.msg.textContent=r.msg
   if(r.ok)els.input.value=''
  }
  panel.querySelector('#aw-close').onclick=()=>setOpen(false)
  panel.querySelector('#aw-go').onclick=runPrompt
  els.input.onkeydown=e=>{if(e.key==='Enter'){e.stopPropagation();runPrompt()}}
  panel.querySelector('#aw-undo').onclick=()=>{els.msg.textContent=undo()?'Đã hoàn tác 1 bước.':'Không còn bước để hoàn tác.'}
  panel.querySelector('#aw-reset').onclick=()=>{els.msg.textContent=prompt('reset').msg}
  panel.querySelector('#aw-play').onclick=()=>hooks.togglePause()
  els.slow.onclick=()=>{state.timeScale=state.timeScale<.5?1:.25;syncUI()}
  els.phys.onclick=()=>{state.physicsEnabled=!state.physicsEnabled;syncUI();hooks.redraw()}
  els.scrub.oninput=()=>{hooks.setClock(+els.scrub.value)}
  els.wind.oninput=()=>{state.windMult=+els.wind.value;syncUI();hooks.redraw()}
  els.snow.oninput=()=>{state.snowDensity=+els.snow.value;syncUI();hooks.redraw()}
  els.aur.oninput=()=>{const v=+els.aur.value;state.aurora=v<0?null:v;if(v>=0&&state.night==null)state.night=1;syncUI();hooks.redraw()}
  els.cz.oninput=()=>{state.cam.zoom=+els.cz.value;syncUI();hooks.redraw()}
  els.cf.oninput=()=>{state.cam.fovDelta=+els.cf.value;syncUI();hooks.redraw()}
  els.cpx.oninput=()=>{state.cam.panX=+els.cpx.value;syncUI();hooks.redraw()}
  els.cpy.oninput=()=>{state.cam.panY=+els.cpy.value;syncUI();hooks.redraw()}
  panel.querySelector('#aw-face-clr').onclick=()=>{state.faceOverride[activeActor]=null;syncUI();hooks.redraw()}
  panel.querySelector('#aw-copy').onclick=async()=>{
   const txt=exportPatchJSON()
   try{await navigator.clipboard.writeText(txt);els.msg.textContent='Đã sao chép Patch JSON vào clipboard!'}
   catch{console.log(txt);els.msg.textContent='Đã in Patch JSON ra Console!'}
  }
  panel.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{
   activeTab=b.dataset.tab
   panel.querySelectorAll('[data-tab]').forEach(x=>x.classList.toggle('on',x===b))
   for(const id of ['world','face','cam'])panel.querySelector('#aw-tab-'+id).style.display=id===activeTab?'flex':'none'
  })
  panel.querySelectorAll('[data-who]').forEach(b=>b.onclick=()=>{
   activeActor=b.dataset.who
   panel.querySelectorAll('[data-who]').forEach(x=>x.classList.toggle('on',x===b))
   syncUI()
  })
 }

 function syncUI(){
  if(!panel)return
  els.presetsBox.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.preset===state.preset))
  els.stylesBox.querySelectorAll('button').forEach(b=>b.classList.toggle('on',+b.dataset.style===state.styleMode))
  els.slow.classList.toggle('on',state.timeScale<.5)
  els.phys.classList.toggle('on',state.physicsEnabled)
  els.phys.textContent=state.physicsEnabled?'Vật lý ON':'Vật lý OFF'
  els.wind.value=String(state.windMult);els.windV.textContent=state.windMult.toFixed(2)+'x'
  els.snow.value=String(state.snowDensity);els.snowV.textContent=state.snowDensity.toFixed(2)+'x'
  els.aur.value=String(state.aurora==null?-0.05:state.aurora);els.aurV.textContent=state.aurora==null?'Auto':Math.round(state.aurora*100)+'%'
  els.cz.value=String(state.cam.zoom);els.czV.textContent=state.cam.zoom.toFixed(2)+'x'
  els.cf.value=String(state.cam.fovDelta);els.cfV.textContent=(state.cam.fovDelta>=0?'+':'')+state.cam.fovDelta+'°'
  els.cpx.value=String(state.cam.panX);els.cpy.value=String(state.cam.panY);els.cpV.textContent=`${state.cam.panX.toFixed(2)}, ${state.cam.panY.toFixed(2)}`
  const recent=state.history.slice(-6),hiddenN=state.history.length-recent.length
  els.trail.innerHTML=(hiddenN>0?`<span class="aw-chip" style="opacity:.65">+${hiddenN}</span>`:'')
   +recent.map((h,i)=>`<span class="aw-chip">${hiddenN+i+1}. ${h.label}</span>`).join('')
  const ov=state.faceOverride[activeActor]
  els.faceBox.querySelectorAll('input[data-fi]').forEach(inp=>{
   const i=+inp.dataset.fi,v=ov?.[i]
   const lbl=els.faceBox.querySelector(`[data-fv="${i}"]`)
   if(v==null){inp.value='0';if(lbl)lbl.textContent='Auto'}
   else{inp.value=String(v);if(lbl)lbl.textContent=v.toFixed(2)}
  })
 }

 function setOpen(open){
  if(headless)return
  ensureUI()
  isOpen=!!open
  panel.classList.toggle('hidden',!isOpen)
  els.fab.classList.toggle('hidden',isOpen||!wantOpen)
  if(isOpen)syncUI()
 }

 let lastHud=0
 function tickHUD(clock){
  if(!isOpen||!panel)return
  const now=performance.now()
  if(now-lastHud<90)return
  lastHud=now
  const len=hooks.getLength()
  if(els.scrub.max!==String(len))els.scrub.max=String(len)
  if(document.activeElement!==els.scrub)els.scrub.value=String(clock)
  els.tval.textContent=`${clock.toFixed(1)}s / ${len.toFixed(1)}s`
  const tel=hooks.getTelemetry(),ri=hooks.getRenderInfo()
  if(tel){
   els.hcm.textContent=tel.hairTipCm.toFixed(1)+' cm'
   els.scm.textContent=tel.scarfTipCm.toFixed(1)+' cm'
   els.wspd.textContent=tel.windSpeed.toFixed(2)+' m/s'
   els.ski.textContent=tel.skiSpeed.toFixed(2)+' m/s'
  }
  if(ri){
   els.tri.textContent=Math.round(ri.triangles/1000)+'k'
   els.dc.textContent=String(ri.calls)
  }
 }

 if(!headless){
  addEventListener('keydown',e=>{
   if(e.shiftKey&&(e.key==='D'||e.key==='d')&&!e.target?.closest?.('input,textarea')){
    e.preventDefault();setOpen(!isOpen)
   }
  })
  if(wantOpen)setTimeout(()=>setOpen(true),60)
 }

 const api={
  state,presets:WORLD_PRESETS,
  bind(h){Object.assign(hooks,h);if(isOpen)syncUI()},
  applyPreset,prompt,undo,setOpen,
  applyToLook,applyToPose,applyToCamera,tickHUD,exportPatchJSON
 }
 window.worldDirector=api
 return api
}
