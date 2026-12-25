# HANDOFF — sửa hậu cảnh theo ảnh tham chiếu

## Mục tiêu

Tiếp tục từ HEAD hiện tại của repo `Christmas-GPT-Hands-RLEdN1/release05`.

Làm cho các hậu cảnh tuyết giống ảnh tham chiếu người dùng đã gửi. Giữ nguyên nhân vật 3D, rig, action, animation, lời thoại, thứ tự cảnh và khả năng chạy trên mobile.

Không dùng nguyên ảnh mẫu có sẵn nhân vật làm một lớp nền full-frame vì sẽ lặp nhân vật và chữ. Hãy tách hoặc tạo **background-only plate** từ đúng ảnh mẫu, sau đó đặt nhân vật 3D thật lên trên.

## Cảnh bắt buộc đối chiếu

### 1. Đường chữ Y — mốc tương ứng khoảng `t=105`

Dùng ảnh cặp đôi nhìn từ sau làm mẫu.

Phải có:

- Hai nhân vật đứng cạnh nhau và nắm tay.
- Núi tuyết nhiều lớp ở xa.
- Rừng thông phủ tuyết ở trung cảnh.
- Lối tuyết mềm có chiều sâu.
- Cột đèn vàng hai bên.
- Đường chữ Y vẫn giữ đúng ý đồ của story dù ảnh mẫu không làm rõ điểm tách.

Không lấy nhầm ảnh cảnh cờ 2026 hoặc cảnh trượt tuyết.

### 2. Cảnh cờ 2026 — kiểm tra mốc sau khi map timeline

Không mặc định `t=160` là khung cuối. Dùng `toBaseT()` và chụp đúng khung đang hiển thị cảnh cờ.

Bố cục phải bám ảnh mẫu:

- Cô gái áo xanh đứng trên đỉnh núi.
- Cờ đỏ `2026` cạnh cô gái.
- Nhân vật đeo kính đứng thấp hơn ở phía dưới.
- Đường tuyết ngoằn ngoèo có các sao vàng.
- Người tuyết đội mũ đỏ ở góc trái.
- Tua-bin gió ở bên trái.
- Núi đá phủ tuyết nhiều lớp, cây thông và bầu trời đêm.

Không chỉ đổi shader hoặc thêm tuyết. Phải sửa bố cục, góc nhìn, khoảng cách lớp cảnh và ánh sáng.

### 3. Cảnh trượt tuyết

Đối chiếu ảnh cô gái áo xanh, mũ bảo hiểm, kính tím, ván trượt và núi tuyết nhiều lớp. Tuyết cần có dấu trượt, hạt tuyết và chiều sâu thật hơn.

### 4. Cảnh finale và Cocoa

Giữ nội dung riêng của từng cảnh. Đồng bộ chất lượng núi, cây, tuyết, ánh sáng và chiều sâu với các ảnh mẫu. Không biến tất cả cảnh thành cùng một background.

Cảnh Cocoa không được để cabin, vòng nguyệt quế, cốc và nhân vật trong ảnh mẫu lặp lại phía sau model 3D.

## Tài sản hiện có

- `backdrops/flag-gemini.jpg` là background sạch cho cảnh cờ 2026.
- `backdrops/yfork-top.png` là lớp tham chiếu cho cảnh đường chữ Y.
- `backdrops/ski-top.png` là lớp tham chiếu cho cảnh trượt tuyết.
- `backdrops/flag-top.png` là lớp môi trường cờ cũ dùng khi cần fallback.
- `backdrops/finale-top.png` là lớp môi trường finale.

Các tài sản này là baseline hiện tại. Nếu tạo plate mới, giữ tên và mapping rõ ràng, không ghi đè ảnh mẫu gốc.

## Ràng buộc kỹ thuật

- Giữ nhân vật, rig, action và diễn tiến hiện tại.
- Giữ cờ 2026 dạng 3D nếu nó đang được animate.
- Không để mesh cây, núi, bầu trời procedural che lại plate full-frame.
- Không để ảnh nền chứa thêm nhân vật hoặc chữ ngoài UI do story tạo.
- Giữ query `nobackdrop=1` để so sánh bản có và không có plate.
- Không sửa workspace Gemini hoặc workspace gốc khác.
- Không tuyên bố pixel-perfect nếu chưa có ảnh chụp đối chiếu.

## Kiểm tra bắt buộc trước khi bàn giao

1. Chụp từng mốc `t=0`, `t=105`, mốc cờ 2026 thực tế, `t=172` và `t=42`.
2. Chụp thêm cùng các mốc với `nobackdrop=1`.
3. So sánh với ảnh mẫu đúng cảnh, không dùng nhầm ảnh khác.
4. Chạy kiểm thử mobile viewport `390x844`.
5. Kiểm tra console/page error bằng Playwright.
6. Báo rõ cảnh nào đã khớp, cảnh nào còn lệch và lệch ở bố cục, ánh sáng, chiều sâu hay nhân vật.

Lệnh hồi quy hiện có:

```bash
node /tmp/reg_overlay.mjs
```

## Link baseline để xem

- [Cờ 2026](https://tunguyen1993.github.io/happy-new-year-linlin/story.html?release=93c7869&t=172)
- [Đường chữ Y](https://tunguyen1993.github.io/happy-new-year-linlin/story.html?release=93c7869&t=105)
- [Bản story](https://tunguyen1993.github.io/happy-new-year-linlin/?release=93c7869)

## Tiêu chí hoàn tất

Bản bàn giao chỉ được xem là đạt khi:

- Đúng ảnh mẫu tương ứng với từng cảnh.
- Không có hậu cảnh low-poly lộ rõ ở vùng chính.
- Nhân vật không bị lặp từ ảnh nền.
- Nắm tay, cầm vật thể và animation cũ vẫn chạy.
- Mobile không có lỗi render hoặc page error.
- Có ảnh chụp so sánh và danh sách giới hạn còn lại.
