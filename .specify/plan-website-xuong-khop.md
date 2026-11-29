# Kế Hoạch Thực Hiện Website Landing Page Xương Khớp

> **Cập nhật:** 29/11/2026 | **Hồ sơ nền tảng:** `.claude/product-marketing-context.md` (97/100)  
> **Kênh chuyển đổi chính:** Zalo `0981501865` (`https://zalo.me/0981501865`) + Form ngắn cuối trang (Tên, SĐT, Vấn đề đang gặp)

---

## 1. Nguyên Tắc Cốt Lõi & Tuân Thủ (Đã Chốt)

1. **Tuân thủ chính sách Herbalife:** **KHÔNG** đăng bán lẻ sản phẩm Herbalife công khai và **KHÔNG** niêm yết giá bán lẻ sản phẩm trên website. Toàn bộ phần giới thiệu giải pháp dinh dưỡng cụ thể và báo giá thực hiện **1-1 trong Zalo** sau khi khách nhắn tin nhận quà hoặc tư vấn.
2. **Tuân thủ y tế & pháp lý:** Ngôn ngữ 100% là chăm sóc sức khỏe chủ động, dinh dưỡng hỗ trợ Cơ – Xương – Khớp, bài tập tại nhà và thực đơn ăn/kiêng. **Không** dùng từ "thuốc", "chữa khỏi", "đặc trị", "thay thế thuốc".
3. **Thương hiệu dùng chung cho cả hệ thống (Đã chốt):** **Cơ Xương Khớp 3 Lớp** — tên miền **`coxuongkhop3lop.com`**. Ngắn gọn, chứa trọn từ khóa SEO `cơ xương khớp`, gắn liền với định vị giải pháp **3 lớp**, sạch 100% về tuân thủ.
4. **Trải nghiệm cho người trung niên/lớn tuổi:** Cỡ chữ tối thiểu `17px–18px`, độ tương phản cao, khoảng trắng thoáng, nút bấm lớn dễ chạm trên điện thoại, tải `< 1 giây` trên 4G.
5. **Kiến trúc kỹ thuật:** 1 Landing Page tĩnh bằng **HTML5 / CSS3 / Vanilla JS** (không framework nặng), tối ưu SEO, Schema.org (`MedicalWebPage` / `FAQPage` / `Organization`), Accessibility (WCAG AA), sẵn sàng deploy miễn phí lên Cloudflare Pages hoặc Vercel.

---

## 2. Cấu Trúc 8 Phần Của Landing Page

1. **Header tối giản + Nút Zalo nổi (Sticky):** Logo/Tên thương hiệu + Menu neo nhanh (`Vấn đề thường gặp`, `Giải pháp 3 lớp`, `Quà tặng miễn phí`, `Hỏi đáp`) + Nút **Nhắn Zalo Tư Vấn**.
2. **Hero Section (3 giây đầu):** Hook đánh trúng nỗi đau đời thường (*"Đi xuống cầu thang nhói gối, ngồi lâu đứng dậy khớp kêu lục cục?"*) + Cam kết giải pháp đồng bộ 3 lớp + CTA chính **Nhận Bộ Quà Tặng & Tư Vấn 1-1 qua Zalo** (`0981501865`).
3. **Nhận diện Nỗi đau & Khoảnh khắc sinh hoạt:** 4 tình huống thực tế (Đau gối khi xuống cầu thang, Tràn dịch/khô khớp, Đau thắt lưng dưới/tiền mãn kinh, Đau gối khi chơi cầu lông/chạy bộ) giúp khách thấy đúng vấn đề của mình.
4. **Giải pháp Đồng bộ 3 Lớp (Cơ – Xương – Khớp):** Giải thích vì sao uống đơn chất dễ nóng/táo hoặc chưa vững → Giới thiệu cơ chế 3 lớp (*Lớp 1: Xương chắc khỏe – Lớp 2: Sụn & dịch khớp êm – Lớp 3: Cơ đùi/cơ lưng nâng đỡ*) mà không rao bán sản phẩm công khai.
5. **Phễu 3 Quà Tặng Miễn Phí (`Qua_Tang_Zalo`):**
   - Quà 1: *Bảng thực đơn 7 ngày cho người tràn dịch / khô khớp gối*
   - Quà 2: *Hướng dẫn 3 bài tập cơ đùi 5 phút ngay trên ghế (không hại gối)*
   - Quà 3: *Checklist 4 nguyên tắc bổ sung Canxi êm bụng, không nóng táo*
   - Mỗi thẻ quà có nút bấm mở Zalo nhắn sẵn từ khóa (`THỰC ĐƠN`, `CƠ ĐÙI`, `CANXI`) tới `0981501865`.
6. **Quy trình Đồng hành 1-1 trong 30 Ngày:** Minh họa 4 bước chăm sóc (*Khảo sát 3 câu → Gửi thực đơn & bài tập → Theo sát ngày 1–3–7–15–30 → Đánh giá tiến triển*) để tạo niềm tin khác biệt hoàn toàn với việc mua hàng trôi nổi.
7. **Câu hỏi thường gặp (FAQ) + Miễn trừ trách nhiệm y tế:** Giải đáp 5 thắc mắc phổ biến (thời gian cảm nhận, bệnh nền dạ dày/tiểu đường/thận, vì sao cần tư vấn 1-1 thay vì mua tự phát, cách phân biệt nguồn chính hãng...).
8. **Form ngắn cuối trang + Footer:**
   - Form gồm đúng 3 trường: **Họ tên**, **Số điện thoại**, **Vấn đề đang gặp** (dropdown/checkbox: Đau khớp gối / Tràn dịch / Đau lưng vai gáy / Mua cho bố mẹ / Chơi thể thao) + Nút **Gửi Yêu Cầu Tư Vấn Miễn Phí** (tích hợp webhook Google Sheet / Web3Forms hoặc chuyển tiếp thông tin sang Zalo).
   - Footer: Thông tin thương hiệu hệ thống, hotline/Zalo `0981501865`, tuyên bố miễn trừ trách nhiệm thực phẩm bảo vệ sức khỏe.

---

## 3. Lộ Trình Triển Khai Chi Tiết Theo Từng Skill

| Giai đoạn | Skill sử dụng | Đầu ra cụ thể | Trạng thái |
| :--- | :--- | :--- | :---: |
| **Bước 1: Nền tảng** | `marketing-context` + `grilling` | Hồ sơ `.claude/product-marketing-context.md` (97/100) + Chốt cấu trúc & tuân thủ Herbalife | ✅ Hoàn thành |
| **Bước 2: Đóng gói Phễu** | `offers` + `lead-magnets` | Chuẩn hóa thông điệp 3 món quà `Qua_Tang_Zalo` + lời mời tư vấn 1-1 qua Zalo | ⏳ Tiếp theo |
| **Bước 3: Design System** | `ui-ux-pro-max` | Bảng màu dịu mắt (Xanh y tế/lá + Trắng kem ấm), typography `18px+`, spacing thoáng cho người lớn tuổi | ⏳ Chờ |
| **Bước 4: Viết & Chuốt Copy** | `copywriting` + `humanizer` | Toàn bộ lời văn Landing Page tự nhiên, chân thật, 100% chuẩn tuân thủ y tế & Herbalife | ⏳ Chờ |
| **Bước 5: Dựng Code Web** | `10k-websites` | Mã nguồn tĩnh hoàn chỉnh (`website/index.html`, `website/styles.css`, `website/script.js`) | ⏳ Chờ |
| **Bước 6: Tối ưu Chuyển đổi & SEO** | `page-cro` + `seo-audit` + `seo-schema` | Tối ưu vị trí nút Zalo/Form, meta tags, H1–H3, JSON-LD Schema (`FAQPage`, `Organization`) | ⏳ Chờ |
| **Bước 7: Kiểm thử & Tốc độ** | `accessibility-engineering` + `performance-optimization` + `npm run check` | Kiểm tra tương phản màu, chạm mobile, tốc độ 4G, và chạy kiểm tra tuân thủ dự án | ⏳ Chờ |
