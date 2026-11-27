import client, { unwrap } from './client';

export const adminDashboardApi = {
  get: async () => unwrap(await client.get('/dashboard/admin')),
};
