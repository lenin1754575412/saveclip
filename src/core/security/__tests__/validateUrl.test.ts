import { AppError } from '../../api/errors';
import { PLATFORMS, tiktokVideoUrlFromAppLink } from '../../config/platforms';
import { isNavigationAllowed } from '../webviewGuards';
import { detectPlatform, parseUrl, validateDownloadUrl, validatePageUrl } from '../validateUrl';

describe('parseUrl', () => {
  it('acepta https normal', () => {
    expect(parseUrl('https://www.tiktok.com/@a/video/1')!.host).toBe('www.tiktok.com');
  });
  it('rechaza http, credenciales, IPs, localhost y hosts sin punto', () => {
    for (const bad of [
      'http://youtube.com/watch?v=abc',
      'https://user:pass@youtube.com/',
      'https://evil@youtube.com/',
      'https://192.168.1.10/x',
      'https://127.0.0.1/x',
      'https://localhost/x',
      'https://intranet/x',
      'javascript:alert(1)',
      'intent://scan/#Intent;end',
      'file:///etc/passwd',
      'https://youtube.com/\u0000x',
      '',
      null,
    ]) {
      expect(parseUrl(bad)).toBeNull();
    }
  });
  it('permite http solo para hosts explícitamente autorizados', () => {
    expect(parseUrl('http://192.168.1.5:3000/x', { allowHttp: true, allowHosts: ['192.168.1.5'] })!.host).toBe('192.168.1.5');
    expect(parseUrl('http://192.168.1.5:3000/x', { allowHttp: true })).toBeNull();
  });
});

describe('detectPlatform / validatePageUrl', () => {
  it('detecta las 4 plataformas y sus acortadores', () => {
    expect(detectPlatform('https://youtu.be/dQw4w9WgXcQ')).toBe('youtube');
    expect(detectPlatform('https://m.youtube.com/watch?v=abc')).toBe('youtube');
    expect(detectPlatform('https://vm.tiktok.com/ZM123/')).toBe('tiktok');
    expect(detectPlatform('https://fb.watch/abc/')).toBe('facebook');
    expect(detectPlatform('https://www.instagram.com/reel/abc/')).toBe('instagram');
  });
  it('no se deja engañar por dominios parecidos', () => {
    expect(detectPlatform('https://youtube.com.evil.io/watch')).toBeNull();
    expect(detectPlatform('https://notyoutube.com/watch')).toBeNull();
    expect(detectPlatform('https://evil.io/?u=https://youtube.com')).toBeNull();
  });
  it('lanza errores tipificados', () => {
    expect(() => validatePageUrl('hola')).toThrow();
    try {
      validatePageUrl('https://example.com/x');
    } catch (error) {
      expect(error).toBeInstanceOf(AppError);
      if (error instanceof AppError) expect(error.code).toBe('UNSUPPORTED_PLATFORM');
    }
  });
});

describe('validateDownloadUrl', () => {
  it('acepta CDNs https y rechaza IPs internas', () => {
    expect(validateDownloadUrl('https://rr1---sn-abc.googlevideo.com/videoplayback?x=1').host).toContain('googlevideo');
    expect(() => validateDownloadUrl('https://10.0.0.5/video.mp4')).toThrow();
    expect(() => validateDownloadUrl('http://cdn.example.com/v.mp4')).toThrow();
  });
});

describe('isNavigationAllowed', () => {
  const yt = PLATFORMS.youtube;
  it('permite solo https del dominio de la plataforma en la navegación principal', () => {
    expect(isNavigationAllowed('https://m.youtube.com/watch?v=1', yt)).toBe(true);
    expect(isNavigationAllowed('https://accounts.google.com/x', yt)).toBe(true);
    expect(isNavigationAllowed('https://evil.io/', yt)).toBe(false);
    expect(isNavigationAllowed('intent://x#Intent;end', yt)).toBe(false);
    expect(isNavigationAllowed('javascript:alert(1)', yt)).toBe(false);
    expect(isNavigationAllowed('file:///sdcard/x', yt)).toBe(false);
    expect(isNavigationAllowed('http://m.youtube.com/', yt)).toBe(false);
  });
  it('bloquea los deep links de la app de TikTok en el navegador web', () => {
    expect(
      isNavigationAllowed(
        'snssdk1340://aweme/detail/7717305504799689998',
        PLATFORMS.tiktok,
      ),
    ).toBe(false);
  });
  it('en subrecursos permite https de CDNs pero nunca otros esquemas', () => {
    expect(isNavigationAllowed('https://i.ytimg.com/a.jpg', yt, { isTopFrame: false })).toBe(true);
    expect(isNavigationAllowed('intent://x', yt, { isTopFrame: false })).toBe(false);
  });
});

describe('videoPage', () => {
  it('reconoce páginas de video', () => {
    expect(PLATFORMS.youtube.videoPage.test('https://m.youtube.com/watch?v=abc123')).toBe(true);
    expect(PLATFORMS.youtube.videoPage.test('https://m.youtube.com/')).toBe(false);
    expect(PLATFORMS.tiktok.videoPage.test('https://www.tiktok.com/@user/video/7300000000000000000')).toBe(true);
    expect(PLATFORMS.instagram.videoPage.test('https://www.instagram.com/reel/Cx1/')).toBe(true);
    expect(PLATFORMS.instagram.videoPage.test('https://www.instagram.com/')).toBe(false);
    expect(PLATFORMS.facebook.videoPage.test('https://m.facebook.com/watch/?v=1')).toBe(true);
  });
});

describe('tiktokVideoUrlFromAppLink', () => {
  it('converts TikTok app detail links to a downloadable web video URL', () => {
    const url = tiktokVideoUrlFromAppLink(
      'snssdk1340://aweme/detail/7717305504799689998?refer=web',
    );
    expect(url).toBe('https://www.tiktok.com/@_/video/7717305504799689998');
    expect(PLATFORMS.tiktok.videoPage.test(url!)).toBe(true);
  });

  it('rejects other schemes and non-video links', () => {
    expect(tiktokVideoUrlFromAppLink('intent://aweme/detail/123')).toBeNull();
    expect(tiktokVideoUrlFromAppLink('snssdk1340://aweme/home')).toBeNull();
  });
});
