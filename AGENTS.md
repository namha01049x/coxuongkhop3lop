# AGENTS.md — Quy tắc gốc dự án Xương Khớp

## 1. Bối cảnh & Mục tiêu dự án

Dự án triển khai chiến dịch kinh doanh và bộ tài liệu/quà tặng chăm sóc khách hàng Xương Khớp (Hệ thống Lê Phương Lan - VA01089766).

## 2. Cấu trúc thư mục (Project Structure)

- `AGENTS.md` — Luật gốc của dự án (file này).
- `Project_Xuong_Khop.md` — Tài liệu gốc về bảng giá, PV, CSTN, biên lợi nhuận và hiện trạng hệ thống (Single Source of Truth cho số liệu).
- `Quy_Trinh_Du_An_Mau_Xuong_Khop.md` — Quy trình triển khai tổng thể của chiến dịch.
- `Qua_Tang_Zalo/` — Chứa các tài liệu quà tặng khách hàng (bản nguồn `.html` và bản xuất `.pdf` cùng tên).
- `tests/` — Chứa bộ test tự động kiểm tra tuân thủ và đồng bộ đầu ra.
- `.specify/` — Chứa các bản đặc tả (spec), kế hoạch (plan) và danh sách công việc (tasks).
- `.agents/skills/xuong-khop-pipeline/` — Quy trình thực thi AI 3 vai trò (Planner -> Builder -> Verifier).

> **Quy tắc đặt file:** Không tạo file tài liệu mới tràn lan ở thư mục gốc. Tài liệu quà tặng mới phải đặt trong `Qua_Tang_Zalo/`; bản đặc tả/kế hoạch đặt trong `.specify/`.

## 3. Công nghệ & Quy chuẩn (Tech Stack & Conventions)

- **Tài liệu nội bộ & Spec:** Markdown (`.md`), chuẩn hóa format bằng Prettier & `markdownlint-cli2`.
- **Tài liệu quà tặng khách hàng:** Thiết kế bằng **HTML/CSS** sạch (responsive, dễ đọc trên điện thoại/Zalo), kiểm tra cú pháp bằng `html-validate`, sau đó xuất ra **PDF** chất lượng cao cùng tên file.
- **Số liệu:** Mọi con số về giá bán, PV, hoa hồng, tỷ lệ phải đối chiếu chính xác với `Project_Xuong_Khop.md`.

## 4. Những điều CẤM KỴ (Guardrails)

1. **Tuân thủ y tế & pháp lý (TUYỆT ĐỐI):** Sản phẩm Herbalife là thực phẩm bảo vệ sức khỏe / dinh dưỡng bổ sung, **KHÔNG phải thuốc chữa bệnh**. Cấm viết nội dung cam kết "chữa khỏi", "đặc trị", "thay thế thuốc" trong bất kỳ tài liệu nào.
2. **Tuân thủ giá niêm yết:** Không tạo nội dung khuyến mãi giảm giá, phá giá trái quy định trên thị trường.
3. **Không bịa số liệu:** Không tự ước lượng hoặc bịa thông số sản phẩm, điểm PV, hay dữ liệu thành viên nếu không có trong `Project_Xuong_Khop.md`.
4. **Không sửa kiểu "vá tạm":** Nếu sửa file `.html` trong `Qua_Tang_Zalo/`, bắt buộc phải xuất lại file `.pdf` tương ứng ngay lập tức.
5. **Không âm thầm xóa dữ liệu gốc:** Không ghi đè hoặc xóa các số liệu lịch sử trong `Project_Xuong_Khop.md` khi chưa được xác nhận.

## 5. Quy trình Thực thi & Kiểm chứng Bắt buộc (Workflow & Verification)

Mọi nhiệm vụ triển khai trong dự án phải tuân theo quy trình 3 vai trò tại `.agents/skills/xuong-khop-pipeline/SKILL.md` (**Planner -> Builder -> Verifier**).

AI **KHÔNG ĐƯỢC** báo cáo "Đã hoàn thành" nếu chưa thực hiện đủ:

1. Chạy lệnh kiểm tra tổng hợp:
   ```bash
   npm run check
   ```
   Lệnh này phải trả về **100% PASS (exit code 0)** cho: Prettier format, HTML lint, Markdown lint và bộ Test tuân thủ (`tests/compliance.test.mjs`).
2. Nộp báo cáo **Proof of Verification** theo mẫu `.agents/skills/xuong-khop-pipeline/templates/verification-report.md` (ghi rõ file đã sửa, kết quả `npm run check`, và xác nhận trực quan file PDF/HTML).
3. **Nguyên tắc Compound Engineering:** Nếu một lỗi xảy ra từ lần thứ 2 trở lên, bắt buộc bổ sung quy tắc chặn vào mục 4 của `AGENTS.md` hoặc viết thêm test vào `tests/compliance.test.mjs`.
4. **Tự động đồng bộ GitHub:** Sau mỗi lần chỉnh sửa hoàn tất và `npm run check` đạt 100% PASS, tự động `git add`, `git commit` và `git push` lên GitHub (`origin/main`), trừ trường hợp người dùng yêu cầu riêng không cập nhật lên GitHub.

## 6. Quy tắc Tiết kiệm Token với Bản đồ Tri thức (`graphify-out/`)

- Khi chỉnh sửa, kiểm tra hoặc tìm hiểu kiến trúc dự án và website `coxuongkhop3lop`: **ưu tiên đọc `graphify-out/GRAPH_REPORT.md` hoặc chạy `graphify query "<từ-khóa>"` trước** để xác định đúng nút/file liên quan, tránh đọc tràn lan toàn bộ file gây tốn token.
- Luật chi tiết được lưu tại `.agents/rules/graphify.md` (`always_on`).
