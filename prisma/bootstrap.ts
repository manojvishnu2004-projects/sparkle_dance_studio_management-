import { PrismaClient } from "@prisma/client";
import { execSync } from "child_process";

const prisma = new PrismaClient();

async function run() {
  try {
    const userCount = await prisma.user.count();
    if (userCount > 0) {
      console.log(`Database already initialized (${userCount} users). Skipping seed.`);
      return;
    }
    console.log("Empty database detected — running initial seed...");
    execSync("npx tsx prisma/seed.ts", { stdio: "inherit" });
  } finally {
    await prisma.$disconnect();
  }
}

run().catch((err) => {
  console.error("Bootstrap check error:", err);
  process.exit(1);
});
