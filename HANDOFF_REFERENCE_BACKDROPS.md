# Christmas Delivery WebGL — Handoff reference backdrops

## Trạng thái bàn giao

- Repo: `/Users/MAC/Documents/Christmas-GPT-Hands-RLEdN1/release05`
- Branch làm việc: `release/gpt05-hands`
- Bản đã phát hành trên `main`: `93c7869`
- Remote: `https://github.com/tunguyen1993/happy-new-year-linlin.git`
- Public story: <https://tunguyen1993.github.io/happy-new-year-linlin/?release=93c7869>

## Mục tiêu đã triển khai

Thay phần hậu cảnh procedural quá thô bằng các lớp môi trường bám theo ảnh mẫu, trong khi vẫn giữ nhân vật 3D, rig, action, animation và diễn tiến của story.

Cảnh cờ 2026 dùng một ảnh nền sạch được Gemini tạo riêng. Ảnh này không có nhân vật, chữ hay UI để tránh lặp nhân vật 3D đang chạy trong scene.

## Ánh xạ cảnh

| Mốc kiểm tra | Cảnh | Cách xử lý |
|---|---|---|
| `t=0` | Trượt tuyết | `backdrops/ski-top.png` phủ phần núi, cây và tuyết phía trên |
| `t=72` | Cocoa | Giữ hậu cảnh procedural để không lặp cabin, vòng nguyệt quế và hai nhân vật trong ảnh mẫu |
| `t=105` | Đường chữ Y | `backdrops/yfork-top.png` phủ lớp núi, rừng thông và tuyết phía sau; giữ đèn, dấu chân và nhân vật 3D |
| `t=172` | Cờ 2026 | `backdrops/flag-gemini.jpg` thay toàn bộ nền bằng ảnh Gemini sạch; giữ cô gái, nhân vật đeo kính và cờ 2026 dạng 3D |
| `t=42` | Finale trung gian | `backdrops/finale-top.png` phủ lớp núi, trời và rừng phía trên |

Các ảnh tĩnh đã thêm trong thư mục `backdrops/`.

## Thay đổi mã nguồn

- `story.mjs`
  - Tải các backdrop theo query `nobackdrop`.
  - Chuyển backdrop theo `toBaseT(t)` để không lệch khi timeline được pace lại.
  - Cảnh cờ 2026 dùng `scene.background` với ảnh Gemini để không bị mesh procedural che lên.
  - Chạy cập nhật backdrop sau `env.update()` để cây và bầu trời procedural không ghi đè lại trạng thái.
- `story-next.mjs`
  - Thêm `setReferenceBackdropMode()`.
  - Giữ mountain flag 3D hoạt động khi nền Gemini đang bật.
- `set-mountain.mjs`
  - Thêm chế độ chỉ giữ lại cờ 2026 3D khi dùng nền Gemini.
- `set-acts.mjs`
  - Xuất hàm chuyển chế độ backdrop của mountain act.
- `story-world.mjs`
  - Xuất mesh `sky` để có thể ẩn khi dùng nền full-frame.

## Kiểm thử đã chạy

Kiểm tra cú pháp:

```bash
node --check story.mjs
node --check story-next.mjs
node --check story-world.mjs
node --check set-acts.mjs
node --check set-mountain.mjs
```

Kiểm thử các mốc mobile và so sánh có hoặc không có backdrop:

```bash
node /tmp/capture_overlay.mjs
```

Kiểm thử hồi quy 25 mốc timeline trên viewport `390x844`:

```bash
node /tmp/reg_overlay.mjs
```

Kết quả lần cuối là `ERRORS 0 []`.

Public check đã xác nhận:

- `story.html?release=93c7869&t=172` trả HTTP 200.
- `backdrops/flag-gemini.jpg` trả HTTP 200.
- Public mobile viewport 390x844 không có page error.

## Link xem từng cảnh

- [Cờ 2026 — t=172](https://tunguyen1993.github.io/happy-new-year-linlin/story.html?release=93c7869&t=172)
- [Đường chữ Y — t=105](https://tunguyen1993.github.io/happy-new-year-linlin/story.html?release=93c7869&t=105)
- [Trượt tuyết — t=0](https://tunguyen1993.github.io/happy-new-year-linlin/story.html?release=93c7869&t=0)
- [Ảnh nền Gemini sạch](https://tunguyen1993.github.io/happy-new-year-linlin/backdrops/flag-gemini.jpg?release=93c7869)

## Ảnh đối chiếu local

Ảnh montage đối chiếu được tạo tại:

`/tmp/reference-overlay-compare.jpg`

## Giới hạn cần biết

1. Ảnh Gemini là một plate nền cố định. Ánh sáng, phối cảnh và tuyết trên plate không phản ứng theo chuyển động nhân vật.
2. Nhân vật và cờ 2026 vẫn là model 3D đang chạy nên vị trí không trùng pixel với ảnh mẫu.
3. Cảnh Cocoa chưa dùng ảnh full-frame vì ảnh mẫu đã có sẵn nhân vật, cabin và đạo cụ. Dùng trực tiếp sẽ tạo hình lặp.
4. Kiểm thử mobile dùng viewport iPhone mô phỏng `390x844`, chưa phải thiết bị iPhone thật.
5. Chưa tuyên bố pixel-perfect hay tương thích tuyệt đối trên mọi GPU.

## Cách tiếp tục an toàn

- Giữ nguyên mốc commit `93c7869` làm baseline.
- Không xoá `backdrops/flag-gemini.jpg` nếu vẫn dùng cảnh cờ 2026.
- Khi thay backdrop, kiểm tra cả `t=105`, `t=172`, `t=0`, `t=42` và query `nobackdrop=1`.
- Chạy lại `node /tmp/reg_overlay.mjs` trước khi commit.
- Không sửa workspace Gemini hoặc các workspace gốc khác.
