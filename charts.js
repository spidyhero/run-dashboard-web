
// runs tab
dash.draw('scatter', (el) => {
  if (!RD.ready(el, ['runs'])) return;
  const rows = dash.data('runs').data.filter((r) => r.hr_avg != null && Number(r.pace_s) <= 540 && r.type !== 'คลาส');
  el.replaceChildren();
  const W = el.clientWidth || 600, H = 260, m = { t: 12, r: 12, b: 34, l: 38 };
  const ext = d3.extent(rows, (r) => Number(r.pace_s));
  const x = d3.scaleLinear().domain([ext[1] + 10, ext[0] - 10]).range([m.l, W - m.r]);
  const y = d3.scaleLinear().domain(d3.extent(rows, (r) => Number(r.hr_avg))).nice().range([H - m.b, m.t]).domain([d3.min(rows, (r) => +r.hr_avg) - 4, d3.max(rows, (r) => +r.hr_avg) + 4]);
  const s = RD.svg(el, W, H, 'กราฟจุด เพซเฉลี่ยเทียบ HR เฉลี่ยของแต่ละการวิ่ง');
  RD.grid(s, y, m.l, W - m.r);
  s.append('g').attr('class', 'rd-ax').attr('transform', `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(4).tickSize(0).tickPadding(6)).call((g) => g.select('.domain').remove());
  s.append('g').attr('class', 'rd-ax').attr('transform', `translate(0,${H - m.b})`).call(d3.axisBottom(x).ticks(Math.max(3, Math.floor(W / 90))).tickFormat(RD.pace).tickSize(0).tickPadding(8)).call((g) => g.select('.domain').style('stroke', 'var(--cds-chart-axis)'));
  s.append('text').attr('class', 'rd-lbl mut').attr('x', W - m.r).attr('y', H - 2).attr('text-anchor', 'end').text('เร็วขึ้น →');
  const latest = rows.map((r) => r.date).sort().pop();
  const tp = RD.tip(el);
  s.append('g').selectAll('circle').data(rows).join('circle')
    .attr('cx', (r) => x(+r.pace_s)).attr('cy', (r) => y(+r.hr_avg)).attr('r', (r) => 4 + Math.sqrt(+r.km))
    .style('fill', (r) => (r.source === 'COROS' ? RD.C.pink : RD.C.lav)).style('fill-opacity', 0.8)
    .style('stroke', (r) => (r.date === latest ? 'var(--color-fg)' : 'var(--color-panel)')).style('stroke-width', (r) => (r.date === latest ? 2 : 1))
    .on('pointermove', (ev, r) => tp.show(ev, [`${RD.th(r.date)} · ${r.type}`, `${d3.format('.2f')(r.km)} กม. · เพซ ${r.pace}`, `HR เฉลี่ย ${r.hr_avg}${r.hr_max ? ' · สูงสุด ' + r.hr_max : ''}`, r.source]))
    .on('pointerleave', () => tp.hide());
});

window.RD.splitRun = null;
dash.draw('splitpick', (sel) => {
  if (!RD.ready(sel, ['splits'])) return;
  const runs = [...new Map(dash.data('splits').data.map((r) => [r.run, r])).values()].sort((a, b) => b.run.localeCompare(a.run));
  if (!RD.splitRun) RD.splitRun = runs[0] && runs[0].run;
  sel.replaceChildren(...runs.map((r) => new Option(`${RD.th(r.run)} · ${d3.format('.1f')(r.run_km)} กม.`, r.run)));
  sel.value = RD.splitRun;
  sel.onchange = () => { RD.splitRun = sel.value; dash.draw('splits'); };
});
dash.draw('splits', (el) => {
  if (!RD.ready(el, ['splits'])) return;
  const all = dash.data('splits').data;
  const run = RD.splitRun || all.map((r) => r.run).sort().pop();
  const rows = all.filter((r) => r.run === run);
  el.replaceChildren();
  const W = el.clientWidth || 600, H = 250, m = { t: 22, r: 36, b: 28, l: 40 };
  const x = d3.scaleBand().domain(rows.map((r) => r.km)).range([m.l, W - m.r]).padding(0.25);
  const pe = d3.extent(rows, (r) => +r.pace_s);
  const y = d3.scaleLinear().domain([pe[1] + 30, pe[0] - 10]).range([H - m.b, m.t]);
  const hrs = rows.filter((r) => r.hr != null);
  const y2 = d3.scaleLinear().domain([d3.min(hrs, (r) => +r.hr) - 5 || 100, d3.max(hrs, (r) => +r.hr) + 5 || 180]).range([H - m.b, m.t]);
  const s = RD.svg(el, W, H, `กราฟเพซและ HR รายกิโลของการวิ่งวันที่ ${RD.th(run)}`);
  RD.grid(s, y, m.l, W - m.r);
  s.append('g').attr('class', 'rd-ax').attr('transform', `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(4).tickFormat(RD.pace).tickSize(0).tickPadding(6)).call((g) => g.select('.domain').remove());
  s.append('g').attr('class', 'rd-ax').attr('transform', `translate(${W - m.r},0)`).call(d3.axisRight(y2).ticks(4).tickSize(0).tickPadding(6)).call((g) => g.select('.domain').remove());
  s.append('g').attr('class', 'rd-ax').attr('transform', `translate(0,${H - m.b})`).call(d3.axisBottom(x).tickFormat((k) => `${k}`).tickSize(0).tickPadding(8)).call((g) => g.select('.domain').style('stroke', 'var(--cds-chart-axis)'));
  const bw = x.bandwidth();
  s.append('g').selectAll('rect').data(rows).join('rect').attr('x', (r) => x(r.km)).attr('width', bw).attr('rx', Math.min(bw / 2, 10)).attr('y', m.t).attr('height', H - m.t - m.b).style('fill', RD.C.lavT);
  s.append('g').selectAll('rect').data(rows).join('rect').attr('x', (r) => x(r.km)).attr('width', bw).attr('rx', Math.min(bw / 2, 10))
    .attr('y', (r) => y(+r.pace_s)).attr('height', (r) => y.range()[0] - y(+r.pace_s)).style('fill', RD.C.lav);
  if (bw > 26) s.append('g').selectAll('text').data(rows).join('text').attr('class', 'rd-lbl').attr('text-anchor', 'middle').attr('x', (r) => x(r.km) + bw / 2).attr('y', (r) => y(+r.pace_s) - 5).text((r) => r.pace);
  s.append('path').datum(hrs).attr('d', d3.line().x((r) => x(r.km) + bw / 2).y((r) => y2(+r.hr))).style('fill', 'none').style('stroke', RD.C.ink).style('stroke-width', 2);
  s.append('g').selectAll('circle').data(hrs).join('circle').attr('cx', (r) => x(r.km) + bw / 2).attr('cy', (r) => y2(+r.hr)).attr('r', 4).style('fill', '#fff').style('stroke', RD.C.ink).style('stroke-width', 2);
  s.append('text').attr('class', 'rd-lbl mut').attr('x', W - m.r + 4).attr('y', m.t - 8).attr('text-anchor', 'end').text('HR');
  s.append('text').attr('class', 'rd-lbl mut').attr('x', m.l - 4).attr('y', m.t - 8).text('เพซ/กม.');
  const tp = RD.tip(el);
  s.append('g').selectAll('rect').data(rows).join('rect').attr('x', (r) => x(r.km) - 4).attr('width', bw + 8).attr('y', m.t).attr('height', H - m.t - m.b).style('fill', 'transparent')
    .on('pointermove', (ev, r) => tp.show(ev, [`กม. ${r.km}`, `เพซ ${r.pace}/กม.`, `HR ${r.hr ?? '—'}`])).on('pointerleave', () => tp.hide());
});

const DYN = { cadence: { f: (v) => d3.format('.0f')(v) }, stride_m: { f: (v) => d3.format('.2f')(v) }, power_w: { f: (v) => d3.format('.0f')(v) }, gct_ms: { f: (v) => d3.format('.0f')(v) } };
dash.draw('dyn', (el) => {
  if (!RD.ready(el, ['runs'])) return;
  const k = el.dataset.metric;
  const rows = dash.data('runs').data.filter((r) => r[k] != null && Number(r.pace_s) <= 540).map((r) => ({ ...r, d: RD.P(r.date), v: Number(r[k]) }));
  el.replaceChildren();
  if (!rows.length) return;
  const W = el.clientWidth || 300, H = 150, m = { t: 14, r: 10, b: 24, l: 38 };
  const x = d3.scaleUtc().domain(d3.extent(rows, (r) => r.d)).range([m.l, W - m.r]);
  const ve = d3.extent(rows, (r) => r.v); const pad = (ve[1] - ve[0]) * 0.15 || 1;
  const y = d3.scaleLinear().domain([ve[0] - pad, ve[1] + pad]).range([H - m.b, m.t]);
  const s = RD.svg(el, W, H, `กราฟ ${k} ของแต่ละการวิ่งตามเวลา`);
  RD.grid(s, y, m.l, W - m.r);
  s.append('g').attr('class', 'rd-ax').attr('transform', `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(3).tickFormat(DYN[k].f).tickSize(0).tickPadding(6)).call((g) => g.select('.domain').remove());
  s.append('g').attr('class', 'rd-ax').attr('transform', `translate(0,${H - m.b})`).call(d3.axisBottom(x).ticks(Math.max(2, Math.floor(W / 90))).tickFormat((d) => RD.th(d)).tickSize(0).tickPadding(6)).call((g) => g.select('.domain').style('stroke', 'var(--cds-chart-axis)'));
  const gid = 'rd-dyn-' + k; const gr = s.append('defs').append('linearGradient').attr('id', gid).attr('x1', 0).attr('y1', 0).attr('x2', 0).attr('y2', 1);
  gr.append('stop').attr('offset', 0).attr('stop-color', RD.C.lav).attr('stop-opacity', 0.35); gr.append('stop').attr('offset', 1).attr('stop-color', RD.C.lav).attr('stop-opacity', 0);
  s.append('path').datum(rows).attr('d', d3.area().x((r) => x(r.d)).y0(H - m.b).y1((r) => y(r.v))).style('fill', `url(#${gid})`);
  s.append('path').datum(rows).attr('d', d3.line().x((r) => x(r.d)).y((r) => y(r.v))).style('fill', 'none').style('stroke', RD.C.lav).style('stroke-width', 2);
  const tp = RD.tip(el);
  s.append('g').selectAll('circle').data(rows).join('circle').attr('cx', (r) => x(r.d)).attr('cy', (r) => y(r.v)).attr('r', 4)
    .style('fill', (r) => (r.source === 'COROS' ? RD.C.pink : RD.C.lav))
    .on('pointermove', (ev, r) => tp.show(ev, [RD.th(r.date), `${DYN[k].f(r.v)} · ${r.km} กม. เพซ ${r.pace}`, r.source])).on('pointerleave', () => tp.hide());
  const last = rows[rows.length - 1];
  s.append('text').attr('class', 'rd-lbl').attr('x', x(last.d)).attr('y', y(last.v) - 8).attr('text-anchor', 'end').text(DYN[k].f(last.v));
});

dash.draw('runtable', (tb) => {
  if (!RD.ready(tb, ['runs'])) return;
  const rows = [...dash.data('runs').data].sort((a, b) => b.date.localeCompare(a.date));
  tb.replaceChildren(...rows.map((r) => {
    const tr = document.createElement('tr'); tr.dataset.key = encodeURIComponent(r.id);
    const cells = [RD.th(r.date), r.type, d3.format('.2f')(r.km), r.pace, r.hr_avg ?? '—', r.hr_max ?? '—', r.cadence ?? '—', r.power_w ?? '—', r.source];
    cells.forEach((c, i) => { const td = document.createElement('td'); if (i >= 2 && i <= 7) td.className = 'n'; if (i === 1) { const p = document.createElement('span'); p.className = 'rd-tag'; p.textContent = c; td.append(p); } else td.textContent = String(c); tr.append(td); });
    return tr;
  }));
});


// plan tab
dash.draw('plan', (tb) => {
  if (!RD.ready(tb, ['plan'])) return;
  const rows = dash.data('plan').data; const cur = RD.curWeek(rows);
  tb.replaceChildren(...rows.map((r) => {
    const tr = document.createElement('tr'); if (r.week === cur.week) tr.className = 'now';
    [r.week, RD.th(r.start), r.phase, r.tue, r.thu, r.sat, r.sun, r.km_lo, r.km_hi, r.strength].forEach((c, i) => { const td = document.createElement('td'); if (i === 7 || i === 8) td.className = 'n'; td.textContent = String(c); tr.append(td); });
    return tr;
  }));
});

dash.draw('ladder', (el) => {
  if (!RD.ready(el, ['plan', 'kpi'])) return;
  const rows = dash.data('plan').data; const best = Number(dash.data('kpi').data[0].longest_km);
  el.replaceChildren();
  const W = el.clientWidth || 600, H = 170, m = { t: 18, r: 8, b: 26, l: 30 };
  const x = d3.scaleBand().domain(rows.map((r) => r.week)).range([m.l, W - m.r]).padding(0.3);
  const y = d3.scaleLinear().domain([0, 22]).range([H - m.b, m.t]);
  const s = RD.svg(el, W, H, 'กราฟระยะวิ่งยาวรายสัปดาห์ตามแผน');
  RD.grid(s, y, m.l, W - m.r);
  s.append('g').attr('class', 'rd-ax').attr('transform', `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(4).tickSize(0).tickPadding(6)).call((g) => g.select('.domain').remove());
  s.append('g').attr('class', 'rd-ax').attr('transform', `translate(0,${H - m.b})`).call(d3.axisBottom(x).tickSize(0).tickPadding(6)).call((g) => g.select('.domain').style('stroke', 'var(--cds-chart-axis)'));
  const cur = RD.curWeek(rows); const bw = x.bandwidth();
  const grad = s.append('defs').append('linearGradient').attr('id', 'rdlad').attr('x1', 0).attr('y1', 1).attr('x2', 0).attr('y2', 0);
  grad.append('stop').attr('offset', '0').attr('stop-color', RD.C.lav2); grad.append('stop').attr('offset', '1').attr('stop-color', RD.C.lav);
  s.append('g').selectAll('rect').data(rows).join('rect').attr('x', (r) => x(r.week)).attr('width', bw).attr('rx', Math.min(bw / 2, 12))
    .attr('y', (r) => y(+r.long_km)).attr('height', (r) => y(0) - y(+r.long_km)).style('fill', (r) => (r.week === cur.week ? RD.C.lime : 'url(#rdlad)')).style('stroke', (r) => (r.week === cur.week ? RD.C.ink : 'none'));
  s.append('g').selectAll('text').data(rows).join('text').attr('class', 'rd-lbl').attr('text-anchor', 'middle').attr('x', (r) => x(r.week) + bw / 2).attr('y', (r) => y(+r.long_km) - 5).text((r) => r.long_km);
  s.append('line').attr('x1', m.l).attr('x2', W - m.r).attr('y1', y(best)).attr('y2', y(best)).style('stroke', 'var(--cds-chart-reference)').style('stroke-dasharray', '4 4');
  s.append('text').attr('class', 'rd-lbl mut').attr('x', m.l + 4).attr('y', y(best) - 4).text(`ไกลสุดที่เคยวิ่ง ${d3.format('.1f')(best)} กม.`);
});

dash.draw('pacing', (el) => {
  if (!RD.ready(el, ['pacing'])) return;
  const rows = dash.data('pacing').data;
  el.replaceChildren();
  const W = el.clientWidth || 400, H = 260, m = { t: 22, r: 10, b: 28, l: 40 };
  const x = d3.scaleBand().domain(rows.map((r) => r.km)).range([m.l, W - m.r]).padding(0.3);
  const y = d3.scaleLinear().domain([405, 340]).range([H - m.b, m.t]);
  const s = RD.svg(el, W, H, 'แผนเพซรายกิโลสำหรับ 10K');
  RD.grid(s, y, m.l, W - m.r);
  s.append('g').attr('class', 'rd-ax').attr('transform', `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(4).tickFormat(RD.pace).tickSize(0).tickPadding(6)).call((g) => g.select('.domain').remove());
  s.append('g').attr('class', 'rd-ax').attr('transform', `translate(0,${H - m.b})`).call(d3.axisBottom(x).tickSize(0).tickPadding(6)).call((g) => g.select('.domain').style('stroke', 'var(--cds-chart-axis)'));
  const col = d3.scaleOrdinal().domain(['ออกช้า', 'เข้าจังหวะ', 'ถือเพซ', 'เร่งถ้าไหว', 'เก็บ']).range([RD.C.mint, RD.C.lav2, RD.C.lav, RD.C.peach, RD.C.pink]);
  const bw = x.bandwidth();
  const tp = RD.tip(el);
  s.append('g').selectAll('rect').data(rows).join('rect').attr('x', (r) => x(r.km)).attr('width', bw).attr('rx', Math.min(6, bw / 3))
    .attr('y', (r) => y(+r.pace_lo)).attr('height', (r) => Math.max(4, y(+r.pace_hi) - y(+r.pace_lo))).style('fill', (r) => col(r.cue))
    .on('pointermove', (ev, r) => tp.show(ev, [`กม. ${r.km} · ${r.cue}`, `เพซ ${r.pace}`, `HR ไม่เกิน ~${r.hr_cap}`])).on('pointerleave', () => tp.hide());
  if (bw > 20) s.append('g').selectAll('text').data(rows).join('text').attr('class', 'rd-lbl mut').attr('text-anchor', 'middle').attr('x', (r) => x(r.km) + bw / 2).attr('y', (r) => y(+r.pace_hi) + 14).text((r) => `≤${r.hr_cap}`);
  const segs = [...new Map(rows.map((r) => [r.cue, r])).values()];
  let lx = m.l; const ly = 10;
  segs.forEach((r) => { const g = s.append('g'); g.append('rect').attr('x', lx).attr('y', ly - 8).attr('width', 9).attr('height', 9).attr('rx', 2).style('fill', col(r.cue)); const t = g.append('text').attr('class', 'rd-lbl mut').attr('x', lx + 13).attr('y', ly).text(r.cue); lx += 13 + (t.node().getComputedTextLength() || 40) + 12; });
});

dash.draw('zones', (el) => {
  if (!RD.ready(el, ['runs'])) return;
  const MAX = RD.MAX_HR;
  const Z = [['Z1 ฟื้นตัว', 0.6, 0.7, '#cfc8fb'], ['Z2 เบา/ยาว', 0.7, 0.815, '#c9ef3d'], ['Z3 กลาง', 0.815, 0.88, '#a99ef8'], ['Z4 เทรชโฮลด์', 0.88, 0.94, '#ffb48a'], ['Z5 สุด', 0.94, 1.0, '#ff8fb8']];
  const rows = dash.data('runs').data.filter((r) => r.hr_avg != null && Number(r.pace_s) <= 540);
  el.replaceChildren();
  const W = el.clientWidth || 400, H = 230, m = { l: 8, r: 8 };
  const x = d3.scaleLinear().domain([MAX * 0.6, MAX]).range([m.l, W - m.r]);
  const s = RD.svg(el, W, H, `แถบโซนหัวใจจาก HR สูงสุด ${MAX} และจุด HR เฉลี่ยของแต่ละการวิ่ง`);
  const barY = 120, bh = 26;
  Z.forEach(([n, a, b, c], i) => {
    s.append('rect').attr('x', x(MAX * a)).attr('width', x(MAX * b) - x(MAX * a) - 2).attr('y', barY).attr('height', bh).attr('rx', 13).style('fill', c);
    const cx = (x(MAX * a) + x(MAX * b)) / 2;
    s.append('text').attr('class', 'rd-lbl').attr('text-anchor', 'middle').attr('x', cx).attr('y', barY + bh + 16).style('font-weight', 600).text(n.split(' ')[0]);
    if (W > 380) s.append('text').attr('class', 'rd-lbl mut').attr('text-anchor', 'middle').attr('x', cx).attr('y', barY + bh + 31).text(n.split(' ')[1]);
    s.append('text').attr('class', 'rd-lbl mut').attr('text-anchor', 'middle').attr('x', cx).attr('y', barY + bh + (W > 380 ? 46 : 31)).text(`${Math.round(MAX * a)}–${Math.round(MAX * b)}`);
  });
  const sim = rows.map((r) => ({ ...r, x: x(Math.max(MAX * 0.6, +r.hr_avg)) }));
  const bins = d3.group(sim, (r) => Math.round(r.x / 9));
  const tp = RD.tip(el);
  for (const [, arr] of bins) arr.forEach((r, i) => { r.y = barY - 10 - i * 10; });
  s.append('g').selectAll('circle').data(sim).join('circle').attr('cx', (r) => r.x).attr('cy', (r) => r.y).attr('r', 4.2)
    .style('fill', (r) => (r.source === 'COROS' ? RD.C.pink : RD.C.lav)).style('stroke', 'var(--color-panel)')
    .on('pointermove', (ev, r) => tp.show(ev, [RD.th(r.date), `HR เฉลี่ย ${r.hr_avg} · ${r.km} กม.`, `เพซ ${r.pace}`])).on('pointerleave', () => tp.hide());
  const e = x(140);
  s.append('line').attr('x1', e).attr('x2', e).attr('y1', 8).attr('y2', barY + bh).style('stroke', 'var(--color-fg)').style('stroke-dasharray', '3 3');
  s.append('text').attr('class', 'rd-lbl').attr('x', e + 4).attr('y', 14).text('วิ่งเบา ≤ 140');
});


// recovery + checkins
dash.draw('rec', (el) => {
  if (!RD.ready(el, ['recovery'])) return;
  const k = el.dataset.metric;
  const all = dash.data('recovery').data;
  const lastD = RD.P(all.map((r) => r.date).sort().pop());
  const from = new Date(lastD); from.setUTCDate(from.getUTCDate() - 60);
  const rows = all.map((r) => ({ ...r, d: RD.P(r.date) })).filter((r) => r.d >= from);
  el.replaceChildren();
  const W = el.clientWidth || 300, H = 160, m = { t: 12, r: 10, b: 24, l: 32 };
  const x = d3.scaleUtc().domain([from, lastD]).range([m.l, W - m.r]);
  const s = RD.svg(el, W, H, `กราฟ ${k} 60 วันล่าสุด`);
  const xa = () => s.append('g').attr('class', 'rd-ax').attr('transform', `translate(0,${H - m.b})`).call(d3.axisBottom(x).ticks(Math.max(2, Math.floor(W / 90))).tickFormat((d) => RD.th(d)).tickSize(0).tickPadding(6)).call((g) => g.select('.domain').style('stroke', 'var(--cds-chart-axis)'));
  const ya = (y) => s.append('g').attr('class', 'rd-ax').attr('transform', `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(3).tickSize(0).tickPadding(6)).call((g) => g.select('.domain').remove());
  const tp = RD.tip(el);
  const hover = (lines) => s.append('rect').attr('x', m.l).attr('y', m.t).attr('width', W - m.l - m.r).attr('height', H - m.t - m.b).style('fill', 'transparent')
    .on('pointermove', (ev) => { const [px] = d3.pointer(ev); const d = x.invert(px); const r = rows.reduce((a, b) => (Math.abs(b.d - d) < Math.abs(a.d - d) ? b : a)); tp.show(ev, lines(r)); }).on('pointerleave', () => tp.hide());
  if (k === 'rhr') {
    const vals = rows.flatMap((r) => [r.rhr_whoop, r.rhr_watch]).filter((v) => v != null).map(Number);
    const y = d3.scaleLinear().domain([d3.min(vals) - 2, d3.max(vals) + 2]).range([H - m.b, m.t]);
    RD.grid(s, y, m.l, W - m.r); ya(y); xa();
    [['rhr_whoop', RD.C.lav], ['rhr_watch', RD.C.ink]].forEach(([f, c]) => {
      const pts = rows.filter((r) => r[f] != null);
      s.append('path').datum(pts).attr('d', d3.line().x((r) => x(r.d)).y((r) => y(+r[f]))).style('fill', 'none').style('stroke', c).style('stroke-width', 1.8);
    });
    hover((r) => [RD.th(r.date), `WHOOP ${r.rhr_whoop ?? '—'} · Watch ${r.rhr_watch ?? '—'} bpm`]);
  } else if (k === 'hrv') {
    const pts = rows.filter((r) => r.hrv_ms != null);
    const y = d3.scaleLinear().domain([0, d3.max(pts, (r) => +r.hrv_ms) + 5]).range([H - m.b, m.t]);
    RD.grid(s, y, m.l, W - m.r); ya(y); xa();
    s.append('g').selectAll('circle').data(pts).join('circle').attr('cx', (r) => x(r.d)).attr('cy', (r) => y(+r.hrv_ms)).attr('r', 2.5).style('fill', RD.C.lav2).style('opacity', .6);
    const roll = pts.map((r, i) => { const w = pts.slice(Math.max(0, i - 6), i + 1); return { d: r.d, v: d3.mean(w, (q) => +q.hrv_ms) }; });
    s.append('path').datum(roll).attr('d', d3.line().x((r) => x(r.d)).y((r) => y(r.v))).style('fill', 'none').style('stroke', RD.C.ink).style('stroke-width', 2.2);
    hover((r) => [RD.th(r.date), `HRV ${r.hrv_ms ?? '—'} ms`]);
  } else {
    const pts = rows.filter((r) => r.sleep_h != null);
    const y = d3.scaleLinear().domain([0, Math.max(9, d3.max(pts, (r) => +r.sleep_h))]).range([H - m.b, m.t]);
    RD.grid(s, y, m.l, W - m.r); ya(y); xa();
    const bw = Math.max(2, (W - m.l - m.r) / 62 - 1);
    s.append('g').selectAll('rect').data(pts).join('rect').attr('x', (r) => x(r.d) - bw / 2).attr('width', bw).attr('rx', 1.5).attr('y', (r) => y(+r.sleep_h)).attr('height', (r) => y(0) - y(+r.sleep_h))
      .attr('rx', bw / 2).style('fill', (r) => (+r.sleep_h >= 7 ? RD.C.lime : RD.C.lav2));
    s.append('line').attr('x1', m.l).attr('x2', W - m.r).attr('y1', y(7)).attr('y2', y(7)).style('stroke', 'var(--cds-chart-reference)').style('stroke-dasharray', '4 3');
    hover((r) => [RD.th(r.date), `นอน ${r.sleep_h ?? '—'} ชม.`]);
  }
});

dash.draw('checkins', (tb) => {
  if (!RD.ready(tb, ['checkins'])) return;
  const rows = [...dash.data('checkins').data].sort((a, b) => String(b.date).localeCompare(String(a.date)));
  tb.replaceChildren(...rows.map((r) => {
    const tr = document.createElement('tr'); tr.dataset.key = encodeURIComponent(r.id);
    const [, col] = RD.level(r);
    [RD.th(r.date), r.foot, r.hip, r.rpe ?? '—', r.note || ''].forEach((c, i) => {
      const td = document.createElement('td'); if (i >= 1 && i <= 3) td.className = 'n';
      if (i === 0) { const dot = document.createElement('i'); dot.style.cssText = `display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:6px;background:${col}`; td.append(dot, String(c)); } else td.textContent = String(c);
      tr.append(td);
    });
    return tr;
  }));
});


// goals
dash.draw('goalcards', (el) => {
  if (!RD.ready(el, ['goals', 'goal_pace'])) return;
  const gp = new Map(dash.data('goal_pace').data.map((r) => [r.id, r]));
  const goals = [...dash.data('goals').data].sort((a, b) => String(a.date).localeCompare(String(b.date)));
  el.replaceChildren();
  if (!goals.length) { const p = document.createElement('p'); p.className = 'rd-err'; p.textContent = 'ยังไม่มีเป้าหมาย เพิ่มได้จากฟอร์มด้านล่าง'; el.append(p); return; }
  for (const g of goals) {
    const p = gp.get(g.id) || {};
    const card = document.createElement('div'); card.className = 'rd-goal';
    const R = 34, C = 2 * Math.PI * R, pct = (p.ready_pct || 0) / 100;
    const s = d3.select(card).append('svg').attr('width', 84).attr('height', 84).attr('role', 'img').attr('aria-label', `ความพร้อมระยะ ${p.ready_pct}%`);
    const gr = s.append('defs').append('linearGradient').attr('id', `rg-${g.id}`);
    gr.append('stop').attr('offset', 0).attr('stop-color', RD.C.lav2); gr.append('stop').attr('offset', 1).attr('stop-color', RD.C.lav);
    s.append('circle').attr('cx', 42).attr('cy', 42).attr('r', R).style('fill', 'none').style('stroke', 'var(--color-border-line)').style('stroke-width', 9);
    s.append('circle').attr('cx', 42).attr('cy', 42).attr('r', R).attr('transform', 'rotate(-90 42 42)').style('fill', 'none').style('stroke', `url(#rg-${g.id})`).style('stroke-width', 9).style('stroke-linecap', 'round').attr('stroke-dasharray', `${C * pct} ${C}`);
    const tx = s.append('text').attr('x', 42).attr('y', 47).attr('text-anchor', 'middle').attr('class', 'rd-lbl').style('font-size', '15px').style('font-weight', 600);
    tx.attr('data-source', 'goal_pace').attr('data-field', 'ready_pct').attr('data-where', 'id=' + encodeURIComponent(g.id)).text(`${p.ready_pct ?? '—'}%`);
    const box = document.createElement('div');
    const t = document.createElement('div'); t.className = 'rd-goal-t'; t.textContent = g.name;
    const mm = document.createElement('div'); mm.className = 'rd-goal-m';
    const ps = document.createElement('b'); if (p.pace) { ps.dataset.source = 'goal_pace'; ps.dataset.field = 'pace'; ps.dataset.where = 'id=' + encodeURIComponent(g.id); } ps.textContent = p.pace || 'ยังไม่ตั้ง';
    const days = RD.daysTo(g.date);
    mm.append(`${RD.th(g.date)} · ${d3.format('.1f')(g.distance_km)} กม. · ${days >= 0 ? 'อีก ' + days + ' วัน' : 'ผ่านไปแล้ว'}`, document.createElement('br'),
      p.pace ? `เวลาเป้า ${RD.hms(g.target_min)} → เพซ ` : 'เวลาเป้า: ', ps, p.pace ? '/กม.' : '', document.createElement('br'),
      `ไกลสุด 6 สัปดาห์ ${p.long_42d_km != null ? d3.format('.1f')(p.long_42d_km) : '—'} กม.`, g.note ? ` · ${g.note}` : '');
    box.append(t, mm); card.append(box); el.append(card);
  }
});

dash.draw('goalpick', (sel) => {
  if (!RD.ready(sel, ['goals'])) return;
  const goals = [...dash.data('goals').data].sort((a, b) => String(a.date).localeCompare(String(b.date)));
  const prev = sel.value;
  sel.replaceChildren(...goals.map((g) => new Option(g.name, g.id)), new Option('+ เป้าหมายใหม่', '__new'));
  const form = sel.closest('form');
  const fill = () => {
    const g = goals.find((x) => x.id === sel.value);
    if (!form) return;
    const set = (n, v) => form.querySelectorAll(`[name="${n}"]`).forEach((i) => { i.value = v; });
    if (!g) { ['name', 'date', 'distance_km', 'target', 'location', 'note'].forEach((n) => set(n, '')); return; }
    set('name', g.name); set('date', g.date); set('distance_km', g.distance_km); set('target', g.target_min != null && g.target_min !== '' ? RD.hms(g.target_min) : ''); set('location', g.location || ''); set('note', g.note || '');
  };
  sel.value = goals.some((g) => g.id === prev) || prev === '__new' ? prev : (goals[0] ? goals[0].id : '__new');
  sel.onchange = fill;
  if (!prev && form && !form.contains(document.activeElement)) fill();
});

// ---- Weekly run analysis ----
dash.calc('weekana', {
  inputs: ['runs', 'plan'],
  title: 'วิเคราะห์การวิ่งรายสัปดาห์',
  description: 'ต่อสัปดาห์ (จันทร์–อาทิตย์): กม.แยกตามความหนักจาก HR เฉลี่ยของแต่ละครั้ง (เบา ≤140, กลาง 141–151, หนัก >151 จาก HR สูงสุด 172), ค่าเฉลี่ยรอบขา/ความยาวก้าว/เวลาเท้าแตะพื้นของการวิ่งต่อเนื่อง แล้วแปลเป็นคำแนะนำ',
  fn: (runs, plan) => {
    const EASY = 140, MID = 151;
    const monday = (d) => { const t = new Date(d + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() - ((t.getUTCDay() + 6) % 7)); return t.toISOString().slice(0, 10); };
    const pf = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
    const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
    const wk = new Map();
    for (const r of runs) { if (Number(r.pace_s) > 540) continue; const k = monday(r.date); if (!wk.has(k)) wk.set(k, []); wk.get(k).push(r); }
    const keys = [...wk.keys()].sort(); const out = []; let prevKm = null;
    for (const k of keys) {
      const rs = wk.get(k);
      const isClass = (r) => String(r.type || '').startsWith('คลาส');
      const cont = rs.filter((r) => !isClass(r) && r.hr_avg != null);
      const km = rs.reduce((a, r) => a + Number(r.km), 0);
      let kmE = 0, kmM = 0, kmH = 0;
      for (const r of rs) { const h = Number(r.hr_avg); const x = Number(r.km); if (isClass(r) || h > MID) kmH += x; else if (h > EASY) kmM += x; else kmE += x; }
      const easyShare = km ? kmE / km : 0;
      const hrE = avg(cont.map((r) => Number(r.hr_avg)));
      const paceE = avg(cont.map((r) => Number(r.pace_s)));
      const cad = avg(rs.filter((r) => r.cadence != null).map((r) => Number(r.cadence)));
      const stride = avg(rs.filter((r) => r.stride_m != null).map((r) => Number(r.stride_m)));
      const gct = avg(rs.filter((r) => r.gct_ms != null).map((r) => Number(r.gct_ms)));
      const p = plan.find((x) => x.start === k);
      const chg = prevKm ? Math.round(((km - prevKm) / prevKm) * 100) : null;
      // verdicts
      let vi, vil;
      if (!cont.length) { vi = 'สัปดาห์นี้มีแต่คลาส/ช่วงเดิน-วิ่ง ยังไม่มีวิ่งเบาต่อเนื่องให้ประเมิน เพิ่มวิ่งเบา HR ≤ 140 อย่างน้อย 1–2 ครั้ง'; vil = 'info'; }
      else if (easyShare >= 0.7) { vi = 'ความหนักกำลังดี: วิ่งส่วนใหญ่อยู่ในโซนเบา สร้างความอึดได้ดีและเสี่ยงเจ็บน้อย'; vil = 'ok'; }
      else if (easyShare >= 0.35) { vi = 'ค่อนข้างเร็ว: วิ่งเบาควรได้ ~80% ของระยะ ช่วงวิ่งเบาให้คุม HR ≤ 140 แม้ต้องช้าลงเหลือ 6:40–7:10'; vil = 'warn'; }
      else { vi = 'วิ่งเร็ว/หนักเกินไป: เกือบทุกครั้งหัวใจเกิน 140 ร่างกายฟื้นไม่ทัน ให้มีอย่างน้อย 2 ครั้ง/สัปดาห์ที่วิ่งช้าจริงๆ (HR ≤ 140)'; vil = 'bad'; }
      let vv, vvl;
      if (p && km < Number(p.km_lo) * 0.8) { vv = `ระยะน้อยกว่าแผน (เป้า ${p.km_lo}–${p.km_hi} กม.) เพิ่มวิ่งเบาอีก 1 ครั้ง`; vvl = 'warn'; }
      else if (p && km > Number(p.km_hi) * 1.15) { vv = `ระยะเกินแผน (เป้า ${p.km_lo}–${p.km_hi} กม.) ระวังล้าสะสม`; vvl = 'warn'; }
      else if (chg != null && chg > 30) { vv = `ระยะเพิ่มจากสัปดาห์ก่อน ${chg}% มากกว่าที่ควร (≤ 10–15%) สัปดาห์ถัดไปคงระยะไว้ก่อน`; vvl = 'warn'; }
      else if (rs.length < 3) { vv = `วิ่ง ${rs.length} ครั้ง น้อยกว่าเป้า 3–4 ครั้ง ความสม่ำเสมอสำคัญกว่าระยะยาวครั้งเดียว`; vvl = 'info'; }
      else { vv = 'ปริมาณและความถี่เหมาะสม'; vvl = 'ok'; }
      const form = []; let vfl = 'ok';
      if (cad != null) { if (cad < 158) { form.push(`รอบขาต่ำ (${Math.round(cad)}): ก้าวให้สั้นลงและถี่ขึ้น +5% ลดแรงกระแทกที่สะโพก/ฝ่าเท้า`); vfl = 'warn'; } else if (cad < 165) form.push(`รอบขา ${Math.round(cad)} พอใช้ ลองเพิ่มทีละ 3–5 ก้าว/นาที`); else form.push(`รอบขา ${Math.round(cad)} ดี`); }
      if (gct != null) { if (gct > 280) { form.push(`เท้าแช่พื้นนาน (${Math.round(gct)} ms): ฝึกสไตรด์ กระโดดเชือก 3×1 นาที และ calf raise ช่วยให้ยกเท้าไวขึ้น`); vfl = 'warn'; } else if (gct > 255) form.push(`เวลาเท้าแตะพื้น ${Math.round(gct)} ms ปกติสำหรับวิ่งเบา`); else form.push(`เวลาเท้าแตะพื้น ${Math.round(gct)} ms เด้งดี`); }
      if (stride != null && cad != null && stride > 1.05 && cad < 160) { form.push('ก้าวยาวแต่รอบขาต่ำ อาจเป็นการยื่นเท้าไปข้างหน้า ให้ลงเท้าใต้สะโพก'); vfl = 'warn'; }
      else if (stride != null) form.push(`ความยาวก้าว ${stride.toFixed(2)} ม. ไม่ต้องฝืนก้าวให้ยาวขึ้น ให้ความยาวมาจากแรงส่งสะโพก`);
      out.push({ week: k, km: Math.round(km * 10) / 10, runs: rs.length, km_easy: Math.round(kmE * 10) / 10, km_mid: Math.round(kmM * 10) / 10, km_hard: Math.round(kmH * 10) / 10,
        easy_pct: Math.round(easyShare * 100), hr_easy: hrE != null ? Math.round(hrE) : null, pace_easy: paceE != null ? pf(paceE) : null,
        cadence: cad != null ? Math.round(cad) : null, stride_m: stride != null ? Math.round(stride * 100) / 100 : null, gct_ms: gct != null ? Math.round(gct) : null,
        change_pct: chg, plan_lo: p ? Number(p.km_lo) : null, plan_hi: p ? Number(p.km_hi) : null,
        v_int: vi, v_int_lvl: vil, v_vol: vv, v_vol_lvl: vvl, v_form: form.join(' · '), v_form_lvl: vfl });
      prevKm = km;
    }
    return out;
  },
});

window.RD.anaWeek = null;
dash.draw('weekpick', (sel) => {
  if (!RD.ready(sel, ['weekana'])) return;
  const rows = [...dash.data('weekana').data].reverse();
  if (!RD.anaWeek && rows[0]) RD.anaWeek = rows[0].week;
  sel.replaceChildren(...rows.map((r) => new Option(`สัปดาห์ ${RD.th(r.week)} · ${d3.format('.1f')(r.km)} กม.`, r.week)));
  sel.value = RD.anaWeek;
  sel.onchange = () => { RD.anaWeek = sel.value; dash.draw('weekana'); };
});

dash.draw('weekana', (el) => {
  if (!RD.ready(el, ['weekana'])) return;
  const all = dash.data('weekana').data;
  const r = all.find((x) => x.week === RD.anaWeek) || all[all.length - 1];
  el.replaceChildren(); if (!r) return;
  const W = 'week=' + encodeURIComponent(r.week);
  const mk = (tag, f, txt) => { const e = document.createElement(tag); e.dataset.source = 'weekana'; e.dataset.field = f; e.dataset.where = W; e.textContent = txt; return e; };
  const stats = document.createElement('div'); stats.className = 'rd-wa-stats';
  const stat = (label, f, txt) => { const d = document.createElement('div'); const s = document.createElement('small'); s.textContent = label; d.append(s, mk('b', f, txt)); stats.append(d); };
  stat('ระยะรวม (กม.)', 'km', d3.format('.1f')(r.km)); stat('จำนวนครั้ง', 'runs', String(r.runs)); stat('สัดส่วนวิ่งเบา', 'easy_pct', `${r.easy_pct}%`);
  if (r.hr_easy != null) stat('HR เฉลี่ยวิ่งต่อเนื่อง', 'hr_easy', String(r.hr_easy));
  if (r.pace_easy) stat('เพซเฉลี่ยวิ่งต่อเนื่อง', 'pace_easy', r.pace_easy);
  if (r.cadence != null) stat('รอบขา (spm)', 'cadence', String(r.cadence));
  if (r.gct_ms != null) stat('เท้าแตะพื้น (ms)', 'gct_ms', String(r.gct_ms));
  el.append(stats);
  const COL = { bad: ['#ffe1e1', '#e5484d'], warn: ['#fff3c9', '#b07a00'], info: ['#e7f0ff', '#4b6bff'], ok: ['#eafbd0', '#3f8a00'] };
  const grid = document.createElement('div'); grid.className = 'rd-advs';
  for (const [title, f, lvl] of [['ความหนัก (เร็วไป/ช้าไป)', 'v_int', r.v_int_lvl], ['ปริมาณซ้อม', 'v_vol', r.v_vol_lvl], ['ฟอร์มการวิ่ง', 'v_form', r.v_form_lvl]]) {
    const c = document.createElement('div'); c.className = 'rd-adv'; c.style.background = COL[lvl][0];
    const t = document.createElement('div'); t.className = 'rd-adv-t'; t.style.color = COL[lvl][1]; t.style.marginTop = '0'; t.textContent = title;
    const p = mk('p', f, r[f]); c.append(t, p); grid.append(c);
  }
  el.append(grid);
});

dash.draw('zonekm', (el) => {
  if (!RD.ready(el, ['weekana'])) return;
  const rows = dash.data('weekana').data.slice(-10);
  el.replaceChildren(); if (!rows.length) return;
  const W = el.clientWidth || 600, H = 220, m = { t: 14, r: 6, b: 28, l: 30 };
  const keys = [['km_easy', '#c6f432', 'เบา ≤140'], ['km_mid', '#ffb35c', 'กลาง 141–151'], ['km_hard', '#ff6fae', 'หนัก/คลาส >151']];
  const st = d3.stack().keys(keys.map((k) => k[0]))(rows);
  const x = d3.scaleBand().domain(rows.map((r) => r.week)).range([m.l, W - m.r]).padding(0.3);
  const y = d3.scaleLinear().domain([0, d3.max(rows, (r) => r.km) * 1.1 || 1]).nice().range([H - m.b, m.t]);
  const s = RD.svg(el, W, H, 'กราฟแท่งซ้อน กิโลเมตรต่อสัปดาห์ แยกตามความหนัก');
  RD.grid(s, y, m.l, W - m.r);
  s.append('g').attr('class', 'rd-ax').attr('transform', `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(4).tickSize(0).tickPadding(6));
  const every = Math.max(1, Math.ceil(rows.length / Math.max(1, Math.floor((W - m.l) / 58))));
  s.append('g').attr('class', 'rd-ax').attr('transform', `translate(0,${H - m.b})`).call(d3.axisBottom(x).tickSize(0).tickPadding(8).tickValues(rows.map((r) => r.week).filter((_, i) => i % every === 0)).tickFormat(RD.th));
  const tp = RD.tip(el);
  st.forEach((layer, i) => s.append('g').selectAll('rect').data(layer).join('rect').attr('x', (d) => x(d.data.week)).attr('width', x.bandwidth())
    .attr('y', (d) => y(d[1])).attr('height', (d) => Math.max(0, y(d[0]) - y(d[1]) - 1.5)).attr('rx', 5).style('fill', keys[i][1])
    .on('pointermove', (ev, d) => tp.show(ev, [`สัปดาห์ ${RD.th(d.data.week)}`, `เบา ${d.data.km_easy} · กลาง ${d.data.km_mid} · หนัก ${d.data.km_hard} กม.`, `วิ่งเบา ${d.data.easy_pct}% (เป้า ~80%)`])).on('pointerleave', () => tp.hide()));
  if (x.bandwidth() > 22) s.append('g').selectAll('text').data(rows).join('text').attr('class', 'rd-lbl').attr('text-anchor', 'middle').attr('x', (r) => x(r.week) + x.bandwidth() / 2).attr('y', (r) => y(r.km) - 5).text((r) => `${r.easy_pct}%`);
});

dash.draw('hrguide', (tb) => {
  const M = RD.MAX_HR;
  const Z = [['Z1 ฟื้นตัว', 0.6, 0.7, 'วอร์มอัพ คูลดาวน์ วันหลังแข่ง', 'สบายมาก คุยยาวๆ ได้'],
    ['Z2 วิ่งเบา/ยาว', 0.7, 0.815, '~80% ของการซ้อม: วิ่งเบา วิ่งยาว', 'พูดเป็นประโยคได้ หายใจทางจมูกได้'],
    ['Z3 กลาง', 0.815, 0.88, 'ช่วงเพซแข่ง 10K–ฮาล์ฟ ใช้ไม่บ่อย', 'พูดได้ทีละวลี'],
    ['Z4 เทรชโฮลด์', 0.88, 0.94, 'อินเทอร์วัลในคลาส เทมโป้สั้น', 'พูดได้แค่คำสองคำ'],
    ['Z5 สุด', 0.94, 1.0, 'สปรินต์สั้นๆ ช่วงท้ายแข่ง', 'พูดไม่ได้']];
  const COL = ['#cfc8fb', '#c6f432', '#a99ef8', '#ffb35c', '#ff8fb8'];
  tb.replaceChildren(...Z.map(([n, a, b, use, feel], i) => {
    const tr = document.createElement('tr');
    const td0 = document.createElement('td'); const dot = document.createElement('i'); dot.style.cssText = `display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:6px;background:${COL[i]}`; td0.append(dot, n);
    const td1 = document.createElement('td'); td1.className = 'n'; td1.textContent = `${Math.round(M * a)}–${Math.round(M * b)}`;
    const td2 = document.createElement('td'); td2.textContent = use; td2.style.whiteSpace = 'normal';
    const td3 = document.createElement('td'); td3.textContent = feel; td3.style.whiteSpace = 'normal';
    tr.append(td0, td1, td2, td3); return tr;
  }));
});
