import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { DatabaseSync } from "node:sqlite";
import worker from "../src/worker.js";
import { encryptFieldAES, decryptFieldAES } from "../src/lib/crypto.js";
import { runDailyCron } from "../src/routes/cron.js";

function createD1Mock() {
  const db = new DatabaseSync(":memory:");
  for (const fn of [
    "migrations/0001_init.sql",
    "migrations/0002_seed.sql",
    "migrations/0003_objections_seed.sql",
    "migrations/0004_consult_upsell_playbook.sql",
    "migrations/0005_online_care_remarketing.sql",
    "migrations/0006_stage1_extensions.sql",
    "migrations/0007_stage3_onboarding_and_brain_seed.sql",
    "migrations/0008_stage5_polish.sql",
    "migrations/0012_phone_lock_4_tiers.sql",
  ]) {
    let sql = fs.readFileSync(fn, "utf8");
    sql = sql.replace(/CREATE VIRTUAL TABLE[\s\S]*?;\s*/gi, "");
    sql = sql.replace(/CREATE TRIGGER[\s\S]*?END;\s*/gi, "");
    db.exec(sql);
  }

  return {
    prepare(sql) {
      let bound = [];
      const stmt = db.prepare(sql);
      return {
        bind(...args) {
          bound = args;
          return this;
        },
        async first() {
          return stmt.get(...bound) ?? null;
        },
        async all() {
          return { results: stmt.all(...bound) };
        },
        async run() {
          const info = stmt.run(...bound);
          return {
            meta: {
              last_row_id: Number(info.lastInsertRowid),
              changes: info.changes,
            },
          };
        },
      };
    },
    _raw: db,
  };
}

function makeEnv(DB) {
  return {
    DB,
    SESSION_SECRET: "test-stage1-secret-2026",
    DATA_ENCRYPTION_KEY: "test-aes-gcm-key-2026",
    ASSETS: {
      fetch: async () => new Response("STATIC_ASSET", { status: 200 }),
    },
  };
}

async function api(env, path, method = "GET", body = null, cookie = "") {
  const headers = {
    "CF-Connecting-IP": "203.0.113.10",
    "User-Agent": "Stage1Test/1.0",
  };
  if (cookie) headers.Cookie = cookie;
  if (body) headers["Content-Type"] = "application/json";
  const req = new Request(`https://coxuongkhop3lop.com${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const res = await worker.fetch(req, env);
  const setCookie = res.headers.get("Set-Cookie") || "";
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data, cookie: setCookie.split(";")[0] };
}

test("E2E Giai đoạn 1: Duyệt 2 lớp, Nối cây S11, Link mời HMAC, Cô lập dữ liệu S1/S13, Affiliate 90 ngày & Cron", async () => {
  const DB = createD1Mock();
  const env = makeEnv(DB);

  // 1. Bootstrap Super Admin VA01089766
  const boot = await api(env, "/api/auth/register", "POST", {
    full_name: "Lê Phương Lan",
    phone: "0981501865",
    email: "lan@example.com",
    member_code: "VA01089766",
    sponsor_code: "VA01089766",
    password: "Password123",
  });
  assert.equal(boot.status, 201);
  assert.equal(boot.data.role, "super_admin");

  const adminLogin = await api(env, "/api/auth/login", "POST", {
    identifier: "VA01089766",
    password: "Password123",
  });
  assert.equal(adminLogin.status, 200);
  const adminCookie = adminLogin.cookie;

  // 2. F2 (Hiền VA01235423) đăng ký TRƯỚC F1 (Thùy VA01083806) -> chuyển thẳng Leader duyệt
  const regHien = await api(env, "/api/auth/register", "POST", {
    full_name: "Lê Hà Hiền",
    phone: "0911111222",
    member_code: "VA01235423",
    sponsor_code: "VA01083806",
    zalo_url: "https://zalo.me/0911111222",
    password: "Password123",
  });
  assert.equal(regHien.status, 201);
  assert.equal(regHien.data.status, "pending_leader");

  const pending1 = await api(env, "/api/approvals", "GET", null, adminCookie);
  const hienRow = pending1.data.tier2_pending.find(
    (m) => m.member_code === "VA01235423",
  );
  assert.ok(hienRow);

  const approveHien = await api(
    env,
    "/api/approvals/action",
    "POST",
    { member_id: hienRow.id, action: "approve", force_mismatch: true },
    adminCookie,
  );
  assert.equal(approveHien.status, 200);
  assert.equal(approveHien.data.status, "active");

  // 3. F1 (Thùy VA01083806) đăng ký SAU -> Admin duyệt -> S11 tự nối lại tree_path của Hiền
  const regThuy = await api(env, "/api/auth/register", "POST", {
    full_name: "Nguyễn Oanh Thùy",
    phone: "0922222333",
    member_code: "VA01083806",
    sponsor_code: "VA01089766",
    password: "Password123",
  });
  assert.equal(regThuy.status, 201);
  assert.equal(regThuy.data.status, "pending_sponsor");

  // Admin duyệt Lớp 1 rồi Lớp 2 cho Thùy
  const thuyId = DB._raw
    .prepare("SELECT id FROM members WHERE member_code = 'VA01083806'")
    .get().id;
  await api(
    env,
    "/api/approvals/action",
    "POST",
    { member_id: thuyId, action: "approve" },
    adminCookie,
  );
  await api(
    env,
    "/api/approvals/action",
    "POST",
    { member_id: thuyId, action: "approve" },
    adminCookie,
  );

  const hienAfterRelink = DB._raw
    .prepare("SELECT tree_path FROM members WHERE member_code = 'VA01235423'")
    .get();
  assert.equal(hienAfterRelink.tree_path, "/VA01089766/VA01083806/VA01235423/");

  // 4. Link Mời có chữ ký HMAC (Auto-Pass Lớp 1)
  const thuyLogin = await api(env, "/api/auth/login", "POST", {
    identifier: "VA01083806",
    password: "Password123",
  });
  const thuyCookie = thuyLogin.cookie;
  const thuyMe = await api(env, "/api/auth/me", "GET", null, thuyCookie);
  const sig = new URLSearchParams(thuyMe.data.invite_link.split("?")[1]).get(
    "sig",
  );

  const regSigned = await api(env, "/api/auth/register", "POST", {
    full_name: "Thành Viên Ký Số",
    phone: "0933333444",
    member_code: "VNY9990001",
    sponsor_code: "VA01083806",
    invite_sig: sig,
    password: "Password123",
  });
  assert.equal(regSigned.status, 201);
  assert.equal(regSigned.data.auto_passed_tier1, true);
  assert.equal(regSigned.data.status, "pending_leader");

  // 5. Cô lập dữ liệu S1 & AES-GCM S13 + Logout All
  const addCust = await api(
    env,
    "/api/customers",
    "POST",
    {
      name: "Cô Lan Khách Riêng",
      phone: "0944555666",
      market_source: "hot",
      joint_issue: "Đau lưng",
      health_notes: "Dạ dày nhẹ",
    },
    thuyCookie,
  );
  assert.equal(addCust.status, 201);

  const hienLogin = await api(env, "/api/auth/login", "POST", {
    identifier: "VA01235423",
    password: "Password123",
  });
  const hienCookie = hienLogin.cookie;
  const hienCusts = await api(env, "/api/customers", "GET", null, hienCookie);
  assert.equal(hienCusts.data.customers.length, 0);

  const hienSteal = await api(
    env,
    `/api/customers/${addCust.data.id}/reveal-phone`,
    "GET",
    null,
    hienCookie,
  );
  assert.equal(hienSteal.status, 404);

  const thuyReveal = await api(
    env,
    `/api/customers/${addCust.data.id}/reveal-phone`,
    "GET",
    null,
    thuyCookie,
  );
  assert.equal(thuyReveal.status, 200);
  assert.equal(thuyReveal.data.phone, "0944555666");
  assert.equal(thuyReveal.data.health_notes, "Dạ dày nhẹ");

  // 6. Affiliate 90 ngày (First-Click Lock + Phone Hash + Cron 83/87/90)
  const t1 = await api(env, "/api/affiliate/track", "POST", {
    ref: "VA01235423",
  });
  assert.equal(t1.data.owner_code, "VA01235423");
  assert.equal(t1.data.zalo_url, "https://zalo.me/0911111222");

  const t2 = await api(env, "/api/affiliate/track", "POST", {
    ref: "VA01083806",
    visitor_token: t1.data.visitor_token,
  });
  assert.equal(t2.data.owner_code, "VA01235423"); // Không bị ghi đè!

  const lead = await api(env, "/api/affiliate/lead", "POST", {
    name: "Khách Online A",
    phone: "0955666777",
    issue: "Khô khớp gối",
    visitor_token: t1.data.visitor_token,
  });
  assert.equal(lead.data.owner_code, "VA01235423");

  const phoneCheck = await api(
    env,
    "/api/affiliate/check-phone?phone=0955666777",
    "GET",
    null,
    thuyCookie,
  );
  assert.equal(phoneCheck.data.available, false);
  assert.equal(phoneCheck.data.owner_code, "VA01235423");

  // Giả lập Cron ở Ngày 84 (còn 6 ngày), Ngày 88 (còn 2 ngày), Ngày 91 (hết hạn)
  const baseMs = Date.now();
  const c84 = await runDailyCron(env, baseMs + 84 * 24 * 60 * 60 * 1000);
  assert.ok(c84.warned83 >= 1);
  const c88 = await runDailyCron(env, baseMs + 88 * 24 * 60 * 60 * 1000);
  assert.ok(c88.warned87 >= 1);
  const c91 = await runDailyCron(env, baseMs + 91 * 24 * 60 * 60 * 1000);
  assert.ok(c91.expired90 >= 1);

  // 7. Logout All Devices (token_version) & UI Mode Switch
  await api(env, "/api/auth/ui-mode", "PATCH", { ui_mode: "pro" }, thuyCookie);
  await api(env, "/api/auth/logout-all", "POST", null, thuyCookie);
  const thuyAfterLogout = await api(
    env,
    "/api/auth/me",
    "GET",
    null,
    thuyCookie,
  );
  assert.equal(thuyAfterLogout.status, 401);

  // 8. Mã hóa AES-GCM trực tiếp
  const enc = await encryptFieldAES("0981501865", env.DATA_ENCRYPTION_KEY);
  assert.ok(enc.startsWith("aes1$"));
  assert.equal(
    await decryptFieldAES(enc, env.DATA_ENCRYPTION_KEY),
    "0981501865",
  );

  // 9. Chống Tuyến dưới nhìn ngược lên Tuyến trên & Chống tự bảo trợ (S1/S2)
  const selfReg = await api(env, "/api/auth/register", "POST", {
    full_name: "Tự Bảo Trợ",
    phone: "0933444555",
    member_code: "VA99999999",
    sponsor_code: "VA99999999",
    password: "Password123",
  });
  assert.equal(selfReg.status, 400);

  // Đăng ký 1 người ở nhánh ngang (F1 khác dưới VA01089766) đang chờ duyệt
  await api(env, "/api/auth/register", "POST", {
    full_name: "Nhánh Ngang B",
    phone: "0933444666",
    member_code: "VA01888888",
    sponsor_code: "VA01089766",
    password: "Password123",
  });

  // Tuyến dưới Hiền (VA01235423) dù nâng lên leader cũng KHÔNG thấy nhánh ngang hay tuyến trên
  DB._raw
    .prepare(
      "UPDATE members SET role = 'leader' WHERE member_code = 'VA01235423'",
    )
    .run();
  const hienSubtree = await api(
    env,
    "/api/subtree/stats",
    "GET",
    null,
    hienCookie,
  );
  assert.equal(hienSubtree.status, 200);
  const subCodes = (hienSubtree.data.members || []).map((m) => m.member_code);
  assert.equal(subCodes.includes("VA01083806"), false);
  assert.equal(subCodes.includes("VA01089766"), false);

  const hienApprovals = await api(
    env,
    "/api/approvals",
    "GET",
    null,
    hienCookie,
  );
  const appCodes = [
    ...(hienApprovals.data.tier1_pending || []),
    ...(hienApprovals.data.tier2_pending || []),
  ].map((m) => m.member_code);
  assert.equal(appCodes.includes("VA01888888"), false);

  const hienRollup = await api(
    env,
    "/api/goals/rollup",
    "GET",
    null,
    hienCookie,
  );
  const rollCodes = (hienRollup.data.members || []).map((m) => m.member_code);
  assert.equal(rollCodes.includes("VA01083806"), false);
  assert.equal(rollCodes.includes("VA01089766"), false);

  const hienRadar = await api(env, "/api/admin/radar", "GET", null, hienCookie);
  const radCodes = (hienRadar.data.members || []).map((m) => m.member_code);
  assert.equal(radCodes.includes("VA01083806"), false);
  assert.equal(radCodes.includes("VA01089766"), false);
});
