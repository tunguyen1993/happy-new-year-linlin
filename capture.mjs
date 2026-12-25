import {chromium} from '/tmp/chibi-actions.bEqNBeD3/v2/v3/node_modules/playwright-core/index.mjs'
import {writeFileSync} from 'fs'
const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--enable-gpu','--use-angle=metal','--allow-file-access-from-files']})
try{
const page=await browser.newPage()
page.on('pageerror',console.error);page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,230))})
await page.goto('file://'+process.cwd()+'/view.html?capture')
await page.waitForFunction(()=>!!window.draw)
for(const i of (process.argv[2]?[0,95,151]:Array.from({length:192},(_,i)=>i))){
const url=await page.evaluate(i=>{draw(i/24);return document.querySelector('canvas').toDataURL('image/jpeg',.96)},i)
writeFileSync('/tmp/duetframesV5/'+i+'.jpg',Buffer.from(url.split(',')[1],'base64'))
}
}finally{await browser.close()}
