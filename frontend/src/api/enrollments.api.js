import client, { unwrap, unwrapList } from './client';

export const enrollmentsApi = {
  list: async (params) => unwrapList(await client.get('/enrollments', { params })),
  create: async (payload) => unwrap(await client.post('/enrollments', payload)),
  mine: async (params) => unwrap(await client.get('/enrollments/me', { params })),
  timetable: async (params) => unwrap(await client.get('/enrollments/me/timetable', { params })),
  register: async (courseSectionId) => unwrap(await client.post('/enrollments/register', { courseSectionId })),
  drop: async (id) => unwrap(await client.post(`/enrollments/${id}/drop`)),
};
