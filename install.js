// City Metro: "Add to Home Screen" guide (iPhone and Android) + notifications card.
(() => {
  const ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const android = /Android/i.test(ua);
  const installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const KEY = 'cm_a2hs_dismissed';
  let deferred = null;   // Android/Chrome one-tap install, when the browser offers it

  const make = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };
  document.head.appendChild(make(`<style>
    .a2{position:fixed;inset:0;z-index:150;background:rgba(5,15,40,.55);display:flex;align-items:flex-end;justify-content:center}
    .a2 > div{width:100%;max-width:520px;max-height:90%;overflow:auto;background:#fff;color:#10151f;border-radius:24px 24px 0 0;padding:22px 20px calc(env(safe-area-inset-bottom,0px) + 18px)}
    .a2 h2{font-size:22px;margin-bottom:6px}.a2 p{color:#5f6b7a;line-height:1.4}.a2 ol{margin:16px 0 16px 22px;line-height:1.5;font-size:16px}.a2 li{margin-bottom:8px}
    .a2 nav{display:flex;gap:8px;margin:14px 0 0}.a2 nav button{flex:1;border:0;border-radius:999px;padding:11px;font-weight:700;background:#eef1f6}.a2 nav button.on{background:#134590;color:#fff}
    .a2 .go,#cm-push button{display:block;width:100%;border:0;border-radius:999px;background:#134590;color:#fff;font-weight:700;padding:13px;margin-top:8px}
    .a2 .go[hidden],#cm-push button[hidden]{display:none}
    .a2 .later{display:block;width:100%;border:0;background:none;padding:12px;margin-top:4px;color:#5f6b7a;font-weight:700}
  </style>`));

  const STEPS = {
    ios: ['Open this page in <b>Safari</b>.', 'Tap the <b>Share</b> button (square with an arrow). If you don’t see it, tap <b>•••</b> first.',
          'Scroll down and tap <b>Add to Home Screen</b>.', 'Tap <b>Add</b>, then open City Metro from your Home Screen.'],
    android: ['Open this page in <b>Chrome</b>.', 'Tap the <b>⋮</b> menu at the top right.',
          'Tap <b>Add to Home screen</b> or <b>Install app</b>.', 'Tap <b>Install</b>, then open City Metro from your Home Screen.'],
  };

  function show() {
    if (document.querySelector('.a2')) return;
    const el = make(`<div class="a2" role="dialog" aria-modal="true" aria-label="Add City Metro to your Home Screen"><div>
      <h2>Get the City Metro app</h2><p>Add it to your Home Screen for full screen and service alerts.</p>
      <nav><button data-os="ios">iPhone / iPad</button><button data-os="android">Android</button></nav>
      <ol></ol><button class="go" hidden>Install now</button><button class="later">Not now</button></div></div>`);
    const tabs = el.querySelectorAll('nav button'), list = el.querySelector('ol'), go = el.querySelector('.go');
    const pick = os => {
      tabs.forEach(b => b.classList.toggle('on', b.dataset.os === os));
      list.innerHTML = STEPS[os].map(s => `<li>${s}</li>`).join('');
      go.hidden = !(os === 'android' && deferred);
    };
    const close = () => { try { localStorage.setItem(KEY, String(Date.now())); } catch {} el.remove(); };
    tabs.forEach(b => b.onclick = () => pick(b.dataset.os));
    el.querySelector('.later').onclick = close;
    el.onclick = e => { if (e.target === el) close(); };
    go.onclick = async () => { deferred.prompt(); await deferred.userChoice; deferred = null; close(); };
    document.body.appendChild(el);
    pick(android ? 'android' : 'ios');
  }

  addEventListener('beforeinstallprompt', e => {
    e.preventDefault(); deferred = e;
    const go = document.querySelector('.a2 .go');
    if (go && document.querySelector('.a2 nav button.on')?.dataset.os === 'android') go.hidden = false;
  });
  addEventListener('appinstalled', () => document.querySelector('.a2')?.remove());

  if (!installed) {
    // A menu entry to reopen the guide any time.
    const menuItem = make('<button class="mi">Add to Home Screen</button>');
    menuItem.onclick = () => { window.menu?.(false); show(); };
    document.getElementById('mlist')?.prepend(menuItem);
    // Pop up on phones; after "Not now" wait two weeks.
    let last = 0;
    try { last = Number(localStorage.getItem(KEY)) || 0; } catch {}
    if ((ios || android) && Date.now() - last > 14 * 864e5) setTimeout(show, 1500);
  }

  // Notifications card at the top of "Lines & Alerts".
  const pad = document.querySelector('#page-lines .pad');
  if (pad && !document.getElementById('cm-push')) {
    pad.prepend(make('<div class="al"><b>Alert notifications</b><div id="cm-push">Loading…</div></div>'));
    window.CM_PUSH_SW = 'sw.js';
    document.body.appendChild(Object.assign(document.createElement('script'), { src: 'push.js' }));
  }
})();
