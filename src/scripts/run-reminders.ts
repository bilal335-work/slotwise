import { prisma } from "../lib/db";
import { processDueReminders } from "../lib/reminders/service";

async function main() {
  const result = await processDueReminders();
  console.log(`Processed ${result.processed} due reminder(s).`);
}

main()
  .catch((err) => {
    console.error("Reminder worker failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
