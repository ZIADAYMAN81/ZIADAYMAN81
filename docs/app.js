"use strict";
const $ = (s, r = document) => r.querySelector(s);
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const watch = (el, fn, opt) => new IntersectionObserver(es => fn(es[es.length - 1].isIntersecting), opt).observe(el);
const once = f => { let p; return () => p ||= f().catch(e => { p = null; throw e; }); };
const getJSON = url => fetch(url).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });
const guide = once(() => getJSON("data/passages.json").then(docs => ({ docs, index: new BM25.Index(docs.map(x => x[0] + "\n" + x[3])) })));
const dots = once(() => getJSON("data/dots.json"));

const bump = (u, v, a, b, s) => Math.exp(-((u - a) ** 2 + (v - b) ** 2) / s);
const hills = (u, v, t) => 1.15 * bump(u, v, .30 + .03 * Math.sin(t), .50, .034)
  - .95 * bump(u, v, .56, .62 + .04 * Math.cos(t * 1.3), .030)
  + .80 * bump(u, v, .80, .40 + .03 * Math.sin(t * .9), .028)
  - .55 * bump(u, v, .14, .74, .020)
  - .62 * bump(u, v, .93, .80, .022)
  + .10 * Math.sin(7 * u + t) * Math.cos(6 * v - t * .7);

/* ---------------------------------------------------------------- landscape
   A loss surface z = f(u, v), drawn as ridge lines in simple perspective.
   Clicking runs gradient descent with momentum from that point. */
(() => {
  const cv = $("#land"), hero = $("#top"), ctx = cv.getContext("2d");
  const hint = $("#landHint"), read = $("#landRead");
  let time = 0;
  const f = (u, v) => hills(u, v, time * .00016);
  const STARTS = [[.70, .46], [.38, .54], [.78, .54], [.50, .42], [.74, .70], [.40, .70]];   // each always ends in the valley
  let ghosts = [], turn = 0, touched = -1e9;
  let W, H, dpr, rows, cols, amp = 1, rise = calm ? 1 : 0, grown = calm ? 1 : 0, tilt = 0, tiltTo = 0, narrow, walk = null, born = 0, running = false, visible = true, last = 0;

  const project = (u, v) => {
    const d = Math.pow(v, 1.5), scale = .62 + .75 * d;
    const top = narrow ? .56 : .34, x0 = narrow ? .5 : .66, w = narrow ? 1.7 : 1.05;
    const x = W * x0 + (u - .5 + tilt * (.25 - d) * .12) * W * w * scale;
    const y = H * (top + (1.04 - top) * d) - f(u, v) * amp * rise * H * (narrow ? .085 : .15) * scale;
    return [x, y];
  };
  const size = () => {
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = hero.clientWidth; H = hero.clientHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    narrow = W < 820; rows = narrow ? 34 : 48; cols = narrow ? 70 : 130;
  };
  const draw = () => {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const stroke = ctx.createLinearGradient(narrow ? 0 : W * .28, 0, W, 0);
    stroke.addColorStop(0, narrow ? "rgba(79,140,255,.55)" : "rgba(79,140,255,0)");
    stroke.addColorStop(.35, "#4f8cff"); stroke.addColorStop(1, "#8fdcff");
    const path = walk && walk.pts;
    let k = 0;
    const order = path ? path.map((p, i) => i) : [];
    for (let j = 0; j < rows; j++) {
      const v = j / (rows - 1), d = Math.pow(v, 1.5);
      ctx.beginPath();
      for (let i = 0; i <= cols; i++) { const p = project(i / cols, v); i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); }
      ctx.lineWidth = .7 + .8 * d; ctx.globalAlpha = .22 + .62 * d; ctx.strokeStyle = stroke; ctx.stroke();
    }
    ghosts.forEach((pts, n) => {
      ctx.beginPath(); pts.forEach((q, i) => { const p = project(q[0], q[1]); i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); });
      ctx.globalAlpha = .5 - n * .09; ctx.strokeStyle = "#ffb43d"; ctx.lineWidth = 1.5; ctx.stroke();
    });
    ctx.globalAlpha = 1;
    if (path && path.length) {
      ctx.beginPath();
      for (k of order) { const p = project(path[k][0], path[k][1]); k ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); }
      ctx.strokeStyle = "#ffb43d"; ctx.lineWidth = 2.5; ctx.lineJoin = ctx.lineCap = "round"; ctx.stroke();
      const s = project(...path[0]), e = project(...path[path.length - 1]);
      ctx.beginPath(); ctx.arc(s[0], s[1], 4, 0, 7); ctx.fillStyle = "#0b1a36"; ctx.fill(); ctx.lineWidth = 2; ctx.stroke();
      ctx.beginPath(); ctx.arc(e[0], e[1], 7, 0, 7); ctx.fillStyle = "#ffb43d"; ctx.fill();
      if (walk.done) { const r = 7 + Math.min(1, (last - walk.done) / 700) * 26; ctx.globalAlpha = Math.max(0, 1 - (r - 7) / 26); ctx.beginPath(); ctx.arc(e[0], e[1], r, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
    }
  };
  const step = () => {
    const e = .004, [u, v] = walk.pts[walk.pts.length - 1];
    const gu = (f(u + e, v) - f(u - e, v)) / (2 * e), gv = (f(u, v + e) - f(u, v - e)) / (2 * e);
    walk.vu = .86 * walk.vu - .00042 * gu; walk.vv = .86 * walk.vv - .00042 * gv;
    const nu = Math.min(.99, Math.max(.01, u + walk.vu)), nv = Math.min(.99, Math.max(.01, v + walk.vv));
    walk.pts.push([nu, nv]); walk.n++;
    if (walk.pts.length > 600) walk.pts.shift();
    if ((walk.n > 30 && Math.hypot(walk.vu, walk.vv) < .00025) || walk.n >= 420) walk.done = last;
    read.textContent = `Step ${walk.n}, loss ${(f(nu, nv) + 1.2).toFixed(3)}${walk.done ? ". Reached a minimum." : ""}`;
  };
  const start = (u, v) => { if (walk) ghosts = [walk.pts, ...ghosts].slice(0, 5); walk = { pts: [[u, v]], vu: 0, vv: 0, n: 0, done: 0 }; if (calm) { while (!walk.done) { last = 1; step(); } draw(); } };
  const pick = (x, y) => {
    let best = 1e9, at = null;
    for (let j = 2; j < 58; j++) for (let i = 1; i < 100; i++) {
      const u = i / 100, v = j / 60, p = project(u, v), q = (p[0] - x) ** 2 + (p[1] - y) ** 2;
      if (q < best) { best = q; at = [u, v]; }
    }
    return best < 3600 ? at : null;
  };
  const frame = now => {
    if (!visible) { running = false; return; }
    const dt = Math.min(50, now - last); last = now;
    if (!walk || walk.done) time += dt;                 // the surface holds still while a point descends
    tilt += (tiltTo - tilt) * .05;
    if (grown < 1) { born += dt; grown = Math.min(1, born / 1800); rise = 1 - (1 - grown) ** 4 * Math.cos(grown * 7); }
    if (walk && !walk.done) { step(); if (!walk.done) step(); }
    else if (walk && now - walk.done > 3200 && now - touched > 12000) start(...STARTS[++turn % STARTS.length]);
    draw(); requestAnimationFrame(frame);
  };
  const go = () => { if (!running && !calm) { running = true; last = performance.now(); requestAnimationFrame(frame); } };

  size(); draw();
  if (narrow) hint.textContent = "Tap the surface to start gradient descent.";
  addEventListener("resize", () => { size(); draw(); });
  hero.addEventListener("pointermove", e => { tiltTo = e.clientX / W - .5; });
  cv.addEventListener("click", e => {
    const r = cv.getBoundingClientRect(), at = pick(e.clientX - r.left, e.clientY - r.top);
    if (at) { touched = performance.now(); start(...at); hint.textContent = narrow ? "Tap again to try another start." : "Click somewhere else to try another start."; }
  });
  addEventListener("scroll", () => {                    // scrolling away flattens the surface
    amp = Math.max(0, 1 - Math.max(0, scrollY) / (H * .75)); if (calm) draw();
  }, { passive: true });
  watch(hero, v => { visible = v; if (v) go(); });
  const first = () => { if (walk) return; grown === 1 ? start(...STARTS[0]) : setTimeout(first, 120); };
  first();
})();

/* ---------------------------------------------------------------- BM25 search
   A port of docqa/retrieve.py (k1 = 1.5, b = 0.75). */
const BM25 = (() => {
  const STOP = new Set(("a an and are as at be been but by can could do does for from had has have how if in into is it its " +
    "of on or so such than that the their then there these this those to was were what when where which while who why " +
    "will with would you your we our not no i").split(" "));
  const tokens = text => {
    const out = [];
    for (const t of text.toLowerCase().match(/[a-z0-9]+(?:_[a-z0-9]+)*/g) || []) {
      if (STOP.has(t)) continue;
      out.push(t);
      if (t.includes("_")) for (const p of t.split("_")) if (p && !STOP.has(p)) out.push(p);
    }
    return out;
  };
  class Index {
    constructor(texts, k1 = 1.5, b = .75) {
      this.k1 = k1; this.post = new Map(); this.n = texts.length;
      const len = texts.map((t, i) => {
        const tf = new Map(), tk = tokens(t);
        for (const w of tk) tf.set(w, (tf.get(w) || 0) + 1);
        for (const [w, c] of tf) { if (!this.post.has(w)) this.post.set(w, []); this.post.get(w).push([i, c]); }
        return tk.length;
      });
      const avg = len.reduce((a, c) => a + c, 0) / this.n;
      this.norm = len.map(l => k1 * (1 - b + b * l / avg));
    }
    search(query, k = 5) {
      const s = new Float64Array(this.n);
      for (const w of new Set(tokens(query))) {
        const p = this.post.get(w); if (!p) continue;
        const idf = Math.log(1 + (this.n - p.length + .5) / (p.length + .5));
        for (const [i, tf] of p) s[i] += idf * tf * (this.k1 + 1) / (tf + this.norm[i]);
      }
      return [...s.keys()].filter(i => s[i] > 0).sort((a, b) => s[b] - s[a] || a - b).slice(0, k).map(i => [i, s[i]]);
    }
  }
  return { Index, tokens };
})();
window.BM25 = BM25;

/* ---------------------------------------------------------------- the guide as a map: near each other means similar in meaning */
const passageMap = (() => {
  const cv = $("#map"), ctx = cv.getContext("2d"), base = document.createElement("canvas");
  let P, W = 0, H = 0, hits = [], t0 = 0, near = -1, live = false;
  const at = i => [14 + P[i][0] / 1000 * (W - 28), 12 + P[i][1] / 1000 * (H - 24)];
  const size = () => {
    const d = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; if (!W || !P) return;
    for (const c of [cv, base]) { c.width = W * d; c.height = H * d; c.getContext("2d").setTransform(d, 0, 0, d, 0, 0); }
    const b = base.getContext("2d"); b.fillStyle = css("--dot-low"); b.beginPath();
    P.forEach((_, i) => { const [x, y] = at(i); b.moveTo(x + 1.7, y); b.arc(x, y, 1.7, 0, 7); }); b.fill(); draw(performance.now());
  };
  const draw = t => {
    ctx.clearRect(0, 0, W, H); ctx.drawImage(base, 0, 0, W, H); ctx.strokeStyle = ctx.fillStyle = css("--dot-hot");
    hits.forEach((i, n) => {
      const q = calm ? 1 : clamp((t - t0 - n * 130) / 700), e = 1 - (1 - q) ** 3, [x, y] = at(i), big = n === near; if (!q) return;
      ctx.globalAlpha = near < 0 || big ? .8 : .2; ctx.lineWidth = big ? 2 : 1.1; ctx.beginPath(); ctx.moveTo(W, 6); ctx.lineTo(W + (x - W) * e, 6 + (y - 6) * e); ctx.stroke();
      if (q < 1) return;
      ctx.globalAlpha = 1; ctx.beginPath(); ctx.arc(x, y, big ? 7 : 4.5, 0, 7); ctx.fill();
      const w = clamp((t - t0 - n * 130 - 700) / 800); if (w < 1 && !calm) { ctx.globalAlpha = 1 - w; ctx.beginPath(); ctx.arc(x, y, 4.5 + w * 16, 0, 7); ctx.stroke(); }
    });
    ctx.globalAlpha = 1; live = !calm && t - t0 < 2300; if (live) requestAnimationFrame(draw);
  };
  const paint = () => { if (P && W && !live) requestAnimationFrame(draw); };
  addEventListener("resize", size); addEventListener("themechange", size);
  let seen = false; watch(cv, v => { if (v && !seen) { seen = true; t0 = performance.now(); paint(); } }, { threshold: .55 });
  return {
    show(ids) { hits = ids; near = -1; dots().then(d => { if (!P) { P = d.map; size(); } t0 = performance.now(); paint(); }, () => { cv.parentElement.hidden = true; }); },
    mark(n) { if (n !== near) { near = n; paint(); } },
  };
})();

(() => {
  const form = $("#searchForm"), q = $("#q"), status = $("#searchStatus"), list = $("#results");
  const esc = s => s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const snippet = (text, words) => {
    const flat = text.replace(/\*\*|`/g, "").replace(/\s+/g, " ").trim(), low = flat.toLowerCase(), W = 230;
    let best = 0, top = -1;
    for (let i = 0; i < Math.max(1, flat.length - W); i += 40) {
      const part = low.slice(i, i + W), n = words.reduce((a, w) => a + part.includes(w), 0);
      if (n > top) { top = n; best = i; }
    }
    if (best) best = flat.indexOf(" ", best) + 1;
    let cut = flat.slice(best, best + W); if (best + W < flat.length) cut = cut.slice(0, cut.lastIndexOf(" ")) + " …";
    const re = words.length && new RegExp(`\\b(${words.map(w => w.replace(/[^a-z0-9_]/g, "")).join("|")})\\b`, "gi");
    const safe = esc((best ? "… " : "") + cut);
    return re ? safe.replace(re, "<mark>$1</mark>") : safe;
  };
  const run = async () => {
    const query = q.value.trim();
    if (!query) { status.textContent = "Type a question to search the guide."; list.replaceChildren(); return; }
    let docs, index;
    try { ({ docs, index } = await guide()); } catch { status.textContent = "The guide didn't load. Check your connection and search again."; return; }
    const t = performance.now(), hits = index.search(query), ms = performance.now() - t;
    const words = [...new Set(BM25.tokens(query))];
    passageMap.show(hits.map(h => h[0]));
    if (!hits.length) { list.replaceChildren(); status.textContent = "No passage in the guide uses those words. Try a machine learning term such as “random forest”."; return; }
    status.textContent = `Searched ${docs.length.toLocaleString("en")} passages in ${Math.max(.1, ms).toFixed(1)} ms. The blue lines show how well each one matches.`;
    list.innerHTML = hits.map(([i]) => { const [, sec, url, text] = docs[i];
      return `<li><a href="https://scikit-learn.org/1.9/modules/${esc(url)}">${esc(sec)}</a><p>${snippet(text, words)}</p></li>`; }).join("");
    requestAnimationFrame(() => requestAnimationFrame(() => [...list.children].forEach((li, n) => li.style.setProperty("--s", hits[n][1] / hits[0][1]))));
  };
  form.addEventListener("submit", e => { e.preventDefault(); run(); });
  $("#samples").addEventListener("click", e => { if (e.target.matches("button")) { q.value = e.target.textContent; run(); } });
  list.addEventListener("pointerover", e => passageMap.mark([...list.children].indexOf(e.target.closest("li"))));
  list.addEventListener("pointerleave", () => passageMap.mark(-1));
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); run(); } }, { rootMargin: "600px" }).observe($("#try"));
})();

/* ---------------------------------------------------------------- Hairify steps */
(() => {
  const box = $("#ladder"), lo = 60, hi = 82;
  const steps = [["Original project", 69.8], ["Face cropping fixed", 73.0], ["Retrained on fixed crops", 74.4], ["New learning-rate schedule", 78.6, 1], ["Stronger augmentation", 79.5]];
  box.innerHTML = steps.map(([n, v, big], i) => `<div class="rung${big ? " big" : ""}" style="--i:${i};--w:${v}%"><span>${n}</span><div class="rung-bar"><i></i><b>${v.toFixed(1)}%</b></div></div>`).join("");
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { box.classList.add("go"); o.disconnect(); } }, { threshold: .4 }).observe(box);
})();

/* ---------------------------------------------------------------- before and after: the old photo lies over the new one, up to the line */
(() => {
  const box = $("#wipe"), range = $("input", box), was = $(".was img", box), now = $(".now img", box), picks = $("#picks");
  // picture, name of the style, and a description of each side for people who can't see it
  const shots = [
    ["bob", "Bob cut", "Woman with long curly ginger hair and a denim shirt", "The same woman with a wavy, chin-length bob in her own colour"],
    ["undercut", "Undercut", "Man with a large round afro and a white T-shirt", "The same man with an undercut: short sides and twists on top"],
    ["curls", "Chestnut curls", "Woman with long straight blonde hair and a green sweater", "The same woman with chin-length chestnut curls"],
    ["pixie", "Pixie cut", "Woman with shoulder-length dark brown hair and a grey sweater", "The same woman with a short dark pixie cut and a fringe"],
  ];
  const file = (i, side) => `hair/${shots[i][0]}-${side}.webp`;
  let touched = calm, down = null, want = 0;
  const put = (v, glide) => {
    box.classList.toggle("glide", !!glide); box.style.setProperty("--at", v.toFixed(2) + "%"); range.value = v;
    range.setAttribute("aria-valuetext", `${Math.round(v)}% before, ${Math.round(100 - v)}% after`);
  };
  const at = e => { const r = box.getBoundingClientRect(); return clamp((e.clientX - r.x) / r.width) * 100; };
  const label = i => { was.alt = shots[i][2]; now.alt = shots[i][3]; [...picks.children].forEach((b, n) => b.setAttribute("aria-pressed", String(n === i))); };

  picks.innerHTML = shots.map(([, name], i) => `<button type="button"><img src="${file(i, "after")}" width="640" height="800" loading="lazy" alt="">${name}</button>`).join("");
  picks.addEventListener("click", async e => {
    const b = e.target.closest("button"); if (!b) return;
    const i = want = [...picks.children].indexOf(b), pair = ["before", "after"].map(side => Object.assign(new Image(), { src: file(i, side) }));
    touched = true; label(i); await Promise.allSettled(pair.map(p => p.decode())); if (want !== i) return;      // a quicker second click wins
    was.src = pair[0].src; now.src = pair[1].src;
    if (calm) return put(50); put(100); box.offsetWidth; put(50, true);
  });
  box.addEventListener("pointerdown", e => {
    if (e.button) return; touched = true; down = { x: e.clientX, drag: e.pointerType === "mouse" };
    if (down.drag) { box.setPointerCapture(e.pointerId); put(at(e)); }
  });
  box.addEventListener("pointermove", e => {      // a finger has to move sideways first, so that scrolling past leaves the line alone
    if (!down) return; if (!down.drag && Math.abs(e.clientX - down.x) > 5) { down.drag = true; box.setPointerCapture(e.pointerId); }
    if (down.drag) put(at(e));
  });
  box.addEventListener("pointerup", e => { if (down && !down.drag) put(at(e), !calm); down = null; });
  box.addEventListener("pointercancel", () => down = null);
  range.addEventListener("input", () => { touched = true; put(+range.value); });
  label(0); put(calm ? 50 : 96);
  watch(box, v => { if (v && !touched) { touched = true; setTimeout(() => put(50, true), 250); shots.forEach((_, i) => new Image().src = file(i, "before")); } }, { threshold: .55 });
})();

/* ---------------------------------------------------------------- fraud grid
   Rates from the test period: 2.19% fraud, 4.8% flagged, 40.0% precision, 87.6% recall. */
(() => {
  const cv = $("#pay"), ctx = cv.getContext("2d"), C = 40, R = 25, N = 1000, FRAUD = 22, CAUGHT = 19, FLAG = 48;
  const s = Math.min(2, devicePixelRatio || 1); cv.width = 800 * s; cv.height = 560 * s; ctx.scale(s, s);
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const ids = [...Array(N).keys()].sort(() => rnd() - .5);
  const kind = Array(N).fill("ok");
  ids.slice(0, CAUGHT).forEach(i => kind[i] = "caught"); ids.slice(CAUGHT, FRAUD).forEach(i => kind[i] = "missed");
  ids.slice(FRAUD, FRAUD + FLAG - CAUGHT).forEach(i => kind[i] = "extra");
  let col; const colours = () => { col = { ok: css("--cell"), fraud: css("--bad"), caught: css("--good"), extra: css("--amber") }; }; colours();
  const flagged = [...Array(N).keys()].filter(i => kind[i] === "caught").concat([...Array(N).keys()].filter(i => kind[i] === "extra"));
  const home = i => [(i % C) * 20, Math.floor(i / C) * 20];
  // with the model on, flagged payments leave the grid and queue for review below it
  const rest = [...Array(N).keys()].filter(i => !flagged.includes(i)), slot = new Map();
  rest.forEach((i, n) => slot.set(i, home(n)));
  flagged.forEach((i, n) => slot.set(i, [(n % 24) * 20, 516 + Math.floor(n / 24) * 20]));
  let k = 0, to = 0, from = 0, t0 = 0;
  const ease = x => x < .5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2;
  const draw = () => {
    ctx.clearRect(0, 0, 800, 560);
    const pass = top => { for (let i = 0; i < N; i++) {
      const q = kind[i]; if ((q !== "ok") !== top) continue;
      const a = home(i), b = slot.get(i), d = Math.min(1, Math.max(0, k * 1.5 - (a[0] / 800) * .5)), e = ease(d);
      ctx.fillStyle = q === "ok" ? col.ok : k > .5 ? (q === "missed" ? col.fraud : col[q]) : q === "extra" ? col.ok : col.fraud;
      ctx.beginPath(); ctx.roundRect(a[0] + (b[0] - a[0]) * e + 2, a[1] + (b[1] - a[1]) * e + 2, 16, 16, 3); ctx.fill();
    } }; pass(false); pass(true);
  };
  const tick = now => { const p = Math.min(1, (now - t0) / 1300); k = from + (to - from) * p; draw(); if (p < 1) requestAnimationFrame(tick); };
  const key = $("#payKey"), text = $("#fraudText");
  const set = on => {
    document.querySelectorAll("[data-model]").forEach(b => b.setAttribute("aria-pressed", String((b.dataset.model === "on") === on)));
    text.textContent = on ? "It sends 48 payments for review and catches 19 of the 22 frauds. The other 29 it flags are genuine, which is the price of catching more." : "Every fraudulent payment goes through.";
    key.innerHTML = (on ? [["--good", "Fraud caught"], ["--amber", "Genuine, sent for review"], ["--bad", "Fraud missed"], ["--cell", "Genuine"]] : [["--bad", "Fraud"], ["--cell", "Genuine"]]).map(([c, t]) => `<span style="--c:var(${c})">${t}</span>`).join("");
    from = k; to = on ? 1 : 0; if (calm) { k = to; draw(); } else { t0 = performance.now(); requestAnimationFrame(tick); }
  };
  let chosen = calm;
  $(".toggle").addEventListener("click", e => { const b = e.target.closest("button"); if (b) { chosen = true; set(b.dataset.model === "on"); } });
  watch(cv, v => { if (v && !chosen) setTimeout(() => { if (!chosen) { chosen = true; set(true); } }, 1100); }, { threshold: .7 });
  set(false); draw();
  addEventListener("themechange", () => { colours(); draw(); });
})();

/* ---------------------------------------------------------------- signed boarding pass (HMAC in the browser) */
(async () => {
  const pass = $("#pass"), name = $("#passName"), out = $("#passState");
  if (!crypto.subtle) return;
  const enc = new TextEncoder(), body = () => enc.encode(`CAI|LHR|14C|${name.value}`);
  const key = await crypto.subtle.generateKey({ name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
  const sig = await crypto.subtle.sign("HMAC", key, body());
  name.addEventListener("input", async () => {
    const ok = await crypto.subtle.verify("HMAC", key, sig, body());
    pass.classList.toggle("bad", !ok);
    out.textContent = ok ? "Signature valid" : "Rejected. The pass was changed after signing.";
  });
})();

(() => {
  const pass = $("#pass"), put = (k, v) => pass.style.setProperty(k, v); if (calm) return;
  pass.parentElement.addEventListener("pointermove", e => {
    if (e.pointerType !== "mouse") return; const r = pass.getBoundingClientRect(), x = clamp((e.clientX - r.x) / r.width), y = clamp((e.clientY - r.y) / r.height);
    put("--rx", (.5 - y) * 10 + "deg"); put("--ry", (x - .5) * 14 + "deg"); put("--mx", x * 100 + "%"); put("--my", y * 100 + "%"); put("--shine", 1);
  });
  pass.parentElement.addEventListener("pointerleave", () => { put("--rx", "0deg"); put("--ry", "0deg"); put("--shine", 0); });
})();

/* ---------------------------------------------------------------- pull the plug: what happens to an order when the program dies
   The rules are those of the real program: an order is written down before it is sent, and an order whose answer is unknown is asked about, never sent again. */
(() => {
  const box = $("#crash"), say = $("#crashText"), plug = $("#plug"), steps = [...box.querySelectorAll("li")], count = $("#atExchange"), word = $(".crash-ex span");
  const start = say.textContent, wait = ms => new Promise(r => setTimeout(r, calm ? Math.min(ms, 900) : ms));
  let done = 0, turn = 0, chosen = calm, seen = false;      // done: 0 nothing, 1 written down, 2 sent, 3 answer saved
  const show = busy => {
    steps.forEach((li, i) => { li.classList.toggle("ok", i < done); li.classList.toggle("on", busy && i === done); });
    box.classList.toggle("sending", busy && done === 1); box.classList.toggle("asking", busy && done === 2);
    count.textContent = done > 1 ? 1 : 0; word.textContent = done > 1 ? "order received" : "orders received"; box.classList.toggle("has", done > 1);
  };
  const go = async words => {
    const me = ++turn;
    while (done < 3) { show(true); await wait(done === 1 ? 1500 : 1700); if (me !== turn) return; done++; show(false); }
    if (words) say.textContent = words;
    await wait(3200); if (me !== turn) return;
    if (chosen) { plug.textContent = "Run it again"; return; }
    if (seen) { done = 0; go(); }
  };
  const back = [
    ["It's back. It finds no note, so it knows that nothing was sent, and starts from the beginning.", "One order, sent once."],
    ["It's back. Its note says the order was written down but not sent. It sends it now.", "One order, sent once."],
    ["It's back. Its note says the order was sent, but not what came of it. So it asks the exchange instead of sending again.", "The exchange already had the order. It is still only one."],
    ["It's back. Everything was already saved, so there is nothing to repair.", "One order, sent once."],
  ];
  plug.addEventListener("click", async () => {
    if (plug.textContent !== "Pull the plug") { plug.textContent = "Pull the plug"; done = 0; say.textContent = start; return go(); }
    const me = ++turn, [first, last] = back[done]; chosen = true; plug.disabled = true;
    show(false); box.classList.add("dead"); say.textContent = "The program is dead. The exchange carries on.";
    await wait(1900); if (me !== turn) return;
    box.classList.remove("dead"); say.textContent = first; plug.disabled = false;
    await wait(3400); if (me !== turn) return;
    go(last);
  });
  show(false);
  watch(box, v => { seen = v; if (v && !chosen && !turn) go(); else if (v && !chosen && done === 3) { done = 0; go(); } }, { threshold: .5 });
})();

/* ---------------------------------------------------------------- project list */
(() => {
  const P = [
    ["RAG Docs Assistant", "Answers questions about scikit-learn and cites its sources. Right passage in the top five for 95% of 200 questions.", 2026, "rag-docs-assistant", "Generative AI and language", "Python Ollama FastAPI Docker NumPy"],
    ["Fraud Detection System", "Catches 87.6% of card fraud while flagging 4.8% of payments, with drift monitoring and a model registry.", 2026, "fraud-detection-mlflow", "Machine learning", "Python XGBoost scikit-learn MLflow FastAPI Docker Streamlit pandas"],
    ["Hairify", "Classifies face shape from a photo. 79.2% on the official test set, 19 ms per request on a processor.", 2026, "hairify", "Computer vision", "Python PyTorch FastAPI Docker OpenCV"],
    ["SaveFlight", "Full-stack airport platform with signed boarding passes, two-factor sign-in and 85 back-end tests.", 2026, "saveflight-secure-airport-platform", "Software and web", "Python JavaScript React FastAPI PostgreSQL Docker"],
    ["Hotel booking cancellations", "Predicts cancellations from 119,390 real bookings. 0.887 ROC-AUC when tested on the following year.", 2026, "hotel-cancellation-prediction", "Machine learning", "Python XGBoost scikit-learn pandas"],
    ["Named entity recognition", "Finds people, places and organisations in text. Word-shape features raised F1 from 0.69 to 0.78.", 2026, "ner-bilstm-skipgram", "Generative AI and language", "Python TensorFlow"],
    ["Used car prices", "Estimates prices from 413,083 listings with a 4.7% median error, half that of a price-guide baseline.", 2026, "used-car-price-prediction", "Machine learning", "Python XGBoost scikit-learn pandas"],
    ["Insurance claim fraud", "Reviewing the riskiest 20% of claims finds 47% of fraud, 2.3 times better than picking at random.", 2026, "insurance-claim-fraud-detection", "Machine learning", "Python XGBoost scikit-learn MLflow pandas"],
    ["Smart Study Planner", "A fine-tuned DistilBERT reads a student's mood (87.8%), then two LLaMA 3.3 agents plan the next session.", 2026, "smart-study-planner-nlp", "Generative AI and language", "Python PyTorch scikit-learn"],
    ["Hairify web app", "Shows you with a new hairstyle in your own photo. An image model paints the new hair in the texture of your own.", 2026, "hairify-web-app", "Generative AI and language", "Python PyTorch JavaScript Flask NumPy OpenCV"],
    ["Lightweight image networks", "Compared nine small networks on house-number photos. The best reached 93.5%.", 2026, "svhn-lightweight-cnn-benchmark", "Computer vision", "Python PyTorch pandas"],
    ["Credit risk audit", "Proved with statistical tests that a 15,000-applicant dataset can't predict risk, instead of reporting a misleading accuracy.", 2025, "credit-risk-signal-audit", "Data", "Python scikit-learn pandas"],
    ["Library robots", "Four robots learn to find their way with reinforcement learning and share what they know.", 2025, "multi-agent-robot-navigation", "Machine learning", "Python TensorFlow"],
    ["Satellite land cover", "Labels 13-band satellite images at 98.7% accuracy with 370 times fewer parameters than the alternative.", 2025, "eurosat-multispectral-classification", "Computer vision", "Python PyTorch scikit-learn"],
    ["Java distributed systems", "Publish and subscribe events over Java RMI, and a product search spread across servers.", 2025, "java-rmi-distributed-systems", "Software and web", "Java"],
    ["Egypt's used BMW market", "Scraped 828 listings and measured depreciation at about 8.5% a year.", 2025, "egypt-bmw-market-analysis", "Data", "Python XGBoost scikit-learn pandas"],
    ["Global poverty analysis", "World Bank data for 217 countries from 1990 to 2024, with an interactive dashboard.", 2024, "world-bank-poverty-analysis", "Data", "Python scikit-learn pandas Streamlit"],
    ["Search algorithms in C++", "N-Queens and a game-tree solver without recursion, checked on all 2,053 reachable positions.", 2025, "cpp-search-algorithms", "Software and web", "C++"],
    ["Social distancing monitor", "Finds people in video and flags those standing too close, at about 12 frames a second on a laptop.", 2025, "social-distancing-monitor-yolov8", "Computer vision", "Python OpenCV"],
    ["Connect-6 opponent", "Plans whole two-stone turns. Won all 20 benchmark games against simpler players.", 2024, "connect6-ai", "Software and web", "Python NumPy"],
    ["Distributed bank", "Transfers between servers that never lose money, tested with 4,000 at once.", 2024, "distributed-banking-rmi", "Software and web", "Java"],
    ["Online auction system", "A desktop marketplace with bidding rules, balance holds and automatic settlement. 33 tests.", 2023, "online-auction-system", "Software and web", "Java"],
    ["Prison database", "A 22-table relational database with analytical queries.", 2022, "prison-management-database", "Data", "SQL"],
  ];
  // no repository name: the code is private, so the row is not a link
  P.splice(2, 0, ["Automated trading platform", "Runs a practice-money account on a schedule and survives crashes. None of 75 strategy tests passed the rules set in advance.", 2026, null, "Software and web", "Python PyTorch XGBoost scikit-learn pandas"]);
  P.sort((a, b) => b[2] - a[2]);
  const areas = ["All", "Generative AI and language", "Machine learning", "Computer vision", "Data", "Software and web"];
  const tools = ["Python", "PyTorch", "TensorFlow", "scikit-learn", "XGBoost", "pandas", "FastAPI", "Docker", "MLflow", "Java", "JavaScript", "C++", "SQL"];
  const list = $("#list"), fa = $("#filters"), ft = $("#toolFilters"), status = $("#listStatus");
  let area = "All", tool = null;
  list.innerHTML = P.map(([n, d, y, r], i) => { const row = `<b>${n}</b><span>${d}</span><time datetime="${y}">${y}</time>`;
    return `<li style="view-transition-name:p${i}">${r ? `<a href="https://github.com/ZIADAYMAN81/${r}">${row}</a>` : `<div class="row">${row}</div>`}</li>`; }).join("");
  const items = [...list.children];
  const paint = () => {
    let n = 0;
    items.forEach((li, i) => { const ok = (area === "All" || P[i][4] === area) && (!tool || P[i][5].split(" ").includes(tool)); li.hidden = !ok; n += ok; });
    fa.innerHTML = areas.map(a => `<button type="button" aria-pressed="${a === area}">${a}</button>`).join("");
    ft.innerHTML = tools.map(a => `<button type="button" aria-pressed="${a === tool}">${a}</button>`).join("");
    status.textContent = n ? `Showing ${n} of ${P.length}${tool ? `, using ${tool}` : ""}.` : `No ${area.toLowerCase()} project uses ${tool}. Choose another tool or area.`;
  };
  const change = (box, name) => { const go = () => { paint(); [...box.children].find(b => b.textContent === name)?.focus({ preventScroll: true }); };
    document.startViewTransition && !calm ? document.startViewTransition(go) : go(); };
  fa.addEventListener("click", e => { const b = e.target.closest("button"); if (b) { area = b.textContent; change(fa, area); } });
  ft.addEventListener("click", e => { const b = e.target.closest("button"); if (b) { tool = tool === b.textContent ? null : b.textContent; change(ft, b.textContent); } });
  paint();
})();

/* ---------------------------------------------------------------- theme, spreading from the button */
(() => {
  const root = document.documentElement, b = $("#theme");
  const label = () => b.setAttribute("aria-label", `Switch to ${root.dataset.theme === "dark" ? "light" : "dark"} theme`);
  label();
  b.addEventListener("click", () => {
    const r = b.getBoundingClientRect();
    root.style.setProperty("--tx", r.x + r.width / 2 + "px"); root.style.setProperty("--ty", r.y + r.height / 2 + "px");
    const go = () => { root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark"; try { localStorage.theme = root.dataset.theme; } catch { } label(); dispatchEvent(new Event("themechange")); };
    if (!document.startViewTransition || calm) return go();
    root.classList.add("theming");
    document.startViewTransition(go).finished.finally(() => root.classList.remove("theming"));
  });
})();

/* ---------------------------------------------------------------- descent line in the page margin, drawn by scrolling */
(() => {
  const svg = $("#trail"), [bed, line] = svg.querySelectorAll("path"), dot = $("circle", svg), hero = $("#top");
  let len = 0, top = 0, span = 1, mid = 45;
  const lay = () => {
    top = hero.offsetHeight; const h = document.documentElement.scrollHeight - top - 260; span = h;
    svg.style.height = document.documentElement.scrollHeight + "px";
    const gap = $(".about .wrap").getBoundingClientRect().left, n = Math.max(6, Math.round(h / 420)), s = h / n, swing = Math.min(26, gap / 2 - 6);
    mid = Math.min(45, gap / 2); let d = `M${mid} ${top}`;
    for (let i = 0; i < n; i++) { const y = top + i * s, w = swing * Math.exp(-i / n * 1.2) * (i % 2 ? -1.3 : 1.3); d += ` C${mid + w} ${y + s * .3} ${mid + w} ${y + s * .7} ${mid} ${y + s}`; }
    bed.setAttribute("d", d); line.setAttribute("d", d); len = line.getTotalLength(); line.style.strokeDasharray = len; move();
  };
  const move = () => {
    if (!len) return;
    const p = Math.min(1, Math.max(0, (scrollY + innerHeight * .55 - top) / span)), at = line.getPointAtLength(len * p);
    line.style.strokeDashoffset = len * (1 - p); dot.setAttribute("cx", at.x); dot.setAttribute("cy", at.y); dot.style.opacity = p ? 1 : 0;
  };
  addEventListener("scroll", move, { passive: true });
  new ResizeObserver(lay).observe(document.body);
})();

/* ---------------------------------------------------------------- contour rings around the portrait */
(() => {
  const cv = $("#rings"), ctx = cv.getContext("2d"); let on = false, px = 0, py = 0, tx = 0, ty = 0, S = 0;
  const size = () => { const d = Math.min(2, devicePixelRatio || 1); S = cv.clientWidth; cv.width = cv.height = S * d; ctx.setTransform(d, 0, 0, d, 0, 0); };
  const draw = t => {
    ctx.clearRect(0, 0, S, S); const c = S / 2, base = S / 3;
    px += (tx - px) * .06; py += (ty - py) * .06; ctx.strokeStyle = css("--link");
    for (let k = 1; k <= 7; k++) {
      ctx.beginPath();
      for (let i = 0; i <= 120; i++) {
        const a = i / 120 * Math.PI * 2, pull = Math.max(0, Math.cos(a) * px + Math.sin(a) * py);
        const r = base + k * S * .0118 * (1 + .5 * Math.sin(a * 3 + t * .0004) + .35 * Math.sin(a * 2 - t * .0003) + pull * .9);
        const x = c + Math.cos(a) * r, y = c + Math.sin(a) * r; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.globalAlpha = .75 - k * .09; ctx.lineWidth = 1.2; ctx.stroke();
    }
    if (on && !calm) requestAnimationFrame(draw);
  };
  size(); draw(0); addEventListener("resize", () => { size(); draw(performance.now()); }); addEventListener("themechange", () => draw(performance.now()));
  $("#about").addEventListener("pointermove", e => { const r = cv.getBoundingClientRect(); tx = Math.max(-1, Math.min(1, (e.clientX - r.x - r.width / 2) / r.width)); ty = Math.max(-1, Math.min(1, (e.clientY - r.y - r.height / 2) / r.height)); });
  new IntersectionObserver(([e]) => { const was = on; on = e.isIntersecting; if (on && !was && !calm) requestAnimationFrame(draw); }).observe(cv);
})();

/* ---------------------------------------------------------------- which projects use a skill */
(() => {
  const N = {"Y": ["Automated trading platform", null], "R": ["RAG Docs Assistant", "rag-docs-assistant"], "F": ["Fraud Detection", "fraud-detection-mlflow"], "H": ["Hairify", "hairify"], "S": ["SaveFlight", "saveflight-secure-airport-platform"], "O": ["Hotel cancellations", "hotel-cancellation-prediction"], "N": ["Named entity recognition", "ner-bilstm-skipgram"], "C": ["Used car prices", "used-car-price-prediction"], "I": ["Insurance fraud", "insurance-claim-fraud-detection"], "P": ["Smart Study Planner", "smart-study-planner-nlp"], "W": ["Hairify web app", "hairify-web-app"], "L": ["Lightweight networks", "svhn-lightweight-cnn-benchmark"], "A": ["Credit risk audit", "credit-risk-signal-audit"], "B": ["Library robots", "multi-agent-robot-navigation"], "E": ["Satellite land cover", "eurosat-multispectral-classification"], "J": ["Java distributed systems", "java-rmi-distributed-systems"], "M": ["BMW market", "egypt-bmw-market-analysis"], "V": ["Global poverty", "world-bank-poverty-analysis"], "X": ["C++ search", "cpp-search-algorithms"], "D": ["Social distancing", "social-distancing-monitor-yolov8"], "K": ["Connect-6", "connect6-ai"], "T": ["Distributed bank", "distributed-banking-rmi"], "U": ["Online auction", "online-auction-system"], "Z": ["Prison database", "prison-management-database"]};
  const box = $(".skills"), out = $("#used"); let on = null;
  const show = b => {
    if (!b || b === on) return; on?.classList.remove("on"); on = b; b.classList.add("on");
    const all = [...b.dataset.in], name = b.textContent;
    out.innerHTML = `<b>${name[0].toUpperCase() + name.slice(1)}</b> in ` + all.map(k => N[k][1] ? `<a href="https://github.com/ZIADAYMAN81/${N[k][1]}">${N[k][0]}</a>` : N[k][0]).join(", ") + (name === "Python" ? " and more" : "");
    out.classList.add("on"); box.classList.add("pick");
    every.forEach(q => q.classList.toggle("rel", q !== b && all.some(k => q.dataset.in.includes(k))));
  };
  const every = [...box.querySelectorAll("button")], clear = () => { box.classList.remove("pick"); on?.classList.remove("on"); on = null; out.classList.remove("on"); };
  if (!calm) {
    box.classList.add("ready");
    for (const g of box.children) {
      [...g.querySelectorAll("li")].forEach((li, i) => { li.style.setProperty("--i", i); li.style.setProperty("--dx", (Math.random() - .5) * 90 + "px"); li.style.setProperty("--dy", (Math.random() - .3) * 60 + "px"); });
      watch(g, v => v && g.classList.add("in"), { rootMargin: "0px 0px -8% 0px" });
    }
  }
  const at = e => e.target.closest("button");
  box.addEventListener("pointerover", e => { if (e.pointerType === "mouse") show(at(e)); });
  box.addEventListener("focusin", e => show(at(e)));
  box.addEventListener("click", e => show(at(e)));
  addEventListener("pointerdown", e => { if (on && !box.contains(e.target) && !out.contains(e.target)) clear(); });
})();

/* ---------------------------------------------------------------- what I can do
   1,280 dots, rearranged for each step. The data is real: cars the price model never trained on with its own
   estimates, Hairify's official test results, and the guide's passages placed by the similarity of their embeddings. */
(() => {
  const sec = $("#cando"), cv = $("#stage"), ctx = cv.getContext("2d"), cap = $("#stageCap"), tip = $("#stageTip"), steps = [...sec.querySelectorAll(".step")];
  const N = 1280, MOVE = 1150, TAU = Math.PI * 2, finger = matchMedia("(hover: none)").matches;
  const says = ["1,280 real cars for sale, in no particular order.",
    "The same cars stacked by price, from $5,000 on the left to $125,000 on the right.",
    "Real price across, my model's estimate up. Blue dots are within 10% of the real price.",
    "996 test photos. Blue ones went to the right face shape, orange ones did not.",
    "1,280 passages from a guide, placed by meaning. A question lights up its five best matches.",
    `${finger ? "Tap" : "Click"} a seat to book it. The request goes to the server, then the database, and comes back.`];
  let seed = 9; const rnd = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const F = () => new Float32Array(N), mk = () => ({ x: F(), y: F(), r: F(), c: new Uint8Array(N), id: new Int16Array(N).fill(-1) });
  const cur = mk(), old = mk(), wait = F(), seats = [], TICKS = [5000, 10000, 25000, 50000, 100000];
  const LO = Math.log(5000), HI = Math.log(125000), scale = p => (Math.log(p) - LO) / (HI - LO), usd = n => "$" + n.toLocaleString("en");
  let D, docs, sets, W = 0, H = 0, u = 1, ox = 0, oy = 0, col = [], ink, line, paper, stage = 0, prev = 0, want = 0, t0 = -1e6, now = 0, on = false, running = false, trips = [], idle = 0, aim = null;
  const X = a => ox + a * u, Y = b => oy + b * u;

  /* where every dot goes in each step, on a 100 x 80 board */
  const build = () => {
    const raw = mk(), bars = mk(), fit = mk(), B = 34, bins = Array.from({ length: B }, () => []);
    D.cars.forEach(([, p, e], i) => {
      const far = Math.sqrt(-2 * Math.log(1 - rnd() * .985)), way = rnd() * TAU; raw.x[i] = 50 + far * Math.cos(way) * 16.5; raw.y[i] = 40 + far * Math.sin(way) * 13.2; raw.r[i] = .3 + rnd() * .3;
      bins[clamp(Math.floor(scale(p) * B), 0, B - 1)].push(i);
      fit.x[i] = 14 + 74 * scale(p); fit.y[i] = 74 - 72 * clamp(scale(e), -.02, 1.02); fit.r[i] = .46; fit.c[i] = Math.abs(e - p) / p <= .1 ? 0 : 1;
      raw.id[i] = bars.id[i] = fit.id[i] = i;
    });
    bins.forEach((b, k) => b.sort((p, q) => D.cars[p][1] - D.cars[q][1]).forEach((i, n) => { bars.x[i] = 4 + (k + .25 + .5 * (n % 2)) * 92 / B; bars.y[i] = 72 - (n >> 1) * 1.24; bars.r[i] = .5; }));

    const face = [], { rows } = D.faces;
    for (let j = 0; j < 5; j++) {                               // one block per predicted shape, right answers first
      const list = []; for (const i of [j, 0, 1, 2, 3, 4].filter((v, n) => !n || v !== j)) for (let n = 0; n < rows[i][j]; n++) list.push(i);
      list.forEach((i, n) => face.push({ x: 55 + Math.floor(n / 7) * 1.27, y: 6 + j * 15.2 + (n % 7) * 1.34, r: .5, c: i === j ? 0 : 1, id: i * 5 + j }));
    }
    const map = D.map.map(([a, b], i) => { const hit = D.hits.ids.includes(i); return { x: 3 + a * .094, y: 3 + b * .074, r: hit ? 1 : .44, c: hit ? 1 : i % 3 ? 2 : 0, id: i }; });

    const app = [], put = (x, y, c, r = .42, id = -1) => app.push({ x, y, c, r, id });
    const run = (a, b, c, d, k = 2) => { const n = Math.round(Math.hypot(c - a, d - b) / 1.05); for (let i = 0; i < n; i++) put(a + (c - a) * i / n, b + (d - b) * i / n, k); };
    const rect = (x, y, w, h) => { run(x, y, x + w, y); run(x + w, y, x + w, y + h); run(x + w, y + h, x, y + h); run(x, y + h, x, y); };
    const arc = (y, a0, a1, n) => { for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / n; put(78 + 14 * Math.cos(a), y + 3.6 * Math.sin(a), 2); } };
    rect(2, 9, 46, 62); run(2, 16, 48, 16); [4.6, 7, 9.4].forEach(x => put(x, 12.6, 2, .55));
    for (let k = 0; k < 48; k++) {
      const c = k % 6, x = 7 + c * 6.1 + (c > 2 ? 4 : 0), y = 21.5 + Math.floor(k / 6) * 6.1;
      seats.push({ x: x + .8, y: y + .8, state: rnd() < .3 ? 2 : 0 }); for (let q = 0; q < 4; q++) put(x + (q % 2) * 1.6, y + (q >> 1) * 1.6, 2, .72, k);
    }
    rect(64, 14, 28, 18); [18.6, 23, 27.4].forEach(y => { run(67.5, y, 83, y); put(88, y, 0, .7); });
    arc(47, 0, TAU, 66); [55, 63, 71].forEach(y => arc(y, 0, Math.PI, 38)); run(64, 47, 64, 71); run(92, 47, 92, 71);
    for (let k = 0; k < 108; k++) { const x = 66.5 + (k % 18) * 1.35, b = Math.floor(k / 36); put(x, 47 + b * 8 + 3.6 * Math.sqrt(1 - ((x - 78) / 14) ** 2) + 2.4 + Math.floor(k % 36 / 18) * 2, 0); }

    const key = (x, y) => x + y * .35;                          // dots keep their place in line, so the streams don't cross
    const arrange = (from, to) => {
      while (to.length < N) to.push({ x: rnd() * 100, y: rnd() * 80, r: 0, c: 2, id: -1 });
      const s = mk(), order = [...Array(N).keys()].sort((a, b) => key(from.x[a], from.y[a]) - key(from.x[b], from.y[b]));
      to.sort((a, b) => key(a.x, a.y) - key(b.x, b.y)).forEach((t, n) => { const i = order[n]; s.x[i] = t.x; s.y[i] = t.y; s.r[i] = t.r; s.c[i] = t.c; s.id[i] = t.id; });
      return s;
    };
    const s3 = arrange(fit, face), s4 = arrange(s3, map); sets = [raw, bars, fit, s3, s4, arrange(s4, app)];
    for (const k of ["x", "y", "r", "c"]) { cur[k].set(raw[k]); old[k].set(raw[k]); }
  };

  const text = (str, x, y, a, align = "center") => { ctx.globalAlpha = a; ctx.fillStyle = ink; ctx.textAlign = align; ctx.font = `400 ${clamp(u * 2.15, 11, 14.5)}px Geologica, sans-serif`; ctx.fillText(str, X(x), Y(y)); };
  const rule = (pts, a, dash) => { ctx.globalAlpha = a; ctx.strokeStyle = line; ctx.lineWidth = 1.3; ctx.setLineDash(dash || []); ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(X(x), Y(y)) : ctx.moveTo(X(x), Y(y))); ctx.stroke(); ctx.setLineDash([]); };
  const disc = (x, y, r, a, c) => { ctx.globalAlpha = a; ctx.fillStyle = c; ctx.beginPath(); ctx.arc(X(x), Y(y), r * u, 0, TAU); ctx.fill(); };
  const ring = (x, y, r, a, c) => { ctx.globalAlpha = a; ctx.strokeStyle = c; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(X(x), Y(y), r * u, 0, TAU); ctx.stroke(); };

  const net = [[7, 7], [21, 9], [35, 7]].map(([x, n]) => Array.from({ length: n }, (_, i) => [x, 9 + i * 62 / (n - 1)])).concat([[0, 1, 2, 3, 4].map(j => [49, 10 + j * 15.2])]);
  const under = {
    1: a => { rule([[4, 73.4], [96, 73.4]], a); TICKS.forEach(p => text("$" + p / 1000 + "k", 4 + 92 * scale(p), 77.4, a, p === 5000 ? "left" : "center")); },
    2: a => {
      rule([[12.6, 2], [12.6, 75.4], [90, 75.4]], a); rule([[14, 74], [88, 2]], a, [5, 6]);
      TICKS.forEach(p => { text("$" + p / 1000 + "k", 14 + 74 * scale(p), 79, a); text("$" + p / 1000 + "k", 11.4, 74.7 - 72 * scale(p), a, "right"); });
    },
    3: a => {
      ctx.globalAlpha = a * .55; ctx.strokeStyle = line; ctx.lineWidth = .8; ctx.beginPath();
      for (let l = 0; l < 3; l++) for (const p of net[l]) for (const q of net[l + 1]) { ctx.moveTo(X(p[0]), Y(p[1])); ctx.lineTo(X(q[0]), Y(q[1])); }
      ctx.stroke();
      if (!calm) for (let k = 0; k < 26; k++) {                 // signals running through the layers
        const q = now / 1900 + k * .137, turn = Math.floor(q), z = (q - turn) * 3, l = Math.floor(z), pick = n => net[n][(turn * 7 + k * 5 + n * 3) % net[n].length], p = pick(l), t = pick(l + 1), e = z - l;
        disc(p[0] + (t[0] - p[0]) * e, p[1] + (t[1] - p[1]) * e, .55, a * Math.min(1, (q - turn) * 8, (1 - q + turn) * 8), col[0]);
      }
      net.flat().forEach(([x, y]) => { disc(x, y, 1, a, paper); ring(x, y, 1, a, col[2]); });
    },
    5: a => { const d = calm ? 0 : now * .02; ctx.lineDashOffset = -d; rule([[48, 23], [64, 23]], a, [4, 5]); rule([[78, 32], [78, 43.4]], a, [4, 5]); ctx.lineDashOffset = 0; },
  };
  const over = {
    3: a => D.faces.labels.forEach((l, j) => text(l, 54.5, 4.6 + j * 15.2, a, "left")),
    4: a => {
      ctx.font = `500 ${clamp(u * 2.15, 11, 14.5)}px Geologica, sans-serif`; const w = ctx.measureText(D.hits.q).width / u + 4, x = 98 - w, y = 27;
      sets[4].id.forEach((id, i) => {
        const n = D.hits.ids.indexOf(id); if (n < 0) return; const e = calm ? 1 : 1 - (1 - clamp((now - t0 - MOVE - n * 140) / 600)) ** 3;
        ctx.globalAlpha = a * .85; ctx.strokeStyle = col[1]; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(X(x + 1), Y(y)); ctx.lineTo(X(x + 1 + (cur.x[i] - x - 1) * e), Y(y + (cur.y[i] - y) * e)); ctx.stroke();
        if (e === 1) ring(cur.x[i], cur.y[i], calm ? 1.8 : 1 + (now / 1500 + n * .2) % 1 * 2.4, a * (calm ? .7 : 1 - (now / 1500 + n * .2) % 1), col[1]);
      });
      ctx.globalAlpha = a; ctx.fillStyle = col[1]; ctx.beginPath(); ctx.roundRect(X(x), Y(y - 2.6), w * u, 5.2 * u, 1.2 * u); ctx.fill();
      ctx.fillStyle = "#0b1a36"; ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.fillText(D.hits.q, X(x + 2), Y(y) + 1); ctx.textBaseline = "alphabetic";
    },
    5: a => {
      text("React", 2, 6.8, a, "left"); text("FastAPI", 64, 11.8, a, "left"); text("PostgreSQL", 78, 78.6, a);
      trips = trips.filter(({ s, t }) => {
        const OUT = 1050, q = now - t, path = [[s.x, s.y], [48, 23], [64, 23], [78, 23], [78, 48]], back = q > OUT + 260; if (q > 2 * OUT + 260) { s.state = 2; return false; }
        let z = clamp(back ? 1 - (q - OUT - 260) / OUT : q / OUT) * 4, l = Math.min(3, Math.floor(z)); z -= l; const [p, n] = [path[l], path[l + 1]], x = p[0] + (n[0] - p[0]) * z, y = p[1] + (n[1] - p[1]) * z, c = col[back ? 0 : 1];
        disc(x, y, 2.6, a * .22, c); disc(x, y, 1.15, a, c); if (q > OUT && q < OUT + 500) ring(78, 48, 1 + (q - OUT) / 60, a * (1 - (q - OUT) / 500), col[1]);
        return true;
      });
      if (aim) ring(aim.x, aim.y, 2.3, a, col[1]);
      if (!calm && a === 1 && !trips.length && now > idle) {     // book one now and then, so the round trip is seen without clicking
        const free = seats.filter(s => !s.state); if (free.length < 9) seats.forEach(s => { s.state = Math.random() < .3 ? 2 : 0; }); else book(free[Math.floor(Math.random() * free.length)]);
        idle = now + 3600;
      }
    },
  };
  const book = s => { if (s.state) return; s.state = calm ? 2 : 1; if (!calm) trips.push({ s, t: now }); };

  const paint = t => {
    now = t; const s = sets[stage], drift = calm || (stage && stage !== 4) ? 0 : .16, tone = [2, 1, 0];
    for (let i = 0; i < N; i++) {
      const p = calm ? 1 : clamp((t - t0 - wait[i]) / MOVE), e = p < .5 ? 4 * p * p * p : 1 - (2 - 2 * p) ** 3 / 2, dx = s.x[i] - old.x[i], dy = s.y[i] - old.y[i], arc = Math.sin(Math.PI * e) * .16;
      cur.x[i] = old.x[i] + dx * e - dy * arc + (drift && Math.sin(t * .0011 + i * 1.7) * drift); cur.y[i] = old.y[i] + dy * e + dx * arc + (drift && Math.cos(t * .0009 + i * 2.3) * drift);
      cur.r[i] = old.r[i] + (s.r[i] - old.r[i]) * e; cur.c[i] = p < .5 ? old.c[i] : stage === 5 && s.id[i] >= 0 ? tone[seats[s.id[i]].state] : s.c[i];
    }
    ctx.clearRect(0, 0, W, H); const a = calm ? 1 : clamp((t - t0 - MOVE * .75) / 500), gone = calm ? 0 : 1 - (t - t0) / 260;
    if (gone > 0) under[prev]?.(gone); if (a) under[stage]?.(a); ctx.globalAlpha = 1;
    for (const c of [2, 0, 1]) {
      ctx.fillStyle = col[c]; ctx.beginPath();
      for (let i = 0; i < N; i++) if (cur.c[i] === c && cur.r[i] > .03) { const x = X(cur.x[i]), y = Y(cur.y[i]), r = cur.r[i] * u; ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); }
      ctx.fill();
    }
    if (a) over[stage]?.(a); if (aim && stage < 5) ring(aim.x, aim.y, 1.5, 1, ink); ctx.globalAlpha = 1;
  };
  const frame = t => { if (!on) { running = false; return; } paint(t); requestAnimationFrame(frame); };
  const play = () => { if (sets && on && !running) { if (calm) return paint(performance.now()); running = true; requestAnimationFrame(frame); } };
  const size = () => {
    const d = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0);
    u = Math.min(W / 100, H / 81); ox = (W - 100 * u) / 2; oy = (H - 81 * u) / 2; col = ["--dot", "--dot-hot", "--dot-low"].map(css); ink = css("--muted"); line = css("--line"); paper = css("--bg"); if (sets) paint(performance.now());
  };
  const go = k => {
    want = k; steps.forEach((s, i) => s.classList.toggle("on", i === Math.max(0, k - 1))); if (!sets || k === stage) return;
    for (const a of ["x", "y", "r", "c"]) old[a].set(cur[a]);     // leave from wherever each dot is right now
    prev = stage; stage = k; t0 = performance.now(); idle = t0 + MOVE + 1500; trips = []; aim = null; tip.hidden = true; cv.style.cursor = "";
    seats.forEach(s => { if (s.state === 1) s.state = 0; }); for (let i = 0; i < N; i++) wait[i] = sets[k].x[i] * 3.2 + rnd() * 160;
    cap.textContent = says[k]; if (!calm) cap.animate([{ opacity: 0, translate: "0 .5rem" }, { opacity: 1, translate: "0 0" }], { duration: 600, easing: "ease-out" });
    if (k === 4) guide().then(g => { docs = g.docs; }, () => {}); if (calm) paint(t0);
  };

  /* pointing at a dot says which car, face or passage it is */
  const tell = id => {
    if (id < 0) return ""; if (stage < 3) { const [n, p, e] = D.cars[id]; return stage < 2 ? `${n}\n${usd(p)}` : `${n}\nReal ${usd(p)}, estimate ${usd(e)}`; }
    if (stage === 3) { const L = D.faces.labels, i = Math.floor(id / 5), j = id % 5; return i === j ? `${L[i]} face, sorted correctly` : `${L[i]} face, mistaken for ${L[j]}`; }
    return docs ? docs[id][1] : "";
  };
  const point = e => {
    if (!sets) return; const b = cv.getBoundingClientRect(), x = (e.clientX - b.x - ox) / u, y = (e.clientY - b.y - oy) / u; aim = null; tip.hidden = true; cv.style.cursor = "";
    if (stage === 5) { aim = seats.find(s => !s.state && Math.hypot(s.x - x, s.y - y) < 2.9) || null; if (aim) cv.style.cursor = "pointer"; }
    else if (performance.now() - t0 > MOVE + 500) {
      let best = finger ? 9 : 2.6, i = -1; for (let k = 0; k < N; k++) if (cur.r[k] > .1) { const q = (cur.x[k] - x) ** 2 + (cur.y[k] - y) ** 2; if (q < best) { best = q; i = k; } }
      const t = i < 0 ? "" : tell(sets[stage].id[i]);
      if (t) { aim = { x: cur.x[i], y: cur.y[i] }; tip.textContent = t; tip.hidden = false; const w = tip.offsetWidth / 2; tip.style.left = clamp(X(aim.x), w, W - w) + "px"; tip.style.top = cv.offsetTop + Math.max(tip.offsetHeight, Y(aim.y) - 12) + "px"; }
    }
    if (calm) paint(performance.now());
  };
  cv.addEventListener("pointermove", point);
  cv.addEventListener("pointerdown", e => { point(e); if (stage === 5 && aim) { book(aim); aim = null; idle = performance.now() + 6000; if (calm) paint(performance.now()); } });
  cv.addEventListener("pointerleave", () => { aim = null; tip.hidden = true; if (calm && sets) paint(performance.now()); });

  const line_ = matchMedia("(max-width: 820px)").matches ? "-72% 0px -27% 0px" : "-49% 0px -49% 0px";
  steps.forEach((s, i) => watch(s, v => { if (v) go(i + 1); else if (!i && s.getBoundingClientRect().top > innerHeight * .4) go(0); }, { rootMargin: line_ }));
  watch(cv, v => { on = v; play(); }, { rootMargin: "80px" });
  watch(sec, v => { if (v && !D) dots().then(d => { if (D) return; D = d; build(); size(); sec.classList.add("live"); const k = want; want = 0; if (k) go(k); else steps[0].classList.add("on"); play(); }, () => sec.classList.add("plain")); }, { rootMargin: "900px 0px" });
  addEventListener("resize", () => sets && size()); addEventListener("themechange", () => sets && size());
})();

/* ---------------------------------------------------------------- the landscape returns at the end of the page, with the point resting at its minimum */
(() => {
  const cv = $("#end"), foot = $("#contact"), ctx = cv.getContext("2d"); let W, H, on = false, rise = 0, u0 = .56, v0 = .62;
  const size = () => { const d = Math.min(2, devicePixelRatio || 1); W = foot.clientWidth; H = foot.clientHeight; cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0); };
  const draw = now => {
    const t = now * .00016, small = W < 820, rows = small ? 22 : 34, cols = small ? 54 : 110, r = foot.getBoundingClientRect(), to = calm ? 1 : clamp((innerHeight - r.top) / Math.min(r.height, innerHeight) * 1.3 - .3);
    rise += (to - rise) * (calm ? 1 : .07);
    const at = (u, v) => { const d = v ** 1.5, s = .62 + .75 * d; return [W * (small ? .5 : .7) + (u - .5) * W * (small ? 1.7 : 1.05) * s, H * ((small ? .14 : .34) + .74 * d) - hills(u, v, t) * rise * H * .2 * s]; };
    ctx.clearRect(0, 0, W, H); const g = ctx.createLinearGradient(small ? 0 : W * .3, 0, W, 0); g.addColorStop(0, "rgba(79,140,255,0)"); g.addColorStop(.5, "#4f8cff"); g.addColorStop(1, "#8fdcff"); ctx.strokeStyle = g;
    for (let j = 0; j < rows; j++) { const v = j / (rows - 1), d = v ** 1.5; ctx.beginPath(); for (let i = 0; i <= cols; i++) { const p = at(i / cols, v); i ? ctx.lineTo(...p) : ctx.moveTo(...p); } ctx.lineWidth = .7 + .7 * d; ctx.globalAlpha = (small ? .3 : .6) * (.25 + .6 * d); ctx.stroke(); }
    for (let k = 0; k < 4; k++) { const e = .004; u0 = clamp(u0 - .0016 * (hills(u0 + e, v0, t) - hills(u0 - e, v0, t)) / (2 * e), .4, .7); v0 = clamp(v0 - .0016 * (hills(u0, v0 + e, t) - hills(u0, v0 - e, t)) / (2 * e), .4, .8); }
    const [x, y] = at(u0, v0), w = calm ? .4 : now / 2200 % 1; ctx.fillStyle = ctx.strokeStyle = "#ffb43d"; ctx.globalAlpha = rise; ctx.beginPath(); ctx.arc(x, y, 6.5, 0, 7); ctx.fill(); ctx.globalAlpha = rise * (1 - w); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(x, y, 7 + w * 24, 0, 7); ctx.stroke(); ctx.globalAlpha = 1;
    if (on && !calm) requestAnimationFrame(draw);
  };
  size(); addEventListener("resize", () => { size(); if (calm) draw(0); });
  watch(foot, v => { const was = on; on = v; if (on && !was) { size(); calm ? draw(0) : requestAnimationFrame(draw); } });
})();

/* ---------------------------------------------------------------- menu: slides away going down, returns going up, marks the current section */
(() => {
  const nav = $(".nav"), hero = $("#top"), parts = [["#about"], ["#try"], ["#projects"], ["#background"], ["#contact"]].map(([h]) => [$(h), $(`.nav-links a[href="${h}"]`)]); let last = -99;
  const move = () => {
    const y = scrollY, d = y - last; if (Math.abs(d) < 5) return; last = y; const past = y > hero.offsetHeight - 90;
    nav.classList.toggle("solid", past); nav.classList.toggle("away", past && d > 0);
    const here = parts.filter(([s]) => s.getBoundingClientRect().top < innerHeight * .45).pop(); parts.forEach(p => p === here ? p[1].setAttribute("aria-current", "true") : p[1].removeAttribute("aria-current"));
  };
  addEventListener("scroll", move, { passive: true }); move();
})();
