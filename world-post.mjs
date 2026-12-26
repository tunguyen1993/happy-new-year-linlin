// Soft contact shadows under the boots + hardware MSAA direct render with automatic FXAA 3.11 fallback
// when a mobile GPU/WebView ignores antialias:true (SAMPLES < 2).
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

// High-quality FXAA 3.11 (perceptual sRGB luma, 12-step edge search, subpixel AA) used automatically when SAMPLES < 2.
const FXAA_VERT=`
varying vec2 vUv;
void main(){
 vUv=uv;
 gl_Position=vec4(position.xy,0.,1.);
}
`
const FXAA_FRAG=`
precision highp float;
uniform sampler2D tDiffuse;
uniform vec2 uInvRes;
varying vec2 vUv;

float fxaaLuma(vec3 rgb){return dot(rgb,vec3(0.299,0.587,0.114));}

void main(){
 vec4 rgbyM=texture2D(tDiffuse,vUv);
 vec3 rgbM=rgbyM.rgb;
 float lumaM=fxaaLuma(rgbM);
 float lumaN=fxaaLuma(texture2D(tDiffuse,vUv+vec2(0.,uInvRes.y)).rgb);
 float lumaS=fxaaLuma(texture2D(tDiffuse,vUv-vec2(0.,uInvRes.y)).rgb);
 float lumaE=fxaaLuma(texture2D(tDiffuse,vUv+vec2(uInvRes.x,0.)).rgb);
 float lumaW=fxaaLuma(texture2D(tDiffuse,vUv-vec2(uInvRes.x,0.)).rgb);

 float rangeMin=min(lumaM,min(min(lumaN,lumaS),min(lumaE,lumaW)));
 float rangeMax=max(lumaM,max(max(lumaN,lumaS),max(lumaE,lumaW)));
 float range=rangeMax-rangeMin;
 if(range<max(0.0312,rangeMax*0.0833)){
  gl_FragColor=vec4(rgbM,1.);
  return;
 }

 float lumaNW=fxaaLuma(texture2D(tDiffuse,vUv+vec2(-uInvRes.x,uInvRes.y)).rgb);
 float lumaNE=fxaaLuma(texture2D(tDiffuse,vUv+vec2(uInvRes.x,uInvRes.y)).rgb);
 float lumaSW=fxaaLuma(texture2D(tDiffuse,vUv+vec2(-uInvRes.x,-uInvRes.y)).rgb);
 float lumaSE=fxaaLuma(texture2D(tDiffuse,vUv+vec2(uInvRes.x,-uInvRes.y)).rgb);

 float lumaNS=lumaN+lumaS;
 float lumaWE=lumaW+lumaE;
 float subpixRcpRange=1./range;
 float subpixNSWE=lumaNS+lumaWE;
 float edgeH1=(-2.*lumaM)+lumaNS;
 float edgeV1=(-2.*lumaM)+lumaWE;

 float lumaNESE=lumaNE+lumaSE;
 float lumaNWNE=lumaNW+lumaNE;
 float edgeH2=(-2.*lumaE)+lumaNESE;
 float edgeV2=(-2.*lumaN)+lumaNWNE;

 float lumaNWSW=lumaNW+lumaSW;
 float lumaSWSE=lumaSW+lumaSE;
 float edgeH4=abs(edgeH1)*2.+abs(edgeH2);
 float edgeV4=abs(edgeV1)*2.+abs(edgeV2);
 float edgeH3=(-2.*lumaW)+lumaNWSW;
 float edgeV3=(-2.*lumaS)+lumaSWSE;
 float edgeH=abs(edgeH3)+edgeH4;
 float edgeV=abs(edgeV3)+edgeV4;

 bool horzSpan=edgeH>=edgeV;
 float luma1=horzSpan?lumaS:lumaW;
 float luma2=horzSpan?lumaN:lumaE;
 float grad1=abs(luma1-lumaM);
 float grad2=abs(luma2-lumaM);
 bool is1Steepest=grad1>=grad2;
 float gradScaled=0.25*max(grad1,grad2);
 float stepLen=horzSpan?uInvRes.y:uInvRes.x;
 float lumaLocalAvg=0.5*(is1Steepest?(luma1+lumaM):(luma2+lumaM));
 if(is1Steepest)stepLen=-stepLen;

 vec2 curUv=vUv;
 if(horzSpan)curUv.y+=stepLen*0.5;else curUv.x+=stepLen*0.5;
 vec2 off=horzSpan?vec2(uInvRes.x,0.):vec2(0.,uInvRes.y);
 vec2 uv1=curUv-off,uv2=curUv+off;
 float lEnd1=fxaaLuma(texture2D(tDiffuse,uv1).rgb)-lumaLocalAvg;
 float lEnd2=fxaaLuma(texture2D(tDiffuse,uv2).rgb)-lumaLocalAvg;
 bool done1=abs(lEnd1)>=gradScaled;
 bool done2=abs(lEnd2)>=gradScaled;
 if(!done1)uv1-=off;
 if(!done2)uv2+=off;

 for(int i=0;i<10;i++){
  if(done1&&done2)break;
  float mul=(i<4)?1.:((i<7)?1.5:((i<9)?2.:4.));
  if(!done1){
   lEnd1=fxaaLuma(texture2D(tDiffuse,uv1).rgb)-lumaLocalAvg;
   done1=abs(lEnd1)>=gradScaled;
   if(!done1)uv1-=off*mul;
  }
  if(!done2){
   lEnd2=fxaaLuma(texture2D(tDiffuse,uv2).rgb)-lumaLocalAvg;
   done2=abs(lEnd2)>=gradScaled;
   if(!done2)uv2+=off*mul;
  }
 }

 float dst1=horzSpan?(vUv.x-uv1.x):(vUv.y-uv1.y);
 float dst2=horzSpan?(uv2.x-vUv.x):(uv2.y-vUv.y);
 bool dir1=dst1<dst2;
 float dstMin=min(dst1,dst2);
 float spanLen=max(dst1+dst2,1e-5);
 bool goodSpan=(dir1?(lEnd1<0.):(lEnd2<0.))!=(lumaM<lumaLocalAvg);
 float pixelOff=goodSpan?(0.5-dstMin/spanLen):0.;

 float subpixA=subpixNSWE*2.+(lumaNWSW+lumaNESE);
 float subpixB=clamp(abs(subpixA*(1./12.)-lumaM)*subpixRcpRange,0.,1.);
 float subpixC=(-2.*subpixB+3.)*subpixB*subpixB;
 float subpixOff=subpixC*subpixC*0.75;
 float finalOff=max(pixelOff,subpixOff);

 vec2 finalUv=vUv;
 if(horzSpan)finalUv.y+=finalOff*stepLen;else finalUv.x+=finalOff*stepLen;
 gl_FragColor=vec4(texture2D(tDiffuse,finalUv).rgb,1.);
}
`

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

 // Detect actual hardware MSAA samples; if a mobile WebView/driver denied MSAA (SAMPLES < 2), activate FXAA 3.11 automatically.
 const rawGl=gl.getContext()
 const msaaSamples=rawGl.getParameter(rawGl.SAMPLES)||0
 const aaParam=typeof location!=='undefined'?new URLSearchParams(location.search).get('aa'):null
 const useFxaa=aaParam==='fxaa'||aaParam==='both'||(aaParam!=='none'&&msaaSamples<2)
 const aaMode=useFxaa?(msaaSamples>=2?`msaa-${msaaSamples}x+fxaa`:'fxaa-fallback'):`msaa-${msaaSamples}x`

 let fxRt=null,fxScene=null,fxCam=null,fxMat=null
 if(useFxaa){
  const bw=Math.max(1,gl.domElement.width),bh=Math.max(1,gl.domElement.height)
  fxRt=new T.WebGLRenderTarget(bw,bh,{
   type:T.UnsignedByteType,minFilter:T.LinearFilter,magFilter:T.LinearFilter,
   depthBuffer:true,stencilBuffer:false
  })
  // Match direct-screen per-material toneMapping & sRGB encoding with zero double-gamma
  fxRt.isXRRenderTarget=true
  fxRt.texture.colorSpace=T.SRGBColorSpace
  if(gl.capabilities.isWebGL2)fxRt.texture.internalFormat='RGBA8'

  fxCam=new T.OrthographicCamera(-1,1,1,-1,0,1)
  fxScene=new T.Scene()
  fxMat=new T.ShaderMaterial({
   uniforms:{tDiffuse:{value:fxRt.texture},uInvRes:{value:new T.Vector2(1/bw,1/bh)}},
   vertexShader:FXAA_VERT,fragmentShader:FXAA_FRAG,
   depthTest:false,depthWrite:false,toneMapped:false
  })
  const tri=new T.BufferGeometry()
  tri.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
  tri.setAttribute('uv',new T.Float32BufferAttribute([0,0,2,0,0,2],2))
  const quad=new T.Mesh(tri,fxMat)
  quad.frustumCulled=false
  fxScene.add(quad)
 }

 return {
  aaMode,
  msaaSamples,
  resize(){
   if(!fxRt||!fxMat)return
   const bw=Math.max(1,gl.domElement.width),bh=Math.max(1,gl.domElement.height)
   if(fxRt.width!==bw||fxRt.height!==bh)fxRt.setSize(bw,bh)
   fxMat.uniforms.uInvRes.value.set(1/bw,1/bh)
  },
  render({girl,boy,dusk=0,night=0,styleMode=0}={}){
   updateBootShadow(emShL,girl?.bones?.Sole_L,girl?.root?.visible,night,1.0)
   updateBootShadow(emShR,girl?.bones?.Sole_R,girl?.root?.visible,night,1.0)
   updateBootShadow(boyShL,boy?.bones?.Sole_L,boy?.root?.visible,night,1.06)
   updateBootShadow(boyShR,boy?.bones?.Sole_R,boy?.root?.visible,night,1.06)
   if(fxRt&&fxScene&&fxCam){
    const bw=Math.max(1,gl.domElement.width),bh=Math.max(1,gl.domElement.height)
    if(fxRt.width!==bw||fxRt.height!==bh){
     fxRt.setSize(bw,bh)
     fxMat.uniforms.uInvRes.value.set(1/bw,1/bh)
    }
    gl.setRenderTarget(fxRt)
    gl.render(scene,camera)
    gl.setRenderTarget(null)
    gl.render(fxScene,fxCam)
   }else{
    gl.render(scene,camera)
   }
  }
 }
}
