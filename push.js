// City Metro push notifications (page part). Fills <div id="cm-push"></div>.
(async () => {
  const API = 'https://api.alerts.citymetro.xyz';
  const box = document.getElementById('cm-push');
  if (!box) return;
  const say = text => { box.textContent = text; };
  if (!('serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window))
    return say('To get alerts on iPhone, add City Metro to your Home Screen and open it from there.');

  const post = async (path, body) => {
    const res = await fetch(API + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'Request failed');
  };

  try {
    const reg = (await navigator.serviceWorker.getRegistration()) || (await navigator.serviceWorker.register('/sw-push.js'));
    await navigator.serviceWorker.ready;
    const [{ key }, lines, current] = await Promise.all([
      fetch(API + '/api/push/key').then(r => r.json()),
      fetch(API + '/api/lines').then(r => r.json()),
      reg.pushManager.getSubscription(),
    ]);
    const saved = JSON.parse(localStorage.getItem('cm-push-lines') || '[]');

    box.replaceChildren();
    const el = (tag, text) => box.appendChild(Object.assign(document.createElement(tag), { textContent: text }));
    el('p', 'Pick lines, or leave all unticked to get everything.');
    const checks = lines.map(l => {
      const label = el('label', ' ' + l.name);
      label.style.cssText = 'display:block;padding:6px 0';
      const input = Object.assign(document.createElement('input'), { type: 'checkbox', value: l.id, checked: saved.includes(l.id) });
      label.prepend(input);
      return input;
    });
    const on = el('button', current ? 'Save choices' : 'Turn on notifications');
    const off = el('button', 'Turn off');
    off.hidden = !current;
    const status = el('p', current ? 'Notifications are on.' : '');

    on.onclick = async () => {
      try {
        // Permission must be requested straight from the tap (iPhone requires it).
        if (await Notification.requestPermission() !== 'granted') return (status.textContent = 'Notifications are blocked. Allow them in your phone settings.');
        const bytes = Uint8Array.from(atob(key.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
        const sub = (await reg.pushManager.getSubscription()) ||
          (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes }));
        const chosen = checks.filter(c => c.checked).map(c => c.value);
        await post('/api/push/subscribe', { subscription: sub.toJSON(), lines: chosen });
        localStorage.setItem('cm-push-lines', JSON.stringify(chosen));
        on.textContent = 'Save choices';
        off.hidden = false;
        status.textContent = 'Notifications are on.';
      } catch (e) { status.textContent = e.message; }
    };
    off.onclick = async () => {
      try {
        const sub = await reg.pushManager.getSubscription();
        if (sub) { await post('/api/push/unsubscribe', { endpoint: sub.endpoint }); await sub.unsubscribe(); }
        on.textContent = 'Turn on notifications';
        off.hidden = true;
        status.textContent = 'Notifications are off.';
      } catch (e) { status.textContent = e.message; }
    };
  } catch (e) { say('Notifications are unavailable right now.'); console.warn(e); }
})();
