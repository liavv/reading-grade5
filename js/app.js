// קוראים ומבינים: לוגיקת האפליקציה (JavaScript פשוט, בלי ספריות)
{
  const P = window.PASSAGES || [];
  const app = document.getElementById('app');
  const GENRES = [...new Set(P.map(p => p.genre))];
  const LEVELS = ['', 'קל', 'בינוני', 'מאתגר'];
  const LETTERS = ['א', 'ב', 'ג', 'ד', 'ה'];
  const KEY = 'rc5-progress-v1', FSKEY = 'rc5-fs', NIKKEY = 'rc5-nikud', GRKEY = 'rc5-grade';
  const GRADES = [1, 2, 3, 4, 5, 6];
  const GL = g => 'אבגדהו'[g - 1] + '׳';
  const gradeOf = p => p.grade || 5;
  const NK = window.NIKUD || {}, NL = window.NIKUD_LABELS || {};
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* אין אחסון: ממשיכים בלי */ } }
  };
  let prog = store.get(KEY, {});
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // מצב האפליקציה (נשמר גם בעדכון גרסה של הדף)
  const S = { view: 'home', pid: null, qi: 0, ans: [], order: [], open: '', checked: false, level: 0, fs: store.get(FSKEY, 1), nik: store.get(NIKKEY, false), grade: store.get(GRKEY, 5), confirm: false };
  if (!GRADES.includes(S.grade)) S.grade = 5;
  const inGrade = () => P.filter(p => gradeOf(p) === S.grade);

  // גרסה מנוקדת: מחליפים כותרת, טקסט, שאלות ותשובות כשהניקוד מופעל
  const V = p => {
    const n = S.nik && NK[p.id];
    if (!n) return p;
    return { ...p, title: n.title, text: n.text, qs: p.qs.map((q, i) => {
      const nq = n.qs[i];
      if (!nq) return q;
      const o = nq.o ? nq.o.split(' | ') : null;
      return { ...q, q: nq.q, o: o && q.o && o.length === q.o.length ? o : q.o };
    }) };
  };
  const L = s => (S.nik && NL[s]) || s;
  const nikBtn = () => `<button class="chip nikbtn" data-act="nik" aria-pressed="${S.nik}">${S.nik ? 'עִם נִקּוּד ✓' : 'עם ניקוד'}</button>`;

  const byId = id => P.find(p => p.id === id);
  const shuffle = n => { const a = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const minutes = t => Math.max(1, Math.round(t.split(/\s+/).length / 90));
  const starCount = (s, t) => { const r = s / t; return r >= 0.9 ? 3 : r >= 0.7 ? 2 : r >= 0.4 ? 1 : 0; };
  const STAR = '<path d="M12 2l2.9 6.3 6.9.7-5.2 4.6 1.5 6.8L12 16.9 5.9 20.4l1.5-6.8L2.2 9l6.9-.7z"/>';
  const stars = (n, label) => `<span class="stars" role="img" aria-label="${esc(label || n + ' כוכבים מתוך 3')}">${[0, 1, 2].map(i => `<svg viewBox="0 0 24 24"><g class="${i < n ? 'on' : 'off'}">${STAR}</g></svg>`).join('')}</span>`;
  const levelDots = l => `<span class="lv" aria-hidden="true">${[1, 2, 3].map(i => `<i class="${i <= l ? 'on' : ''}"></i>`).join('')}</span>`;
  const gcls = g => 'g' + (GENRES.indexOf(g) % 6);

  const HERO_SVG = `<svg viewBox="0 0 320 230" role="img" aria-label="ספר פתוח ודבורה שעפה מעליו">
    <ellipse cx="160" cy="212" rx="128" ry="11" fill="#000" opacity=".13"/>
    <path d="M26 80Q96 58 160 82Q224 58 294 80L294 204Q224 184 160 208Q96 184 26 204Z" fill="#e8553a"/>
    <path d="M26 200Q96 180 160 204Q224 180 294 200L294 204Q224 184 160 208Q96 184 26 204Z" fill="#b83a24"/>
    <path d="M36 74Q98 54 158 76L158 198Q98 178 36 196Z" fill="#ffffff"/>
    <path d="M162 76Q222 54 284 74L284 196Q222 178 162 198Z" fill="#fff3d9"/>
    <path d="M146 72Q152 74 158 76L158 198Q152 196 146 194Z" fill="#2b2118" opacity=".08"/>
    <path d="M162 76Q168 74 174 72L174 194Q168 196 162 198Z" fill="#2b2118" opacity=".12"/>
    <g fill="#d9cdb8">${[92, 108, 124, 140, 156, 172].map((y, i) => `<rect x="${52 + (i % 3) * 4}" y="${y - (i < 3 ? 4 : 0)}" width="${82 - (i % 3) * 10}" height="6" rx="3"/><rect x="180" y="${y - (i < 3 ? 4 : 0)}" width="${80 - (i % 2) * 18}" height="6" rx="3"/>`).join('')}</g>
    <path d="M212 190L212 226L220 218L228 226L228 188Z" fill="#0b7d6c"/>
    <path d="M60 52C110 18 170 66 228 40" fill="none" stroke="#2b2118" stroke-width="2.5" stroke-dasharray="3 7" stroke-linecap="round" opacity=".55"/>
    <g transform="translate(250 38)">
      <ellipse cx="-6" cy="-14" rx="9" ry="13" fill="#fff" opacity=".9" transform="rotate(-25 -6 -14)"/>
      <ellipse cx="7" cy="-15" rx="8" ry="12" fill="#fff" opacity=".8" transform="rotate(20 7 -15)"/>
      <ellipse cx="0" cy="0" rx="19" ry="12" fill="#ffb800" stroke="#2b2118" stroke-width="2.5"/>
      <path d="M-6 -11Q-9 0 -6 11M3 -12Q0 0 3 12" stroke="#2b2118" stroke-width="5" fill="none"/>
      <circle cx="-15" cy="-3" r="2.4" fill="#2b2118"/>
      <path d="M19 0L26 2L19 4Z" fill="#2b2118"/>
    </g>
    <circle cx="44" cy="44" r="24" fill="#fff"/>
    <path d="M58 62L66 74L52 66Z" fill="#fff"/>
    <text x="44" y="55" text-anchor="middle" font-family="Rubik,sans-serif" font-weight="700" font-size="30" fill="#e8553a">?</text>
    <path d="M150 22l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="#fff"/>
    <path d="M290 112l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#fff"/>
  </svg>`;

  // ---------- מסך הבית ----------
  function home() {
    const G = inGrade();
    const tried = G.filter(p => prog[p.id]).length;
    const got = G.reduce((n, p) => n + (prog[p.id] ? starCount(prog[p.id].best, prog[p.id].total) : 0), 0);
    const list = G.filter(p => !S.level || p.level === S.level);
    return `
    <header class="band"><div class="wrap hero">
      <div>
        <h1>קוראים ומבינים</h1>
        <p>קטעי קריאה ושאלות הבנה לכיתות א׳ עד ו׳. בוחרים כיתה וקטע, קוראים בעיון, ועונים על השאלות. אחרי כל תשובה מגיע הסבר.</p>
        <div class="grades" role="group" aria-label="בחירת כיתה">
          <span>כיתה:</span>
          ${GRADES.map(g => `<button class="grade" data-act="grade" data-v="${g}" aria-pressed="${S.grade === g}" aria-label="כיתה ${GL(g)}">${GL(g)}</button>`).join('')}
        </div>
        <div class="stats">
          <span class="stat"><b>${tried}/${G.length}</b>קטעים שתורגלו בכיתה ${GL(S.grade)}</span>
          <span class="stat"><b>${got}/${G.length * 3}</b>כוכבים</span>
        </div>
      </div>
      ${HERO_SVG}
    </div></header>
    <section class="wrap">
      <div class="bar" role="group" aria-label="סינון לפי רמה">
        <span>רמה:</span>
        ${['הכול', ...LEVELS.slice(1)].map((l, i) => `<button class="chip" data-act="level" data-v="${i}" aria-pressed="${S.level === i}">${l}</button>`).join('')}
        <span class="nikwrap">${nikBtn()}</span>
      </div>
      ${list.length ? '' : `<p class="empty">אין בכיתה ${GL(S.grade)} קטעים ברמה הזאת. נסו רמה אחרת.</p>`}
      <ul id="list">
        ${list.map(p0 => {
          const r = prog[p0.id], p = V(p0);
          return `<li><button class="card" data-act="open" data-id="${esc(p.id)}">
            <span class="tag ${gcls(p.genre)}">${esc(L(p.genre))}</span>
            <h3>${esc(p.title)}</h3>
            <p>${esc(p.text.split('\n').find(l => l.length > 30) || p.text)}</p>
            <span class="meta">${levelDots(p.level)} ${LEVELS[p.level]} · ${minutes(p0.text)} דק׳ קריאה · ${p.qs.length} שאלות
              ${r ? `<span class="best">${stars(starCount(r.best, r.total))} שיא: ${r.best}/${r.total}</span>` : '<span>עוד לא תורגל</span>'}</span>
          </button></li>`;
        }).join('')}
      </ul>
      <footer>
        <span>ההתקדמות נשמרת רק בדפדפן הזה. כל הקטעים והשאלות נכתבו במיוחד לאפליקציה.</span>
        ${S.confirm
          ? `<span class="confirm">למחוק את כל ההתקדמות? <button class="btn alt" data-act="reset-yes">כן, למחוק</button><button class="btn alt" data-act="reset-no">ביטול</button></span>`
          : `<button class="link" data-act="reset">איפוס התקדמות</button>`}
      </footer>
    </section>`;
  }

  // ---------- מסך קטע ושאלות ----------
  function reader() {
    const p = V(byId(S.pid));
    const done = S.view === 'done';
    return `
    <div class="wrap">
      <div class="top">
        <button class="btn alt" data-act="home">→ לכל הקטעים</button>
        <div class="tools">${nikBtn()}
        <div class="fs" role="group" aria-label="גודל הטקסט"><span>גודל טקסט</span>
          <button data-act="fs" data-v="-1" aria-label="הקטנת הטקסט">א-</button>
          <button data-act="fs" data-v="1" aria-label="הגדלת הטקסט">א+</button>
        </div></div>
      </div>
      <div class="reader">
        <article style="--fs:${S.fs}">
          <span class="tag ${gcls(p.genre)}">${esc(L(p.genre))}</span>
          <h2>${esc(p.title)}</h2>
          <div class="meta" style="margin-bottom:14px">כיתה ${GL(gradeOf(p))} · ${levelDots(p.level)} רמה: ${LEVELS[p.level]}</div>
          <div class="txt">${p.text.split(/\n\s*\n/).map(t => `<p>${esc(t)}</p>`).join('')}</div>
        </article>
        <section class="panel" id="panel" aria-live="polite">${done ? results(p) : question(p)}</section>
      </div>
    </div>`;
  }

  function dots(p) {
    return `<div class="dots" aria-label="שאלה ${S.qi + 1} מתוך ${p.qs.length}">${p.qs.map((_, i) => {
      const a = S.ans[i];
      return `<i class="${a ? (a.ok ? 'ok' : 'no') : i === S.qi ? 'cur' : ''}"></i>`;
    }).join('')}</div>`;
  }

  function question(p) {
    const q = p.qs[S.qi], a = S.ans[S.qi], last = S.qi === p.qs.length - 1;
    const next = `<div class="act"><button class="btn" data-act="next" id="next">${last ? 'לסיכום' : 'לשאלה הבאה ←'}</button></div>`;
    let body;
    if (q.t === 'mc') {
      const ord = S.order[S.qi];
      body = `<div class="opts">${ord.map((oi, k) => {
        let c = '';
        if (a) c = oi === 0 ? 'ok' : oi === a.pick ? 'no' : '';
        return `<button class="opt ${c}" data-act="pick" data-i="${oi}" ${a ? 'disabled' : ''}><b>${LETTERS[k]}</b><span>${esc(q.o[oi])}</span></button>`;
      }).join('')}</div>
      ${a ? `<div class="fb ${a.ok ? '' : 'no'}"><h3>${a.ok ? 'נכון!' : 'לא בדיוק'}</h3><p>${a.ok ? '' : 'התשובה הנכונה: ' + esc(q.o[0]) + '. '}${esc(q.e)}</p></div>${next}` : ''}`;
    } else {
      body = `<label for="open-ans" class="hint" style="display:block;margin:0 0 8px">כתבו את התשובה שלכם במילים שלכם:</label>
      <textarea id="open-ans" ${S.checked ? 'readonly' : ''}>${esc(S.open)}</textarea>
      ${!S.checked
        ? `<div class="act"><button class="btn" data-act="check">בדיקה</button></div><p class="hint" id="open-msg"></p>`
        : `<div class="model"><h3>תשובה לדוגמה</h3><p style="margin:0">${esc(q.m)}</p></div>
           ${a
             ? `<div class="fb ${a.ok ? '' : 'no'}"><h3>${a.ok ? 'כל הכבוד!' : 'בפעם הבאה'}</h3><p>${a.ok ? 'סימנתם שהתשובה שלכם דומה לתשובה לדוגמה.' : 'כדאי לחזור לקטע ולחפש את המשפטים שמסבירים את התשובה.'}</p></div>${next}`
             : `<p class="hint">השוו את התשובה שלכם לתשובה לדוגמה. מה דומה? מה חסר?</p>
                <div class="act"><button class="btn sun" data-act="self" data-v="1">התשובה שלי דומה</button><button class="btn alt" data-act="self" data-v="0">חסר לי משהו</button></div>`}`}`;
    }
    return `${dots(p)}<span class="skill">${esc(L(q.s))}</span><h3 class="q">${S.qi + 1}. ${esc(q.q)}</h3>${body}`;
  }

  function results(p) {
    const score = S.ans.filter(a => a && a.ok).length, total = p.qs.length;
    const pct = score / total;
    const msg = pct === 1 ? 'מושלם! קראתם בעיון רב.' : pct >= 0.7 ? 'עבודה טובה מאוד!' : pct >= 0.4 ? 'יפה! שווה לקרוא שוב ולנסות להשתפר.' : 'כדאי לקרוא שוב את הקטע לאט, ואז לנסות שוב.';
    const skills = {};
    p.qs.forEach((q, i) => { const s = skills[q.s] || (skills[q.s] = [0, 0]); s[1]++; if (S.ans[i] && S.ans[i].ok) s[0]++; });
    const same = P.filter(x => gradeOf(x) === gradeOf(p));
    const nextP = V(same[(same.findIndex(x => x.id === p.id) + 1) % same.length]);
    return `${dots(p)}
      <h2 style="font-size:28px;margin-bottom:14px">${msg}</h2>
      <div class="score"><span class="big">${score}<small>/${total}</small></span>${stars(starCount(score, total))}</div>
      <div class="rows">${Object.entries(skills).map(([s, [o, t]]) => `<div class="row"><span>${esc(L(s))}</span><span class="track"><i style="width:${Math.round(o / t * 100)}%"></i></span><span>${o}/${t}</span></div>`).join('')}</div>
      <div class="act">
        <button class="btn" data-act="retry">לנסות שוב</button>
        <button class="btn sun" data-act="open" data-id="${esc(nextP.id)}">לקטע הבא: ${esc(nextP.title)}</button>
        <button class="btn alt" data-act="home">לכל הקטעים</button>
      </div>`;
  }

  // ---------- פעולות ----------
  function render(focusPanel) {
    app.classList.toggle('nik', !!S.nik);
    app.innerHTML = S.view === 'home' ? home() : reader();
    if (focusPanel) {
      const el = document.getElementById(focusPanel);
      if (el) { el.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' }); if (el.focus) el.focus({ preventScroll: true }); }
    }
  }

  function start(id) {
    const p = byId(id);
    if (!p) return;
    Object.assign(S, { view: 'read', pid: id, qi: 0, ans: [], order: p.qs.map(q => q.t === 'mc' ? shuffle(q.o.length) : null), open: '', checked: false, confirm: false });
    render();
    window.scrollTo(0, 0);
  }

  function finish() {
    const p = byId(S.pid);
    const score = S.ans.filter(a => a && a.ok).length;
    const r = prog[p.id] || { best: 0, total: p.qs.length, n: 0 };
    prog[p.id] = { best: Math.max(r.best, score), total: p.qs.length, last: score, n: (r.n || 0) + 1, at: Date.now() };
    store.set(KEY, prog);
    S.view = 'done';
    render('panel');
  }

  app.addEventListener('click', e => {
    const b = e.target.closest('[data-act]');
    if (!b || b.disabled) return;
    const act = b.dataset.act, v = b.dataset.v;
    const p = byId(S.pid);
    switch (act) {
      case 'open': start(b.dataset.id); break;
      case 'home': S.view = 'home'; S.confirm = false; render(); window.scrollTo(0, 0); break;
      case 'level': S.level = +v; render(); break;
      case 'grade':
        S.grade = +v; store.set(GRKEY, S.grade);
        // בכיתות א ו־ב הקטעים מוצגים מנוקדים כברירת מחדל (אפשר לכבות)
        if (S.grade <= 2 && !S.nik) { S.nik = true; store.set(NIKKEY, true); }
        render(); document.querySelector(`[data-act="grade"][data-v="${S.grade}"]`)?.focus();
        break;
      case 'nik': S.nik = !S.nik; store.set(NIKKEY, S.nik); render(); break;
      case 'fs':
        S.fs = Math.min(1.5, Math.max(0.85, Math.round((S.fs + 0.1 * v) * 100) / 100));
        store.set(FSKEY, S.fs);
        document.querySelector('article')?.style.setProperty('--fs', S.fs);
        break;
      case 'pick':
        S.ans[S.qi] = { pick: +b.dataset.i, ok: +b.dataset.i === 0 };
        render(); document.getElementById('next')?.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
        break;
      case 'check': {
        if (S.open.trim().length < 3) { const m = document.getElementById('open-msg'); if (m) m.textContent = 'כתבו קודם תשובה, ואז לחצו על בדיקה.'; break; }
        S.checked = true; render(); break;
      }
      case 'self': S.ans[S.qi] = { self: true, ok: v === '1', text: S.open }; render(); document.getElementById('next')?.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' }); break;
      case 'next':
        if (S.qi < p.qs.length - 1) { S.qi++; S.open = ''; S.checked = false; render('panel'); }
        else finish();
        break;
      case 'retry': start(S.pid); break;
      case 'reset': S.confirm = true; render(); break;
      case 'reset-no': S.confirm = false; render(); break;
      case 'reset-yes': prog = {}; store.set(KEY, prog); S.confirm = false; render(); break;
    }
  });

  app.addEventListener('input', e => { if (e.target.id === 'open-ans') S.open = e.target.value; });

  addEventListener('claude:export', e => {
    try { e.detail.setRows('#list', P.map(p => ({ 'כיתה': GL(gradeOf(p)), 'קטע': p.title, 'סוג': p.genre, 'רמה': LEVELS[p.level], 'שאלות': String(p.qs.length), 'שיא': prog[p.id] ? `${prog[p.id].best}/${prog[p.id].total}` : '' }))); } catch (err) { /* לא בתצוגת claude.ai */ }
  });

  // שמירת המצב כשהדף מתעדכן לגרסה חדשה (בתוך claude.ai)
  const hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(() => ({ ...S, confirm: false }));
  const boot = d => {
    if (d && d.view && (d.view === 'home' || byId(d.pid))) Object.assign(S, d);
    render();
  };
  if (hot && hot.ready) hot.ready(boot); else boot((hot && hot.data) || {});
}
