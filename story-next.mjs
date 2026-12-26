// Complete continuation from Scene 5 through Scene 18 (34 s -> 128 s, EXTRA = 94 s) on one seamless clock.
// Pure functions of absolute time t (no accumulated state, no Math.random), so scrubbing, shooting, and looping always match.
import * as T from 'three'
import {find,hold} from './rig.mjs'
import {pose} from './story-actor.mjs?v=2027v33'
import {setupAnimeLook} from './anime-look.mjs?v=2027v35'
import {setupInteract} from './interact.mjs?v=2027v35'
import {createCafe,CAFE_X,CAFE_Z} from './set-cafe.mjs?v=2027v33'
import {createOutdoorActs} from './set-acts.mjs?v=2027v33'
import {getMountainSteps,SUMMIT,TRAIL_FOOT,ANH_BASE,STEP_T0,STEP_DT} from './set-mountain.mjs?v=2027v33'
import {climb,onHill,climbing,poleGrip} from './climb.mjs?v=2027v35'
import {HUG,BUBBLES} from './bubbles.mjs?v=2027v31'
import {createWorldFoley} from './world-audio.mjs'
import {createAlpineChalet} from './artisan-props.mjs'

export const EXTRA=195 // 34 s -> 229 s (unhurried pacing + interactive Cocoa walk & 2026 journey transition!)

// Exact monotonic piecewise pacing map: keeps Scenes 1–8 (0..58.5 s) 1:1 untouched, adds interactive Cocoa & 2026 transition beats & stretches Scenes 9–18!
const PACE_ANCHORS=[
 [0,0],[58.5,58.5],[60.2,64.5],[62.0,70.3],[73.2,82.7],[79.6,90.7],[87.8,100.9],[90.2,104.3],
 [96.4,113.9],[97.6,115.9],[103.0,122.7],[117.6,147.9],[118.25,152.4],[119.65,155.4],[121.2,157.6],
 [131.65,171.4],[137.8,179.8],[140.8,183.6],[152.0,195.5],[159.5,229]
]
export function toNewT(oldT){
 if(oldT<=PACE_ANCHORS[0][0])return PACE_ANCHORS[0][1]
 for(let i=1;i<PACE_ANCHORS.length;i++){
  const [a0,b0]=PACE_ANCHORS[i-1],[a1,b1]=PACE_ANCHORS[i]
  if(oldT<=a1)return b0+(oldT-a0)/(a1-a0)*(b1-b0)
 }
 const last=PACE_ANCHORS[PACE_ANCHORS.length-1];return last[1]+(oldT-last[0])
}
export function toBaseT(newT){
 if(newT<=PACE_ANCHORS[0][1])return PACE_ANCHORS[0][0]
 for(let i=1;i<PACE_ANCHORS.length;i++){
  const [a0,b0]=PACE_ANCHORS[i-1],[a1,b1]=PACE_ANCHORS[i]
  if(newT<=b1)return a0+(newT-b0)/(b1-b0)*(a1-a0)
 }
 const last=PACE_ANCHORS[PACE_ANCHORS.length-1];return last[0]+(newT-last[1])
}

export {climb,onHill,climbing}
// Set pieces a painted plate may stand in for (see scene-plates.mjs).
export const sets=()=>({cafe:cafe?.group,village:villageGroup,pineLights,honest:outdoorActs?.honestGroup})
export const ready=()=>Promise.all([outdoorActs?.hillReady,cafe?.cocoaReady].filter(Boolean))
// A key given in film time instead of base time.
const at=(t,p)=>[toBaseT(t),p]
const mapKeys=ks=>ks.map(([kt,v])=>[+toNewT(kt).toFixed(3),v])

const V=(...a)=>new T.Vector3(...a),C=c=>new T.Color(c),sin=Math.sin,cos=Math.cos,PI=Math.PI
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x))
const ss=(t,a,b)=>{const x=clamp((t-a)/(b-a));return x*x*(3-2*x)}
const hash=i=>{const s=sin(i*127.1+3.7)*43758.5453;return s-Math.floor(s)}
// Convert a desired world-space direction into an actor's local frame rotated by yaw.
const loc=(yaw,[x,y,z])=>[x*cos(yaw)-z*sin(yaw),y,x*sin(yaw)+z*cos(yaw)]

// ---- Reusable hand presets
// Scene 5 warm overhand clasp (Anh's right hand wraps gently over top/side of Em's left hand, thumb locked warmly over Em's glove back)
const claspL=(yaw,curl=.24)=>({
 Lf:loc(yaw,[.70,-.66,.26]),Lp:loc(yaw,[.44,.22,-.87]),Le:loc(yaw,[-.78,.12,-.62]),Lc:[1,curl,.02]
})
const claspR=(yaw,curl=.52)=>({
 Rf:loc(yaw,[-.64,-.74,-.16]),Rp:loc(yaw,[-.30,-.16,.94]),Re:loc(yaw,[.78,.16,-.60]),Rc:[1,curl,.02]
})
// Outer-hand fist holding a party popper tilted ~24° outward & up (Burst points along Hand +Z)
const POP_R={Rf:[-.34,.22,1],Rp:[.86,.51,0],Rc:[1,.92,0],Re:[-1,-.55,-.25]}
const POP_L={Lf:[.34,.22,1],Lp:[-.86,.51,0],Lc:[1,.92,0],Le:[1,-.55,-.25]}
const POP_R_PRE={Rf:[-.34,.22,1],Rp:[.86,.51,0],Rc:[0,.35,0],Re:[-.8,-.3,-.5]}
const POP_L_PRE={Lf:[.34,.22,1],Lp:[-.86,.51,0],Lc:[0,.35,0],Le:[.8,-.3,-.5]}
// Cozy mug hold & open friendly wave presets
const MUG_L={Lf:[.2,.15,1],Lp:[-1,0,0],Lc:[.85,.72,0],Le:[.85,-.4,-.35]}
const MUG_R={Rf:[-.2,.15,1],Rp:[1,0,0],Rc:[.85,.72,0],Re:[-.85,-.4,-.35]}
const WAVE_R={Rf:[-.35,1,.1],Rp:[.15,.08,1],Rc:[1,.04,.85],Re:[-1,-.55,-.2]}
const WAVE_L={Lf:[.35,1,.1],Lp:[-.15,.08,1],Lc:[1,.04,.85],Le:[1,-.55,-.2]}
const RELAX_L={Lh:[.29,.50,.05],Le:[.5,0,-1],Lf:[0,-1,0],Lp:[-1,0,0],Lc:[0,.25,0]}
const RELAX_R={Rh:[-.29,.50,.05],Re:[-.5,0,-1],Rf:[0,-1,0],Rp:[1,0,0],Rc:[0,.25,0]}
const CLAP_HANDS={Lh:[.075,.68,.26],Le:[1,-.7,-.2],Lf:[-.15,.75,.65],Lp:[-1,0,.1],Lc:[1,.05,0],Rh:[-.075,.68,.26],Re:[-1,-.7,-.2],Rf:[.15,.75,.65],Rp:[1,0,.1],Rc:[1,.05,0]}

// ---- Expressions [Joy, SoftSmile, Surprise, Wail, Blink, LookX, LookY, BrowUp, Worry]
const SOFT_EM=[0,1,0,0,0,.35,.15,.15,0]
const SOFT_ANH=[0,1,0,0,0,-.35,-.15,.15,0]
const EXCITED=[.65,.35,0,0,0,0,.08,.45,0]
const JOY_EM=[1,0,0,0,0,.03,.08,.50,0]
const JOY_ANH=[1,0,0,0,0,-.03,.08,.48,0]
const WATCH_EM=[.15,.85,0,0,0,.04,.55,.22,0]
const WATCH_ANH=[.15,.85,0,0,0,-.04,.55,.22,0]
const BLISS_JOY=[1,0,0,0,1,0,.05,.38,0]
const SIP_FACE=[0,1,0,0,1,0,0,.12,0]
const SURP_EM=[0,0,.85,0,0,.65,.1,.85,0]
const SURP_ANH=[0,0,.85,0,0,-.65,.1,.85,0]
const NOTE_EM=[0,1,0,0,0,.15,-.55,.12,0]
const NOTE_ANH=[0,1,0,0,0,-.15,-.55,.12,0]
const HONEST_EM=[0,1,0,0,0,.35,.05,.18,0]
const HONEST_ANH=[0,1,0,0,0,-.35,.05,.18,0]

// ---- Em poses (34 s -> 191.5 s, seamlessly retimed via mapKeys!)
export const em=last=>mapKeys([
 // === Scene 5: ReachClasp (34.0–38.8 s) ===
 [34.35,pose(last,{at:[-.38,0,.30],yaw:[.52],spine:[.02,.02,0],head:[-.09,.16,-.09],...claspL(.52,.18),Lc:[0,.18,.02],face:SOFT_EM})],
 [34.95,pose(last,{at:[-.40,0,.28],yaw:[.44],spine:[.07,.06,0],head:[-.08,.14,-.08],...claspL(.44,.20),Lc:[.50,.20,.02],face:SOFT_EM})],
 [35.45,pose(last,{at:[-.42,0,.26],yaw:[.38],spine:[.10,.08,0],head:[-.08,.12,-.08],...claspL(.38,.20),face:SOFT_EM})],
 [36.35,pose(last,{at:[-.42,0,.26],yaw:[.36],spine:[.11,.08,-.01],head:[-.07,.12,-.09],...claspL(.36,.28),face:[.15,.85,0,0,0,.35,.12,.18,0]})],
 [37.45,pose(last,{at:[-.42,0,.26],yaw:[.36],spine:[.10,.07,0],head:[-.07,.11,-.08],...claspL(.36,.25),face:[.12,.88,0,0,0,.28,.12,.18,0]})],
 [38.00,pose(last,{at:[-.40,0,.28],yaw:[.32],spine:[.08,.05,0],head:[-.07,.09,-.07],...claspL(.32,.28),face:[.15,.85,0,0,0,.22,.10,.18,0]})],

 // === Scene 6: RaisePop (38.8–47.0 s) ===
 [38.70,pose(last,{at:[-.385,0,.29],yaw:[.18],spine:[.02,0,0],head:[-.05,.04,-.04],...claspL(.18,.32),...POP_R_PRE,Rh:[-.32,.52,.08],face:[.35,.65,0,0,0,.05,.05,.25,0]})],
 [39.50,pose(last,{at:[-.375,0,.30],yaw:[.09],hips:[0,-.012,0],spine:[0,0,0],head:[-.04,-.04,-.03],...claspL(.09,.36),...POP_R,Rh:[-.38,.76,.16],face:EXCITED})],
 [40.15,pose(last,{at:[-.375,0,.30],yaw:[.09],hips:[0,-.034,0],spine:[.04,0,.02],head:[.02,-.06,-.04],...claspL(.09,.38),...POP_R,Rh:[-.39,.88,.15],face:[.72,.28,0,0,0,.02,.05,.52,0]})],
 [40.58,pose(last,{at:[-.375,0,.30],yaw:[.08],hips:[0,.008,0],spine:[-.05,0,-.02],head:[-.09,-.05,-.05],...claspL(.08,.38),...POP_R,Rh:[-.42,1.02,.13],face:JOY_EM})],
 [41.15,pose(last,{at:[-.375,0,.30],yaw:[.08],hips:[0,-.014,0],spine:[-.03,0,-.02],head:[-.08,-.05,-.05],...claspL(.08,.38),...POP_R,Rh:[-.41,.99,.13],face:JOY_EM})],
 [42.80,pose(last,{at:[-.375,0,.30],yaw:[.08],hips:[0,-.010,0],spine:[-.03,0,-.01],head:[-.09,-.04,-.04],...claspL(.08,.38),...POP_R,Rh:[-.42,1.01,.13],face:JOY_EM})],
 [44.10,pose(last,{at:[-.375,0,.30],yaw:[.08],hips:[0,-.012,0],spine:[-.02,0,0],head:[-.09,-.04,-.04],...claspL(.08,.38),...POP_R,Rh:[-.40,.94,.13],face:[.88,.12,0,0,0,.04,.18,.42,0]})],
 [45.10,pose(last,{at:[-.375,0,.30],yaw:[.08],hips:[0,-.012,0],spine:[0,0,0],head:[-.12,-.02,-.02],...claspL(.08,.38),...POP_R,Rc:[.6,.55,0],Rh:[-.33,.60,.10],face:[.45,.55,0,0,0,.04,.35,.28,0]})],
 [45.90,pose(last,{at:[-.375,0,.30],yaw:[.08],hips:[0,-.012,0],spine:[-.02,0,0],head:[-.15,0,-.02],...claspL(.08,.36),...POP_R_PRE,Rc:[0,.26,0],Rh:[-.30,.50,.06],face:WATCH_EM})],
 [47.00,pose(last,{at:[-.375,0,.30],yaw:[.08],hips:[0,-.012,0],spine:[-.03,0,0],head:[-.18,0,-.02],...claspL(.08,.36),...RELAX_R,face:WATCH_EM})],

 // === Scenes 7–8: WatchSky & LookAtHer (47.0–59.0 s) ===
 [49.40,pose(last,{at:[-.375,0,.30],yaw:[.06],spine:[-.05,0,0],head:[-.26,.02,-.02],...claspL(.06,.34),...RELAX_R,face:WATCH_EM})],
 [53.00,pose(last,{at:[-.375,0,.30],yaw:[.06],spine:[-.05,0,0],head:[-.28,.04,-.03],...claspL(.06,.34),...RELAX_R,face:[.2,.8,0,0,0,.06,.6,.25,0]})],
 [58.50,pose(last,{at:[-.375,0,.30],yaw:[.06],spine:[-.04,0,0],head:[-.24,.04,-.02],...claspL(.06,.34),...RELAX_R,face:[.2,.8,0,0,0,.05,.55,.22,0]})],

 // === Transition 8 -> 9: Em shivers from winter cold ("Trời lạnh quá… mình đi uống cacao nóng đi!"), then on click clasps Anh's hand & walks hand-in-hand to "CaCao Nóng 2027"! ===
 [58.95,pose(last,{at:[-.38,0,.30],yaw:[.18],spine:[.04,0,0],head:[-.02,.10,-.04],...RELAX_L,Lh:[.22,.60,.16],...RELAX_R,Rh:[-.22,.60,.16],face:[0,.9,.08,0,0,.28,.08,.28,.22]})],
 [59.35,pose(last,{at:[-.39,0,.30],yaw:[.26],hips:[0,-.022,0],spine:[.11,.04,0],head:[.05,.18,-.08],...RELAX_L,Lh:[.10,.72,.25],Le:[.75,-.8,-.2],Lc:[0,.65,0],...RELAX_R,Rh:[-.10,.72,.25],Re:[-.75,-.8,-.2],Rc:[0,.65,0],face:[0,.84,.12,0,0,.40,.08,.36,.38]})],
 [60.13,pose(last,{at:[-.39,0,.30],yaw:[.26],hips:[0,-.022,0],spine:[.11,.04,0],head:[.05,.18,-.08],...RELAX_L,Lh:[.10,.72,.25],Le:[.75,-.8,-.2],Lc:[0,.65,0],...RELAX_R,Rh:[-.10,.72,.25],Re:[-.75,-.8,-.2],Rc:[0,.65,0],face:[0,.84,.12,0,0,.40,.08,.36,.38]})],
 // Click confirmed! Em beams brightly, reaches left hand right into Anh's offered hand, then both walk truly side-by-side (zero arm stretch!) to Cocoa!
 [60.48,pose(last,{at:[-.37,0,.28],yaw:[.18],hips:[0,-.012,0],spine:[-.01,.02,0],head:[-.04,.16,-.06],...RELAX_L,Lh:[.30,.57,.12],Le:[.35,-.35,-.85],Lc:[0,.52,0],...RELAX_R,Rh:[-.29,.53,.08],face:JOY_EM})],
 [60.82,pose(last,{at:[-.77,0,.03],yaw:[-.62],spine:[.03,0,0],head:[-.03,.12,-.04],...RELAX_L,Le:[.35,-.35,-.85],Lc:[0,.56,0],...RELAX_R,Rh:[-.29,.52,.08],face:JOY_EM})],
 [61.24,pose(last,{at:[-1.90,0,-.13],yaw:[-.62],spine:[.03,0,0],head:[-.03,.10,-.03],...RELAX_L,Le:[.35,-.35,-.85],Lc:[0,.56,0],...RELAX_R,Rh:[-.29,.52,.08],face:JOY_EM})],
 [61.60,pose(last,{at:[-3.12,0,-.06],yaw:[-.32],spine:[.02,0,0],head:[-.02,.08,-.02],...RELAX_L,Le:[.35,-.35,-.85],Lc:[0,.52,0],...RELAX_R,Rh:[-.28,.54,.08],face:[.85,.15,0,0,0,.18,.04,.32,0]})],
 [61.94,pose(last,{at:[CAFE_X-.39,0,CAFE_Z-.02],yaw:[.06],spine:[.01,0,0],head:[-.02,.06,-.02],...RELAX_L,Lh:[.24,.68,.18],...RELAX_R,Rh:[-.24,.62,.12],face:[.75,.25,0,0,0,.12,.04,.30,0]})],

 // === Scene 9: CocoaClink (62.0–67.6 s) ===
 [62.20,pose(last,{at:[CAFE_X-.39,0,CAFE_Z-.02],yaw:[.14],spine:[0,0,0],head:[-.02,.08,-.03],...MUG_L,Lh:[.24,.76,.22],...RELAX_R,Rh:[-.24,.64,.12],face:[.75,.25,0,0,0,.15,.05,.35,0]})],
 [63.85,pose(last,{at:[CAFE_X-.39,0,CAFE_Z-.02],yaw:[.18],spine:[.04,.06,0],head:[-.04,.10,-.06],...MUG_L,Lh:[.28,.83,.25],...RELAX_R,Rh:[-.24,.66,.12],face:BLISS_JOY})],
 [65.40,pose(last,{at:[CAFE_X-.39,0,CAFE_Z-.02],yaw:[.14],spine:[.01,.02,0],head:[-.03,.08,-.04],...MUG_L,Lh:[.24,.78,.23],...RELAX_R,Rh:[-.24,.65,.12],face:JOY_EM})],
 [67.50,pose(last,{at:[CAFE_X-.39,0,CAFE_Z-.02],yaw:[.12],spine:[0,0,0],head:[0,.05,-.02],...MUG_L,Lh:[.21,.78,.23],...RELAX_R,Rh:[-.18,.74,.20],face:[.4,.6,0,0,0,.1,0,.2,0]})],

 // === Scene 10: CocoaSip (67.6–73.2 s — hands cup mug neatly at chin level, ZERO nose/eye clip!) ===
 [69.00,pose(last,{at:[CAFE_X-.39,0,CAFE_Z-.02],yaw:[.10],spine:[.04,0,0],head:[.06,.04,-.04],...MUG_L,Lh:[.22,.82,.30],...MUG_R,Rc:[.6,.5,0],Rh:[-.01,.80,.30],face:SIP_FACE})],
 [70.90,pose(last,{at:[CAFE_X-.39,0,CAFE_Z-.02],yaw:[.10],spine:[.03,0,0],head:[.04,.04,-.04],...MUG_L,Lh:[.22,.83,.30],...MUG_R,Rc:[.6,.5,0],Rh:[-.01,.81,.30],face:SIP_FACE})],
 [72.40,pose(last,{at:[CAFE_X-.39,0,CAFE_Z-.02],yaw:[.14],spine:[0,0,0],head:[-.02,.18,-.03],...MUG_L,Lh:[.16,.78,.24],...MUG_R,Rc:[.5,.45,0],Rh:[-.08,.76,.22],face:[0,1,0,0,0,.45,.05,.2,0]})],

 // === Scene 11: FoamLaugh (73.2–79.6 s) ===
 [73.90,pose(last,{at:[CAFE_X-.39,0,CAFE_Z-.02],yaw:[.22],spine:[-.02,.08,0],head:[-.04,.34,-.05],...MUG_L,Lh:[.18,.78,.24],...MUG_R,Rc:[.4,.4,0],Rh:[-.10,.75,.22],face:SURP_EM})],
 [75.30,pose(last,{at:[CAFE_X-.39,0,CAFE_Z-.02],yaw:[.24],spine:[-.04,.10,-.02],head:[-.08,.36,-.07],...MUG_L,Lh:[.20,.79,.24],...MUG_R,Rc:[.4,.4,0],Rh:[-.12,.76,.22],face:[1,0,0,0,0,.55,.1,.52,0]})],
 [77.60,pose(last,{at:[CAFE_X-.39,0,CAFE_Z-.02],yaw:[.22],spine:[-.02,.08,0],head:[-.06,.32,-.05],...MUG_L,Lh:[.20,.78,.24],...RELAX_R,Rh:[-.14,.74,.20],face:[1,0,0,0,0,.5,.1,.45,0]})],
 [78.90,pose(last,{at:[CAFE_X-.39,0,CAFE_Z-.02],yaw:[.14],spine:[.04,0,0],head:[.10,.14,-.02],...RELAX_L,Lh:[.10,.67,.24],...RELAX_R,Rh:[-.22,.63,.14],face:[.2,.8,0,0,0,.25,-.3,.15,0]})],

 // === Scene 12: ReadNote "2026 -> 2027" (79.6–87.8 s — gentle gaze down so cute eyes remain clearly visible above note!) ===
 [80.20,pose(last,{at:[CAFE_X-.39,0,CAFE_Z-.02],yaw:[.14],spine:[.05,0,0],head:[.11,.14,-.02],...RELAX_L,Lh:[.09,.67,.25],...RELAX_R,Rh:[-.22,.62,.14],face:NOTE_EM})],
 [83.60,pose(last,{at:[CAFE_X-.39,0,CAFE_Z-.02],yaw:[.14],spine:[.05,0,0],head:[.10,.14,-.02],...RELAX_L,Lh:[.09,.67,.25],...RELAX_R,Rh:[-.22,.62,.14],face:NOTE_EM})],
 [84.90,pose(last,{at:[CAFE_X-.39,0,CAFE_Z-.02],yaw:[.24],spine:[.02,.05,0],head:[-.02,.28,-.04],...RELAX_L,Lh:[.10,.66,.22],...RELAX_R,Rh:[-.24,.60,.12],face:[0,1,0,0,0,.45,.08,.18,0]})],
 [87.40,pose(last,{at:[CAFE_X-.39,0,CAFE_Z-.02],yaw:[.24],spine:[.02,.05,0],head:[-.02,.26,-.04],...RELAX_L,Lh:[.10,.66,.22],...RELAX_R,Rh:[-.24,.60,.12],face:[0,1,0,0,0,.45,.08,.18,0]})],

 // === Scene 13: Snowman Honest Pause, then back-view Y-fork (87.8–96.4 s) ===
 [88.70,pose(last,{at:[-2.1,0,-.48],yaw:[1.45],spine:[.03,0,0],head:[0,0,0],...RELAX_L,...RELAX_R,face:[0,1,0,0,0,0,0,.15,0]})],
 // External t=105 now lands on the intended back-view winter fork instead of the separate snowman pause.
 [90.20,pose(last,{at:[-.38,0,-.30],yaw:[PI-.04],spine:[.03,0,0],head:[-.03,-.16,0],...RELAX_L,...RELAX_R,Rc:[0,.56,.03],face:[0,1,0,0,0,-.15,.08,.15,0]})],
 [92.40,pose(last,{at:[-.38,0,-.62],yaw:[PI-.04],spine:[.02,-.05,0],head:[-.02,-.34,.02],...RELAX_L,...RELAX_R,Rc:[0,.58,.03],face:[0,1,0,0,0,-.28,.07,.16,0]})],
 [93.40,pose(last,{at:[-.38,0,-.78],yaw:[PI-.06],spine:[.02,-.10,0],head:[.01,-.48,.03],...RELAX_L,...RELAX_R,Rc:[0,.58,.03],face:[0,1,0,0,0,-.38,.06,.16,0]})],
 [94.60,pose(last,{at:[-.38,0,-.95],yaw:[PI-.07],spine:[.03,-.14,0],head:[.02,-.62,.03],...RELAX_L,...RELAX_R,Rc:[0,.58,.03],face:[.12,.88,0,0,0,-.46,.06,.18,0]})],
 [96.10,pose(last,{at:[-.38,0,-1.16],yaw:[PI-.04],spine:[.02,-.06,0],head:[-.02,-.24,.02],...RELAX_L,...RELAX_R,Rc:[0,.56,.03],face:[0,1,0,0,0,-.20,.10,.15,0]})],

 // === Scenes 14–15: Walk Hand-in-Hand & Talk toward Y-Fork (96.4–118.8 s — unhurried walk z=-1.35 -> -3.85 facing twin glowing paths!) ===
 [97.40,pose(last,{at:[-.38,0,-1.35],yaw:[PI-.04],spine:[.03,0,0],head:[-.03,-.16,0],...RELAX_L,...RELAX_R,Rc:[0,.56,.03],face:[0,1,0,0,0,-.15,.08,.15,0]})],
 [101.20,pose(last,{at:[-.38,0,-1.86],yaw:[PI-.04],spine:[.02,-.08,0],head:[-.02,-.48,.02],...RELAX_L,...RELAX_R,Rc:[0,.58,.03],face:[0,1,0,0,0,-.36,.06,.16,0]})],
 [104.80,pose(last,{at:[-.38,0,-2.36],yaw:[PI-.08],spine:[.02,-.20,0],head:[.02,-.94,.04],...RELAX_L,...RELAX_R,Rc:[0,.58,.03],face:[0,1,0,0,0,-.54,.02,.18,0]})],
 [108.40,pose(last,{at:[-.38,0,-2.86],yaw:[PI-.08],spine:[.04,-.22,0],head:[.07,-.96,.04],...RELAX_L,...RELAX_R,Rc:[0,.58,.03],face:[.16,.84,0,0,0,-.54,.04,.20,0]})],
 [112.00,pose(last,{at:[-.38,0,-3.36],yaw:[PI-.07],spine:[.02,-.18,0],head:[-.01,-.86,.03],...RELAX_L,...RELAX_R,Rc:[0,.58,.03],face:[.18,.82,0,0,0,-.50,.06,.20,0]})],
 [115.60,pose(last,{at:[-.38,0,-3.76],yaw:[PI-.05],spine:[0,-.08,0],head:[-.04,-.48,.02],...RELAX_L,...RELAX_R,Rc:[0,.56,.03],face:[.12,.88,0,0,0,-.30,.12,.18,0]})],
 [117.10,pose(last,{at:[-.38,0,-3.84],yaw:[PI-.05],spine:[-.01,-.04,0],head:[-.10,-.20,0],...RELAX_L,...RELAX_R,Rc:[0,.54,.03],face:[0,1,0,0,0,-.15,.22,.18,0]})],
 // Interactive 2026 transition pause (tb = 118.21 -> t = 152.10 s): gentle smile turning toward Anh & Aurora sky before sweeping to Mountain 2026!
 [118.18,pose(last,{at:[-.38,0,-3.84],yaw:[PI-.06],spine:[-.02,-.06,0],head:[-.14,-.34,.02],...RELAX_L,...RELAX_R,Rc:[0,.54,.03],face:[.30,.70,0,0,0,-.26,.26,.26,0]})],
 [118.65,pose(last,{at:[-.38,0,-3.84],yaw:[PI-.06],spine:[-.05,0,0],head:[-.28,.02,-.02],...RELAX_L,...RELAX_R,face:[.55,.45,0,0,0,0,.54,.34,0]})],

 // === Scenes 16–17: Mountain 2026 — Em takes 12 steps (12 months of 2026!) up the snowy trail as each month-star lights up, then leaps for joy & beams down waving at Anh! ===
 ...(()=>{
  const steps=getMountainSteps(),ks=[]
  // Smooth off-camera transition from Y-fork to foot of Mountain 2026 (ground-level y=0.04 — ZERO harsh jump!)
  ks.push([119.65,pose(last,{at:TRAIL_FOOT,yaw:[.72],spine:[0,.04,0],head:[.02,.06,-.05],...RELAX_L,...RELAX_R,face:[.25,.75,0,0,0,.35,.12,.3,0]})])
  // A small nod to Anh, a breath, then she turns to the hill.
  ks.push([120.75,pose(last,{at:TRAIL_FOOT,yaw:[.72],hips:[0,-.012,0],spine:[.03,.05,0],head:[.10,.08,-.04],...RELAX_L,Lh:[.24,.60,.14],Lc:[0,.7,0],...RELAX_R,Rh:[-.24,.60,.14],Rc:[0,.7,0],face:[.1,.9,0,0,0,.35,.1,.35,0]})])
  ks.push([121.10,pose(last,{at:TRAIL_FOOT,yaw:[.72],hips:[0,-.02,0],spine:[-.03,.02,0],head:[-.06,-.10,0],...RELAX_L,Lh:[.24,.58,.12],Lc:[0,.8,0],...RELAX_R,Rh:[-.24,.58,.12],Rc:[0,.8,0],face:[0,.8,0,0,0,-.2,.35,.25,.1]})])
  steps.forEach(st=>{
   ks.push([st.t,pose(last,{at:st.at,yaw:[PI],spine:[.06,0,0],head:[-.10,0,0],...RELAX_L,...RELAX_R,face:SOFT_EM})])
  })
  // The summit: she arrives, turns round, breathes out, takes hold of the pole, one fist up, then waves to Anh. Both boots stay on the snow.
  const top=(yaw,o)=>pose(last,{at:SUMMIT,yaw:[yaw],...RELAX_L,...RELAX_R,...o}),hold=yaw=>({Lh:poleGrip(.80,yaw),Le:[.8,-.7,-.3],Lf:[.35,.10,1],Lp:[1,0,-.3],Lc:[.9,.88,0]})
  ks.push(
   [132.45,top(PI,{hips:[0,-.030,0],spine:[.10,0,0],head:[-.05,0,0],Lc:[0,.6,0],Rc:[0,.6,0],face:[0,.8,.12,0,0,0,.1,.25,.1]})],
   [133.60,top(.18,{hips:[0,-.040,0],spine:[.13,0,0],head:[.12,0,0],Lh:[.25,.52,.10],Rh:[-.25,.52,.10],Lc:[0,.5,0],Rc:[0,.5,0],face:[0,.8,.22,0,0,0,-.35,.2,.1]})],
   [134.05,top(.18,{hips:[.012,-.012,0],spine:[-.06,.05,0],head:[-.10,.10,.02],...hold(.18),Lc:[.5,.4,0],Rh:[-.25,.60,.12],Rc:[0,.6,0],face:[.35,.65,0,0,1,0,.1,.35,0]})],
   [134.45,top(.18,{hips:[.016,-.030,0],spine:[.03,.04,-.02],head:[.02,.06,.02],...hold(.18),Rh:[-.20,.72,.18],Re:[-.8,-.6,-.4],Rf:[-.1,.8,.6],Rp:[.6,0,.8],Rc:[.45,.9,0],face:[.5,.5,0,0,.2,0,.05,.5,0]})],
   [134.80,top(.18,{hips:[.018,.006,0],spine:[-.09,.02,-.03],head:[-.10,.03,.04],...hold(.18),Rh:[-.33,1.16,.10],Re:[-1,-.3,-.2],Rf:[-.05,1,0],Rp:[.3,0,1],Rc:[1,.96,0],face:[1,0,0,0,.35,0,.1,.7,0]})],
   [135.55,top(.18,{hips:[.016,-.004,0],spine:[-.07,.02,-.02],head:[-.07,.02,.05],...hold(.18),Rh:[-.34,1.13,.10],Re:[-1,-.3,-.2],Rf:[-.05,1,0],Rp:[.3,0,1],Rc:[1,.96,0],face:[1,0,0,0,0,.1,-.1,.55,0]})],
   [136.15,top(.18,{hips:[.014,-.014,0],spine:[.05,.10,-.02],head:[.16,.22,-.04],...hold(.18),...WAVE_R,Rh:[-.36,.94,.17],face:[.8,.2,0,0,0,.42,-.45,.5,0]})],
   [137.70,top(.18,{hips:[-.006,-.014,0],spine:[.04,.10,-.03],head:[.17,.24,-.07],...hold(.18),...WAVE_R,Rh:[-.37,.96,.17],face:[.7,.3,0,0,0,.42,-.46,.4,0]})],
   [138.65,top(.18,{hips:[-.006,-.014,0],spine:[.04,.10,-.03],head:[.17,.24,-.07],...hold(.18),...WAVE_R,Rh:[-.37,.96,.17],face:[.7,.3,0,0,0,.42,-.46,.4,0]})]
  )
  return ks
 })(),

 // === Scene 18: Grand Finale 2027 (139.3–159.5 s): hold hands & wave -> step close holding hands -> warm cheek-to-cheek hug! ===
 [138.95,pose(last,{at:[-.15,1.20,-1.70],yaw:[.09],spine:[-.03,0,0],head:[.02,.06,-.03],...WAVE_L,Lc:[0,.25,.2],Lh:[.32,.76,.12],...WAVE_R,Rh:[-.40,.96,.15],face:JOY_EM})],
 [139.50,pose(last,{at:[-.30,.58,-.68],yaw:[.08],spine:[-.02,0,0],head:[-.03,.02,-.03],...RELAX_L,Le:[.35,-.35,-.85],...WAVE_R,Rh:[-.40,.96,.15],face:JOY_EM})],
 [140.65,pose(last,{at:[-.38,0,.30],yaw:[.08],spine:[-.02,0,0],head:[-.06,-.03,-.04],...RELAX_L,Le:[.35,-.35,-.85],Lc:[0,.56,0],...WAVE_R,Rh:[-.40,.96,.15],face:JOY_EM})],
 [146.20,pose(last,{at:[-.38,0,.30],yaw:[.08],spine:[-.03,0,-.02],head:[-.07,-.03,-.05],...RELAX_L,Le:[.35,-.35,-.85],Lc:[0,.56,0],...WAVE_R,Rh:[-.41,.97,.15],face:JOY_EM})],
 // Lower outer waving hand smoothly (Rc[0]=0 avoids wrist flip!) & turn warmly toward Anh holding hands
 [147.80,pose(last,{at:[-.36,0,.31],yaw:[.26],spine:[0,.04,0],head:[-.03,.12,-.06],...RELAX_L,Le:[.35,-.35,-.85],Lc:[0,.56,0],...WAVE_R,Rc:[0,.28,.12],Rh:[-.30,.64,.14],face:JOY_EM})],
 [149.80,pose(last,{at:[-.33,0,.32],yaw:[.44],spine:[.02,.08,-.02],head:[0,.20,-.08],...RELAX_L,Le:[.45,-.30,-.80],Lc:[0,.56,0],...RELAX_R,Rh:[-.20,.61,.20],Re:[-.65,-.45,-.45],face:[.88,.12,0,0,0,.36,.04,.38,0]})],
 // The last talk (bubbles.mjs): they let go and face each other; he asks, she refuses with her chin up, peeks, and steps in herself.
 ...(()=>{
  const HIPS={Lh:[.235,.585,.06],Le:[1,.15,-.55],Lf:[-.8,-.35,.45],Lp:[-.5,0,-.85],Lc:[.75,.85,0],Rh:[-.235,.585,.06],Re:[-1,.15,-.55],Rf:[.8,-.35,.45],Rp:[.5,0,-.85],Rc:[.75,.85,0]}
  const OPEN={Lh:[.40,.80,.26],Le:[.7,-.6,-.4],Lf:[.45,.25,.85],Lp:[-.8,.25,.5],Lc:[.8,.08,.3],Rh:[-.40,.80,.26],Re:[-.7,-.6,-.4],Rf:[-.45,.25,.85],Rp:[.8,.25,.5],Rc:[.8,.08,.3]}
  const hug=o=>pose(last,{at:[-.262,0,.45],yaw:[1.05],hips:[0,-.012,.01],spine:[.05,-.10,-.06],head:[.05,-.52,-.13],...RELAX_L,Lh:[.10,.74,.30],Lc:[0,.35,.1],...RELAX_R,Rh:[-.10,.70,.30],Rc:[0,.35,.1],...o})
  return [
   at(195.9,pose(last,{at:[-.34,0,.32],yaw:[.42],spine:[.02,.08,-.02],head:[0,.18,-.07],...RELAX_L,Le:[.45,-.30,-.80],Lc:[0,.50,0],...RELAX_R,Rh:[-.21,.59,.18],face:[.4,.6,0,0,0,.36,.04,.3,0]})),
   at(197.1,pose(last,{at:[-.44,0,.32],yaw:[.58],spine:[0,.04,0],head:[-.03,.16,-.05],...RELAX_L,Lh:[.26,.54,.10],...RELAX_R,Rh:[-.24,.56,.12],face:[.1,.9,0,0,0,.35,.06,.3,0]})),
   at(198.6,pose(last,{at:[-.44,0,.32],yaw:[.56],hips:[0,-.010,-.012],spine:[-.05,.02,0],head:[-.05,.14,-.09],...RELAX_L,Lh:[.17,.68,.22],Le:[.8,-.6,-.3],Lc:[0,.6,0],...RELAX_R,Rh:[-.17,.68,.22],Re:[-.8,-.6,-.3],Rc:[0,.6,0],face:[.55,.45,.10,0,0,.35,.08,.65,0]})),
   at(200.2,pose(last,{at:[-.44,0,.32],yaw:[.50],hips:[0,-.012,0],spine:[-.02,0,0],head:[.02,.10,-.05],...RELAX_L,Lh:[.18,.66,.20],Le:[.8,-.6,-.3],Lc:[0,.6,0],...RELAX_R,Rh:[-.18,.66,.20],Re:[-.8,-.6,-.3],Rc:[0,.6,0],face:[.15,.85,0,0,0,.4,-.05,.35,0]})),
   // hmph
   at(201.2,pose(last,{at:[-.45,0,.32],yaw:[-.02],hips:[.012,-.012,0],spine:[-.05,-.10,.03],head:[-.15,-.26,.06],...HIPS,face:[0,1,0,.38,.75,-.2,.2,.05,.45]})),
   at(202.6,pose(last,{at:[-.45,0,.32],yaw:[-.10],hips:[.016,-.012,0],spine:[-.05,-.14,.03],head:[-.16,-.36,.07],...HIPS,face:[0,1,0,.40,0,-.3,.15,.10,.50]})),
   // a look out of the corner of the eye, and the corner of the mouth gives her away
   at(203.8,pose(last,{at:[-.45,0,.32],yaw:[-.06],hips:[.012,-.012,0],spine:[-.03,-.10,.02],head:[-.08,-.18,.04],...HIPS,face:[0,1,0,.16,0,.95,.0,.35,.12]})),
   at(204.9,pose(last,{at:[-.44,0,.32],yaw:[.26],hips:[0,-.012,0],spine:[.03,.02,0],head:[.09,.12,-.10],...RELAX_L,Lh:[.13,.62,.22],Le:[.8,-.5,-.3],Lc:[0,.55,0],...RELAX_R,Rh:[-.13,.62,.22],Re:[-.8,-.5,-.3],Rc:[0,.55,0],face:[.2,.8,0,0,0,.45,.18,.45,.05]})),
   at(206.5,pose(last,{at:[-.43,0,.33],yaw:[.70],hips:[0,-.008,0],spine:[-.03,.04,0],head:[-.04,.08,-.07],...OPEN,face:[.85,.15,0,0,0,.2,.06,.5,0]})),
   at(HUG[0],pose(last,{at:[-.41,0,.34],yaw:[.84],hips:[0,-.020,.01],spine:[.04,.05,0],head:[-.02,.08,-.05],...OPEN,face:[1,0,0,0,.1,.15,.05,.5,0]})),
   at(208.15,pose(last,{at:[-.35,0,.42],yaw:[1.02],hips:[0,-.016,.01],spine:[.04,-.02,-.05],head:[0,-.40,-.10],...OPEN,Lh:[.24,.78,.32],Rh:[-.24,.76,.32],face:[.9,.1,0,0,.7,0,0,.45,0]})),
   at(HUG[1],hug({face:[.55,.45,0,0,1,0,0,.35,0]})),
   at(212.5,hug({head:[.07,-.48,-.13],face:[.1,.9,0,0,1,0,0,.25,0]})),
   at(216.0,hug({head:[.10,-.46,-.15],face:[0,.85,0,0,1,0,0,.15,.12]})),
   at(221.0,hug({head:[.08,-.48,-.13],face:[0,1,0,0,1,0,0,.22,0]})),
   at(229.0,hug({head:[.08,-.48,-.13],face:[.1,.9,0,0,1,0,0,.25,0]}))
  ]
 })()
])

// ---- Anh poses (34 s -> 191.5 s, seamlessly retimed via mapKeys!)
export const boy=last=>mapKeys([
 // === Scene 5: ReachClasp (34.0–38.8 s) ===
 [34.30,pose(last,{at:[.40,0,.28],yaw:[-.60],spine:[.02,-.02,0],head:[.09,-.16,.10],...claspR(-.60,.30),Rc:[0,.30,.02],face:SOFT_ANH})],
 [34.85,pose(last,{at:[.42,0,.26],yaw:[-.48],spine:[.07,-.06,0],head:[.08,-.14,.09],...claspR(-.48,.44),Rc:[.55,.44,.02],face:SOFT_ANH})],
 [35.40,pose(last,{at:[.43,0,.25],yaw:[-.38],spine:[.10,-.08,0],head:[.07,-.12,.08],...claspR(-.38,.52),face:SOFT_ANH})],
 [36.35,pose(last,{at:[.43,0,.25],yaw:[-.36],spine:[.11,-.08,.01],head:[.06,-.12,.09],...claspR(-.36,.64),face:[.15,.85,0,0,0,-.35,-.12,.18,0]})],
 [37.45,pose(last,{at:[.43,0,.25],yaw:[-.36],spine:[.10,-.07,0],head:[.06,-.11,.08],...claspR(-.36,.60),face:[.12,.88,0,0,0,-.28,-.12,.18,0]})],
 [38.00,pose(last,{at:[.41,0,.27],yaw:[-.32],spine:[.08,-.05,0],head:[.05,-.09,.07],...claspR(-.32,.56),face:[.15,.85,0,0,0,-.22,-.08,.18,0]})],

 // === Scene 6: RaisePop (38.8–47.0 s) ===
 [38.75,pose(last,{at:[.40,0,.29],yaw:[-.18],spine:[.02,0,0],head:[.03,-.04,.04],...claspR(-.18,.62),...POP_L_PRE,Lh:[.32,.52,.08],face:[.35,.65,0,0,0,-.05,.05,.25,0]})],
 [39.58,pose(last,{at:[.385,0,.30],yaw:[-.09],hips:[0,-.012,0],spine:[0,0,0],head:[-.02,.04,.03],...claspR(-.09,.62),...POP_L,Lh:[.39,.78,.16],face:EXCITED})],
 [40.22,pose(last,{at:[.385,0,.30],yaw:[-.09],hips:[0,-.034,0],spine:[.04,0,-.02],head:[.03,.05,.04],...claspR(-.09,.64),...POP_L,Lh:[.40,.90,.15],face:[.72,.28,0,0,0,-.02,.05,.52,0]})],
 [40.62,pose(last,{at:[.385,0,.30],yaw:[-.08],hips:[0,.008,0],spine:[-.05,0,.02],head:[-.07,.05,.05],...claspR(-.08,.64),...POP_L,Lh:[.43,1.03,.13],face:JOY_ANH})],
 [41.20,pose(last,{at:[.385,0,.30],yaw:[-.08],hips:[0,-.014,0],spine:[-.03,0,.02],head:[-.06,.05,.05],...claspR(-.08,.64),...POP_L,Lh:[.42,1.00,.13],face:JOY_ANH})],
 [42.85,pose(last,{at:[.385,0,.30],yaw:[-.08],hips:[0,-.010,0],spine:[-.03,0,.01],head:[-.07,.04,.04],...claspR(-.08,.64),...POP_L,Lh:[.43,1.02,.13],face:JOY_ANH})],
 [44.15,pose(last,{at:[.385,0,.30],yaw:[-.08],hips:[0,-.012,0],spine:[-.02,0,0],head:[-.07,.04,.04],...claspR(-.08,.64),...POP_L,Lh:[.41,.95,.13],face:[.88,.12,0,0,0,-.04,.18,.42,0]})],
 [45.18,pose(last,{at:[.385,0,.30],yaw:[-.08],hips:[0,-.012,0],spine:[0,0,0],head:[-.10,.02,.02],...claspR(-.08,.60),...POP_L,Lc:[.6,.55,0],Lh:[.34,.60,.10],face:[.45,.55,0,0,0,-.04,.35,.28,0]})],
 [45.98,pose(last,{at:[.385,0,.30],yaw:[-.08],hips:[0,-.012,0],spine:[0,0,0],head:[-.13,0,.02],...claspR(-.08,.56),...POP_L_PRE,Lc:[0,.26,0],Lh:[.31,.50,.06],face:WATCH_ANH})],
 [47.00,pose(last,{at:[.385,0,.30],yaw:[-.08],hips:[0,-.012,0],spine:[-.03,0,0],head:[-.16,0,.02],...claspR(-.08,.56),...RELAX_L,face:WATCH_ANH})],

 // === Scenes 7–8: WatchSky -> LookAtHer (47.0–59.0 s; eyes glance first -> head turns -> spine/shoulders follow 0.2 s behind -> warm steady smile!) ===
 [49.40,pose(last,{at:[.385,0,.30],yaw:[-.06],spine:[-.05,0,0],head:[-.24,-.02,.02],...claspR(-.06,.54),...RELAX_L,face:WATCH_ANH})],
 [52.60,pose(last,{at:[.385,0,.30],yaw:[-.06],spine:[-.04,0,0],head:[-.23,-.04,.02],...claspR(-.06,.54),...RELAX_L,face:[.12,.88,0,0,0,-.08,.50,.20,0]})],
 [53.05,pose(last,{at:[.385,0,.30],yaw:[-.06],spine:[-.04,0,0],head:[-.21,-.08,.02],...claspR(-.06,.54),...RELAX_L,face:[.12,.88,0,0,0,-.45,.22,.20,0]})],
 [53.45,pose(last,{at:[.385,0,.30],yaw:[-.08],spine:[-.02,-.05,0],head:[-.09,-.60,.04],...claspR(-.08,.54),...RELAX_L,face:[.15,.85,0,0,0,-.56,.04,.21,0]})],
 [54.05,pose(last,{at:[.385,0,.30],yaw:[-.18],spine:[.02,-.24,0],head:[.01,-1.10,.06],...claspR(-.18,.54),...RELAX_L,face:[.19,.81,0,0,0,-.54,-.01,.21,0]})],
 [54.75,pose(last,{at:[.385,0,.30],yaw:[-.24],spine:[.04,-.34,0],head:[.02,-1.26,.06],...claspR(-.24,.54),...RELAX_L,face:[.22,.78,0,0,0,-.52,-.02,.22,0]})],
 [58.25,pose(last,{at:[.385,0,.30],yaw:[-.24],spine:[.04,-.34,0],head:[.02,-1.26,.06],...claspR(-.24,.54),...RELAX_L,face:[.22,.78,0,0,0,-.52,-.02,.22,0]})],
 [58.55,pose(last,{at:[.385,0,.30],yaw:[-.24],spine:[.04,-.32,0],head:[.02,-1.22,.06],...claspR(-.24,.54),...RELAX_L,face:[.20,.80,0,0,0,-.50,-.02,.20,0]})],

 // === Transition 8 -> 9: Anh smiles warmly offering his hand toward shivering Em, then clasps & walks hand-in-hand to "CaCao Nóng 2027"! ===
 [58.95,pose(last,{at:[.39,0,.30],yaw:[-.30],spine:[.04,-.12,0],head:[.02,-.32,.06],...RELAX_L,...RELAX_R,Rh:[-.26,.57,.16],Rc:[0,.25,.15],face:[.28,.72,0,0,0,-.44,-.04,.24,0]})],
 [59.35,pose(last,{at:[.39,0,.30],yaw:[-.34],spine:[.05,-.06,0],head:[.03,-.18,.07],...RELAX_L,Lh:[.31,.56,.10],...RELAX_R,Rh:[-.25,.59,.19],Re:[-.7,-.4,-.5],Rc:[0,.22,.25],face:[.36,.64,0,0,0,-.42,-.06,.28,0]})],
 [60.13,pose(last,{at:[.39,0,.30],yaw:[-.34],spine:[.05,-.06,0],head:[.03,-.18,.07],...RELAX_L,Lh:[.31,.56,.10],...RELAX_R,Rh:[-.25,.59,.19],Re:[-.7,-.4,-.5],Rc:[0,.22,.25],face:[.36,.64,0,0,0,-.42,-.06,.28,0]})],
 // Click confirmed! Anh beams & gently clasps Em's left hand, then walks truly side-by-side (zero arm stretch!) toward the glowing Cocoa stall!
 [60.48,pose(last,{at:[.37,0,.32],yaw:[-.22],spine:[.01,-.02,0],head:[-.02,-.14,.05],...RELAX_L,Lh:[.29,.53,.08],...RELAX_R,Rh:[-.30,.57,.14],Re:[-.35,-.35,-.85],Rc:[0,.58,0],face:JOY_ANH})],
 [60.82,pose(last,{at:[-.22,0,.42],yaw:[-.62],spine:[.03,0,0],head:[-.03,-.12,.04],...RELAX_L,Lh:[.29,.52,.08],...RELAX_R,Re:[-.35,-.35,-.85],Rc:[0,.58,0],face:JOY_ANH})],
 [61.24,pose(last,{at:[-1.35,0,.26],yaw:[-.62],spine:[.03,0,0],head:[-.03,-.10,.03],...RELAX_L,Lh:[.29,.52,.08],...RELAX_R,Re:[-.35,-.35,-.85],Rc:[0,.58,0],face:JOY_ANH})],
 [61.60,pose(last,{at:[-2.44,0,.15],yaw:[-.32],spine:[.02,0,0],head:[-.02,-.08,.02],...RELAX_L,Lh:[.28,.54,.08],...RELAX_R,Re:[-.35,-.35,-.85],Rc:[0,.52,0],face:[.85,.15,0,0,0,-.18,.04,.32,0]})],
 [61.94,pose(last,{at:[CAFE_X+.39,0,CAFE_Z-.02],yaw:[-.08],spine:[.01,0,0],head:[-.02,-.06,.02],...RELAX_L,Lh:[.24,.62,.12],...RELAX_R,Rh:[-.24,.68,.18],face:[.75,.25,0,0,0,-.12,.04,.30,0]})],

 // === Scene 9: CocoaClink (62.0–67.6 s) ===
 [62.25,pose(last,{at:[CAFE_X+.39,0,CAFE_Z-.02],yaw:[-.14],spine:[0,0,0],head:[-.02,-.08,.03],...MUG_R,Rh:[-.24,.76,.22],...RELAX_L,Lh:[.24,.64,.12],face:[.75,.25,0,0,0,-.15,.05,.35,0]})],
 [63.85,pose(last,{at:[CAFE_X+.39,0,CAFE_Z-.02],yaw:[-.18],spine:[.04,-.06,0],head:[-.04,-.10,.06],...MUG_R,Rh:[-.28,.82,.25],...RELAX_L,Lh:[.24,.66,.12],face:BLISS_JOY})],
 [65.45,pose(last,{at:[CAFE_X+.39,0,CAFE_Z-.02],yaw:[-.14],spine:[.01,-.02,0],head:[-.03,-.08,.04],...MUG_R,Rh:[-.24,.78,.23],...RELAX_L,Lh:[.24,.65,.12],face:JOY_ANH})],
 [67.55,pose(last,{at:[CAFE_X+.39,0,CAFE_Z-.02],yaw:[-.12],spine:[0,0,0],head:[0,-.05,.02],...MUG_R,Rh:[-.21,.78,.23],...RELAX_L,Lh:[.18,.74,.20],face:[.4,.6,0,0,0,-.1,0,.2,0]})],

 // === Scene 10: CocoaSip (67.6–73.2 s — hands hold mug comfortably below glasses, ZERO clipping!) ===
 [69.05,pose(last,{at:[CAFE_X+.39,0,CAFE_Z-.02],yaw:[-.10],spine:[.04,0,0],head:[.05,-.04,.04],...MUG_R,Rh:[-.22,.82,.30],...MUG_L,Lc:[.6,.5,0],Lh:[.01,.80,.30],face:SIP_FACE})],
 [70.95,pose(last,{at:[CAFE_X+.39,0,CAFE_Z-.02],yaw:[-.10],spine:[.03,0,0],head:[.03,-.04,.04],...MUG_R,Rh:[-.22,.83,.30],...MUG_L,Lc:[.6,.5,0],Lh:[.01,.81,.30],face:SIP_FACE})],
 [72.45,pose(last,{at:[CAFE_X+.39,0,CAFE_Z-.02],yaw:[-.14],spine:[0,0,0],head:[-.02,-.18,.03],...MUG_R,Rh:[-.16,.78,.24],...MUG_L,Lc:[.5,.45,0],Lh:[.08,.76,.22],face:[0,1,0,0,0,-.45,.05,.2,0]})],

 // === Scene 11: FoamLaugh (73.2–79.6 s) ===
 [73.95,pose(last,{at:[CAFE_X+.39,0,CAFE_Z-.02],yaw:[-.22],spine:[-.02,-.08,0],head:[-.04,-.34,.05],...MUG_R,Rh:[-.18,.78,.24],...MUG_L,Lc:[.4,.4,0],Lh:[.10,.75,.22],face:SURP_ANH})],
 [75.35,pose(last,{at:[CAFE_X+.39,0,CAFE_Z-.02],yaw:[-.24],spine:[-.04,-.10,.02],head:[-.08,-.36,.07],...MUG_R,Rh:[-.20,.79,.24],...MUG_L,Lc:[.4,.4,0],Lh:[.12,.76,.22],face:[1,0,0,0,0,-.55,.1,.52,0]})],
 [77.65,pose(last,{at:[CAFE_X+.39,0,CAFE_Z-.02],yaw:[-.22],spine:[-.02,-.08,0],head:[-.06,-.32,.05],...MUG_R,Rh:[-.20,.78,.24],...RELAX_L,Lh:[.14,.74,.20],face:[1,0,0,0,0,-.5,.1,.45,0]})],
 [78.95,pose(last,{at:[CAFE_X+.39,0,CAFE_Z-.02],yaw:[-.14],spine:[.04,0,0],head:[.10,-.14,.02],...RELAX_R,Rh:[-.10,.67,.24],...RELAX_L,Lh:[.22,.63,.14],face:[.2,.8,0,0,0,-.25,-.3,.15,0]})],

 // === Scene 12: ReadNote "2026 -> 2027" (79.6–87.8 s — mittens rest cleanly beside note, ZERO card clipping!) ===
 [80.25,pose(last,{at:[CAFE_X+.39,0,CAFE_Z-.02],yaw:[-.14],spine:[.08,0,0],head:[.20,-.14,.03],...RELAX_R,Rh:[-.09,.67,.25],...RELAX_L,Lh:[.22,.62,.14],face:NOTE_ANH})],
 [83.65,pose(last,{at:[CAFE_X+.39,0,CAFE_Z-.02],yaw:[-.14],spine:[.07,0,0],head:[.18,-.14,.03],...RELAX_R,Rh:[-.09,.67,.25],...RELAX_L,Lh:[.22,.62,.14],face:NOTE_ANH})],
 [84.95,pose(last,{at:[CAFE_X+.39,0,CAFE_Z-.02],yaw:[-.24],spine:[.02,-.05,0],head:[-.02,-.28,.04],...RELAX_R,Rh:[-.10,.66,.22],...RELAX_L,Lh:[.24,.60,.12],face:[0,1,0,0,0,-.45,.08,.18,0]})],
 [87.45,pose(last,{at:[CAFE_X+.39,0,CAFE_Z-.02],yaw:[-.24],spine:[.02,-.05,0],head:[-.02,-.26,.04],...RELAX_R,Rh:[-.10,.66,.22],...RELAX_L,Lh:[.24,.60,.12],face:[0,1,0,0,0,-.45,.08,.18,0]})],

 // === Scene 13: Snowman Honest Pause, then back-view Y-fork (87.8–96.4 s) ===
 [88.75,pose(last,{at:[-1.5,0,-.48],yaw:[1.45],spine:[.03,0,0],head:[0,0,0],...MUG_R,Rh:[-.10,.68,.26],...MUG_L,Lh:[.10,.68,.26],face:[0,1,0,0,0,0,0,.15,0]})],
 [90.25,pose(last,{at:[.38,0,-.30],yaw:[-PI+.04],spine:[.03,0,0],head:[-.02,.32,0],...RELAX_L,Lc:[0,.56,.03],...RELAX_R,face:[0,1,0,0,0,.22,.06,.15,0]})],
 [92.45,pose(last,{at:[.38,0,-.62],yaw:[-PI+.06],spine:[.03,.12,0],head:[.00,.58,-.03],...RELAX_L,Lc:[0,.58,.03],...RELAX_R,Rh:[-.31,.58,.14],face:[.10,.90,0,0,0,.36,.04,.18,0]})],
 [93.55,pose(last,{at:[.38,0,-.78],yaw:[-PI+.08],spine:[.03,.18,0],head:[.02,.82,-.03],...RELAX_L,Lc:[0,.58,.03],...RELAX_R,Rh:[-.32,.62,.17],face:[.12,.88,0,0,0,.44,.02,.18,0]})],
 [94.75,pose(last,{at:[.38,0,-.95],yaw:[-PI+.12],spine:[.03,.24,0],head:[.02,1.00,-.03],...RELAX_L,Lc:[0,.58,.03],...RELAX_R,Rh:[-.34,.66,.20],Rc:[0,.14,.30],face:[.14,.86,0,0,0,.52,-.02,.18,0]})],
 [96.15,pose(last,{at:[.38,0,-1.16],yaw:[-PI+.04],spine:[.02,.12,0],head:[-.02,.42,-.03],...RELAX_L,Lc:[0,.56,.03],...RELAX_R,face:[0,1,0,0,0,.30,.08,.15,0]})],

 // === Scenes 14–15: Walk Hand-in-Hand & Talk toward Y-Fork (96.4–118.8 s — Anh turns tenderly talking with sincere right-hand gestures while strolling!) ===
 [97.45,pose(last,{at:[.38,0,-1.35],yaw:[-PI+.04],spine:[.03,0,0],head:[-.02,.32,0],...RELAX_L,Lc:[0,.56,.03],...RELAX_R,face:[0,1,0,0,0,.22,.06,.15,0]})],
 [101.25,pose(last,{at:[.38,0,-1.86],yaw:[-PI+.08],spine:[.03,.18,0],head:[.00,.92,-.03],...RELAX_L,Lc:[0,.58,.03],...RELAX_R,Rh:[-.31,.58,.14],face:[.10,.90,0,0,0,.48,.02,.18,0]})],
 [104.85,pose(last,{at:[.38,0,-2.36],yaw:[-PI+.16],spine:[.03,.30,0],head:[.02,1.26,-.04],...RELAX_L,Lc:[0,.58,.03],...RELAX_R,Rh:[-.34,.66,.20],Rc:[0,.12,.35],face:[.14,.86,0,0,0,.58,-.04,.18,0]})],
 [108.45,pose(last,{at:[.38,0,-2.86],yaw:[-PI+.16],spine:[.04,.30,0],head:[.05,1.28,-.04],...RELAX_L,Lc:[0,.58,.03],...RELAX_R,Rh:[-.32,.63,.18],Rc:[0,.15,.28],face:[.12,.88,0,0,0,.58,-.04,.18,0]})],
 [112.05,pose(last,{at:[.38,0,-3.36],yaw:[-PI+.16],spine:[.02,.30,0],head:[.01,1.26,-.04],...RELAX_L,Lc:[0,.58,.03],...RELAX_R,Rh:[-.24,.66,.22],Rc:[0,.22,.15],face:[.18,.82,0,0,0,.58,-.02,.20,0]})],
 [115.65,pose(last,{at:[.38,0,-3.76],yaw:[-PI+.12],spine:[.01,.24,0],head:[.01,1.14,-.03],...RELAX_L,Lc:[0,.56,.03],...RELAX_R,Rh:[-.29,.54,.10],face:[.14,.86,0,0,0,.52,-.02,.18,0]})],
 [117.15,pose(last,{at:[.38,0,-3.84],yaw:[-PI+.10],spine:[.00,.18,0],head:[-.04,.86,-.03],...RELAX_L,Lc:[0,.54,.03],...RELAX_R,face:[0,1,0,0,0,.44,.04,.16,0]})],
 // Interactive 2026 transition pause (tb = 118.21 -> t = 152.10 s): Anh smiles warmly gesturing gently upward toward the Aurora sky ("những gì em đã làm được trong 2026 nhé!")
 [118.18,pose(last,{at:[.38,0,-3.84],yaw:[-PI+.10],spine:[-.01,.18,0],head:[-.10,.82,-.02],...RELAX_L,Lc:[0,.54,.03],...RELAX_R,Rh:[-.34,.72,.22],Rc:[0,.12,.45],face:[.35,.65,0,0,0,.44,.12,.28,0]})],
 [118.65,pose(last,{at:[.38,0,-3.84],yaw:[-PI+.08],spine:[-.03,.08,0],head:[-.26,.24,-.02],...RELAX_L,...RELAX_R,Rh:[-.30,.56,.10],face:[.55,.45,0,0,0,.14,.48,.32,0]})],

 // === Scenes 16–17: Mountain 2026 Base — Anh follows Em's 12 steps with his gaze clapping proudly, then waves happily UP (100% inside right margin!) ===
 [119.65,pose(last,{at:[.52,0,-2.02],yaw:[-1.55],spine:[-.02,0,0],head:[-.08,-.16,.02],...CLAP_HANDS,Lc:[0,.15,0],Rc:[0,.15,0],Lh:[.16,.58,.18],Rh:[-.16,.58,.18],face:JOY_ANH})],
 [120.80,pose(last,{at:ANH_BASE,yaw:[-.62],spine:[.02,-.05,0],head:[.06,-.22,.05],...RELAX_L,...RELAX_R,face:[.3,.7,0,0,0,-.42,-.05,.35,0]})],
 [121.60,pose(last,{at:ANH_BASE,yaw:[-.92],spine:[0,-.10,0],head:[-.04,-.30,.03],...RELAX_L,Lh:[.20,.60,.18],...RELAX_R,Rh:[-.20,.60,.18],face:[.5,.5,0,0,0,-.35,.15,.45,0]})],
 [122.60,pose(last,{at:ANH_BASE,yaw:[-1.0],spine:[-.02,-.06,0],head:[-.10,-.24,.03],...CLAP_HANDS,face:[.7,.3,0,0,0,-.50,.25,.5,0]})],
 [125.20,pose(last,{at:ANH_BASE,yaw:[-1.05],spine:[-.03,0,0],head:[-.16,-.16,.02],...CLAP_HANDS,face:[.45,.55,0,0,0,-.5,.36,.4,.05]})],
 // The hard months: he stops clapping and watches, one hand closed.
 [126.30,pose(last,{at:ANH_BASE,yaw:[-1.05],spine:[.05,.02,0],head:[-.12,-.12,0],...RELAX_L,Lh:[.10,.70,.20],Le:[1,-.6,-.2],Lc:[0,.85,0],...RELAX_R,Rh:[-.24,.55,.08],face:[0,.55,.12,0,0,-.5,.36,.45,.35]})],
 [127.90,pose(last,{at:ANH_BASE,yaw:[-1.05],spine:[.04,.02,0],head:[-.18,-.10,0],...RELAX_L,Lh:[.10,.72,.21],Le:[1,-.6,-.2],Lc:[0,.9,0],...RELAX_R,Rh:[-.24,.55,.08],face:[0,.7,.08,0,0,-.5,.4,.45,.2]})],
 [128.80,pose(last,{at:ANH_BASE,yaw:[-1.05],spine:[-.04,0,0],head:[-.22,-.12,.02],...CLAP_HANDS,Lh:[.08,.72,.27],Rh:[-.08,.72,.27],face:[.8,.2,0,0,0,-.5,.46,.55,0]})],
 [133.60,pose(last,{at:ANH_BASE,yaw:[-1.05],spine:[-.06,0,0],head:[-.28,-.10,.03],...CLAP_HANDS,Lh:[.08,.74,.28],Rh:[-.08,.74,.28],face:[.9,.1,0,0,0,-.5,.5,.55,0]})],
 // Her fist goes up, so does his.
 [134.95,pose(last,{at:ANH_BASE,yaw:[-1.0],spine:[-.09,0,.02],head:[-.30,-.12,.04],...RELAX_L,Lh:[.24,.62,.14],Lc:[0,.6,0],Rh:[-.33,1.14,.12],Re:[-1,-.3,-.2],Rf:[-.05,1,0],Rp:[.3,0,1],Rc:[1,.96,0],face:[1,0,0,0,0,-.5,.5,.65,0]})],
 [135.80,pose(last,{at:ANH_BASE,yaw:[-1.0],spine:[-.07,0,.02],head:[-.30,-.14,.04],...RELAX_L,Lh:[.24,.62,.14],...WAVE_R,Rh:[-.36,.94,.16],face:[1,0,0,0,0,-.5,.5,.55,0]})],
 [137.70,pose(last,{at:ANH_BASE,yaw:[-.98],spine:[-.06,0,.01],head:[-.28,-.16,.05],...RELAX_L,Lh:[.24,.60,.12],...WAVE_R,Rh:[-.35,.95,.16],face:[.8,.2,0,0,0,-.5,.48,.45,0]})],

 // === Scene 18: Grand Finale 2027 (139.3–159.5 s): hold hands & wave -> step close holding hands -> warm protective hug! ===
 [139.10,pose(last,{at:[.52,0,.04],yaw:[-.16],spine:[-.03,0,0],head:[-.16,-.06,.04],...RELAX_R,Re:[-.35,-.35,-.85],...WAVE_L,Lc:[0,.15,.4],Lh:[.36,.84,.18],face:JOY_ANH})],
 [140.65,pose(last,{at:[.39,0,.30],yaw:[-.08],spine:[-.02,0,0],head:[-.06,.03,.04],...RELAX_R,Re:[-.35,-.35,-.85],Rc:[0,.58,0],...WAVE_L,Lh:[.41,.98,.15],face:JOY_ANH})],
 [146.20,pose(last,{at:[.39,0,.30],yaw:[-.08],spine:[-.03,0,.02],head:[-.07,.03,.05],...RELAX_R,Re:[-.35,-.35,-.85],Rc:[0,.58,0],...WAVE_L,Lh:[.42,.99,.15],face:JOY_ANH})],
 // Lower outer waving hand smoothly (Lc[0]=0 avoids wrist flip!) & step gently closer holding Em's hand
 [147.80,pose(last,{at:[.37,0,.29],yaw:[-.26],spine:[0,-.04,0],head:[-.02,-.12,.06],...RELAX_R,Re:[-.35,-.35,-.85],Rc:[0,.58,0],...WAVE_L,Lc:[0,.28,.12],Lh:[.30,.64,.14],face:JOY_ANH})],
 [149.80,pose(last,{at:[.34,0,.27],yaw:[-.44],spine:[.02,-.08,.02],head:[.01,-.20,.08],...RELAX_R,Re:[-.45,-.30,-.80],Rc:[0,.56,0],...RELAX_L,Lh:[.22,.63,.22],Le:[.65,-.40,-.45],face:[.88,.12,0,0,0,-.36,-.04,.38,0]})],
 // The last talk: arms thrown open, a deflated moment, then he holds her and says it quietly.
 ...(()=>{
  const WIDE={Lh:[.47,.90,.26],Le:[.8,-.5,-.4],Lf:[.70,.45,.55],Lp:[-.50,.10,.86],Lc:[.9,.05,.45],Rh:[-.47,.90,.26],Re:[-.8,-.5,-.4],Rf:[-.70,.45,.55],Rp:[.50,.10,.86],Rc:[.9,.05,.45]}
  const hug=o=>pose(last,{at:[.262,0,.10],yaw:[-.72],hips:[0,-.012,.01],spine:[.05,.10,.05],head:[.05,.42,.12],...RELAX_L,Lh:[.10,.80,.32],Lc:[0,.30,.1],...RELAX_R,Rh:[-.10,.80,.30],Rc:[0,.30,.1],...o})
  return [
   at(195.9,pose(last,{at:[.35,0,.28],yaw:[-.42],spine:[.02,-.08,.02],head:[.01,-.18,.07],...RELAX_R,Re:[-.45,-.30,-.80],Rc:[0,.50,0],...RELAX_L,Lh:[.23,.60,.18],face:[.4,.6,0,0,0,-.36,-.02,.3,0]})),
   at(197.0,pose(last,{at:[.45,0,.29],yaw:[-.50],hips:[0,-.030,0],spine:[.07,-.04,0],head:[.03,-.14,.04],...RELAX_L,Lh:[.27,.55,.06],Lc:[0,.4,0],...RELAX_R,Rh:[-.27,.55,.06],Rc:[0,.4,0],face:[.4,.6,0,0,0,-.35,0,.5,0]})),
   at(197.9,pose(last,{at:[.45,0,.29],yaw:[-.46],hips:[0,.006,0],spine:[-.09,-.02,.02],head:[-.06,-.12,.07],...WIDE,Lh:[.48,.95,.24],Rh:[-.48,.95,.24],face:[1,0,0,0,0,-.35,.02,.7,0]})),
   at(199.0,pose(last,{at:[.45,0,.29],yaw:[-.46],hips:[0,-.016,0],spine:[-.03,-.04,-.02],head:[-.02,-.14,-.03],...WIDE,face:[1,0,0,0,0,-.35,.02,.55,0]})),
   at(200.6,pose(last,{at:[.45,0,.29],yaw:[-.48],hips:[0,-.010,0],spine:[-.04,-.04,.01],head:[-.03,-.14,.06],...WIDE,face:[.8,.2,0,0,0,-.38,.02,.55,0]})),
   // refused: a beat of disbelief, then everything sinks a little
   at(201.7,pose(last,{at:[.46,0,.29],yaw:[-.44],hips:[0,-.010,-.01],spine:[-.06,0,0],head:[-.06,-.14,.02],...WIDE,Lh:[.44,.82,.24],Rh:[-.44,.82,.24],face:[0,.6,.75,0,0,-.4,0,.95,.25]})),
   at(203.0,pose(last,{at:[.46,0,.29],yaw:[-.42],hips:[0,-.028,0],spine:[.12,0,0],head:[.17,-.10,.08],...RELAX_L,Lh:[.27,.50,.09],Lc:[0,.15,0],...RELAX_R,Rh:[-.27,.50,.09],Rc:[0,.15,0],face:[0,1,0,.46,0,-.35,-.1,.35,1]})),
   at(204.4,pose(last,{at:[.46,0,.29],yaw:[-.44],hips:[0,-.026,0],spine:[.10,0,0],head:[.12,-.18,.12],...RELAX_L,Lh:[.27,.50,.09],Lc:[0,.15,0],...RELAX_R,Rh:[-.27,.50,.09],Rc:[0,.15,0],face:[0,1,0,.40,0,-.6,.15,.6,.8]})),
   at(205.5,pose(last,{at:[.45,0,.29],yaw:[-.50],hips:[0,.002,0],spine:[-.05,-.03,0],head:[-.05,-.14,.03],...RELAX_L,Lh:[.24,.62,.16],Lc:[0,.3,.1],...RELAX_R,Rh:[-.24,.62,.16],Rc:[0,.3,.1],face:[.05,.6,.55,0,0,-.4,.05,.95,0]})),
   at(206.5,pose(last,{at:[.44,0,.28],yaw:[-.62],hips:[0,-.016,0],spine:[.02,-.04,0],head:[0,-.10,.05],...WIDE,Lh:[.42,.84,.28],Rh:[-.42,.84,.28],face:[1,0,0,0,0,-.25,0,.6,0]})),
   at(HUG[0],pose(last,{at:[.41,0,.26],yaw:[-.80],hips:[0,-.022,.01],spine:[.06,-.05,0],head:[.02,-.08,.05],...WIDE,Lh:[.40,.84,.30],Rh:[-.40,.84,.30],face:[1,0,0,0,.1,-.2,0,.55,0]})),
   at(208.15,pose(last,{at:[.32,0,.13],yaw:[-.68],hips:[0,-.016,.01],spine:[.04,-.08,.04],head:[0,.24,.08],...WIDE,Lh:[.27,.86,.34],Rh:[-.27,.84,.30],face:[.9,.1,0,0,.6,0,0,.45,0]})),
   at(HUG[1],hug({face:[.55,.45,0,0,1,0,0,.35,0]})),
   at(210.0,hug({face:[.15,.85,0,0,.30,-.2,-.2,.25,.10]})),
   at(213.2,hug({head:[.07,.40,.13],face:[.1,.9,0,0,.28,-.25,-.25,.25,.15]})),
   at(216.5,hug({head:[.11,.38,.14],face:[0,1,0,.14,.25,-.1,-.30,.34,.55]})),
   at(220.2,hug({head:[.11,.38,.14],face:[0,1,0,.10,.30,-.2,-.30,.28,.45]})),
   at(221.4,hug({head:[.08,.40,.15],face:[0,1,0,0,1,0,0,.22,.1]})),
   at(229.0,hug({head:[.08,.40,.15],face:[0,1,0,0,1,0,0,.25,0]}))
  ]
 })()
])

// The camera walks round the two of them: angle a0 to a1 (0 = in front, positive = her far side), film time t0 to t1.
const orbit=(shot,t0,t1,a0,a1,R,Y,l0,l1,n=12)=>Array.from({length:n+1},(_,i)=>{const x=i/n,u=x*x*x*(10-15*x+6*x*x)*.45+x*x*(3-2*x)*.55,a=a0+(a1-a0)*u;return [toBaseT(t0+(t1-t0)*x),shot([sin(a)*R(u),Y(u),.30+cos(a)*R(u)],[.01,l0+(l1-l0)*u,.30],24,0)]})
// ---- Camera choreography (Scenes 5 through 18, 34 -> 191.5 s)
export const cam=(last,shot)=>mapKeys([
 // Scene 5: intimate sleeve-and-glove closeup (~14° angled & pulled ~12% back so both green/blue cuffs & overhand clasp breathe symmetrically!)
 [35.95,shot([.38,.64,2.16],[.03,.59,.39],24,0)],
 [36.70,shot([.35,.62,2.12],[.03,.59,.39],24,0)],
 [37.35,shot([.36,.63,2.14],[.03,.59,.39],24,0)],
 // Scene 6: wide front shot + grand fireworks (clean breathing margin so neither popper clips left/right edge!)
 [40.05,shot([0,1.46,10.35],[.01,1.38,.25],24,0)],
 [40.95,shot([0,1.48,10.35],[.01,1.42,.25],24,0)],
 [44.00,shot([0,1.48,10.20],[.01,1.42,.25],24,0)],
 // Scenes 7-8: one slow walk around them, at an even distance and an even speed, from their faces to the valley.
 ...orbit(shot,45.8,50.3,0,-PI,u=>9.65-1.05*u,u=>1.45+.34*u,1.42,1.45),
 [52.80,shot([-.05,1.80,-8.20],[.01,1.44,.30],24,0)],
 [55.20,shot([-1.60,1.64,-7.00],[.05,1.26,.30],24,0)],
 // And on round the other side, back to their faces, as she starts to shiver.
 ...orbit(shot,58.2,62.6,PI+.222,0,u=>7.43+.40*u+1.5*sin(PI*u),u=>1.64-.35*u,1.26,1.20),
 [60.20,shot([.02,1.29,8.02],[0,1.20,.30],24,0)],
 [60.58,shot([-.18,1.34,8.55],[-.18,1.22,.30],24,0)],
 [61.18,shot([-1.80,1.40,8.75],[-1.80,1.28,.26],24,0)],
 [61.60,shot([-3.12,1.37,7.50],[-3.18,1.44,.30],24,0)],
 // Scenes 9-12: the painted stall stays level and centred; only a slow breathing push towards the mugs and the card.
 [62.00,shot([CAFE_X,1.36,7.05],[CAFE_X,1.47,CAFE_Z],24,0)],
 [69.90,shot([CAFE_X,1.36,6.86],[CAFE_X,1.47,CAFE_Z],24,0)],
 [78.80,shot([CAFE_X,1.36,7.02],[CAFE_X,1.47,CAFE_Z],24,0)],
 [87.40,shot([CAFE_X,1.36,6.92],[CAFE_X,1.47,CAFE_Z],24,0)],
 // Scenes 13-15: close behind the two of them before t=118 and after t=136; rise smoothly to [0,3.4,9]->[0,2.05,-2.4]
 // during t=122-133 so the split and both diverging roads read clearly above both heads.
 [90.20,shot([0,1.60,8.70],[0,1.60,-1.0],24,0)],
 [95.80,shot([0,1.60,8.10],[0,1.60,-1.6],24,0)],
 [99.27,shot([0,1.62,7.70],[0,1.62,-2.0],24,0)],
 [102.44,shot([0,3.40,9.00],[0,2.05,-2.4],24,0)],
 [108.97,shot([0,3.40,9.00],[0,2.05,-2.4],24,0)],
 [111.00,shot([0,1.72,6.85],[0,1.72,-3.4],24,0)],
 [115.80,shot([0,1.66,6.50],[0,1.66,-3.8],24,0)],
 [117.90,shot([0,1.62,6.20],[0,1.62,-3.84],24,0)],
 [118.60,shot([0,1.56,5.95],[0,2.10,-4.6],24,0)],
 // Memory Sky-Tilt Transition 15 -> 16 (pure Aurora sky 119.1..120.3 s -> glide smoothly down onto Mountain 2026!)
 [119.65,shot([0,1.65,5.50],[0,6.80,-2.85],24,0)],
 // The whole hill, the wind farm and the two of them; then the camera climbs with her and comes in at the summit.
 [121.70,shot([-.10,2.30,14.6],[-.06,1.80,-1.35],24,0)],
 [126.50,shot([-.12,2.45,14.2],[-.08,1.84,-1.35],24,0)],
 [131.60,shot([-.08,2.62,13.2],[-.05,1.86,-1.35],24,0)],
 [134.60,shot([.02,2.52,12.0],[.02,1.80,-1.10],24,0)],
 [137.60,shot([.04,2.48,11.7],[.03,1.78,-1.10],24,0)],
 // Sky-Sweep Transition 17 -> 18 (pure starry sky 138.7..139.9 s -> glide down into Grand Finale 2027!)
 [139.25,shot([0,2.20,9.50],[0,7.40,-1.35],24,0)],
 [140.95,shot([0,1.46,10.65],[0,1.42,.25],24,0)],
 // Scene 18: Grand Finale 2027 — wide festive hand-in-hand wave -> warm push-in keeping "YAY 2027!" & gifts 100% uncropped!
 [149.20,shot([0,1.45,10.35],[0,1.40,.26],24,0)],
 // The last talk: closer, with the sky above them left free for the bubbles; then very slowly in on the hug.
 at(195.6,shot([0,1.44,10.10],[0,1.40,.27],24,0)),
 at(198.0,shot([0,1.44,9.30],[0,1.52,.28],24,0)),
 at(206.6,shot([0,1.43,9.10],[0,1.52,.28],24,0)),
 at(209.8,shot([0,1.42,8.30],[0,1.50,.28],24,0)),
 at(220.6,shot([0,1.40,7.50],[0,1.44,.28],24,0)),
 at(229.0,shot([0,1.41,8.60],[0,1.38,.28],24,0))
])

// ---- Tu's exact heartfelt Vietnamese captions (unhurried 7–13 chars/sec across Scenes 5–18 with generous emotional breathing room!)
export const lines=[
 [34.5,38.5,'Thôi, mình làm hòa nhé.<br>Đưa tay anh, mình cùng đón giao thừa.'],
 [39.8,46.2,'<strong>Chúc Mừng Năm Mới, Linh Linh!</strong><span class="sub">Happy New Year 2027</span>'],
 [48.0,52.3,'Em cứ ngắm pháo hoa đi…'],
 [53.4,58.2,'<em>Anh ngắm em.</em>'],
 [60.4,65.4,'Trời lạnh quá…<br>Mình đi uống cacao nóng nhé!'],
 [70.7,76.1,'Cốc này chúc em công việc thuận lợi,<br>ví lúc nào cũng rủng rỉnh!'],
 [76.9,82.1,'Cốc này chúc em luôn khỏe,<br>trời trở gió cũng không thấy lạnh.'],
 [83.3,85.9,'Thì ra anh cũng có ria!'],
 [86.3,90.5,'Mong ngày nào em cũng có chuyện vui<br>để cười rạng rỡ như thế này.'],
 [91.4,95.8,'Anh thật sự muốn<br>mình còn một đoạn đường đi cùng nhau.'],
 [96.4,100.7,'Nhưng càng muốn bước gần,<br>anh càng hiểu mọi thứ khó đến nhường nào.'],
 [104.5,109.1,'Có những lúc em im lặng,<br>anh không biết em bận hay chỉ muốn yên lặng.'],
 [109.7,113.9,'Nếu em cảm thấy điều gì,<br>hãy nói cho anh biết nhé.'],
 [116.3,121.9,'Vì khi em im lặng,<br>anh không biết phải làm gì cho đúng.'],
 [123.1,127.9,'Anh hiểu, có thể sang năm 2027<br>mình sẽ đi về hai phía.'],
 [128.4,132.2,'Nhưng trước ngã rẽ này,<br>anh vẫn muốn đi cùng em thêm một đoạn.'],
 [133.1,136.9,'Nếu em chọn con đường khác,<br>anh sẽ tôn trọng điều đó.'],
 [137.7,142.9,'Anh chỉ mong em được bình yên.<br>Anh đã thật lòng muốn ở bên em.'],
 [143.7,148.1,'<span class="sub" style="margin:0;font-size:1em">Dù đường mình có rẽ, anh vẫn nhớ đoạn đường này.</span>'],
 [148.5,153.2,'Thôi, mình cùng nhìn lại<br>những điều em đã làm được trong 2026 nhé!'],
 [157.4,161.4,'Một năm qua, em đã đi qua<br>nhiều điều chẳng hề dễ dàng.'],
 [162.1,167.1,'Nhưng em vẫn cố gắng từng ngày,<br>vẫn bước tiếp theo cách của riêng em.'],
 [167.8,172.8,'<strong>Nhìn lại 2026,<br>anh biết em đã làm được rất nhiều.</strong>'],
 [173.6,179.8,'Anh thật lòng tự hào về em.<span class="sub">Và anh mừng vì em vẫn luôn là em.</span>'],
 [184.0,189.6,'<strong>Chúc em năm 2027<br>rực rỡ theo cách của riêng em!</strong>'],
 [190.3,196.1,'Mong em luôn bình an, hạnh phúc<br>và được làm điều mình yêu.'],
 [221.4,230,'<span class="sig" style="margin:0;font-size:max(19px,1.18em)">— Tặng Linh, từ Tú ♥</span>']
]

// ---- iOS-compatible streaming BGM (<audio> + MediaElementAudioSourceNode -> GainNode: <2MB RAM, instant play, plays even in iPhone Silent Mode!) + WebAudio SFX
function createAudio(){
 const q=new URLSearchParams(location.search)
 if(q.has('sheet')||q.has('t'))return null
 let ctx=null,noiseBuf=null,sfxBus=null,bgmGain=null,bgmEl=null,bgmSrc=null
 let unlocked=false,muted=false,lastT=-1,pausedWas=false
 const foley=createWorldFoley()
 const cues=[
  [8.25,'snowThud',1],[9.20,'sparkle',.9],[23.84,'snowballHit',1],[25.23,'snowThud',.30],[26.09,'snowThud',.36],[26.88,'snowThud',.24],[27.77,'snowThud',.34],
  [35.40,'sparkle',.85],[40.12,'fwLaunch',.9],[40.55,'popperPop',1],
  [40.65,'fwBoom',1.1],[40.82,'fwLaunch',.85],[41.38,'fwBoom',1.0],
  [41.88,'fwBoom',1.0],[42.05,'fwLaunch',.95],[42.58,'fwBoom',1.15],
  [43.35,'fwBoom',1.0],[43.60,'fwBoom',.95],[43.98,'fwLaunch',.85],[44.48,'fwBoom',1.05],
  [48.70,'fwBoom',.85],[49.90,'fwBoom',.9],[51.10,'fwBoom',.82],[52.00,'fwBoom',.72],[53.05,'fwBoom',.55],[54.05,'fwBoom',.45],[55.00,'fwBoom',.45],[55.95,'fwBoom',.42],[56.75,'fwBoom',.48],[57.70,'fwBoom',.52],
  [63.85,'clink',1],[73.90,'sparkle',.8],[79.40,'paper',.9],
  ...Array.from({length:12},(_,i)=>[+(STEP_T0+i*STEP_DT).toFixed(2),'monthStep',.45+.04*i]),
  [140.95,'fwBoom',1.1],[141.50,'fwBoom',1.0],[142.70,'fwBoom',1.15],[144.20,'fwBoom',1.1],
  [146.50,'fwBoom',1.05],[148.10,'fwBoom',1.1],[150.10,'fwBoom',1.05],[152.20,'fwBoom',1.1],
  [155.30,'fwBoom',1.0],[157.40,'fwBoom',1.0]
 ].map(([at,name,k])=>[+toNewT(at).toFixed(2),name,k]).concat(BUBBLES.map(([a])=>[a,'boop',.55]))
 const isMobBtn=typeof matchMedia!=='undefined'&&(matchMedia('(pointer:coarse)').matches||innerWidth<600)
 const btn=document.createElement('button')
 btn.type='button';btn.title='Bật / tắt nhạc nền'
 btn.style.cssText=`position:absolute;z-index:4;right:12px;bottom:14px;width:36px;height:36px;border-radius:50%;border:1px solid #ffffff33;background:${isMobBtn?'#13234de6':'#13234dcc'};color:#fff6e8;font-size:15px;display:grid;place-items:center;cursor:pointer;padding:0;${isMobBtn?'':'backdrop-filter:blur(6px);'}transition:opacity .25s,transform .2s`
 const refreshBtn=()=>{btn.textContent=muted||!unlocked?'🔇':'🔊';btn.style.opacity=unlocked&&!muted?'.55':'.92'}
 refreshBtn()
 document.querySelector('#frame')?.appendChild(btn)

 const ensure=()=>{
  if(!bgmEl){
   bgmEl=document.createElement('audio')
   bgmEl.src='./bgm-winter-2027.mp3?v=2027p'
   bgmEl.loop=true;bgmEl.preload='auto';bgmEl.playsInline=true
   bgmEl.setAttribute('playsinline','')
  }
  if(!ctx){
   const AC=window.AudioContext||window.webkitAudioContext
   if(AC){
    ctx=new AC()
    sfxBus=ctx.createGain();sfxBus.gain.value=.85;sfxBus.connect(ctx.destination)
    foley.init(ctx,sfxBus)
    bgmGain=ctx.createGain();bgmGain.gain.value=.55;bgmGain.connect(ctx.destination)
    try{bgmSrc=ctx.createMediaElementSource(bgmEl);bgmSrc.connect(bgmGain)}catch{}
    const len=Math.floor(ctx.sampleRate*.6);noiseBuf=ctx.createBuffer(1,len,ctx.sampleRate)
    const d=noiseBuf.getChannelData(0);for(let i=0;i<len;i++)d[i]=(hash(i*.73+11)*2-1)
   }
  }
  if(ctx&&ctx.state==='suspended')ctx.resume().catch(()=>{})
 }
 const playBgm=()=>{if(bgmEl&&!muted){bgmEl.muted=false;bgmEl.play().catch(()=>{})}}
 const stopBgm=()=>{if(bgmEl)try{bgmEl.pause()}catch{}}
 const unlock=()=>{if(muted)return;ensure();unlocked=true;playBgm();refreshBtn()}
 const restart=()=>{lastT=-1;if(!unlocked){unlock();return}ensure();if(bgmEl){try{bgmEl.currentTime=0}catch{}playBgm()}}
 const seek=t=>{lastT=Number.isFinite(t)?t:-1}
 window.__startGiftAudio=unlock
 window.__restartGiftAudio=restart
 window.__seekGiftAudio=seek
 btn.addEventListener('click',e=>{
  e.stopPropagation()
  if(!unlocked){muted=false;unlock();return}
  muted=!muted
  if(muted)stopBgm();else{ensure();playBgm()}
  refreshBtn()
 })
 addEventListener('pointerdown',e=>{if(!unlocked&&!muted&&!(e.target?.closest?.('#gate')&&!e.target.closest('#gbtn,.env-render-card')))unlock()},{passive:true})
 addEventListener('keydown',()=>{if(!unlocked&&!muted)unlock()},{passive:true})

 const noise=(t0,dur,freq,type,vol)=>{
  if(!ctx||!noiseBuf)return
  const s=ctx.createBufferSource();s.buffer=noiseBuf
  const f=ctx.createBiquadFilter();f.type=type;f.frequency.setValueAtTime(freq,t0)
  const g=ctx.createGain();g.gain.setValueAtTime(Math.max(.0001,vol),t0);g.gain.exponentialRampToValueAtTime(.0001,t0+dur)
  s.connect(f);f.connect(g);g.connect(sfxBus);s.start(t0);s.stop(t0+dur+.02)
 }
 const tone=(t0,f0,f1,dur,vol)=>{
  if(!ctx)return
  const o=ctx.createOscillator(),g=ctx.createGain()
  o.type='sine';o.frequency.setValueAtTime(f0,t0);if(f1!==f0)o.frequency.exponentialRampToValueAtTime(f1,t0+dur)
  g.gain.setValueAtTime(.0001,t0);g.gain.linearRampToValueAtTime(vol,t0+.01);g.gain.exponentialRampToValueAtTime(.0001,t0+dur)
  o.connect(g);g.connect(sfxBus);o.start(t0);o.stop(t0+dur+.03)
 }
 const play=(name,k=1)=>{
  if(!unlocked||muted||!ctx||ctx.state!=='running')return
  const now=ctx.currentTime+.005
  if(name==='snowThud'){tone(now,130,44,.18,.15*k);noise(now,.18,660,'lowpass',.11*k)}
  else if(name==='snowballHit'){noise(now,.14,1150,'bandpass',.14*k);tone(now,120,46,.14,.09*k)}
  else if(name==='sparkle'){[740,880,1175].forEach((f,i)=>tone(now+i*.06,f,f,.55,.038*k))}
  else if(name==='clink'){[1480,2220].forEach((f,i)=>tone(now+i*.014,f,f,.38,.075*k))}
  else if(name==='paper'){noise(now,.19,1850,'bandpass',.085*k)}
  else if(name==='starChime'){[587,740,880,1175].forEach((f,i)=>tone(now+i*.055,f,f,.65,.038*k))}
  else if(name==='monthStep'){const sc=[523,587,659,740,784,880,988,1046,1175,1318,1397,1568];const f=sc[Math.min(11,Math.max(0,Math.round((k-.45)/.04)))];tone(now,f,f*1.004,.48,.032)}
  else if(name==='popperPop'){
   tone(now,340,740,.08,.13*k);tone(now+.035,310,690,.08,.11*k)
   noise(now,.06,2400,'bandpass',.18*k);noise(now+.03,.24,3800,'highpass',.08*k)
   ;[880,1108,1318].forEach((f,i)=>tone(now+.05+i*.045,f,f,.6,.032*k))
  }else if(name==='fwLaunch'){tone(now,380,1040,.32,.028*k)}
  else if(name==='fwBoom'){
   tone(now,115,36,.46,.17*k);noise(now,.30,460,'lowpass',.13*k)
   for(let j=0;j<4;j++)noise(now+.12+j*.07,.07,3500+j*650,'highpass',.032*k)
  }else if(name==='boing'){
   tone(now,210,430,.14,.11*k);tone(now+.06,430,270,.16,.07*k)
  }else if(name==='boop'){
   tone(now,320,560,.09,.09*k)
  }else if(name==='ting'){
   [1560,2340].forEach((f,i)=>tone(now+i*.015,f,f,.35,.055*k))
  }
 }
 window.__playGiftSfx=play
 return {
  play,
  seek,
  updateFoley(data){
   const paused=!!document.querySelector('#frame')?.classList.contains('paused')
   foley.update({...data,paused,isMuted:muted||!unlocked})
  },
  sync(t){
   const paused=document.querySelector('#frame')?.classList.contains('paused')
   if(unlocked&&!muted){
    if(paused&&!pausedWas){ctx?.suspend().catch(()=>{});stopBgm();pausedWas=true}
    else if(!paused&&pausedWas){ctx?.resume().catch(()=>{});playBgm();pausedWas=false}
    if(bgmGain&&ctx){
     // Works natively on iOS Safari! Smoothly ducks during Scene 8 & Scene 15 confession, swells warmly for Grand Finale!
     const duck=1-.32*(ss(t,53.2,54.6)*(1-ss(t,58.2,59.5))+ss(t,122.1,123.9)*(1-ss(t,153.2,155.0)))
     const swell=1+.12*ss(t,183.5,185.8)-.20*ss(t,208.0,210.5)
     const target=clamp(.58*ss(t,0,.8)*duck*swell,.10,.68)
     bgmGain.gain.setTargetAtTime(target,ctx.currentTime,.25)
    }
   }
   if(!paused&&lastT>=0&&t>lastT&&t-lastT<.25){
    for(const [at,name,k] of cues)if(lastT<at&&t>=at)play(name,k)
   }
   lastT=t
  }
 }
}

// ---- Shared procedural visuals initialized once in init(kit)
const POP=40.55
const poppers=[],cabins=[],streamers=[]
let anhTail=null,stringGroup=null,villageGroup=null,pineLights=null,bokehTex=null,stage2Done=false
let breathSprites=[],emMouth=null,hugHearts=[]
let audio=null,animeLook=null,interact=null,cafe=null,outdoorActs=null
let confettiMesh=null,confettiSpark=null,fwPoints=null,fwLines=null,fwFlashes=[],fwSkyGlow=null
let warmPool=null,gloveRim=null,cafeWarmLight=null,cafeBounceLight=null
let confettiSeeds=[],fwSpecs=[]

function makeBokehDiskTex(){
 const c=document.createElement('canvas');c.width=c.height=128
 const x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64)
 g.addColorStop(0,'rgba(255,252,232,1)')
 g.addColorStop(.44,'rgba(255,232,168,.88)')
 g.addColorStop(.70,'rgba(255,198,108,.48)')
 g.addColorStop(.88,'rgba(255,168,72,.12)')
 g.addColorStop(1,'rgba(255,150,55,0)')
 x.fillStyle=g;x.fillRect(0,0,128,128)
 return new T.CanvasTexture(c)
}

function makeSparkTex(){
 const c=document.createElement('canvas');c.width=c.height=64
 const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32)
 g.addColorStop(0,'rgba(255,255,255,1)')
 g.addColorStop(.18,'rgba(255,248,225,.85)')
 g.addColorStop(.45,'rgba(255,220,160,.22)')
 g.addColorStop(1,'rgba(255,200,120,0)')
 x.fillStyle=g;x.fillRect(0,0,64,64)
 return new T.CanvasTexture(c)
}

function makeCabin(glowTex,seed){
 return createAlpineChalet(glowTex,seed)
}

function buildFireworkSpecs(){
 const pals={
  gold:['#fffde8','#ffe892','#ffc450','#ffd968','#ffa23a'],
  peach:['#fff4f8','#ff94ba','#ffd28a','#ff6098','#ffe4be'],
  cyan:['#f2ffff','#78ecff','#b6d4ff','#ffe68a','#7df4b8'],
  festive:['#fffbe4','#ffd866','#ff7ea8','#78eaff','#88f6b4','#cfa0ff'],
  rose:['#fff3f6','#ffb0c8','#ffe08a','#ff7aa2','#d2a4ff']
 }
 const defs=[
  // === Scene 6 (z = -24, front view): 8 grand multi-ring bursts positioned cleanly BELOW open-sky caption! ===
  {boom:40.65,pos:[-2.15,4.25,-24],type:'willow',pal:'gold',scale:1.68,n:132,seed:100},
  {boom:40.82,pos:[2.15,4.45,-24],type:'crown',pal:'rose',scale:1.56,n:118,seed:220},
  {boom:41.38,pos:[1.35,4.35,-24],type:'heart',pal:'peach',scale:1.48,n:96,seed:340},
  {boom:41.88,pos:[-1.75,4.05,-24.5],type:'crown',pal:'cyan',scale:1.62,n:126,seed:460},
  {boom:42.58,pos:[-.05,4.55,-25],type:'grand',pal:'festive',scale:1.88,n:162,seed:580},
  {boom:43.35,pos:[-2.05,4.25,-24],type:'willow',pal:'gold',scale:1.65,n:128,seed:700},
  {boom:43.60,pos:[2.05,4.15,-24],type:'crown',pal:'peach',scale:1.54,n:116,seed:820},
  {boom:44.48,pos:[.48,4.35,-24.5],type:'willow',pal:'gold',scale:1.72,n:140,seed:940},
  // === Scene 7 (z = +21, back view looking +Z!): bursts all through; from 53 s the camera looks a little to the right (x = 4.7 is the middle of the frame out there), and they stay below the caption. ===
  {boom:48.70,pos:[-1.75,4.15,21],type:'willow',pal:'gold',scale:1.68,n:132,seed:1100},
  {boom:49.90,pos:[1.45,4.10,21],type:'heart',pal:'peach',scale:1.56,n:104,seed:1220},
  {boom:51.10,pos:[-.10,4.35,22],type:'grand',pal:'festive',scale:1.82,n:154,seed:1340},
  {boom:52.00,pos:[1.55,4.05,21],type:'crown',pal:'rose',scale:1.54,n:118,seed:1460},
  {boom:53.05,pos:[3.30,3.75,21],type:'willow',pal:'gold',scale:1.50,n:120,seed:1480},
  {boom:54.05,pos:[5.95,3.95,21],type:'crown',pal:'cyan',scale:1.38,n:108,seed:1510},
  {boom:55.00,pos:[4.60,3.55,22],type:'heart',pal:'peach',scale:1.42,n:100,seed:1540},
  {boom:55.95,pos:[3.20,3.90,21],type:'crown',pal:'rose',scale:1.40,n:110,seed:1570},
  {boom:56.75,pos:[5.90,3.65,21],type:'willow',pal:'gold',scale:1.52,n:122,seed:1600},
  {boom:57.70,pos:[4.40,3.95,22],type:'grand',pal:'festive',scale:1.55,n:140,seed:1630},
  // === Scene 18 Grand Finale 2027 (z = -24): Continuous Radiant Golden Willow & Festive Crowns (zero empty beats; hearts only in signature ♥!) ===
  {boom:140.95,pos:[-2.15,4.10,-24],type:'willow',pal:'gold',scale:1.74,n:134,seed:1700},
  {boom:141.50,pos:[2.15,4.25,-24],type:'crown',pal:'gold',scale:1.62,n:122,seed:1820},
  {boom:142.70,pos:[.04,4.25,-25],type:'grand',pal:'gold',scale:1.78,n:148,seed:1940},
  {boom:144.20,pos:[-1.85,4.00,-24.5],type:'willow',pal:'gold',scale:1.70,n:130,seed:2060},
  {boom:145.35,pos:[1.85,4.25,-24],type:'crown',pal:'gold',scale:1.68,n:128,seed:2120},
  {boom:146.50,pos:[-.08,4.30,-25],type:'grand',pal:'festive',scale:1.86,n:160,seed:2180},
  {boom:148.10,pos:[1.65,4.15,-24.5],type:'willow',pal:'gold',scale:1.76,n:140,seed:2300},
  {boom:150.10,pos:[-2.05,4.05,-24],type:'crown',pal:'gold',scale:1.72,n:132,seed:2420},
  {boom:152.20,pos:[1.95,4.15,-24],type:'willow',pal:'gold',scale:1.68,n:126,seed:2540},
  {boom:154.05,pos:[-1.85,4.10,-24.5],type:'willow',pal:'gold',scale:1.74,n:136,seed:2600},
  {boom:155.30,pos:[1.70,4.20,-24.5],type:'grand',pal:'gold',scale:1.76,n:144,seed:2660},
  {boom:157.40,pos:[-1.60,4.10,-25],type:'willow',pal:'gold',scale:1.68,n:130,seed:2780},
  {boom:158.65,pos:[1.55,4.15,-25],type:'crown',pal:'gold',scale:1.62,n:120,seed:2860}
 ].map(d=>({...d,boom:toNewT(d.boom)}))
 return defs.map(d=>{
  const pal=pals[d.pal],sparks=[]
  for(let i=0;i<d.n;i++){
   const r1=hash(d.seed+i*3+1),r2=hash(d.seed+i*3+2),r3=hash(d.seed+i*3+3)
   let vx,vy,vz,life,grav,drag,sz
   if(d.type==='heart'){
    const inner=i<d.n*.34,idx=inner?i:i-Math.floor(d.n*.34),tot=inner?Math.floor(d.n*.34):(d.n-Math.floor(d.n*.34))
    const a=(idx/tot)*2*PI,ring=inner?.62:1.0
    const hx=(16*Math.pow(sin(a),3))/17
    const hy=(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a))/17
    const spd=(2.25+(i%2)*.14)*d.scale*ring
    vx=hx*spd;vy=hy*spd;vz=(r1-.5)*.32*d.scale;life=2.35+r2*.40;grav=.38;drag=1.42;sz=inner?.88:1.15
   }else if(d.type==='willow'){
    const inner=i<d.n*.22
    const th=r1*2*PI,ph=Math.acos(2*r2-1),spd=(inner?(.75+r3*.65):(1.45+r3*1.95))*d.scale
    vx=sin(ph)*cos(th)*spd;vy=cos(ph)*spd*.86+.38*d.scale;vz=sin(ph)*sin(th)*spd*.55
    life=2.65+r3*.65;grav=1.18;drag=1.12;sz=inner?.85:1.05
   }else if(d.type==='grand'){
    const th=r1*2*PI,ph=Math.acos(2*r2-1)
    const tier=i<d.n*.24?0:(i<d.n*.58?1:2)
    const spd=(tier===0?1.05:(tier===1?1.85:2.55+r3*.65))*d.scale
    vx=sin(ph)*cos(th)*spd;vy=cos(ph)*spd+(tier===2?.25*d.scale:0);vz=sin(ph)*sin(th)*spd*.58
    life=(tier===2?2.75:2.25)+r3*.45;grav=tier===2?1.02:.58;drag=tier===2?1.18:1.45;sz=tier===0?.85:1.15
   }else{
    const th=r1*2*PI,ph=Math.acos(2*r2-1),ring=i<d.n*.34?.56:1.0,spd=(2.10+r3*.75)*ring*d.scale
    vx=sin(ph)*cos(th)*spd;vy=cos(ph)*spd;vz=sin(ph)*sin(th)*spd*.58
    life=2.25+r3*.48;grav=.64;drag=1.42;sz=i<d.n*.34?.82:1.12
   }
   const col=C(pal[i%pal.length])
   sparks.push({vx,vy,vz,r:col.r,g:col.g,b:col.b,life,grav,drag,sz,phase:r1*25})
  }
  return {...d,sparks,col:C(pal[1])}
 })
}

function attachPopper(id,actor,grip,idx,props,isMob=false){
 if(!props||!actor||poppers[idx])return
 const p=find(props,'Popper_'+id)
 hold(p,actor.bones[grip])
 p.rotation.x=PI/2
 p.traverse(m=>{if(m.isMesh){m.castShadow=!isMob;m.frustumCulled=false}})
 p.visible=false
 poppers[idx]=[p,find(p,'Burst_'+id)]
}

export function initStage2(kit){
 if(stage2Done||!kit.boy)return Promise.resolve()
 stage2Done=true
 anhTail=find(kit.boy.root,'Tail')
 attachPopper('R',kit.girl,'Grip_R',0,kit.props,kit.isMob)
 attachPopper('L',kit.boy,'Grip_L',1,kit.props,kit.isMob)
 animeLook?.patchBoy?.(kit.anh)
 animeLook?.patchHair?.(kit.outfit?.hair)
 interact=setupInteract(kit,animeLook,audio)

 const warmList=async list=>{
  if(!kit.gl)return
  if(kit.prewarmObjs){await kit.prewarmObjs(list);return}
  for(const g of list){
   if(!g)continue
   try{if(kit.gl.compileAsync)await kit.gl.compileAsync(g,kit.camera,kit.scene);else kit.gl.compile(g,kit.camera,kit.scene)}catch{}
  }
 }

 if(kit.headless){
  cafe=createCafe(kit,bokehTex)
  kit.cafe=cafe
  outdoorActs=createOutdoorActs(kit,bokehTex)
  return Promise.resolve()
 }
 // Build & asynchronously pre-compile every hidden scene/effect AFTER its textures & hill.bin finish loading so camera transitions have ZERO shader-compile freezes!
 const yieldFrame=ms=>new Promise(r=>setTimeout(r,ms))
 return (async()=>{
  await yieldFrame(40)
  await warmList([kit.outfit?.hair,kit.anh,stringGroup,villageGroup,pineLights,confettiMesh,confettiSpark,...streamers.map(s=>s.mesh),fwPoints,fwLines,fwFlashes[0],breathSprites[0]?.sp,hugHearts[0]?.sp])
  await yieldFrame(50)
  cafe=createCafe(kit,bokehTex)
  kit.cafe=cafe
  await yieldFrame(50)
  outdoorActs=createOutdoorActs(kit,bokehTex)
  // Pre-compile cafe, mountain (including hill.bin mesh!), honest pause, and finale once their async assets finish loading
  Promise.resolve(cafe.cocoaReady).catch(()=>{}).then(()=>yieldFrame(60)).then(()=>warmList([cafe.group,cafe.cupEm,cafe.cupAnh,cafe.note]))
  Promise.resolve(outdoorActs.hillReady).catch(()=>{}).then(()=>yieldFrame(90)).then(()=>warmList([outdoorActs.mtnGroup,outdoorActs.honestGroup,outdoorActs.finaleGroup]))
 })()
}

export function init(kit){
 const {scene,props,girl}=kit
 bokehTex=makeBokehDiskTex()
 const sparkTex=makeSparkTex()
 audio=createAudio()
 animeLook=setupAnimeLook(kit,kit.physics?.uniforms)
 kit.updateAnimeLook=(tb,opts)=>animeLook?.update(tb,opts)
 kit.updateFoley=data=>audio?.updateFoley?.(data)

 // 1. Party poppers mounted to outer fists (Em's Popper_R in Stage 1 if props loaded; Anh's Popper_L in initStage2)
 attachPopper('R',girl,'Grip_R',0,props,kit.isMob)

 // 2. Organic asymmetric golden bokeh string lights (Scene 5 backdrop)
 stringGroup=new T.Group();stringGroup.visible=false;scene.add(stringGroup)
 const cableMat=new T.LineBasicMaterial({color:'#1c2a48',transparent:true,opacity:.22})
 const strands=[
  {z:-3.5,x0:-1.20,y0:1.42,x1:1.05,y1:1.22,sag:.24,n:9,sz:.28,seed:11},
  {z:-4.3,x0:-1.38,y0:1.38,x1:1.42,y1:1.68,sag:.32,n:11,sz:.38,seed:29},
  {z:-5.2,x0:-1.75,y0:1.76,x1:1.50,y1:1.52,sag:.38,n:13,sz:.46,seed:47},
  {z:-6.1,x0:-2.05,y0:1.62,x1:1.95,y1:2.02,sag:.42,n:10,sz:.54,seed:71}
 ]
 const allBokeh=[]
 for(const st of strands){
  const pts=[]
  for(let i=0;i<=24;i++){
   const f=i/24,x=st.x0+(st.x1-st.x0)*f,y=st.y0+(st.y1-st.y0)*f-st.sag*4*f*(1-f)
   pts.push(V(x,y,st.z))
  }
  stringGroup.add(new T.Line(new T.BufferGeometry().setFromPoints(pts),cableMat))
  for(let i=0;i<st.n;i++){
   const f=clamp((i+.45+(hash(st.seed+i*13)-.5)*.42)/st.n,.06,.94)
   const x=st.x0+(st.x1-st.x0)*f
   const y=st.y0+(st.y1-st.y0)*f-st.sag*4*f*(1-f)-.012
   allBokeh.push({x,y,z:st.z+.02,sz:st.sz*(.72+.58*hash(st.seed+i*19)),ph:hash(st.seed+i*31)*12,op:.78+.22*hash(st.seed+i*7)})
  }
 }
 for(let i=0;i<36;i++){
  const side=i%2?1:-1,r1=hash(i*19+3),r2=hash(i*19+7),r3=hash(i*19+11)
  allBokeh.push({x:side*(.22+r1*.92)+(r2-.5)*.24,y:.72+r2*1.48,z:-3.2-r3*4.2,sz:.24+.36*hash(i*19+15),ph:r1*15,op:.52+.42*r2})
 }
 for(let i=0;i<7;i++){
  const r1=hash(i*41+5),r2=hash(i*41+9)
  allBokeh.push({x:(r1-.5)*.82,y:.16+r2*.26,z:-1.7-hash(i*41+13)*1.8,sz:.15+.14*r2,ph:r1*20,op:.22})
 }
 const bPos=new Float32Array(allBokeh.length*3),bCol=new Float32Array(allBokeh.length*3),bSz=new Float32Array(allBokeh.length)
 allBokeh.forEach((b,i)=>{
  bPos[i*3]=b.x;bPos[i*3+1]=b.y;bPos[i*3+2]=b.z;bSz[i]=b.sz
  const c=C('#fff3c4').lerp(C('#ffb44c'),hash(i*7.3)*.6).multiplyScalar(b.op)
  bCol[i*3]=c.r;bCol[i*3+1]=c.g;bCol[i*3+2]=c.b
 })
 const bGeo=new T.BufferGeometry()
 bGeo.setAttribute('position',new T.BufferAttribute(bPos,3))
 bGeo.setAttribute('color',new T.BufferAttribute(bCol,3))
 bGeo.setAttribute('aSize',new T.BufferAttribute(bSz,1))
 const bMat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,
  uniforms:{uMap:{value:bokehTex},uOp:{value:0},uScale:{value:640}},
  vertexShader:`attribute vec3 color;attribute float aSize;varying vec3 vC;uniform float uScale;
   void main(){vC=color;vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=aSize*uScale/max(.8,-mv.z);}`,
  fragmentShader:`uniform sampler2D uMap;uniform float uOp;varying vec3 vC;
   void main(){vec4 t=texture2D(uMap,gl_PointCoord);if(t.a<.01)discard;gl_FragColor=vec4(vC*t.rgb,t.a*uOp);}`
 })
 const bPts=new T.Points(bGeo,bMat);bPts.frustumCulled=false;stringGroup.add(bPts)
 stringGroup.userData={bMat,allBokeh,bSz,bGeo}

 // 3. Cozy lit alpine wooden cabins (Scenes 6 & 18 village square!)
 villageGroup=new T.Group();villageGroup.visible=false;scene.add(villageGroup)
 for(const [x,z,sc,rot] of [
  [-1.36,-6.35,.55,.26],[1.38,-6.35,.62,-.24],
  [-1.95,-9.8,.50,.18],[2.05,-9.8,.52,-.16]
 ]){
  const cab=makeCabin(bokehTex,x*13+z)
  cab.position.set(x,-.02,z);cab.scale.setScalar(sc);cab.rotation.y=rot
  villageGroup.add(cab);cabins.push(cab)
 }

 // Warm outer-surface golden fairy lights wrapping the closest framing pines
 const pPts=[],pCols=[]
 for(const [tx,tz,ts] of [[-1.5,-7,1.12],[1.55,-7.6,1.05],[-2.35,-8.4,1.3],[2.4,-9.4,1.35],[-5.5,-7.5,1.15],[-2.9,-7.8,1.08]]){
  for(let i=0;i<28;i++){
   const f=i/28,a=f*22+(tx>0?1.5:0),R=((1-f)*.72+.08)*ts
   pPts.push(tx+Math.sin(a)*R,.32+f*2.02*ts,tz+Math.cos(a)*R+.08)
   const c=C('#fff1bd').lerp(C('#ffbc58'),hash(i*11+tx)*.5)
   pCols.push(c.r,c.g,c.b)
  }
 }
 const plGeo=new T.BufferGeometry()
 plGeo.setAttribute('position',new T.Float32BufferAttribute(pPts,3))
 plGeo.setAttribute('color',new T.Float32BufferAttribute(pCols,3))
 pineLights=new T.Points(plGeo,new T.PointsMaterial({map:bokehTex,size:.30,vertexColors:true,transparent:true,opacity:.95,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}))
 pineLights.frustumCulled=false;pineLights.visible=false;scene.add(pineLights)

 // 4. Scene 6 Poppers confetti + curly golden streamers + star sparkles
 const confCount=128
 confettiMesh=new T.InstancedMesh(new T.PlaneGeometry(.046,.025),new T.MeshBasicMaterial({side:T.DoubleSide,toneMapped:false}),confCount)
 confettiMesh.frustumCulled=false;confettiMesh.visible=false
 const confCols=['#ffe268','#ffc246','#fff0a0','#ff8ab0','#7ee8ff','#92f2b8','#fffbe6']
 confettiSeeds=Array.from({length:confCount},(_,i)=>{
  confettiMesh.setColorAt(i,C(confCols[i%confCols.length]))
  return {side:i%2,a:hash(i*5+1)*2*PI,sp:.20+.40*hash(i*5+2),up:.88+1.10*hash(i*5+3),out:-.04+.24*hash(i*5+4),
   rx:hash(i*7+1)*8,ry:hash(i*7+2)*10,rz:hash(i*7+3)*7,sway:.04+.07*hash(i*7+4),sc:.76+.72*hash(i*7+5),life:2.7+1.4*hash(i*7+6)}
 })
 confettiMesh.instanceColor.needsUpdate=true;scene.add(confettiMesh)

 const ribbonMats=['#ffe46a','#ffc646','#fff0a0','#ff9bb6','#8ceaff'].map(col=>new T.MeshBasicMaterial({color:col,toneMapped:false}))
 for(let s=0;s<2;s++)for(let k=0;k<6;k++){
  const pts=[]
  for(let j=0;j<=26;j++){const u=j/26,ang=u*PI*5.2+k*1.3,rad=.025*(.35+.65*u);pts.push(V(cos(ang)*rad,u*.28,sin(ang)*rad))}
  const mesh=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),30,.0082,6,false),ribbonMats[k%ribbonMats.length])
  mesh.visible=false;mesh.frustumCulled=false;scene.add(mesh)
  streamers.push({mesh,side:s,k,ang:(k-2.5)*.30,up:.88+.34*hash(s*19+k*7),out:-.02+.18*hash(s*23+k*11),spin:2.6+2.0*hash(s*29+k*13)})
 }

 const spCount=44,spPos=new Float32Array(spCount*3),spCol=new Float32Array(spCount*3),spGeo=new T.BufferGeometry()
 spGeo.setAttribute('position',new T.BufferAttribute(spPos,3))
 spGeo.setAttribute('color',new T.BufferAttribute(spCol,3))
 for(let i=0;i<spCount;i++){const c=C(i%3?'#ffe684':'#fffbe6');spCol[i*3]=c.r;spCol[i*3+1]=c.g;spCol[i*3+2]=c.b}
 confettiSpark=new T.Points(spGeo,new T.PointsMaterial({map:sparkTex,size:.21,vertexColors:true,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}))
 confettiSpark.frustumCulled=false;confettiSpark.visible=false;scene.add(confettiSpark)

 // 5. Grand Pure-time 3D Sky Fireworks (Scenes 6, 7–8, and 18 — buffer sized for max simultaneous shells!)
 fwSpecs=buildFireworkSpecs()
 const maxFwSparks=950,maxFwLines=maxFwSparks*2
 const fwP=new Float32Array(maxFwSparks*3),fwC=new Float32Array(maxFwSparks*3),fwS=new Float32Array(maxFwSparks)
 const fwPGeo=new T.BufferGeometry()
 fwPGeo.setAttribute('position',new T.BufferAttribute(fwP,3))
 fwPGeo.setAttribute('color',new T.BufferAttribute(fwC,3))
 fwPGeo.setAttribute('aSize',new T.BufferAttribute(fwS,1))
 const fwPMat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,
  uniforms:{uMap:{value:sparkTex},uScale:{value:420}},
  vertexShader:`attribute vec3 color;attribute float aSize;varying vec3 vC;uniform float uScale;
   void main(){vC=color;vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=aSize*uScale/max(1.,-mv.z);}`,
  fragmentShader:`uniform sampler2D uMap;varying vec3 vC;
   void main(){vec4 t=texture2D(uMap,gl_PointCoord);if(t.a<.02)discard;gl_FragColor=vec4(vC*t.rgb,t.a);}`
 })
 fwPoints=new T.Points(fwPGeo,fwPMat);fwPoints.frustumCulled=false;fwPoints.visible=false;scene.add(fwPoints)

 const fwLP=new Float32Array(maxFwLines*6),fwLC=new Float32Array(maxFwLines*6)
 const fwLGeo=new T.BufferGeometry()
 fwLGeo.setAttribute('position',new T.BufferAttribute(fwLP,3))
 fwLGeo.setAttribute('color',new T.BufferAttribute(fwLC,3))
 fwLines=new T.LineSegments(fwLGeo,new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.94,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}))
 fwLines.frustumCulled=false;fwLines.visible=false;scene.add(fwLines)

 fwFlashes=fwSpecs.map(f=>{
  const sp=new T.Sprite(new T.SpriteMaterial({map:bokehTex,color:f.col,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}))
  sp.position.set(f.pos[0],f.pos[1],f.pos[2]+(f.pos[2]>0?.4:-.4));sp.visible=false;scene.add(sp);return sp
 })
 fwSkyGlow=new T.PointLight('#ffd480',0,32,1.2);fwSkyGlow.position.set(0,5.5,-8);scene.add(fwSkyGlow)

 warmPool=new T.PointLight('#ffbd68',0,5.5,1.6);warmPool.position.set(.02,.32,-.25);scene.add(warmPool)
 gloveRim=new T.PointLight('#d8e6ff',0,2.6,1.4);gloveRim.position.set(.34,1.08,1.15);scene.add(gloveRim)
 // Pre-register Cocoa stall lights on scene at Frame 0 (intensity=0) so NUM_POINT_LIGHTS stays constant = 5 across the ENTIRE film (ZERO mid-film shader recompile freeze!)
 cafeWarmLight=new T.PointLight('#fff0d8',0,5.6,1.5);cafeWarmLight.position.set(CAFE_X,1.64,CAFE_Z+.90);scene.add(cafeWarmLight)
 cafeBounceLight=new T.PointLight('#ffddb0',0,3.0,1.6);cafeBounceLight.position.set(CAFE_X,.78,CAFE_Z+.88);scene.add(cafeBounceLight)
 kit.cafeLights={warmLight:cafeWarmLight,bounceLight:cafeBounceLight}

 // 6. Soft winter cold-breath wisps (used during Em's cute "Trời lạnh quá…" shiver before walking to Cocoa!)
 emMouth=girl.root.getObjectByName('MouthSocket')
 const bc=document.createElement('canvas');bc.width=bc.height=64
 const bx=bc.getContext('2d'),bg=bx.createRadialGradient(32,32,2,32,32,30)
 bg.addColorStop(0,'rgba(242,248,255,.78)');bg.addColorStop(.45,'rgba(225,238,255,.36)');bg.addColorStop(1,'rgba(210,230,255,0)')
 bx.fillStyle=bg;bx.fillRect(0,0,64,64)
 const breathTex=new T.CanvasTexture(bc)
 breathSprites=Array.from({length:4},(_,i)=>{
  const sp=new T.Sprite(new T.SpriteMaterial({map:breathTex,transparent:true,opacity:0,depthWrite:false}))
  sp.visible=false;scene.add(sp);return {sp,ph:i*.25}
 })

 // 7. Warm floating pink-gold hearts rising softly from Em & Anh's Finale hug!
 const hc=document.createElement('canvas');hc.width=hc.height=64
 const hx=hc.getContext('2d')
 hx.save();hx.translate(32,34)
 const hg=hx.createRadialGradient(0,-2,2,0,-2,24)
 hg.addColorStop(0,'#fff0f5');hg.addColorStop(.45,'#ff8fb3');hg.addColorStop(1,'#ff5c8d')
 hx.fillStyle=hg
 hx.beginPath()
 hx.moveTo(0,18)
 hx.bezierCurveTo(-24,4,-26,-16,-12,-20)
 hx.bezierCurveTo(-3,-22,0,-12,0,-10)
 hx.bezierCurveTo(0,-12,3,-22,12,-20)
 hx.bezierCurveTo(26,-16,24,4,0,18)
 hx.closePath();hx.fill()
 hx.restore()
 const heartTex=new T.CanvasTexture(hc)
 hugHearts=Array.from({length:6},(_,i)=>{
  const col=i%2?'#ff9abb':'#ffe08c'
  const sp=new T.Sprite(new T.SpriteMaterial({map:heartTex,color:col,transparent:true,opacity:0,depthWrite:false,toneMapped:false}))
  sp.visible=false;scene.add(sp);return {sp,ph:i/6,dx:((i%3)-1)*.20+(i%2?.05:-.05)}
 })

 if(kit.boy)initStage2(kit)
}

// ---- Hand-holding reach goals across Scenes 5–18 (maps wall-clock t -> base timeline tb!)
export function reach(t,hands,P,B){
 const tb=toBaseT(t)
 // Earlier contacts are evaluated on the live skeleton in hands-gpt.mjs.
 const breath=.004*sin(t*2.1)
 if(tb>140.0&&P&&B){
  // Scene 18 Grand Finale: warmly hold hands (140.5..149.8) -> transition seamlessly into a cozy two-arm embrace & hand-hold (150.0..159.5)!
  const wFin=ss(tb,140.4,141.3)
  const hugW=ss(t,...HUG),held=wFin*(1-ss(t,195.9,196.7))
  const ey=P.yaw[0],by=B.yaw[0]
  const emSh=V(P.at[0]+.177*cos(ey),P.at[1]+.82,P.at[2]-.177*sin(ey))
  const anhSh=V(B.at[0]-.187*cos(by),B.at[1]+.86,B.at[2]+.187*sin(by))
  const mid=emSh.clone().lerp(anhSh,.47)
  const claspLPos=V(mid.x-.020,.555+breath,mid.z+.045)
  const claspRPos=V(mid.x+.020,.563+breath,mid.z+.038)
  // Hug targets (all <= 0.34 m from live shoulder — ZERO arm stretch or jacket clipping!):
  // Em.Hand_L wraps across Anh's warm chest/waist; Anh.Hand_R wraps warmly behind Em's upper back; Anh.Hand_L holds right over Em's left hand!
  const hugEmL=V(.08,.660+breath,.368)
  const hugAnhR=V(-.11,.715+breath,.150)
  const hugAnhL=V(.145,.672+breath,.412)
  hands.girl.L={to:claspLPos.lerp(hugEmL,hugW),w:Math.max(held,hugW)}
  hands.boy.R={to:claspRPos.lerp(hugAnhR,hugW),w:Math.max(held,hugW)}
  if(hugW>.001)hands.boy.L={to:hugAnhL,w:hugW}
 }else{
  hands.girl.L={to:V(0,.54,.3),w:0}
  hands.boy.R={to:V(0,.54,.3),w:0}
 }

 // Scenes 14–15 (Y-Fork walking hand-in-hand & talking facing -Z): inner hands Em.Hand_R + Anh.Hand_L stay gently held until after 2026 click transition!
 const holdFork=ss(tb,90.35,91.25)*(1-ss(tb,118.30,118.90))
 if(holdFork>.001){
  const kZ=[[90.2,-.30],[92.4,-.62],[93.4,-.78],[94.6,-.95],[96.1,-1.16],[97.4,-1.35],[101.2,-1.86],[104.8,-2.36],[108.4,-2.86],[112.0,-3.36],[115.6,-3.76],[117.1,-3.84]]
  let walkZ=kZ[0][1]
  if(tb>=kZ[kZ.length-1][0])walkZ=kZ[kZ.length-1][1]
  else if(tb>kZ[0][0]){
   for(let i=0;i<kZ.length-1;i++){
    if(tb<=kZ[i+1][0]){const u=(tb-kZ[i][0])/(kZ[i+1][0]-kZ[i][0]);walkZ=kZ[i][1]+(kZ[i+1][1]-kZ[i][1])*u;break}
   }
  }
  const walkOn=ss(tb,90.8,91.8)*(1-ss(tb,115.8,117.1))
  const swing=.040*sin((walkZ+1.35)*PI/.24)*walkOn
  const bob=.007*Math.abs(sin((walkZ+1.35)*PI/.24))*walkOn
  hands.girl.R={to:V(-.028,.545+breath+bob,walkZ-.015+swing),w:holdFork}
  hands.boy.L={to:V(.028,.552+breath+bob,walkZ+.015+swing),w:holdFork}
 }
}

// ---- Sky, nightfall, Aurora Borealis, forest clearings, and foreground corner boughs
export function look(t,set){
 const tb=toBaseT(t)
 set.dusk=1
 set.night=ss(tb,35.4,36.7)
 set.aurora=ss(tb,98.0,104.0)*.5
 set.hideCenterTrees=(tb>=48.0&&tb<59.6)||(tb>=90.35&&tb<139.3)
 // The Y-fork gets its own sparse moving footprints and shader-carved diverging road.
 // Switched on while the cocoa stall still fills the frame, so nothing appears in front of the viewer.
 set.fork=ss(tb,86.5,87.2)*(1-ss(tb,119.1,119.9))
 if(tb>=90.35&&tb<139.3)set.feet=0

 const hideBough=ss(tb,34.0,34.75)
 const showFinale=ss(tb,139.9,141.3)
 set.frame=set.frame.map((b,i)=>{
  if(i>=4){
   const [x,y,r,s]=b
   if(tb>139.3){
    const k=1-showFinale
    return [x*(1.08+.5*k),y-.08-1.25*k,r,s*.94,showFinale>.02?1:0]
   }
   return [x*(1+.5*hideBough),y-1.25*hideBough,r,s,hideBough>.98?0:1]
  }
  return [b[0],b[1],b[2],b[3],0]
 })
}

// ---- Per-frame update (runs from t = 0; keeps t <= 34 completely unchanged!)
const M=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(),S=new T.Vector3(),P0=new T.Vector3()
const POP_ORIGINS=[V(-.82,1.15,.46),V(.85,1.21,.46)]

export function frame(t,kit){
 const {girl,boy,old}=kit
 const tb=toBaseT(t)
 audio?.sync(t)
 animeLook?.update(tb)

 // Keep Scene 1–4 props intact before Scene 5 closeup locks in; hide cleanly during Scenes 5–18 (set-acts repositions Snowman/Score100 when needed).
 const keepOld=tb<36.6
 if(old){
  // The gear sinks into the powder while the camera goes in on the hands; the snowman is behind Em by then.
  const sunk=.16*ss(tb,34.7,36.3)
  for(const s of old.skis||[]){s.o.visible=keepOld;s.o.position.y-=sunk}
  for(const p of old.poles||[])p.o.visible=keepOld
  if(old.helmet)old.helmet.visible=keepOld
  if(tb>=34.75){if(old.man)old.man.visible=false;if(old.sign)old.sign.visible=false}
 }

 // Dynamic caption theme class matching each chapter's mood (wall-clock t for crisp caption transitions!)
 const lnEl=document.querySelector('#line'),hintEl=document.querySelector('#hint')
 if(lnEl){
  const skyOn=(t>=39.2&&t<70.1)||(t>=156.2)
  const cocoaOn=t>=70.1&&t<90.9
  const letterOn=t>=90.9&&t<156.2
  const accentOn=t>=53.2&&t<58.8
  const finaleOn=t>=183.2
  lnEl.classList.toggle('sky',skyOn)
  lnEl.classList.toggle('cocoa',cocoaOn)
  lnEl.classList.toggle('letter',letterOn)
  lnEl.classList.toggle('accent',accentOn)
  lnEl.classList.toggle('finale',finaleOn)
 }
 if(hintEl)hintEl.classList.toggle('on',t>=223.0)

 // Reset everything cleanly when t <= 34 (critical for loop-back, Stage 1 progressive loading & Scene 1–4 parity)
 if(tb<=34){
  if(anhTail)anhTail.rotation.set(0,0,0)
  poppers.forEach(e=>{if(e)e[0].visible=false})
  if(stringGroup)stringGroup.visible=false
  if(villageGroup)villageGroup.visible=false
  if(pineLights)pineLights.visible=false
  if(confettiMesh)confettiMesh.visible=false
  if(confettiSpark)confettiSpark.visible=false
  streamers.forEach(s=>{s.mesh.visible=false})
  breathSprites.forEach(b=>{b.sp.visible=false})
  hugHearts.forEach(h=>{h.sp.visible=false})
  if(fwPoints)fwPoints.visible=false
  if(fwLines)fwLines.visible=false
  fwFlashes.forEach(sp=>{sp.visible=false})
  if(fwSkyGlow)fwSkyGlow.intensity=0
  if(warmPool)warmPool.intensity=0
  if(gloveRim)gloveRim.intensity=0
  cafe?.update(tb)
  outdoorActs?.update(tb)
  interact?.update(tb)
  return
 }
 if(!boy)return

 // 0. Anh's scarf tail: tucked behind back in front shots; fluttering OUTWARD away from Em in back-view shots (7–8 & 14–15, animated on liveTime so it stays alive while waiting for click!)
 const animT=kit.liveTime??t
 if(anhTail){
  const back78=ss(tb,47.4,49.0)*(1-ss(tb,58.5,59.5))
  const back1415=ss(tb,97.0,98.6)*(1-ss(tb,118.9,119.6))
  const tuck=ss(tb,34.0,35.0)*(1-Math.max(back78,back1415))
  const breeze=(back78+back1415)*.08*sin(animT*2.8)
  anhTail.rotation.set(0,-1.08*tuck-2.55*back78+.22*back1415+breeze,.22*tuck+.06*back78+.08*back1415)
 }

 // 1. Subtle expressive animations layered cleanly on top of keyframes (oscillations in real-time t/liveTime, gates in base tb!)
 // Cute winter cold-shiver & warm-hand rub + visible white cold-breath puffs during "Trời lạnh quá… mình đi uống cacao nóng đi!"
 const coldShiver=ss(tb,59.15,59.45)*(1-ss(tb,60.16,60.42))
 if(coldShiver>.01){
  const brrr=Math.pow(Math.max(0,sin(animT*2.55)),4)*coldShiver
  girl.bones.Chest.rotation.z+=.022*sin(animT*32)*brrr
  girl.bones.Head.rotation.z+=.018*sin(animT*32+.7)*brrr
  girl.bones.Forearm_L.rotation.x+=.038*sin(animT*24)*brrr
  girl.bones.Forearm_R.rotation.x-=.038*sin(animT*24)*brrr
  // Gentle encouraging bob on Anh's offered hand while waiting warmly
  boy.bones.Head.rotation.x+=.026*sin(animT*2.2)*coldShiver
  boy.bones.Forearm_R.rotation.x+=.032*sin(animT*2.4)*coldShiver
 }
 // Soft winter cold-breath wisps drifting cleanly into the dark night gap between Em & Anh!
 if(breathSprites.length){
  const breathOn=coldShiver>.02&&!!emMouth
  if(breathOn){
   emMouth.getWorldPosition(P0)
   breathSprites.forEach((b,i)=>{
    const f=((animT*.52+b.ph)%1)
    b.sp.visible=true
    b.sp.position.set(P0.x+.068+f*.18+sin(animT*2.2+i*1.7)*.012,P0.y-.032+f*.145,P0.z+.11+f*.06)
    b.sp.scale.setScalar(.068+f*.14)
    b.sp.material.opacity=sin(PI*f)*.76*coldShiver
   })
  }else{
   breathSprites.forEach(b=>{b.sp.visible=false})
  }
 }
 const laugh11=ss(tb,74.8,75.6)*(1-ss(tb,77.6,78.4))
 if(laugh11>.01){
  const j=sin(t*19)*laugh11
  girl.bones.Chest.rotation.x+=.028*j;boy.bones.Chest.rotation.x+=.028*sin(t*19+1)*laugh11
 }
 // Gentle tender rocking sway & floating warm hearts during the Finale hug (stays softly alive on liveTime even after clock reaches end!)
 const hug18=ss(t,HUG[1]-.4,HUG[1]+.8)
 if(hug18>.01){
  const sway=sin(animT*1.35)*hug18
  girl.bones.Spine.rotation.z+=.022*sway
  girl.bones.Head.rotation.z+=.018*sway
  boy.bones.Spine.rotation.z+=.022*sway
  boy.bones.Head.rotation.z+=.018*sway
 }
 if(hugHearts.length){
  const hVis=ss(t,HUG[1]-.2,HUG[1]+1.2)
  if(hVis>.01){
   hugHearts.forEach((h,i)=>{
    const f=(animT*.24+h.ph)%1
    h.sp.visible=true
    h.sp.position.set(h.dx+sin(animT*1.8+i*2.1)*.08,1.34+f*.92,.38+cos(animT*1.4+i)*.05)
    h.sp.scale.setScalar((.065+.055*sin(PI*f))*hVis)
    h.sp.material.opacity=sin(PI*f)*.82*hVis
   })
  }else{
   hugHearts.forEach(h=>{h.sp.visible=false})
  }
 }

 // Gentle living breathing & encouraging gesture while awaiting click for Mountain 2026!
 const forkWait=ss(tb,117.75,118.12)*(1-ss(tb,118.28,118.65))
 if(forkWait>.01){
  girl.bones.Head.rotation.x+=.018*sin(animT*1.9)*forkWait
  boy.bones.Head.rotation.x+=.020*sin(animT*1.9+.6)*forkWait
  boy.bones.Forearm_R.rotation.x+=.028*sin(animT*2.1)*forkWait
 }
 if(coldShiver>.01||forkWait>.01||laugh11>.01||hug18>.01){
  girl.root.updateMatrixWorld(true);boy.root.updateMatrixWorld(true)
 }

 // 3. Warm snow glow pool & Scene 5 glove rim light
 const nightOn=ss(tb,35.4,36.7)
 const closeW=ss(tb,34.4,35.3)*(1-ss(tb,37.9,39.2))
 const back78Light=ss(tb,47.2,48.6)*(1-ss(tb,58.6,59.8))
 const inSquare=(tb<59.5)||(tb>=139.3)
 warmPool.intensity=inSquare?nightOn*(1.25+.75*closeW)*(1-.62*back78Light):(tb>=88&&tb<97?.72:.55)
 warmPool.position.set(tb>=60&&tb<88?CAFE_X:0,tb>=88&&tb<97?.92:(.35+.95*back78Light),tb>=98&&tb<119.5?-3.2:(tb>=88&&tb<97?-.35:-.25))
 gloveRim.intensity=1.15*closeW

 // 4. Scene 5 organic bokeh string lights
 const strOp=ss(tb,35.5,36.5)*(1-ss(tb,37.9,39.0))
 stringGroup.visible=strOp>.005
 if(stringGroup.visible){
  const {bMat,allBokeh,bSz,bGeo}=stringGroup.userData
  bMat.uniforms.uScale.value=.50*kit.gl.domElement.height
  bMat.uniforms.uOp.value=strOp*.96
  for(let i=0;i<allBokeh.length;i++)bSz[i]=allBokeh[i].sz*(.92+.1*sin(t*2.4+allBokeh[i].ph))
  bGeo.attributes.aSize.needsUpdate=true
 }

 // 5. Cozy lit wooden alpine chalets (Scenes 6 & 18 ONLY) + animated rising chimney smoke wisps & framing pine fairy lights
 villageGroup.visible=(tb>=38.2&&tb<48.0)||(tb>=139.3)
 if(villageGroup.visible){
  const wX=kit.physics?.uniforms?.uWindVec?.value?.x??.25
  for(const cab of cabins)cab.userData?.update?.(animT,wX)
 }
 pineLights.visible=(tb>=38.2&&tb<48.0)||(tb>=58.8&&tb<96.5)||(tb>=139.3)
 if(pineLights.visible)pineLights.material.opacity=ss(tb,38.2,39.0)*(.88+.12*sin(t*3.1))

 // 6. Party poppers + confetti + curly golden streamers (Scene 6 — 1:1 in 0..58.5 s)
 const popVis=ss(tb,38.85,39.35)*(1-ss(tb,44.90,45.40))
 const liveTips=[POP_ORIGINS[0].clone(),POP_ORIGINS[1].clone()]
 poppers.forEach((entry,i)=>{
  if(!entry)return
  const [p,tip]=entry
  p.visible=popVis>.01
  p.scale.setScalar(Math.max(.001,popVis))
  tip.getWorldPosition(liveTips[i])
 })
 const burstFrom=tb<44.0?liveTips:POP_ORIGINS
 const age=t-POP
 const confActive=age>0&&age<4.0
 confettiMesh.visible=confActive
 if(confActive){
  const drag=2.55,ef=(1-Math.exp(-drag*age))/drag
  for(let i=0;i<confettiSeeds.length;i++){
   const c=confettiSeeds[i]
   if(age>c.life){M.makeScale(0,0,0);confettiMesh.setMatrixAt(i,M);continue}
   const orig=burstFrom[c.side],sx=c.side?1:-1
   const vx=sx*(c.out+cos(c.a)*c.sp*.42),vy=c.up+sin(c.a)*c.sp*.28,vz=.14+sin(c.a+1.1)*c.sp*.32
   const px=orig.x+vx*ef+sin(age*4.4+c.a)*c.sway*clamp(age*1.2)
   const py=Math.max(.03,orig.y+vy*ef-.26*age*age)
   const pz=orig.z+vz*ef+cos(age*3.8+c.a)*c.sway*.5*clamp(age*1.2)
   const fade=1-ss(age,c.life-.70,c.life),sc=c.sc*ss(age,0,.06)*fade
   E.set(c.rx*age+c.a,c.ry*age,c.rz*age);Q.setFromEuler(E)
   S.set(sc,sc*(.6+.4*Math.abs(cos(age*7+c.a))),sc)
   M.compose(P0.set(px,py,pz),Q,S)
   confettiMesh.setMatrixAt(i,M)
  }
  confettiMesh.instanceMatrix.needsUpdate=true
 }
 const ribActive=age>0&&age<3.4
 streamers.forEach(s=>{
  s.mesh.visible=ribActive
  if(!ribActive)return
  const orig=burstFrom[s.side],sx=s.side?1:-1
  const ef=(1-Math.exp(-2.4*age))/2.4
  const grow=ss(age,0,.18),fade=1-ss(age,2.4,3.35)
  s.mesh.position.set(
   orig.x+sx*(s.out+s.ang*.20)*ef+sin(age*3.2+s.k)*.035*age,
   Math.max(.12,orig.y+s.up*ef-.22*age*age),
   orig.z+(.14+cos(s.k*2.1)*.12)*ef
  )
  s.mesh.rotation.set(.22*sin(age*2+s.k),age*s.spin,sx*(.36+s.ang*.55)+.16*cos(age*2.8+s.k))
  s.mesh.scale.set(fade,Math.max(.001,grow*fade),fade)
 })
 const spActive=age>0&&age<2.4
 confettiSpark.visible=spActive
 if(spActive){
  const pos=confettiSpark.geometry.attributes.position.array
  for(let i=0;i<pos.length/3;i++){
   const side=i%2,orig=burstFrom[side],sx=side?1:-1
   const a=hash(i*13+5)*2*PI,r=(.08+.42*hash(i*13+9))*(1-Math.exp(-2.6*age))
   pos[i*3]=orig.x+sx*(.06+cos(a)*r*.62)
   pos[i*3+1]=orig.y+.14+(.12+Math.abs(sin(a))*r*.95)-.14*age*age
   pos[i*3+2]=orig.z+.12+sin(a*1.7)*r*.28
  }
  confettiSpark.geometry.attributes.position.needsUpdate=true
  confettiSpark.material.opacity=ss(age,0,.05)*(1-ss(age,1.35,2.4))*(.82+.18*sin(t*20))
 }

 // 7. Update Cozy Cocoa Stall (Scenes 9–13) & Outdoor Act Sets (Scenes 7–8, 13–18) on exact synced base clock tb!
 cafe?.update(tb)
 outdoorActs?.update(tb)

 // 8. Grand Pure-time 3D Sky Fireworks (active during Scenes 6, 7–8, and 18 — real-time wall-clock physics!)
 const fwOn=(tb>40.05&&tb<60.0)||(tb>140.1)
 fwPoints.visible=fwOn;fwLines.visible=fwOn
 let glowPulse=0,fwR=0,fwG=0,fwB=0
 const fwPalTint={gold:[1,.86,.46],peach:[1,.58,.74],cyan:[.46,.92,1],festive:[1,.80,.56],rose:[1,.62,.78]}
 if(fwOn){
  fwPoints.material.uniforms.uScale.value=.33*kit.gl.domElement.height
  const pArr=fwPoints.geometry.attributes.position.array
  const cArr=fwPoints.geometry.attributes.color.array
  const sArr=fwPoints.geometry.attributes.aSize.array
  const lpArr=fwLines.geometry.attributes.position.array
  const lcArr=fwLines.geometry.attributes.color.array
  const maxP=sArr.length,maxL=lpArr.length/6
  let pi=0,li=0

  fwSpecs.forEach((fw,fi)=>{
   const dt=t-fw.boom,R_DUR=.55
   if(dt>-R_DUR&&dt<0&&pi<maxP&&li<maxL){
    const u=(dt+R_DUR)/R_DUR,ease=1-(1-u)**2
    const rx=fw.pos[0]+sin(u*PI)*.14*(fi%2?1:-1)
    const ry=1.4+(fw.pos[1]-1.4)*ease
    const rz=fw.pos[2]
    pArr[pi*3]=rx;pArr[pi*3+1]=ry;pArr[pi*3+2]=rz
    cArr[pi*3]=1;cArr[pi*3+1]=.95;cArr[pi*3+2]=.76;sArr[pi]=1.35;pi++
    const uPrev=Math.max(0,u-.16),ePrev=1-(1-uPrev)**2
    lpArr[li*6]=rx;lpArr[li*6+1]=ry;lpArr[li*6+2]=rz
    lpArr[li*6+3]=fw.pos[0]+sin(uPrev*PI)*.14*(fi%2?1:-1);lpArr[li*6+4]=1.4+(fw.pos[1]-1.4)*ePrev;lpArr[li*6+5]=rz
    lcArr[li*6]=1;lcArr[li*6+1]=.88;lcArr[li*6+2]=.52
    lcArr[li*6+3]=.18;lcArr[li*6+4]=.10;lcArr[li*6+5]=.03;li++
   }
   const fl=fwFlashes[fi]
   if(dt>=0&&dt<1.15){
    const fu=dt/1.15,env=ss(dt,0,.10)*Math.pow(1-fu,1.8)
    const flashSoft=1-.22*ss(tb,40.35,40.60)*(1-ss(tb,42.10,42.45))
    fl.visible=true;fl.scale.setScalar((2.4+fu*4.2)*fw.scale)
    fl.material.opacity=env*.24*flashSoft
    const wGlow=env*.85*flashSoft
    glowPulse+=wGlow
    const pt=fwPalTint[fw.pal]||fwPalTint.gold
    fwR+=pt[0]*wGlow;fwG+=pt[1]*wGlow;fwB+=pt[2]*wGlow
   }else fl.visible=false

   if(dt>0&&dt<3.5){
    for(const sp of fw.sparks){
     if(dt>=sp.life||pi>=maxP||li+2>maxL)continue
     const k=sp.drag,ef=(1-Math.exp(-k*dt))/k
     const x=fw.pos[0]+sp.vx*ef,y=fw.pos[1]+sp.vy*ef-.5*sp.grav*dt*dt,z=fw.pos[2]+sp.vz*ef
     const prog=dt/sp.life,fade=Math.pow(1-prog,1.35)
     const tw=prog>.38?.52+.48*sin(dt*26+sp.phase):1
     const br=ss(dt,0,.07)*(.22+.78*ss(dt,.06,.42))*fade*tw*.98 // sparks still packed together would burn into one white blob
     pArr[pi*3]=x;pArr[pi*3+1]=y;pArr[pi*3+2]=z
     cArr[pi*3]=sp.r*br;cArr[pi*3+1]=sp.g*br;cArr[pi*3+2]=sp.b*br
     sArr[pi]=sp.sz*(.52+.52*fade)*1.22;pi++

     const dt1=Math.max(0,dt-.095),ef1=(1-Math.exp(-k*dt1))/k
     const x1=fw.pos[0]+sp.vx*ef1,y1=fw.pos[1]+sp.vy*ef1-.5*sp.grav*dt1*dt1,z1=fw.pos[2]+sp.vz*ef1
     const dt2=Math.max(0,dt-.20),ef2=(1-Math.exp(-k*dt2))/k
     const x2=fw.pos[0]+sp.vx*ef2,y2=fw.pos[1]+sp.vy*ef2-.5*sp.grav*dt2*dt2,z2=fw.pos[2]+sp.vz*ef2
     lpArr[li*6]=x;lpArr[li*6+1]=y;lpArr[li*6+2]=z;lpArr[li*6+3]=x1;lpArr[li*6+4]=y1;lpArr[li*6+5]=z1
     lcArr[li*6]=sp.r*br*.95;lcArr[li*6+1]=sp.g*br*.95;lcArr[li*6+2]=sp.b*br*.95
     lcArr[li*6+3]=sp.r*br*.45;lcArr[li*6+4]=sp.g*br*.45;lcArr[li*6+5]=sp.b*br*.45;li++
     lpArr[li*6]=x1;lpArr[li*6+1]=y1;lpArr[li*6+2]=z1;lpArr[li*6+3]=x2;lpArr[li*6+4]=y2;lpArr[li*6+5]=z2
     lcArr[li*6]=sp.r*br*.45;lcArr[li*6+1]=sp.g*br*.45;lcArr[li*6+2]=sp.b*br*.45
     lcArr[li*6+3]=sp.r*br*.05;lcArr[li*6+4]=sp.g*br*.05;lcArr[li*6+5]=sp.b*br*.05;li++
    }
   }
  })

  fwPoints.geometry.setDrawRange(0,pi)
  fwPoints.geometry.attributes.position.needsUpdate=true
  fwPoints.geometry.attributes.color.needsUpdate=true
  fwPoints.geometry.attributes.aSize.needsUpdate=true
  fwLines.geometry.setDrawRange(0,li*2)
  fwLines.geometry.attributes.position.needsUpdate=true
  fwLines.geometry.attributes.color.needsUpdate=true
 }else{
  fwFlashes.forEach(sp=>{sp.visible=false})
 }
 if(fwSkyGlow)fwSkyGlow.intensity=Math.min(1.6,glowPulse)
 if(kit.fwBounce){
  kit.fwBounce.flash=Math.min(1.15,glowPulse)
  if(glowPulse>.01)kit.fwBounce.color.setRGB(fwR/glowPulse,fwG/glowPulse,fwB/glowPulse)
 }

 // 9. Interactive touch/mouse overlay (elastic cheek pinch, headpat, poke, Anh glasses, tapped sky fireworks)
 interact?.update(tb)
}
