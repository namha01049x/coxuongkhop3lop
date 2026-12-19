-- Migration 0015: Cập nhật bài Thiết kế Combo Xương Khớp (id=1115) bổ sung Đạm trắng PPP (Personalized Protein Powder)

UPDATE second_brain_docs
SET
  title = 'Thiết kế 7 Combo Phối Hợp Xương Khớp (Có Đạm Trắng PPP & Đạt mốc Quà 49 PV)',
  content_md = '### 1. Tư duy phối hợp sản phẩm quanh Bộ Đôi Xương Khớp

Bộ đôi **Xtra-Cal (10,70 PV)** + **Joint Support (20,90 PV)** = **31,60 PV** là trụ cột nuôi xương và sụn khớp. Tuy nhiên, để khách cảm nhận rõ sự thoải mái khi vận động **và** đồng thời vượt mốc **>= 49 PV/đơn** (nhận ngay quà tặng 1 bộ Cứu ngải), nên ghép thêm 1–2 sản phẩm hỗ trợ theo đúng 4 nhóm nhu cầu thực tế:
1. **Nuôi khối cơ nâng đỡ khớp (Lớp 1):** `Đạm trắng PPP` (`17,95 PV`), `F1` (`23,95 PV`), `Rebuild Strength` (`54,75 PV`), `F1 Sport` (`41,60 PV`). *(Đặc biệt người lớn tuổi ăn ít thịt cá rất cần **Đạm trắng PPP** để giữ khối cơ bám quanh khớp).*
2. **Hỗ trợ tuần hoàn & êm ái quanh khớp (Lớp 3):** `Herbalifeline Omega-3` (`25,75 PV`), `Niteworks` (`48,75 PV`).
3. **Tối ưu hấp thu tiêu hóa & chuyển hóa:** `Lô Hội Thảo Mộc` (`24,95 PV`), `Cell A` (`21,95 PV`), `Xơ Hoạt Hóa` (`22,95 PV`), `Vitamin` (`10,00 PV`).
4. **Giảm tải cân nặng lên khớp gối & mô liên kết:** `Trà Thảo Mộc` (`19,95 PV`), `Trà Tâm An` (`19,80 PV`), `Beauty Powder 8%` (`43,55 PV`).

---

### 2. Bảng 7 Combo Thiết Kế Sẵn (Chuẩn Bảng giá 10.03.2026)

| Tên Combo | Thành phần | Tổng PV | Giá lẻ (đ) | Giá CK 50% (đ) | Lãi bán lẻ 50% (đ) | Quà Cứu ngải |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| **Combo 1: Trụ Cột Cơ Bản** | Xtra-Cal + Joint Support | **31,60** | 1.508.760 | 840.850 | 667.910 | Chưa đủ 49 PV |
| **Combo 2A: Xương Khớp + Đạm Trắng (Tiết kiệm)** | Xtra-Cal + Joint Support + **Đạm trắng PPP** | **49,55** | 2.422.440 | 1.350.260 | 1.072.180 | **Vừa đạt >= 49 PV** |
| **Combo 2B: Cơ Xương Khớp 3 Lớp (Chuẩn)** | Xtra-Cal + Joint Support + **F1** | **55,55** | 2.687.040 | 1.507.900 | 1.179.140 | **Đạt >= 49 PV** |
| **Combo 2C: Cơ Khớp Toàn Diện (F1 + Đạm Trắng)** | Xtra-Cal + Joint Support + **F1 + Đạm trắng PPP** | **73,50** | 3.600.720 | 2.017.310 | 1.583.410 | **Đạt >= 49 PV** |
| **Combo 3: Êm Ái Tuần Hoàn** | Xtra-Cal + Joint Support + **Herbalifeline** | **57,35** | 2.608.200 | 1.453.660 | 1.154.540 | **Đạt >= 49 PV** |
| **Combo 4: Hấp Thu Tối Đa** | Xtra-Cal + Joint Support + **Lô Hội** | **56,55** | 2.665.440 | 1.485.790 | 1.179.650 | **Đạt >= 49 PV** |
| **Combo 5: Giảm Tải Khớp Gối** | Xtra-Cal + Joint Support + **F1 + Trà (+ PPP)** | **75,50** | 3.547.800 | 1.987.500 | 1.560.300 | **Đạt >= 49 PV** |
| **Combo 6A: Dây Chằng & Da (Nữ 35+)** | Xtra-Cal + Joint Support + **Beauty Powder** | **75,15** | 3.811.320 | 2.124.460 | 1.686.860 | **Đạt >= 49 PV** |
| **Combo 6B: Phục Hồi Vận Động** | Xtra-Cal + Joint Support + **Rebuild Strength** | **86,35** | 3.938.760 | 2.195.650 | 1.743.110 | **Đạt >= 49 PV** |

---

### 3. Gợi ý chọn nhanh theo từng chân dung khách hàng
* **Khách muốn gọn nhẹ, chi phí vừa phải nhưng vẫn đủ 49 PV nhận quà Cứu ngải:** Chọn **Combo 2A** (`Xtra-Cal + Joint Support + Đạm trắng PPP = 49,55 PV`).
* **Người lớn tuổi ăn kém, yếu cơ, thiếu đạm rõ rệt:** Chọn **Combo 2C** (`F1 + Đạm trắng PPP + Xtra-Cal + Joint Support = 73,50 PV`) để nuôi đủ khối cơ nâng đỡ khớp.
* **Trung niên/cao tuổi cứng khớp buổi sáng, hay mỏi khi đổi thời tiết:** Chọn **Combo 3** (nếu ngủ kém, ghép thêm `Trà Tâm An` +19,80 PV).
* **Người hay đầy bụng, táo bón, uống canxi khó hấp thu:** Chọn **Combo 4** (hoặc thay Lô Hội bằng `Cell A` 21,95 PV).
* **Người thừa cân, đau mỏi gối khi leo cầu thang:** Chọn **Combo 5** (ghép thêm `Đạm trắng PPP` lên `93,45 PV` để giữ cơ khi kiểm soát cân nặng).
* **Phụ nữ 35–55 tuổi cần đàn hồi dây chằng & da:** Chọn **Combo 6A**; người tập gym/chạy bộ/lao động nặng: **Combo 6B**.',
  version = version + 1,
  updated_at = datetime('now')
WHERE id = 1115;
