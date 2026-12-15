import { ensureDemoBusiness, resetAndSeedDemoBusiness } from "../src/lib/demo-seed";
import { prisma } from "../src/lib/db";

async function main() {
  const shouldReset = process.argv.includes("--reset");
  const result = shouldReset
    ? await resetAndSeedDemoBusiness()
    : await ensureDemoBusiness();

  console.log(
    `Seeded fictional demo business (${result.slug}) for owner ${result.ownerEmail}`
  );
}

main()
  .catch((err) => {
    console.error("Failed to seed database:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
