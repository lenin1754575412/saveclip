#!/usr/bin/env node
// yt-dlp SIMULADO para pruebas: imprime un JSON parecido al real según el enlace recibido.
const url = process.argv[process.argv.length - 1];

if (url.includes('private')) {
  console.error("ERROR: [youtube] abc: Private video. Sign in if you've been granted access to this video");
  process.exit(1);
}
if (url.includes('botcheck')) {
  console.error("ERROR: [youtube] abc: Sign in to confirm you're not a bot");
  process.exit(1);
}
if (url.includes('gone')) {
  console.error('ERROR: [youtube] abc: Video unavailable');
  process.exit(1);
}
if (url.includes('slow')) {
  setTimeout(() => {}, 60_000);
} else {
  const cdn = (h) => `https://rr1---sn-test.googlevideo.com/videoplayback?h=${h}`;
  const v = (h, vcodec, tbr) => ({ format_id: `${h}-${vcodec}`, url: cdn(h) + vcodec, protocol: 'https', ext: 'mp4', vcodec, acodec: 'none', height: h, width: Math.round((h * 16) / 9), tbr, filesize: tbr * 1000 });
  const youtube = {
    id: 'abc123',
    title: 'Video de prueba',
    duration: 60,
    thumbnail: 'https://i.ytimg.com/vi/abc123/hq.jpg',
    formats: [
      { format_id: 'sb0', url: 'https://i.ytimg.com/sb/x', protocol: 'mhtml', ext: 'mhtml', format_note: 'storyboard', vcodec: 'none', acodec: 'none' },
      { format_id: '18', url: cdn(360) + 'prog', protocol: 'https', ext: 'mp4', vcodec: 'avc1.42001E', acodec: 'mp4a.40.2', height: 360, tbr: 500 },
      v(480, 'avc1.4d401e', 600),
      v(720, 'avc1.64001f', 1200),
      v(720, 'vp09.00.31.08', 900),
      v(1080, 'avc1.640028', 2500),
      v(1440, 'vp09.00.40.08', 6000),
      v(2160, 'vp09.00.50.08', 15000),
      { format_id: 'a-m4a', url: cdn(0) + 'audio-m4a', protocol: 'https', ext: 'm4a', vcodec: 'none', acodec: 'mp4a.40.2', abr: 128, filesize: 960000 },
      { format_id: 'a-opus', url: cdn(0) + 'audio-opus', protocol: 'https', ext: 'webm', vcodec: 'none', acodec: 'opus', abr: 160 },
      { format_id: 'hls', url: 'https://x.googlevideo.com/a.m3u8', protocol: 'm3u8_native', ext: 'mp4', vcodec: 'avc1', acodec: 'mp4a', height: 1080 },
    ],
  };
  const tiktok = {
    id: '7300',
    title: 'Baile',
    duration: 20,
    thumbnail: 'https://p16.tiktokcdn.com/t.jpg',
    formats: [
      { format_id: 'd', url: 'https://v16.tiktokcdn.com/a.mp4', protocol: 'https', ext: 'mp4', vcodec: 'h264', acodec: 'aac', height: 1024, width: 576, tbr: 900, http_headers: { Referer: 'https://www.tiktok.com/', Cookie: 'tt=1', 'X-Evil': 'x' } },
    ],
  };
  const drm = { id: 'd', title: 'DRM', formats: [{ format_id: 'x', url: 'https://x.googlevideo.com/x', protocol: 'https', ext: 'mp4', vcodec: 'avc1', acodec: 'none', height: 720, has_drm: true }] };
  console.log(JSON.stringify(url.includes('drm') ? drm : url.includes('tiktok') ? tiktok : youtube));
}
