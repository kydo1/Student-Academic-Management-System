import client, { unwrap, unwrapList } from './client';

export const courseSectionsApi = {
  list: async (params) => unwrapList(await client.get('/course-sections', { params })),
  listOpen: async (params) => unwrap(await client.get('/course-sections/open', { params })),
  listMine: async (params) => unwrap(await client.get('/teachers/me/course-sections', { params })),
  get: async (id) => unwrap(await client.get(`/course-sections/${id}`)),
  students: async (id) => unwrap(await client.get(`/course-sections/${id}/students`)),
  create: async (payload) => unwrap(await client.post('/course-sections', payload)),
  update: async (id, payload) => unwrap(await client.patch(`/course-sections/${id}`, payload)),
  remove: async (id) => client.delete(`/course-sections/${id}`),
};
