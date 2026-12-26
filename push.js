// City Metro push notifications (page part). Fills <div id="cm-push"></div>.
(async () => {
  const API = 'https://api.alerts.citymetro.xyz';
  const box = document.getElementById('cm-push');
  if (!box) return;
  const say = text => { box.textContent = text; };
  if (!('serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window))
    return say('To get alerts on iPhone, add City Metro to your Home Screen and open it from there.');

  const post = async (path, body, token) => {
    const res = await fetch(API + path, { method: 'POST', body: JSON.stringify(body),
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) } });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Request failed');
    return data;
  };

  try {
    const reg = await navigator.serviceWorker.register(window.CM_PUSH_SW || '/sw-push.js');
    await navigator.serviceWorker.ready;
    const [{ key }, lines, current] = await Promise.all([
      fetch(API + '/api/push/key').then(r => r.json()),
      fetch(API + '/api/lines').then(r => r.json()),
      reg.pushManager.getSubscription(),
    ]);
    // Signed in to the app? Then notifications are tied to the City Metro account.
    const token = () => { try { const u = JSON.parse(localStorage.getItem('cm_user')); return u && u.exp * 1000 > Date.now() ? u.idt : ''; } catch { return ''; } };
    const register = (sub, extra) => post('/api/push/subscribe', { subscription: sub.toJSON(), ...extra }, token());

    let state = current ? await register(current, {}) : null;   // links this phone after sign-in
    const signedIn = !!token();
    const linkedOnly = state?.linked && !signedIn;              // sign-in expired

    box.replaceChildren();
    const el = (tag, text) => box.appendChild(Object.assign(document.createElement(tag), { textContent: text }));
    const tick = (type, value, text, checked) => {
      const label = el('label', ' ' + text);
      label.style.cssText = 'display:block;padding:6px 0';
      const input = Object.assign(document.createElement('input'), { type, value, checked });
      label.prepend(input);
      return { label, input };
    };

    el('p', signedIn ? 'Choose lines for your phone notifications. You can also change these in the alerts portal.' :
      linkedOnly ? 'Using your account’s notification settings. Sign in to change them.' : 'Choose lines for this phone. Sign in from the menu to manage them in the alerts portal.');

    const everything = state ? state.all : true;
    const all = tick('checkbox', '*', 'All lines', everything);
    const rows = lines.filter(l => !/accessib|elevator|escalator/i.test(l.name))
      .map(l => tick('checkbox', l.id, l.name, everything || !!state?.lines?.includes(l.id)));
    all.input.onchange = () => rows.forEach(r => { r.input.checked = all.input.checked; });
    rows.forEach(r => { r.input.onchange = () => { if (!r.input.checked) all.input.checked = false; }; });
    if (linkedOnly) [all, ...rows].forEach(r => { r.label.hidden = true; });

    const on = el('button', current ? 'Save choices' : 'Turn on notifications');
    const off = el('button', 'Turn off');
    on.hidden = !!linkedOnly;
    off.hidden = !current;
    const status = el('p', current ? 'Notifications are on.' : '');

    on.onclick = async () => {
      try {
        // Permission must be requested straight from the tap (iPhone requires it).
        if (await Notification.requestPermission() !== 'granted') return (status.textContent = 'Notifications are blocked. Allow them in your phone settings.');
        const bytes = Uint8Array.from(atob(key.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
        const sub = (await reg.pushManager.getSubscription()) ||
          (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes }));
        state = await register(sub, {
          save: true, all: all.input.checked,
          lines: all.input.checked ? [] : rows.filter(r => r.input.checked).map(r => r.input.value),
        });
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
        on.hidden = false;
        off.hidden = true;
        status.textContent = 'Notifications are off.';
      } catch (e) { status.textContent = e.message; }
    };
  } catch (e) { say('Notifications are unavailable right now.'); console.warn(e); }
})();
