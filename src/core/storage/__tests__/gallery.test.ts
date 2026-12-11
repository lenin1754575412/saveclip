import { describe, expect, it, jest } from '@jest/globals';
import * as MediaLibrary from 'expo-media-library/legacy';

import { saveToAlbum } from '../gallery';

jest.mock('react-native', () => ({
  Platform: { OS: 'android' },
}));
jest.mock('expo-media-library/legacy', () => ({
  MediaType: { audio: 'audio', photo: 'photo', video: 'video' },
  getAlbumAsync: jest.fn(),
}));
jest.mock('../files', () => ({
  saveAudioToDocuments: jest.fn(),
}));

describe('saveToAlbum on Android', () => {
  it('uses separate albums for audio and video media', async () => {
    const getAlbumAsync = jest.mocked(MediaLibrary.getAlbumAsync);
    getAlbumAsync.mockRejectedValue(new Error('stop after selecting album'));

    await expect(saveToAlbum('file:///tmp/audio.m4a', 'SaveClip')).rejects.toThrow(
      'stop after selecting album',
    );
    await expect(saveToAlbum('file:///tmp/video.mp4', 'SaveClip')).rejects.toThrow(
      'stop after selecting album',
    );

    expect(getAlbumAsync).toHaveBeenNthCalledWith(1, 'SaveClip - Audio');
    expect(getAlbumAsync).toHaveBeenNthCalledWith(2, 'SaveClip - Videos');
  });
});
