import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { DatabaseSync } from "node:sqlite";
import worker from "../src/worker.js";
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
  const r2Store = new Map();
  return {
    DB,
    SESSION_SECRET: "test-stage4-secret-2026",
    DATA_ENCRYPTION_KEY: "test-aes-gcm-key-2026",
    FILES: {
      put: async (key, buf, opts) => {
        r2Store.set(key, {
          body: buf,
          contentType:
            opts?.httpMetadata?.contentType || "application/octet-stream",
        });
      },
      get: async (key) => {
        const item = r2Store.get(key);
        if (!item) return null;
        return {
          body: item.body,
          writeHttpMetadata: (headers) =>
            headers.set("Content-Type", item.contentType),
        };
      },
    },
    ASSETS: {
      fetch: async () => new Response("Not Found", { status: 404 }),
    },
  };
}

async function api(env, path, method = "GET", body = null, cookie = "") {
  const headers = {
    "CF-Connecting-IP": "203.0.113.40",
    "User-Agent": "Stage4Test/1.0",
  };
  if (cookie) headers.Cookie = cookie;
  if (body) headers["Content-Type"] = "application/json";
  const req = new Request(
    `https://coxuongkhop3lop.namha01049x.workers.dev${path}`,
    {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    },
  );
  const res = await worker.fetch(req, env);
  const setCookie = res.headers.get("Set-Cookie") || "";
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data, cookie: setCookie.split(";")[0] };
}

async function bootstrapTree(env) {
  await api(env, "/api/auth/register", "POST", {
    full_name: "Lê Phương Lan",
    phone: "0981501865",
    email: "lan@example.com",
    member_code: "VA01089766",
    sponsor_code: "VA01089766",
    password: "Password123",
  });
  const adminLogin = await api(env, "/api/auth/login", "POST", {
    identifier: "VA01089766",
    password: "Password123",
  });
  const adminCookie = adminLogin.cookie;

  await api(env, "/api/auth/register", "POST", {
    full_name: "Nguyễn Thu Thùy",
    phone: "0912000001",
    email: "thuy@example.com",
    member_code: "VA01083806",
    sponsor_code: "VA01089766",
    password: "Password123",
  });
  const f1Pending = await api(env, "/api/approvals", "GET", null, adminCookie);
  const f1Row = [
    ...(f1Pending.data.tier1_pending || []),
    ...(f1Pending.data.tier2_pending || []),
  ].find((r) => r.member_code === "VA01083806");
  await api(
    env,
    "/api/approvals/action",
    "POST",
    { member_id: f1Row.id, action: "approve" },
    adminCookie,
  );
  await api(
    env,
    "/api/approvals/action",
    "POST",
    { member_id: f1Row.id, action: "approve" },
    adminCookie,
  );
  const f1Login = await api(env, "/api/auth/login", "POST", {
    identifier: "VA01083806",
    password: "Password123",
  });
  return { adminCookie, f1Cookie: f1Login.cookie, f1Id: f1Row.id };
}

test("Stage 4 E2E: Live Call Copilot, AI Roleplay & Academy SEO/GEO", async () => {
  const DB = createD1Mock();
  const env = makeEnv(DB);
  const { f1Cookie } = await bootstrapTree(env);

  const custRes = await api(
    env,
    "/api/customers",
    "POST",
    { name: "Chú Bình", phone: "0966555444", market_source: "warm" },
    f1Cookie,
  );

  const liveRes = await api(
    env,
    "/api/ai/live-call",
    "POST",
    {
      quick_situation: "price",
      transcript: "giá cao quá",
      customer_id: custRes.data.id,
    },
    f1Cookie,
  );
  assert.equal(liveRes.status, 200);
  assert.ok(liveRes.data.script.includes("50.000đ"));

  const badRoleplay = await api(
    env,
    "/api/ai/roleplay",
    "POST",
    {
      persona: "warm",
      member_reply: "Uống vào là chữa khỏi dứt điểm bệnh khớp",
    },
    f1Cookie,
  );
  assert.equal(badRoleplay.status, 200);
  assert.equal(badRoleplay.data.passed, false);

  const goodRoleplay = await api(
    env,
    "/api/ai/roleplay",
    "POST",
    {
      persona: "hot",
      member_reply:
        "Em rất hiểu băn khoăn của cô ạ. Bộ 3 lớp Xương Sụn Cơ chỉ khoảng 50k/ngày, cô chọn Bộ Đôi hay Bộ Ba ạ?",
    },
    f1Cookie,
  );
  assert.equal(goodRoleplay.status, 200);
  assert.equal(goodRoleplay.data.passed, true);
  assert.ok(goodRoleplay.data.score >= 70);

  const seoRes = await api(
    env,
    "/api/academy/generate",
    "POST",
    { keyword: "chăm sóc khớp gối người lớn tuổi", format: "blog_geo" },
    f1Cookie,
  );
  assert.equal(seoRes.status, 200);
  assert.equal(seoRes.data.compliant, true);
  assert.ok(seoRes.data.draft.includes("?ref=VA01083806"));
  assert.equal(seoRes.data.keywords.length, 4);
});

test("Stage 4 E2E: Weekly Insights (Sunday Cron), Leader Radar, BizWorks CSV Import & S10 Revoke Leader", async () => {
  const DB = createD1Mock();
  const env = makeEnv(DB);
  const { adminCookie, f1Cookie, f1Id } = await bootstrapTree(env);

  // Sunday cron generates weekly_insights
  const sundayMs = Date.UTC(2026, 10, 29, 1, 0, 0); // 2026-11-29 is Sunday
  const cronOut = await runDailyCron(env, sundayMs);
  assert.ok(cronOut.weeklyReport);
  assert.ok(cronOut.weeklyReport.week_key);

  const insightsRes = await api(
    env,
    "/api/insights/weekly",
    "GET",
    null,
    adminCookie,
  );
  assert.equal(insightsRes.status, 200);
  assert.ok(insightsRes.data.insights.length >= 1);

  // Leader Radar scoped to admin subtree
  const forbiddenRadar = await api(
    env,
    "/api/admin/radar",
    "GET",
    null,
    f1Cookie,
  );
  assert.equal(forbiddenRadar.status, 403);

  const radarRes = await api(env, "/api/admin/radar", "GET", null, adminCookie);
  assert.equal(radarRes.status, 200);
  assert.ok(radarRes.data.total_downlines >= 1);

  // BizWorks CSV import (Super Admin only)
  const forbiddenImp = await api(
    env,
    "/api/admin/import-bizworks",
    "POST",
    {
      csv: "member_code,full_name,sponsor_code,discount_tier\nVA01083806,Nguyễn Thu Thùy,VA01089766,50",
    },
    f1Cookie,
  );
  assert.equal(forbiddenImp.status, 403);

  const impRes = await api(
    env,
    "/api/admin/import-bizworks",
    "POST",
    {
      csv: "member_code,full_name,sponsor_code,discount_tier\nVA01083806,Nguyễn Thu Thùy,VA01089766,50",
    },
    adminCookie,
  );
  assert.equal(impRes.status, 200);
  assert.equal(impRes.data.imported, 1);

  const updatedTier = DB._raw
    .prepare("SELECT discount_tier FROM members WHERE id = ?")
    .get(f1Id);
  assert.equal(updatedTier.discount_tier, 50);

  // S10: Revoke leader & invalidate token_version
  DB._raw.prepare("UPDATE members SET role = 'leader' WHERE id = ?").run(f1Id);
  const revRes = await api(
    env,
    "/api/admin/revoke-leader",
    "POST",
    { member_id: f1Id },
    adminCookie,
  );
  assert.equal(revRes.status, 200);

  const staleSession = await api(env, "/api/auth/me", "GET", null, f1Cookie);
  assert.equal(staleSession.status, 401);

  // Cloudflare R2 upload & retrieval
  const fd = new FormData();
  fd.append(
    "file",
    new Blob(["fake-png-bytes"], { type: "image/png" }),
    "bill.png",
  );
  const upRes = await worker.fetch(
    new Request(
      "https://coxuongkhop3lop.namha01049x.workers.dev/api/files/upload",
      {
        method: "POST",
        headers: { Cookie: adminCookie, "CF-Connecting-IP": "203.0.113.40" },
        body: fd,
      },
    ),
    env,
  );
  assert.equal(upRes.status, 201);
  const upData = await upRes.json();
  assert.ok(upData.url.startsWith("/api/files/"));

  const getFileRes = await worker.fetch(
    new Request(
      `https://coxuongkhop3lop.namha01049x.workers.dev${upData.url}`,
      {
        headers: { Cookie: adminCookie, "CF-Connecting-IP": "203.0.113.40" },
      },
    ),
    env,
  );
  assert.equal(getFileRes.status, 200);

  // Public Turnstile config
  const cfgRes = await api(env, "/api/config/public", "GET");
  assert.equal(cfgRes.status, 200);
  assert.equal(cfgRes.data.ok, true);

  // Zalo Copilot Multimodal (image/audio)
  const mmRes = await api(
    env,
    "/api/ai/copilot",
    "POST",
    {
      raw_input: "Ảnh vỏ hộp canxi cũ của cô",
      media_base64: "ZmFrZQ==",
      media_mime_type: "image/png",
    },
    adminCookie,
  );
  assert.equal(mmRes.status, 200);
  assert.ok(mmRes.data.suggestion.includes("2 tiếng"));

  // Day 83-89 +30d Extension
  DB._raw
    .prepare(
      "INSERT INTO affiliate_attributions (visitor_token, phone_hash, phone_masked, owner_member_id, locked_until, status, created_at) VALUES ('v_ext_1', 'h_ext_1', '098****111', 1, datetime('now', '+4 days'), 'locked', datetime('now', '-86 days'))",
    )
    .run();
  const extReq = await api(
    env,
    "/api/affiliate/extend-request",
    "POST",
    { phone_hash: "h_ext_1", proof_url: upData.url },
    adminCookie,
  );
  assert.equal(extReq.status, 200);
  const extApp = await api(
    env,
    "/api/affiliate/extend-approve",
    "POST",
    { attribution_id: extReq.data.attribution_id, action: "approve" },
    adminCookie,
  );
  assert.equal(extApp.status, 200);
  assert.equal(extApp.data.status, "approved");

  // 60-day Care Handover (S5)
  DB._raw
    .prepare(
      "UPDATE members SET updated_at = datetime('now', '-65 days') WHERE id = ?",
    )
    .run(f1Id);
  DB._raw
    .prepare(
      "INSERT INTO customers (owner_member_id, name, phone_hash, phone_masked, market_source) VALUES (?, 'Khách Bàn Giao', 'h_hand_1', '091****999', 'warm')",
    )
    .run(f1Id);

  const handRes = await api(
    env,
    "/api/admin/handover-care",
    "POST",
    { from_member_id: f1Id, to_member_id: 1 },
    adminCookie,
  );
  assert.equal(handRes.status, 200);
  assert.ok(handRes.data.transferred_customers >= 1);
});
