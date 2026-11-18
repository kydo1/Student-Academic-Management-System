import client, { unwrap } from './client';
import { buildCrudApi } from './crud';

export const semestersApi = {
  ...buildCrudApi('/semesters'),
  current: async () => unwrap(await client.get('/semesters/current')),
  changeStatus: async (id, status) => unwrap(await client.patch(`/semesters/${id}/status`, { status })),
};
