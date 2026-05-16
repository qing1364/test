import bcrypt from "bcryptjs";
import { PrismaClient, UserRole } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash("Admin123456!", 12);

  const org = await prisma.organization.upsert({
    where: { slug: "demo-fashion" },
    update: {},
    create: {
      name: "演示服装客户",
      slug: "demo-fashion",
      planName: "试点套餐",
      monthlyImageCap: 200,
      monthlyVideoCap: 100,
      maxConcurrent: 2
    }
  });

  const admin = await prisma.user.upsert({
    where: { email: "admin@example.com" },
    update: {},
    create: {
      email: "admin@example.com",
      name: "平台管理员",
      passwordHash
    }
  });

  await prisma.membership.upsert({
    where: {
      organizationId_userId: {
        organizationId: org.id,
        userId: admin.id
      }
    },
    update: { role: UserRole.PLATFORM_ADMIN },
    create: {
      organizationId: org.id,
      userId: admin.id,
      role: UserRole.PLATFORM_ADMIN
    }
  });

  await prisma.quotaUsage.upsert({
    where: {
      organizationId_period: {
        organizationId: org.id,
        period: new Date().toISOString().slice(0, 7)
      }
    },
    update: {},
    create: {
      organizationId: org.id,
      period: new Date().toISOString().slice(0, 7)
    }
  });

  console.log("Seeded admin@example.com / Admin123456!");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
