# 💌 Mie's Birthday Quiz

Trang web quiz phong cách Ghibli: Mie trả lời 9 câu hỏi, bấm "Đồng ý" (nút "Không" sẽ chạy trốn 😆), nhập email, rồi nhận thiệp mời sinh nhật kèm lịch trình buổi hẹn được cá nhân hóa theo câu trả lời.

## Cấu trúc

| File | Vai trò |
|---|---|
| `index.html`, `style.css` | Khung trang và giao diện |
| `app.js` | Luồng quiz, nút "Không" chạy trốn, thanh chấm điểm luôn về 10 |
| `fx.js` | Hiệu ứng chiều sâu (parallax), cánh hoa, đom đóm, sao băng, pháo hoa trái tim |
| `music.js` | Nhạc nền piano/hộp nhạc tự tổng hợp bằng Web Audio, không có file nhạc nên không lo bản quyền |
| `api/send.js` | Hàm serverless gửi mail bằng Gmail |
| `api/_email.js` | Template thiệp gửi qua email |
| `assets/scenes/*.webp` | 8 cảnh nền vẽ theo phong cách Ghibli |

Muốn sửa câu hỏi thì sửa mảng `STEPS` trong `app.js`. Muốn sửa nội dung email thì sửa `api/_email.js`.

## Deploy lên Vercel

1. **Tạo App Password cho Gmail**
   - Bật xác minh 2 bước: https://myaccount.google.com/security
   - Tạo App Password: https://myaccount.google.com/apppasswords. Đặt tên gì cũng được, ví dụ "Mie Quiz", rồi copy chuỗi 16 ký tự.
2. **Import vào Vercel**
   - Vào https://vercel.com/new, đăng nhập bằng GitHub, chọn repo này rồi bấm **Import**.
   - Framework Preset: **Other**. Không cần đổi lệnh build.
3. **Environment Variables** (khai báo ngay trong màn hình import, trước khi bấm Deploy):

   | Name | Value |
   |---|---|
   | `GMAIL_USER` | `anh092485@gmail.com` |
   | `GMAIL_APP_PASSWORD` | chuỗi 16 ký tự vừa tạo |
   | `SENDER_NAME` | *(không bắt buộc)* tên người gửi, mặc định là `Anh 💌` |
   | `NOTIFY_SELF` | *(không bắt buộc)* đặt `false` nếu không muốn nhận bản BCC |

4. Bấm **Deploy**. Vercel sẽ cho bạn link dạng `https://mie-birthday-xxx.vercel.app`.
5. Tự test một lần bằng email của bạn trước, rồi mới gửi link cho Mie 💕

> Nếu thêm hoặc đổi biến môi trường sau khi đã deploy, vào **Deployments**, chọn **Redeploy** để biến mới có hiệu lực.

## Chạy thử trên máy

```bash
npm install
npm run dev            # DRY_RUN: không gửi mail thật, email được lưu vào preview/last-email.html
# Gửi thật:
GMAIL_USER=... GMAIL_APP_PASSWORD=... node scripts/dev-server.js
```

Mở http://localhost:3000
