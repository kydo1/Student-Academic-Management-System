import client, { unwrap, unwrapList } from './client';

export const buildCrudApi = (resource) => ({
  list: async (params) => unwrapList(await client.get(resource, { params })),
  get: async (id) => unwrap(await client.get(`${resource}/${id}`)),
  create: async (data) => unwrap(await client.post(resource, data)),
  update: async (id, data) => unwrap(await client.patch(`${resource}/${id}`, data)),
  remove: async (id) => {
    const response = await client.delete(`${resource}/${id}`);
    return response.status === 204 ? null : unwrap(response);
  },
});
