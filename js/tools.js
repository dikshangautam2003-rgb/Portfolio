/* Calculators and planners. Everything runs in the browser; nothing is sent anywhere
   (except the currency converter, which requests public exchange rates). */
(function () {
  'use strict';
  var d = document, $ = function (id) { return d.getElementById(id); };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var nf0 = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }), nf2 = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2, minimumFractionDigits: 2 });
  var val = function (id) { var v = $(id).value.trim(); return v === '' ? NaN : Number(v); };
  var root = d.querySelector('.tool[data-tool]'); if (!root) return;
  var fetchJson = function (u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); };

  var tools = {
    /* ---------- GPA & percentage ---------- */
    'gpa-percentage-calculator': function () {
      var BANDS = [[90, 'A+', 4.0, 'Outstanding'], [80, 'A', 3.6, 'Excellent'], [70, 'B+', 3.2, 'Very good'], [60, 'B', 2.8, 'Good'], [50, 'C+', 2.4, 'Satisfactory'], [40, 'C', 2.0, 'Acceptable']];
      $('pct').addEventListener('input', function () {
        var v = val('pct'), o = $('pct-out');
        if (isNaN(v)) { o.textContent = 'Enter a percentage.'; return; }
        if (v < 0 || v > 100) { o.textContent = 'Percentage must be between 0 and 100.'; return; }
        for (var i = 0; i < BANDS.length; i++) if (v >= BANDS[i][0]) { o.textContent = 'Grade ' + BANDS[i][1] + ' · grade point ' + BANDS[i][2].toFixed(1) + ' (' + BANDS[i][3] + ')'; return; }
        o.textContent = 'Below 40%: check the current NEB notice for the grade and rules at your level.';
      });
      var rows = $('gpa-rows');
      var row = function () {
        var r = d.createElement('div'); r.className = 'gpa-row';
        r.innerHTML = '<div class="field"><label>Subject (optional)<input type="text" maxlength="40"></label></div><div class="field"><label>Grade point<input type="number" inputmode="decimal" min="0" max="4" step="0.1" list="gp-list"></label></div><div class="field"><label>Credit hours<input type="number" inputmode="decimal" min="0" step="0.5"></label></div><button type="button" class="btn btn-ghost" aria-label="Remove subject">✕</button>';
        r.querySelector('button').addEventListener('click', function () { r.remove(); calc(); }); r.addEventListener('input', calc); rows.appendChild(r);
      };
      var dl = d.createElement('datalist'); dl.id = 'gp-list'; dl.innerHTML = [4.0, 3.6, 3.2, 2.8, 2.4, 2.0, 1.6].map(function (g) { return '<option value="' + g.toFixed(1) + '">'; }).join(''); root.appendChild(dl);
      var calc = function () {
        var sum = 0, cr = 0, bad = false;
        [].forEach.call(rows.children, function (r) {
          var i = r.querySelectorAll('input'), g = i[1].value === '' ? NaN : Number(i[1].value), c = i[2].value === '' ? NaN : Number(i[2].value);
          if (isNaN(g) && isNaN(c)) return; if (isNaN(g) || isNaN(c) || g < 0 || g > 4 || c <= 0) { bad = true; return; } sum += g * c; cr += c;
        });
        $('gpa-out').textContent = cr ? 'GPA ' + (sum / cr).toFixed(2) + ' across ' + cr + ' credit hours' + (bad ? ' (some incomplete rows were ignored)' : '') : (bad ? 'Check each row: grade point 0–4 and credit hours above 0.' : 'Add at least one subject.');
      };
      row(); row(); row(); $('gpa-add').addEventListener('click', row); $('gpa-clear').addEventListener('click', function () { rows.innerHTML = ''; row(); row(); row(); calc(); });
      var cg = function () {
        var g = val('cg'), m = val('cgmax'), o = $('cg-out');
        if (isNaN(g) || isNaN(m)) { o.textContent = 'Enter a GPA.'; return; }
        if (m <= 0 || g < 0 || g > m) { o.textContent = 'GPA must be between 0 and the scale maximum.'; return; }
        o.textContent = 'About ' + (g / m * 100).toFixed(1) + '% (estimate only)';
      };
      $('cg').addEventListener('input', cg); $('cgmax').addEventListener('input', cg);
    },

    /* ---------- Education loan EMI ---------- */
    'education-loan-emi-calculator': function () {
      var ids = ['emi-p', 'emi-r', 'emi-t', 'emi-u'];
      var calc = function () {
        var P = val('emi-p'), R = val('emi-r'), T = val('emi-t'), n = $('emi-u').value === 'y' ? T * 12 : T, err = $('emi-err'), tb = $('emi-table');
        var fail = function (m) { err.textContent = m; ['emi-out', 'emi-int', 'emi-tot'].forEach(function (i) { $(i).textContent = '–'; }); tb.innerHTML = ''; };
        if ([P, R, T].some(isNaN)) return fail('Enter the loan amount, interest rate and period.');
        if (P <= 0) return fail('Loan amount must be above 0.'); if (R < 0 || R > 100) return fail('Interest rate must be between 0 and 100.');
        if (!(n >= 1) || n > 600 || Math.abs(n - Math.round(n)) > 1e-9) return fail('Period must be a whole number of months, between 1 and 600.');
        err.textContent = ''; n = Math.round(n);
        var r = R / 12 / 100, emi = r === 0 ? P / n : P * r * Math.pow(1 + r, n) / (Math.pow(1 + r, n) - 1), total = emi * n;
        $('emi-out').textContent = 'NPR ' + nf0.format(emi); $('emi-int').textContent = 'NPR ' + nf0.format(total - P); $('emi-tot').textContent = 'NPR ' + nf0.format(total);
        var bal = P, html = '', yp = 0, yi = 0;
        for (var m = 1; m <= n; m++) {
          var i = bal * r, p = emi - i; bal = Math.max(0, bal - p); yp += p; yi += i;
          if (m % 12 === 0 || m === n) { html += '<tr><td>' + Math.ceil(m / 12) + '</td><td>' + nf0.format(yp) + '</td><td>' + nf0.format(yi) + '</td><td>' + nf0.format(bal < 0.5 ? 0 : bal) + '</td></tr>'; yp = 0; yi = 0; }
        }
        tb.innerHTML = html;
      };
      ids.forEach(function (i) { $(i).addEventListener('input', calc); $(i).addEventListener('change', calc); }); calc();
    },

    /* ---------- Currency converter ---------- */
    'currency-converter': function () {
      var rates = null, meta = $('fx-meta'), out = $('fx-out');
      var calc = function () {
        var a = val('fx-amt'), f = $('fx-from').value, t = $('fx-to').value, man = val('fx-manual'), rate;
        if (isNaN(a) || a < 0) { out.textContent = 'Enter an amount.'; return; }
        if (man > 0) rate = man; else if (rates && rates[f] && rates[t]) rate = rates[t] / rates[f];
        else { out.textContent = rates === false ? 'Live rates are unavailable. Enter a rate manually below.' : 'Loading rates…'; return; }
        out.textContent = nf2.format(a) + ' ' + f + ' ≈ ' + nf2.format(a * rate) + ' ' + t;
        meta.textContent = '1 ' + f + ' = ' + rate.toLocaleString('en-US', { maximumFractionDigits: 4 }) + ' ' + t + (man > 0 ? ' (your manual rate)' : '');
      };
      ['fx-amt', 'fx-from', 'fx-to', 'fx-manual'].forEach(function (i) { $(i).addEventListener('input', calc); $(i).addEventListener('change', calc); });
      $('fx-swap').addEventListener('click', function () { var f = $('fx-from').value; $('fx-from').value = $('fx-to').value; $('fx-to').value = f; calc(); });
      fetchJson('https://open.er-api.com/v6/latest/USD').then(function (j) {
        if (j.result !== 'success' || !j.rates) throw new Error('bad');
        rates = j.rates; meta.textContent = 'Reference rates last updated ' + (j.time_last_update_utc || 'recently') + '. Source: ExchangeRate-API. Bank and money-changer rates differ.'; calc();
      }).catch(function () { rates = false; meta.textContent = ''; var m = d.querySelector('.manual'); if (m) m.open = true; calc(); });
    },

    /* ---------- Land converter ---------- */
    'land-measurement-converter': function () {
      var SQM = 0.09290304;
      var U = [['Hill system', [['ropani', 'Ropani', 5476], ['aana', 'Aana', 342.25], ['paisa', 'Paisa', 85.5625], ['daam', 'Daam', 21.390625]]],
        ['Terai system', [['bigha', 'Bigha', 72900], ['kattha', 'Kattha', 3645], ['dhur', 'Dhur', 182.25]]],
        ['Standard units', [['sqft', 'Square feet', 1], ['sqm', 'Square metres', 1 / SQM], ['acre', 'Acre', 43560], ['hectare', 'Hectare', 10000 / SQM]]]];
      var F = {}, ids = [], html = '';
      U.forEach(function (g) { html += '<div class="land-grid"><h2>' + g[0] + '</h2>'; g[1].forEach(function (u) { F[u[0]] = u[2]; ids.push(u[0]); html += '<div class="field"><label for="ln-' + u[0] + '">' + u[1] + '</label><input id="ln-' + u[0] + '" type="number" inputmode="decimal" min="0" step="any"></div>'; }); html += '</div>'; });
      $('land-fields').innerHTML = html;
      var fmt = function (n) { return String(Number(n.toFixed(6))); };
      var split = function (total, units) { var rest = total, o = []; units.forEach(function (u, i) { if (i === units.length - 1) o.push(rest / F[u]); else { var c = Math.floor((rest + 1e-9) / F[u]); o.push(c); rest -= c * F[u]; } }); return o; };
      var show = function (t) { var h = split(t, ['ropani', 'aana', 'paisa', 'daam']), r = split(t, ['bigha', 'kattha', 'dhur']);
        $('land-hill').textContent = fmt(h[0]) + ' Ropani, ' + fmt(h[1]) + ' Aana, ' + fmt(h[2]) + ' Paisa, ' + fmt(h[3]) + ' Daam';
        $('land-terai').textContent = fmt(r[0]) + ' Bigha, ' + fmt(r[1]) + ' Kattha, ' + fmt(r[2]) + ' Dhur'; };
      ids.forEach(function (id) {
        var el = $('ln-' + id);
        el.addEventListener('input', function () {
          var raw = el.value.trim(); el.removeAttribute('aria-invalid');
          if (raw === '') { ids.forEach(function (o) { if (o !== id) $('ln-' + o).value = ''; }); $('land-hill').textContent = $('land-terai').textContent = '–'; return; }
          var v = Number(raw); if (!isFinite(v) || v < 0) { el.setAttribute('aria-invalid', 'true'); return; }
          var sq = v * F[id]; ids.forEach(function (o) { if (o !== id) $('ln-' + o).value = fmt(sq / F[o]); }); show(sq);
        });
      });
      $('land-clear').addEventListener('click', function () { ids.forEach(function (o) { $('ln-' + o).value = ''; }); $('land-hill').textContent = $('land-terai').textContent = '–'; });
    },

    /* ---------- Study abroad planner ---------- */
    'study-abroad-planner': function () {
      var boxes = [].slice.call(d.querySelectorAll('[data-check]')), key = 'sa-checklist', saved = {};
      try { saved = JSON.parse(localStorage.getItem(key) || '{}'); } catch (e) { saved = {}; }
      var prog = function () { var n = boxes.filter(function (b) { return b.checked; }).length; $('check-progress').textContent = n + ' of ' + boxes.length + ' items ticked'; };
      boxes.forEach(function (b) { b.checked = !!saved[b.getAttribute('data-check')]; b.addEventListener('change', function () { saved[b.getAttribute('data-check')] = b.checked; try { localStorage.setItem(key, JSON.stringify(saved)); } catch (e) { /* storage unavailable */ } prog(); }); }); prog();
      var f = ['b-tuition', 'b-living', 'b-ins', 'b-flight', 'b-fees', 'b-other', 'b-years', 'b-rate', 'b-ccy'];
      var calc = function () {
        var g = function (i) { var v = val(i); return isNaN(v) || v < 0 ? 0 : v; }, y = g('b-years') || 0, c = $('b-ccy').value;
        var total = g('b-tuition') * y + g('b-living') * 12 * y + g('b-ins') * y + g('b-flight') + g('b-fees') + g('b-other');
        $('b-total').textContent = nf0.format(total) + ' ' + c; $('b-year').textContent = y ? nf0.format(total / y) + ' ' + c : '–';
        $('b-npr').textContent = g('b-rate') > 0 ? 'NPR ' + nf0.format(total * g('b-rate')) : 'Enter a rate';
      };
      f.forEach(function (i) { $(i).addEventListener('input', calc); $(i).addEventListener('change', calc); }); calc();
    },

    /* ---------- Course comparison ---------- */
    'course-comparison': function () {
      var ROWS = [['fullForm', 'Full form'], ['level', 'Level'], ['duration', 'Duration'], ['structure', 'Academic structure'], ['eligibility', 'Eligibility'], ['university', 'University / faculty'], ['entrance', 'Entrance'], ['areas', 'Main study areas'], ['career', 'Career direction']];
      var sels = [].slice.call(d.querySelectorAll('[data-cmp]')), data = [];
      fetchJson('/data/courses.json').then(function (j) {
        data = j;
        sels.forEach(function (s, i) { s.innerHTML = '<option value="">' + (i < 2 ? 'Choose a course' : 'None') + '</option>' + data.map(function (c) { return '<option value="' + esc(c.key) + '">' + esc(c.title) + '</option>'; }).join(''); s.addEventListener('change', render); });
        var pre = (new URLSearchParams(location.search).get('c') || '').split(',');
        pre.forEach(function (k, i) { if (sels[i] && data.some(function (c) { return c.key === k; })) sels[i].value = k; }); render();
      }).catch(function () { $('cmp-out').innerHTML = '<p class="empty-state">Course data could not be loaded.</p>'; });
      function render() {
        var picked = sels.map(function (s) { return data.find(function (c) { return c.key === s.value; }); }).filter(Boolean);
        try { history.replaceState(null, '', picked.length ? '?c=' + picked.map(function (c) { return c.key; }).join(',') : location.pathname); } catch (e) { /* ignore */ }
        if (picked.length < 2) { $('cmp-out').innerHTML = '<p class="empty-state">Choose at least two courses.</p>'; return; }
        var h = '<table><thead><tr><th scope="col">Detail</th>' + picked.map(function (c) { return '<th scope="col"><a style="color:#fff" href="' + esc(c.url) + '">' + esc(c.title) + '</a></th>'; }).join('') + '</tr></thead><tbody>';
        ROWS.forEach(function (r) { h += '<tr><th scope="row" style="background:none;color:inherit">' + r[1] + '</th>' + picked.map(function (c) { return '<td>' + (c.facts[r[0]] ? esc(c.facts[r[0]]) : '<span class="muted">Not stated</span>') + '</td>'; }).join('') + '</tr>'; });
        $('cmp-out').innerHTML = h + '</tbody></table>';
      }
    },

    /* ---------- College finder ---------- */
    'college-finder': function () {
      var data = [], q = $('cf-q'), selWrap = $('cf-selects'), fields = [['location', 'Location'], ['type', 'Type'], ['affiliation', 'Affiliation']];
      fetchJson('/data/colleges.json').then(function (j) {
        data = j; var any = false;
        fields.forEach(function (f) { var vals = Array.from(new Set(data.map(function (c) { return c[f[0]]; }).filter(Boolean))).sort(); if (!vals.length) return; any = true;
          var s = d.createElement('select'); s.setAttribute('aria-label', f[1]); s.dataset.f = f[0]; s.innerHTML = '<option value="">' + f[1] + ': all</option>' + vals.map(function (v) { return '<option>' + esc(v) + '</option>'; }).join(''); s.addEventListener('change', render); selWrap.appendChild(s); });
        $('cf-note').textContent = any ? '' : 'Location, type and affiliation filters appear as soon as these details are verified on institution profiles.'; render();
      }).catch(function () { $('cf-out').innerHTML = '<p class="empty-state">Directory data could not be loaded.</p>'; });
      q.addEventListener('input', function () { render(); });
      function render() {
        var terms = q.value.toLowerCase().split(/\s+/).filter(Boolean), sel = [].slice.call(selWrap.querySelectorAll('select'));
        var res = data.filter(function (c) {
          var text = (c.title + ' ' + c.location + ' ' + c.affiliation + ' ' + c.programmes.join(' ')).toLowerCase();
          return terms.every(function (t) { return text.indexOf(t) > -1; }) && sel.every(function (s) { return !s.value || c[s.dataset.f] === s.value; });
        });
        $('cf-count').textContent = 'Showing ' + res.length + ' of ' + data.length + ' institution profiles';
        $('cf-out').innerHTML = res.length ? res.map(function (c) { return '<a class="tool-card" href="' + esc(c.url) + '"><span class="feature-eyebrow">' + esc(c.type || 'Institution') + (c.thin ? ' · profile in progress' : '') + '</span><h2>' + esc(c.title) + '</h2><p>' + esc([c.location, c.affiliation].filter(Boolean).join(' · ') || 'Details not yet verified') + '</p>' + (c.programmes.length ? '<p class="small">' + esc(c.programmes.slice(0, 5).join(', ')) + '</p>' : '') + '</a>'; }).join('') : '<p class="empty-state">No institutions match. Clear a filter or try another word.</p>';
      }
    },

    /* ---------- Education pathway explorer ---------- */
    'education-pathway': function () {
      var P = null, stage = 'see', opt = null, steps = $('pw-steps'), choice = $('pw-choice'), out = $('pw-out');
      fetchJson('/data/pathways.json').then(function (j) { P = j; stages(); pick(P[stage].options[0].id); }).catch(function () { out.innerHTML = '<p class="empty-state">Pathway data could not be loaded.</p>'; });
      function stages() {
        steps.innerHTML = Object.keys(P).map(function (k) { return '<button type="button" class="chip' + (k === stage ? ' is-on' : '') + '" data-s="' + k + '">' + esc(P[k].label) + '</button>'; }).join('');
        [].forEach.call(steps.children, function (b) { b.addEventListener('click', function () { stage = b.dataset.s; stages(); pick(P[stage].options[0].id); }); });
      }
      function pick(id) {
        opt = id;
        choice.innerHTML = P[stage].options.map(function (o) { return '<button type="button" class="chip' + (o.id === id ? ' is-on' : '') + '" data-o="' + o.id + '">' + esc(o.label) + '</button>'; }).join('');
        [].forEach.call(choice.children, function (b) { b.addEventListener('click', function () { pick(b.dataset.o); }); });
        var o = P[stage].options.filter(function (x) { return x.id === id; })[0], h = '';
        h += o.items.length ? o.items.map(function (it) { return '<a class="tool-card" href="' + esc(it.url) + '"><span class="feature-eyebrow">' + esc(it.type || 'Guide') + (it.thin ? ' · short overview' : '') + '</span><h2>' + esc(it.title) + '</h2><span class="feature-link">Open guide ↗</span></a>'; }).join('') : '<p class="empty-state">No guides for this option yet.</p>';
        var next = stage === 'see' ? 'plus2' : null, nopt = next && P[next].options.filter(function (x) { return x.id === id; })[0];
        if (nopt) h += '<div class="tool-actions" style="grid-column:1/-1"><button class="btn btn-ghost" type="button" id="pw-next">See what often comes next: ' + esc(P[next].label) + ', ' + esc(nopt.label) + ' →</button></div>';
        out.innerHTML = h; var nb = $('pw-next'); if (nb) nb.addEventListener('click', function () { stage = next; stages(); pick(id); });
      }
    }
  };
  var run = tools[root.getAttribute('data-tool')]; if (run) run();
})();
