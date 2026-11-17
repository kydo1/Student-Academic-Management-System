import client, { unwrap, unwrapList } from './client';

export const scoresApi = {
  list: async (params) => unwrapList(await client.get('/scores', { params })),
  mine: async (params) => unwrap(await client.get('/scores/me', { params })),
  lock: async (id, isLocked) => unwrap(await client.patch(`/scores/${id}/lock`, { isLocked })),
  sectionScores: async (sectionId) => unwrap(await client.get(`/course-sections/${sectionId}/scores`)),
  saveSectionScores: async (sectionId, items) => unwrap(await client.put(`/course-sections/${sectionId}/scores`, { items })),
  lockSection: async (sectionId, isLocked) => unwrap(await client.patch(`/course-sections/${sectionId}/scores/lock`, { isLocked })),
};
