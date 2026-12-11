import { extractFirstUrlFromText, validateTikTokIncomingUrl } from '../incomingLink';

describe('extractFirstUrlFromText', () => {
  it('extracts the first https URL and strips trailing message punctuation', () => {
    expect(extractFirstUrlFromText('Mira este video: https://vm.tiktok.com/ZM123/. Gracias')).toBe(
      'https://vm.tiktok.com/ZM123/',
    );
  });

  it('returns null when the shared text contains no web URL', () => {
    expect(extractFirstUrlFromText('sin enlace')).toBeNull();
    expect(extractFirstUrlFromText(null)).toBeNull();
  });
});

describe('validateTikTokIncomingUrl', () => {
  it.each([
    'https://tiktok.com/@creator/video/123',
    'https://www.tiktok.com/@creator/video/123',
    'https://vm.tiktok.com/ZM123/',
    'https://vt.tiktok.com/ZM123/',
    'https://m.tiktok.com/@creator/video/123',
  ])('accepts TikTok share host: %s', (url) => {
    expect(validateTikTokIncomingUrl(url)).toBe(url);
  });

  it.each([
    'http://www.tiktok.com/@creator/video/123',
    'https://evil.tiktok.com/@creator/video/123',
    'https://tiktok.com.evil.example/@creator/video/123',
    'https://www.tiktok.com:8443/@creator/video/123',
    'javascript:alert(1)',
    'https://example.com/?url=https://www.tiktok.com',
  ])('rejects non-allowlisted TikTok input: %s', (url) => {
    expect(() => validateTikTokIncomingUrl(url)).toThrow();
  });
});
