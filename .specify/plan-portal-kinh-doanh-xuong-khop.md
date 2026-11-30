# Kế hoạch Triển khai: Cổng Kinh doanh Nội bộ & Hệ sinh thái AI Xương Khớp 3 Lớp

> **Ngày lập:** 30/11/2026 | **Chủ đầu tư / Super Admin:** Lê Phương Lan (`VA01089766`)
> **Phạm vi:** Mở rộng từ website công khai `https://coxuongkhop3lop.namha01049x.workers.dev/` thành hệ thống 2 lớp: Mặt tiền công khai + Affiliate Tracking (`/`) và Cổng đối tác nội bộ khóa 2 lớp (`/portal`).

---

## 1. Các quyết định đã chốt (Q1–Q11 & Bổ sung Quản trị)

1. **Đăng ký, Xác thực Tuyến dưới & Duyệt Nhanh Chính xác Cây Hệ thống (Q1, Q3):** Form đăng ký gồm *Họ tên, SĐT, Email, Mã số thành viên (`VA...`/`VNY...`), Họ tên/Mã người bảo trợ*. Quy trình duyệt **2 lớp** kết hợp **4 cơ chế chống nối nhầm & chống hack**:
   - *Link Mời Có Chữ Ký Bảo Trợ (`?sponsor=CODE&sig=HMAC`):* Mỗi thành viên `active` có link mời riêng có chữ ký HMAC chống sửa URL; tuyến dưới đăng ký từ link này được khóa cứng mã bảo trợ và **Auto-Pass Lớp 1** (chuyển thẳng sang Leader duyệt Lớp 2 trong 3 giây).
   - *Đối chiếu Cây Gốc BizWorks (`member_directory_seed`):* Tự động gắn nhãn màu trên màn hình duyệt: 🟢 `Khớp 100% Cây Gốc` (duyệt 1 chạm), 🟡 `Mã Mới`, 🔴 `Cảnh báo Lệch Bảo Trợ` (khóa duyệt nhanh, bắt buộc xác minh). Hỗ trợ Super Admin (`VA01089766`) **Import/Cập nhật nhanh file CSV/JSON từ BizWorks** định kỳ trong `/portal/admin` để đồng bộ cấp bậc (25/35/42/50%) và tuyến dưới mới mà không cần sửa code.
   - *Chống Hack & Chống Vòng Lặp:* Bật Cloudflare Turnstile, hiển thị Họ tên + 4 số cuối SĐT cho người duyệt đối chiếu chống chiếm mã thành viên, và chặn tuyệt đối `member_code === sponsor_code` hoặc vòng lặp cây.
   - *Lớp 1:* Người bảo trợ vào web bấm Duyệt (nếu người bảo trợ chưa kích hoạt web hoặc đăng ký qua Link Mời có chữ ký thì chuyển thẳng Lớp 2).
   - *Lớp 2 (Scoped Approval):* Leader được chỉ định **chỉ nhìn thấy và duyệt** các hồ sơ thuộc nhánh từ mình đổ xuống (`tree_path`).
2. **Thông báo duyệt (Q2):** Giai đoạn 1 gửi thông báo tức thì qua Email / Telegram Webhook + nút **"Copy thông báo gửi Zalo 1 chạm"**; chừa sẵn cổng webhook tích hợp Zalo OA/ZNS.
3. **Affiliate & Chống tranh chấp 90 ngày trên Server D1 (Q4, Q5 + Khóa 3 tầng & Cron Thông báo):**
   - Mỗi thành viên có link riêng (`?ref=<member_code>`).
   - **Tầng 1 (Ngay khi bấm link — chưa nhập SĐT):** Server Worker cấp `visitor_token` + `HttpOnly Cookie` 90 ngày, ghi ngay vào D1 (`affiliate_attributions`) kèm `Soft Fingerprint` (`ip_hash + device_signature` 24h để nối cầu app Zalo → Safari/Chrome), đồng thời **định tuyến nút Zalo công khai về đúng Zalo cá nhân của thành viên đó** (`zalo_url`).
   - **Tầng 2 (Khi khách nhập SĐT):** Nâng cấp khóa cứng theo `phone_hash` trên Server D1 (90 ngày, chống đổi thiết bị / xóa cookie). Áp dụng **First-Click Lock 90 ngày** — không cho link sau ghi đè trong thời hạn khóa.
   - **Đếm ngược 90 ngày & Thông báo tự động (Cron Trigger 08:00 sáng mỗi ngày):**
     - Giao diện `/portal/customers` hiển thị huy hiệu đếm ngược theo màu (🟢 15–90 ngày / 🟡 4–14 ngày / 🔴 1–3 ngày).
     - **Mốc còn 7 ngày (Ngày 83) & 3 ngày (Ngày 87):** Bật chuông thông báo đỏ trên Portal + gửi Email/Telegram nhắc chăm sóc hoặc gia hạn.
     - **Mốc Ngày 90 (chưa chuyển đổi/gia hạn):** Tự động chuyển `locked` → `expired`, gửi thông báo kết thúc 90 ngày cho thành viên cũ và ghi log minh bạch chống tranh chấp.
   - **Cơ chế xác nhận "Đã mua hàng / Chuyển đổi" (`converted`) chống khai khống:**
     - *Nguồn 1 (Báo đơn lên Bảng vàng):* Thành viên báo đơn kèm mã đơn hàng / ảnh bill → Leader duyệt 1 chạm → hệ thống tự động cộng điểm Top 10, chuyển hồ sơ khách sang `converted` (dừng đếm hủy 90 ngày) và kích hoạt lịch chăm sóc Ngày 1–3–7–15–25.
     - *Nguồn 2 (Khách mở thẻ thành viên mới):* Khi khách đăng ký Portal và được duyệt 2 lớp, Server đối chiếu `phone_hash` tự động chuyển nhãn sang `converted` cho người gắn link ban đầu.
     - *Nguồn 3 (Gia hạn chăm dở Ngày 83–89):* Thành viên có thể xin gia hạn **tối đa 1 lần (+30 ngày, tổng không quá 120 ngày)** kèm ảnh chụp đoạn chat gần nhất để Leader duyệt nhanh.
   - **Quy tắc chống lách luật & tình huống đặc biệt:**
     - *Chuẩn hóa SĐT:* Mọi SĐT Việt Nam đều chuẩn hóa về dạng `84xxxxxxxxx` (bỏ khoảng trắng/ký tự đặc biệt) trước khi băm SHA-256 `phone_hash`.
     - *Chống tự gõ SĐT đặt gạch (Self-Claim Abuse):* Bật Cloudflare Turnstile + rate limit IP; nếu cùng 1 IP điền > 3 SĐT khác nhau/ngày vào link `?ref=`, tự động gắn cờ cảnh báo lên Leader.
     - *Bảo vệ khách cũ trước khi có web:* Mở tính năng "Khai báo tệp khách đang chăm sẵn" trong **1 tháng đầu khai trương Portal** (Leader duyệt nếu trùng).
     - *Khách vào thẳng `/` (Organic SEO không có `?ref=`):* Gắn vào `SYSTEM_POOL` (Zalo chung `0981501865`) để Leader điều phối hoặc chia thưởng thành viên Top Bảng vàng.
     - *Bảo vệ sau mua (`converted`):* Giữ quyền chăm sóc **180 ngày** kể từ đơn hàng được duyệt gần nhất (tự gia hạn thêm 180 ngày mỗi lần khách tái mua).
   - Có công cụ **"Tra cứu trùng SĐT khách"** cho thành viên kiểm tra trước khi chăm.
4. **Second Brain AI & Zalo Copilot (Q6, Q8 + Tháp ưu tiên 3 tầng & Nạp tri thức):**
   - Dùng **Cloudflare Workers + D1 (kèm FTS5 Full-Text Search) + R2 + Gemini API**.
   - **Tháp ưu tiên 3 tầng (Tiered Grounding):**
     - *Tầng 1 (Luật cứng bất biến):* Bảng giá, PV, Earn Base, chu kỳ 30 ngày trong `Project_Xuong_Khop.md` + Bộ lọc từ cấm y khoa/phá giá (không cho nguồn ngoài ghi đè).
     - *Tầng 2 (Kho tri thức nội bộ do Leader nạp — 4 ngăn):* (1) *Dinh dưỡng & Cơ chế Xương Khớp*, (2) *Tình huống Tư vấn & Bệnh nền*, (3) *Quy trình Chăm sóc 1–3–7–15–25*, (4) *Kỹ năng Bán hàng & Xử lý Từ chối*. Thành viên có thể vào đọc/lấy tài liệu trực tiếp hoặc hỏi AI (`[Theo giáo trình nội bộ]`).
     - *Tầng 3 (Tri thức mở rộng):* Khi Tầng 2 chưa viết chi tiết, AI tổng hợp kiến thức phổ thông chuẩn xác từ bên ngoài, gắn nhãn `[Kiến thức bổ trợ]` và đi qua Bộ lọc Tuân thủ.
   - **Quản trị & Nạp tri thức thông minh:** Hỗ trợ dán text / upload `.md`, `.txt`, `.pdf` / nói giọng nói (Voice-to-Second-Brain), quản lý phiên bản (`version` + `is_active`), **Vòng lặp Khoảng trống tri thức (Knowledge Gap Radar)** tự gom các câu hỏi chưa có trong Tầng 2 gửi Leader bổ sung, và nút phản hồi 👍 / 👎.
   - **Zalo Copilot (Đầu ra 4 lớp WOW, Bộ nhớ 2 lớp & 5 Mảnh ghép Thực chiến):**
     - *Nhận diện khách 1 giây:* Thanh chọn nhanh 1 chạm + **Auto-Detect SĐT/Tên khi dán** + nhập nhanh đoạn chat cũ từ Zalo 1 lần.
     - *Bộ nhớ 2 lớp (`living_profile_json` + 5–10 lượt chat gần nhất):* Tự động nén **Thẻ Chân Dung Sống 6 trường** (*Bối cảnh, Vấn đề khớp, Bệnh nền, Rào cản, Phản ứng dùng, Điểm hẹn*) + **Thẻ Nhắc Nhớ 5 giây** khi mở lại hồ sơ khách.
     - *Đầu ra 4 lớp WOW:* Đọc vị tâm lý → Chiến lược 3 bước → 2–3 mẫu tin nhắn Copy & Gửi ngay → Đèn cảnh báo tuân thủ/bệnh nền.
     - *5 Mảnh ghép Thực chiến Chốt đơn:* (1) **Đọc ảnh chụp & Tin nhắn Thoại Zalo** (Gemini Vision đọc vỏ lọ canxi cũ / toa thuốc tây → nhắc uống cách 2h, không bỏ đơn bác sĩ; đồng thời nghe trực tiếp file voice message khách gửi); (2) **Nhiệt kế Chốt Đơn** (🔵 Dò la / 🟡 Cân nhắc / 🔴 Tín hiệu Chốt); (3) **Quy đổi giá theo ngày** (~50.000 đ/ngày cho Bộ đôi, tuyệt đối không phá giá); (4) **Chọn giọng văn 3 tệp** (`Chị em 35–55t` | `Cô/Chú lớn tuổi` | `Mua cho Bố Mẹ`); (5) **Nút "Nhờ Leader Cứu Ca Khó"** 1 chạm (Leader hỗ trợ xong tự lưu thành Ca Đỉnh).
     - *Đánh thức Khách Ngủ Đông & Sao lưu Tri thức:* Nút **"Tạo tin nhắn Hỏi thăm Tự nhiên"** cho khách im lặng quá 21–30 ngày dựa trên Thẻ Chân Dung Sống, và nút **"Xuất bản sao lưu Second Brain (JSON/Markdown)"** 1 chạm trong trang Super Admin (`VA01089766`).
   - **5 Cơ chế Self-Learning giúp Second Brain tự lớn lên:**
     1. *Định dạng 4 lớp WOW* ở mọi câu trả lời tư vấn.
     2. *Lưu Ca Đỉnh (Winning Case Capture):* Thành viên bấm lưu ca xử lý hay/chốt đơn → Leader duyệt 1 chạm → ẩn danh và nạp thành Case Study Tầng 2 cho cả đội.
     3. *Bác sĩ Cấp cứu Ca Bị Bơ (Deal Doctor):* Dán đoạn chat bị khách xem không trả lời → AI chỉ rõ sai từ câu nào và viết tin nhắn phá băng.
     4. *Bản tin Giải phẫu Tuần (Pattern Mining):* Cuối tuần Cron Job tổng hợp Top câu từ chối, mẫu câu chốt hiệu quả nhất và câu hỏi mới chưa có trong giáo trình.
     5. *Phòng Tập Khách Ảo (AI Roleplay):* Thành viên mới tập tư vấn với khách hàng giả lập và được AI chấm điểm, sửa câu chữ trước khi nhắn khách thật.
5. **Live Call Copilot (Q7 & Giới hạn iOS/Android):**
   - Nút **"Bật Trợ lý Cuộc gọi"** thu âm loa ngoài qua Web Audio + Streaming STT/Gemini, hiển thị hội thoại và thẻ gợi ý trả lời to, rõ theo thời gian thực.
   - Có sẵn **nút tình huống nhanh 1 chạm** phòng trường hợp thành viên dùng chung 1 điện thoại (iOS/Android khóa micro trình duyệt khi gọi).
6. **Công cụ Mục tiêu Tài chính & Bảng vàng (Q9, Q10 + Kế hoạch Tháng/Tuần/Ngày & Tổng hợp PV):**
   - **Máy tính Mục tiêu Thu nhập linh hoạt (> 50 triệu / 200 triệu+):**
     - Chọn **Cấp bậc** (25% / 35% / 42% / 50% GSV / GET Team), **4 Chế độ kinh doanh (hoặc kéo tỷ trọng % tự do 3 nguồn)**:
       1. *100% Bán lẻ trực tiếp*;
       2. *Kết hợp Bán lẻ + Bán sỉ tuyến dưới (chênh lệch 25%/15%/8%)*;
       3. *Chuyên Hệ thống GSV 50% + Hoa hồng Lãnh đạo 5% RO*;
       4. *Kết hợp Tổng lực cả 3 nguồn (Bán lẻ + Bán sỉ + Hệ thống 50% & 5% RO)* — bám sát mô hình thực chiến trong `Project_Xuong_Khop.md`.
     - Chọn **Loại Combo chủ lực** (*Bộ đôi 31.60 PV* | *Bộ 3 kèm F1 55.55 PV* | *Pha trộn*), và **Số khách cũ đang tái mua đều** (tự trừ vào chỉ tiêu mới).
     - **Bảng Tra Cứu Lãi & Điểm PV Tương Tác 1 Chạm (Cross-Tier Profit & PV Matrix):**
       - Thành viên bấm chọn nhanh **Bộ Đôi (`31.60 PV`)**, **Bộ 3 (`55.55 PV`)**, hoặc **tick pha trộn tự do** (`Bộ Đôi` + `Herbalifeline` / `Lô Hội` / `Xơ hoạt hóa` / `Trà` / `Đạm PPP`) + bấm chọn cấp bậc của mình (`50%` | `42%` | `35%` | `25%`).
       - Hệ thống tự động hiện **Ma trận Lãi & PV đầy đủ**:
         - Mức **`50%`**: Lãi bán lẻ (`100%`), lãi sỉ qua `25%`, qua `35%`, qua `42%` (hiển thị cả trước thuế & thực nhận sau thuế TNCN 5%).
         - Mức **`42%`**: Lãi bán lẻ (`100%`), lãi sỉ qua `25%`, qua `35%`.
         - Mức **`35%`**: Lãi bán lẻ (`100%`), lãi sỉ qua `25%`.
         - Mức **`25%`**: Lãi bán lẻ (`100%`).
     - Tính chính xác theo **tiền thực nhận (sau thuế TNCN 5%)** từ `Project_Xuong_Khop.md` → tự động xuất ra **3 tầng kế hoạch**: **Kế hoạch Tháng → Kế hoạch Tuần (4 tuần) → Kế hoạch Ngày (26 ngày)** gồm: *Số bộ lẻ, Số bộ sỉ, Tổng điểm PV, Số khách hàng, Số thành viên tiềm năng, Nguồn tiềm năng cần chuẩn bị (`1,3×`), Số lời mời/ngày, Số SĐT/ngày, Số cuộc gọi chất lượng/ngày*.
     - **Phễu 5 bước Tự điều chỉnh theo năng lực cá nhân:** Hỗ trợ 3 Preset chọn nhanh 1 chạm (*🟢 Chắc tay: 10 SĐT → 5 gọi chất lượng → 1 khách* | *🟡 Đang rèn: 15 SĐT → 7,5 gọi chất lượng → 1 khách* | *🟠 Thành viên mới: 20 SĐT → 8 gọi chất lượng → 1 khách*), cho phép tự kéo/nhập từng tỷ lệ (`Lời mời→SĐT`, `SĐT→Cuộc gọi chất lượng`, `Chất lượng→Chốt`) và gợi ý `Auto-Calibrate` theo kết quả tick thực tế sau 2 tuần.
     - Nút **"Chốt thành Kế hoạch Tháng & Tick tiến độ hằng ngày" (Goal Roll-Up Ladder theo `tree_path`):**
       - Chỉ khi bấm chốt chính thức (không bắn khi kéo thử), hệ thống lưu riêng số tiền thu nhập (tuân thủ S1) và **bật chỉ số cam kết (Số bộ, Tổng PV, % tiến độ Tuần/Ngày)** lên **Người bảo trợ trực tiếp**.
       - Nếu Người bảo trợ chưa có tài khoản hoặc không làm việc (> 30 ngày không hoạt động) → **tự động nhảy bậc** lên tuyến trên / **Leader nhánh** gần nhất đang hoạt động trên `tree_path`, cộng dồn liên tiếp lên đỉnh nhánh (`VA01089766`) để nắm toàn bộ tiến độ từng nhánh (`Cam kết vs Thực tế`).
       - Tích hợp **Cảnh báo Tụt nhịp Tuần (`Pace Alert`)** khi tiến độ thực tế chậm so với mốc tuần.
   - **Bảng vàng Top 10 & Chương trình Thưởng "Bộ cứu ngải" (Theo Bảng giá 8% thuế 10.03.2026):**
     - *Giao diện:* Mặc định hiển thị **Top 10** tháng dương lịch + nút **"Xem tất cả thành viên đang tham gia"**, hiển thị đủ: `Số bộ bán lẻ | Tổng điểm PV | 🎁 Số Bộ cứu ngải đạt được`.
     - *Cọc bắt buộc & Pha trộn:* Mọi đơn hợp lệ bắt buộc có cọc **`Xtra-Cal (10.70 PV) + Joint Support (20.90 PV) = 31.60 PV`**, được pha trộn đa dạng với `F1 (23.95 PV)`, `Herbalifeline (25.75 PV)`, `Lô Hội (24.95 PV)`, `Xơ hoạt hóa (22.95 PV)`, `Trà (19.95 PV)`, `Đạm PPP (17.95 PV)`.
     - *Mốc nhận 1 Bộ cứu ngải theo cấp bậc (cấu hình được trong Admin):*
       - **Bán lẻ 100% & Khách/TV `25% – 35%`:** Đạt **`>= 49.00 PV`** (mọi bộ pha trộn có cọc 31.60 PV + 1 món cộng hưởng, hoặc 2 Bộ đôi 63.20 PV) → `1 Bộ cứu ngải` (lấy từ **Kho Quà Sỉ Chung** đúng giá gốc để người bán/bảo trợ luôn có lãi dày).
       - **Thành viên `42%`:** Mỗi **`100 PV`** tích lũy tháng → `1 Bộ cứu ngải`.
       - **Giám sát viên `50%`:** Thang 3 mốc **`200 PV` (1 quà) → `350 PV` (2 quà) → Top 1–3 chung cuộc**.
     - *Quỹ Thi đua Đội nhóm (Mô hình Lai):* Quà Top 1–3 & mốc `100/200/350 PV` do **Quỹ Team** chi theo tỷ lệ **`50% GET Team / 30% Active Team / 20% World Team`** (tự quy đổi `70% / 30%` nếu thiếu Active Team).
7. **Tách lớp Công khai vs Nội bộ & Trải nghiệm Mobile Hai Chế độ (Q11 + Bổ sung):**
   - `/` giữ nguyên ngôn ngữ trung lập, tuân thủ `AGENTS.md`.
   - `/portal` là **PWA (cài như App lên màn hình chính)**, tích hợp **Công tắc 1 chạm `Chế độ Nhanh (Gọn nhẹ)` ↔ `Chế độ Đầy đủ (Chuyên sâu)`** (lưu theo tài khoản `ui_mode`, không gắn nhãn phân biệt tuổi tác):
     - **`Chế độ Nhanh (Gọn nhẹ)`:** Cỡ chữ lớn (`18px+`), nút bấm to (`>= 52px`), bố cục 1 cột chỉ hiện đúng **4 ô lớn** (*Trợ lý AI Trả lời Zalo*, *Tin nhắn Mẫu & Ảnh Combo*, *Khách cần hỏi thăm hôm nay*, *Link của tôi & Bảng vàng*), ẩn các bảng ma trận/cấu hình phức tạp nhưng vẫn giữ 100% sức mạnh AI & khóa Affiliate 90 ngày bên dưới.
     - **`Chế độ Đầy đủ (Chuyên sâu)`:** Mở trọn bộ công cụ phân tích KPI, Ma trận lãi, Phễu 5 bước, Deal Doctor, AI Roleplay, Live Call Copilot, Second Brain 4 ngăn, Học viện Online & Radar Leader.
   - Kèm **Onboarding 72 giờ đầu**, **Lịch nhắc chăm sóc tái mua Ngày 1–3–7–15–25**, **Bộ kiểm tra bài viết tuân thủ**, và **Radar Cấp bậc/VP + Điểm nghẽn đội nhóm** cho Leader.
8. **Bảo mật, Cô lập Dữ liệu Đa người dùng & Phân quyền Phân cấp (S1–S11, S13):**
   - *Cô lập tuyệt đối (Row-Level Ownership):* Mọi truy vấn khách hàng, Zalo Copilot, mục tiêu tài chính, affiliate leads, lịch sử AI đều khóa cứng theo `owner_member_id` lấy từ `HttpOnly Session` trên Server (chống sửa URL/ID xem trộm dữ liệu người khác).
   - *Ranh giới Tuyến trên, Leader & Khóa Cây Con Một Chiều (`tree_path` — S1, S2):*
     - **Khóa một chiều từ trên xuống (`tree_path LIKE currentUser.tree_path || '%'`):** Mọi tài khoản (Thành viên, Bảo trợ, Leader nhánh, bạn `VA01089766`, hay Bảo trợ tuyến trên của bạn) **chỉ xem được từ mình đổ xuống** — tuyệt đối không nhìn ngược lên tuyến trên và không nhìn ngang sang nhánh khác (Leader nhánh A chỉ thấy nhánh dưới A, không thấy số liệu của bạn hay nhánh B).
     - **Chỉ số được phép xem:** Ngay trong nhánh đổ xuống của mình, cũng chỉ thấy **chỉ số tổng hợp & tiến độ KPI** (số bộ, PV, cấp bậc, số lượng khách dưới dạng con số, % hoàn thành chăm sóc, tiến độ 72h) và duyệt thành viên thuộc nhánh đó. Tuyệt đối không thấy danh sách SĐT khách, mục tiêu cá nhân hay đoạn chat riêng — **trừ khi** thành viên chủ động bấm *"Nhờ Leader Cứu Ca"* hoặc *"Lưu Ca Đỉnh"*.
   - *Nhật ký Hỏi AI & Sổ tay riêng (S3, S6):* Mọi câu hỏi với Second Brain AI lưu vào bảng riêng `ai_conversations` (kèm tìm kiếm FTS5) theo từng tài khoản; thành viên có thêm ngăn **"Sổ tay riêng của tôi"** trong Second Brain (`owner_member_id = A`) mà người khác không thấy.
   - *Chống nhìn trộm & Quản trị sự cố (S4, S5):* Mặc định che 4 số giữa SĐT (`098****865`) trên danh sách (chỉ hiện khi bấm nút mở mắt); có nút **"Đăng xuất tất cả thiết bị"** (`token_version`), ghi `audit_logs`, và cơ chế Leader bàn giao lịch chăm sóc nếu thành viên nghỉ/bị khóa quá **60 ngày**.
   - *Chống nhảy nhánh & Khóa cây bất biến (S7):* Sau khi duyệt lớp 2 (`active`), `sponsor_code` và `tree_path` bị khóa cứng; chỉ Super Admin (`VA01089766`) mới có quyền điều chỉnh nếu có sai sót và bắt buộc ghi `audit_logs`.
   - *Xóa sạch Cache khi dùng chung thiết bị (S8):* Khi đăng xuất hoặc đổi tài khoản trên cùng 1 điện thoại/iPad, xóa sạch `localStorage`, `sessionStorage` và PWA Cache của người trước.
   - *Tách Cache AI & Giới hạn Quota (S9):* Không bao giờ dùng chung cache AI cho dữ liệu Zalo Copilot / khách hàng riêng; áp dụng giới hạn lượt AI/ngày theo từng `member_id` chống cào dữ liệu hoặc cháy API Key.
   - *Thu hồi quyền Leader & Giới hạn Ca Cứu hộ (S10):* Super Admin thu hồi quyền Leader tức thì (tăng `token_version`); ca bấm *"Nhờ Leader Cứu Ca"* chỉ hiển thị cho đúng Leader trực tiếp trên `tree_path` của thành viên đó và cho phép thành viên bấm *"Đóng chia sẻ"* sau khi xong.
   - *Nối lại cây khi Tuyến trên đăng ký sau Tuyến dưới (S11):* Khi một người bảo trợ được duyệt `active` sau tuyến dưới của họ, Server tự động chạy `Re-link Downlines` tìm toàn bộ thành viên có `sponsor_code` trùng mã người bảo trợ đó để cập nhật lại `tree_path` chuẩn xác cho cả nhánh con.
   - *Mã hóa trường nhạy cảm trong D1 (S13):* Dùng `DATA_ENCRYPTION_KEY` (Worker Secret, tách rời Database) mã hóa **AES-GCM** cho SĐT gốc (`phone_encrypted`) và ghi chú bệnh nền (`health_notes`) trước khi lưu xuống D1.
    - *Khôi phục mật khẩu cho thành viên quên mật khẩu:* Leader / Super Admin tạo được **Mã đặt lại mật khẩu 1 lần (hết hạn sau 15 phút)** gửi qua Zalo cho đúng thành viên nhánh mình khi họ quên mật khẩu (ghi `audit_logs`).
9. **Thư viện Tin nhắn Mở lời (Nóng / Ấm / Lạnh) & 30 Tình huống Xử lý Từ chối Chuẩn Eric Worre & Blair Singer:**
   - *Tin nhắn Mở lời 3 Thị trường (`market_temp`: `hot` | `warm` | `cold`):* Mẫu mở lời tách riêng cho **Thị trường Nóng**, **Thị trường Ấm**, và **Thị trường Lạnh**, kèm nút Copy 1 chạm tự điền tên.
   - *30 Tình huống Xử lý Từ chối Chuyên sâu Xương Khớp (`migrations/0003_objections_seed.sql`):* Chia 5 nhóm (*Giá cả [01–06]*, *Tác dụng phụ & Bệnh nền [07–13]*, *Niềm tin & So sánh [14–20]*, *Thời gian & Kiên trì [21–25]*, *Gia đình, Trì hoãn & Nóng/Lạnh [26–30]*), mỗi tình huống có đủ 3 lớp (*Tâm lý Blair Singer → Hướng dẫn Eric Worre → Câu trả lời mẫu*).
10. **2 Quy trình Bán hàng (Nóng/Ấm vs Lạnh/Online), Danh sách Khách 4 Thị trường & Giáo trình Đọc-Luyện Khớp Miệng:**
    - *Phân loại 4 Thị trường ngay trong `/portal/customers` (`market_source`):* **🔥 Nóng (`hot`)**, **🌤️ Ấm (`warm`)**, **❄️ Lạnh Offline (`cold_offline`)**, **🌐 Online (`online_affiliate` — tự gắn khi qua link `?ref=`)**; kèm 4 tự động hóa (*AI Zalo Copilot tự đổi chiến thuật theo nhãn*, *Lọc 1 chạm*, *Warming Tracker từ Lạnh→Ấm→Mua*, *Đo tỷ lệ chốt theo từng kênh*).
    - *Quy trình Bán hàng Nóng & Ấm (5 Bước):* Lọc 30 người → Tặng quà 0đ → Kỹ thuật **Mượn lực Tuyến trên / Zoom** → Chốt 2 lựa chọn + VAT → Xin lời giới thiệu Ngày 14–30.
    - *Quy trình Bán hàng Lạnh & Online (6 Bước):* Hook nội dung SEO/Video → Phản hồi 3 phút + Hỏi 2–3 câu → Xây niềm tin VAT/3 lớp → Gọi 10p/Zalo Copilot chốt → Chuỗi nuôi dưỡng 3–7–14 ngày (chống đã xem không trả lời) → Chăm 1-3-7-15-25 & chuyển hóa 25%.
    - *Giáo trình Đọc-Luyện Khớp Miệng 1-1 (`migrations/0004_consult_upsell_playbook.sql`):* Chia 7 bước Tư vấn 1-1 & Chốt Sale (có đủ *Câu hỏi tương tác*, *Xử lý từ chối TRƯỚC khi bị từ chối [Pre-empting]*, *Báo giá ~50k/ngày*, *Chốt 1 trong 2*) + **4 Kịch bản Upsell / Cross-sell** (*Bộ Đôi → Bộ 3 F1*, *Herbalifeline/Xơ/Lô Hội*, *Đạm PPP/Trà*, *Lên Thành viên 25% Ngày 25*) để thành viên cầm đọc thành tiếng, luyện trơn tru.
    - *Quy trình Tư vấn Online, Chăm sóc Offline vs Online & Remarketing (`migrations/0005_online_care_remarketing.sql`):*
      - **Tư vấn Online (3 bước):** Phản hồi 3 phút đầu + gửi quà trước → Xin chuyển từ chat sang gọi Zalo 10 phút → Gửi hóa đơn VAT mẫu & chốt từ xa.
      - **Chăm sóc Offline (5 mốc):** Khui hộp trực tiếp/tập mẫu 5p → Check-in Ngày 3 → Hẹn đo Tanita / CLB đi bộ Ngày 7 & 15 → Nhắc tái mua Ngày 25 & xin giới thiệu.
      - **Chăm sóc Online (5 mốc):** Video Call 5 phút khui hộp Ngày 1 → Check-in ảnh/tin nhắn Ngày 3, 7, 15 → Nhắc tái mua / lên thẻ 25% Ngày 25.
      - **Remarketing Khách đã tương tác nhưng chưa mua:** Chuỗi bám đuổi không gây phiền theo mốc **Ngày 3 → Ngày 7 → Ngày 14 → Ngày 30 (Ngủ Đông) → Ngày 60–85 (Mời Zoom trước khi hết khóa Affiliate 90 ngày)**.

---

## 2. Kiến trúc Hệ thống & Cơ sở dữ liệu (Cloudflare D1)

### 2.1. Phân chia Route
- `/` (Public): Landing page chăm sóc cơ xương khớp 3 lớp + script bắt `?ref=` Affiliate 90 ngày.
- `/portal` (Private PWA):
  - `/portal/login`, `/portal/register`
  - `/portal/onboarding` (Checklist 72h đầu)
  - `/portal/brain` (Kho tri thức Second Brain 4 ngăn + Sổ tay riêng + Nạp tài liệu)
  - `/portal/ai` (Second Brain Hỏi–Đáp + Zalo Copilot + Live Call Copilot + Nhật ký AI)
  - `/portal/customers` (Hồ sơ khách, tra cứu trùng SĐT, lịch nhắc 1-3-7-15-25)
  - `/portal/goals` (Máy tính KPI ngược 50 triệu/tháng)
  - `/portal/leaderboard` (Bảng vàng Top 10 & Quà tặng)
  - `/portal/scripts` (Tin nhắn mẫu Copy-Paste, Xử lý từ chối, Kho ảnh Combo, Bộ lọc tuân thủ)
  - `/portal/academy` (Quy trình Online: Từ khóa → Nội dung SEO/GEO → Chuyển đổi 1-1)
  - `/portal/admin` (Duyệt 2 lớp, duyệt doanh số, phân quyền Leader, Radar Cấp bậc/VP & Điểm nghẽn)
- `/api/*` (Cloudflare Worker Functions): Auth, Approvals, Affiliate Attribution, Customers, AI Endpoints, Orders/Leaderboard.

### 2.2. Thiết kế Bảng Dữ liệu (Cloudflare D1)
1. `members`: `id`, `full_name`, `phone`, `email`, `member_code` (unique), `sponsor_code`, `sponsor_name`, `tree_path` (Materialized Path khóa cây con một chiều), `discount_tier` (25/35/42/50), `role` (`member` | `sponsor` | `leader` | `super_admin`), `status` (`pending_sponsor` | `pending_leader` | `active` | `suspended`), `ui_mode` (`simple` | `pro`), `token_version`, `zalo_url`, `password_hash`, `created_at`.
2. `approval_logs`: `id`, `member_id`, `tier` (1 | 2), `approver_id`, `action` (`approved` | `rejected`), `note`, `created_at`.
3. `affiliate_attributions`: `id`, `visitor_token`, `soft_fingerprint`, `phone_hash`, `phone_masked`, `owner_member_id`, `locked_until` (90 ngày), `notified_d83`, `notified_d87`, `last_care_at`, `status` (`locked` | `converted` | `expired`), `created_at`.
4. `customers`: `id`, `owner_member_id`, `name`, `phone_hash`, `phone_masked`, `phone_encrypted` (AES-GCM), `market_source` (`hot` | `warm` | `cold_offline` | `online_affiliate`), `source_detail`, `joint_issue`, `health_notes`, `living_profile_json`, `lead_temp`, `tone_segment`, `stage`, `is_pre_launch_claim`, `claim_status`, `next_care_date`, `converted_until`, `created_at`.
5. `customer_interactions`: `id`, `customer_id`, `owner_member_id`, `channel` (`zalo` | `call` | `note`), `raw_input`, `ai_suggestion`, `compliance_flags`, `created_at`.
6. `orders_and_care`: `id`, `owner_member_id`, `customer_id`, `bundle_type`, `quantity`, `pv_total`, `has_core_pillar` (cọc `31.60 PV`), `order_code`, `proof_url`, `month_key`, `status` (`pending_leader` | `approved`), `care_steps_json`, `created_at`.
7. `second_brain_docs`: `id`, `owner_member_id` (NULL = kho chung hệ thống, `> 0` = sổ tay riêng), `pillar`, `title`, `content_md`, `source_type`, `version`, `is_active`, `is_locked_source`, `updated_at` (kèm `second_brain_fts` FTS5).
8. `ai_conversations`: `id`, `owner_member_id`, `question`, `answer_md`, `tier_used`, `created_at` (kèm `ai_conversations_fts` FTS5).
9. `knowledge_gaps`: `id`, `question`, `asked_by_member_id`, `ai_tier_used`, `feedback`, `status` (`open` | `resolved`), `created_at`.
10. `content_scripts`: `id`, `market_temp` (`hot` | `warm` | `cold` | `all`), `category` (`warmup` | `sales` | `objection` | `referral` | `seo_outline` | `consult_step` | `upsell` | `online_consult` | `care_offline` | `care_online` | `remarketing`), `title`, `body_text`, `updated_at`.
11. `leaderboard_rewards` & `campaign_settings`: `month_key`, quà Top 1–3, giá vốn Bộ cứu ngải, mốc PV (`49/100/200/350`), tỷ lệ Quỹ Team (`50/30/20`).
12. `monthly_goals`: `id`, `owner_member_id`, `month_key`, `target_income_hidden`, `target_bundles`, `target_pv`, `funnel_preset_json`, `daily_progress_json`, `is_committed`, `committed_at` (phục vụ Goal Roll-Up & Pace Alert).
13. `support_escalations`: `id`, `customer_id`, `owner_member_id`, `assigned_leader_id`, `status` (`open` | `resolved` | `closed_by_member`), `leader_reply`, `saved_as_winning_case`, `created_at`.
14. `weekly_insights`: `week_key`, `top_objections_json`, `top_closing_scripts_json`, `summary_md`, `created_at`.
15. `notifications`: `id`, `member_id`, `type`, `title`, `body`, `is_read`, `created_at`.
16. `audit_logs`: `id`, `actor_member_id`, `action`, `target_type`, `target_id`, `meta_json`, `created_at`.

---

## 3. Lộ trình Triển khai Từng Giai đoạn (Phased Roadmap)

### Giai đoạn 0 — Hạ tầng Cloudflare Worker + D1 + Auth Nền tảng *(Đã hoàn tất phần lõi)*
- [x] Chuyển cấu hình `wrangler.jsonc` sang Worker + Assets (`main: "src/worker.js"`, binding `DB` D1, Cron Trigger `0 1 * * *` lúc 08:00 sáng VN). *(Ảnh combo giai đoạn đầu phục vụ trực tiếp từ `website/assets/combos/`, chỉ bật R2 khi mở rộng upload bill lớn).*
- [x] Tạo `migrations/0001_init.sql`, `0002_seed.sql`, `0003_objections_seed.sql` (đủ bảng D1 + FTS5 + 16 seed tuyến dưới + bảng giá 10.03.2026 + 6 mẫu Nóng/Ấm/Lạnh + 30 tình huống xử lý từ chối).
- [x] Xây dựng Auth API (`/api/auth/register`, `/api/auth/login`, `/api/auth/logout`, `/api/auth/me`) với session cookie `HttpOnly; Secure; SameSite=Lax` + `token_version` + `tree_path`.
- [ ] Bổ sung 4 bảng còn lại (`monthly_goals`, `campaign_settings`, `support_escalations`, `weekly_insights`) + cột `phone_encrypted` / `has_core_pillar` và hàm mã hóa AES-GCM (S13) + cấp mã đặt lại mật khẩu 1 lần.

### Giai đoạn 1 — Cổng Đăng ký 2 Lớp, PWA & Affiliate 90 Ngày
- [ ] Giao diện `/portal/register`, `/portal/login`, khung `/portal` PWA (`manifest.webmanifest`, icon, giữ phiên đăng nhập) kèm **Công tắc 1 chạm `Chế độ Nhanh (Gọn nhẹ)` ↔ `Chế độ Đầy đủ (Chuyên sâu)`**.
- [ ] Luồng duyệt 2 lớp (`/api/approvals/*`): Hỗ trợ **Link Mời có chữ ký HMAC** (Auto-Pass Lớp 1), đối chiếu cây gốc BizWorks (nhãn 🟢/🟡/🔴), chống vòng lặp & chiếm mã, `Scoped Approval` theo `tree_path`, `Re-link Downlines`, thông báo Email/Telegram webhook + nút copy tin nhắn báo Zalo.
- [ ] Nâng cấp trang công khai `/` (`website/script.js` + Worker): Cấp `visitor_token` (`HttpOnly Cookie` 90 ngày) + `Soft Fingerprint` 24h ngay khi bấm `?ref=`, định tuyến nút Zalo sang Zalo riêng của thành viên, đồng bộ `POST /api/affiliate/track` lên D1 để khóa theo `phone_hash` 90 ngày.
- [ ] Cron Job 08:00 sáng quét mốc ngày 83, ngày 87 & ngày 90 + chuông thông báo trên Portal + công cụ **"Tra cứu trùng SĐT khách"** và huy hiệu đếm ngược màu trong `/portal/customers`.

### Giai đoạn 2 — Máy tính KPI 50+ Triệu (Tháng/Tuần/Ngày), Bảng vàng Top 10, Kịch bản & Kho Ảnh
- [ ] **Máy tính Mục tiêu Tài chính & Bảng Tra Cứu Lãi 1 Chạm (`/portal/goals`):** Tích hợp **Ma trận Lãi & PV tương tác** (bấm chọn Bộ Đôi / Bộ 3 / Pha trộn tự do + chọn cấp 50/42/35/25% để xem ngay lãi bán lẻ và lãi sỉ qua từng cấp trước & sau thuế TNCN 5%); hỗ trợ mục tiêu > 50 triệu/tháng, 4 chế độ (hoặc kéo tỷ trọng % 3 nguồn: 100% Bán lẻ / Lẻ+Sỉ / Hệ thống 50%+5% RO / Kết hợp Tổng lực cả 3 nguồn), trừ khách cũ tái mua, **Phễu 5 bước tự điều chỉnh (3 Preset 10/15/20 SĐT → 1 khách + Cuộc gọi chất lượng + `Auto-Calibrate`)**, xuất **Kế hoạch Tháng → Tuần → Ngày**, nút **Chốt Kế hoạch Tháng (Goal Roll-Up tự nhảy bậc `tree_path` + ẩn số tiền + Pace Alert)**.
- [ ] **Bảng vàng Thi đua Top 10 & Quà Bộ cứu ngải (`/portal/leaderboard`):** Khai báo doanh số (bắt buộc cọc `31.60 PV`, hỗ trợ pha trộn `F1/Herbalifeline/Lô Hội/Xơ/Trà/Đạm PPP`), Leader duyệt 1 chạm, mặc định hiện Top 10 + nút xem toàn bộ thành viên, thống kê `Số bộ bán lẻ | Tổng PV | 🎁 Quà Bộ cứu ngải` theo mốc `49 / 100 / 200 / 350 PV` & cấu hình **Quỹ Team 50/30/20**.
- [ ] **Thư viện Tin nhắn Mở lời (Nóng / Ấm / Lạnh), 30 Tình huống Từ chối, Quy trình 1-1 & Ảnh Combo (`/portal/scripts` & `/portal/academy`):** Hệ thống tin nhắn 3 thị trường (`hot`/`warm`/`cold`) + **30 tình huống xử lý từ chối Eric Worre & Blair Singer** (`0003`) + **7 Bước Tư vấn 1-1 & 4 Kịch bản Upsell** (`0004`) + **Tư vấn Online, Chăm sóc Offline/Online & Remarketing 3–7–14–30–60/85** (`0005`) + Kho ảnh combo (`website/assets/combos/`) + **Bộ lọc Tuân thủ**.

### Giai đoạn 3 — Second Brain AI (3 Tầng), Zalo Copilot & Nhắc Chăm Sóc 1-3-7-15-25
- [ ] **Kho tri thức Second Brain 4 ngăn (`/portal/brain` & `/portal/ai`):** Thành viên duyệt/lấy tài liệu theo 4 ngăn; Leader nạp/cập nhật bài mới qua Text, Upload file hoặc Voice-to-Second-Brain kèm `version` + `is_active`.
- [ ] **AI Tháp ưu tiên 3 tầng:** Khóa cứng Tầng 1 (`Project_Xuong_Khop.md` + Từ cấm) → Tìm kiếm FTS5 Tầng 2 (`[Theo giáo trình nội bộ]`) → Tổng hợp Tầng 3 (`[Kiến thức bổ trợ]`) + Vòng lặp **Knowledge Gap Radar** + nút 👍/👎.
- [ ] **Zalo Copilot (4 lớp WOW + Bộ nhớ 2 lớp + 5 Mảnh ghép Thực chiến):** Nhận diện khách 1 giây (Auto-Detect tên/SĐT khi dán), nén **Thẻ Chân Dung Sống 6 trường**, hiện **Thẻ Nhắc Nhớ 5 giây**, hỗ trợ **đọc ảnh chụp & tin nhắn thoại Zalo**, **Nhiệt kế Chốt Đơn**, quy đổi giá theo ngày, chọn giọng văn 3 tệp, **Deal Doctor**, nút **Đánh thức Khách Ngủ Đông**, nút **Lưu Ca Đỉnh**, nút **Nhờ Leader Cứu Ca Khó** và nút **Xuất sao lưu Second Brain**.
- [ ] **Lịch nhắc tái chăm sóc (1–3–7–15–25)** + **Checklist Onboarding 72 giờ đầu** cho thành viên mới.

### Giai đoạn 4 — Live Call Copilot, AI Roleplay, Học viện Online & Radar Leader
- [ ] **Live Call Copilot:** Thu âm micro loa ngoài (Web Audio + Streaming STT/Gemini) + thẻ gợi ý trả lời realtime + nút tình huống nhanh cho người dùng 1 điện thoại.
- [ ] **Phòng Tập Thực Chiến (AI Roleplay) & Bản tin Giải phẫu Tuần:** Giả lập khách hàng ảo chấm điểm 1-1 cho thành viên mới + Cron cuối tuần tổng hợp Top câu từ chối/mẫu câu chốt gửi Leader.
- [ ] **Học viện Nội dung SEO/GEO Lên Top (`/portal/academy`):** Hướng dẫn thành viên tìm từ khóa xương khớp tăng trưởng cao, viết kịch bản/bài đăng chuẩn SEO & AI Search + nút kiểm tra tuân thủ bài viết trước khi đăng.
- [ ] **Radar Leader (`/portal/admin`):** Bảng theo dõi tuyến dưới sắp lên cấp (35% → 42% → 50%), cảnh báo GSV thiếu điểm VP, biểu đồ điểm nghẽn đội nhóm, và nút **Import/Cập nhật cây BizWorks (CSV/JSON)**.

---

## 4. Kiểm thử & Nghiệm thu Bắt buộc
- Bổ sung unit test trong `tests/` cho:
  1. Công thức tính ngược KPI mục tiêu 50+ triệu (4 chế độ + Phễu 5 bước + Ma trận lãi 50/42/35/25%) khớp `Project_Xuong_Khop.md` & Bảng giá `10.03.2026`.
  2. Logic khóa Affiliate 90 ngày (First-Click Lock & hết hạn sau 90 ngày) + `converted` 180 ngày.
  3. Logic chuyển trạng thái duyệt 2 lớp (`pending_sponsor` → `pending_leader` → `active`) + `tree_path` một chiều + `Re-link Downlines`.
  4. Bộ lọc tuân thủ ngôn ngữ y tế & giá niêm yết + mã hóa AES-GCM (S13) + tính Quà Bộ cứu ngải (`>= 49 / 100 / 200 / 350 PV` có cọc `31.60 PV`).
  5. Chế độ giao diện 2 lớp (`Chế độ Nhanh` ↔ `Chế độ Đầy đủ`) và phân quyền nhánh con `tree_path` (không lộ dữ liệu tuyến trên/nhánh ngang).
- Mọi giai đoạn đều phải chạy `npm run check` đạt **100% PASS** trước khi nghiệm thu và đồng bộ GitHub.
