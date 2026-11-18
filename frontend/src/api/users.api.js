import client, { unwrap, unwrapList } from './client';

export const usersApi = {
  list: async (params) => unwrapList(await client.get('/users', { params })),
  create: async (data) => unwrap(await client.post('/users', data)),
  setStatus: async (id, isActive) => unwrap(await client.patch(`/users/${id}/status`, { isActive })),
  resetPassword: async (id) => unwrap(await client.post(`/users/${id}/reset-password`)),
};
