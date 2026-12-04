const mockQueueState = {
  items: [] as Record<string, unknown>[],
  add: jest.fn((item: Record<string, unknown>) => {
    mockQueueState.items.push(item);
  }),
};

jest.mock('@/features/downloads/store/queue.store', () => ({
  useQueueStore: { getState: () => mockQueueState },
}));

jest.mock('@/features/history/store/history.store', () => ({
  useHistoryStore: { getState: () => ({ add: jest.fn() }) },
}));

jest.mock('@/core/resolvers/ApiResolver', () => ({
  devHttpHosts: () => [],
}));

jest.mock('@/core/storage', () => ({
  deleteQuiet: jest.fn(),
  ensureTmpDir: jest.fn(),
  fileSize: jest.fn(),
  freeSpace: jest.fn(),
  saveToAlbum: jest.fn(),
  TMP_DIR: 'file:///tmp/',
}));

jest.mock('@/core/permissions', () => ({
  getMediaPermission: jest.fn(),
}));

jest.mock('../queuePolicy', () => ({
  nextToStart: () => [],
}));

import { AppError } from '@/core/api/errors';

import { downloadEngine } from '../downloadEngine';

const request = {
  pageUrl: 'https://www.youtube.com/watch?v=abc123',
  info: {
    id: 'media/123',
    platform: 'youtube',
    title: 'Example video',
    thumbnail: null,
    duration: 60,
  },
  format: {
    id: '720',
    url: 'https://rr1---sn-test.googlevideo.com/videoplayback',
    quality: '720p',
    height: 720,
    sizeBytes: 1024,
    mime: 'video/mp4',
    ext: 'mp4',
    mode: 'proxy',
  },
  albumName: 'SaveClip',
};

describe('downloadEngine.enqueue', () => {
  beforeEach(() => {
    mockQueueState.items = [];
    mockQueueState.add.mockClear();
  });

  it('adds an allowed video format to the queue with its metadata', () => {
    const id = downloadEngine.enqueue(request);

    expect(id).toMatch(/^media123-720-/);
    expect(mockQueueState.add).toHaveBeenCalledWith(
      expect.objectContaining({
        id,
        pageUrl: request.pageUrl,
        platform: 'youtube',
        title: 'Example video',
        quality: '720p',
        sourceUrl: request.format.url,
        albumName: 'SaveClip',
        status: 'queued',
        progress: 0,
      }),
    );
  });

  it('rejects a non-media format without adding it to the queue', () => {
    expect(() =>
      downloadEngine.enqueue({
        ...request,
        format: { ...request.format, mime: 'text/html' },
      }),
    ).toThrow(new AppError('UNSUPPORTED_STREAM'));

    expect(mockQueueState.add).not.toHaveBeenCalled();
  });
});
