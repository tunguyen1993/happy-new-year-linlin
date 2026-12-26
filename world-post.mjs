// Soft contact shadows under the boots, then the plain render.
// The screen-space ambient occlusion that used to follow left grainy dirt on the faces and never ran on phones, so it is gone.
import * as T from 'three'

function makeContactShadowTex(){
 const c=document.createElement('canvas');c.width=c.height=128
 const x=c.getContext('2d'),g=x.createRadialGradient(64,64,6,64,64,62)
 g.addColorStop(0,'rgba(44,64,104,0.48)')
 g.addColorStop(0.45,'rgba(62,88,136,0.28)')
 g.addColorStop(0.78,'rgba(92,118,164,0.09)')
 g.addColorStop(1,'rgba(120,145,188,0.0)')
 x.fillStyle=g;x.fillRect(0,0,128,128)
 const tex=new T.CanvasTexture(c)
 tex.colorSpace=T.SRGBColorSpace
 return tex
}

export function createWorldPost(scene,camera,gl,env){
 // Soft feathered boot contact shadow decals anchored directly under Em & Anh on the snowfield
 const shTex=makeContactShadowTex()
 const shGeo=new T.PlaneGeometry(1,1);shGeo.rotateX(-Math.PI/2)
 const makeShadowDisc=()=>{
  const mat=new T.MeshBasicMaterial({
   map:shTex,transparent:true,depthWrite:false,
   polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,
   opacity:.88
  })
  const m=new T.Mesh(shGeo,mat)
  m.renderOrder=2
  m.userData.noAO=true
  m.visible=false
  scene.add(m)
  return m
 }
 const emShL=makeShadowDisc(),emShR=makeShadowDisc(),boyShL=makeShadowDisc(),boyShR=makeShadowDisc()
 const vFoot=new T.Vector3()

 // Per-boot individual soft snow contact shadows (each boot casts its own crisp shadow that fades smoothly as that foot lifts!)
 function updateBootShadow(disc,soleBone,rootVis,night,scaleK=1){
  if(!soleBone||!rootVis){disc.visible=false;return}
  soleBone.getWorldPosition(vFoot)
  const h=Math.max(0,vFoot.y)
  if(h>0.36){disc.visible=false;return}
  const fade=1-T.MathUtils.clamp(h/0.28,0,1)
  disc.visible=fade>0.04
  disc.position.set(vFoot.x,0.005,vFoot.z)
  const s=scaleK*(0.24+h*0.32)
  disc.scale.set(s*0.92,1,s*1.28)
  disc.material.opacity=fade*fade*(night>0.5?0.68:0.92)
 }

 return {
  resize(){},
  render({girl,boy,dusk=0,night=0,styleMode=0}={}){
   updateBootShadow(emShL,girl?.bones?.Sole_L,girl?.root?.visible,night,1.0)
   updateBootShadow(emShR,girl?.bones?.Sole_R,girl?.root?.visible,night,1.0)
   updateBootShadow(boyShL,boy?.bones?.Sole_L,boy?.root?.visible,night,1.06)
   updateBootShadow(boyShR,boy?.bones?.Sole_R,boy?.root?.visible,night,1.06)
   gl.render(scene,camera)
  }
 }
}
