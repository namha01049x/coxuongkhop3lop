import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const ZALO_DIR = path.join(ROOT, "Qua_Tang_Zalo");

const FORBIDDEN_PATTERNS = [
  /chữa\s+khỏi/i,
  /đặc\s+trị/i,
  /thay\s+thế\s+thuốc/i,
  /cam\s+kết\s+khỏi/i,
  /phá\s+giá/i,
];

test("1. Tồn tại đầy đủ các file nền tảng của quy trình 3 bước", () => {
  const requiredFiles = [
    "AGENTS.md",
    "Project_Xuong_Khop.md",
    ".agents/skills/xuong-khop-pipeline/SKILL.md",
    ".agents/skills/xuong-khop-pipeline/templates/verification-report.md",
  ];
  for (const rel of requiredFiles) {
    assert.ok(
      fs.existsSync(path.join(ROOT, rel)),
      `Thiếu file bắt buộc: ${rel}`,
    );
  }
});

test("2. Tài liệu quà tặng (Qua_Tang_Zalo/*.html) không chứa từ ngữ vi phạm y tế/pháp lý", () => {
  const files = fs.readdirSync(ZALO_DIR).filter((f) => f.endsWith(".html"));
  assert.ok(
    files.length > 0,
    "Không tìm thấy file .html nào trong Qua_Tang_Zalo/",
  );

  for (const file of files) {
    const content = fs.readFileSync(path.join(ZALO_DIR, file), "utf8");
    for (const pattern of FORBIDDEN_PATTERNS) {
      assert.doesNotMatch(
        content,
        pattern,
        `File ${file} chứa cụm từ cấm: ${pattern}`,
      );
    }
  }
});

test("3. Đồng bộ HTML <-> PDF trong Qua_Tang_Zalo/ (có PDF, dung lượng > 0)", () => {
  const htmlFiles = fs.readdirSync(ZALO_DIR).filter((f) => f.endsWith(".html"));

  for (const htmlFile of htmlFiles) {
    const pdfFile = htmlFile.replace(/\.html$/i, ".pdf");
    const htmlPath = path.join(ZALO_DIR, htmlFile);
    const pdfPath = path.join(ZALO_DIR, pdfFile);

    assert.ok(
      fs.existsSync(pdfPath),
      `Thiếu file PDF tương ứng cho ${htmlFile}: ${pdfFile}`,
    );

    const pdfStat = fs.statSync(pdfPath);
    const htmlStat = fs.statSync(htmlPath);

    assert.ok(pdfStat.size > 0, `File PDF ${pdfFile} đang rỗng (0 bytes)`);
    assert.ok(
      pdfStat.mtimeMs >= htmlStat.mtimeMs - 2000,
      `File ${htmlFile} mới hơn ${pdfFile} — cần xuất lại PDF!`,
    );
  }
});
