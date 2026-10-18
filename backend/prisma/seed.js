const { PrismaClient } = require('@prisma/client');
const seedBase = require('./seeds/base');
const optionalRequire = require('../src/utils/optionalRequire');

const seedAcademic = optionalRequire(`${__dirname}/seeds/academic`);

const prisma = new PrismaClient();

const main = async () => {
  const base = await seedBase(prisma);
  if (seedAcademic) await seedAcademic(prisma, base);
  console.log('Seed dữ liệu SAMS hoàn tất');
};

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
