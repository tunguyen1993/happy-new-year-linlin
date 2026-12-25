import fs from 'node:fs'
import assert from 'node:assert/strict'
const code=fs.readFileSync(new URL('../../newyear-2027-3d/src/story.js',import.meta.url),'utf8')
const {CARDS}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'))
const parts=[
['Dốc tuyết','SkiCarve','Hạ trọng tâm, lượn, đổi cạnh ván, đánh gậy.','Còn đà sang bên. Giữ cả hai gậy và ván.','Theo sát ngang dốc rồi mở khung theo hướng trượt.'],
['Dốc tuyết','SlipLand','Chao người, ván bật, trượt ngồi. Em cười, anh tiến lại vỗ tay.','Em ngồi, còn cầm gậy, ván rời chân. Anh ở cạnh.','Hạ máy theo cú ngã. Snowman và Score100 vào sau khi chạm đất.'],
['Dốc tuyết','StandBrushHide','Đặt gậy, anh đỡ em đứng dậy. Tháo mũ, buông tóc. Anh phủi vai em.','Em giấu Snowball trong tay phải. Anh nhìn em.','Máy theo lúc đứng lên, thấy cả tay giấu sau lưng.'],
['Dốc tuyết','ThrowReact','Em lấy đà rồi ném. Bóng rời tay, vỡ. Anh giật lùi, kính lệch, rồi cả hai cười.','Kính chỉnh lại. Hạ tay, tiến gần nhau.','Theo quỹ đạo bóng, chuyển sang phản ứng. Chuyển thời gian sang tối.'],
['Làng đêm','ReachClasp','Hai tay nhích lại. Chạm ngón, xoay cổ tay, khép bàn tay rồi siết nhẹ.','Giữ Em.Hand_L và Anh.Hand_R.','Cận găng. Đèn ở xa.'],
['Làng đêm','RaisePop','Tay ngoài nâng Popper_R của em và Popper_L của anh. Pháo giấy bung ở Burst_R và Burst_L.','Hạ tay ngoài, bỏ ống, vẫn nắm tay trong.','Lùi ra để thấy cả hai.'],
['Làng đêm','WatchSky','Ngước lên theo pháo hoa. Tóc và khăn chuyển nhẹ.','Giữ đúng đôi tay đang nắm. Hai người vẫn nhìn trời.','Đi vòng ra sau, chấp nhận đổi bên trên màn hình để nối đúng tay.'],
['Làng đêm','LookAtHer','Anh liếc sang em, đầu quay theo, vai trễ, mỉm cười. Em vẫn nhìn lên.','Giữ ánh mắt, sau đó dẫn nhau vào quán.','Giữ máy và quỹ đạo pháo từ nhịp trước.'],
['Quán','CocoaClink','Buông tay, nhận Cup_Em và Cup_Anh. Nâng cốc cho chạm vành.','Cốc còn trên tay, tách ra một chút.','Trung cảnh, hai quai hướng ra hai bên.'],
['Quán','CocoaSip','Đưa vành lên môi, nghiêng, nhấp, hạ xuống.','Còn cầm cốc. Gắn Foam vào môi trên.','Cận mặt, chú ý tránh kính.'],
['Quán','FoamLaugh','Phát hiện ria bọt, nhìn nhau cười.','Lau bọt rồi đặt cốc xuống.','Giữ trục đối thoại.'],
['Quán','ReadNote','Lấy Note, đặt lên bàn, nhìn hai mốc năm rồi ngước mắt lên.','Cất giấy, anh mang cốc cam ra ngoài.','Hạ máy theo ngón tay, chuyển ngoài trời khi rời quán.'],
['Lối đi','HonestPause','Dừng cạnh Snowman, ngập ngừng, nhìn nhau và gật nhẹ.','Cất cốc. Hai tay gần nhau.','Cho người xem thấy phản ứng từng người.'],
['Ngã rẽ','WalkToFork','Nắm tay, bước đến ngã rẽ rồi dừng.','Bàn chân trụ. Giữ tay.','Theo sau. Cho thấy hai lối đi.'],
['Ngã rẽ','QuietHold','Thở ra, thả lỏng các ngón tay, giữ yên và lắng nghe.','Cùng nhìn lên trời.','Giữ cảnh. Theo ánh đèn chuyển sang hình ảnh kỷ niệm.'],
['Đỉnh núi','MountainLook','Em giơ tay bên Flag2026 trên đỉnh. Anh vỗ tay từ chân dốc.','Hướng mắt về đường lên núi.','Toàn cảnh tách rõ hai cao độ.'],
['Đỉnh núi','FollowStars','Mười đốm sao nối theo đường mòn. Anh nhìn theo, em vẫy tay đáp lại.','Giữ cái vẫy tay.','Chuyển theo tay từ ký ức về làng.'],
['Làng đêm','Finale','Hai người đứng cạnh nhau, nắm tay và vẫy tay ngoài.','Giữ dáng chờ với chuyển động nhỏ. Có thể chạm bắn pháo.','Toàn cảnh tránh vùng chữ ký và khuôn mặt.']
]
assert.equal(parts.length,CARDS.length)
const beats=parts.map(([set,clip,action,end,camera],i)=>{
 const card=CARDS[i]
 assert.equal(card.id,i+1)
 const caption=[card.text,card.sub,card.signature].filter(Boolean).join('\n').replace(/<[^>]*>/g,'')
 return {id:card.id,from:i?parts[i-1][1]:null,set,clip,action,end,camera,caption}
})
fs.writeFileSync(new URL('../gemini/beats.json',import.meta.url),JSON.stringify(beats,null,2))
console.log(beats.length,'beats',beats.filter(a=>a.from).length,'links',beats.at(-1))
console.log(Object.keys(CARDS.at(-1)))
