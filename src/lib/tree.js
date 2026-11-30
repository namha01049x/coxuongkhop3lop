// Cây phân cấp tree_path: chống vòng lặp & tự động nối lại nhánh khi tuyến trên đăng ký sau (S11)

/**
 * Kiểm tra tránh vòng lặp cây (tự bảo trợ hoặc sponsor nằm dưới chính member).
 * @param {string} sponsorTreePath
 * @param {string} memberCode
 * @returns {boolean}
 */
export function wouldCreateCycle(sponsorTreePath, memberCode) {
  if (!sponsorTreePath || !memberCode) return false;
  return sponsorTreePath.includes(`/${memberCode.toUpperCase()}/`);
}

/**
 * Khi một người bảo trợ được duyệt active, tự động nối lại cây con đã đăng ký trước đó (S11).
 * @param {any} db
 * @param {{ member_code: string, tree_path: string }} sponsorMember
 */
export async function relinkDownlines(db, sponsorMember) {
  const { results } = await db
    .prepare('SELECT id, member_code, tree_path FROM members WHERE sponsor_code = ? AND member_code != ?')
    .bind(sponsorMember.member_code, sponsorMember.member_code)
    .all();

  let updated = 0;
  for (const child of results || []) {
    const expectedPrefix = `${sponsorMember.tree_path}${child.member_code}/`;
    if (child.tree_path === expectedPrefix) continue;

    // Cập nhật chính child và toàn bộ nhánh con của child
    const oldPrefix = child.tree_path;
    await db
      .prepare(`UPDATE members SET tree_path = ?, updated_at = datetime('now') WHERE id = ?`)
      .bind(expectedPrefix, child.id)
      .run();

    const descendants = await db
      .prepare('SELECT id, tree_path FROM members WHERE tree_path LIKE ? AND id != ?')
      .bind(`${oldPrefix}%`, child.id)
      .all();

    for (const desc of descendants.results || []) {
      const nextPath = expectedPrefix + desc.tree_path.slice(oldPrefix.length);
      await db
        .prepare(`UPDATE members SET tree_path = ?, updated_at = datetime('now') WHERE id = ?`)
        .bind(nextPath, desc.id)
        .run();
    }
    updated++;
  }
  return updated;
}
