-- Seed 0004: Giáo trình Đọc-Luyện Khớp Miệng: Quy trình Tư vấn 1-1 & Chốt Sale (7 Bước) + 4 Kịch bản Upsell / Cross-sell
-- Tuân thủ tuyệt đối AGENTS.md & Bảng giá 8% thuế 10.03.2026.

INSERT OR IGNORE INTO content_scripts (id, market_temp, category, title, body_text) VALUES
  (
    201, 'all', 'consult_step',
    'Bước 1/7 — Mở đầu ấm áp & Xin phép hỏi thăm 3 phút (Phá băng phòng thủ)',
    '【Mục tiêu】Tạo không khí trò chuyện thoải mái, khẳng định mình đóng vai trò người đồng hành hỏi kỹ tình trạng chứ không vội bán hàng.
【Câu hỏi tương tác】"Không biết hôm nay anh/chị đang muốn tìm hiểu cho bản thân mình hay tìm hiểu thêm cho bố mẹ ở nhà ạ?"
【Lời thoại đọc mẫu】"Dạ chào anh/chị [Tên], em là [Tên mình] bên nhóm chăm sóc Cơ Xương Khớp 3 Lớp. Trước khi gửi thông tin phù hợp nhất để anh/chị đỡ mất thời gian đọc lan man, em xin phép hỏi nhanh 3 câu ngắn khoảng 2–3 phút về thói quen sinh hoạt và vùng khớp mình đang hay mỏi nhất nhé. Anh/chị đang quan tâm cho bản thân mình hay cho bố mẹ ở nhà ạ?"'
  ),
  (
    202, 'all', 'consult_step',
    'Bước 2/7 — Nghệ thuật Đặt 4 Câu hỏi Đào sâu Nỗi đau & Bệnh nền',
    '【Mục tiêu】Để khách tự nói ra vấn đề và tạo cơ sở tư vấn an toàn 1-1.
【4 Câu hỏi tương tác vàng (hỏi từng câu, lắng nghe hết)】
1. "Vùng nào đang khiến anh/chị thấy khó chịu nhất: thắt lưng khi nằm ngủ, cổ vai gáy khi ngồi lâu, hay khớp gối lúc leo cầu thang ạ?"
2. "Tình trạng này kéo dài bao lâu rồi và thường mỏi rõ nhất vào lúc nào trong ngày ạ?"
3. "Trước đây anh/chị từng mua canxi hay sản phẩm khớp nào uống thử chưa? Khi uống có hay bị nóng trong, đầy bụng hoặc táo bón không ạ?"
4. "Anh/chị (hoặc bác ở nhà) có đang lưu ý gì về dạ dày, huyết áp, tiểu đường, thận hay đang uống đơn thuốc tây nào của bác sĩ không ạ?"
【Lưu ý luyện tập】Đọc chậm, gật đầu lắng nghe, ghi lại ngay 4 ý này vào Thẻ Chân Dung Sống của khách.'
  ),
  (
    203, 'all', 'consult_step',
    'Bước 3/7 — Giải mã Cơ chế 3 Lớp bằng Ví dụ Đời thường (Dễ hiểu 100%)',
    '【Mục tiêu】Giúp khách tự nhận ra vì sao trước đây uống 1 loại đơn lẻ lại chậm, phải chăm đủ 3 lớp mới bền.
【Câu hỏi tương tác】"Anh/chị hình dung khung xương khớp mình giống như ngôi nhà hoặc chiếc xe: theo anh/chị nếu chỉ sửa mỗi cột mà bỏ qua lớp đệm giảm xóc và dây chằng giữ cột thì có vững lâu được không ạ?"
【Lời thoại đọc mẫu】"Dạ nghe [Tên] chia sẻ là em hiểu ngay vì sao mình chăm mãi mà chưa thấy nhẹ nhàng hẳn. Cơ thể mình cần đủ 3 lớp nâng đỡ: Lớp 1 là Xương chắc (cần Canxi dễ hấp thu, êm bụng); Lớp 2 là Sụn & Dịch khớp (lớp đệm giảm xóc giúp gối đỡ kêu lục cục); và Lớp 3 là Cơ lưng & cơ đùi khỏe (giống dây chằng gánh bớt lực cho cột sống). Khi mình kết hợp đủ 3 lớp kèm 5 phút tập nhẹ trên ghế thì lưng và khớp mới nhẹ bền được ạ."'
  ),
  (
    204, 'all', 'consult_step',
    'Bước 4/7 — Xử lý Từ chối TRƯỚC khi bị từ chối (Pre-empting 3 nỗi sợ lớn)',
    '【Mục tiêu】Chủ động triệt tiêu 3 lý do từ chối phổ biến nhất NGAY TRƯỚC KHI báo giá: (1) Sợ nóng táo/dạ dày, (2) Không phải thuốc thì sao?, (3) Sợ hàng trôi nổi.
【Câu hỏi tương tác】"Anh/chị có đồng ý với em là dùng bất kỳ sản phẩm gì đưa vào người thì sự êm bụng và hóa đơn chính hãng vẫn là quan trọng nhất đúng không ạ?"
【Lời thoại đọc mẫu】"Trước khi em gợi ý lộ trình chi tiết, em nói thẳng 3 điểm để anh/chị hoàn toàn yên tâm: Thứ nhất, đây là dinh dưỡng hỗ trợ 3 lớp từ gốc, KHÔNG phải thuốc giảm đau cắt cơn nhanh và không thay thế thuốc bác sĩ, nên cực kỳ êm cho dạ dày và luôn dặn uống cách thuốc tây 2 tiếng. Thứ hai, uống ngay sau bữa ăn sáng/trưa kèm đủ nước nên hạn chế tối đa nóng trong, táo bón. Thứ ba, 100% hàng đi thẳng từ kho công ty, có hóa đơn VAT điện tử mang tên mình và có em nhắc giờ uống từng tuần suốt 30 ngày."'
  ),
  (
    205, 'all', 'consult_step',
    'Bước 5/7 — Trình bày Giải pháp & Báo giá Niêm yết (Quy đổi ~50.000 đ/ngày)',
    '【Mục tiêu】Báo đúng giá niêm yết (không phá giá), quy đổi giá trị theo ngày để khách thấy nhẹ nhàng.
【Câu hỏi tương tác】"Với thói quen sinh hoạt hiện tại của anh/chị, anh/chị muốn ưu tiên gói gọn nhẹ dễ mang đi hay gói đầy đủ cả bữa sáng dinh dưỡng ạ?"
【Lời thoại đọc mẫu】"Với tình trạng của [Tên], lộ trình chuẩn nhất gồm 2 lựa chọn chính hãng có hóa đơn VAT:
- Lựa chọn 1 (Bộ Đôi Gốc — Xtra-Cal + Joint Support, dùng 30 ngày): Giá niêm yết 1.508.760 đ, tính ra mỗi ngày chỉ khoảng 50.000 đ để chăm đủ cả xương và sụn khớp, dạng viên rất tiện mang đi làm.
- Lựa chọn 2 (Bộ 3 Đầy Đủ — thêm Hỗn hợp Dinh dưỡng F1, 55.55 PV): Giá niêm yết 2.687.040 đ, đủ trọn vẹn cả 3 lớp Xương – Sụn – Cơ và đặc biệt được tặng kèm 1 Bộ cứu ngải xoa ấm cơ thể tại nhà trị giá quà tặng đồng hành ạ."'
  ),
  (
    206, 'all', 'consult_step',
    'Bước 6/7 — Chốt Sale bằng Câu hỏi Chọn 1 trong 2 (Không hỏi Có/Không)',
    '【Mục tiêu】Tránh câu hỏi "Chị có mua không?" dễ bị trả lời "Để chị nghĩ đã"; chuyển sang câu hỏi lựa chọn tự nhiên.
【Câu hỏi chốt sale】"Vậy tháng đầu tiên này anh/chị muốn bắt đầu trải nghiệm với Bộ Đôi (1.508.760 đ) hay lấy luôn Bộ 3 Đầy Đủ (2.687.040 đ) để nhận kèm Bộ cứu ngải xoa ấm khớp ạ?"
【Xử lý nếu phát sinh từ chối】Nếu khách vẫn phân vân, mở ngay đúng tình huống trong 30 kịch bản Eric Worre & Blair Singer (nhóm Giá / Bệnh nền / Hỏi người thân) để gỡ tiếp rồi chốt lịch hẹn.'
  ),
  (
    207, 'all', 'consult_step',
    'Bước 7/7 — Xác nhận Đơn, Hóa đơn VAT & Khóa lịch Chăm sóc 1-3-7-15-25',
    '【Mục tiêu】Tạo cảm giác chuyên nghiệp sau chốt, đảm bảo khách uống đúng giờ ngay ngày đầu và nhớ lịch tái chăm sóc.
【Lời thoại đọc mẫu】"Dạ em cảm ơn anh/chị [Tên] đã tin tưởng đồng hành! Em xin xác nhận lại địa chỉ nhận hàng và email để công ty xuất hóa đơn VAT điện tử gửi về cho mình nhé. Khi nhận được hàng anh/chị nhắn em ngay để em hướng dẫn cữ uống ngày đầu tiên sau ăn sáng, rồi ngày 3, ngày 7, ngày 15 và ngày 25 em sẽ nhắn hỏi thăm và gửi kèm bài tập 5 phút trên ghế cho mình ạ!"'
  ),
  (
    208, 'all', 'upsell',
    'Upsell 1 — Nâng từ Bộ Đôi (31.60 PV) lên Bộ 3 kèm F1 (55.55 PV) + Nhận Bộ cứu ngải',
    '【Thời điểm dùng】Ngay lúc khách đang chuẩn bị chốt Bộ Đôi (1.508.760 đ).
【Câu hỏi tương tác】"Buổi sáng anh/chị thường ăn gì cho nhanh, và có hay bị thiếu đạm làm cơ lưng đùi nhanh mỏi không ạ?"
【Lời thoại đọc mẫu】"Chị ơi, Bộ Đôi là đã rất tốt cho Xương và Sụn rồi, nhưng nếu buổi sáng chị hay ăn vội bánh mì hay bún phở thì phần Cơ nâng đỡ dễ bị thiếu đạm lắm. Nếu chị ghép thêm hộp Dinh dưỡng F1 thành Bộ 3 chuẩn (55.55 PV — 2.687.040 đ) thì vừa có bữa sáng lành mạnh đủ đạm nhẹ bụng trong 2 phút, vừa đạt chuẩn mốc nhận tặng kèm 1 Bộ cứu ngải xoa ấm lưng gối tại nhà nữa ạ. Chị lấy luôn Bộ 3 để đủ cả 3 lớp ngay tháng đầu nhé?"'
  ),
  (
    209, 'all', 'upsell',
    'Cross-sell 2 — Ghép Herbalifeline (25.75 PV) hoặc Xơ hoạt hóa (22.95 PV) / Lô Hội (24.95 PV)',
    '【Thời điểm dùng】Khi khách từng tràn dịch/sưng khớp, hoặc từng bị táo bón, đau dạ dày lâu năm (giúp đơn pha trộn vượt mốc 49 PV nhận Bộ cứu ngải).
【Câu hỏi tương tác】"Ngoài mỏi khớp ra, tiêu hóa hằng ngày của mình có hay bị đầy hơi, đi ngoài khó, hoặc khớp có hay bị sưng tức khi thời tiết thay đổi không ạ?"
【Lời thoại đọc mẫu】"Với người có tiền sử [khớp hay sưng tức / tiêu hóa kém], ngoài Bộ Đôi Xtra-Cal + Joint Support (31.60 PV), em khuyên chị ghép thêm 1 hộp [Herbalifeline Omega-3 (1.099.440 đ, tổng 57.35 PV) / Xơ hoạt hóa (1.092.960 đ, tổng 54.55 PV) / Lô Hội (1.156.680 đ, tổng 56.55 PV)] để hỗ trợ [bôi trơn & giảm áp lực khớp / êm đường ruột, hấp thu tốt]. Bộ pha trộn này cũng đạt ngay chuẩn nhận 1 Bộ cứu ngải xoa ấm cơ thể chị nhé!"'
  ),
  (
    210, 'all', 'upsell',
    'Cross-sell 3 — Ghép Đạm PPP (17.95 PV) & Trà (19.95 PV) cho người tập Yoga / Thể thao / Văn phòng',
    '【Thời điểm dùng】Khách chơi cầu lông, chạy bộ, yoga hoặc ngồi văn phòng hay uể oải, muốn giữ cơ săn chắc và vóc dáng gọn.
【Câu hỏi tương tác】"Khi chị đi tập hoặc ngồi làm việc buổi chiều, chị có hay thấy cơ đùi nhanh mỏi hoặc hay buồn ngủ uể oải không ạ?"
【Lời thoại đọc mẫu】"Chị tập đều như vậy thì giữ khối cơ đùi để bảo vệ khớp gối là quan trọng số 1 luôn ạ! Bên cạnh Bộ Đôi Xương Khớp (31.60 PV), chị có thể ghép thêm Bột Protein PPP (913.680 đ — tổng 49.55 PV) để giữ cơ săn chắc không tăng mỡ, hoặc thêm Trà Thảo Mộc (860.760 đ — tổng 51.55 PV) uống tỉnh táo trước khi tập. Bộ phối này cũng đủ điều kiện nhận tặng kèm 1 Bộ cứu ngải thư giãn cơ sau tập chị nhé!"'
  ),
  (
    211, 'all', 'upsell',
    'Upsell 4 — Chuyển đổi Khách lẻ (100%) lên Thành viên 25% ở Ngày 25 tái mua / Mua cho cả nhà',
    '【Thời điểm dùng】Ngày 25 khi khách đã uống gần hết tháng 1, thấy êm bụng/ngủ ngon và muốn dùng tiếp 3–6 tháng hoặc đặt thêm cho bố mẹ/chồng.
【Câu hỏi tương tác】"Tháng đầu chị thấy bụng dạ êm và lưng nhẹ hơn rồi, tháng thứ 2 chị có dự định đặt thêm cho bác/anh nhà dùng cùng luôn không ạ?"
【Lời thoại đọc mẫu】"Chị [Tên] ơi, chị đã trải nghiệm tháng đầu thấy hợp và êm bụng rồi, mà liệu trình chăm khớp bền vững là 3–6 tháng, lại đặt thêm cho hai bác ở nhà nữa. Để tiết kiệm chi phí nhất mà vẫn có hóa đơn VAT mang tên chính mình, tháng thứ 2 em hướng dẫn chị mở thẻ Thành viên chính hãng để tự đặt hàng trực tiếp từ công ty với mức ưu đãi 25% ngay từ bộ tiếp theo (tiết kiệm hơn 330.000 đ/Bộ đôi), còn em vẫn theo sát nhắc lịch 1-1 cho cả nhà chị như bình thường nhé!"'
  );
