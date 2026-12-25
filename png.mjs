import {deflateSync,crc32} from 'node:zlib'
// GLTFExporter needs a canvas to embed the cloth and hair normal maps. Node only has to write them as PNG.
const chunk=(type,data)=>{const b=Buffer.concat([Buffer.from(type),data]),n=Buffer.alloc(4),c=Buffer.alloc(4);n.writeUInt32BE(data.length);c.writeUInt32BE(crc32(b));return Buffer.concat([n,b,c])}
globalThis.ImageData=class{constructor(data,width,height){Object.assign(this,{data,width,height})}}
globalThis.OffscreenCanvas=class{
 getContext(){return {translate(){},scale(){},putImageData:d=>{this.d=d}}}
 async convertToBlob(){
  const {data,width:w,height:h}=this.d,raw=Buffer.alloc((w*3+1)*h),head=Buffer.alloc(13)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)for(let c=0;c<3;c++)raw[y*(w*3+1)+1+x*3+c]=data[(y*w+x)*4+c]
  head.writeUInt32BE(w,0);head.writeUInt32BE(h,4);head[8]=8;head[9]=2
  return new Blob([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',head),chunk('IDAT',deflateSync(raw,{level:9})),chunk('IEND',Buffer.alloc(0))],{type:'image/png'})
 }
}
// The round-trip check below only inspects geometry and joints, so decoding is stubbed.
globalThis.createImageBitmap=async()=>({width:128,height:128,close(){}})
globalThis.FileReader=class {async readAsArrayBuffer(blob){this.result=await blob.arrayBuffer();this.onloadend?.()}}
globalThis.self=globalThis
