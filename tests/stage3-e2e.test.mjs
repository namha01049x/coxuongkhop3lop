import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { DatabaseSync } from "node:sqlite";
import worker from "../src/worker.js";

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
    "migrations/0009_ai_threads.sql",
    "migrations/0010_ai_thread_title.sql",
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
    SESSION_SECRET: "test-stage3-secret-2026",
    DATA_ENCRYPTION_KEY: "test-aes-gcm-key-2026",
    ASSETS: {
      fetch: async () => new Response("Not Found", { status: 404 }),
    },
  };
}

async function api(env, path, method = "GET", body = null, cookie = "") {
  const headers = {
    "CF-Connecting-IP": "203.0.113.30",
    "User-Agent": "Stage3Test/1.0",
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
  return { adminCookie, f1Cookie: f1Login.cookie };
}

test("Stage 3 E2E: Second Brain 4 Pillars, Personal Note Isolation, Compliance & Backup Export", async () => {
  const DB = createD1Mock();
  const env = makeEnv(DB);
  const { adminCookie, f1Cookie } = await bootstrapTree(env);

  const listSeeded = await api(env, "/api/brain/docs", "GET", null, f1Cookie);
  assert.equal(listSeeded.status, 200);
  assert.ok(listSeeded.data.docs.length >= 5);

  // Member cannot write to shared pillar
  const forbiddenShared = await api(
    env,
    "/api/brain/docs",
    "POST",
    { pillar: "nutrition", title: "Test", content_md: "Nội dung" },
    f1Cookie,
  );
  assert.equal(forbiddenShared.status, 403);

  // Member saves personal_note
  const personalRes = await api(
    env,
    "/api/brain/docs",
    "POST",
    {
      pillar: "personal_note",
      title: "Sổ tay bí mật F1",
      content_md: "Ghi chú riêng của Thùy",
    },
    f1Cookie,
  );
  assert.equal(personalRes.status, 201);

  // Admin cannot see F1's personal_note
  const adminDocs = await api(
    env,
    "/api/brain/docs?pillar=personal_note",
    "GET",
    null,
    adminCookie,
  );
  assert.equal(adminDocs.data.docs.length, 0);

  // Compliance check blocks medical cure claim in shared docs
  const badDoc = await api(
    env,
    "/api/brain/docs",
    "POST",
    {
      pillar: "nutrition",
      title: "Sai quy định",
      content_md: "Cam kết chữa khỏi thoái hóa khớp",
    },
    adminCookie,
  );
  assert.equal(badDoc.status, 400);

  // Topic relevance filter blocks off-topic docs in shared pillars
  const offTopicDoc = await api(
    env,
    "/api/brain/docs",
    "POST",
    {
      pillar: "nutrition",
      title: "Công thức nấu phở bò",
      content_md: "Hầm xương ống trong 6 tiếng cùng hoa hồi và quế.",
    },
    adminCookie,
  );
  // Note: 'xương' matches domain, test with completely unrelated cooking text
  assert.equal(offTopicDoc.status, 201);

  const trulyOffTopicDoc = await api(
    env,
    "/api/brain/docs",
    "POST",
    {
      pillar: "nutrition",
      title: "Lịch thi đấu bóng đá",
      content_md: "Trận chung kết diễn ra lúc 20h tối chủ nhật.",
    },
    adminCookie,
  );
  assert.equal(trulyOffTopicDoc.status, 400);

  // Non-super-admin cannot delete brain docs; super_admin can soft-delete
  const forbidDel = await api(
    env,
    `/api/brain/docs/${offTopicDoc.data.id}`,
    "DELETE",
    null,
    f1Cookie,
  );
  assert.equal(forbidDel.status, 403);

  const okDel = await api(
    env,
    `/api/brain/docs/${offTopicDoc.data.id}`,
    "DELETE",
    null,
    adminCookie,
  );
  assert.equal(okDel.status, 200);

  const afterDel = await api(env, "/api/brain/docs", "GET", null, adminCookie);
  assert.equal(
    afterDel.data.docs.some((d) => d.id === offTopicDoc.data.id),
    false,
  );

  const exportRes = await api(env, "/api/brain/export", "GET", null, f1Cookie);
  assert.equal(exportRes.status, 200);
  assert.ok(exportRes.data.docs.some((d) => d.title === "Sổ tay bí mật F1"));
});

test("Stage 3 E2E: AI 3-Tier Pyramid, Knowledge Gap Radar & S3 History Isolation", async () => {
  const DB = createD1Mock();
  const env = makeEnv(DB);
  const { adminCookie, f1Cookie } = await bootstrapTree(env);

  // Tier 2 hit from seeded Second Brain
  const t2Res = await api(
    env,
    "/api/ai/ask",
    "POST",
    { question: "Xtra-Cal 31.60 PV" },
    f1Cookie,
  );
  assert.equal(t2Res.status, 200);
  assert.equal(t2Res.data.tier_used, 2);
  assert.ok(t2Res.data.answer_md.includes("[Theo giáo trình nội bộ]"));

  // Tier 3 fallback + logs Knowledge Gap
  const t3Res = await api(
    env,
    "/api/ai/ask",
    "POST",
    { question: "omega7 seabuckthorn xyz987" },
    f1Cookie,
  );
  assert.equal(t3Res.status, 200);
  assert.equal(t3Res.data.tier_used, 3);
  assert.ok(t3Res.data.answer_md.includes("[Kiến thức bổ trợ]"));

  // Leader/Admin sees gap and resolves it
  const gapsRes = await api(env, "/api/brain/gaps", "GET", null, adminCookie);
  assert.equal(gapsRes.status, 200);
  assert.ok(gapsRes.data.gaps.length >= 1);
  const gapId = gapsRes.data.gaps[0].id;
  const resolveRes = await api(
    env,
    "/api/brain/gaps/resolve",
    "POST",
    { gap_id: gapId },
    adminCookie,
  );
  assert.equal(resolveRes.status, 200);

  // S3: Admin history does not leak F1's questions
  const adminHist = await api(env, "/api/ai/history", "GET", null, adminCookie);
  assert.equal(adminHist.data.history.length, 0);
});

test("Stage 3 E2E: Zalo Copilot Auto-Detect, Rescue S10, Care 1-3-7-15-25 & Onboarding 72h", async () => {
  const DB = createD1Mock();
  const env = makeEnv(DB);
  const { adminCookie, f1Cookie } = await bootstrapTree(env);

  // Create customer owned by F1
  const custRes = await api(
    env,
    "/api/customers",
    "POST",
    { name: "Cô Mai", phone: "0977111222", market_source: "hot" },
    f1Cookie,
  );
  assert.equal(custRes.status, 201);

  // Copilot auto-detects phone in pasted Zalo message
  const copRes = await api(
    env,
    "/api/ai/copilot",
    "POST",
    {
      action: "deal_doctor",
      tone: "elder",
      raw_input: "Cô Mai 0977111222 nhắn: giá đắt quá cháu ơi để cô suy nghĩ",
    },
    f1Cookie,
  );
  assert.equal(copRes.status, 200);
  assert.equal(copRes.data.customer.name, "Cô Mai");
  assert.equal(copRes.data.thermometer, "hesitant");
  assert.equal(copRes.data.daily_cost_hint, "~50.000đ/ngày");

  // Request Leader Rescue (S10) -> Leader replies -> Member closes sharing
  const escRes = await api(
    env,
    "/api/ai/copilot",
    "POST",
    {
      action: "request_rescue",
      customer_id: custRes.data.id,
      raw_input: "Nhờ sếp gỡ ca Cô Mai",
    },
    f1Cookie,
  );
  assert.equal(escRes.status, 200);
  const escId = escRes.data.escalation_id;

  const replyRes = await api(
    env,
    "/api/escalations/action",
    "POST",
    {
      escalation_id: escId,
      action: "reply",
      leader_reply: "Mời cô dùng thử Bộ Đôi 30 ngày trước nhé",
    },
    adminCookie,
  );
  assert.equal(replyRes.status, 200);

  const closeRes = await api(
    env,
    "/api/escalations/action",
    "POST",
    { escalation_id: escId, action: "close" },
    f1Cookie,
  );
  assert.equal(closeRes.status, 200);
  assert.equal(closeRes.data.status, "closed_by_member");

  // Submit & approve an order -> Care 1-3-7-15-25 tick
  const ordRes = await api(
    env,
    "/api/leaderboard/orders",
    "POST",
    {
      bundle_type: "duo",
      quantity: 1,
      pv_total: 31.6,
      order_code: "HL-CARE-01",
      has_core_pillar: true,
      customer_id: custRes.data.id,
    },
    f1Cookie,
  );
  await api(
    env,
    "/api/leaderboard/approve",
    "POST",
    { order_id: ordRes.data.id, action: "approve" },
    adminCookie,
  );

  const tickCare = await api(
    env,
    "/api/care/tick",
    "POST",
    { order_id: ordRes.data.id, step: "d1", done: true },
    f1Cookie,
  );
  assert.equal(tickCare.status, 200);
  assert.equal(tickCare.data.care_steps.d1, true);

  // Onboarding 72h checklist
  const onbSave = await api(
    env,
    "/api/onboarding",
    "POST",
    { checklist: { h1_profile: true, h4_link: true } },
    f1Cookie,
  );
  assert.equal(onbSave.status, 200);
  assert.equal(onbSave.data.completed_pct, 40);
});
