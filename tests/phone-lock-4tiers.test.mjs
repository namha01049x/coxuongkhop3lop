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
          return stmt.get(...bound) || null;
        },
        async all() {
          return { results: stmt.all(...bound) };
        },
        async run() {
          const info = stmt.run(...bound);
          return {
            meta: { last_row_id: info.lastInsertRowid, changes: info.changes },
          };
        },
      };
    },
    _raw: db,
  };
}

const ENV = {
  SESSION_SECRET: "test-secret-key-4tiers",
  DATA_ENCRYPTION_KEY: "test-aes-key-4tiers",
  TURNSTILE_SECRET: "mock",
  ORIGIN_ALLOWLIST: "https://coxuongkhop3lop.com",
};

async function req(env, path, method = "GET", body = null, cookie = "") {
  const headers = { Origin: "https://coxuongkhop3lop.com" };
  if (body) headers["Content-Type"] = "application/json";
  if (cookie) headers.Cookie = cookie;
  return worker.fetch(
    new Request(`https://coxuongkhop3lop.com${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    }),
    env,
  );
}

async function loginAs(env, identifier, password) {
  const res = await req(env, "/api/auth/login", "POST", {
    identifier,
    password,
  });
  assert.equal(res.status, 200);
  return (res.headers.get("Set-Cookie") || "").split(";")[0];
}

test("Bộ Luật 4 Tầng: Nóng tối đa 30 người, Ấm/Lạnh gia hạn 1 lần +30d, Khách lẻ cuốn chiếu 90d & Thẻ TV Herbalife", async () => {
  const DB = createD1Mock();
  const env = { ...ENV, DB };

  // Bootstrap Super Admin VA01089766 + tạo tuyến dưới B
  await req(env, "/api/auth/register", "POST", {
    full_name: "Lê Phương Lan",
    phone: "0981501865",
    email: "lan@test.local",
    member_code: "VA01089766",
    sponsor_code: "VA01089766",
    password: "Password123",
  });
  const leaderCookie = await loginAs(env, "VA01089766", "Password123");
  await req(env, "/api/auth/register", "POST", {
    full_name: "Tuyến Dưới B",
    phone: "0911222333",
    email: "b@test.local",
    member_code: "VNY999001",
    sponsor_code: "VA01089766",
    password: "Password123",
  });
  const memberB = DB._raw
    .prepare("SELECT id FROM members WHERE member_code = 'VNY999001'")
    .get();
  DB._raw
    .prepare("UPDATE members SET status = 'active' WHERE id = ?")
    .run(memberB.id);
  const bCookie = await loginAs(env, "VNY999001", "Password123");

  // 1) Tầng 1: Thị trường Nóng tối đa 30 người & khóa dài hạn
  for (let i = 1; i <= 30; i++) {
    const phone = `0901000${String(i).padStart(3, "0")}`;
    const r = await req(
      env,
      "/api/customers",
      "POST",
      { name: `Người thân ${i}`, phone, market_source: "hot" },
      bCookie,
    );
    assert.equal(r.status, 201);
  }
  const overHot = await req(
    env,
    "/api/customers",
    "POST",
    { name: "Người thân 31", phone: "0901000031", market_source: "hot" },
    bCookie,
  );
  assert.equal(overHot.status, 400);

  // Leader tra cứu SĐT Nóng của B -> phải báo đang khóa dài hạn
  const chkHot = await req(
    env,
    "/api/affiliate/check-phone?phone=0901000001",
    "GET",
    null,
    leaderCookie,
  );
  const chkHotData = await chkHot.json();
  assert.equal(chkHotData.available, false);
  assert.equal(chkHotData.lock_tier, "hot_active");

  // 2) Tầng 2: Ấm/Lạnh/Online khóa 90 ngày + gia hạn 1 lần duy nhất +30 ngày (khi còn <= 15 ngày & có chăm sóc)
  const warmRes = await req(
    env,
    "/api/customers",
    "POST",
    { name: "Khách Ấm", phone: "0988777666", market_source: "warm" },
    bCookie,
  );
  assert.equal(warmRes.status, 201);
  const warmData = await warmRes.json();

  // Chưa đến hạn <= 15 ngày -> từ chối gia hạn
  const tooEarly = await req(
    env,
    `/api/customers/${warmData.id}/extend-30d`,
    "POST",
    {},
    bCookie,
  );
  assert.equal(tooEarly.status, 400);

  // Mô phỏng đã đến ngày 80 (còn 10 ngày) nhưng chưa có chăm sóc trong 30 ngày gần nhất -> từ chối
  const tenDaysLater = new Date(Date.now() + 10 * 86400_000).toISOString();
  const fortyDaysAgo = new Date(Date.now() - 40 * 86400_000).toISOString();
  DB._raw
    .prepare(
      "UPDATE affiliate_attributions SET locked_until = ?, last_care_at = ? WHERE owner_member_id = ? AND phone_hash = (SELECT phone_hash FROM customers WHERE id = ?)",
    )
    .run(tenDaysLater, fortyDaysAgo, memberB.id, warmData.id);

  const noCareExt = await req(
    env,
    `/api/customers/${warmData.id}/extend-30d`,
    "POST",
    {},
    bCookie,
  );
  assert.equal(noCareExt.status, 400);

  // Có tương tác chăm sóc trong 30 ngày gần nhất -> cho phép gia hạn +30 ngày lần 1
  DB._raw
    .prepare(
      "UPDATE affiliate_attributions SET last_care_at = datetime('now') WHERE owner_member_id = ? AND phone_hash = (SELECT phone_hash FROM customers WHERE id = ?)",
    )
    .run(memberB.id, warmData.id);
  const extOk = await req(
    env,
    `/api/customers/${warmData.id}/extend-30d`,
    "POST",
    {},
    bCookie,
  );
  assert.equal(extOk.status, 200);
  const extData = await extOk.json();
  assert.ok(extData.days_left >= 39 && extData.days_left <= 41);

  // Cố gia hạn lần 2 -> bị chặn tuyệt đối
  const extSecond = await req(
    env,
    `/api/customers/${warmData.id}/extend-30d`,
    "POST",
    {},
    bCookie,
  );
  assert.equal(extSecond.status, 400);

  // Hết 120 ngày -> cron tự mở khóa
  const expiredAt = new Date(Date.now() - 2 * 86400_000).toISOString();
  DB._raw
    .prepare(
      "UPDATE affiliate_attributions SET locked_until = ? WHERE owner_member_id = ? AND phone_hash = (SELECT phone_hash FROM customers WHERE id = ?)",
    )
    .run(expiredAt, memberB.id, warmData.id);
  await runDailyCron(env);
  const chkAfter120 = await req(
    env,
    "/api/affiliate/check-phone?phone=0988777666",
    "GET",
    null,
    leaderCookie,
  );
  assert.equal((await chkAfter120.json()).available, true);

  // 3) Tầng 3: Khách lẻ Đã Mua (Bảng vàng duyệt đơn -> cuốn chiếu 90 ngày; quá 90 ngày không tái mua -> tự mở)
  const retailRes = await req(
    env,
    "/api/customers",
    "POST",
    {
      name: "Khách Lẻ",
      phone: "0977555444",
      market_source: "online_affiliate",
    },
    bCookie,
  );
  const retailCust = await retailRes.json();
  const orderRes = await req(
    env,
    "/api/leaderboard/orders",
    "POST",
    {
      customer_id: retailCust.id,
      bundle_type: "duo",
      quantity: 1,
      pv_total: 31.6,
      order_code: "VAT-2026-001",
    },
    bCookie,
  );
  const orderId = (await orderRes.json()).id;
  await req(
    env,
    "/api/leaderboard/approve",
    "POST",
    { order_id: orderId, action: "approved" },
    leaderCookie,
  );

  const retailAttr = DB._raw
    .prepare(
      "SELECT status, lock_tier, locked_until FROM affiliate_attributions WHERE owner_member_id = ? AND phone_hash = (SELECT phone_hash FROM customers WHERE id = ?)",
    )
    .get(memberB.id, retailCust.id);
  assert.equal(retailAttr.status, "converted");
  assert.equal(retailAttr.lock_tier, "converted_90d");
  const retailDays = Math.ceil(
    (new Date(retailAttr.locked_until).getTime() - Date.now()) / 86400_000,
  );
  assert.ok(retailDays >= 89 && retailDays <= 91);

  // Quá 90 ngày không tái mua -> cron tự mở khóa để thành viên khác chăm lại
  DB._raw
    .prepare(
      "UPDATE affiliate_attributions SET locked_until = ? WHERE owner_member_id = ? AND phone_hash = (SELECT phone_hash FROM customers WHERE id = ?)",
    )
    .run(expiredAt, memberB.id, retailCust.id);
  await runDailyCron(env);
  const chkRetailExpired = await req(
    env,
    "/api/affiliate/check-phone?phone=0977555444",
    "GET",
    null,
    leaderCookie,
  );
  assert.equal((await chkRetailExpired.json()).available, true);

  // 4) Tầng 4: Đã mở thẻ Thành viên Herbalife -> khóa theo Cây Bảo Trợ, cron không bao giờ mở cho nhánh ngang
  const markRes = await req(
    env,
    `/api/customers/${retailCust.id}/mark-herbalife-member`,
    "POST",
    { herbalife_member_code: "VNY888777" },
    bCookie,
  );
  assert.equal(markRes.status, 200);
  await runDailyCron(env);
  const chkMember = await req(
    env,
    "/api/affiliate/check-phone?phone=0977555444",
    "GET",
    null,
    leaderCookie,
  );
  const chkMemberData = await chkMember.json();
  assert.equal(chkMemberData.available, false);
  assert.equal(chkMemberData.lock_tier, "herbalife_member");

  // 5) Sửa an toàn (không ảnh hưởng khóa 90 ngày) & Xóa chỉ trong 24 giờ từ khi tạo
  const editTestCustRes = await req(
    env,
    "/api/customers",
    "POST",
    {
      name: "Khách Test Sửa",
      phone: "0966111222",
      market_source: "warm",
      joint_issue: "Đau vai",
    },
    bCookie,
  );
  assert.equal(editTestCustRes.status, 201);
  const { id: editCustId } = await editTestCustRes.json();

  const patchRes = await req(
    env,
    `/api/customers/${editCustId}`,
    "PATCH",
    {
      name: "Chị Test Đã Sửa",
      joint_issue: "Đau vai gáy",
      health_notes: "Dạ dày nhạy cảm",
      market_source: "hot",
      phone: "0999888777",
    },
    bCookie,
  );
  assert.equal(patchRes.status, 200);

  const listAfterPatch = await (
    await req(env, "/api/customers", "GET", null, bCookie)
  ).json();
  const patched = listAfterPatch.customers.find((c) => c.id === editCustId);
  assert.equal(patched.name, "Chị Test Đã Sửa");
  assert.equal(patched.joint_issue, "Đau vai gáy");
  assert.equal(patched.market_source, "warm");
  assert.equal(patched.lock_tier, "standard_90d");
  assert.equal(patched.can_delete_24h, true);

  // Giả lập khách đã tạo quá 24 giờ -> không được phép xóa (403)
  DB._raw
    .prepare(
      "UPDATE customers SET created_at = datetime('now', '-25 hours') WHERE id = ?",
    )
    .run(editCustId);
  const delExpiredRes = await req(
    env,
    `/api/customers/${editCustId}`,
    "DELETE",
    null,
    bCookie,
  );
  assert.equal(delExpiredRes.status, 403);

  // Khách mới tạo (< 24h) -> được xóa và mở khóa SĐT ngay
  const delFreshRes = await req(
    env,
    "/api/customers",
    "POST",
    { name: "Khách Nhập Nhầm", phone: "0966333444", market_source: "warm" },
    bCookie,
  );
  const { id: freshId } = await delFreshRes.json();
  const delOkRes = await req(
    env,
    `/api/customers/${freshId}`,
    "DELETE",
    null,
    bCookie,
  );
  assert.equal(delOkRes.status, 200);
  const chkAfterDel = await (
    await req(
      env,
      "/api/affiliate/check-phone?phone=0966333444",
      "GET",
      null,
      leaderCookie,
    )
  ).json();
  assert.equal(chkAfterDel.available, true);
});
