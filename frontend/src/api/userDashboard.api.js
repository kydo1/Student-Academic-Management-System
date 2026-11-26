import client, { unwrap } from './client';

export const userDashboardApi = {
  teacher: async () => unwrap(await client.get('/dashboard/teacher')),
  student: async () => unwrap(await client.get('/dashboard/student')),
};
