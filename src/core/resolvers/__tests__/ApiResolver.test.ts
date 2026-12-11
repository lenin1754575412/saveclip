import { AppError } from '../../api/errors';
import { createHttpClient } from '../../api/httpClient';
import { createApiResolver } from '../ApiResolver';

describe('ApiResolver', () => {
  it('accepts a result containing only locked premium formats', async () => {
    const client = createHttpClient('https://resolver.example.com');
    const lockedFormats = [
      { id: 'h720', mediaType: 'video', height: 720, quality: '720p', sizeBytes: null },
    ];
    client.defaults.adapter = async (config) => ({
      data: {
        id: 'test',
        platform: 'youtube',
        title: 'Video',
        formats: [],
        lockedFormats,
      },
      status: 200,
      statusText: 'OK',
      headers: {},
      config,
    });
    const resolver = createApiResolver({
      baseURL: 'https://resolver.example.com',
      client,
      getAuthorization: async () => ({ Authorization: 'Bearer test-device' }),
    });

    await expect(
      resolver.resolve({ url: 'https://www.youtube.com/watch?v=test', platform: 'youtube' }),
    ).resolves.toMatchObject({ formats: [], lockedFormats });
  });

  it('does not retry a failed resolve automatically', async () => {
    const client = createHttpClient('https://resolver.example.com');
    const post = jest.spyOn(client, 'post').mockRejectedValue(new AppError('NO_NETWORK'));
    const resolver = createApiResolver({
      baseURL: 'https://resolver.example.com',
      client,
      getAuthorization: async () => ({ Authorization: 'Bearer test-device' }),
    });

    await expect(
      resolver.resolve({ url: 'https://www.youtube.com/watch?v=test', platform: 'youtube' }),
    ).rejects.toMatchObject({ code: 'NO_NETWORK' });
    expect(post).toHaveBeenCalledTimes(1);
  });
});
