import client, { unwrap } from './client';
import { buildCrudApi } from './crud';

export const classesApi = {
  ...buildCrudApi('/classes'),
  students: async (id) => unwrap(await client.get(`/classes/${id}/students`)),
  setAdvisor: async (id, advisorId) => unwrap(await client.patch(`/classes/${id}/advisor`, { advisorId })),
};
