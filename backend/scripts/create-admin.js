// Create (or promote) an admin account from the command line.
//   npm run admin:create -- you@example.com "StrongPassword1" "First" "Last"
import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const [email, password, firstName = "Admin", lastName = ""] = process.argv.slice(2);
if (!email || !password || password.length < 8) {
  console.error('Usage: npm run admin:create -- <email> <password (min 8 chars)> ["First"] ["Last"]');
  process.exit(1);
}
const prisma = new PrismaClient();
const passwordHash = await bcrypt.hash(password, 10);
const user = await prisma.user.upsert({
  where: { email: email.toLowerCase() },
  update: { role: "ADMIN", passwordHash },
  create: { email: email.toLowerCase(), firstName, lastName, role: "ADMIN", passwordHash },
});
console.log(`Admin ready: ${user.email}`);
await prisma.$disconnect();
