(() => {
  const { analyticsId: id, analyticsHostname: hostname, analyticsEnvironment: environment } =
    document.currentScript.dataset;
  if (!/^G-[A-Z0-9]+$/.test(id) || environment !== 'production' ||
      location.protocol !== 'https:' || location.hostname !== hostname || location.port ||
      navigator.webdriver || window.siteAnalytics) return;

  // Use the static canonical path, never a visitor's query string, fragment, or page title.
  const canonical = new URL(document.querySelector('link[rel="canonical"]').href);
  const pageLocation = new URL(canonical.pathname, location.origin).href;
  let referrer = '';
  try {
    const source = new URL(document.referrer);
    if (['http:', 'https:'].includes(source.protocol)) referrer = source.origin + '/';
  } catch {
    // A direct navigation does not have a referrer.
  }

  const dataLayer = window.dataLayer = window.dataLayer || [];
  function gtag() { dataLayer.push(arguments); }
  window.gtag = gtag;

  function track(name, parameters = {}) {
    gtag('event', name, { ...parameters, send_to: id });
  }

  window.siteAnalytics = Object.freeze({
    search(count, surface) {
      if (Number.isSafeInteger(count) && count >= 0 && ['website', 'faq'].includes(surface)) {
        track('search', { result_count: count, search_surface: surface });
      }
    }
  });

  gtag('js', new Date());
  gtag('consent', 'default', {
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied'
  });
  gtag('config', id, {
    send_page_view: false,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    page_location: pageLocation,
    page_referrer: referrer
  });
  track('page_view');

  const tag = document.createElement('script');
  tag.async = true;
  tag.referrerPolicy = 'no-referrer';
  tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(id);
  document.head.append(tag);

  function measureScroll() {
    const root = document.documentElement;
    if (root.scrollHeight <= root.clientHeight || (root.scrollTop + root.clientHeight) / root.scrollHeight < 0.9) return;
    track('scroll', { percent_scrolled: 90 });
    window.removeEventListener('scroll', measureScroll);
  }
  window.addEventListener('scroll', measureScroll, { passive: true });

  function measureActivation(event) {
    if (!event.isTrusted || (event.type === 'auxclick' ? event.button !== 1 : event.button !== 0)) return;
    if (event.target.closest('[data-share-print], [data-print]')) {
      track('resource_print');
      return;
    }
    const link = event.target.closest('a[href]');
    if (!link) return;

    const url = new URL(link.href);
    if (url.protocol === 'tel:') {
      track('phone_click');
      return;
    }
    if (!['http:', 'https:'].includes(url.protocol)) return;

    const extension = url.pathname.match(/\.(pdf|docx?|xlsx?|pptx?|zip|csv|mp3|mp4)$/i);
    if (link.hasAttribute('download') || extension) {
      track('file_download', extension ? { file_extension: extension[1].toLowerCase() } : {});
    }
    if (url.hostname === 'poppchiropractic.janeapp.com') {
      track('booking_click');
    } else if (url.hostname === 'www.google.com' && url.pathname.startsWith('/maps')) {
      track('directions_click', { destination_type: url.pathname.startsWith('/maps/dir') ? 'directions' : 'map' });
    } else if (url.origin !== location.origin && !extension && !link.hasAttribute('download')) {
      track('click', { link_domain: url.hostname, outbound: true });
    }

    const resource = link.closest('.wellness-card[id]');
    if (resource) track('resource_click', { resource_id: resource.id });
  }
  document.addEventListener('click', measureActivation, true);
  document.addEventListener('auxclick', measureActivation, true);

  const videos = [...document.querySelectorAll('iframe[src]')].flatMap(frame => {
    const url = new URL(frame.src);
    const match = url.pathname.match(/^\/embed\/([\w-]{11})$/);
    if (!match || !['www.youtube.com', 'www.youtube-nocookie.com'].includes(url.hostname)) return [];
    url.searchParams.set('enablejsapi', '1');
    url.searchParams.set('origin', location.origin);
    if (frame.src !== url.href) frame.src = url.href;
    return [{ frame, id: match[1] }];
  });
  if (!videos.length) return;

  function attachPlayer({ frame, id }) {
    let started = false;
    let completed = false;
    let timer;
    const reported = new Set();
    const send = (name, percent) => track(name, { video_id: id, video_provider: 'youtube', video_percent: percent });

    new window.YT.Player(frame, {
      events: {
        onStateChange(event) {
          clearInterval(timer);
          const states = window.YT.PlayerState;
          if (event.data === states.ENDED && started && !completed) {
            completed = true;
            send('video_complete', 100);
          }
          if (event.data !== states.PLAYING) return;
          if (!started) {
            started = true;
            send('video_start', 0);
          }
          timer = setInterval(() => {
            const duration = event.target.getDuration();
            if (!duration) return;
            const percent = 100 * event.target.getCurrentTime() / duration;
            for (const milestone of [10, 25, 50, 75]) {
              if (percent >= milestone && !reported.has(milestone)) {
                reported.add(milestone);
                send('video_progress', milestone);
              }
            }
          }, 1000);
        },
        onError() { clearInterval(timer); }
      }
    });
  }

  if (window.YT?.Player) {
    videos.forEach(attachPlayer);
  } else {
    const previousReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previousReady?.();
      videos.forEach(attachPlayer);
    };
    const api = document.createElement('script');
    api.async = true;
    api.src = 'https://www.youtube.com/iframe_api';
    document.head.append(api);
  }
})();
