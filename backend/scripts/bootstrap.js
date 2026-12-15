// Runs before the dev server: applies migrations and seeds demo data when the database is empty.
import "dotenv/config";
import { spawnSync } from "node:child_process";
import { PrismaClient } from "@prisma/client";

const run = (cmd, args) => {
  const r = spawnSync(cmd, args, { stdio: "inherit", shell: true });
  if (r.status !== 0) process.exit(r.status ?? 1);
};

run("npx", ["prisma", "generate"]);
console.log("[bootstrap] Applying database migrations…");
run("npx", ["prisma", "migrate", "deploy"]);

const prisma = new PrismaClient();
const users = await prisma.user.count();
await prisma.$disconnect();
if (users === 0) {
  console.log("[bootstrap] Empty database — seeding demo data…");
  const seeded = spawnSync("node", ["prisma/seed.js"], { stdio: "inherit" });
  if (seeded.status !== 0) console.warn("[bootstrap] Seeding skipped. Create an admin with: npm run admin:create -- <email> <password>");
} else {
  console.log(`[bootstrap] ${users} users already in the database — skipping seed (run \`npm run db:seed\` to reset demo data).`);
}
