-- Seed 0002: Dữ liệu gốc từ Project_Xuong_Khop.md (Lê Phương Lan - VA01089766)

INSERT OR IGNORE INTO member_directory_seed (member_code, full_name, sponsor_code, tier_level, discount_tier, rank_label) VALUES
  ('VA01089766', 'Lê Phương Lan', 'VA01089766', 0, 50, 'GET Team (Super Admin)'),
  ('VA01083806', 'Nguyễn Oanh Thùy', 'VA01089766', 1, 50, 'World Team'),
  ('VNY0260089', 'Nguyễn Thị Thu Ngân', 'VA01089766', 1, 50, 'Giám Sát Viên'),
  ('VNY0122742', 'Trần Thị Minh Hoa', 'VA01089766', 1, 50, 'Giám Sát Viên'),
  ('VNY0363121', 'Phạm Lê Điệp', 'VA01089766', 1, 50, 'Giám Sát Viên'),
  ('VNY0407606', 'Nguyễn Thị Cẩm Duyên', 'VA01089766', 1, 50, 'Tân Giám Sát Viên'),
  ('VA01235423', 'Lê Hà Hiền', 'VA01089766', 2, 50, 'World Team'),
  ('VNY0371291', 'Phạm Thị Hưng', 'VA01089766', 2, 50, 'Giám Sát Viên'),
  ('VNY0405749', 'Lê Thị Hạnh', 'VA01089766', 3, 50, 'Giám Sát Viên'),
  ('VNY0379809', 'Phạm Lê Quang', 'VA01089766', 3, 50, 'Tân Giám Sát Viên'),
  ('VA01083807', 'Nguyễn Thu Hồng', 'VA01089766', 1, 42, 'Qualified Producer'),
  ('VA01480635', 'Lê Thị Minh', 'VA01089766', 1, 42, 'Qualified Producer'),
  ('VNY0271961', 'Trần Văn Hào', 'VA01089766', 1, 42, 'Success Builder'),
  ('VA01194531', 'Nguyễn Thị Hoài Phương', 'VA01089766', 1, 35, 'Senior Consultant'),
  ('VNY0093195', 'Nguyễn Tài Năng', 'VA01089766', 1, 35, 'Senior Consultant'),
  ('VNY0364459', 'Ngô Thị Thu', 'VA01089766', 1, 25, 'Thành Viên');

-- Tầng 1 Second Brain (Khóa cứng từ Project_Xuong_Khop.md)
INSERT OR IGNORE INTO second_brain_docs (id, pillar, title, content_md, source_type, version, is_active, is_locked_source) VALUES
  (
    1,
    'nutrition',
    'Bảng giá, PV, Earn Base & Chu kỳ tiêu hao Bộ Xương Khớp (Chuẩn Project_Xuong_Khop.md)',
    'Bộ đôi chuyên Xương Khớp (Xtra-Cal + Joint Support Advanced): Tổng 31.60 PV/bộ | Cơ sở thu nhập (Earn Base): 1.335.800 đ/bộ.
- Xtra-Cal (90 viên - 10.70 PV): Giá lẻ 549.720 đ | Giá 25%: 427.940 đ | Giá 35%: 379.230 đ | Giá 42%: 345.130 đ | Giá 50%: 306.160 đ. Chu kỳ dùng 30 ngày (3 viên/ngày sau ăn sáng/trưa).
- Joint Support Advanced (90 viên - 20.90 PV): Giá lẻ 959.040 đ | Giá 25%: 746.860 đ | Giá 35%: 661.990 đ | Giá 42%: 602.580 đ | Giá 50%: 534.690 đ. Chu kỳ dùng 30-45 ngày (2-3 viên/ngày).
- Tổng Bộ đôi (31.60 PV): Giá lẻ 1.508.760 đ | Giá 25%: 1.174.800 đ | Giá 35%: 1.041.220 đ | Giá 42%: 947.710 đ | Giá 50%: 840.850 đ.
- Bộ 3 đầy đủ (kèm Hỗn Hợp Dinh Dưỡng F1 23.95 PV): Tổng 55.55 PV | Giá lẻ 2.687.040 đ | Giá 25%: 2.097.460 đ | Giá 50%: 1.507.900 đ.
- Các sản phẩm pha trộn cộng hưởng (Bảng giá 8% thuế 10.03.2026):
  * Herbalifeline (25.75 PV): Lẻ 1.099.440 đ | 25%: 856.130 đ | 35%: 758.800 đ | 42%: 690.670 đ | 50%: 612.810 đ.
  * Lô Hội (24.95 PV): Lẻ 1.156.680 đ | 25%: 900.810 đ | 35%: 798.470 đ | 42%: 726.820 đ | 50%: 644.940 đ.
  * Xơ hoạt hóa (22.95 PV): Lẻ 1.092.960 đ | 25%: 851.150 đ | 35%: 754.430 đ | 42%: 686.730 đ | 50%: 609.350 đ.
  * Trà (19.95 PV): Lẻ 860.760 đ | 25%: 670.180 đ | 35%: 593.940 đ | 42%: 540.580 đ | 50%: 479.600 đ.
  * Đạm PPP (17.95 PV): Lẻ 913.680 đ | 25%: 711.550 đ | 35%: 630.690 đ | 42%: 574.100 đ | 50%: 509.410 đ.
- Liệu trình khuyên dùng: 3-6 tháng đều đặn. Lưu ý: Thực phẩm bảo vệ sức khỏe không phải là thuốc và không thay thế thuốc chữa bệnh.',
    'text',
    1,
    1,
    1
  ),
  (
    2,
    'care_process',
    'Quy trình chăm sóc khách hàng 30 ngày (Mốc 1 - 3 - 7 - 15 - 25)',
    '- Ngày 1: Hướng dẫn uống đúng cữ sau ăn sáng hoặc trưa kèm đủ 1.5 - 2 lít nước/ngày để êm dạ dày.
- Ngày 3: Hỏi thăm tiêu hóa (có bị đầy bụng hay táo bón không), nhắc uống đủ nước.
- Ngày 7: Gửi kèm bài tập 5 phút trên ghế giữ cơ đùi & giãn lưng nhẹ.
- Ngày 15: Hỏi cảm nhận giấc ngủ và độ linh hoạt khi vận động, xin phản hồi thực tế / gợi ý giới thiệu người thân nếu thấy thoải mái.
- Ngày 25: Nhắc nhẹ sắp hết hộp ngày 30 để chuẩn bị nối tiếp liệu trình tháng thứ 2 không bị gián đoạn.',
    'text',
    1,
    1,
    1
  );

-- Thư viện Tin nhắn Mở lời theo 3 Thị trường (Nóng / Ấm / Lạnh)
INSERT OR IGNORE INTO content_scripts (id, market_temp, category, title, body_text) VALUES
  (1, 'hot', 'warmup', 'Thị trường Nóng — Mở lời biếu bố mẹ / người thân', 'Chào [Tên], dạo này bố mẹ ở nhà đi lại cầu thang có hay mỏi gối hay tối ngủ trằn trọc không? Mình mới tổng hợp được bộ 3 hướng dẫn thói quen sinh hoạt, uống canxi êm bụng không nóng táo và 3 động tác tập trên ghế 5 phút an toàn cho người lớn tuổi. Để mình gửi qua cho [Tên] xem thử áp dụng cho hai bác nhé!'),
  (2, 'hot', 'warmup', 'Thị trường Nóng — Mở lời bạn thân hay ngồi văn phòng', '[Tên] ơi, dạo này ngồi máy tính nhiều tối nằm có hay bị mỏi thắt lưng hay cứng cổ vai gáy không? Mình đang làm chuyên sâu mảng chăm sóc cơ xương khớp 3 lớp (xương - sụn - cơ), có file bài tập giãn lưng 5 phút trên ghế cực dễ, mình gửi tặng [Tên] lưu lại tập cho đỡ mỏi nhé.'),
  (3, 'warm', 'warmup', 'Thị trường Ấm — Đồng nghiệp / bạn cũ / hội yoga-thể thao', 'Chào [Tên], lâu rồi mới thấy [Tên] đăng ảnh tập luyện đều quá! Nhân tiện mình thấy nhiều anh chị em hay tập thể thao mà bỏ qua phần giữ cơ đùi với nuôi sụn nên khớp gối hay kêu lục cục. Mình có bảng thực đơn 7 ngày và 3 động tác bảo vệ gối khá hay, [Tên] có muốn mình gửi qua tham khảo thêm không?'),
  (4, 'warm', 'warmup', 'Thị trường Ấm — Khách quen cũ hỏi thăm theo mùa', 'Chào [Tên], dạo này thời tiết thay đổi không biết lưng với khớp của [Tên] (và cô chú) dạo này thế nào rồi ạ? Đợt này bên mình có cập nhật bộ tài liệu chăm sóc cơ xương khớp 3 lớp mới rất dễ áp dụng tại nhà, mình gửi tặng [Tên] xem thêm nhé.'),
  (5, 'cold', 'warmup', 'Thị trường Lạnh — Khách mới bấm từ bài viết / link Affiliate', 'Chào anh/chị [Tên], cảm ơn anh/chị đã quan tâm tài liệu chăm sóc Cơ Xương Khớp 3 Lớp. Để em gửi đúng tài liệu phù hợp nhất, không biết anh/chị đang muốn tìm hiểu cho bản thân (hay mỏi lưng/gối khi vận động) hay tìm giải pháp dinh dưỡng vận động chính hãng cho bố mẹ ở nhà ạ?'),
  (6, 'cold', 'warmup', 'Thị trường Lạnh — Kết nối sau khi tặng bộ 3 PDF', 'Em gửi anh/chị [Tên] bộ 3 tài liệu chăm sóc tại nhà rồi ạ. Anh/chị xem trước phần 4 nguyên tắc uống canxi êm bụng nhé, nếu trước đây mình từng uống bổ sung mà hay bị nóng trong hay đầy bụng thì nhắn em, em chia sẻ cách sắp xếp cữ uống nhẹ bụng hơn hoàn toàn miễn phí ạ.');
