-- Seed 0005: Quy trình Tư vấn Online + Chăm sóc Offline vs Online + Quy trình Remarketing Khách chưa chốt
-- Tuân thủ tuyệt đối AGENTS.md: Ngôn ngữ hỗ trợ chăm sóc cơ xương khớp, không khẳng định chữa khỏi bệnh, không phá giá.

INSERT OR IGNORE INTO content_scripts (id, market_temp, category, title, body_text) VALUES
  (
    301, 'cold', 'online_consult',
    'Tư vấn Online — Bước 1: Phản hồi 3 phút đầu & Xác nhận đúng nhu cầu từ bài viết/link',
    '【Nguyên tắc Online】Khách nhắn từ Facebook/TikTok/Google rất dễ nguội sau 15 phút. Phải trả lời trong 3 phút đầu, gửi đúng quà đã hứa trước rồi mới hỏi 2 câu ngắn.
【Lời thoại mẫu】"Dạ chào anh/chị [Tên], em gửi ngay bộ 3 tài liệu chăm sóc Cơ Xương Khớp 3 Lớp để mình lưu lại đọc trước nhé. Để em gửi thêm đúng phần bài tập phù hợp nhất, anh/chị đang hay mỏi vùng lưng, cổ vai gáy hay khớp gối, và mình tìm hiểu cho bản thân hay cho bố mẹ ở nhà ạ?"'
  ),
  (
    302, 'cold', 'online_consult',
    'Tư vấn Online — Bước 2: Xin chuyển từ Chat chữ sang Gọi Zalo 10 phút (Tăng tỷ lệ chốt gấp 3)',
    '【Nguyên tắc Online】Nhắn tin dài dòng dễ làm khách lười đọc. Sau 3-4 câu hỏi ngắn, xin phép gọi Zalo 10 phút (hoặc gửi Voice Note 45 giây) để hỏi kỹ bệnh nền và tạo sự tin cậy giọng nói thật.
【Lời thoại mẫu】"Dạ nghe [Tên] chia sẻ về tình trạng [lưng/gối] và dạ dày như vậy thì nhắn tin dài sợ chị đọc mỏi mắt, lại khó giải thích kỹ cách chia cữ uống êm bụng. Tối nay tầm 20h hoặc trưa nay 12h15 chị tiện nghe máy không, em gọi Zalo nhanh khoảng 5-10 phút hướng dẫn chị trực tiếp cho rõ và dễ áp dụng nhất nhé?"'
  ),
  (
    303, 'cold', 'online_consult',
    'Tư vấn Online — Bước 3: Gửi Bằng chứng Thật & Chốt đơn từ xa (Hóa đơn VAT + Quy đổi ~50k/ngày)',
    '【Nguyên tắc Online】Khách ở xa sợ nhất mua phải hàng giả. Luôn gửi ảnh mẫu hóa đơn VAT điện tử (đã che thông tin cá nhân) + hướng dẫn nhận hàng kiểm tra tem nhãn trước khi dùng.
【Lời thoại mẫu】"Dạ để chị ở xa hoàn toàn yên tâm, đơn hàng bên em đi thẳng từ kho chính hãng của công ty và có hóa đơn VAT điện tử gửi về đúng email của chị. Bộ Đôi Xtra-Cal + Joint Support dùng 30 ngày giá niêm yết 1.508.760 đ (~50.000 đ/ngày), còn Bộ 3 kèm F1 là 2.687.040 đ tặng kèm Bộ cứu ngải xoa ấm khớp. Em lên đơn chính hãng về địa chỉ của chị với Bộ Đôi hay Bộ 3 ạ?"'
  ),
  (
    304, 'warm', 'care_offline',
    'Chăm sóc Khách hàng OFFLINE (Gặp trực tiếp / Điểm cân đo / Người thân gần nhà)',
    '【Quy trình 5 mốc Chăm sóc Offline】
- Ngày 1 (Khui hộp trực tiếp hoặc qua nhà): Hướng dẫn uống ngay sau bữa ăn sáng/trưa cùng cốc nước đầy, tập mẫu cùng khách 3 động tác 5 phút trên ghế.
- Ngày 3: Ghé thăm nhanh hoặc nhắn hỏi thăm bụng dạ (có êm bụng không, uống đủ nước chưa).
- Ngày 7 & Ngày 15: Hẹn khách ghé điểm cân đo Tanita / CLB đi bộ để đo lại chỉ số cơ – xương – nước, chụp ảnh so sánh và chỉnh thêm thực đơn.
- Ngày 25: Hỏi thăm cảm nhận giấc ngủ/đi lại và nhắc nối tiếp liệu trình tháng thứ 2 trước khi hết hộp ngày 30; xin lời giới thiệu bạn cùng CLB/hàng xóm.'
  ),
  (
    305, 'cold', 'care_online',
    'Chăm sóc Khách hàng ONLINE (Ở xa 100% qua Zalo — Chống bỏ dở giữa chừng)',
    '【Quy trình 5 mốc Chăm sóc Online】
- Ngày 1 (Video Call 5 phút khi khách nhận hàng): Nhắn khách chụp ảnh hộp hàng + hóa đơn VAT, gọi video hướng dẫn khui hộp, cách uống sau ăn sáng/trưa và gửi video 3 động tác 5 phút trên ghế.
- Ngày 3 (Nhắn check-in sáng): "Chị [Tên] ơi, 3 hôm nay uống sau ăn sáng chị thấy bụng dạ nhẹ nhàng, đi ngoài êm chứ ạ? Nhớ uống đủ 1.5-2 lít nước giúp em nhé!"
- Ngày 7: Gửi tin nhắn nhắc 3 động tác giữ cơ đùi trên ghế + hỏi thăm giờ giấc sinh hoạt.
- Ngày 15: Xin 1 dòng phản hồi thật về giấc ngủ/cảm giác lưng gối; gợi ý nhẹ nếu chị thấy hợp có thể rủ người thân dùng cùng.
- Ngày 25: Báo trước còn 5 ngày hết Xtra-Cal, gợi ý đặt nối tiếp (hoặc nâng cấp lên thẻ Thành viên 25% nếu chăm lâu dài 3-6 tháng cho cả nhà).'
  ),
  (
    306, 'all', 'remarketing',
    'Remarketing Ngày 3 — Hỏi thăm nhẹ sau khi tặng Bộ 3 PDF (Chưa từng mua)',
    '【Mục tiêu】Không hỏi "chị mua chưa", chỉ hỏi thăm việc áp dụng tài liệu miễn phí để giữ kết nối ấm.
【Lời thoại mẫu】"Chào chị [Tên], mấy hôm trước em có gửi chị bộ tài liệu bài tập 5 phút trên ghế và 4 nguyên tắc uống nước/canxi êm bụng. Không biết chị đã kịp mở ra tập thử động tác nào cho đỡ mỏi [lưng/gối] chưa ạ?"'
  ),
  (
    307, 'all', 'remarketing',
    'Remarketing Ngày 7 & Ngày 14 — Gửi Mẹo ăn uống & Câu chuyện tương đồng (Trao giá trị thuần túy)',
    '【Mục tiêu】Nuôi niềm tin tự nhiên cho khách còn do dự bằng giá trị thực tế.
【Mẫu Ngày 7】"Chị [Tên] ơi, em vừa soạn thêm mẹo nhỏ 3 món ăn buổi tối giúp cơ và khớp đỡ căng cứng khi sáng ngủ dậy, em gửi tặng chị xem thêm để áp dụng ở nhà nhé!"
【Mẫu Ngày 14】"Hôm nay có chị khách 45 tuổi làm văn phòng giống hệt tình trạng mỏi lưng của chị [Tên], sau 2 tuần uống đúng cữ sau ăn sáng kèm tập 5 phút trên ghế đã nhắn khoe tối ngủ thẳng giấc hơn hẳn. Em chia sẻ nhanh để chị có thêm động lực chăm khớp mỗi ngày ạ!"'
  ),
  (
    308, 'all', 'remarketing',
    'Remarketing Ngày 30 & Ngày 60–85 — Đánh thức Khách Ngủ Đông & Mời Zoom trước mốc hết hạn 90 ngày',
    '【Mục tiêu】Rã đông khách im lặng 1-2 tháng và tận dụng cơ hội cuối trước khi hết khóa Affiliate 90 ngày.
【Mẫu Ngày 30 (Theo thời tiết/sức khỏe)】"Chào chị [Tên], dạo này thời tiết thay đổi không biết lưng và khớp gối của chị dạo này thế nào rồi ạ? Nếu tối nằm vẫn còn hơi tức lưng thì nhắn em, em gửi thêm 1 bài giãn cơ nhẹ buổi tối rất dễ ngủ nhé."
【Mẫu Ngày 60–85 (Mời Zoom chuyên đề 30p)】"Chị [Tên] ơi, tối [Thứ ...] tuần này lúc 20h00 nhóm chuyên gia bên em có buổi chia sẻ Zoom ngắn 30 phút về cách chăm sóc Cơ Xương Khớp 3 lớp tại nhà và giải đáp trực tiếp bệnh nền. Em gửi chị mã phòng Zoom miễn phí để chị vào nghe thử cho vui nhé!"'
  );
