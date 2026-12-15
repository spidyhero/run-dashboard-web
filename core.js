
window.RD = (() => {
  const P = d3.utcParse('%Y-%m-%d');
  const TM = ['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'];
  const th = (d) => { const t = typeof d === 'string' ? P(d) : d; return t ? `${t.getUTCDate()} ${TM[t.getUTCMonth()]}` : '—'; };
  const pace = (s) => { s = Math.round(+s); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const today = () => { const n = new Date(); return new Date(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate())); };
  const daysTo = (s) => Math.round((P(s) - today()) / 864e5);
  const isoToday = () => today().toISOString().slice(0, 10);
  const ready = (el, ids) => {
    const st = ids.map((i) => dash.data(i).status);
    if (st.every((s) => s === 'ok')) { el.classList.remove('dash-skeleton'); return true; }
    if (st.some((s) => s === 'loading')) return false;
    el.classList.remove('dash-skeleton');
    const bad = st.some((s) => s === 'error' || s === 'missing');
    if (el.tagName === 'TBODY' || el.tagName === 'SELECT') { el.replaceChildren(); return false; }
    if (el.tagName === 'B' || el.tagName === 'SPAN' || el.classList.contains('rd-num') || el.classList.contains('rd-kpi-s')) { el.textContent = '—'; return false; }
    const p = document.createElement('p'); p.className = 'rd-err';
    p.textContent = bad ? 'โหลดข้อมูลส่วนนี้ไม่สำเร็จ' : '—';
    el.replaceChildren(p); return false;
  };
  const tip = (el) => {
    let t = el.querySelector(':scope > .rd-tip');
    if (!t) { t = document.createElement('div'); t.className = 'rd-tip'; t.hidden = true; el.append(t); }
    return {
      show(ev, lines) {
        t.replaceChildren(...lines.map((l, i) => { const d = document.createElement('div'); if (i === 0) d.className = 'rd-tip-h'; d.textContent = l; return d; }));
        t.hidden = false;
        const r = el.getBoundingClientRect(); const w = t.offsetWidth;
        let x = ev.clientX - r.left + 12; const y = Math.max(0, ev.clientY - r.top - 40);
        if (x + w > r.width) x = Math.max(0, ev.clientX - r.left - w - 12);
        t.style.left = x + 'px'; t.style.top = y + 'px';
      },
      hide() { t.hidden = true; },
    };
  };
  const svg = (el, W, H, label) => d3.select(el).append('svg').attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', label);
  const grid = (s, y, x0, x1) => s.append('g').attr('class', 'rd-gl').selectAll('line').data(y.ticks(4)).join('line').attr('x1', x0).attr('x2', x1).attr('y1', (d) => y(d)).attr('y2', (d) => y(d));
  const curWeek = (plan) => { const t = isoToday(); return plan.find((p) => p.start <= t && t <= p.end) || plan.find((p) => p.start > t) || plan[plan.length - 1]; };
  const C = { lav: '#6c5cff', lav2: '#9d92ff', lavT: '#efedff', lime: '#c6f432', ink: '#16151d', peach: '#ffb35c', pink: '#ff6fae', mint: '#2fd8a4', sky: '#3cc8ff', sun: '#ffd43b' };
  const ring = (parent, size, pct, opts = {}) => {
    const R = size / 2 - (opts.w || 8) / 2 - 1, Cc = 2 * Math.PI * R, c = size / 2;
    const s = d3.select(parent).append('svg').attr('width', size).attr('height', size).attr('role', 'img').attr('aria-label', opts.label || `${Math.round(pct * 100)}%`);
    s.append('circle').attr('cx', c).attr('cy', c).attr('r', R).style('fill', 'none').style('stroke', opts.track || 'rgba(255,255,255,.25)').style('stroke-width', opts.w || 8);
    s.append('circle').attr('cx', c).attr('cy', c).attr('r', R).attr('transform', `rotate(-90 ${c} ${c})`).style('fill', 'none').style('stroke', opts.color || C.lime).style('stroke-width', opts.w || 8).style('stroke-linecap', 'round').attr('stroke-dasharray', `${Math.max(0.001, Cc * Math.min(1, pct))} ${Cc}`);
    return s;
  };
  const hms = (tgt) => { tgt = Number(tgt); const h = Math.floor(tgt / 60), m = Math.floor(tgt % 60), s = Math.round((tgt % 1) * 60); return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`; };
  return { hms, P, th, pace, today, daysTo, isoToday, ready, tip, svg, grid, curWeek, C, ring, MAX_HR: 172 };
})();

dash.calc('weekly', {
  inputs: ['runs', 'plan'],
  title: 'ระยะรายสัปดาห์ เทียบแผน',
  description: 'รวมกิโลเมตรต่อสัปดาห์ (จันทร์–อาทิตย์) จากทุกการวิ่ง และช่วงกิโลเมตรตามแผนซ้อม',
  fn: (runs, plan) => {
    const monday = (d) => { const t = new Date(d + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() - ((t.getUTCDay() + 6) % 7)); return t.toISOString().slice(0, 10); };
    const m = new Map();
    const get = (k) => { if (!m.has(k)) m.set(k, { week: k, km: 0, runs: 0, plan_lo: null, plan_hi: null, phase: null }); return m.get(k); };
    for (const r of runs) { const o = get(monday(r.date)); o.km += Number(r.km); o.runs += 1; }
    for (const p of plan) { const o = get(p.start); o.plan_lo = Number(p.km_lo); o.plan_hi = Number(p.km_hi); o.phase = p.phase; }
    const keys = [...m.keys()].sort();
    const out = [];
    for (let d = new Date(keys[0] + 'T00:00:00Z'); d.toISOString().slice(0, 10) <= keys[keys.length - 1]; d.setUTCDate(d.getUTCDate() + 7)) {
      const o = get(d.toISOString().slice(0, 10)); out.push({ ...o, km: Math.round(o.km * 10) / 10 });
    }
    return out.filter((o) => o.week >= '2026-09-07');
  },
});

dash.calc('kpi', {
  inputs: ['runs', 'recovery'],
  title: 'ตัวเลขสรุป',
  description: 'ระยะและจำนวนครั้ง 28 วันจนถึงวันวิ่งล่าสุด, วิ่งไกลสุด, HR สูงสุดที่วัดได้ และค่าเฉลี่ยฟื้นตัว 7/30 วัน',
  fn: (runs, recovery) => {
    const lastRun = runs.map((r) => r.date).sort().pop();
    const back = (d, n) => { const t = new Date(d + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() - n); return t.toISOString().slice(0, 10); };
    const r28 = runs.filter((r) => r.date > back(lastRun, 28));
    const longest = runs.reduce((a, r) => (Number(r.km) > Number(a.km) ? r : a), runs[0]);
    const hrs = runs.map((r) => r.hr_max).filter((v) => v != null).map(Number);
    const lastRec = recovery.map((r) => r.date).sort().pop() || lastRun;
    const avg = (rows, f) => { const v = rows.map((r) => r[f]).filter((x) => x != null).map(Number); return v.length ? Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 10) / 10 : null; };
    const rec7 = recovery.filter((r) => r.date > back(lastRec, 7));
    const rec30 = recovery.filter((r) => r.date > back(lastRec, 30));
    return [{
      last_run: lastRun,
      km_28d: Math.round(r28.reduce((a, r) => a + Number(r.km), 0) * 10) / 10,
      runs_28d: r28.length,
      longest_km: Number(longest.km),
      longest_date: longest.date,
      hr_max_seen: hrs.length ? Math.max(...hrs) : null,
      rhr7: avg(rec7, 'rhr_whoop'), rhr30: avg(rec30, 'rhr_whoop'),
      hrv7: avg(rec7, 'hrv_ms'), hrv30: avg(rec30, 'hrv_ms'),
      sleep7: avg(rec7, 'sleep_h'), sleep30: avg(rec30, 'sleep_h'),
    }];
  },
});

dash.calc('goal_pace', {
  inputs: ['goals', 'runs'],
  title: 'เพซที่ต้องใช้และความพร้อมระยะ',
  description: 'เพซเฉลี่ยจากเวลาเป้าหารระยะ และไกลสุดใน 42 วันก่อนวิ่งล่าสุดเทียบระยะแข่ง',
  fn: (goals, runs) => {
    const lastRun = runs.map((r) => r.date).sort().pop();
    const t = new Date(lastRun + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() - 42);
    const from = t.toISOString().slice(0, 10);
    const long42 = Math.max(0, ...runs.filter((r) => r.date > from).map((r) => Number(r.km)));
    return goals.map((g) => {
      const has = g.target_min != null && g.target_min !== '' && Number(g.target_min) > 0;
      const sec = has ? Math.round(Number(g.target_min) * 60 / Number(g.distance_km)) : null;
      return {
        id: g.id,
        pace: has ? `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}` : null,
        pace_s: sec,
        long_42d_km: long42,
        ready_pct: Math.min(100, Math.round((long42 / Number(g.distance_km)) * 100)),
      };
    });
  },
});


// tabs, legend swatches, forms
(() => {
  const tabs = [...document.querySelectorAll('.rd-tab')];
  const open = (id) => {
    tabs.forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === id)));
    document.querySelectorAll('.rd-sec').forEach((s) => { s.hidden = s.id !== id; });
    dash.setLink(id);
  };
  const jump = (id) => requestAnimationFrame(() => {
    const smooth = !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    document.querySelectorAll('.rd-sec').forEach((s) => { if (s.id === id) s.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' }); });
  });
  tabs.forEach((b) => b.addEventListener('click', () => { open(b.dataset.tab); jump(b.dataset.tab); }));
  document.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => { open(b.dataset.go); jump(b.dataset.go); }));
  const h = (location.hash || '').slice(1);
  if (tabs.some((b) => b.dataset.tab === h)) open(h);

  let printed = null;
  window.addEventListener('beforeprint', () => { if (printed) return; printed = [...document.querySelectorAll('.rd-sec')].map((s) => s.hidden); document.querySelectorAll('.rd-sec').forEach((s) => { s.hidden = false; }); });
  window.addEventListener('afterprint', () => { if (!printed) return; document.querySelectorAll('.rd-sec').forEach((s, i) => { s.hidden = printed[i]; }); printed = null; });

  document.querySelectorAll('#ci-date').forEach((e) => { e.value = RD.isoToday(); });

  const flag = (okSel, badSel, ok) => {
    document.querySelectorAll(okSel).forEach((p) => { p.hidden = !ok; });
    document.querySelectorAll(badSel).forEach((p) => { p.hidden = ok; });
  };
  const save = async (path, row) => {
    try { const db = await claude.use('db'); await db.doc(path).set(row); return true; } catch { return false; }
  };

  document.querySelectorAll('#ci-form').forEach((f) => f.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const fd = new FormData(f); const date = String(fd.get('date') || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
    const row = { date, foot: Number(fd.get('foot')), hip: Number(fd.get('hip')), note: String(fd.get('note') || '') };
    if (fd.get('rpe') !== '' && fd.get('rpe') != null) row.rpe = Number(fd.get('rpe'));
    flag('#ci-ok', '#ci-bad', await save(`data/team/checkins/${date}`, row));
  }));

  document.querySelectorAll('#goal-form').forEach((f) => f.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const fd = new FormData(f);
    const tt = String(fd.get('target') || '').trim();
    const parts = tt ? tt.split(':').map(Number) : [];
    const min = !parts.length ? null : parts.length === 3 ? parts[0] * 60 + parts[1] + parts[2] / 60 : parts[0] + parts[1] / 60;
    const pick = f.querySelector('select');
    const id = pick && pick.value && pick.value !== '__new' ? pick.value : `g${Date.now()}`;
    const row = { name: String(fd.get('name')), date: String(fd.get('date')), distance_km: Number(fd.get('distance_km')), target_min: min == null ? null : Math.round(min * 100) / 100, location: String(fd.get('location') || ''), note: String(fd.get('note') || '') };
    flag('#goal-ok', '#goal-bad', await save(`data/team/goals/${id}`, row));
  }));
})();


// hero, KPIs, this week, light
const kfmt = { km_28d: (v) => d3.format('.1~f')(v), longest_km: (v) => d3.format('.2~f')(v), runs_28d: (v) => String(v), hr_max_seen: (v) => String(v), rhr7: (v) => d3.format('.1~f')(v), rhr30: (v) => d3.format('.1~f')(v), sleep7: (v) => d3.format('.1~f')(v), sleep30: (v) => d3.format('.1~f')(v) };
dash.draw('kpi', (el) => {
  if (!RD.ready(el, ['kpi'])) return;
  const v = dash.data('kpi').data[0][el.dataset.k];
  el.textContent = v == null ? '—' : (kfmt[el.dataset.k] || String)(v);
});
dash.draw('lastrun', (el) => {
  if (!RD.ready(el, ['kpi'])) return;
  const v = dash.data('kpi').data[0][el.dataset.k || 'last_run'];
  el.textContent = el.dataset.k ? `เมื่อ ${RD.th(v)}` : RD.th(v);
});

dash.draw('countdown', (el) => {
  if (!RD.ready(el, ['goals', 'goal_pace'])) return;
  const gp = new Map(dash.data('goal_pace').data.map((r) => [r.id, r]));
  const goals = dash.data('goals').data.filter((g) => RD.daysTo(g.date) >= 0).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 2);
  el.replaceChildren();
  if (!goals.length) { const p = document.createElement('p'); p.className = 'rd-sub'; p.textContent = 'ยังไม่มีรายการแข่งที่กำลังจะมาถึง ตั้งได้ที่แท็บเป้าหมาย'; el.append(p); return; }
  for (const g of goals) {
    const p = gp.get(g.id) || {};
    const c = document.createElement('div'); c.className = 'rd-cd';
    const rw = document.createElement('div'); rw.style.cssText = 'position:relative;flex:0 0 auto;width:74px;height:74px';
    RD.ring(rw, 74, (p.ready_pct || 0) / 100, { w: 9, color: RD.C.lav, track: '#e3e0fb', label: `ความพร้อมระยะ ${p.ready_pct ?? '—'}%` });
    const pc = document.createElement('span'); pc.style.cssText = 'position:absolute;inset:0;display:grid;place-items:center;font-weight:700;font-size:15px';
    pc.dataset.source = 'goal_pace'; pc.dataset.field = 'ready_pct'; pc.dataset.where = 'id=' + encodeURIComponent(g.id); pc.textContent = p.ready_pct != null ? `${p.ready_pct}%` : '—';
    rw.append(pc);
    const box = document.createElement('div'); box.style.minWidth = '0';
    const n = document.createElement('div'); n.className = 'rd-cd-name'; n.textContent = `${g.name} · ${RD.th(g.date)}`;
    const d = document.createElement('div'); d.className = 'rd-cd-days';
    const days = RD.daysTo(g.date); d.textContent = days === 0 ? 'วันนี้!' : String(days);
    if (days > 0) { const sm = document.createElement('small'); sm.textContent = 'วัน'; d.append(sm); }
    const m = document.createElement('div'); m.className = 'rd-cd-meta';
    if (p.pace) {
      const ps = document.createElement('b'); ps.dataset.source = 'goal_pace'; ps.dataset.field = 'pace'; ps.dataset.where = 'id=' + encodeURIComponent(g.id); ps.textContent = p.pace;
      m.append(`${d3.format('.1~f')(g.distance_km)} กม. · เป้า ${RD.hms(g.target_min)} · เพซ `, ps);
    } else m.append(`${d3.format('.1~f')(g.distance_km)} กม. · ยังไม่ตั้งเวลาเป้า`);
    box.append(n, d, m); c.append(rw, box); el.append(c);
  }
});

dash.draw('wk', (el) => {
  if (!RD.ready(el, ['plan'])) return;
  const w = RD.curWeek(dash.data('plan').data);
  el.dataset.where = 'week=' + encodeURIComponent(w.week);
  const f = el.dataset.f;
  el.textContent = String(w[f] ?? '—');
});

window.RD.level = (r) => { const v = Math.max(Number(r.foot) || 0, Number(r.hip) || 0); return v >= 5 ? ['แดง', 'var(--color-bad)', 'หยุดวิ่ง ปรึกษานักกายภาพ/แพทย์'] : v >= 3 ? ['เหลือง', 'var(--color-warn)', 'ลดระยะ 30–40% งดสไตรด์/เนิน'] : ['เขียว', 'var(--color-ok)', 'ซ้อมตามแผนได้']; };
dash.draw('light', (el) => {
  if (!RD.ready(el, ['checkins'])) return;
  const rows = [...dash.data('checkins').data].sort((a, b) => String(b.date).localeCompare(String(a.date)));
  el.replaceChildren();
  if (!rows.length) { const p = document.createElement('p'); p.className = 'rd-err'; p.textContent = 'ยังไม่มีเช็กอิน เพิ่มได้ที่แท็บฟื้นตัว & อาการ'; el.append(p); return; }
  const r = rows[0]; const [name, col, act] = RD.level(r);
  const dot = document.createElement('div'); dot.style.cssText = `width:46px;height:46px;border-radius:50%;flex:0 0 auto;background:${col};box-shadow:0 0 0 7px color-mix(in srgb, ${col} 22%, transparent),0 0 0 14px color-mix(in srgb, ${col} 10%, transparent);margin:6px`;
  const box = document.createElement('div');
  const t = document.createElement('div'); t.style.fontWeight = '600'; t.textContent = `ไฟ${name} · ${act}`;
  const s = document.createElement('div'); s.className = 'rd-goal-m';
  const mk = (f, v) => { const b = document.createElement('b'); b.dataset.source = 'checkins'; b.dataset.field = f; b.dataset.where = 'id=' + encodeURIComponent(r.id); b.textContent = v; return b; };
  s.append(`${RD.th(r.date)} · ฝ่าเท้า `, mk('foot', String(r.foot)), ' · สะโพก/ก้น ', mk('hip', String(r.hip)), r.note ? ` · ${r.note}` : '');
  box.append(t, s); el.append(dot, box);
});


// weekly chart
dash.draw('weekly', (el) => {
  if (!RD.ready(el, ['weekly'])) return;
  const rows = dash.data('weekly').data;
  el.replaceChildren();
  const W = el.clientWidth || 600, H = 250, m = { t: 26, r: 4, b: 28, l: 30 };
  const x = d3.scaleBand().domain(rows.map((r) => r.week)).range([m.l, W - m.r]).padding(0.3);
  const y = d3.scaleLinear().domain([0, (d3.max(rows, (r) => Math.max(r.km || 0, r.plan_hi || 0)) || 10) * 1.1]).nice().range([H - m.b, m.t]);
  const s = RD.svg(el, W, H, 'กราฟแท่งกิโลเมตรรายสัปดาห์ เทียบช่วงเป้าหมายตามแผน');
  const gid = 'rd-wk-g'; const g = s.append('defs').append('linearGradient').attr('id', gid).attr('x1', 0).attr('y1', 0).attr('x2', 0).attr('y2', 1);
  g.append('stop').attr('offset', 0).attr('stop-color', RD.C.lav); g.append('stop').attr('offset', 1).attr('stop-color', RD.C.lav2);
  RD.grid(s, y, m.l, W - m.r);
  s.append('g').attr('class', 'rd-ax').attr('transform', `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(4).tickSize(0).tickPadding(6));
  const bw = x.bandwidth(), rr = Math.min(bw / 2, 10);
  s.append('g').selectAll('rect').data(rows).join('rect').attr('x', (r) => x(r.week)).attr('width', bw).attr('y', m.t).attr('height', H - m.b - m.t).attr('rx', rr).style('fill', RD.C.lavT);
  s.append('g').selectAll('rect').data(rows.filter((r) => r.plan_hi != null)).join('rect')
    .attr('x', (r) => x(r.week) + bw * 0.15).attr('width', bw * 0.7).attr('y', (r) => y(r.plan_hi)).attr('height', (r) => Math.max(6, y(r.plan_lo) - y(r.plan_hi))).attr('rx', Math.min(bw * 0.35, 8)).style('fill', RD.C.lime).style('stroke', RD.C.ink).style('stroke-width', 1).style('stroke-opacity', 0.15);
  const t = RD.isoToday();
  s.append('g').selectAll('rect').data(rows.filter((r) => r.km > 0)).join('rect')
    .attr('x', (r) => x(r.week)).attr('width', bw).attr('rx', rr).style('fill', `url(#${gid})`)
    .attr('y', (r) => y(r.km)).attr('height', (r) => Math.max(rr * 2, y(0) - y(r.km)));
  if (bw > 18) s.append('g').selectAll('text').data(rows.filter((r) => r.km > 0)).join('text').attr('class', 'rd-lbl').attr('text-anchor', 'middle')
    .attr('x', (r) => x(r.week) + bw / 2).attr('y', (r) => y(r.km) - 6).text((r) => d3.format('.0f')(r.km));
  const cur = rows.find((r) => { const e = new Date(r.week + 'T00:00:00Z'); e.setUTCDate(e.getUTCDate() + 6); return r.week <= t && t <= e.toISOString().slice(0, 10); });
  if (cur) {
    const cx = x(cur.week) + bw / 2;
    const gg = s.append('g').attr('transform', `translate(${cx},${m.t - 14})`);
    gg.append('rect').attr('x', -22).attr('y', -10).attr('width', 44).attr('height', 18).attr('rx', 9).style('fill', RD.C.ink);
    gg.append('text').attr('text-anchor', 'middle').attr('y', 3).style('fill', '#fff').style('font-size', '10.5px').style('font-weight', 700).text('วันนี้');
  }
  const every = Math.max(1, Math.ceil(rows.length / Math.max(1, Math.floor((W - m.l) / 58))));
  s.append('g').attr('class', 'rd-ax').attr('transform', `translate(0,${H - m.b})`)
    .call(d3.axisBottom(x).tickSize(0).tickPadding(10).tickValues(rows.map((r) => r.week).filter((_, i) => i % every === 0)).tickFormat(RD.th));
  const tp = RD.tip(el);
  s.append('g').selectAll('rect').data(rows).join('rect').attr('x', (r) => x(r.week) - x.step() * x.paddingInner() / 2).attr('width', x.step()).attr('y', m.t).attr('height', H - m.t - m.b).style('fill', 'transparent')
    .on('pointermove', (ev, r) => tp.show(ev, [`สัปดาห์ ${RD.th(r.week)}`, `วิ่ง ${d3.format('.1f')(r.km)} กม. · ${r.runs} ครั้ง`, r.plan_hi != null ? `แผน ${r.plan_lo}–${r.plan_hi} กม. (${r.phase})` : 'ไม่มีแผน']))
    .on('pointerleave', () => tp.hide());
});

dash.draw('weekstrip', (el) => {
  if (!RD.ready(el, ['runs', 'plan'])) return;
  const t = RD.today(); const iso = (d) => d.toISOString().slice(0, 10);
  const mon = new Date(t); mon.setUTCDate(t.getUTCDate() - ((t.getUTCDay() + 6) % 7));
  const runs = dash.data('runs').data; const w = RD.curWeek(dash.data('plan').data);
  const planned = { 1: w.tue, 3: w.thu, 5: w.sat, 6: w.sun };
  const DN = ['จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.', 'อา.'];
  el.replaceChildren();
  for (let i = 0; i < 7; i++) {
    const d = new Date(mon); d.setUTCDate(mon.getUTCDate() + i); const k = iso(d);
    const km = runs.filter((r) => r.date === k).reduce((a, r) => a + Number(r.km), 0);
    const p = planned[i]; const isPlan = p && !/^(–|-|พัก)$/.test(String(p).trim());
    const box = document.createElement('div'); box.className = 'rd-dd' + (km > 0 ? ' done' : '') + (isPlan ? ' plan' : '') + (k === iso(t) ? ' today' : '');
    box.title = isPlan ? p : '';
    const nm = document.createElement('span'); nm.textContent = DN[i];
    const c = document.createElement('span'); c.className = 'c';
    if (km > 0) { const s = d3.select(c).append('svg').attr('width', 14).attr('height', 14).attr('viewBox', '0 0 24 24'); s.append('path').attr('d', 'M5 12.5l4.5 4.5L19 7').style('fill', 'none').style('stroke', 'currentColor').style('stroke-width', 3.2).style('stroke-linecap', 'round').style('stroke-linejoin', 'round'); }
    else c.textContent = String(d.getUTCDate());
    const kk = document.createElement('span'); kk.className = 'k'; kk.textContent = km > 0 ? `${d3.format('.1f')(km)}` : (isPlan ? '•' : '');
    box.append(nm, c, kk); el.append(box);
  }
});

dash.draw('tile', (el) => {
  const k = el.dataset.metric;
  const src = { weeks: ['weekly'], rhr: ['recovery'], sleep: ['recovery'], ring: ['goal_pace'] }[k];
  if (!RD.ready(el, src)) return;
  el.replaceChildren();
  const W = el.clientWidth || 140, H = 56;
  const dark = el.closest('.rd-tile.lime') ? RD.C.ink : el.closest('.rd-tile.ink') ? RD.C.lime : RD.C.lav;
  if (k === 'weeks') {
    const t = RD.isoToday();
    const rows = dash.data('weekly').data.filter((r) => r.week <= t).slice(-8);
    const x = d3.scaleBand().domain(rows.map((r) => r.week)).range([0, W]).padding(0.35);
    const y = d3.scaleLinear().domain([0, d3.max(rows, (r) => r.km) || 1]).range([H, 4]);
    const s = RD.svg(el, W, H, 'แท่งระยะ 8 สัปดาห์ล่าสุด');
    s.selectAll('.tr').data(rows).join('rect').attr('x', (r) => x(r.week)).attr('width', x.bandwidth()).attr('y', 4).attr('height', H - 4).attr('rx', x.bandwidth() / 2).style('fill', 'rgba(23,22,28,.08)');
    s.selectAll('.b').data(rows).join('rect').attr('x', (r) => x(r.week)).attr('width', x.bandwidth()).attr('y', (r) => y(r.km)).attr('height', (r) => Math.max(x.bandwidth(), H - y(r.km))).attr('rx', x.bandwidth() / 2).style('fill', RD.C.ink).style('opacity', (r, i) => (i === rows.length - 1 ? 1 : 0.85));
    const tp = RD.tip(el);
    s.selectAll('.h').data(rows).join('rect').attr('x', (r) => x(r.week) - 2).attr('width', x.step()).attr('y', 0).attr('height', H).style('fill', 'transparent').on('pointermove', (ev, r) => tp.show(ev, [`สัปดาห์ ${RD.th(r.week)}`, `${d3.format('.1f')(r.km)} กม.`])).on('pointerleave', () => tp.hide());
  } else if (k === 'rhr') {
    const all = dash.data('recovery').data.filter((r) => r.rhr_whoop != null).slice(-30).map((r) => ({ ...r, d: RD.P(r.date), v: Number(r.rhr_whoop) }));
    const x = d3.scaleUtc().domain(d3.extent(all, (r) => r.d)).range([2, W - 2]);
    const y = d3.scaleLinear().domain([d3.min(all, (r) => r.v) - 2, d3.max(all, (r) => r.v) + 2]).range([H - 2, 6]);
    const s = RD.svg(el, W, H, 'เส้น Resting HR 30 วัน');
    const gid = 'rg-rhr'; const g = s.append('defs').append('linearGradient').attr('id', gid).attr('x1', 0).attr('y1', 0).attr('x2', 0).attr('y2', 1);
    g.append('stop').attr('offset', 0).attr('stop-color', RD.C.lav).attr('stop-opacity', 0.45); g.append('stop').attr('offset', 1).attr('stop-color', RD.C.lav).attr('stop-opacity', 0);
    s.append('path').datum(all).attr('d', d3.area().x((r) => x(r.d)).y0(H).y1((r) => y(r.v))).style('fill', `url(#${gid})`);
    s.append('path').datum(all).attr('d', d3.line().x((r) => x(r.d)).y((r) => y(r.v))).style('fill', 'none').style('stroke', RD.C.lav).style('stroke-width', 2);
    const l = all[all.length - 1]; if (l) s.append('circle').attr('cx', x(l.d)).attr('cy', y(l.v)).attr('r', 4).style('fill', '#fff').style('stroke', RD.C.lav).style('stroke-width', 2.5);
  } else if (k === 'sleep') {
    const rows = dash.data('recovery').data.filter((r) => r.sleep_h != null).slice(-7);
    const x = d3.scaleBand().domain(rows.map((r) => r.date)).range([0, W]).padding(0.45);
    const y = d3.scaleLinear().domain([0, 9]).range([H, 2]);
    const s = RD.svg(el, W, H, 'แท่งชั่วโมงนอน 7 คืนล่าสุด');
    s.selectAll('.tr').data(rows).join('rect').attr('x', (r) => x(r.date)).attr('width', x.bandwidth()).attr('y', 2).attr('height', H - 2).attr('rx', x.bandwidth() / 2).style('fill', 'rgba(255,255,255,.12)');
    s.selectAll('.b').data(rows).join('rect').attr('x', (r) => x(r.date)).attr('width', x.bandwidth()).attr('y', (r) => y(Math.min(9, +r.sleep_h))).attr('height', (r) => H - y(Math.min(9, +r.sleep_h))).attr('rx', x.bandwidth() / 2).style('fill', (r) => (+r.sleep_h >= 7 ? RD.C.lime : '#ffffff'));
    const tp = RD.tip(el);
    s.selectAll('.h').data(rows).join('rect').attr('x', (r) => x(r.date) - 2).attr('width', x.step()).attr('y', 0).attr('height', H).style('fill', 'transparent').on('pointermove', (ev, r) => tp.show(ev, [RD.th(r.date), `นอน ${r.sleep_h} ชม.`])).on('pointerleave', () => tp.hide());
  } else {
    const h = dash.data('goal_pace').data.find((r) => r.id === 'half') || dash.data('goal_pace').data.slice(-1)[0];
    if (!h) return;
    const wrap = document.createElement('div'); wrap.style.cssText = 'display:flex;align-items:center;gap:10px;height:56px';
    RD.ring(wrap, 52, h.ready_pct / 100, { w: 7, color: RD.C.ink, track: 'rgba(23,22,28,.12)', label: `ไกลสุด ${h.ready_pct}% ของระยะฮาล์ฟ` });
    const t = document.createElement('div'); t.style.cssText = 'font-size:11px;line-height:1.35';
    const b = document.createElement('b'); b.style.fontSize = '15px'; b.dataset.source = 'goal_pace'; b.dataset.field = 'ready_pct'; b.dataset.where = 'id=' + encodeURIComponent(h.id); b.textContent = `${h.ready_pct}%`;
    t.append(b, document.createElement('br'), 'ของระยะฮาล์ฟ');
    wrap.append(t); el.append(wrap);
  }
});

const STK = {"night": "assets/st-night.webp", "mist": "assets/st-mist.webp", "park": "assets/st-park.webp", "city": "assets/st-city.webp", "medal": "assets/st-medal.webp", "shoe": "assets/st-shoe.webp"};
const RACE_KIND = (g) => {
  const n = String(g.name || '') + ' ' + String(g.note || '');
  if (Number(g.distance_km) > 20) return { bg: RD.C.pink, ic: 'M8 3h8l-2 6h-4zM12 9a6 6 0 1 0 .01 0zM12 12v3l2 1', tag: 'ฮาล์ฟ', st: STK.medal };
  if (/night|ไนท์|กลางคืน/i.test(n)) return { bg: RD.C.lav, ic: 'M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z', tag: 'Night Run', st: STK.night };
  if (/หมอก|mist|fog/i.test(n)) return { bg: RD.C.sky, ic: 'M6 17h11a4 4 0 0 0 0-8 6 6 0 0 0-11.5 1.5A3.5 3.5 0 0 0 6 17zM4 21h16', tag: 'วิ่งในหมอก', st: STK.mist };
  if (/park/i.test(n)) return { bg: '#7bc62d', ic: 'M12 3l6 9h-4l4 6H6l4-6H6zM12 18v3', tag: 'Park Run', st: STK.park };
  if (/city|yrc/i.test(n)) return { bg: RD.C.peach, ic: 'M4 21V9l5-3v15M9 21V4l7 3v14M16 21v-9l4 2v7M3 21h18', tag: 'City Run', st: STK.city };
  return { bg: RD.C.mint, ic: 'M3 17l5-1 3-4 3 2 4-1 3 3v2H3z', tag: 'Fun Run', st: STK.shoe };
};
dash.draw('racecal', (el) => {
  if (!RD.ready(el, ['goals', 'goal_pace'])) return;
  const gp = new Map(dash.data('goal_pace').data.map((r) => [r.id, r]));
  const goals = [...dash.data('goals').data].sort((a, b) => String(a.date).localeCompare(String(b.date)));
  const TM = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  const DW = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'];
  el.replaceChildren();
  if (!goals.length) { const p = document.createElement('p'); p.className = 'rd-err'; p.textContent = 'ยังไม่มีรายการแข่ง เพิ่มได้ที่แท็บเป้าหมาย'; el.append(p); return; }
  for (const g of goals) {
    const k = RACE_KIND(g); const d = RD.P(g.date); const days = RD.daysTo(g.date); const p = gp.get(g.id) || {};
    const tk = document.createElement('div'); tk.className = 'rd-tk' + (days < 0 ? ' past' : '');
    const db = document.createElement('div'); db.className = 'rd-tk-d'; db.style.background = k.bg; if (k.bg === RD.C.sun || k.bg === '#7bc62d') db.style.color = RD.C.ink;
    const s1 = document.createElement('span'); s1.textContent = DW[d.getUTCDay()];
    const b = document.createElement('b'); b.textContent = String(d.getUTCDate());
    const s2 = document.createElement('span'); s2.textContent = `${TM[d.getUTCMonth()]} ${String(d.getUTCFullYear() + 543).slice(2)}`;
    db.append(s1, b, s2);
    const body = document.createElement('div'); body.className = 'rd-tk-b';
    const n = document.createElement('div'); n.className = 'rd-tk-n'; n.textContent = g.name;
    const l = document.createElement('div'); l.className = 'rd-tk-l'; l.textContent = g.location || g.note || '';
    const m = document.createElement('div'); m.className = 'rd-tk-m';
    const pill = document.createElement('span'); pill.className = 'rd-pill'; pill.textContent = `${d3.format('.1~f')(g.distance_km)} K`;
    const cd = document.createElement('span'); cd.className = 'rd-pill lime'; cd.textContent = days > 0 ? `อีก ${days} วัน` : days === 0 ? 'วันนี้!' : 'จบแล้ว';
    m.append(pill, cd);
    if (p.pace) { const pc = document.createElement('span'); pc.append('เพซเป้า '); const pb = document.createElement('b'); pb.dataset.source = 'goal_pace'; pb.dataset.field = 'pace'; pb.dataset.where = 'id=' + encodeURIComponent(g.id); pb.textContent = p.pace; pc.append(pb); m.append(pc); }
    body.append(n, l, m);
    const ic = document.createElement('img'); ic.className = 'rd-tk-ic'; ic.src = k.st; ic.alt = k.tag;
    tk.append(db, body, ic); el.append(tk);
  }
});

// ---- Coach Mint: advice from the data ----
dash.calc('coach', {
  inputs: ['kpi', 'runs', 'checkins', 'goals'],
  title: 'คำแนะนำจากโค้ชมิ้นท์',
  description: 'กฎง่ายๆ ที่อ่านจากตัวเลขสรุป การวิ่ง เช็กอินอาการ และวันแข่ง แล้วเลือกคำแนะนำ',
  fn: (kpi, runs, checkins, goals) => {
    const k = kpi[0] || {}; const out = [];
    const now = new Date(); const today = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
    const dayDiff = (s) => Math.round((new Date(s + 'T00:00:00Z') - today) / 864e5);
    // 1 sleep
    if (k.sleep7 != null) out.push(k.sleep7 < 7
      ? { id: 'sleep', cat: 'ฟื้นตัว', level: 'warn', title: 'นอนยังไม่พอ', value: k.sleep7, unit: 'ชม./คืน', text: 'ต่ำกว่า 7 ชม. ร่างกายซ่อมกล้ามเนื้อได้ไม่เต็มที่ ลองเข้านอนเร็วขึ้น 30 นาที ปิดจอ 1 ชม.ก่อนนอน และงดกาแฟหลังบ่ายสอง' }
      : { id: 'sleep', cat: 'ฟื้นตัว', level: 'ok', title: 'นอนดีมาก', value: k.sleep7, unit: 'ชม./คืน', text: 'รักษาเวลานอนให้สม่ำเสมอ โดยเฉพาะคืนก่อนวิ่งยาวและก่อนแข่ง' });
    // 2 resting HR
    if (k.rhr7 != null && k.rhr30 != null) {
      const d = Math.round((k.rhr7 - k.rhr30) * 10) / 10;
      out.push(d >= 3
        ? { id: 'rhr', cat: 'ฟื้นตัว', level: 'warn', title: 'ชีพจรขณะพักสูงกว่าปกติ', value: d, unit: 'bpm จากค่าเฉลี่ย 30 วัน', text: 'สัญญาณร่างกายล้า นอนน้อย ดื่มแอลกอฮอล์ หรือเริ่มป่วย วันนี้ซ้อมเบาลง ดื่มน้ำมากขึ้น และงดแอลกอฮอล์' }
        : { id: 'rhr', cat: 'ฟื้นตัว', level: 'ok', title: 'หัวใจพักฟื้นปกติ', value: d, unit: 'bpm จากค่าเฉลี่ย 30 วัน', text: 'ชีพจรขณะพักอยู่ในช่วงปกติ พร้อมซ้อมตามแผน' });
    }
    // 3 gap since last run
    if (k.last_run) {
      const gap = -dayDiff(k.last_run);
      out.push(gap > 4
        ? { id: 'gap', cat: 'ซ้อม', level: 'warn', title: 'ห่างการวิ่งหลายวัน', value: gap, unit: 'วันนับจากวิ่งล่าสุด (ที่บันทึก)', text: 'ถ้ามีวิ่งที่ยังไม่ได้ส่งข้อมูล ส่งไฟล์มาอัปเดตได้ ถ้าไม่ได้วิ่งจริง กลับมาเริ่มด้วยวิ่งเบา 30 นาที ก่อนเพิ่มความหนัก' }
        : { id: 'gap', cat: 'ซ้อม', level: 'ok', title: 'ซ้อมต่อเนื่องดี', value: gap, unit: 'วันนับจากวิ่งล่าสุด', text: 'ความสม่ำเสมอสำคัญกว่าความเร็ว รักษา 3–4 วัน/สัปดาห์' });
    }
    // 4 long-run readiness
    if (k.longest_km != null) out.push(k.longest_km < 14
      ? { id: 'long', cat: 'ซ้อม', level: 'info', title: 'ไต่ระยะวิ่งยาวสู่ฮาล์ฟ', value: k.longest_km, unit: 'กม. ไกลสุดตอนนี้', text: 'เป้าคือวิ่งยาวให้ได้ 14–16 กม. อย่างน้อย 1 ครั้งก่อนฮาล์ฟ เพิ่มครั้งละ 1–2 กม. ใช้เพซช้าที่ยังพูดเป็นประโยคได้' }
      : { id: 'long', cat: 'ซ้อม', level: 'ok', title: 'ระยะวิ่งยาวพร้อมแล้ว', value: k.longest_km, unit: 'กม. ไกลสุด', text: 'ช่วงนี้รักษาระยะ ไม่ต้องเพิ่มเกิน 16 กม. แล้วค่อยลดก่อนแข่ง' });
    // 5 next race
    const next = goals.filter((g) => dayDiff(g.date) >= 0).sort((a, b) => String(a.date).localeCompare(String(b.date)))[0];
    if (next) {
      const d = dayDiff(next.date);
      out.push(d <= 7
        ? { id: 'race', cat: 'แข่ง', level: 'info', title: `สัปดาห์แข่ง: ${next.name}`, value: d, unit: 'วันถึงวันแข่ง', text: 'ลดระยะซ้อมลง ~40% ไม่ลองรองเท้าหรืออาหารใหม่ เพิ่มข้าว/แป้งมื้อเย็นก่อนวันแข่ง เตรียมชุดและเบอร์วิ่งคืนก่อนหน้า' }
        : { id: 'race', cat: 'แข่ง', level: 'info', title: `งานถัดไป: ${next.name}`, value: d, unit: 'วันถึงวันแข่ง', text: 'ซ้อมตามตาราง และฝึกกินอาหาร/น้ำแบบเดียวกับวันแข่งตอนวิ่งยาว' });
    }
    // 6 pain check-in
    const last = [...checkins].sort((a, b) => String(b.date).localeCompare(String(a.date)))[0];
    if (last) {
      const p = Math.max(Number(last.foot) || 0, Number(last.hip) || 0);
      out.push(p >= 5 ? { id: 'pain', cat: 'อาการ', level: 'bad', title: 'อาการเจ็บระดับแดง', value: p, unit: '/10 ปวดสูงสุดล่าสุด', text: 'หยุดวิ่งก่อน และปรึกษานักกายภาพหรือแพทย์ ห้ามฝืน' }
        : p >= 3 ? { id: 'pain', cat: 'อาการ', level: 'warn', title: 'อาการเจ็บระดับเหลือง', value: p, unit: '/10 ปวดสูงสุดล่าสุด', text: 'ลดระยะ 30–40% งดสไตรด์และเนิน 2–3 วัน ยืดสะโพกและน่องทุกวัน' }
        : { id: 'pain', cat: 'อาการ', level: 'ok', title: 'อาการอยู่ในโซนเขียว', value: p, unit: '/10 ปวดสูงสุดล่าสุด', text: 'ทำ glute bridge และ calf raise 10 นาทีหลังวิ่ง ช่วยกันสะโพกและฝ่าเท้ากลับมาเจ็บ' });
    }
    // 7 cadence
    const recent = runs.filter((r) => r.cadence != null && Number(r.pace_s) <= 480).sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 5);
    if (recent.length) {
      const cad = Math.round(recent.reduce((a, r) => a + Number(r.cadence), 0) / recent.length);
      out.push(cad < 165
        ? { id: 'cad', cat: 'ฟอร์ม', level: 'info', title: 'ลองเพิ่มรอบขาเล็กน้อย', value: cad, unit: 'ก้าว/นาที เฉลี่ย 5 ครั้งล่าสุด', text: 'เพิ่มทีละ ~5% (ราว 8 ก้าว/นาที) ด้วยก้าวสั้นลงนิด ช่วยลดแรงกระแทกที่สะโพกและฝ่าเท้า ฝึกในวันวิ่งเบาด้วยเมโทรนอม' }
        : { id: 'cad', cat: 'ฟอร์ม', level: 'ok', title: 'รอบขากำลังดี', value: cad, unit: 'ก้าว/นาที เฉลี่ย 5 ครั้งล่าสุด', text: 'รักษาจังหวะนี้ เน้นลำตัวตรงและลงเท้าใต้สะโพก' });
    }
    return out;
  },
});

dash.draw('coach', (el) => {
  if (!RD.ready(el, ['coach'])) return;
  const rows = dash.data('coach').data;
  const limit = Number(el.dataset.limit || 99);
  const order = { bad: 0, warn: 1, info: 2, ok: 3 };
  const list = [...rows].sort((a, b) => order[a.level] - order[b.level]).slice(0, limit);
  const COL = { bad: ['#ffe1e1', '#e5484d'], warn: ['#fff3c9', '#d99a00'], info: ['#e7f0ff', '#4b6bff'], ok: ['#eafbd0', '#3f8a00'] };
  const LBL = { bad: 'ต้องระวัง', warn: 'ควรปรับ', info: 'แนะนำ', ok: 'ดีแล้ว' };
  el.replaceChildren();
  for (const r of list) {
    const c = document.createElement('div'); c.className = 'rd-adv'; c.style.background = COL[r.level][0];
    const top = document.createElement('div'); top.className = 'rd-adv-top';
    const tag = document.createElement('span'); tag.className = 'rd-adv-tag'; tag.style.background = COL[r.level][1]; tag.textContent = `${r.cat} · ${LBL[r.level]}`;
    top.append(tag);
    const t = document.createElement('div'); t.className = 'rd-adv-t'; t.textContent = r.title;
    const v = document.createElement('div'); v.className = 'rd-adv-v';
    const b = document.createElement('b'); b.dataset.source = 'coach'; b.dataset.field = 'value'; b.dataset.where = 'id=' + encodeURIComponent(r.id);
    b.textContent = (r.id === 'rhr' && r.value > 0 ? '+' : '') + d3.format('.1~f')(r.value); b.style.color = COL[r.level][1];
    const u = document.createElement('span'); u.textContent = ' ' + r.unit; v.append(b, u);
    const p = document.createElement('p'); p.textContent = r.text;
    c.append(top, t, v, p); el.append(c);
  }
});

// ---- Today card: what to do today ----
dash.calc('today', {
  inputs: ['plan', 'goals', 'checkins'],
  title: 'วันนี้ควรทำอะไร',
  description: 'เลือกงานของวันนี้จากตารางซ้อม (อ./พฤ./ส./อา. = วิ่ง, จ./พ. = เวท, ศ. = พัก) แทนด้วยวันแข่งถ้าตรงกัน และเตือนถ้าเช็กอินอาการล่าสุดเป็นเหลือง/แดง',
  fn: (plan, goals, checkins) => {
    const n = new Date(); const t = new Date(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()));
    const iso = (d) => d.toISOString().slice(0, 10); const today = iso(t);
    const tmr = new Date(t); tmr.setUTCDate(t.getUTCDate() + 1);
    const dow = (t.getUTCDay() + 6) % 7; // 0 = Monday
    const DAY = ['จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์', 'อาทิตย์'];
    const wk = plan.find((p) => p.start <= today && today <= p.end) || plan.find((p) => p.start > today) || plan[plan.length - 1] || {};
    const race = goals.find((g) => g.date === today);
    const raceTmr = goals.find((g) => g.date === iso(tmr));
    let kind = 'rest', title = 'พักฟื้น', detail = 'เดินเบาๆ 20–30 นาที ยืดสะโพกและน่อง', fuel = 'โปรตีนกระจาย 3–4 มื้อ ดื่มน้ำให้พอ';
    const run = { 1: wk.tue, 3: wk.thu, 5: wk.sat, 6: wk.sun }[dow];
    if (race) { kind = 'race'; title = `วันแข่ง: ${race.name}`; detail = 'วอร์ม 10 นาที ออกช้า 2 กม.แรก แล้วถือเพซตามแผน เร่งเฉพาะช่วงท้ายถ้ายังสบาย'; fuel = 'มื้อเช้า 2–3 ชม.ก่อนออกตัว: กล้วย + ขนมปัง + น้ำ ไม่ลองอาหารใหม่'; }
    else if (raceTmr) { kind = 'rest'; title = 'พัก เตรียมแข่งพรุ่งนี้'; detail = `พรุ่งนี้ ${raceTmr.name} · เดินเบาหรือวิ่งเขย่าขา 10 นาที เตรียมชุด เบอร์วิ่ง รองเท้า นอนเร็ว`; fuel = 'มื้อเย็นเพิ่มข้าว/เส้น ½–1 ทัพพี งดแอลกอฮอล์และอาหารเผ็ดจัด'; }
    else if (run && !/^(–|-|พัก)/.test(String(run).trim())) {
      kind = /ยาว|แข่ง|10K|21/.test(run) ? 'long' : 'run'; title = run;
      detail = dow === 1 ? 'คลาสวิ่ง 17:30 · ออกแรงตามโค้ช ช่วงเบาให้คุม HR ≤ 140' : kind === 'long' ? 'เพซช้าที่ยังพูดเป็นประโยคได้ เดินพัก 1 นาทีทุก 15–20 นาทีได้' : 'วิ่งเบา HR ≤ 140 · ตามด้วยสไตรด์ถ้าแผนกำหนด';
      fuel = kind === 'long' ? 'คืนก่อนเพิ่มคาร์บ · วิ่งเกิน 60 นาทีจิบน้ำ/เกลือแร่ · หลังวิ่งคาร์บ + โปรตีน' : 'กินกล้วยหรือขนมปัง 1 แผ่น 1–2 ชม.ก่อนวิ่ง · หลังวิ่งดื่มน้ำ + โปรตีน';
    } else if (dow === 0) { kind = 'strength'; title = 'เวทช่วงบน'; detail = `อก แขน ไหล่ ท้อง · ${wk.strength || ''}`; fuel = 'โปรตีน ~20 ก. หลังเวท (นม/ไข่/อกไก่)'; }
    else if (dow === 2) { kind = 'strength'; title = 'เวทช่วงล่าง + สะโพก 20–25 นาที'; detail = 'glute bridge, single-leg RDL, side plank, calf raise ช้าๆ · ' + (wk.strength || ''); fuel = 'โปรตีน ~20 ก. หลังเวท'; }
    else if (dow === 4) { kind = 'rest'; title = 'พัก หรือวิ่งเขย่าขา 10–15 นาที'; detail = 'ร่างกายแข็งแรงขึ้นตอนพัก ยืดเหยียด 10 นาที'; }
    const last = [...checkins].sort((a, b) => String(b.date).localeCompare(String(a.date)))[0];
    let alert = '';
    if (last && (t - new Date(last.date + 'T00:00:00Z')) / 864e5 <= 3) {
      const p = Math.max(Number(last.foot) || 0, Number(last.hip) || 0);
      if (p >= 5) alert = 'อาการเจ็บระดับแดง: งดวิ่ง ปรึกษานักกายภาพ/แพทย์';
      else if (p >= 3) alert = 'อาการเจ็บระดับเหลือง: ลดระยะ 30–40% งดสไตรด์/เนิน';
    }
    return [{ date: today, day: DAY[dow], phase: wk.phase || '', kind, title, detail, fuel, alert }];
  },
});

dash.draw('today', (el) => {
  if (!RD.ready(el, ['today'])) return;
  const r = dash.data('today').data[0];
  const COL = { race: ['#ff6fae', '#fff'], long: ['#6c5cff', '#fff'], run: ['#c6f432', '#16151d'], strength: ['#ffb35c', '#16151d'], rest: ['#3cc8ff', '#16151d'] };
  const LBL = { race: 'วันแข่ง', long: 'วิ่งยาว/แข่ง', run: 'วันวิ่ง', strength: 'วันเวท', rest: 'วันพัก' };
  const [bg, fg] = COL[r.kind] || COL.rest;
  el.replaceChildren();
  const top = document.createElement('div'); top.className = 'rd-td-top';
  const d = document.createElement('span'); d.className = 'rd-pill'; d.textContent = `วัน${r.day} · ${RD.th(r.date)}`;
  const k = document.createElement('span'); k.className = 'rd-pill'; k.style.background = bg; k.style.color = fg; k.textContent = LBL[r.kind];
  top.append(d, k);
  if (r.phase) { const ph = document.createElement('span'); ph.className = 'rd-pill lime'; ph.textContent = r.phase; top.append(ph); }
  const t = document.createElement('div'); t.className = 'rd-td-title'; t.dataset.source = 'today'; t.dataset.field = 'title'; t.dataset.row = '0'; t.textContent = r.title;
  const p = document.createElement('p'); p.className = 'rd-td-detail'; p.textContent = r.detail;
  el.append(top, t, p);
  if (r.alert) { const a = document.createElement('div'); a.className = 'rd-td-alert'; a.textContent = '⚠ ' + r.alert; el.append(a); }
  const f = document.createElement('div'); f.className = 'rd-td-fuel'; const fb = document.createElement('b'); fb.textContent = 'กินอะไร: '; f.append(fb, r.fuel); el.append(f);
});
