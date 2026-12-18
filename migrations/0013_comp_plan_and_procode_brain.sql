-- Migration 0013: Nạp kiến thức Kế Hoạch Trả Thưởng Herbalife Việt Nam (2026) & sách ProCode (Eric Worre, 2026) vào Bộ Não AI

INSERT OR IGNORE INTO second_brain_docs (id, owner_member_id, pillar, title, content_md, source_type, version, is_active, is_locked_source) VALUES (1101, NULL, 'consultation', 'Kế Hoạch Trả Thưởng 2026: Tổng quan 5 Nguồn Thu Nhập & Giới hạn 40% (NĐ 137/2026)', '### 1. Hỏi – Đáp nhanh (Q&A)

**Hỏi:** Kế Hoạch Trả Thưởng Herbalife Việt Nam (cập nhật 2026) tuân thủ khung pháp lý nào và có bao nhiêu nguồn thu nhập chính?

**Đáp:** Theo **Nghị định 137/2026/NĐ-CP**, tổng giá trị hoa hồng, tiền thưởng và các lợi ích kinh tế khác chi trả cho người tham gia bán hàng đa cấp trong 1 năm **không vượt quá 40%** doanh thu bán hàng đa cấp của doanh nghiệp. Trong khuôn khổ đó, Kế Hoạch Trả Thưởng Herbalife có **5 nguồn thu nhập**:
1. **Lợi nhuận Bán lẻ (25% – 50% Cơ sở Thu nhập):** Khoản chênh lệch giữa giá bán lẻ cho khách hàng (giá niêm yết chính hãng) và giá mua chiết khấu theo cấp bậc của Thành viên.
2. **Lợi nhuận Bán sỉ / Hoa hồng (tối đa 25% Cơ sở Thu nhập):** Khoản chênh lệch chiết khấu giữa Giám sát viên/Tư vấn viên cấp cao và tuyến dưới có mức chiết khấu thấp hơn (ví dụ GSV 50% hưởng chênh 25% từ Thành viên 25%, hoặc 15% từ TVV Cao cấp 35%).
3. **Hoa hồng Thành tích Lãnh đạo (RO – Royalty Override, 1% – 5%):** Trả trên **3 tầng Giám sát viên** tuyến dưới, tính trên Cơ sở Thu nhập dựa theo Tổng Doanh số (TV) hàng tháng của bạn.
4. **Hoa hồng Doanh số (PB – Production Bonus, 2% – 7%):** Dành cho các Giám sát viên đạt chuẩn **Nhóm TAB** (GET, MILL, PRES) trở lên, tính trên toàn bộ mạng lưới không giới hạn tầng (chịu quy tắc cắt tầng khi có nhánh TAB cùng/vượt cấp).
5. **Phần thưởng Mark Hughes (1% doanh thu toàn cầu):** Quỹ thưởng hàng năm dành cho thành viên **Nhóm Chủ Tịch (President''s Team)** trở lên đủ điều kiện.

**Hỏi:** Năm tài chính để xét danh hiệu và phần thưởng Herbalife được tính từ ngày nào?

**Đáp:** Năm tài chính (Thưởng) của Herbalife tính từ **ngày 01/02 năm nay đến hết ngày 31/01 năm sau**.

---

### 2. Checklist tư vấn minh bạch cho ứng viên mới

* Luôn giải thích rõ thu nhập đến từ **việc bán sản phẩm thực tế cho người tiêu dùng** và **xây dựng, hỗ trợ đội nhóm phục vụ khách hàng** — không có hoa hồng từ việc tuyển người suông.
* Nhấn mạnh quy định tuân thủ **giá niêm yết chính hãng** và sản phẩm là thực phẩm bảo vệ sức khỏe / dinh dưỡng bổ sung, không phải thuốc.', 'pdf', 1, 1, 1);

INSERT OR IGNORE INTO second_brain_docs (id, owner_member_id, pillar, title, content_md, source_type, version, is_active, is_locked_source) VALUES (1102, NULL, 'consultation', 'Thuật ngữ Doanh số Herbalife: PPV, DLV, PV, GV, TV, OV & Hệ số Điểm RO 1.1', '### 1. Bảng công thức Doanh số cần thuộc lòng

* **PPV (Personally Purchased Volume):** Doanh số Trực tiếp — điểm của các đơn hàng bạn tự đặt trực tiếp bằng mã số của mình.
* **DLV (Downline Volume):** Doanh số Tuyến dưới — điểm từ các đơn hàng do Thành viên tuyến dưới (chưa lên Giám sát viên) đặt ở mức chiết khấu 25%–42%.
* **PV (Personal Volume — Doanh số Cá nhân):**
  `PV = PPV + DLV`
* **GV (Group Volume — Doanh số Nhóm):** Doanh số phát sinh từ các Giám sát viên Dự bị (đang hưởng 50% tạm thời trong thời gian chờ xét duyệt GSV chính thức) tuyến dưới của bạn.
* **TV (Total Volume — Tổng Doanh số):**
  `TV = PV + GV` *(Đây là chỉ số quyết định tỷ lệ % Hoa hồng RO bạn nhận được trong tháng).*
* **OV (Organizational Volume — Doanh số Mạng lưới):** Tổng `TV của GSV tầng 1 + TV của GSV tầng 2 + PV của GSV tầng 3 + GV bản thân`.

---

### 2. Bảng tỷ lệ Hoa hồng Thành tích Lãnh đạo (RO) & Hệ số 1.1

| Tổng Doanh số tháng (TV) | Tỷ lệ Hoa hồng RO |
| :--- | :---: |
| **0 – 499 điểm** | **0%** |
| **500 – 999 điểm** | **1%** |
| **1.000 – 1.499 điểm** | **2%** |
| **1.500 – 1.999 điểm** | **3%** |
| **2.000 – 2.499 điểm** | **4%** |
| **Từ 2.500 điểm trở lên** | **5%** |

* **Hệ số điều chỉnh Điểm RO (từ 01/03/2023):** Khi tính điểm RO để xét danh hiệu World Team, GET, MILL, PRES, điểm RO thực nhận được nhân thêm **hệ số 1.1** (ví dụ đạt 2.500 TV trở lên để hưởng đủ 5% RO trên nhánh có 1.000 TV sẽ tạo ra mức điểm RO được quy đổi theo hệ số 1.1).
* **Hoa hồng Tích lũy RO (Roll-up):** Nếu GSV tuyến dưới của bạn trong tháng chỉ đạt TV dưới mức hưởng 5% (ví dụ họ chỉ đạt 2% RO), phần chênh lệch **3% còn lại** có thể được tích lũy (roll-up) lên GSV tuyến trên đủ điều kiện hưởng 5% RO.
* **Doanh số Đã sử dụng vs Chưa sử dụng:** Doanh số của tuyến dưới đã được dùng để họ đạt chuẩn lên GSV gọi là **Doanh số Đã sử dụng**; phần không nằm trong hồ sơ lên GSV của tuyến dưới gọi là **Doanh số Chưa sử dụng** (dùng để xét điều kiện tối thiểu 1.000 điểm chưa sử dụng của bạn).', 'pdf', 1, 1, 1);

INSERT OR IGNORE INTO second_brain_docs (id, owner_member_id, pillar, title, content_md, source_type, version, is_active, is_locked_source) VALUES (1103, NULL, 'care_process', 'Thang Cấp Bậc Herbalife: Thành viên (25%) → Giám sát viên (50%) & Quy tắc Tái Đạt Chuẩn', '### 1. Lộ trình 4 mức chiết khấu (25% → 50%)

1. **Thành viên (Member — 25%):** Ngay khi đăng ký mã số hợp lệ, hưởng chiết khấu 25% trên Cơ sở Thu nhập.
2. **Tư vấn viên Cao cấp (Senior Consultant — 35%):** Đạt **500 PV** trong **1 tháng** hoặc tích lũy trong **2 tháng liên tiếp** (bắt buộc có ít nhất 1 đơn đặt trực tiếp hoặc qua tuyến dưới theo quy định).
3. **Nhà Kiến tạo Thành công (Success Builder — 42%):** Đạt **1.000 PV** trong **1 tháng** (tối đa 1 đơn hàng/1 kỳ). Mức 42% tạm thời cho phần còn lại của tháng đó (hoặc theo điều kiện 1–3 tháng tùy thời điểm quy định).
4. **Người Bán Hàng Đạt Chuẩn (Qualified Producer — 42%):** Tích lũy **2.500 PV** trong **1 đến 6 tháng**, trong đó tối thiểu **500 PPV (Doanh số Trực tiếp)** — giữ mức chiết khấu 42% lâu dài khi duy trì đúng quy định tái đạt chuẩn.
5. **Giám sát viên Dự bị (Qualifying Supervisor — 50% tạm thời):** Khi đang trong quá trình tích lũy 4.000 PV (ví dụ đã xong 2.000 PV tháng đầu), được hưởng mức mua 50% tạm thời trong khi hoàn tất điều kiện lên Giám sát viên chính thức.

---

### 2. Ba con đường lên Giám sát viên Chính thức (Supervisor — 50%)

* **Cách 1 (1 tháng):** Đạt **4.000 PV** trong **1 tháng**, trong đó tối thiểu **1.000 điểm Doanh số Chưa sử dụng**.
* **Cách 2 (2 tháng liên tiếp):** Đạt **4.000 PV** trong **2 tháng liên tiếp**, mỗi tháng hoặc tổng cộng đảm bảo tối thiểu **1.000 điểm Doanh số Chưa sử dụng**.
* **Cách 3 (Tích lũy 3–12 tháng):** Tích lũy **4.000 PV** trong vòng **3 đến 12 tháng**, trong đó tối thiểu **1.000 PPV (Doanh số Trực tiếp)** và tối đa **3.000 DLV (Doanh số Tuyến dưới)**.

---

### 3. Quy tắc Tái Đạt Chuẩn Giám sát viên hàng năm (01/02 – 31/01)

Mỗi năm, GSV cần tái đạt chuẩn để giữ quyền lợi 50% và giữ nhánh GSV tuyến dưới theo 1 trong 3 cách:
* **Phương án A:** Đạt **4.000 TV** trong **1 tháng** bất kỳ (tối thiểu 1.000 điểm chưa sử dụng).
* **Phương án B:** Đạt **4.000 TV** trong **2 tháng liên tiếp** (tối thiểu 1.000 điểm chưa sử dụng).
* **Phương án C (Tích lũy năm):** Tích lũy **10.000 TV chưa sử dụng** trong năm (hoặc **2.000 TV chưa sử dụng** chỉ để giữ mức chiết khấu 50% cá nhân, nhưng **sẽ bị mất toàn bộ các nhánh GSV tuyến dưới** nếu không đạt ngưỡng giữ nhánh).', 'pdf', 1, 1, 1);

INSERT OR IGNORE INTO second_brain_docs (id, owner_member_id, pillar, title, content_md, source_type, version, is_active, is_locked_source) VALUES (1104, NULL, 'care_process', 'Lộ trình Lãnh đạo: Nhóm Thế Giới (World Team), Nhóm TAB (GET / MILL / PRES) & Thưởng 1%', '### 1. Nhóm Thế Giới (World Team) & Phần thưởng 1%

**Điều kiện đạt chuẩn Nhóm Thế Giới (chọn 1 trong 3 cách):**
* Đạt **2.500 TV/tháng** trong **4 tháng liên tiếp**.
* Đạt **10.000 TV** trong **1 tháng**.
* Đạt **500 điểm RO** trong **1 tháng**.

**Phần thưởng Nhóm Thế Giới (World Team Bonus):** Khi đạt chuẩn với **3.500 TV** (hoặc mốc quy định năm tài chính) cùng **500 điểm RO** trong tháng đạt chuẩn, có cơ hội nhận thêm thưởng theo chương trình thúc đẩy **1%** tương ứng theo quy chế từng năm tài chính.

---

### 2. Nhóm TAB (Top Achievers Business) & Hoa hồng Doanh số (PB 2% – 7%)

Để bước vào nhóm TAB và hưởng **Hoa hồng Doanh số (Production Bonus)** trên toàn bộ mạng lưới không giới hạn tầng, GSV cần duy trì điểm RO trong **3 tháng liên tiếp** (lưu ý thời gian chờ xác nhận cấp bậc):

| Danh hiệu Nhóm TAB | Điểm RO/tháng (3 tháng liên tiếp) | Hoa hồng Doanh số (PB) | Thời gian chờ |
| :--- | :---: | :---: | :---: |
| **Nhóm Phát triển Toàn cầu (GET)** | **1.000 điểm RO** | **2%** | Không chờ (nhận sau đạt chuẩn) |
| **GET 2500** | **2.500 điểm RO** | **2%** | — |
| **Nhóm Triệu phú (Millionaire Team — MILL)** | **4.000 điểm RO** | **4%** | **Chờ 2 tháng** |
| **MILL 7500** | **7.500 điểm RO** | **4%** | — |
| **Nhóm Chủ Tịch (President''s Team — PRES)** | **10.000 – 140.000 điểm RO** | **6% – 7%** | **Chờ 3 tháng** |

* **Chủ tịch 1 đến 10 Kim Cương:** Ghi nhận số lượng nhánh Giám sát viên Chủ Tịch (President''s Team) thế hệ 1 phát triển độc lập trong hệ thống.
* **Huy hiệu Trọn đời & Kỷ niệm:** Ghi nhận tích lũy từ **1 triệu đến 5 triệu điểm PV** trọn đời và các cột mốc cống hiến **5 năm, 10 năm, 15 năm, 20 năm, 30 năm, 40 năm**.', 'pdf', 1, 1, 1);

INSERT OR IGNORE INTO second_brain_docs (id, owner_member_id, pillar, title, content_md, source_type, version, is_active, is_locked_source) VALUES (1105, NULL, 'consultation', 'ProCode — Tư duy Nền tảng & 10 Nguyên tắc Cốt lõi của Người Chuyên nghiệp', '### 1. Thực tế ngành Kinh doanh theo mạng lưới (KDTM) & Nhóm 2%

* **Tư duy sai lầm cần tránh:** Tiếp cận kiểu "thợ săn" (ép người khác mua hoặc gia nhập ngay), hoặc kỳ vọng làm giàu qua đêm mà không rèn kỹ năng.
* **Thống kê thực tế (98% vs 2%):** Trong ngành KDTM, khoảng **98% người tham gia mang tâm thế "khách du lịch"** (70% không tuyển ai, 20% tuyển 1–2 người, 5% tuyển 3–5 người, 3% tuyển 6–9 người). Chỉ **2% người làm chuyên nghiệp** (tuyển từ 10 người trở lên) tạo ra khoảng **70% tổng số lượng tuyển dụng** của toàn ngành.
* **Tâm thế Người Nông Dân & Khoản đầu tư 50.000 USD tinh thần:** Gieo hạt, tưới nước, chăm sóc mỗi ngày và tưởng tượng bạn đã bỏ ra 50.000 USD để mở doanh nghiệp này — bạn sẽ không bỏ cuộc chỉ vì vài lời từ chối tuần đầu.

---

### 2. Tổng hợp 10 Nguyên tắc ProCode (Eric Worre, 2026)

1. **Làm chủ (Ownership):** Chịu trách nhiệm 100% với doanh nghiệp của mình, không đổ lỗi cho tuyến trên, công ty hay thị trường.
2. **Không ngừng phát triển:** Áp dụng **Lãi kép 0,3%/ngày**, **Quy tắc 72**, chu trình **Plan – Do – Review**, và **Quy luật Kết giao 5 người** bạn dành thời gian nhiều nhất.
3. **Xây dựng mạng lưới:** Luôn mở rộng danh sách liên hệ mỗi ngày như một thói quen tự nhiên.
4. **Người truyền thông điệp:** Đóng vai người kết nối thông tin (Third-Party), dùng công cụ và câu chuyện thay vì tự nói một mình.
5. **Cuộc trò chuyện:** Đặt câu hỏi chân thành, lắng nghe để hiểu nhu cầu thật của ứng viên.
6. **Câu hỏi & Phản biện:** Đón nhận phản biện như dấu hiệu người đối diện đang suy nghĩ nghiêm túc.
7. **Chăm sóc tiếp nối:** Mọi cuộc gặp đều hướng đến bước hẹn tiếp theo rõ ràng.
8. **Số lượng là Vua:** Hành động đủ lớn để quy luật bình quân phát huy tác dụng (Quy tắc 100 giờ).
9. **Tốc độ:** Khởi động nhanh và tập trung trong 90 ngày tạo đà bứt phá cho cả đội nhóm.
10. **Đơn giản:** Cái gì đơn giản mới sao chép được xuống nhiều tầng.', 'pdf', 1, 1, 1);

INSERT OR IGNORE INTO second_brain_docs (id, owner_member_id, pillar, title, content_md, source_type, version, is_active, is_locked_source) VALUES (1106, NULL, 'consultation', 'ProCode 3 & 4 — Xây dựng Mạng lưới (+2 người/ngày) & Khung STEPP Third-Party', '### 1. ProCode 3: Bốn giai đoạn Xây dựng Mạng lưới Bền vững

1. **Lập danh sách "Bộ ba lớn" (Big Three):** Người quen thân (Thị trường Nóng), người từng quen biết (Thị trường Ấm), và người lạ mới gặp (Thị trường Lạnh).
2. **Quy tắc +2 người mới mỗi ngày:** Mỗi ngày chủ động kết bạn hoặc làm quen thêm tối thiểu **2 người mới** (~700 mối quan hệ mới mỗi năm) để danh sách không bao giờ cạn.
3. **Mang lại giá trị trước khi đề nghị (10 cách gieo hạt):**
   * Ghi nhớ tên và chi tiết nhỏ về họ;
   * Ăn mừng thành công của họ;
   * Tương tác chân thành trên mạng xã hội;
   * Khen ngợi thật lòng;
   * Chia sẻ thông tin giáo dục hữu ích;
   * Khích lệ khi họ nản lòng;
   * Kết nối họ với người họ cần;
   * Quảng bá uy tín của họ;
   * **An ủi vào tuần thứ 6–8 sau khi họ trải qua mất mát** (lúc người khác đã quên);
   * Mang lại tiếng cười và sự hài hước tích cực.
4. **Tận dụng (Leverage):** Khi đã có uy tín và niềm tin, lời mời trải nghiệm sản phẩm hoặc tìm hiểu cơ hội trở nên tự nhiên.

---

### 2. ProCode 4: Người Truyền Thông Điệp — Khung STEPP (Third-Party)

Tránh biến mình thành **First-Party** (tự nói, tự chứng minh, tự tranh luận). Hãy luôn đứng ở vị trí **Third-Party** bằng **Khung STEPP**:
* **S — Stories (Câu chuyện):** Kể câu chuyện trải nghiệm thật của khách hàng hoặc thành viên có hoàn cảnh tương đồng.
* **T — Tools (Công cụ):** Gửi video ngắn, bài viết, tài liệu PDF (như bộ quà tặng Xương Khớp) để công cụ giải thích thay bạn.
* **E — Events (Sự kiện):** Mời tham gia Zoom, buổi chia sẻ dinh dưỡng, hội thảo hệ thống.
* **P — Products (Sản phẩm):** Để khách hàng tự trải nghiệm hương vị, cảm nhận bữa sáng F1 hoặc bộ Xương Khớp.
* **P — People (Con người / Tuyến trên):** Kết nối cuộc gọi 3 bên với người bảo trợ hoặc chuyên gia có kinh nghiệm hơn.', 'pdf', 1, 1, 1);

INSERT OR IGNORE INTO second_brain_docs (id, owner_member_id, pillar, title, content_md, source_type, version, is_active, is_locked_source) VALUES (1107, NULL, 'consultation', 'ProCode 5 — Quy trình Cuộc Trò Chuyện 7 Bước & Nấc thang Chất lượng', '### 1. Nấc thang Chất lượng Cuộc Trò Chuyện

Người làm nghiệp dư thường nhảy thẳng từ lời chào vào việc chào bán sản phẩm hoặc cơ hội. Người chuyên nghiệp đi từng bậc trên **Nấc thang Chất lượng**:
1. Kết nối ấm áp (tạo thiện cảm — nguyên tắc Joe Girard: *"Tôi quý bạn"*).
2. Hỏi thăm cuộc sống, gia đình, công việc, sức khỏe (phương pháp FORM).
3. Lắng nghe **vấn đề hoặc mong muốn** mà họ tự nói ra (đau nhức mỏi khớp khi leo cầu thang, muốn thêm thu nhập chủ động...).
4. Xác nhận sự đồng cảm trước khi đề xuất bất kỳ giải pháp nào.

---

### 2. Quy trình 7 Bước cho một Cuộc Trò Chuyện Chuyên nghiệp

* **Bước 1 — Bắt đầu bằng sự chân thành / vội nhẹ:** Tạo cảm giác thoải mái, không áp lực ("Em chỉ có 2 phút trước giờ họp nên nhắn nhanh...").
* **Bước 2 — Khen ngợi thật lòng:** Khen một điểm cụ thể đáng quý ở họ để mở cánh cửa thiện cảm.
* **Bước 3 — Đặt câu hỏi mở:** Khơi gợi để họ chia sẻ hiện trạng (công việc, sức khỏe, thói quen sinh hoạt).
* **Bước 4 — Lắng nghe 80% — Nói 20%:** Không ngắt lời, ghi chú lại từ khóa cảm xúc của họ.
* **Bước 5 — Cầu nối sang Công cụ (STEPP):** Chỉ gửi thông tin khi thấy đúng nhu cầu ("Nghe chị kể chuyện đứng bếp hay mỏi lưng, em nhớ ngay tài liệu ngắn này...").
* **Bước 6 — Dùng câu điều kiện *"Nếu tôi..., bạn có sẵn lòng..."*** để xác nhận cam kết xem thông tin.
* **Bước 7 — Chốt lịch gọi lại (Book the Meeting from the Meeting):** Xác nhận chính xác ngày giờ sẽ trao đổi sau khi họ xem xong.', 'pdf', 1, 1, 1);

INSERT OR IGNORE INTO second_brain_docs (id, owner_member_id, pillar, title, content_md, source_type, version, is_active, is_locked_source) VALUES (1108, NULL, 'sales_objection', 'ProCode 6 — Công thức 4 Bước Xử lý 6 Lời Phản Biện Lớn (Ba F + ''Nếu tôi...'')', '### 1. Sáu lời phản biện phổ biến nhất

1. *"Tôi không có thời gian."*
2. *"Tôi không có tiền."*
3. *"Tôi không thích mô hình kinh doanh theo mạng lưới / đa cấp."*
4. *"Tôi không quen biết nhiều người."*
5. *"Tôi không phải người giỏi bán hàng."*
6. *"Để tôi suy nghĩ thêm đã."*

---

### 2. Công thức 4 Bước xử lý mọi lời phản biện

* **Bước 1 — Lắng nghe trọn vẹn:** Giữ bình tĩnh, mỉm cười, không tranh cãi thắng-thua.
* **Bước 2 — Liên hệ bằng Ba F (Feel – Felt – Found):**
  * **Feel (Cảm nhận):** *"Em hiểu cảm giác của anh/chị lúc này..."*
  * **Felt (Đã từng cảm thấy):** *"Trước đây chị Lan (hoặc chính em) cũng từng nghĩ y như vậy..."*
  * **Found (Đã nhận ra):** *"Nhưng sau khi tìm hiểu kỹ và làm theo từng bước nhỏ, chị ấy nhận ra rằng..."*
* **Bước 3 — Kể câu chuyện Third-Party (STEPP):** Đưa một ví dụ thực tế người thật việc thật có cùng xuất phát điểm (bận rộn, ít quen biết, từng ngại bán hàng).
* **Bước 4 — Khép lại bằng câu hỏi *"Nếu tôi..., bạn có sẵn lòng... không?"***:
  * Ví dụ: *"Nếu em gửi chị đoạn video 5 phút giải thích cách những người bận rộn chỉ dành 30 phút mỗi ngày vẫn làm được, chị có sẵn lòng xem vào tối nay không?"*

---

### 3. Mẹo thực chiến cho đội Cơ Xương Khớp 3 Lớp

* Với lời phản biện về giá hoặc thời gian chăm sóc sức khỏe, không bao giờ ép mua hay tranh luận; dùng **Ba F** để chuyển từ "chi phí" sang "giá trị bảo vệ vận động hàng ngày" và mời xem tài liệu qua Zalo.', 'pdf', 1, 1, 1);

INSERT OR IGNORE INTO second_brain_docs (id, owner_member_id, pillar, title, content_md, source_type, version, is_active, is_locked_source) VALUES (1109, NULL, 'care_process', 'ProCode 7 — Chăm sóc Tiếp nối, Đồng hồ Sẵn sàng & 3 Từ Kỳ Diệu ''Xin phép''', '### 1. Phương trình Chăm sóc Tiếp nối

* **Quy tắc vàng:** *Mục đích của lần tiếp xúc này chỉ là để thiết lập cuộc hẹn cho lần tiếp xúc tiếp theo.*
* **Phương trình Cơ hội:**
  `Thời điểm phù hợp (Timing) + Sự quen thuộc (Familiarity) = Cơ hội (Opportunity)`
  Phần lớn khách hàng hoặc ứng viên chưa đồng ý hôm nay không phải vì họ phản đối vĩnh viễn, mà vì **thời điểm chưa chín** hoặc **chưa đủ quen thuộc**.

---

### 2. Đồng hồ Sẵn sàng (Readiness Clock)

* **12 giờ (Sẵn sàng ngay):** Đang có nhu cầu cấp thiết → Chia sẻ giải pháp/công cụ và chốt bước tiếp theo ngay.
* **3 giờ (Đang tò mò):** Có quan tâm nhưng còn băn khoăn → Gửi câu chuyện/tài liệu STEPP phù hợp, giữ liên lạc đều.
* **6 giờ (Chưa sẵn sàng):** Cuộc sống đang ổn hoặc bận việc khác → **Không ép buộc**, chỉ giữ kết nối tích cực (tương tác, chúc mừng, chia sẻ giá trị).
* **9 giờ (Chưa quan tâm):** Đừng lãng phí năng lượng tranh luận; hãy để họ thấy sự thay đổi tích cực của bạn theo thời gian.

---

### 3. Ba từ kỳ diệu *"Xin phép..."* & Dòng chạm nhẹ

* Luôn mở đầu khi gửi tài liệu hoặc chuyển chủ đề bằng ***"Xin phép..."*** (*"Xin phép anh/chị em gửi nhanh bài hướng dẫn 3 phút này..."*). Sự tôn trọng giúp tỷ lệ đọc và phản hồi tăng vọt.
* **Dòng chạm nhẹ (Light Touch):** Mỗi 2–4 tuần gửi một lời hỏi thăm ngắn gọn, không kèm bán hàng (*"Chào cô, dạo này thời tiết thay đổi đầu gối cô đi lại vẫn êm chứ ạ?"*) để duy trì sự quen thuộc cho tới khi đồng hồ của họ quay về mốc 12 giờ.', 'pdf', 1, 1, 1);

INSERT OR IGNORE INTO second_brain_docs (id, owner_member_id, pillar, title, content_md, source_type, version, is_active, is_locked_source) VALUES (1110, NULL, 'care_process', 'ProCode 8, 9 & 10 — Số lượng là Vua (100 Giờ), Tốc độ 90 Ngày & Sự Đơn giản', '### 1. ProCode 8: Số lượng là Vua (Quantity is King)

* **Mật ong và chiếc phễu:** Khi phễu càng rộng (đầu vào đủ lớn), dòng mật chảy ra (kết quả) mới đều đặn. Nếu chỉ mời 2–3 người rồi chờ đợi, cảm xúc sẽ lên xuống theo từng câu trả lời.
* **Quy tắc 100 Giờ (18 phút/ngày):** Kiên trì dành trọn **18 phút mỗi ngày** tập trung hoàn toàn vào việc kết nối và mời (không xao nhãng), sau 1 năm bạn tích lũy hơn **100 giờ thực chiến** — đủ để vượt qua vùng lúng túng ban đầu.
* **Nhân 10x & Gieo nhiều hơn số hạt chim ăn:** Luôn chấp nhận tỷ lệ từ chối là phần tự nhiên của quy luật bình quân.

---

### 2. ProCode 9: Tốc độ & Sức mạnh của 90 Ngày

* **Thỏ và Rùa & Cất cánh 100% ga:** Máy bay không thể cất cánh nếu chỉ chạy 40% công suất đường băng; phải đẩy 100% ga lúc khởi động.
* **Khác biệt giữa 20 người/30 ngày và 20 người/30 tháng:** Tuyển hoặc tiếp cận tập trung **20 người trong 30 ngày** tạo ra năng lượng, bằng chứng xã hội và đà tăng trưởng gấp nhiều lần so với làm rải rác trong 30 tháng.

---

### 3. ProCode 10: Đơn giản hóa để Sao chép

* **Trò chơi truyền tai:** Thông điệp càng phức tạp, qua 3 tầng tuyến dưới càng bị tam sao thất bản.
* **Mũi nhọn ngọn giáo & Bộ lọc 4 câu hỏi:** Trước khi áp dụng một quy trình hay kịch bản mới cho đội nhóm, tự hỏi 4 câu:
  1. *Thành viên mới ngày đầu có làm được ngay không?*
  2. *Có cần năng khiếu đặc biệt không?*
  3. *Có thể giải thích lại trong 2 phút không?*
  4. *Nếu nhân rộng ra 100 người cùng làm có bị nghẽn không?*', 'pdf', 1, 1, 1);

INSERT OR IGNORE INTO second_brain_docs (id, owner_member_id, pillar, title, content_md, source_type, version, is_active, is_locked_source) VALUES (1111, NULL, 'consultation', 'ProCode Trụ cột 1 & 2 — Bán hàng EPIC (Lạnh/Ấm/Nóng) & Cú Chốt 6 Câu Hỏi', '### 1. Trụ cột 1: Bán hàng & Giá trị Vòng đời Khách hàng

* **Công thức Giá trị Vòng đời Khách hàng (CLV):**
  `Giá trị vòng đời = Quy mô đơn hàng × Tần suất mua lại × Thời gian gắn bó`
* **Phân loại 3 thị trường:**
  * **Thị trường Lạnh:** Người lạ (cần thêm bước làm ấm và xây niềm tin trước).
  * **Thị trường Ấm:** Người quen biết xã giao.
  * **Thị trường Nóng:** Người thân, bạn bè tin tưởng nhất.
* **Mô hình Hỗ trợ EPIC dành cho Thị trường Nóng của Thành viên mới:**
  * **E — Encouragement (Khích lệ):** Giúp thành viên mới tự tin mở lời.
  * **P — Practice (Thực hành):** Tập nói trước với người bảo trợ trước khi gọi khách thật.
  * **I — Introductions (Giới thiệu 3 bên):** Dẫn dắt tuyến trên vào cuộc trò chuyện một cách tự nhiên.
  * **C — Customer (Chăm sóc khách hàng mẫu):** Tuyến trên làm mẫu quy trình chăm sóc để thành viên mới quan sát và học theo.
* **Công thức Tăng trưởng 5 bước:** Thu hút → Kết nối → Tìm nhu cầu → Đưa giải pháp (STEPP) → Chăm sóc tái tiêu dùng.

---

### 2. Trụ cột 2: Tuyển dụng — Cú chốt 6 Câu Hỏi (6-Question Close)

Sau khi ứng viên đã xem xong tài liệu/video tìm hiểu cơ hội, dùng bộ **6 câu hỏi theo thứ tự** để giúp họ tự ra quyết định:
1. *"Anh/chị thích nhất điểm nào trong thông tin vừa xem?"* (Hướng sự tập trung vào điểm tích cực).
2. *"Theo mức thang điểm 1 đến 10 (1 chưa sẵn sàng, 10 sẵn sàng bắt đầu ngay), anh/chị đang ở mức nào?"*
3. *"Nếu chọn mức thu nhập thêm mỗi tháng giúp anh/chị thấy đáng để dành thời gian học làm, con số đó là bao nhiêu?"*
4. *"Mỗi tuần anh/chị có thể sắp xếp bao nhiêu giờ để đạt được mức thu nhập thêm đó?"*
5. *"Anh/chị sẵn sàng dành tối thiểu bao nhiêu tháng nghiêm túc học và làm theo hướng dẫn?"*
6. *"Nếu em hướng dẫn từng bước để đạt con số đó trong quỹ thời gian anh/chị vừa nêu, anh/chị đã sẵn sàng bắt đầu ngay hôm nay chưa?"*

* **Thử thách 100 người tiềm năng:** Cam kết đưa đủ 100 người đi qua quy trình xem thông tin & 6 câu hỏi để rèn bản lĩnh chuyên nghiệp.', 'pdf', 1, 1, 1);

INSERT OR IGNORE INTO second_brain_docs (id, owner_member_id, pillar, title, content_md, source_type, version, is_active, is_locked_source) VALUES (1112, NULL, 'care_process', 'ProCode Trụ cột 3 & 4 — Giữ chân 90 Ngày, Đồng Đô-la Đầu Tiên & Nhân bản', '### 1. Trụ cột 3A: Giữ chân Khách hàng qua 5 Khu vực

1. **Đặt hàng (Order):** Đơn giản, rõ ràng, xác nhận đúng sản phẩm & liều lượng dinh dưỡng.
2. **Bắt đầu dùng trong tầm mắt (Thử thách 30 ngày):** Hướng dẫn pha/uống ngay 3 ngày đầu (khớp lịch 1–3–7–15–25) để khách có thói quen sử dụng đúng.
3. **Giáo dục:** Giải thích kiến thức nền (vai trò nước, đạm, canxi, vận động nhẹ) để khách hiểu lý do duy trì.
4. **Đặt lại (Reorder):** Khi khách đặt lại đến **lần thứ 3**, tỷ lệ gắn bó lâu dài tăng lên tới **72%**.
5. **Tạm dừng đúng cách khi còn hàng:** Chủ động hỏi thăm khi khách dùng chậm chứ không im lặng.

---

### 2. Trụ cột 3B: Giữ chân Thành viên Mới — "Mua thêm 90 Ngày" & Đồng Đô-la Đầu Tiên

* **Đồng đô-la đầu tiên (20% → 74%):** Thành viên mới kiếm được **đơn hàng/thu nhập đầu tiên** sớm có tỷ lệ ở lại sau 1 năm tăng từ **20% lên 74%**. Mục tiêu số 1 trong 7–14 ngày đầu là giúp họ có khách hàng đầu tiên!
* **Tư duy *"Mua thêm 90 ngày"*:** Trong 90 ngày đầu dễ nản, nhiệm vụ của người bảo trợ là đồng hành, ăn mừng từng bước nhỏ và giúp họ vượt qua "ranh giới bỏ cuộc/ở lại".

---

### 3. Trụ cột 4: Hệ thống Nhân bản 5 Phần

1. **Làm tấm gương:** Đội nhóm không làm điều bạn nói, họ làm điều bạn làm.
2. **Dùng STEPP:** Không để mọi thứ phụ thuộc vào tài năng cá nhân của thủ lĩnh.
3. **Khởi động có cấu trúc (Structured Onboarding):**
   * Thực hiện **"Cuộc trò chuyện then chốt"** (thống nhất kỳ vọng thực tế, không vẽ màu hồng);
   * **Vẽ ranh giới:** Thành viên mới cam kết thời gian học, bảo trợ cam kết hỗ trợ đúng quy trình;
   * Áp dụng vòng lặp **Tell – Show – Try – Do** (*Nói cho nghe → Làm cho xem → Để họ thử có mình kèm → Để họ tự làm*).
4. **Hệ thống chống phụ thuộc kỹ năng & sự can đảm:** Mọi kịch bản đều viết sẵn để người nhút nhát vẫn làm được.
5. **Phong thái Người chuyên nghiệp:** Đúng giờ, chuẩn mực, giữ lời hứa.', 'pdf', 1, 1, 1);

INSERT OR IGNORE INTO second_brain_docs (id, owner_member_id, pillar, title, content_md, source_type, version, is_active, is_locked_source) VALUES (1113, NULL, 'care_process', 'ProCode Trụ cột 5 & Phần 4 — Phát triển Lãnh đạo & 4 Tầng Lý do Hành động', '### 1. Trụ cột 5: Phát triển Lãnh đạo

* **5 phẩm chất của người Lãnh đạo:**
  1. Độc lập (tự vận hành mà không cần nhắc nhở);
  2. Giải quyết vấn đề (mang giải pháp chứ không chỉ mang than phiền);
  3. Nhất quán (làm đều đặn ngay cả khi không ai nhìn);
  4. Tầm nhìn lớn (nhìn xa hơn tuần/tháng hiện tại);
  5. Tạo hành động (biết khơi nguồn năng lượng cho đội nhóm).
* **3 dấu hiệu nhận diện hạt nhân lãnh đạo:** **Sẵn lòng** (Willing), **Biết tiếp thu** (Teachable), **Khát khao** (Hungry).
* **4 Ngôn ngữ Lãnh đạo:** Giao nhiệm vụ rõ ràng; Đặt thử thách vừa sức; Kể chuyện truyền cảm hứng; Chia sẻ tầm nhìn.
* **Khoảng cách lãnh đạo (~10%/năm) & Nguyên tắc điều hành:** Tốc độ phát triển hệ thống hiếm khi vượt quá năng lực lãnh đạo của người đứng đầu (~10%/năm nếu không tự nâng cấp bản thân); luôn **cứng rắn với việc lớn (giá trị, đạo đức, tuân thủ)** và **linh hoạt với việc nhỏ**.

---

### 2. Phần 4: Hành động & 4 Tầng Lý do (Why)

* **Hành động vận hành ngược lại suy nghĩ:** Đừng chờ có động lực mới hành động; chính **hành động tạo ra động lực và sự tự tin**.
* **Công thức Kiên nhẫn + Khẩn trương:** Kiên nhẫn với kết quả dài hạn (1–3 năm), nhưng **khẩn trương với hành động ngay hôm nay**.
* **4 Tầng Lý do thúc đẩy con người:**
  1. **Khủng hoảng:** Bắt buộc phải thay đổi vì áp lực tài chính/sức khỏe.
  2. **Sinh tồn:** Đủ trang trải và an toàn cho gia đình.
  3. **Thành công:** Tự do thời gian, tích lũy tài sản và khẳng định bản thân.
  4. **Ý nghĩa (Significance):** Giúp đỡ được hàng trăm gia đình khác khỏe mạnh và thịnh vượng hơn.', 'pdf', 1, 1, 1);
