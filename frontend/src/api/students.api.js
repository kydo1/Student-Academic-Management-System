import client, { unwrap } from './client';
import { buildCrudApi } from './crud';

export const studentsApi = {
  ...buildCrudApi('/students'),
  academicProfile: async (id) => unwrap(await client.get(`/students/${id}/academic-profile`)),
};
