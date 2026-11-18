// Staging only: replace the shared demo password with a random one per account.
// Usage: DATABASE_URL=... node scripts/staging/rotate-passwords.mjs <output-file>
import postgres from "postgres";
import { hash } from "bcryptjs";
import { randomInt } from "node:crypto";
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";

const out = process.argv[2];
if (!out || !process.env.DATABASE_URL) throw new Error("usage: DATABASE_URL=... node rotate-passwords.mjs <file>");
const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
const pw = () => Array.from({ length: 14 }, () => alphabet[randomInt(alphabet.length)]).join("") + "!7";
const sql = postgres(process.env.DATABASE_URL, { max: 1 });
try {
  const users = await sql`select id, email from users where password_hash is not null order by email`;
  const lines = ["# STAGING credentials - local file, never commit or paste into chat", "# email<TAB>password"];
  for (const u of users) {
    const p = pw();
    await sql`update users set password_hash = ${await hash(p, 12)}, session_version = session_version + 1, updated_at = now() where id = ${u.id}`;
    lines.push(`${u.email}\t${p}`);
  }
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, lines.join("\n") + "\n");
  console.log(`rotated ${users.length} accounts -> ${out}`);
} finally {
  await sql.end();
}
