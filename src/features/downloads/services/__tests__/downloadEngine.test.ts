import { AppError } from '@/core/api/errors';

import { downloadEngine } from '../downloadEngine';

const mockHistoryAdd = jest.fn();
const mockNextToStart = jest.fn(
  (items: Record<string, unknown>[]): Record<string, unknown>[] => [],
);
const mockGetMediaPermission = jest.fn();
const mockEnsureTmpDir = jest.fn();
const mockFileSize = jest.fn();
const mockFreeSpace = jest.fn();
const mockSaveToAlbum = jest.fn();
const mockDeleteQuiet = jest.fn();
const mockDownloadAsync = jest.fn();
const mockCreateDownloadResumable = jest.fn();
const mockNotificationAsync = jest.fn();

const mockQueueState = {
  items: [] as Record<string, unknown>[],
  add: jest.fn((item: Record<string, unknown>) => {
    mockQueueState.items.push(item);
  }),
  update: jest.fn((id: string, patch: Record<string, unknown>) => {
    const item = mockQueueState.items.find((entry) => entry.id === id);
    if (item) Object.assign(item, patch);
  }),
  remove: jest.fn((id: string) => {
    mockQueueState.items = mockQueueState.items.filter((item) => item.id !== id);
  }),
};

jest.mock('@/features/downloads/store/queue.store', () => ({
  useQueueStore: { getState: () => mockQueueState },
}));

jest.mock('@/features/history/store/history.store', () => ({
  useHistoryStore: { getState: () => ({ add: mockHistoryAdd }) },
}));

jest.mock('@/core/resolvers/ApiResolver', () => ({
  devHttpHosts: () => [],
}));

jest.mock('@/core/storage', () => ({
  deleteQuiet: (path: string) => mockDeleteQuiet(path),
  ensureTmpDir: () => mockEnsureTmpDir(),
  fileSize: (path: string) => mockFileSize(path),
  freeSpace: () => mockFreeSpace(),
  saveDownloadedMedia: (path: string, albumName: string, entry: object) =>
    mockSaveToAlbum(path, albumName, entry),
  TMP_DIR: 'file:///tmp/',
}));

jest.mock('@/core/permissions', () => ({
  getMediaPermission: () => mockGetMediaPermission(),
}));

jest.mock('expo-file-system/legacy', () => ({
  createDownloadResumable: () => mockCreateDownloadResumable(),
}));

jest.mock('expo-haptics', () => ({
  NotificationFeedbackType: { Success: 'success', Error: 'error' },
  notificationAsync: (type: string) => mockNotificationAsync(type),
}));

jest.mock('../queuePolicy', () => ({
  nextToStart: (items: Record<string, unknown>[]) => mockNextToStart(items),
}));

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
    mediaType: 'video',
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

beforeEach(() => {
  jest.clearAllMocks();
  mockQueueState.items = [];
  mockQueueState.add.mockClear();
  mockQueueState.update.mockClear();
  mockQueueState.remove.mockClear();
  mockHistoryAdd.mockClear();
  mockNextToStart.mockImplementation(() => []);
  mockGetMediaPermission.mockResolvedValue('granted');
  mockEnsureTmpDir.mockResolvedValue(undefined);
  mockFileSize.mockResolvedValue(1024);
  mockFreeSpace.mockResolvedValue(Number.MAX_SAFE_INTEGER);
  mockSaveToAlbum.mockResolvedValue({ assetId: 'asset-1', uri: 'file:///gallery/video.mp4' });
  mockDeleteQuiet.mockResolvedValue(undefined);
  mockDownloadAsync.mockResolvedValue({ status: 200, mimeType: 'video/mp4' });
  mockCreateDownloadResumable.mockReturnValue({
    downloadAsync: mockDownloadAsync,
    savable: () => ({ resumeData: null }),
  });
  mockNotificationAsync.mockResolvedValue(undefined);
  jest.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('downloadEngine.enqueue', () => {
  it('adds an allowed video format to the queue with its metadata', () => {
    const id = downloadEngine.enqueue(request);

    expect(id).toMatch(/^media123-video-720-/);
    expect(mockQueueState.add).toHaveBeenCalledWith(
      expect.objectContaining({
        id,
        pageUrl: request.pageUrl,
        platform: 'youtube',
        mediaType: 'video',
        title: 'Example video',
        quality: '720p',
        sourceUrl: request.format.url,
        albumName: 'SaveClip',
        status: 'queued',
        progress: 0,
      }),
    );
  });

  it('queues an audio format with its output type and bitrate metadata', () => {
    const id = downloadEngine.enqueue({
      ...request,
      format: {
        ...request.format,
        id: 'audio-mp3-192',
        mediaType: 'audio',
        height: null,
        bitrate: 192,
        quality: 'MP3 · 192 kbps',
        mime: 'audio/mpeg',
        ext: 'mp3',
      },
    });

    expect(id).toMatch(/^media123-audio-192-/);
    expect(mockQueueState.add).toHaveBeenCalledWith(
      expect.objectContaining({ id, mediaType: 'audio', ext: 'mp3' }),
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

describe('downloadEngine.init', () => {
  async function waitForQueueToEmpty() {
    for (let attempt = 0; attempt < 20; attempt += 1) {
      await new Promise((resolve) => setTimeout(resolve, 0));
      if (mockQueueState.items.length === 0) return;
    }
    throw new Error('The download queue did not become empty');
  }

  it('saves a completed download to the gallery and history', async () => {
    const id = downloadEngine.enqueue(request);
    mockNextToStart.mockImplementation((items) => items.filter((item) => item.status === 'queued'));

    downloadEngine.init();
    await waitForQueueToEmpty();

    expect(mockSaveToAlbum).toHaveBeenCalledWith(
      expect.stringContaining(id),
      'SaveClip',
      expect.objectContaining({ id, mediaType: 'video' }),
    );
    expect(mockHistoryAdd).toHaveBeenCalledWith(
      expect.objectContaining({
        id,
        mediaType: 'video',
        status: 'completed',
        assetId: 'asset-1',
      }),
    );
    expect(mockQueueState.remove).toHaveBeenCalledWith(id);
  });

  it('saves a valid audio response and records it as audio', async () => {
    const id = downloadEngine.enqueue({
      ...request,
      format: {
        ...request.format,
        id: 'audio-m4a-192',
        mediaType: 'audio',
        height: null,
        bitrate: 192,
        quality: 'M4A · 192 kbps',
        mime: 'audio/mp4',
        ext: 'm4a',
      },
    });
    mockDownloadAsync.mockResolvedValue({ status: 200, mimeType: 'audio/mp4' });
    mockNextToStart.mockImplementation((items) => items.filter((item) => item.status === 'queued'));

    downloadEngine.init();
    await waitForQueueToEmpty();

    expect(mockSaveToAlbum).toHaveBeenCalledWith(
      expect.stringContaining(id),
      'SaveClip',
      expect.objectContaining({ id, mediaType: 'audio', mime: 'audio/mp4' }),
    );
    expect(mockHistoryAdd).toHaveBeenCalledWith(
      expect.objectContaining({ id, mediaType: 'audio', status: 'completed' }),
    );
  });

  it('records an empty downloaded file as a failed history entry', async () => {
    const id = downloadEngine.enqueue(request);
    mockFileSize.mockResolvedValue(0);
    mockNextToStart.mockImplementation((items) => items.filter((item) => item.status === 'queued'));

    downloadEngine.init();
    await waitForQueueToEmpty();

    expect(mockSaveToAlbum).not.toHaveBeenCalled();
    expect(mockHistoryAdd).toHaveBeenCalledWith(
      expect.objectContaining({ id, status: 'failed', error: 'NOT_AVAILABLE' }),
    );
  });
});
