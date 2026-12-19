// Nguồn sự thật duy nhất (Single Source of Truth) cho Bảng giá 8% thuế 10.03.2026 & Project_Xuong_Khop.md

export const PRODUCTS = {
  xtra_cal: { id: 'xtra_cal', name: 'Xtra-Cal (Canxi)', pv: 10.7, retail: 549720, p25: 427940, p35: 379230, p42: 345130, p50: 306160 },
  joint_support: { id: 'joint_support', name: 'Joint Support Advanced', pv: 20.9, retail: 959040, p25: 746860, p35: 661990, p42: 602580, p50: 534690 },
  f1: { id: 'f1', name: 'Hỗn hợp Dinh dưỡng F1', pv: 23.95, retail: 1178280, p25: 922660, p35: 820420, p42: 748840, p50: 667050 },
  herbalifeline: { id: 'herbalifeline', name: 'Herbalifeline Omega-3', pv: 25.75, retail: 1099440, p25: 856130, p35: 758800, p42: 690670, p50: 612810 },
  aloe: { id: 'aloe', name: 'Nước Lô Hội Thảo Mộc', pv: 24.95, retail: 1156680, p25: 900810, p35: 798470, p42: 726820, p50: 644940 },
  fiber: { id: 'fiber', name: 'Xơ Hoạt Hóa', pv: 22.95, retail: 1092960, p25: 851150, p35: 754430, p42: 686730, p50: 609350 },
  tea: { id: 'tea', name: 'Trà Thảo Mộc Cô Đặc', pv: 19.95, retail: 860760, p25: 670180, p35: 593940, p42: 540580, p50: 479600 },
  ppp: { id: 'ppp', name: 'Bột Protein PPP', pv: 17.95, retail: 913680, p25: 711550, p35: 630690, p42: 574100, p50: 509410 },
};

// Hoa hồng Lãnh đạo 5% RO + 2% PB (GET Team) trên 1 Bộ đôi (sau thuế TNCN 5%) từ Project_Xuong_Khop.md
export const DUO_RO_5_AFTER_TAX = 63450.5;
export const DUO_GET_PB_2_AFTER_TAX = 25380.2;

export const FUNNEL_PRESETS = {
  leader_10: { label: 'Chắc tay / Leader (10 SĐT → 1 khách)', inviteToPhone: 0.3, phoneToQuality: 0.5, qualityToClose: 0.2 },
  mid_15: { label: 'Đang rèn (15 SĐT → 1 khách)', inviteToPhone: 0.25, phoneToQuality: 0.5, qualityToClose: 1 / 7.5 },
  newbie_20: { label: 'Thành viên mới (20 SĐT → 1 khách)', inviteToPhone: 0.2, phoneToQuality: 0.4, qualityToClose: 0.125 },
};

/**
 * Tính Ma trận Lãi & Điểm PV cho bất kỳ bộ sản phẩm nào (bắt buộc có Cọc Xtra-Cal + Joint Support).
 * @param {string[]} addonIds
 */
export function computeCrossTierMatrix(addonIds = []) {
  const uniqueAddons = Array.from(new Set(addonIds)).filter((id) => id !== 'xtra_cal' && id !== 'joint_support' && PRODUCTS[id]);
  const items = [PRODUCTS.xtra_cal, PRODUCTS.joint_support, ...uniqueAddons.map((id) => PRODUCTS[id])];

  const sum = (key) => items.reduce((acc, p) => acc + p[key], 0);
  const pv = Number(sum('pv').toFixed(2));
  const retail = sum('retail');
  const p25 = sum('p25');
  const p35 = sum('p35');
  const p42 = sum('p42');
  const p50 = sum('p50');

  const net = (gross) => Math.round(gross * 0.95 * 10) / 10;

  return {
    items: items.map((i) => i.name),
    pv,
    prices: { retail, p25, p35, p42, p50 },
    qualifies_49pv_gift: pv >= 49,
    matrix: {
      tier50: {
        cost: p50,
        retail_profit: retail - p50,
        via_25_gross: p25 - p50,
        via_25_net: net(p25 - p50),
        via_35_gross: p35 - p50,
        via_35_net: net(p35 - p50),
        via_42_gross: p42 - p50,
        via_42_net: net(p42 - p50),
      },
      tier42: {
        cost: p42,
        retail_profit: retail - p42,
        via_25_gross: p25 - p42,
        via_25_net: net(p25 - p42),
        via_35_gross: p35 - p42,
        via_35_net: net(p35 - p42),
      },
      tier35: {
        cost: p35,
        retail_profit: retail - p35,
        via_25_gross: p25 - p35,
        via_25_net: net(p25 - p35),
      },
      tier25: {
        cost: p25,
        retail_profit: retail - p25,
      },
    },
  };
}

function computeBundleWholesale(matrix, tier, wholesaleTeam = {}) {
  const t = Number(tier || 50);
  if (t < 35) return 0;

  const team = wholesaleTeam || {};
  const c25 = Math.max(0, Number(team.count25) || 0);
  const c35 = Math.max(0, Number(team.count35) || 0);
  const c42 = Math.max(0, Number(team.count42) || 0);

  if (t < 42) {
    return matrix.tier35.via_25_net;
  }
  if (t < 50) {
    const total = c25 + c35;
    if (total <= 0) return matrix.tier42.via_25_net;
    return Math.round((c25 * matrix.tier42.via_25_net + c35 * matrix.tier42.via_35_net) / total);
  }
  const total = c25 + c35 + c42;
  if (total <= 0) return matrix.tier50.via_25_net;
  return Math.round((c25 * matrix.tier50.via_25_net + c35 * matrix.tier50.via_35_net + c42 * matrix.tier50.via_42_net) / total);
}

/**
 * Đếm số người tuyến dưới hưởng Chênh sỉ qua n tầng theo đúng luật Herbalife:
 * - Cắt nhánh nếu có người trung gian (hoặc chính thành viên đó) đạt cấp >= userTier (ví dụ đã lên GSV 50%).
 * - Tính theo mức chiết khấu cao nhất trên đường dẫn từ bạn xuống thành viên đó (tránh tính trùng khi F1 ở 35%/42% đứng chắn).
 */
export function computeEffectiveWholesaleTeam(userTreePath, userTier, downlines = []) {
  const result = { count25: 0, count35: 0, count42: 0 };
  const myTier = Number(userTier || 50);
  if (myTier < 35 || !userTreePath) return result;

  const tierByCode = new Map();
  for (const d of downlines || []) {
    if (d.status && d.status !== 'active') continue;
    const parts = String(d.tree_path || '').split('/').filter(Boolean);
    const code = parts[parts.length - 1];
    if (code) tierByCode.set(code, Number(d.discount_tier || 25));
  }

  const baseParts = String(userTreePath).split('/').filter(Boolean);
  for (const d of downlines || []) {
    if (d.status && d.status !== 'active') continue;
    const path = String(d.tree_path || '');
    if (!path.startsWith(userTreePath) || path === userTreePath) continue;

    const relParts = path.split('/').filter(Boolean).slice(baseParts.length);
    if (!relParts.length) continue;

    let blocked = false;
    let effectiveTier = 25;
    for (let i = 0; i < relParts.length; i++) {
      const segTier = i === relParts.length - 1
        ? Number(d.discount_tier || 25)
        : (tierByCode.get(relParts[i]) ?? 25);
      if (segTier >= myTier) {
        blocked = true;
        break;
      }
      if (segTier > effectiveTier) effectiveTier = segTier;
    }
    if (blocked) continue;

    if (effectiveTier >= 42) result.count42++;
    else if (effectiveTier >= 35) result.count35++;
    else result.count25++;
  }
  return result;
}

/**
 * Máy tính ngược Mục tiêu Thu nhập (Tháng -> Tuần -> Ngày) theo 4 chế độ kinh doanh & Phễu 5 bước.
 */
export function computeGoalPlan({
  targetIncome = 50000000,
  tier = 50,
  mode = 'combined_3_streams',
  split = null,
  comboType = 'duo',
  recurringCustomers = 0,
  funnelPreset = 'leader_10',
  customFunnel = null,
  wholesaleTeam = null,
}) {
  const addon = comboType === 'trio' ? ['f1'] : [];
  const duoInfo = computeCrossTierMatrix(addon);
  const trioInfo = comboType === 'mixed' ? computeCrossTierMatrix(['f1']) : null;
  const pvPerBundle = comboType === 'mixed' ? Number(((31.6 + 55.55) / 2).toFixed(2)) : duoInfo.pv;

  // Lãi bán lẻ bình quân 1 bộ theo cấp bậc
  const retailProfitMap = {
    25: duoInfo.matrix.tier25.retail_profit,
    35: duoInfo.matrix.tier35.retail_profit,
    42: duoInfo.matrix.tier42.retail_profit,
    50: duoInfo.matrix.tier50.retail_profit,
  };
  const retailUnit = comboType === 'mixed'
    ? Math.round((retailProfitMap[tier] + trioInfo.matrix[`tier${tier}`].retail_profit) / 2)
    : retailProfitMap[tier] || retailProfitMap[50];

  const wholesaleUnit = comboType === 'mixed'
    ? Math.round(
        (computeBundleWholesale(duoInfo.matrix, tier, wholesaleTeam) +
          computeBundleWholesale(trioInfo.matrix, tier, wholesaleTeam)) /
          2
      )
    : computeBundleWholesale(duoInfo.matrix, tier, wholesaleTeam);
  const roUnit = DUO_RO_5_AFTER_TAX + DUO_GET_PB_2_AFTER_TAX;

  // Xác định tỷ trọng 3 nguồn thu nhập
  let wRetail = 1;
  let wWholesale = 0;
  let wSystem = 0;
  if (mode === 'retail_wholesale') {
    wRetail = 0.5;
    wWholesale = 0.5;
  } else if (mode === 'system_50_ro') {
    wRetail = 0.2;
    wSystem = 0.8;
  } else if (mode === 'combined_3_streams') {
    wRetail = 0.35;
    wWholesale = 0.4;
    wSystem = 0.25;
  }
  if (split && Number(split.retail) + Number(split.wholesale) + Number(split.system) === 100) {
    wRetail = Number(split.retail) / 100;
    wWholesale = Number(split.wholesale) / 100;
    wSystem = Number(split.system) / 100;
  }

  const retailBundles = wRetail > 0 ? Math.ceil((targetIncome * wRetail) / retailUnit) : 0;
  const wholesaleBundles = wWholesale > 0 && wholesaleUnit > 0 ? Math.ceil((targetIncome * wWholesale) / wholesaleUnit) : 0;
  const systemBundles = wSystem > 0 ? Math.ceil((targetIncome * wSystem) / roUnit) : 0;
  const totalBundles = retailBundles + wholesaleBundles + systemBundles;
  const totalPv = Number((totalBundles * pvPerBundle).toFixed(2));

  const newCustomersNeeded = Math.max(0, retailBundles - Math.max(0, Number(recurringCustomers) || 0));
  const f = customFunnel || FUNNEL_PRESETS[funnelPreset] || FUNNEL_PRESETS.leader_10;
  const qToC = Math.max(0.02, Number(f.qualityToClose) || 0.2);
  const pToQ = Math.max(0.05, Number(f.phoneToQuality) || 0.5);
  const iToP = Math.max(0.05, Number(f.inviteToPhone) || 0.3);

  const qualityCallsMonth = Math.ceil(newCustomersNeeded / qToC);
  const phonesMonth = Math.ceil(qualityCallsMonth / pToQ);
  const invitesMonth = Math.ceil(phonesMonth / iToP);
  const prospectPoolMonth = Math.ceil(invitesMonth * 1.3);

  return {
    targetIncome,
    tier,
    mode,
    wholesaleUnit,
    monthly: {
      retailBundles,
      wholesaleBundles,
      systemBundles,
      totalBundles,
      totalPv,
      newCustomersNeeded,
      prospectPool: prospectPoolMonth,
      invites: invitesMonth,
      phones: phonesMonth,
      qualityCalls: qualityCallsMonth,
    },
    weekly: {
      bundles: Math.ceil(totalBundles / 4),
      newCustomers: Math.ceil(newCustomersNeeded / 4),
      invites: Math.ceil(invitesMonth / 4),
      phones: Math.ceil(phonesMonth / 4),
      qualityCalls: Math.ceil(qualityCallsMonth / 4),
    },
    daily: {
      invites: Math.ceil(invitesMonth / 26),
      phones: Math.ceil(phonesMonth / 26),
      qualityCalls: Math.ceil(qualityCallsMonth / 26),
    },
  };
}

/**
 * Tính số Quà Bộ cứu ngải đạt được theo cấp bậc và cấu hình mốc PV.
 */
export function computeMoxaGifts({ discountTier = 25, retailOrdersPvList = [], totalPv = 0, settings = {} }) {
  const mRetail = Number(settings.milestone_retail || 49);
  const m42 = Number(settings.milestone_42 || 100);
  const m50_1 = Number(settings.milestone_50_1 || 200);
  const m50_2 = Number(settings.milestone_50_2 || 350);

  if (discountTier <= 35) {
    // Đếm theo từng đơn >= 49 PV hoặc tích lũy
    const fromOrders = retailOrdersPvList.reduce((acc, pv) => acc + (pv >= mRetail ? Math.floor(pv / mRetail) : 0), 0);
    return Math.max(fromOrders, Math.floor(totalPv / Math.max(mRetail, 55)));
  }
  if (discountTier === 42) {
    return Math.floor(totalPv / m42);
  }
  // GSV 50%: thang 200 PV -> 1 quà, 350 PV -> 2 quà (+ mỗi 150 PV thêm 1)
  if (totalPv < m50_1) return 0;
  if (totalPv < m50_2) return 1;
  return 2 + Math.floor((totalPv - m50_2) / 150);
}
