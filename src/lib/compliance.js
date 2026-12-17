// Bộ lọc Tuân thủ Y tế & Pháp lý dùng chung cho Second Brain AI và Công cụ kiểm tra bài viết

const FORBIDDEN_PATTERNS = [
  {
    pattern: /(?<![\p{L}\p{N}])chữa\s*(?:khỏi|dứt(?:\s*điểm)?|lành|bệnh)(?![\p{L}\p{N}])/giu,
    reason: 'Không được khẳng định chữa khỏi / chữa bệnh đối với thực phẩm bảo vệ sức khỏe.',
    suggestion: 'hỗ trợ chăm sóc / giúp cải thiện cảm giác thoải mái khi vận động',
  },
  {
    pattern: /(?<![\p{L}\p{N}])đặc\s*trị(?![\p{L}\p{N}])/giu,
    reason: 'Không dùng từ "đặc trị".',
    suggestion: 'hỗ trợ chuyên biệt cho cơ xương khớp',
  },
  {
    pattern: /(?<![\p{L}\p{N}])thay\s*thế\s*thuốc(?:\s*chữa\s*bệnh)?(?![\p{L}\p{N}])/giu,
    reason: 'Thực phẩm bảo vệ sức khỏe không thay thế thuốc chữa bệnh.',
    suggestion: 'bổ sung dinh dưỡng song hành cùng chế độ sinh hoạt và chỉ dẫn của bác sĩ',
  },
  {
    pattern: /(?<![\p{L}\p{N}])cam\s*kết\s*(?:100%|tuyệt\s*đối|hết\s*đau)(?![\p{L}\p{N}])/giu,
    reason: 'Không cam kết hiệu quả tuyệt đối 100%.',
    suggestion: 'hiệu quả cảm nhận tùy thuộc cơ địa và sự kiên trì của mỗi người',
  },
  {
    pattern: /(?<![\p{L}\p{N}])(?:giảm\s*giá|phá\s*giá|sale\s*\d+%|chiết\s*khấu\s*lẻ)(?![\p{L}\p{N}])/giu,
    reason: 'Không đăng khuyến mãi giảm giá / phá giá bán lẻ trái quy định.',
    suggestion: 'tư vấn giải pháp chính hãng theo giá niêm yết kèm hóa đơn VAT',
  },
];

/**
 * Kiểm tra văn bản có chứa cụm từ vi phạm tuân thủ y tế / giá bán hay không.
 * @param {string} text
 * @returns {{ ok: boolean, violations: Array<{ match: string, reason: string, suggestion: string }> }}
 */
export function checkCompliance(text) {
  const content = String(text || '');
  const violations = [];
  for (const rule of FORBIDDEN_PATTERNS) {
    const matches = content.match(rule.pattern);
    if (matches) {
      for (const m of matches) {
        violations.push({
          match: m,
          reason: rule.reason,
          suggestion: rule.suggestion,
        });
      }
    }
  }
  return {
    ok: violations.length === 0,
    violations,
  };
}

const DOMAIN_KEYWORDS = [
  'xương',
  'khớp',
  'sụn',
  'cơ',
  'canxi',
  'calcium',
  'xtra-cal',
  'joint',
  'glucosamine',
  'herbalife',
  'đạm',
  'protein',
  'f1',
  'cứu ngải',
  'dinh dưỡng',
  'bảo vệ sức khỏe',
  'pv',
  'gsv',
  '31.60',
  '3 lớp',
  'bộ đôi',
  'bộ ba',
  'khách hàng',
  'tư vấn',
  'chăm sóc',
  'từ chối',
  'chốt',
  'zalo',
  'cẩm nang',
  'lộ trình',
  'thoái hóa',
  'cột sống',
  'gối',
  'vận động',
  'người lớn tuổi',
  'thành viên',
  'đơn hàng',
];

/**
 * Kiểm tra tài liệu nạp vào Kho chung có thuộc chủ đề Cơ Xương Khớp / Dinh dưỡng / Tư vấn CSKH không.
 * @param {string} text
 * @returns {{ ok: boolean, matchedKeywords: string[] }}
 */
export function checkTopicRelevance(text) {
  const normalized = String(text || '').toLowerCase();
  const matchedKeywords = DOMAIN_KEYWORDS.filter((kw) => normalized.includes(kw));
  return {
    ok: matchedKeywords.length >= 1,
    matchedKeywords,
  };
}
