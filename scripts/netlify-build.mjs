import fs from "fs";
import { execSync } from "child_process";

function run(cmd, extraEnv = {}) {
  console.log(`\n> ${cmd}`);
  execSync(cmd, {
    stdio: "inherit",
    env: { ...process.env, ...extraEnv },
  });
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function main() {
  fs.copyFileSync("prisma/schema.postgres.prisma", "prisma/schema.prisma");
  run("npx prisma generate");

  // Prefer unpooled/direct URL for Prisma schema push on Neon/Vercel
  const pushUrl =
    process.env.DATABASE_URL_UNPOOLED ||
    process.env.POSTGRES_URL_NON_POOLING ||
    process.env.DATABASE_URL ||
    process.env.POSTGRES_PRISMA_URL ||
    process.env.POSTGRES_URL ||
    "";

  const appDbUrl =
    process.env.DATABASE_URL ||
    process.env.POSTGRES_PRISMA_URL ||
    pushUrl;

  const sourceName = process.env.DATABASE_URL_UNPOOLED
    ? "DATABASE_URL_UNPOOLED"
    : process.env.POSTGRES_URL_NON_POOLING
      ? "POSTGRES_URL_NON_POOLING"
      : process.env.DATABASE_URL
        ? "DATABASE_URL"
        : process.env.POSTGRES_PRISMA_URL
          ? "POSTGRES_PRISMA_URL"
          : process.env.POSTGRES_URL
            ? "POSTGRES_URL"
            : "NONE";
  console.log(`[Build] Detected DB env var: ${sourceName}`);

  if (pushUrl.startsWith("postgres://") || pushUrl.startsWith("postgresql://")) {
    let pushed = false;
    for (let attempt = 1; attempt <= 4; attempt++) {
      try {
        console.log(`\n[Build] Pushing Prisma schema (attempt ${attempt}/4)...`);
        run("npx prisma db push --skip-generate", { DATABASE_URL: pushUrl });
        pushed = true;
        break;
      } catch (err) {
        console.warn(`[Build] prisma db push attempt ${attempt} failed, retrying in 4s...`);
        if (attempt === 4) {
          throw err;
        }
        await sleep(4000);
      }
    }

    if (pushed) {
      run("npx tsx prisma/bootstrap.ts", { DATABASE_URL: appDbUrl });
    }
  } else {
    console.warn(
      "\n[Build] WARNING: No PostgreSQL DATABASE_URL found. Skipping prisma db push and initial seed.\n"
    );
  }

  run("npm run build");
}

main().catch((err) => {
  console.error("Build script failed:", err);
  process.exit(1);
});
