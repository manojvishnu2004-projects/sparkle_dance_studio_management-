import fs from "fs";
import { execSync } from "child_process";

function run(cmd) {
  console.log(`\n> ${cmd}`);
  execSync(cmd, { stdio: "inherit" });
}

fs.copyFileSync("prisma/schema.postgres.prisma", "prisma/schema.prisma");
run("npx prisma generate");

const dbUrl = process.env.DATABASE_URL || "";
if (dbUrl.startsWith("postgres://") || dbUrl.startsWith("postgresql://")) {
  run("npx prisma db push --skip-generate");
  run("npx tsx prisma/bootstrap.ts");
} else {
  console.warn(
    "\n[Netlify Build] WARNING: DATABASE_URL is not set to a PostgreSQL URL. Skipping prisma db push and initial seed.\n"
  );
}

run("npm run build");
