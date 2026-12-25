import * as T from 'three'
export function studio(gl,scene,figure){
 const room=new T.Scene()
 room.background=new T.Color(.065,.078,.109)
 const panel=(x,y,z,w,h,r,g,b)=>{
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(r,g,b)}))
  mesh.position.set(x,y,z);mesh.lookAt(0,0,0);room.add(mesh)
 }
 panel(-4.8,5,3.5,4.5,6.3,8.3,7.2,6.21)
 panel(-4.3,1,3.7,.48,4.2,3.4,3.1,3.05)
 panel(5,1,3,1.5,6.9,3.4,4.1,5.85)
 panel(2.8,3.7,-4.5,4.7,5.7,9,13,18)
 panel(-4,1,-4,2.2,5.7,6,4.7,4.3)
 panel(.5,4.8,1.9,5,1,4.1,3.6,3.4)
 panel(-1.9,-4.1,2.7,8,5,1.03,1.18,1.41)
 const gen=new T.PMREMGenerator(gl),env=gen.fromScene(room,.02,.1,20)
 scene.environment=env.texture;scene.environmentIntensity=.41
 gen.dispose()
 room.children.forEach(o=>{o.geometry.dispose();o.material.dispose()})
 const ambient=new T.HemisphereLight(0xfffaf3,0xffebe6,.4);scene.add(ambient)
 function key(col,power,x,y,z){
   const lamp=new T.DirectionalLight(col,power)
   lamp.position.set(x,y,z);scene.add(lamp);return lamp
 }
 const main=key(0xffeddb,1.87,-3.41,5,4.7)
 key(0xffdaab,2.15,2.24,3,-4.65)
 key(0xcdeeff,1.48,-3.26,1.3,-1.55)
 main.target.position.set(0,.84,0);scene.add(main.target)
 main.castShadow=true
 Object.assign(main.shadow.camera,{left:-1.5,right:1.5,top:1.5,bottom:-1.5,near:2,far:13})
 main.shadow.camera.updateProjectionMatrix()
 main.shadow.mapSize.set(2048,2048);main.shadow.normalBias=.007;main.shadow.bias=-.0005;main.shadow.radius=4
 gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFShadowMap
 figure.traverse(m=>{
   if(!m.isMesh)return
   m.castShadow=m.receiveShadow=true
   const material=m.material
   if(['Jacket','Charcoal','Mittens'].includes(material.name)){
     material.onBeforeCompile=shader=>{
       shader.vertexShader='varying vec3 vFabric;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vFabric=position;')
       shader.fragmentShader='varying vec3 vFabric;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec2 textile=vec2(vFabric.x + .75*vFabric.z, vFabric.y-.54*vFabric.z)*1510.;
        float mask=clamp(1.-.083*length(fwidth(textile)),0.,1.);
        diffuseColor.rgb*=.995+(.041*sin(textile.x)*sin(textile.y)+.02*cos(textile.y-textile.x))*mask;
       `)
     }
     material.customProgramCacheKey=()=> 'cloth'
   }
 })
 const plinth=new T.Group();scene.add(plinth)
 const disk=(rt,rb,h,y,c,roughness,metalness)=>{
   const mat=new T.MeshStandardMaterial({color:c,roughness,metalness})
   const m=new T.Mesh(new T.CylinderGeometry(rt,rb,h,144),mat)
   m.position.y=y;m.receiveShadow=true;plinth.add(m)
   return m
 }
 disk(.899,.913,.035,-.019,0xc1d5e9,.79,0)
 disk(.913,.915,.008,-.04,0xb0bfcd,.42,.35)
 disk(.915,.918,.019,-.053,0x273446,.39,.35)
 disk(.918,.918,.006,-.065,0xdebb84,.26,.79)
 disk(.918,.914,.031,-.0835,0x202940,.26,.48)
 disk(.914,.886,.013,-.105,0x111a29,.42,.21)

 const texCanvas=document.createElement('canvas')
 texCanvas.width=texCanvas.height=192
 const ctx=texCanvas.getContext('2d'),fade=ctx.createRadialGradient(96,96,0,96,96,96)
 fade.addColorStop(0,'rgba(32,24,30,.76)');fade.addColorStop(.31,'rgba(32,24,30,.49)');fade.addColorStop(.56,'rgba(32,24,30,.16)');fade.addColorStop(1,'rgba(32,24,30,0)')
 ctx.fillStyle=fade;ctx.fillRect(0,0,192,192)
 const map=new T.CanvasTexture(texCanvas)
 const shadows=[]
 for(const x of [-.534,-.32,.315,.539]){
    const m=new T.Mesh(new T.PlaneGeometry(.47,.628),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}))
    m.rotation.x=-Math.PI/2;m.position.set(x,.001,.035);plinth.add(m);shadows.push(m)
 }
 return {plinth,main,shadows}
}
