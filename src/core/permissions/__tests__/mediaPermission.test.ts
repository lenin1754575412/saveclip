import { describe, expect, it, jest } from '@jest/globals';
import * as MediaLibrary from 'expo-media-library/legacy';

import { getMediaPermission, requestMediaPermission } from '../mediaPermission';

jest.mock('expo-constants', () => ({ appOwnership: 'expo' }));
jest.mock('react-native', () => ({
  Linking: { openSettings: jest.fn() },
  Platform: { OS: 'android' },
}));
jest.mock('expo-media-library/legacy', () => ({
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
}));

describe('media permissions in Expo Go on Android', () => {
  it('reports the gallery permission as unavailable without querying the native module', async () => {
    await expect(getMediaPermission()).resolves.toBe('unavailable');
    expect(MediaLibrary.getPermissionsAsync).not.toHaveBeenCalled();
  });

  it('does not request a permission that Expo Go cannot grant', async () => {
    await expect(requestMediaPermission()).resolves.toBe('unavailable');
    expect(MediaLibrary.requestPermissionsAsync).not.toHaveBeenCalled();
  });
});
