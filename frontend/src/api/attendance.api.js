import client, { unwrap } from './client';

export const attendanceApi = {
  sessions: async (sectionId) => unwrap(await client.get(`/course-sections/${sectionId}/attendance-sessions`)),
  createSession: async (sectionId, payload) => unwrap(await client.post(`/course-sections/${sectionId}/attendance-sessions`, payload)),
  summary: async (sectionId) => unwrap(await client.get(`/course-sections/${sectionId}/attendance-summary`)),
  session: async (sessionId) => unwrap(await client.get(`/attendance-sessions/${sessionId}`)),
  saveRecords: async (sessionId, items) => unwrap(await client.put(`/attendance-sessions/${sessionId}/records`, { items })),
  removeSession: async (sessionId) => client.delete(`/attendance-sessions/${sessionId}`),
  mine: async (params) => unwrap(await client.get('/attendance/me', { params })),
};
