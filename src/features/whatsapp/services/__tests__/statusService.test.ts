import { listStatuses, pickStatusFolder } from '../statusService';

const mockGetUriForDirectoryInRoot = jest.fn();
const mockRequestDirectoryPermissionsAsync = jest.fn();
const mockReadDirectoryAsync = jest.fn();

jest.mock('expo-file-system/legacy', () => ({
  StorageAccessFramework: {
    getUriForDirectoryInRoot: (...args: unknown[]) => mockGetUriForDirectoryInRoot(...args),
    requestDirectoryPermissionsAsync: (...args: unknown[]) =>
      mockRequestDirectoryPermissionsAsync(...args),
    readDirectoryAsync: (...args: unknown[]) => mockReadDirectoryAsync(...args),
  },
  copyAsync: jest.fn(),
}));

jest.mock('expo-sharing', () => ({}));
jest.mock('@/core/permissions', () => ({}));
jest.mock('@/core/security/sanitizeFilename', () => ({ sanitizeFilename: jest.fn() }));
jest.mock('@/core/storage', () => ({
  deleteQuiet: jest.fn(),
  ensureTmpDir: jest.fn(),
  saveToAlbum: jest.fn(),
  TMP_DIR: 'file:///tmp/',
}));
jest.mock('@/features/history/store/history.store', () => ({ useHistoryStore: {} }));

describe('pickStatusFolder', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('accepts a selected folder even when its name is not .Statuses', async () => {
    mockGetUriForDirectoryInRoot.mockReturnValue('content://initial-status-folder');
    mockRequestDirectoryPermissionsAsync.mockResolvedValue({
      granted: true,
      directoryUri: 'content://provider/tree/Download%2FMy%20Videos',
    });

    await expect(pickStatusFolder()).resolves.toBe(
      'content://provider/tree/Download%2FMy%20Videos',
    );
    expect(mockRequestDirectoryPermissionsAsync).toHaveBeenCalledWith(
      'content://initial-status-folder',
    );
  });

  it('returns null when the user cancels folder access', async () => {
    mockGetUriForDirectoryInRoot.mockReturnValue('content://initial-status-folder');
    mockRequestDirectoryPermissionsAsync.mockResolvedValue({ granted: false });

    await expect(pickStatusFolder()).resolves.toBeNull();
  });
});

describe('listStatuses', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('finds status videos when the selected folder is their Media parent', async () => {
    const statusesFolder = 'content://provider/document/Media%2F.Statuses';
    const videoUri = `${statusesFolder}%2FVID-123.mp4`;
    mockReadDirectoryAsync
      .mockResolvedValueOnce([statusesFolder])
      .mockResolvedValueOnce([videoUri]);

    await expect(listStatuses('content://provider/document/Media')).resolves.toEqual([
      {
        id: videoUri,
        uri: videoUri,
        name: 'VID-123.mp4',
        ext: 'mp4',
        type: 'video',
        mime: 'video/mp4',
      },
    ]);
  });
});
