import fs from "node:fs";
import path from "node:path";

/** Preserve order/product IDs and prices while upgrading the public brand. */
export function migratePurposeBrand(db, dataDir) {
  if (db.pragma("user_version", { simple: true }) >= 3) return;
  db.transaction(() => {
    for (const [oldSlug, slug, tagline] of [
      [
        "daily-discipline-planner",
        "the-hard-thing-first",
        "Small steps. Big changes.",
      ],
      [
        "daily-discipline-planner-premium",
        "the-hard-thing-first-premium",
        "A complete system for purposeful progress.",
      ],
    ]) {
      db.prepare(
        "UPDATE products SET slug=?,name='The Hard Thing First',tagline=? WHERE slug=?",
      ).run(slug, tagline, oldSlug);
    }
    db.prepare(
      "INSERT INTO activity_logs(user_id,action,detail) VALUES(NULL,'site.updated','Purpose Beyond Categories — product identities and prices preserved')",
    ).run();
    db.pragma("user_version = 3");
  })();
  // Only replace the original shipped sample PDFs, never an unrelated uploaded file.
  for (const filename of [
    "planner-standard.pdf",
    "planner-premium.pdf",
    "starting-small.pdf",
  ]) {
    const destination = path.join(dataDir, "downloads", filename);
    const bundled = path.resolve("resources/downloads", filename);
    if (!fs.existsSync(bundled)) continue;
    const original = fs.existsSync(destination)
      ? fs.readFileSync(destination)
      : null;
    if (
      !original ||
      original.includes(Buffer.from("Daily Discipline Planner")) ||
      (filename === "starting-small.pdf" &&
        original.includes(Buffer.from("Your First Small Step")))
    )
      fs.copyFileSync(bundled, destination);
  }
}
