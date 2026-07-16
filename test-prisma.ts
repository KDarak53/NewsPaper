import { PrismaClient } from "@prisma/client";

try {
  console.log("Initializing PrismaClient...");
  const prisma = new PrismaClient();
  console.log("Prisma initialized successfully!");
  
  async function test() {
    const uploads = await prisma.upload.findMany();
    console.log("Uploads count:", uploads.length);
  }
  
  test().catch(console.error).finally(() => prisma.$disconnect());
} catch (e) {
  console.error("Initialization error:", e);
}
