import client, { unwrap } from './client';

export const publicApi = {
  overview: async () => unwrap(await client.get('/public/overview')),
};
