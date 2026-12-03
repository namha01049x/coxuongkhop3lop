import test from "node:test";
import assert from "node:assert/strict";
import {
  hashPassword,
  hashPhoneVN,
  maskPhone,
  normalizePhoneVN,
  signSession,
  verifyPassword,
  verifySession,
} from "../src/lib/crypto.js";
import { checkCompliance } from "../src/lib/compliance.js";
import { isValidCsrfOrigin, withSecurityHeaders } from "../src/lib/http.js";

test("1. Chuẩn hóa & băm SĐT Việt Nam đồng nhất giữa các định dạng", async () => {
  assert.equal(normalizePhoneVN("0981 501 865"), "84981501865");
  assert.equal(normalizePhoneVN("+84-981-501-865"), "84981501865");
  assert.equal(normalizePhoneVN("84981501865"), "84981501865");

  const h1 = await hashPhoneVN("0981501865");
  const h2 = await hashPhoneVN("+84 981 501 865");
  assert.equal(h1, h2);
  assert.equal(h1.length, 64);
  assert.equal(maskPhone("0981501865"), "098****865");
});

test("2. Băm và xác thực mật khẩu PBKDF2 chính xác", async () => {
  const hash = await hashPassword("XuongKhop@2026");
  assert.ok(hash.startsWith("pbkdf2$"));
  assert.equal(await verifyPassword("XuongKhop@2026", hash), true);
  assert.equal(await verifyPassword("SaiMatKhau", hash), false);
});

test("3. Ký & xác thực Session HMAC-SHA256 chống giả mạo", async () => {
  const secret = "test-secret-key-2026";
  const token = await signSession(
    { sub: 1, role: "super_admin", code: "VA01089766" },
    secret,
    3600,
  );
  const decoded = await verifySession(token, secret);
  assert.equal(decoded.sub, 1);
  assert.equal(decoded.code, "VA01089766");

  const tampered = token.slice(0, -3) + "xxx";
  assert.equal(await verifySession(tampered, secret), null);
});

test("4. Bộ lọc Tuân thủ chặn từ cấm y khoa & phá giá", () => {
  const bad = checkCompliance(
    "Cam kết chữa khỏi thoái hóa và giảm giá 30% thay thế thuốc",
  );
  assert.equal(bad.ok, false);
  assert.ok(bad.violations.length >= 3);

  const good = checkCompliance(
    "Giải pháp dinh dưỡng vận động hỗ trợ chăm sóc cơ xương khớp, uống sau ăn sáng kèm đủ nước.",
  );
  assert.equal(good.ok, true);
  assert.equal(good.violations.length, 0);
});

test("5. Kiểm tra Origin chống CSRF và gắn đủ Security Headers", () => {
  const sameOriginReq = new Request(
    "https://coxuongkhop3lop.com/api/auth/login",
    {
      method: "POST",
      headers: { Origin: "https://coxuongkhop3lop.com" },
    },
  );
  const evilOriginReq = new Request(
    "https://coxuongkhop3lop.com/api/auth/login",
    {
      method: "POST",
      headers: { Origin: "https://evil-attacker.example" },
    },
  );
  const getReq = new Request("https://coxuongkhop3lop.com/api/health", {
    method: "GET",
    headers: { Origin: "https://evil-attacker.example" },
  });

  assert.equal(isValidCsrfOrigin(sameOriginReq), true);
  assert.equal(isValidCsrfOrigin(evilOriginReq), false);
  assert.equal(isValidCsrfOrigin(getReq), true);

  const secured = withSecurityHeaders(new Response("ok"));
  assert.ok(
    secured.headers
      .get("Strict-Transport-Security")
      ?.includes("max-age=31536000"),
  );
  assert.equal(secured.headers.get("X-Content-Type-Options"), "nosniff");
  assert.equal(secured.headers.get("X-Frame-Options"), "DENY");
});
