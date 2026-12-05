import { loadEnv } from "./load-env";

async function main() {
  loadEnv();
  const { processPendingJobs } = await import("../src/lib/jobs");
  const { prisma } = await import("../src/lib/prisma");
  const results = await processPendingJobs();
  console.log(`Processed ${results.length} job(s).`);
  for (const result of results) {
    const error = "error" in result && result.error ? ` ${result.error}` : "";
    console.log(`${result.id} ${result.status}${error}`);
  }
  await prisma.$disconnect();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
