import { execSync } from 'node:child_process';

export default function setup() {
  const env = { ...process.env, DATABASE_URL: 'mysql://root:root@localhost:3306/sams_test' };
  execSync('npx prisma migrate deploy', { stdio: 'pipe', env });
}
