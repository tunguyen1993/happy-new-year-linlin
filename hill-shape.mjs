// Shape of the 2026 hill, shared by the film (where Em steps) and by ../webgl-task/build-hill.mjs (what is sculpted).
// The trail is drawn on the picture frame as [u,v] and pushed into depth, so its S reads the same as in Tú's reference.
const TAN=Math.tan(12*Math.PI/180),EYE=[-.02,2.110,11.309],DIR=[0,-.05207,-.99864],W=2*TAN*9/16*1.045,H=2*TAN*1.045
export const project=(u,v,d)=>[EYE[0]+(u-.5)*W*d,EYE[1]+(DIR[1]-(.5-v)*H*DIR[2])*d,EYE[2]+(DIR[2]+(.5-v)*H*DIR[1])*d]
export const eye=EYE
// Months 1..12, foot to summit.
const UV=[[.478,.893],[.505,.857],[.488,.818],[.424,.780],[.366,.741],[.408,.703],[.480,.668],[.528,.634],[.514,.602],[.462,.576],[.440,.556],[.455,.539]]
export const STEPS=UV.map(([u,v],i)=>project(u,v,9.35+2.25*i/11))
const cr=(a,b,c,d,t)=>.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t)
export const trail=s=>{const f=Math.min(10.9999,Math.max(0,s*11)),i=Math.floor(f),P=k=>STEPS[Math.min(11,Math.max(0,k))];return [0,1,2].map(k=>cr(P(i-1)[k],P(i)[k],P(i+1)[k],P(i+2)[k],f-i))}
export const FLAG=project(.560,.541,11.55),TURBINE=project(.200,.700,10.9),CENTRE=-.10
