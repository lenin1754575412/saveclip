/**
 * Script inyectado en el WebView ANTES de cargar la página. Detecta archivos de video
 * y avisa a la app con postMessage (la app valida cada mensaje con zod: no es confiable).
 *
 * Versión del script: súbela cuando cambies algo, para poder correlacionar fallos por plataforma.
 * Detecta: <video> con URL real (ignora blob:), respuestas fetch/XHR con content-type video/*,
 * entradas de PerformanceObserver (.mp4/.webm) y cambios de URL de apps de página única (SPA).
 * Marca como `unsupported` las transmisiones HLS/DASH (.m3u8/.mpd).
 */
export const SNIFFER_VERSION = 1;

export const SNIFFER_SCRIPT = `
(function () {
  if (window.__saveclipSniffer) return;
  window.__saveclipSniffer = ${SNIFFER_VERSION};
  var seen = {};

  function post(msg) {
    try { window.ReactNativeWebView.postMessage(JSON.stringify(Object.assign({ v: 1 }, msg))); } catch (e) {}
  }
  function report(url, extra) {
    if (!url || typeof url !== 'string' || url.indexOf('https://') !== 0 || seen[url]) return;
    seen[url] = 1;
    post(Object.assign({ type: 'media', url: url, pageUrl: location.href, title: (document.title || '').slice(0, 200) }, extra || {}));
  }
  function isFile(u) { return /\\.(mp4|webm|m4v)(\\?|#|$)/i.test(u) || /[?&]mime_type=video/i.test(u); }
  function isStream(u) { return /\\.(m3u8|mpd)(\\?|#|$)/i.test(u); }

  // 1) Elementos <video>
  function scanVideos() {
    var vs = document.getElementsByTagName('video');
    for (var i = 0; i < vs.length; i++) {
      var v = vs[i];
      var src = v.currentSrc || v.src;
      if (src && src.indexOf('blob:') !== 0) {
        report(src, {
          width: v.videoWidth || undefined,
          height: v.videoHeight || undefined,
          duration: isFinite(v.duration) ? v.duration : undefined,
          poster: v.poster && v.poster.indexOf('https://') === 0 ? v.poster : undefined
        });
      }
    }
  }
  setInterval(scanVideos, 1500);

  // 2) fetch
  var _fetch = window.fetch;
  if (_fetch) {
    window.fetch = function () {
      return _fetch.apply(this, arguments).then(function (res) {
        try {
          var ct = res.headers.get('content-type') || '';
          if (/^video\\//i.test(ct)) report(res.url, { mime: ct.split(';')[0] });
        } catch (e) {}
        return res;
      });
    };
  }

  // 3) XMLHttpRequest
  var _open = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (m, u) {
    this.addEventListener('readystatechange', function () {
      if (this.readyState === 2) {
        try {
          var ct = this.getResponseHeader('content-type') || '';
          if (/^video\\//i.test(ct)) report(this.responseURL || u, { mime: ct.split(';')[0] });
        } catch (e) {}
      }
    });
    return _open.apply(this, arguments);
  };

  // 4) Recursos de red
  try {
    new PerformanceObserver(function (list) {
      list.getEntries().forEach(function (e) {
        if (isStream(e.name)) report(e.name, { unsupported: true });
        else if (isFile(e.name)) report(e.name);
      });
    }).observe({ type: 'resource', buffered: true });
  } catch (e) {}

  // 5) Cambios de URL en apps de página única (YouTube, TikTok, Instagram)
  function loc() { post({ type: 'location', pageUrl: location.href }); }
  ['pushState', 'replaceState'].forEach(function (k) {
    var orig = history[k];
    history[k] = function () { var r = orig.apply(this, arguments); setTimeout(loc, 50); return r; };
  });
  window.addEventListener('popstate', loc);
  true;
})();
`;
