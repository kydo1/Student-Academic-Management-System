const { PrismaClient } = require('@prisma/client');
const { execSync } = require('child_process');

const prisma = new PrismaClient();

const main = async () => {
  const userCount = await prisma.user.count();
  await prisma.$disconnect();
  if (userCount === 0) {
    execSync('node prisma/seed.js', { stdio: 'inherit' });
  } else {
    console.log('Database đã có dữ liệu, bỏ qua seed');
  }
};

main();
