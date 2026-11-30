-- Seed 0003: 30 Tình huống Xử lý Từ chối Chuyên sâu Xương Khớp (Chuẩn Eric Worre & Blair Singer)
-- Tuân thủ tuyệt đối AGENTS.md: Ngôn ngữ hỗ trợ chăm sóc cơ xương khớp, không khẳng định chữa bệnh, không phá giá.

INSERT OR IGNORE INTO content_scripts (id, market_temp, category, title, body_text) VALUES
  (
    101, 'all', 'objection',
    '01. "Giá bộ đôi 1,5 triệu hơi cao so với thu nhập của chị"',
    '【Tâm lý & Tiếng nói nhỏ (Blair Singer)】Khách chưa thấy giá trị 3 lớp (Xương-Sụn-Cơ) mà đang so 1.508.760 đ với hộp canxi vài trăm nghìn ngoài tiệm.
【Hướng dẫn xử lý (Eric Worre - Feel, Felt, Found + Chia nhỏ chi phí)】Đồng cảm -> Chia sẻ góc nhìn khách cũ -> Quy đổi ra chi phí ~50.000 đ/ngày cho cả 3 lớp -> Đặt câu hỏi so sánh chi phí nếu để khớp mỏi kéo dài.
【Câu trả lời mẫu】"Em rất hiểu cảm giác của chị ạ, trước đây nhiều chị em văn phòng khi mới nghe tổng 1.508.760 đ cũng giật mình giống chị. Nhưng khi tách ra 30 ngày thì chỉ khoảng 50.000 đ/ngày — vừa có Canxi êm bụng, vừa nuôi sụn khớp, lại có chuyên viên theo sát 1-1 suốt tháng, tính ra tiết kiệm hơn nhiều so với việc mua lẻ từng hộp uống không hợp rồi bỏ dở. Chị thấy mức 50.000 đ/ngày để tối ngủ ngon và lưng nhẹ nhàng hơn có hợp lý để mình cân nhắc không ạ?"'
  ),
  (
    102, 'all', 'objection',
    '02. "Sao trên mạng bán rẻ hơn nhiều, có chỗ giảm 30-40%?"',
    '【Tâm lý & Tiếng nói nhỏ (Blair Singer)】Khách bị hấp dẫn bởi giá rẻ sàn TMĐT nhưng thực chất rất sợ hàng giả, hàng cận date hoặc không có người hướng dẫn.
【Hướng dẫn xử lý (Eric Worre - Posture & Bảo vệ thương hiệu)】Không chê đối thủ gay gắt, giữ thế chuyên gia -> Nhấn mạnh 3 rủi ro hàng trôi nổi (không hóa đơn VAT, không kiểm soát bảo quản, không có người hỏi bệnh nền & nhắc giờ uống) -> Hỏi lại tiêu chuẩn an toàn của khách.
【Câu trả lời mẫu】"Dạ em cảm ơn chị đã hỏi thẳng ạ. Trước đây nhiều khách của em cũng từng thấy giá rẻ trên mạng, nhưng khi tìm hiểu kỹ thì hàng trôi nổi thường bị cạo mã, không có hóa đơn VAT chính hãng và không ai hỏi kỹ dạ dày, huyết áp trước khi dùng. Sản phẩm dinh dưỡng đưa vào người — nhất là cho mình và bố mẹ — thì hóa đơn VAT và người theo sát 30 ngày mới là cái bảo vệ mình lâu dài. Chị ưu tiên tiết kiệm vài trăm nghìn hay ưu tiên hàng chuẩn công ty có hóa đơn VAT mang tên mình ạ?"'
  ),
  (
    103, 'all', 'objection',
    '03. "Bây giờ chị đang kẹt tiền, để tháng sau có lương rồi tính"',
    '【Tâm lý & Tiếng nói nhỏ (Blair Singer)】Khách chưa thấy sự cấp bách hoặc đang ngại chi một cục lớn ngay lập tức.
【Hướng dẫn xử lý (Eric Worre - Khóa lịch hẹn & Tặng giá trị trước)】Đồng cảm hoàn toàn (không ép mua) -> Tặng trước bộ 3 tài liệu PDF miễn phí để khách áp dụng thói quen 0 đồng ngay tuần này -> Xin phép hẹn đúng ngày nhận lương.
【Câu trả lời mẫu】"Dạ em hoàn toàn tôn trọng kế hoạch tài chính của chị ạ. Chưa cần mua ngay đâu chị, hôm nay em gửi tặng chị trước Checklist 4 nguyên tắc uống nước/ăn uống và 3 động tác giãn lưng 5 phút trên ghế để chị tập cho đỡ mỏi ngay tuần này. Khoảng mùng 5 tháng sau khi thoải mái hơn, em nhắn lại hướng dẫn chị lộ trình 3 lớp sau nhé?"'
  ),
  (
    104, 'all', 'objection',
    '04. "Bộ 3 gần 2,7 triệu nhiều tiền quá, chị không kham nổi"',
    '【Tâm lý & Tiếng nói nhỏ (Blair Singer)】Khách bị ngợp trước con số tổng 2.687.040 đ của Bộ 3.
【Hướng dẫn xử lý (Blair Singer - Downsell thông minh không phá giá)】Công nhận ngân sách khách -> Đề xuất bắt đầu bằng Bộ Đôi Gốc (1.508.760 đ) tập trung Lớp 1 & Lớp 2 trước, kết hợp tăng đạm từ bữa ăn hằng ngày theo thực đơn miễn phí.
【Câu trả lời mẫu】"Dạ em hiểu ạ, nếu ngay tháng đầu mà chi gần 2,7 triệu thì nhiều gia đình cũng cân nhắc. Vậy mình không cần lấy đủ Bộ 3 ngay đâu chị, chị có thể bắt đầu bằng Bộ Đôi Xtra-Cal và Joint Support (1.508.760 đ) để chăm lớp Xương và Sụn khớp trước, còn lớp Cơ thì em gửi thực đơn ăn đạm tự nhiên tại nhà cho chị áp dụng kèm. Như vậy vừa nhẹ ví mà vẫn đúng nguyên lý 3 lớp, chị thấy ổn không ạ?"'
  ),
  (
    105, 'all', 'objection',
    '05. "Mua nhiều có được giảm giá hay chiết khấu thêm không em?"',
    '【Tâm lý & Tiếng nói nhỏ (Blair Singer)】Tâm lý mặc cả quen thuộc của người mua hàng Việt Nam.
【Hướng dẫn xử lý (Eric Worre - Minh bạch chính sách công ty + Đổi sang giá trị cộng thêm)】Nói rõ quy định bán đúng giá niêm yết có hóa đơn VAT -> Chuyển hướng sang quyền lợi mở mã thành viên ưu đãi chính hãng (25%) nếu dùng lâu dài, hoặc quà tặng đồng hành chăm sóc.
【Câu trả lời mẫu】"Dạ bên em cam kết bán đúng giá niêm yết của công ty để đảm bảo 100% hàng chính hãng có hóa đơn VAT nên không được phép tự giảm giá bán lẻ ạ. Tuy nhiên, nếu chị xác định chăm đều 3–6 tháng cho cả nhà, em có thể hướng dẫn chị mở thẻ thành viên chính hãng để tự mua trực tiếp từ công ty với mức ưu đãi ngay từ đầu, kèm bộ quà tặng hướng dẫn chăm sóc 1-1. Chị muốn em giải thích rõ hơn cách mở thẻ chính hãng này không ạ?"'
  ),
  (
    106, 'all', 'objection',
    '06. "Chị chỉ muốn mua lẻ 1 hộp Canxi thôi, không cần mua cả bộ đâu"',
    '【Tâm lý & Tiếng nói nhỏ (Blair Singer)】Khách nghĩ đau lưng/mỏi khớp chỉ cần uống mỗi canxi là đủ.
【Hướng dẫn xử lý (Eric Worre - Reframe cơ chế 3 lớp)】Tôn trọng quyền chọn của khách -> Giải thích ngắn bằng ví dụ đời thường (xương là cột nhà, sụn là đệm giảm xóc, cơ là dây chằng giữ cột) -> Cho phép thử 1 hộp nếu khách muốn nhưng báo trước kỳ vọng thực tế.
【Câu trả lời mẫu】"Dạ chị hoàn toàn có thể bắt đầu từ 1 hộp Xtra-Cal (549.720 đ) nếu muốn trải nghiệm độ êm bụng trước ạ. Em chỉ chia sẻ thật để chị nắm rõ: Canxi giúp chắc phần khung xương, nhưng nếu gối hay thắt lưng đang mỏi do thiếu dưỡng chất cho sụn khớp và cơ lưng yếu thì một mình Canxi sẽ hỗ trợ chậm hơn. Nếu chị muốn êm bụng trước thì mình dùng Xtra-Cal trước rồi tháng sau ghép thêm Joint Support sau cũng rất hợp lý ạ!"'
  ),
  (
    107, 'all', 'objection',
    '07. "Chị từng uống Canxi nhiều loại rồi, toàn bị nóng trong, nổi mụn, táo bón"',
    '【Tâm lý & Tiếng nói nhỏ (Blair Singer)】Khách có trải nghiệm xấu trong quá khứ (ám ảnh táo bón).
【Hướng dẫn xử lý (Eric Worre - Feel, Felt, Found)】Đồng cảm sâu sắc -> Giải thích 3 nguyên nhân gây nóng táo (dạng khó hấp thu, uống tối muộn, thiếu nước) -> Đưa giải pháp uống sau ăn sáng/trưa + Checklist 4 nguyên tắc êm bụng miễn phí.
【Câu trả lời mẫu】"Ôi em rất hiểu nỗi ngại này của chị, vì 10 chị tìm đến em thì hết 7 chị từng bị đầy bụng, táo bón khi uống canxi trước đây. Thường là do mình uống dạng khó hấp thu hoặc uống vào buổi tối và thiếu nước. Bên em hướng dẫn uống dạng dễ hấp thu kết hợp vitamin D ngay sau bữa sáng/trưa và uống đủ nước, rất nhẹ bụng. Em gửi chị Checklist 4 nguyên tắc uống canxi êm bụng trước để chị kiểm tra xem trước đây mình có vướng bước nào không nhé!"'
  ),
  (
    108, 'all', 'objection',
    '08. "Chị bị đau dạ dày mãn tính, sợ uống vào bị xót ruột"',
    '【Tâm lý & Tiếng nói nhỏ (Blair Singer)】Nỗi sợ kích ứng niêm mạc dạ dày.
【Hướng dẫn xử lý (Blair Singer - An toàn & Quy trình chia cữ)】Hỏi kỹ tình trạng dạ dày hiện tại -> Giải thích nguyên tắc tuyệt đối không uống lúc bụng đói, chỉ dùng ngay sau bữa ăn sáng/trưa -> Nhấn mạnh theo sát ngày 1 và ngày 3.
【Câu trả lời mẫu】"Dạ với người có tiền sử dạ dày nhạy cảm thì càng phải cẩn thận ạ. Nguyên tắc bên em là tuyệt đối không uống khi bụng đói, mà uống ngay sau bữa ăn sáng hoặc trưa 15–30 phút để thức ăn làm lớp đệm êm ruột, đồng thời chia nhỏ lượng uống trong ngày. Trong 3 ngày đầu em sẽ nhắn hỏi thăm bụng dạ chị mỗi ngày để điều chỉnh giờ uống êm nhất cho chị nhé!"'
  ),
  (
    109, 'all', 'objection',
    '09. "Bố mẹ cô lớn tuổi bị tiểu đường, huyết áp cao, sợ uống không hợp"',
    '【Tâm lý & Tiếng nói nhỏ (Blair Singer)】Người con rất sợ ảnh hưởng đường huyết/huyết áp của bố mẹ.
【Hướng dẫn xử lý (Eric Worre - Minh bạch bệnh nền & Ranh giới y tế)】Khen sự cẩn thận của khách -> Khẳng định đây là dinh dưỡng hỗ trợ, hỏi kỹ đơn thuốc tây bố mẹ đang dùng -> Nhấn mạnh uống cách giờ thuốc tây 2 tiếng và tham khảo thêm ý kiến bác sĩ điều trị nếu đang theo dõi đặc biệt.
【Câu trả lời mẫu】"Dạ anh/chị cẩn thận như vậy là quá đúng ạ, chăm cho bố mẹ có bệnh nền thì an toàn phải đặt lên hàng đầu. Sản phẩm bên em là thực phẩm bảo vệ sức khỏe bổ sung dinh dưỡng, khi dùng cho cô chú đang uống thuốc tiểu đường/huyết áp thì bên em luôn dặn uống cách giờ thuốc tây ít nhất 2 tiếng và không tự ý ngưng đơn của bác sĩ. Anh/chị có thể chụp giúp em vỏ thuốc cô chú đang dùng để em kiểm tra cách sắp xếp giờ uống an toàn nhất nhé."'
  ),
  (
    110, 'all', 'objection',
    '10. "Chị từng bị sỏi thận nhẹ, nghe nói uống canxi dễ bị sỏi thận lắm"',
    '【Tâm lý & Tiếng nói nhỏ (Blair Singer)】Lo lắng lắng cặn canxi ở thận.
【Hướng dẫn xử lý (Blair Singer - Tư vấn chuẩn mực, không liều lĩnh)】Không bao giờ phán bừa "uống vô tư đi" -> Giải thích nguyên nhân lắng cặn thường do uống tối/thiếu nước/canxi kém hấp thu -> Khuyên khách mang bảng thành phần hỏi ý kiến bác sĩ đang theo dõi thận trước khi quyết định.
【Câu trả lời mẫu】"Dạ vấn đề tiền sử thận thì em phải tư vấn thật chuẩn để bảo vệ chị ạ. Thực tế lắng cặn thường xảy ra khi dùng canxi khó hấp thu vào buổi tối hoặc uống ít nước, nhưng vì chị từng có sỏi thận nên nguyên tắc an toàn nhất là em gửi bảng thành phần chi tiết của sản phẩm để chị hỏi lại bác sĩ đang theo dõi cho mình xem liều lượng phù hợp nhé. Trong lúc đó chị vẫn áp dụng trước bài tập 5 phút giữ cơ đùi để giảm tải cho khớp hoàn toàn an toàn ạ!"'
  ),
  (
    111, 'all', 'objection',
    '11. "Khớp gối chị từng bị tràn dịch, sợ uống bổ sung lại sưng thêm"',
    '【Tâm lý & Tiếng nói nhỏ (Blair Singer)】Sợ kích ứng sưng viêm khớp gối.
【Hướng dẫn xử lý (Eric Worre - Kết hợp dinh dưỡng + thực đơn giảm sưng + tập cơ đùi)】Giải thích cơ chế lực dồn lên gối khi cơ đùi yếu và ăn đồ dễ gây sưng -> Giới thiệu thực đơn 7 ngày cho người khô khớp/tràn dịch + 3 động tác trên ghế (không gập gối sâu).
【Câu trả lời mẫu】"Dạ người từng tràn dịch gối thì tuyệt đối không nên tập nặng hay ăn tùy tiện đâu chị. Bên em có riêng Bảng ăn uống 7 ngày giúp hạn chế các món dễ làm khớp sưng tức và 3 động tác giữ cơ đùi ngay trên ghế để đỡ lực cho mặt khớp gối. Em gửi tặng chị bộ tài liệu này trước để chị đọc và áp dụng phần ăn uống nhé!"'
  ),
  (
    112, 'all', 'objection',
    '12. "Chị đang uống thuốc tây bác sĩ kê, uống thêm cái này có bị phản ứng không?"',
    '【Tâm lý & Tiếng nói nhỏ (Blair Singer)】Sợ tương tác thuốc.
【Hướng dẫn xử lý (Eric Worre - Tách biệt vai trò dinh dưỡng & thuốc)】Khẳng định rõ thực phẩm bảo vệ sức khỏe không thay thế thuốc bác sĩ -> Nguyên tắc vàng "cách nhau ít nhất 2 tiếng" -> Khuyên giữ nguyên đơn thuốc bác sĩ.
【Câu trả lời mẫu】"Dạ chị vẫn cứ uống đầy đủ đơn thuốc bác sĩ kê, tuyệt đối không tự ý ngưng thuốc chị nhé. Giải pháp bên em là dinh dưỡng bổ sung giúp nuôi dưỡng khung xương, sụn và cơ song song; nguyên tắc an toàn là uống cách giờ thuốc tây ít nhất 2 tiếng để cơ thể hấp thu tốt cả hai mà không ảnh hưởng nhau ạ."'
  ),
  (
    113, 'all', 'objection',
    '13. "Mẹ chị 75 tuổi rồi, sợ lớn tuổi quá hấp thu kém không ăn thua"',
    '【Tâm lý & Tiếng nói nhỏ (Blair Singer)】Nghi ngờ tuổi cao không còn cải thiện được.
【Hướng dẫn xử lý (Eric Worre - Feel, Felt, Found + Mục tiêu thực tế cho người cao tuổi)】Đồng cảm -> Đặt kỳ vọng đúng (ở tuổi 75 mục tiêu là giữ vững mật độ xương, giữ cơ đùi để tự đứng lên ngồi xuống nhẹ nhàng, ngủ sâu hơn) -> Kèm bài tập trên ghế an toàn.
【Câu trả lời mẫu】"Dạ nhiều anh chị có bố mẹ trên 70 tuổi cũng băn khoăn y như chị. Ở tuổi 75, mình không kỳ vọng chạy nhảy như thanh niên, mà mục tiêu thiết thực nhất là giúp bác bổ sung dinh dưỡng dễ tiêu, giữ khối cơ đùi để tự đứng lên ngồi xuống, leo vài bậc cầu thang vững vàng hơn và đỡ phụ thuộc thuốc giảm đau. Bên em có quy trình nhắc giờ uống và bài tập trên ghế rất nhẹ cho các bác lớn tuổi đấy ạ."'
  ),
  (
    114, 'all', 'objection',
    '14. "Uống cái này có chữa khỏi hẳn thoái hóa hay thoát vị đĩa đệm không em?"',
    '【Tâm lý & Tiếng nói nhỏ (Blair Singer)】Khách mong muốn lời hứa chữa khỏi tuyệt đối 100%.
【Hướng dẫn xử lý (Tuân thủ tuyệt đối AGENTS.md + Thành thật tạo niềm tin)】Từ chối thẳng thắn lời hứa chữa bệnh (tạo uy tín cực cao!) -> Giải thích đúng bản chất dinh dưỡng hỗ trợ nâng đỡ 3 lớp, giảm tải áp lực cơ học lên cột sống/khớp.
【Câu trả lời mẫu】"Dạ em nói thật để chị hoàn toàn yên tâm: sản phẩm bên em là thực phẩm bảo vệ sức khỏe bổ sung dinh dưỡng, KHÔNG phải thuốc và KHÔNG chữa khỏi hẳn thoái hóa hay thoát vị ạ. Nhưng khi mình nuôi đủ 3 lớp (xương chắc, sụn khớp được bôi trơn, cơ lưng-đùi khỏe lên để gánh bớt lực cho cột sống) kết hợp tập 5 phút mỗi ngày, cảm giác nặng mỏi và cứng khớp trong sinh hoạt sẽ nhẹ nhàng hơn rất nhiều. Chị thấy cách hiểu thẳng thắn như vậy có giúp mình dễ yên tâm đồng hành không ạ?"'
  ),
  (
    115, 'all', 'objection',
    '15. "Chị uống nhiều loại xương khớp rồi mà có thấy đỡ đâu, mất niềm tin lắm"',
    '【Tâm lý & Tiếng nói nhỏ (Blair Singer)】Khách đã thất vọng nhiều lần vì mua đơn chất tự phát.
【Hướng dẫn xử lý (Eric Worre - Khác biệt giữa mua lẻ vs 3 lớp + Theo sát 1-1)】Công nhận trải nghiệm cũ -> Chỉ ra 3 lý do trước đây không hiệu quả (chỉ uống 1 chất đơn lẻ, uống sai giờ/bỏ giữa chừng, không tập giữ cơ) -> Cho xem bảng so sánh 3 lớp.
【Câu trả lời mẫu】"Em hiểu cảm giác thất vọng khi bỏ tiền mua nhiều loại mà vẫn mỏi của chị ạ. Khi hỏi kỹ các chị từng uống không thấy chuyển biến, đa phần đều vướng 1 trong 3 lý do: chỉ uống đơn chất (chỉ canxi hoặc chỉ glucosamine), uống được 2 tuần bị nóng táo nên bỏ, hoặc bỏ qua phần tăng cơ nâng đỡ. Bên em không bán hộp rồi để chị tự uống, mà theo sát nhắc lịch ngày 1-3-7-15-25 và chỉnh cả ăn uống, bài tập đi kèm đấy ạ."'
  ),
  (
    116, 'all', 'objection',
    '16. "Ra hiệu thuốc mua hộp Glucosamine hay thuốc giảm đau uống nhanh hơn nhiều"',
    '【Tâm lý & Tiếng nói nhỏ (Blair Singer)】Khách thích hiệu quả cắt cơn nhanh.
【Hướng dẫn xử lý (Blair Singer - Reframe "Cắt ngọn vs Nuôi gốc")】Không phủ nhận tác dụng giảm đau tức thời của thuốc -> Nhắc nhẹ nỗi lo tác dụng phụ dạ dày/gan/thận nếu lạm dụng thuốc giảm đau lâu dài -> Phân biệt nuôi dưỡng 3 lớp từ gốc.
【Câu trả lời mẫu】"Dạ đúng là thuốc giảm đau thì cắt cơn rất nhanh ạ, nhưng dùng kéo dài lại hay làm mình lo cho dạ dày, gan và thận. Giải pháp dinh dưỡng 3 lớp bên em không đi theo hướng cắt cơn tức thì mà đi từ gốc: nuôi lại sụn khớp, giữ khối cơ nâng đỡ và bổ sung canxi êm bụng để cơ thể tự vững lên bền bỉ. Mình chăm từ gốc thì về lâu dài đỡ phải lệ thuộc vào giảm đau chị ạ."'
  ),
  (
    117, 'all', 'objection',
    '17. "Nghe tên Herbalife chị hơi ngại vì thấy nhiều người bán quá"',
    '【Tâm lý & Tiếng nói nhỏ (Blair Singer)】Định kiến do từng gặp người bán hàng thiếu chuyên nghiệp.
【Hướng dẫn xử lý (Eric Worre - Tách mình ra khỏi đám đông bằng quy trình chuyên sâu)】Đồng cảm thẳng thắn -> Khẳng định giá trị nằm ở *cách người tư vấn đồng hành chuyên sâu 1-1* (hỏi bệnh nền, có hóa đơn VAT, có quy trình 30 ngày) chứ không phải bán đại trà.
【Câu trả lời mẫu】"Dạ em cảm ơn chị đã chia sẻ rất thật lòng ạ! Đúng là có nhiều người bán kiểu rao chung chung rồi bỏ mặc khách nên nhiều chị em cũng ngại. Nhưng điều tạo nên sự khác biệt ở nhóm em là làm chuyên sâu từng ca cơ xương khớp: xuất 100% hóa đơn VAT mang tên khách, hỏi kỹ thói quen sinh hoạt trước khi gợi ý, và theo sát nhắc giờ uống từng tuần suốt 30 ngày. Chị cứ nhận bộ tài liệu miễn phí bên em đọc thử để cảm nhận cách làm việc chỉn chu trước nhé!"'
  ),
  (
    118, 'all', 'objection',
    '18. "Sản phẩm này có giấy tờ kiểm định và nguồn gốc rõ ràng không em?"',
    '【Tâm lý & Tiếng nói nhỏ (Blair Singer)】Khách cần bằng chứng pháp lý để yên tâm.
【Hướng dẫn xử lý (Eric Worre - Minh bạch chứng từ 100%)】Khẳng định nhập trực tiếp từ kho công ty, có hóa đơn VAT đỏ/điện tử xuất đúng tên khách hàng hoặc mã thành viên, tem nhãn phụ tiếng Việt đầy đủ.
【Câu trả lời mẫu】"Dạ 100% hàng đi thẳng từ kho chính hãng của công ty, có đầy đủ tem nhãn tiếng Việt, công bố sản phẩm và xuất hóa đơn VAT điện tử minh bạch cho từng đơn hàng chị nhé. Chị hoàn toàn có thể tự kiểm tra đối chiếu mã đơn trực tiếp với tổng đài công ty để yên tâm tuyệt đối ạ."'
  ),
  (
    119, 'all', 'objection',
    '19. "Sao trên website không ghi sẵn giá bán mà phải nhắn Zalo hỏi?"',
    '【Tâm lý & Tiếng nói nhỏ (Blair Singer)】Khách ngại bị "nhìn mặt hét giá".
【Hướng dẫn xử lý (Eric Worre - Minh bạch giá niêm yết + Giải thích tư vấn đúng nhu cầu)】Báo ngay giá niêm yết công khai (Bộ đôi 1.508.760 đ, Bộ 3 2.687.040 đ) -> Giải thích lý do hỏi qua Zalo là để xem khách cần mức nào (Bộ đôi hay Bộ 3, có bệnh nền gì không) tránh mua thừa gây tốn kém.
【Câu trả lời mẫu】"Dạ giá niêm yết công khai của Bộ đôi Xtra-Cal + Joint Support là 1.508.760 đ (còn Bộ 3 kèm F1 là 2.687.040 đ) có hóa đơn VAT đầy đủ ạ. Lý do bên em tư vấn 1-1 qua Zalo là vì mỗi người có độ tuổi, dạ dày và mức độ mỏi khớp khác nhau — hỏi 3 câu ngắn giúp chị chọn đúng bộ cần thiết, không phải mua dư thừa tốn kém chị ạ!"'
  ),
  (
    120, 'all', 'objection',
    '20. "Chị ăn uống hằng ngày đầy đủ thịt cá rau rồi, cần gì phải uống bổ sung?"',
    '【Tâm lý & Tiếng nói nhỏ (Blair Singer)】Khách nghĩ bữa ăn thường đã đủ chất cho khớp.
【Hướng dẫn xử lý (Blair Singer - Reframe về khả năng hấp thu sau tuổi 35)】Khen thói quen ăn uống tốt của khách -> Giải thích từ tuổi 35+ (đặc biệt phụ nữ tiền mãn kinh), tốc độ hao hụt mật độ xương và dịch khớp tăng lên trong khi lượng canxi/dưỡng chất sụn từ bữa ăn thường khó đáp ứng đủ và khó hấp thu trọn vẹn.
【Câu trả lời mẫu】"Dạ ăn uống cân bằng được như chị là nền tảng cực kỳ tốt rồi ạ. Chỉ có điều từ tuổi 35 trở đi, tốc độ mất xương tự nhiên tăng nhanh hơn tốc độ tạo xương, mà hàm lượng dưỡng chất chuyên biệt cho sụn khớp trong bữa cơm hằng ngày lại rất ít hoặc bị hao hụt khi nấu nướng. Bổ sung thêm đúng liều chuẩn giống như mình tiếp thêm gạch và vữa tốt để giữ khung xương bền lâu hơn chị ạ."'
  ),
  (
    121, 'all', 'objection',
    '21. "Phải uống kiên trì 3-6 tháng lâu quá, chị hay quên lắm!"',
    '【Tâm lý & Tiếng nói nhỏ (Blair Singer)】Khách sợ bỏ dở giữa chừng tốn tiền vô ích.
【Hướng dẫn xử lý (Eric Worre - Giải pháp nhắc lịch 1-1 xóa bỏ nỗi lo quên)】Đồng cảm (ai bận rộn cũng hay quên) -> Đưa giải pháp: bên em có lịch nhắc giờ uống ngày 1-3-7-15-25 qua Zalo, và chia theo từng chặng 30 ngày một để thấy nhẹ bụng, dễ ngủ ngay từ 2-4 tuần đầu.
【Câu trả lời mẫu】"Dạ chị bận công việc gia đình nên hay quên là chuyện bình thường lắm ạ! Cũng chính vì hiểu điều đó nên bên em mới có quy trình chuyên viên nhắn nhắc giờ uống qua Zalo theo mốc ngày 1-3-7-15-25. Mình không cần nhìn xa 6 tháng ngay đâu, chỉ cần đồng hành cùng em trọn 30 ngày đầu để cảm nhận tiêu hóa êm và giấc ngủ sâu hơn trước đã chị nhé!"'
  ),
  (
    122, 'all', 'objection',
    '22. "Chị lười tập thể dục lắm, chỉ uống không tập 5 phút có được không?"',
    '【Tâm lý & Tiếng nói nhỏ (Blair Singer)】Khách ngại phải vận động nặng hay ra phòng tập.
【Hướng dẫn xử lý (Eric Worre - Hạ rào cản xuống cực thấp)】Trấn an ngay không cần đi phòng tập hay chạy bộ -> Giải thích 3 động tác ngồi ngay trên ghế văn phòng/ghế phòng khách chỉ tốn 5 phút lúc xem tivi.
【Câu trả lời mẫu】"Dạ không cần đi phòng gym hay tập nặng đâu chị ơi! 3 động tác bên em thiết kế riêng cho người hay mỏi lưng và gối là ngồi ngay trên ghế làm việc hoặc ghế phòng khách, vừa xem tivi vừa nâng chân nhẹ nhàng 5 phút mỗi ngày thôi. Uống dinh dưỡng kết hợp thêm 5 phút nhẹ tênh đó giúp cơ đùi giữ khớp gối hiệu quả hơn gấp nhiều lần đấy ạ."'
  ),
  (
    123, 'all', 'objection',
    '23. "Uống nhiều viên quá (3 viên Xtra-Cal + 2-3 viên Joint) chị sợ ngán"',
    '【Tâm lý & Tiếng nói nhỏ (Blair Singer)】Ngại cảm giác uống nhiều viên một lúc.
【Hướng dẫn xử lý (Blair Singer - Chia nhỏ theo bữa ăn)】Hướng dẫn chia cữ cực nhẹ nhàng: 2 lần ngay sau bữa sáng và bữa trưa (mỗi lần chỉ 2–3 viên cùng ngụm nước), biến thành thói quen tự nhiên như uống nước sau cơm.
【Câu trả lời mẫu】"Dạ nghe tổng số viên trong ngày tưởng nhiều nhưng khi chia làm 2 cữ ngay sau bữa sáng và bữa trưa thì mỗi lần chỉ 2–3 viên nhỏ rất dễ nuốt ạ. Uống kèm nước ấm ngay sau ăn giúp trôi nhẹ và êm bụng, vài ngày là thành thói quen tự nhiên luôn chị ạ."'
  ),
  (
    124, 'all', 'objection',
    '24. "Chị bận đi làm/đi công tác suốt, không có thời gian pha lỉnh kỉnh"',
    '【Tâm lý & Tiếng nói nhỏ (Blair Singer)】Ngại pha chế phức tạp.
【Hướng dẫn xử lý (Eric Worre - Nhấn mạnh tính tiện lợi của Bộ đôi dạng viên)】Khẳng định Bộ đôi (Xtra-Cal + Joint Support) 100% là dạng viên đóng lọ nhỏ gọn, bỏ túi xách mang đi công tác uống trong 10 giây là xong, không cần pha chế.
【Câu trả lời mẫu】"Dạ nếu chị hay đi công tác thì Bộ Đôi Xtra-Cal và Joint Support lại cực kỳ hợp với chị luôn, vì cả hai đều là dạng viên nhỏ gọn trong lọ, chị bỏ vào túi xách mang đi làm hay đi tỉnh chỉ mất 10 giây uống sau bữa ăn là xong, không cần pha chế lỉnh kỉnh gì đâu ạ!"'
  ),
  (
    125, 'all', 'objection',
    '25. "Để chị uống hết hộp đang dùng dở ở nhà đã rồi mới tính"',
    '【Tâm lý & Tiếng nói nhỏ (Blair Singer)】Khách đang còn tồn sản phẩm cũ, chưa muốn bỏ phí.
【Hướng dẫn xử lý (Eric Worre - Tôn trọng & Giữ kết nối 90 ngày)】Không ép bỏ hộp cũ -> Xin phép hỏi thăm hộp cũ đang dùng là loại gì để hỗ trợ chị uống hết hộp đó cho êm bụng hơn bằng Checklist 4 nguyên tắc -> Hẹn ngày gần hết hộp nhắn lại.
【Câu trả lời mẫu】"Dạ đúng rồi chị, còn ở nhà thì mình cứ dùng cho hết kẻo lãng phí ạ. Chị có thể chụp giúp em vỏ hộp đang dùng hoặc áp dụng ngay Checklist 4 nguyên tắc uống êm bụng bên em để dùng nốt chỗ còn lại cho hiệu quả hơn nhé. Khoảng 2 tuần nữa gần hết hộp, em nhắn hỏi thăm chị rồi mình tính tiếp lộ trình 3 lớp sau ạ!"'
  ),
  (
    126, 'all', 'objection',
    '26. "Để chị về hỏi ý kiến ông xã / con cái đã"',
    '【Tâm lý & Tiếng nói nhỏ (Blair Singer)】Khách muốn tìm chỗ dựa hoặc một cái cớ lịch sự để trì hoãn.
【Hướng dẫn xử lý (Eric Worre - Hỗ trợ thông tin để khách nói chuyện với người thân)】Ủng hộ việc trao đổi với gia đình -> Gửi sẵn 1 bản tóm tắt gọn (giá niêm yết, hóa đơn VAT, cơ chế 3 lớp) để khách đưa chồng/con xem là hiểu ngay, kèm hẹn giờ hỏi lại.
【Câu trả lời mẫu】"Dạ hoàn toàn nên trao đổi với anh nhà cho thoải mái chị ạ! Để anh dễ hình dung và yên tâm về nguồn gốc, em gửi chị bản tóm tắt ngắn 3 dòng gồm cơ chế 3 lớp, giá niêm yết và cam kết hóa đơn VAT chính hãng để chị đưa anh xem cùng nhé. Tối mai hoặc cuối tuần em nhắn hỏi lại xem anh chị thống nhất thế nào ạ?"'
  ),
  (
    127, 'all', 'objection',
    '27. "Chị chưa quyết định đâu, cứ gửi tài liệu để chị xem thêm đã"',
    '【Tâm lý & Tiếng nói nhỏ (Blair Singer)】Khách cần thêm thời gian xây dựng niềm tin.
【Hướng dẫn xử lý (Eric Worre - Gửi tài liệu + Đặt câu hỏi giữ mạch kết nối)】Vui vẻ gửi ngay bộ 3 tài liệu PDF -> Đặt 1 câu hỏi nhỏ để biết phần nào khách quan tâm nhất và hẹn 2 ngày sau hỏi thăm.
【Câu trả lời mẫu】"Dạ vâng, em gửi ngay bộ 3 tài liệu chăm sóc tại nhà để chị đọc thong thả nhé. Trong 3 phần (4 nguyên tắc uống canxi êm bụng, thực đơn 7 ngày, và bài tập 5 phút trên ghế), chị thấy mình đang cần áp dụng phần nào nhất ạ? Hai hôm nữa em nhắn hỏi thăm xem chị tập thử 3 động tác đó có thấy dễ chịu lưng hơn không nhé!"'
  ),
  (
    128, 'all', 'objection',
    '28. "(Thị trường Nóng) Em mới làm món này à? Người nhà bán cho nhau chị ngại lắm"',
    '【Tâm lý & Tiếng nói nhỏ (Blair Singer)】Người thân sợ mất lòng hoặc nghĩ bị chèo kéo.
【Hướng dẫn xử lý (Eric Worre - Chân thành, không áp lực bán hàng)】Cười nhẹ phá tan sự ngại ngùng -> Khẳng định gửi thông tin để người nhà dùng đúng hàng chuẩn, không hề ép mua -> Chỉ tặng kiến thức chăm sóc trước.
【Câu trả lời mẫu】"Haha, em biết mà, người nhà với nhau nên em càng không bao giờ muốn làm chị ngại hay ép mua gì đâu! Em làm kỹ mảng này vì thấy cô chú với chị em văn phòng hay đau mỏi lưng gối mà toàn tự mua uống bậy bị nóng táo. Chị cứ xem trước 3 bài tập với cách ăn uống em gửi cho vui, lúc nào cần kiểm tra hàng chính hãng có VAT thì ới em hỗ trợ thôi nhé!"'
  ),
  (
    129, 'all', 'objection',
    '29. "(Thị trường Lạnh) Nhắn nhiều tin mà khách ĐÃ XEM KHÔNG TRẢ LỜI"',
    '【Tâm lý & Tiếng nói nhỏ (Blair Singer)】Người bán hay bị tự ái hoặc nhắn dồn dập làm khách chặn Zalo.
【Hướng dẫn xử lý (Blair Singer & Eric Worre - Tin nhắn phá băng không áp lực)】Ngưng nhắn bán hàng ngay 5-7 ngày -> Gửi 1 tin nhắn cực ngắn mang tính trao giá trị thuần túy hoặc "chốt mở rút lui lịch sự" để khách không bị áp lực.
【Câu trả lời mẫu】"Chào anh/chị [Tên], chắc mấy hôm nay anh/chị đang bận việc gia đình nên chưa tiện xem tin nhắn. Em chỉ gửi nhanh lại link 3 động tác giãn lưng 5 phút trên ghế để anh/chị lưu lại lúc nào mỏi lưng mở ra tập cho đỡ căng cơ thôi ạ, không cần nhắn lại em đâu nhé. Chúc anh/chị một ngày nhẹ nhàng!"'
  ),
  (
    130, 'all', 'objection',
    '30. "Bố mẹ chị ở quê bảo thôi già rồi đau nhức là bình thường, không chịu uống đâu"',
    '【Tâm lý & Tiếng nói nhỏ (Blair Singer)】Người cao tuổi hay tiếc tiền cho con cái và cam chịu đau mỏi.
【Hướng dẫn xử lý (Eric Worre - Đánh vào chữ Hiếu & Mẹo nói khéo với bố mẹ)】Đồng cảm sâu sắc tâm lý thương con của các cụ -> Bày cho người con cách nói khéo (báo đây là quà công ty tặng/đồng nghiệp gửi biếu hoặc giá chỉ bằng bữa sáng) và bắt đầu từ bài tập 5 phút để bố mẹ tự cảm nhận trước.
【Câu trả lời mẫu】"Dạ tâm lý các cụ ở quê giống hệt nhau chị ạ, cứ sợ tốn tiền của con cái nên toàn bảo già rồi chịu vậy! Kinh nghiệm của nhiều anh chị bên em là không nói giá cả với bố mẹ, mà bảo đây là dinh dưỡng chăm sóc con đặt kèm hóa đơn công ty gửi về biếu hai bác cho khỏe để chơi với cháu, rồi tối chị gọi video tập cùng bố mẹ 5 phút bài tập trên ghế là các cụ vui và hợp tác ngay đấy ạ!"'
  );
