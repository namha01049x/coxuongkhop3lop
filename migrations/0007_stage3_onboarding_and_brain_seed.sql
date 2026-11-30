-- Migration 0007: Bảng Onboarding 72 giờ đầu & Seed Kho tri thức Second Brain 4 ngăn (Giai đoạn 3)

CREATE TABLE IF NOT EXISTS onboarding_progress (
  member_id INTEGER PRIMARY KEY,
  checklist_json TEXT NOT NULL DEFAULT '{}',
  completed_pct INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (member_id) REFERENCES members(id)
);

INSERT OR IGNORE INTO second_brain_docs (id, owner_member_id, pillar, title, content_md, source_type, version, is_active, is_locked_source) VALUES
(
  1,
  NULL,
  'nutrition',
  'Tầng 1: Sự thật Sản phẩm Xương Khớp & Quy tắc Y tế',
  '- Sản phẩm Herbalife (Xtra-Cal, Joint Support, F1, Herbalifeline, Lô Hội, Xơ, Trà, Đạm PPP) là thực phẩm bảo vệ sức khỏe / dinh dưỡng bổ sung, KHÔNG phải thuốc chữa bệnh.
- Trụ cột bắt buộc: Xtra-Cal (10.70 PV) + Joint Support (20.90 PV) = 31.60 PV/bộ đôi.
- Bộ Ba Tối Ưu (+ F1 hoặc Herbalifeline): 55.55 PV (đạt mốc >= 49 PV nhận quà Bộ Cứu Ngải).
- Chi phí quy đổi gửi khách: ~50.000đ/ngày cho lộ trình chăm sóc cơ xương khớp 3 lớp.',
  'text',
  1,
  1,
  1
),
(
  2,
  NULL,
  'nutrition',
  'Kiến thức 3 Lớp Chăm Sóc Cơ Xương Khớp',
  '- Lớp 1 (Khung xương): Canxi sinh học + Vitamin D3 & khoáng chất từ Xtra-Cal giúp hỗ trợ mật độ xương.
- Lớp 2 (Sụn khớp & Dịch khớp): Glucosamine + thảo mộc trong Joint Support hỗ trợ bôi trơn khớp và vận động linh hoạt.
- Lớp 3 (Dinh dưỡng tế bào & Kháng viêm tự nhiên): Đạm thực vật F1/PPP nuôi cơ nâng đỡ khớp; Omega-3 Herbalifeline hỗ trợ giảm phản ứng viêm.',
  'text',
  1,
  1,
  0
),
(
  3,
  NULL,
  'consultation',
  'Quy trình Tư vấn 1-1 Chuẩn 7 Bước & Pre-empting',
  '1. Kết nối & đồng cảm nỗi đau vận động (leo cầu thang, trở trời, đứng lên ngồi xuống).
2. Đặt 3 câu hỏi khơi gợi thói quen sinh hoạt & mức độ ảnh hưởng công việc/giấc ngủ.
3. Giải thích cơ chế 3 lớp (Xương - Sụn - Cơ) bằng ngôn ngữ đời thường.
4. Xử lý từ chối TRƯỚC khi bị từ chối (Pre-empting): nhấn mạnh đây là dinh dưỡng bổ sung kiên trì 30-90 ngày, không phải thuốc giảm đau tức thì.
5. Quy đổi chi phí theo ngày (~50k/ngày) thay vì nói giá cả cục.
6. Chốt 1 trong 2: Bộ Đôi Trụ Cột (31.60 PV) hoặc Bộ Ba Tối Ưu (55.55 PV).
7. Hẹn lịch khui hộp & chăm sóc Ngày 1-3-7-15-25.',
  'text',
  1,
  1,
  0
),
(
  4,
  NULL,
  'care_process',
  'Lịch Chăm Sóc Khách Hàng 1 - 3 - 7 - 15 - 25',
  '- Ngày 1: Hướng dẫn khui hộp, uống đủ nước ấm, chụp ảnh trước khi dùng.
- Ngày 3: Hỏi thăm cảm nhận tiêu hóa & nhắc giờ uống đều sau ăn.
- Ngày 7: Kiểm tra thói quen vận động nhẹ 10 phút/ngày & điều chỉnh giờ uống nếu quên.
- Ngày 15: Đánh giá sự linh hoạt buổi sáng, gợi ý bổ sung F1/Omega-3 nếu cần tăng tốc.
- Ngày 25: Tổng kết 1 tháng, nhắc tái đơn giữ nhịp & chia sẻ quyền lợi Thành viên 25% hoặc xin lời giới thiệu.',
  'text',
  1,
  1,
  0
),
(
  5,
  NULL,
  'sales_objection',
  'Nguyên tắc 3 Bước Xử lý Từ chối (Blair Singer & Eric Worre)',
  '- Bước 1 (Đồng cảm): Hạ phòng thủ bằng câu "Em rất hiểu băn khoăn của anh/chị...".
- Bước 2 (Làm rõ): Đặt câu hỏi để tìm gốc rễ (lo về giá, lo tác dụng phụ, hay từng dùng loại khác chưa hợp).
- Bước 3 (Kể chuyện & Chuyển hướng): Dùng câu chuyện khách hàng tương đồng + giải pháp dùng thử 30 ngày có đồng hành 1-1.',
  'text',
  1,
  1,
  0
);
