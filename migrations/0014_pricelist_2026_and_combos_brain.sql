-- Migration 0014: Nạp Bảng giá Herbalife Việt Nam 8% thuế (từ 10.03.2026) & Thiết kế 6 Combo Phối Hợp Xương Khớp vào Bộ Não AI

INSERT OR IGNORE INTO second_brain_docs (id, owner_member_id, pillar, title, content_md, source_type, version, is_active, is_locked_source) VALUES (1114, NULL, 'nutrition', 'Bảng giá Herbalife Việt Nam 8% Thuế (từ 10.03.2026) — Đầy đủ PV & 4 Mức Chiết Khấu', '### Bảng giá chính thức (áp dụng 8% thuế từ 10.03.2026 — Đơn vị: nghìn đồng)

#### 1. Kiểm soát cân nặng
| Sản phẩm | PV | Giá bán lẻ | CK 25% | CK 35% | CK 42% | CK 50% |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| F1 (Hỗn hợp Dinh dưỡng) | 23.95 | 1.178,28 | 922,66 | 820,42 | 748,84 | 667,05 |
| Protein (PPP) | 17.95 | 913,68 | 711,55 | 630,69 | 574,10 | 509,41 |
| Trà Thảo Mộc | 19.95 | 860,76 | 670,18 | 593,94 | 540,58 | 479,60 |
| Prolessa Duo 74,2g | 21.70 | 1.041,12 | 823,64 | 736,64 | 675,75 | 606,15 |
| Prolessa Duo 318g | 65.20 | 3.129,84 | 2.475,96 | 2.214,41 | 2.031,33 | 1.822,09 |
| Cell A (Cell Activator) | 21.95 | 954,72 | 743,55 | 659,08 | 599,95 | 532,38 |
| Cell U (Cell-U-Loss) | 15.75 | 714,96 | 556,77 | 493,49 | 449,20 | 398,58 |

#### 2. Tăng cường đề kháng
| Sản phẩm | PV | Giá bán lẻ | CK 25% | CK 35% | CK 42% | CK 50% |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| Vitamin (Hỗn hợp Vitamin) | 10.00 | 474,12 | 369,41 | 327,53 | 298,21 | 264,71 |
| Immulift | 27.25 | 1.286,28 | 1.001,79 | 887,99 | 808,33 | 717,30 |

#### 3. Hệ Tiêu Hóa
| Sản phẩm | PV | Giá bán lẻ | CK 25% | CK 35% | CK 42% | CK 50% |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| Lô Hội Thảo Mộc | 24.95 | 1.156,68 | 900,81 | 798,47 | 726,82 | 644,94 |
| Xơ Hoạt Hóa | 22.95 | 1.092,96 | 851,15 | 754,43 | 686,73 | 609,35 |
| Probiotic | 20.45 | 961,20 | 748,52 | 663,45 | 603,90 | 535,84 |

#### 4. Tim mạch & Tuần hoàn
| Sản phẩm | PV | Giá bán lẻ | CK 25% | CK 35% | CK 42% | CK 50% |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| Nitework (Niteworks) | 48.75 | 2.255,04 | 1.756,11 | 1.556,54 | 1.416,84 | 1.257,18 |
| Herbalifeline (Omega-3) | 25.75 | 1.099,44 | 856,13 | 758,80 | 690,67 | 612,81 |

#### 5. Xương khớp (Trụ cột)
| Sản phẩm | PV | Giá bán lẻ | CK 25% | CK 35% | CK 42% | CK 50% |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| Xtra-cal (Canxi) | 10.70 | 549,72 | 427,94 | 379,23 | 345,13 | 306,16 |
| Joint Support Advanced | 20.90 | 959,04 | 746,86 | 661,99 | 602,58 | 534,69 |

#### 6. Mắt, Vận động, Giấc ngủ & Nam giới
| Nhóm | Sản phẩm | PV | Giá bán lẻ | CK 25% | CK 35% | CK 42% | CK 50% |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| Mắt | Ocular | 17.20 | 799,20 | 622,43 | 551,72 | 502,22 | 445,66 |
| Vận động | Rebuild Strength | 54.75 | 2.430,00 | 1.892,40 | 1.677,36 | 1.526,84 | 1.354,80 |
| Vận động | F1 Sport | 41.60 | 1.858,68 | 1.447,38 | 1.282,87 | 1.167,70 | 1.036,09 |
| Vận động | Hydrat | 26.20 | 1.170,72 | 925,96 | 828,06 | 759,53 | 681,20 |
| Vận động | NRG | 14.75 | 675,00 | 525,60 | 465,84 | 424,00 | 376,19 |
| Ngủ ngon & thư giãn | Trà Tâm An | 19.80 | 980,64 | 775,73 | 693,76 | 636,38 | 570,81 |
| TP BVSK Nam giới | Prelox Blue | 34.65 | 1.731,24 | 1.369,25 | 1.224,46 | 1.123,10 | 1.007,27 |

#### 7. Da và Tóc (16 sản phẩm)
| Sản phẩm | PV | Giá bán lẻ | CK 25% | CK 35% | CK 42% | CK 50% |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| Beauty Powder 8% | 43.55 | 2.302,56 | 1.793,09 | 1.589,30 | 1.446,64 | 1.283,61 |
| Mặt nạ giữ ẩm | 12.45 | 579,96 | 458,72 | 410,22 | 376,28 | 337,48 |
| Mặt nạ sáng da | 13.10 | 610,20 | 482,82 | 431,87 | 396,20 | 355,44 |
| Mặt nạ săn chắc | 19.30 | 898,56 | 710,62 | 635,45 | 582,83 | 522,69 |
| Sữa rửa mặt | 16.75 | 711,72 | 554,28 | 491,31 | 447,22 | 396,84 |
| Toner 50 ml | 12.70 | 549,72 | 427,94 | 379,23 | 345,13 | 306,16 |
| Toner 150 ml | 32.30 | 1.404,00 | 1.093,39 | 969,15 | 882,18 | 782,79 |
| Dưỡng ẩm số 5 | 28.40 | 1.204,20 | 937,79 | 831,22 | 756,63 | 671,37 |
| Serum số 3 | 37.70 | 1.618,92 | 1.260,86 | 1.117,63 | 1.017,37 | 902,79 |
| Mắt số 4 | 26.35 | 1.116,72 | 869,64 | 770,81 | 701,63 | 622,56 |
| Tẩy da chết | 13.10 | 592,92 | 461,60 | 409,07 | 372,30 | 330,27 |
| Mặt nạ đất sét | 14.20 | 648,00 | 504,62 | 447,27 | 407,13 | 361,25 |
| Bộ da cơ bản | 86.25 | 3.669,84 | 2.857,79 | 2.532,98 | 2.305,60 | 2.045,75 |
| Bộ da nâng cao | 176.65 | 7.522,20 | 5.857,93 | 5.192,22 | 4.726,23 | 4.193,66 |
| Bộ da Tối ưu | 203.95 | 8.763,12 | 6.824,15 | 6.048,56 | 5.505,65 | 4.885,18 |
| Dầu gội/xả | 8.30 | 339,12 | 264,29 | 234,36 | 213,41 | 189,47 |

*(Lưu ý: Mọi giao dịch phải tuân thủ đúng giá niêm yết chính hãng, sản phẩm là thực phẩm bảo vệ sức khỏe / dinh dưỡng bổ sung, không phải thuốc.)*', 'text', 1, 1, 1);

INSERT OR IGNORE INTO second_brain_docs (id, owner_member_id, pillar, title, content_md, source_type, version, is_active, is_locked_source) VALUES (1115, NULL, 'consultation', 'Thiết kế 6 Combo Phối Hợp Xương Khớp (Tư duy 3 Lớp & Đạt mốc Quà 49 PV)', '### 1. Tư duy phối hợp sản phẩm quanh Bộ Đôi Xương Khớp

Bộ đôi **Xtra-Cal (10,70 PV)** + **Joint Support (20,90 PV)** = **31,60 PV** là trụ cột nuôi xương và sụn khớp. Tuy nhiên, để khách cảm nhận rõ sự thoải mái khi vận động và đồng thời đạt mốc **>= 49 PV/đơn** (nhận ngay quà tặng 1 bộ Cứu ngải), nên ghép thêm 1–2 sản phẩm hỗ trợ theo đúng 4 nhóm nhu cầu thực tế:
1. **Nuôi khối cơ nâng đỡ khớp:** `F1`, `Protein (PPP)`, `Rebuild Strength`, `F1 Sport`.
2. **Hỗ trợ tuần hoàn & êm ái quanh khớp:** `Herbalifeline (Omega-3)`, `Niteworks`.
3. **Tối ưu hấp thu tiêu hóa & chuyển hóa:** `Lô Hội Thảo Mộc`, `Cell A`, `Xơ Hoạt Hóa`, `Vitamin`.
4. **Giảm tải cân nặng lên khớp gối & thư giãn:** `Trà Thảo Mộc`, `Trà Tâm An`, `Beauty Powder 8%` (bổ sung collagen cho mô liên kết).

---

### 2. Bảng 6 Combo Thiết Kế Sẵn (Theo bảng giá 10.03.2026)

| Tên Combo | Thành phần | Tổng PV | Giá lẻ (đ) | Giá CK 50% (đ) | Lãi bán lẻ 50% (đ) | Quà Cứu ngải |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| **Combo 1: Trụ Cột Cơ Bản** | Xtra-Cal + Joint Support | **31,60** | 1.508.760 | 840.850 | 667.910 | Chưa đủ 49 PV |
| **Combo 2: Cơ Xương Khớp 3 Lớp (Chuẩn)** | Xtra-Cal + Joint Support + **F1** | **55,55** | 2.687.040 | 1.507.900 | 1.179.140 | **Đạt >= 49 PV** |
| **Combo 3: Êm Ái Tuần Hoàn** | Xtra-Cal + Joint Support + **Herbalifeline** | **57,35** | 2.608.200 | 1.453.660 | 1.154.540 | **Đạt >= 49 PV** |
| **Combo 4: Hấp Thu Tối Đa** | Xtra-Cal + Joint Support + **Lô Hội** | **56,55** | 2.665.440 | 1.485.790 | 1.179.650 | **Đạt >= 49 PV** |
| **Combo 5: Giảm Tải Khớp Gối** | Xtra-Cal + Joint Support + **F1 + Trà** | **75,50** | 3.547.800 | 1.987.500 | 1.560.300 | **Đạt >= 49 PV** |
| **Combo 6A: Dây Chằng & Da (Nữ 35+)** | Xtra-Cal + Joint Support + **Beauty Powder** | **75,15** | 3.811.320 | 2.124.460 | 1.686.860 | **Đạt >= 49 PV** |
| **Combo 6B: Phục Hồi Vận Động** | Xtra-Cal + Joint Support + **Rebuild Strength** | **86,35** | 3.938.760 | 2.195.650 | 1.743.110 | **Đạt >= 49 PV** |

---

### 3. Gợi ý chọn nhanh theo từng chân dung khách hàng
* **Người lớn tuổi ăn kém, thiếu đạm, chân tay yếu:** Chọn **Combo 2** (có thể thêm `PPP` +17,95 PV nếu thiếu cơ nhiều).
* **Người trung niên/cao tuổi cứng khớp buổi sáng, hay mỏi khi đổi thời tiết:** Chọn **Combo 3** (nếu ngủ kém, ghép thêm `Trà Tâm An` +19,80 PV).
* **Người hay đầy bụng, táo bón, uống canxi khó hấp thu:** Chọn **Combo 4** (hoặc thay Lô Hội bằng `Cell A` 21,95 PV).
* **Người thừa cân, đau mỏi gối khi leo cầu thang:** Chọn **Combo 5** để kiểm soát cân nặng song song với bảo vệ sụn khớp.
* **Phụ nữ 35–55 tuổi muốn khỏe khớp kết hợp đàn hồi mô liên kết & da:** Chọn **Combo 6A**.
* **Người tập gym, chạy bộ, lao động nặng:** Chọn **Combo 6B** (hoặc thay Rebuild bằng `F1 Sport` 41,60 PV).', 'text', 1, 1, 1);
