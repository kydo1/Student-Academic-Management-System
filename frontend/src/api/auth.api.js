import client, { unwrap } from './client';

export const authApi = {
  me: async () => unwrap(await client.get('/auth/me')),
  changePassword: async (data) => unwrap(await client.patch('/auth/change-password', data)),
  updateProfile: async (data) => unwrap(await client.patch('/auth/profile', data)),
};
