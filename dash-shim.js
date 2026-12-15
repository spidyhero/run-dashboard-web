// dash-shim.js — runs the dashboard outside Claude: loads data/*.json and redraws
(() => {
  const FILES = { runs: 'data/runs.json', splits: 'data/splits.json', plan: 'data/plan.json', pacing: 'data/pacing.json', goals: 'data/goals.json' };
  const LOCKED = ['recovery', 'checkins']; let unlocked = false;
  const STORE = { goals: 'rd.goals', checkins: 'rd.checkins' };
  const rows = {}; const calcs = {}; const draws = {}; const subs = [];
  const local = (k) => { try { return JSON.parse(localStorage.getItem(k) || '{}'); } catch { return {}; } };
  const merged = (id) => { if (!STORE[id]) return rows[id]; const m = new Map((rows[id] || []).map((r) => [r.id, r])); for (const [k, v] of Object.entries(local(STORE[id]))) m.set(k, { ...v, id: k }); return [...m.values()]; };
  const data = (id) => {
    if (calcs[id]) { const c = calcs[id]; const ins = c.inputs.map((i) => (LOCKED.includes(i) && !unlocked ? { status: 'ok', data: [] } : data(i))); if (ins.some((x) => x.status !== 'ok')) return { status: 'loading', data: null }; try { return { status: 'ok', data: c.fn(...ins.map((x) => x.data)) }; } catch (e) { console.error(id, e); return { status: 'error', data: null }; } }
    if (LOCKED.includes(id) && !unlocked) return { status: 'connect', data: [] };
    if (rows[id] === undefined) return { status: 'loading', data: [] };
    if (rows[id] === null) return { status: 'error', data: [] };
    return { status: 'ok', data: merged(id) };
  };
  const visible = (el) => !el.closest('[hidden]');
  const run = (name) => { const d = draws[name]; if (!d) return; document.querySelectorAll(`[data-draw="${name}"]`).forEach((el) => { if (!visible(el)) return; try { if (typeof d === 'function') d(el); else { if (!el.__m) { el.replaceChildren(); el.__m = d.mount ? d.mount(el) || true : true; } d.update && d.update(el, el.__m); } } catch (e) { console.error(name, e); } }); };
  const all = () => { subs.forEach((f) => { try { f(); } catch (e) { console.error(e); } }); Object.keys(draws).forEach(run); };
  let t; const soon = () => { clearTimeout(t); t = setTimeout(all, 60); };
  window.dash = {
    data, calc: (id, o) => { calcs[id] = o; }, loader() {},
    draw: (name, fn) => { if (fn) draws[name] = fn; else run(name); },
    onData: (fn) => { subs.push(fn); fn(); },
    colors: ['#6c5cff', '#ff6fae', '#2fd8a4', '#ffb35c'],
    setLink: (id) => { try { history.replaceState(null, '', '#' + id); } catch {} },
    params: () => ({}), setParams() {}, resetParams() {}, refresh() {},
  };
  window.claude = { use: async (n) => {
    if (n === 'user') return { id: async () => 'local' };
    if (n === 'db') return { doc: (path) => ({ set: async (row) => {
      const m = path.match(/^data\/team\/(goals|checkins)\/(.+)$/); if (!m) throw new Error('read-only');
      const o = local(STORE[m[1]]); o[m[2]] = row; localStorage.setItem(STORE[m[1]], JSON.stringify(o)); soon();
    } }) };
    throw new Error('not available');
  } };
  // --- encrypted health data (AES-GCM, key from PBKDF2-SHA256) ---
  const b64 = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
  let enc = null;
  const unlock = async (pw) => {
    if (!enc) enc = await fetch('data/private.enc.json').then((r) => r.json());
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
    const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: b64(enc.salt), iterations: enc.iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64(enc.iv) }, key, b64(enc.ct));
    const j = JSON.parse(new TextDecoder().decode(plain));
    rows.recovery = j.recovery; rows.checkins = j.checkins; unlocked = true;
    try { sessionStorage.setItem('rd.pw', pw); } catch {}
    document.documentElement.classList.add('rd-unlocked'); all();
  };
  window.rdUnlock = unlock;
  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('#rd-lock').forEach((f) => f.addEventListener('submit', async (ev) => {
      ev.preventDefault(); const msg = f.querySelector('.rd-lock-msg'); const pw = f.querySelector('input').value;
      if (msg) msg.textContent = 'กำลังตรวจรหัส…';
      try { await unlock(pw); } catch { if (msg) msg.textContent = 'รหัสไม่ถูกต้อง'; }
    }));
    let saved = null; try { saved = sessionStorage.getItem('rd.pw'); } catch {}
    if (saved) unlock(saved).catch(() => {});
  });
  Promise.all(Object.entries(FILES).map(([id, url]) => fetch(url).then((r) => r.json()).then((j) => { rows[id] = Array.isArray(j) ? j : j.rows; }).catch(() => { rows[id] = null; }))).then(all);
  window.addEventListener('resize', soon);
  document.addEventListener('DOMContentLoaded', () => {
    const mo = new MutationObserver(soon); document.querySelectorAll('.rd-sec').forEach((s) => mo.observe(s, { attributes: true, attributeFilter: ['hidden'] }));
  });
})();
