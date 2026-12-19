import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { DatabaseSync } from "node:sqlite";
import worker from "../src/worker.js";
import {
  computeCrossTierMatrix,
  computeEffectiveWholesaleTeam,
  computeGoalPlan,
  computeMoxaGifts,
} from "../src/lib/pricing.js";

function createD1Mock() {
  const db = new DatabaseSync(":memory:");
  for (const fn of [
    "migrations/0001_init.sql",
    "migrations/0002_seed.sql",
    "migrations/0003_objections_seed.sql",
    "migrations/0004_consult_upsell_playbook.sql",
    "migrations/0005_online_care_remarketing.sql",
    "migrations/0006_stage1_extensions.sql",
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
    SESSION_SECRET: "test-stage2-secret-2026",
    DATA_ENCRYPTION_KEY: "test-aes-gcm-key-2026",
    ASSETS: {
      fetch: async () => new Response("Not Found", { status: 404 }),
    },
  };
}

async function api(env, path, method = "GET", body = null, cookie = "") {
  const headers = {
    "CF-Connecting-IP": "203.0.113.20",
    "User-Agent": "Stage2Test/1.0",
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
  // 1. Bootstrap Super Admin VA01089766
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

  // 2. F1 (Thùy VA01083806)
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
  assert.equal(f1Login.status, 200);
  const f1Cookie = f1Login.cookie;

  // 3. F2 (Hiền VA01235423) under F1
  const f2Reg = await api(env, "/api/auth/register", "POST", {
    full_name: "Trần Hiền",
    phone: "0912000002",
    email: "hien@example.com",
    member_code: "VA01235423",
    sponsor_code: "VA01083806",
    password: "Password123",
  });
  assert.equal(f2Reg.status, 201);
  const f2Id = env.DB._raw
    .prepare("SELECT id FROM members WHERE member_code = 'VA01235423'")
    .get().id;
  await api(
    env,
    "/api/approvals/action",
    "POST",
    { member_id: f2Id, action: "approve" },
    f1Cookie,
  );
  await api(
    env,
    "/api/approvals/action",
    "POST",
    { member_id: f2Id, action: "approve", force_mismatch: true },
    adminCookie,
  );
  const f2Login = await api(env, "/api/auth/login", "POST", {
    identifier: "VA01235423",
    password: "Password123",
  });
  assert.equal(f2Login.status, 200);

  return { adminCookie, f1Cookie, f2Cookie: f2Login.cookie };
}

test("Stage 2 Unit: Pricing Matrix, 4 Income Modes (>50M) & Moxa Gift Thresholds", () => {
  const info = computeCrossTierMatrix(["f1"]);
  assert.equal(info.pv, 55.55);
  assert.equal(info.qualifies_49pv_gift, true);
  assert.ok(
    info.matrix.tier50.retail_profit > info.matrix.tier42.retail_profit,
  );
  assert.ok(
    info.matrix.tier42.retail_profit > info.matrix.tier35.retail_profit,
  );
  assert.ok(
    info.matrix.tier35.retail_profit > info.matrix.tier25.retail_profit,
  );

  assert.equal(
    computeMoxaGifts({
      discountTier: 25,
      retailOrdersPvList: [48],
      totalPv: 48,
    }),
    0,
  );
  assert.equal(
    computeMoxaGifts({
      discountTier: 25,
      retailOrdersPvList: [49],
      totalPv: 49,
    }),
    1,
  );
  assert.equal(computeMoxaGifts({ discountTier: 42, totalPv: 100 }), 1);
  assert.equal(computeMoxaGifts({ discountTier: 42, totalPv: 200 }), 2);
  assert.equal(computeMoxaGifts({ discountTier: 50, totalPv: 200 }), 1);
  assert.equal(computeMoxaGifts({ discountTier: 50, totalPv: 350 }), 2);

  // Wholesale team weighted average (5x25% + 7x35% + 8x42% = 20 downlines) & tier rules
  const duoMatrix = computeCrossTierMatrix([]).matrix;
  const weightedPlan = computeGoalPlan({
    targetIncome: 50000000,
    tier: 50,
    mode: "retail_wholesale",
    comboType: "duo",
    wholesaleTeam: { count25: 5, count35: 7, count42: 8 },
  });
  const expectedAvg = Math.round(
    (5 * duoMatrix.tier50.via_25_net +
      7 * duoMatrix.tier50.via_35_net +
      8 * duoMatrix.tier50.via_42_net) /
      20,
  );
  assert.equal(weightedPlan.wholesaleUnit, expectedAvg);

  const tier25Plan = computeGoalPlan({
    targetIncome: 50000000,
    tier: 25,
    mode: "retail_wholesale",
    comboType: "duo",
    wholesaleTeam: { count25: 5, count35: 7, count42: 8 },
  });
  assert.equal(tier25Plan.wholesaleUnit, 0);
  assert.equal(tier25Plan.monthly.wholesaleBundles, 0);

  const tier35Plan = computeGoalPlan({
    targetIncome: 50000000,
    tier: 35,
    mode: "retail_wholesale",
    comboType: "duo",
    wholesaleTeam: { count25: 5, count35: 7, count42: 8 },
  });
  assert.equal(tier35Plan.wholesaleUnit, duoMatrix.tier35.via_25_net);

  // N-tier Herbalife wholesale tree counter: F1(35%) blocks F2(25%) into 35% bucket; GSV(50%) cuts off branch
  const counted = computeEffectiveWholesaleTeam("/VA0/", 50, [
    { tree_path: "/VA0/VA1/", discount_tier: 25, status: "active" },
    { tree_path: "/VA0/VA2/", discount_tier: 35, status: "active" },
    { tree_path: "/VA0/VA2/VA21/", discount_tier: 25, status: "active" },
    { tree_path: "/VA0/VA3/", discount_tier: 42, status: "active" },
    { tree_path: "/VA0/VA3/VA31/VA311/", discount_tier: 25, status: "active" },
    { tree_path: "/VA0/VA4/", discount_tier: 50, status: "active" },
    { tree_path: "/VA0/VA4/VA41/", discount_tier: 25, status: "active" },
  ]);
  assert.deepEqual(counted, { count25: 1, count35: 2, count42: 2 });

  for (const mode of [
    "retail_only",
    "retail_wholesale",
    "system_50_ro",
    "combined_3_streams",
  ]) {
    const plan = computeGoalPlan({
      targetIncome: 60000000,
      tier: 50,
      mode,
      comboType: "trio",
      recurringCustomers: 5,
      funnelPreset: "mid_15",
    });
    assert.ok(plan.monthly.totalBundles >= 1);
    assert.ok(plan.monthly.invites >= plan.monthly.phones);
    assert.ok(plan.weekly.bundles > 0);
    assert.ok(plan.daily.invites > 0);
  }
});

test("Stage 2 E2E: Goal Commit Roll-Up skips inactive upline & hides target_income_hidden", async () => {
  const DB = createD1Mock();
  const env = makeEnv(DB);
  const { adminCookie, f2Cookie } = await bootstrapTree(env);

  // Set F1 (VA01083806) inactive > 30 days so Roll-Up skips to Super Admin (VA01089766)
  DB._raw
    .prepare(
      "UPDATE members SET updated_at = datetime('now', '-45 days') WHERE member_code = 'VA01083806'",
    )
    .run();

  const commitRes = await api(
    env,
    "/api/goals/commit",
    "POST",
    {
      targetIncome: 65000000,
      tier: 25,
      mode: "combined_3_streams",
      comboType: "duo",
      recurringCustomers: 2,
      funnelPreset: "mid_15",
    },
    f2Cookie,
  );
  assert.equal(commitRes.status, 200);
  assert.equal(commitRes.data.ok, true);
  assert.equal(commitRes.data.notified_upline, "VA01089766");

  const tickRes = await api(
    env,
    "/api/goals/tick",
    "POST",
    { invites_done: 12, phones_done: 5, quality_calls_done: 2 },
    f2Cookie,
  );
  assert.equal(tickRes.status, 200);

  const rollupRes = await api(
    env,
    "/api/goals/rollup",
    "GET",
    null,
    adminCookie,
  );
  assert.equal(rollupRes.status, 200);
  assert.equal(rollupRes.data.ok, true);
  assert.ok(rollupRes.data.members.length >= 1);
  for (const m of rollupRes.data.members) {
    assert.equal(m.target_income_hidden, undefined);
    assert.ok(["on_track", "behind"].includes(m.pace_alert));
  }
});

test("Stage 2 E2E: Leaderboard mandatory 31.60 PV pillar, 1-click approve & Super Admin settings", async () => {
  const DB = createD1Mock();
  const env = makeEnv(DB);
  const { adminCookie, f1Cookie } = await bootstrapTree(env);
  const f1Member = DB._raw
    .prepare("SELECT id FROM members WHERE member_code = 'VA01083806'")
    .get();

  const custRes = await api(
    env,
    "/api/customers",
    "POST",
    {
      name: "Khách Bảng Vàng",
      phone: "0988777666",
      market_source: "hot",
    },
    f1Cookie,
  );
  assert.equal(custRes.status, 201);
  const cust = { id: custRes.data.id };

  const badRes = await api(
    env,
    "/api/leaderboard/orders",
    "POST",
    {
      bundle_type: "duo",
      quantity: 1,
      pv_total: 31.6,
      order_code: "HL-BAD-01",
      has_core_pillar: false,
    },
    f1Cookie,
  );
  assert.equal(badRes.status, 400);

  const goodRes = await api(
    env,
    "/api/leaderboard/orders",
    "POST",
    {
      bundle_type: "custom",
      quantity: 4,
      pv_total: 200,
      order_code: "HL-OK-200",
      has_core_pillar: true,
      customer_id: cust.id,
    },
    f1Cookie,
  );
  assert.equal(goodRes.status, 201);

  const appRes = await api(
    env,
    "/api/leaderboard/approve",
    "POST",
    { order_id: goodRes.data.id, action: "approve" },
    adminCookie,
  );
  assert.equal(appRes.status, 200);

  const updatedCust = DB._raw
    .prepare("SELECT stage FROM customers WHERE id = ?")
    .get(cust.id);
  assert.equal(updatedCust.stage, "converted");
  const updatedAff = DB._raw
    .prepare(
      "SELECT status FROM affiliate_attributions WHERE owner_member_id = ?",
    )
    .get(f1Member.id);
  assert.equal(updatedAff.status, "converted");

  const lbRes = await api(env, "/api/leaderboard", "GET", null, f1Cookie);
  assert.equal(lbRes.status, 200);
  assert.equal(lbRes.data.top10[0].moxa_gifts, 1);
  assert.equal(lbRes.data.all_participants.length, 1);

  const forbiddenSet = await api(
    env,
    "/api/leaderboard/settings",
    "POST",
    { fund_get_pct: 50, fund_awt_pct: 30, fund_wt_pct: 20 },
    f1Cookie,
  );
  assert.equal(forbiddenSet.status, 403);

  const okSet = await api(
    env,
    "/api/leaderboard/settings",
    "POST",
    {
      gift_cost: 120000,
      milestone_retail: 49,
      milestone_42: 100,
      milestone_50_1: 200,
      milestone_50_2: 350,
      fund_get_pct: 50,
      fund_awt_pct: 30,
      fund_wt_pct: 20,
    },
    adminCookie,
  );
  assert.equal(okSet.status, 200);
});

test("Stage 2 E2E: Scripts list (55 seeded) & Compliance Checker", async () => {
  const DB = createD1Mock();
  const env = makeEnv(DB);
  const { f1Cookie } = await bootstrapTree(env);

  const allRes = await api(env, "/api/scripts", "GET", null, f1Cookie);
  assert.equal(allRes.status, 200);
  assert.equal(allRes.data.scripts.length, 55);

  const objRes = await api(
    env,
    "/api/scripts?category=objection",
    "GET",
    null,
    f1Cookie,
  );
  assert.equal(objRes.data.scripts.length, 30);

  const badCheck = await api(
    env,
    "/api/scripts/compliance-check",
    "POST",
    { text: "Cam kết chữa khỏi dứt điểm thoát vị đĩa đệm" },
    f1Cookie,
  );
  assert.equal(badCheck.status, 200);
  assert.equal(badCheck.data.ok, true);
  assert.equal(badCheck.data.compliant, false);
  assert.ok(badCheck.data.violations.length >= 1);

  const goodCheck = await api(
    env,
    "/api/scripts/compliance-check",
    "POST",
    { text: "Bổ sung dinh dưỡng hỗ trợ sức khỏe hệ xương khớp" },
    f1Cookie,
  );
  assert.equal(goodCheck.status, 200);
  assert.equal(goodCheck.data.ok, true);
  assert.equal(goodCheck.data.compliant, true);
});
