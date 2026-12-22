"use strict";
const $ = (s, r = document) => r.querySelector(s);
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();

/* ---------------------------------------------------------------- landscape
   A loss surface z = f(u, v), drawn as ridge lines in simple perspective.
   Clicking runs gradient descent with momentum from that point. */
(() => {
  const cv = $("#land"), hero = $("#top"), ctx = cv.getContext("2d");
  const hint = $("#landHint"), read = $("#landRead");
  const g = (u, v, a, b, s) => Math.exp(-((u - a) ** 2 + (v - b) ** 2) / s);
  let time = 0;
  const f = (u, v) => {
    const t = time * .00016;
    return 1.15 * g(u, v, .30 + .03 * Math.sin(t), .50, .034)
      - .95 * g(u, v, .56, .62 + .04 * Math.cos(t * 1.3), .030)
      + .80 * g(u, v, .80, .40 + .03 * Math.sin(t * .9), .028)
      - .55 * g(u, v, .14, .74, .020)
      - .62 * g(u, v, .93, .80, .022)
      + .10 * Math.sin(7 * u + t) * Math.cos(6 * v - t * .7);
  };
  let W, H, dpr, rows, cols, amp = 1, rise = calm ? 1 : 0, tilt = 0, tiltTo = 0, narrow, walk = null, born = 0, running = false, visible = true, last = 0;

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
  const start = (u, v) => { walk = { pts: [[u, v]], vu: 0, vv: 0, n: 0, done: 0 }; if (calm) { while (!walk.done) { last = 1; step(); } draw(); } };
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
    if (rise < 1) { born += dt; const p = Math.min(1, born / 1800); rise = 1 - Math.pow(1 - p, 4) * Math.cos(p * 7); if (p === 1) rise = 1; }
    if (walk && !walk.done) { step(); if (!walk.done) step(); }
    draw(); requestAnimationFrame(frame);
  };
  const go = () => { if (!running && !calm) { running = true; last = performance.now(); requestAnimationFrame(frame); } };

  size(); draw();
  if (narrow) hint.textContent = "Tap the surface to start gradient descent.";
  addEventListener("resize", () => { size(); draw(); });
  hero.addEventListener("pointermove", e => { tiltTo = e.clientX / W - .5; });
  cv.addEventListener("click", e => {
    const r = cv.getBoundingClientRect(), at = pick(e.clientX - r.left, e.clientY - r.top);
    if (at) { start(...at); hint.textContent = narrow ? "Tap again to try another start." : "Click somewhere else to try another start."; }
  });
  addEventListener("scroll", () => {                    // scrolling away flattens the surface
    amp = Math.max(0, 1 - Math.max(0, scrollY) / (H * .75)); if (calm) draw();
  }, { passive: true });
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) go(); }).observe(hero);
  const first = () => { if (walk) return; rise === 1 ? start(.70, .47) : setTimeout(first, 200); };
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

(() => {
  const form = $("#searchForm"), q = $("#q"), status = $("#searchStatus"), list = $("#results");
  let docs, index, loading;
  const esc = s => s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const load = () => loading ||= fetch("data/passages.json").then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(d => {
    docs = d; index = new BM25.Index(d.map(x => x[0] + "\n" + x[3]));
  });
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
    try { await load(); } catch { loading = null; status.textContent = "The guide didn't load. Check your connection and search again."; return; }
    const t = performance.now(), hits = index.search(query), ms = performance.now() - t;
    const words = [...new Set(BM25.tokens(query))];
    if (!hits.length) { list.replaceChildren(); status.textContent = "No passage in the guide uses those words. Try a machine learning term such as “random forest”."; return; }
    status.textContent = `Searched ${docs.length.toLocaleString("en")} passages in ${Math.max(.1, ms).toFixed(1)} ms. The blue lines show how well each one matches.`;
    list.innerHTML = hits.map(([i]) => { const [, sec, url, text] = docs[i];
      return `<li><a href="https://scikit-learn.org/1.9/modules/${esc(url)}">${esc(sec)}</a><p>${snippet(text, words)}</p></li>`; }).join("");
    requestAnimationFrame(() => requestAnimationFrame(() => [...list.children].forEach((li, n) => li.style.setProperty("--s", hits[n][1] / hits[0][1]))));
  };
  form.addEventListener("submit", e => { e.preventDefault(); run(); });
  $("#samples").addEventListener("click", e => { if (e.target.matches("button")) { q.value = e.target.textContent; run(); } });
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); run(); } }, { rootMargin: "600px" }).observe($("#try"));
})();

/* ---------------------------------------------------------------- Hairify steps */
(() => {
  const box = $("#ladder"), lo = 60, hi = 82;
  const steps = [["Original project", 69.8], ["Face cropping fixed", 73.0], ["Retrained on fixed crops", 74.4], ["New learning-rate schedule", 78.6, 1], ["Stronger augmentation", 79.5]];
  box.innerHTML = steps.map(([n, v, big], i) => `<div class="rung${big ? " big" : ""}" style="--i:${i};--w:${v}%"><span>${n}</span><div class="rung-bar"><i></i><b>${v.toFixed(1)}%</b></div></div>`).join("");
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { box.classList.add("go"); o.disconnect(); } }, { threshold: .4 }).observe(box);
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
  $(".toggle").addEventListener("click", e => { const b = e.target.closest("button"); if (b) set(b.dataset.model === "on"); });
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

/* ---------------------------------------------------------------- project list */
(() => {
  const P = [
    ["RAG Docs Assistant", "Answers questions about scikit-learn and cites its sources. Right passage in the top five for 95% of 200 questions.", 2026, "rag-docs-assistant", "Generative AI and language", "Python Ollama FastAPI Docker NumPy"],
    ["Fraud Detection System", "Catches 87.6% of card fraud while flagging 4.8% of payments, with drift monitoring and a model registry.", 2026, "fraud-detection-mlflow", "Machine learning", "Python XGBoost scikit-learn MLflow FastAPI Docker Streamlit pandas"],
    ["Hairify", "Classifies face shape from a photo. 79.2% on the official test set, 19 ms per request on a processor.", 2026, "hairify", "Computer vision", "Python PyTorch FastAPI Docker OpenCV"],
    ["SaveFlight", "Secure airport platform with signed boarding passes, two-factor sign-in and 85 back-end tests.", 2026, "saveflight-secure-airport-platform", "Software", "Python JavaScript React FastAPI PostgreSQL Docker"],
    ["Hotel booking cancellations", "Predicts cancellations from 119,390 real bookings. 0.887 ROC-AUC when tested on the following year.", 2026, "hotel-cancellation-prediction", "Machine learning", "Python XGBoost scikit-learn pandas"],
    ["Named entity recognition", "Finds people, places and organisations in text. Word-shape features raised F1 from 0.69 to 0.78.", 2026, "ner-bilstm-skipgram", "Generative AI and language", "Python TensorFlow"],
    ["Used car prices", "Estimates prices from 413,083 listings with a 4.7% median error, half that of a price-guide baseline.", 2026, "used-car-price-prediction", "Machine learning", "Python XGBoost scikit-learn pandas"],
    ["Insurance claim fraud", "Reviewing the riskiest 20% of claims finds 47% of fraud, 2.3 times better than picking at random.", 2026, "insurance-claim-fraud-detection", "Machine learning", "Python XGBoost scikit-learn MLflow pandas"],
    ["Smart Study Planner", "A fine-tuned DistilBERT reads a student's mood (87.8%), then two LLaMA 3.3 agents plan the next session.", 2026, "smart-study-planner-nlp", "Generative AI and language", "Python PyTorch scikit-learn"],
    ["Hairify web app", "A playful, physics-driven interface over a neural network written from scratch in NumPy.", 2026, "hairify-web-app", "Software", "Python JavaScript Flask NumPy"],
    ["Lightweight image networks", "Compared nine small networks on house-number photos. The best reached 93.5%.", 2026, "svhn-lightweight-cnn-benchmark", "Computer vision", "Python PyTorch pandas"],
    ["Credit risk audit", "Proved with statistical tests that a 15,000-applicant dataset can't predict risk, instead of reporting a misleading accuracy.", 2025, "credit-risk-signal-audit", "Data", "Python scikit-learn pandas"],
    ["Library robots", "Four robots learn to find their way with reinforcement learning and share what they know.", 2025, "multi-agent-robot-navigation", "Machine learning", "Python TensorFlow"],
    ["Satellite land cover", "Labels 13-band satellite images at 98.7% accuracy with 370 times fewer parameters than the alternative.", 2025, "eurosat-multispectral-classification", "Computer vision", "Python PyTorch scikit-learn"],
    ["Java distributed systems", "Publish and subscribe events over Java RMI, and a product search spread across servers.", 2025, "java-rmi-distributed-systems", "Software", "Java"],
    ["Egypt's used BMW market", "Scraped 828 listings and measured depreciation at about 8.5% a year.", 2025, "egypt-bmw-market-analysis", "Data", "Python XGBoost scikit-learn pandas"],
    ["Global poverty analysis", "World Bank data for 217 countries from 1990 to 2024, with an interactive dashboard.", 2024, "world-bank-poverty-analysis", "Data", "Python scikit-learn pandas Streamlit"],
    ["Search algorithms in C++", "N-Queens and a game-tree solver without recursion, checked on all 2,053 reachable positions.", 2025, "cpp-search-algorithms", "Software", "C++"],
    ["Social distancing monitor", "Finds people in video and flags those standing too close, at about 12 frames a second on a laptop.", 2025, "social-distancing-monitor-yolov8", "Computer vision", "Python OpenCV"],
    ["Connect-6 opponent", "Plans whole two-stone turns. Won all 20 benchmark games against simpler players.", 2024, "connect6-ai", "Software", "Python NumPy"],
    ["Distributed bank", "Transfers between servers that never lose money, tested with 4,000 at once.", 2024, "distributed-banking-rmi", "Software", "Java"],
    ["Online auction system", "A desktop marketplace with bidding rules, balance holds and automatic settlement. 33 tests.", 2023, "online-auction-system", "Software", "Java"],
    ["Prison database", "A 22-table relational database with analytical queries.", 2022, "prison-management-database", "Data", "SQL"],
  ];
  P.sort((a, b) => b[2] - a[2]);
  const areas = ["All", "Generative AI and language", "Machine learning", "Computer vision", "Data", "Software"];
  const tools = ["Python", "PyTorch", "TensorFlow", "scikit-learn", "XGBoost", "pandas", "FastAPI", "Docker", "MLflow", "Java", "JavaScript", "C++", "SQL"];
  const list = $("#list"), fa = $("#filters"), ft = $("#toolFilters"), status = $("#listStatus");
  let area = "All", tool = null;
  list.innerHTML = P.map(([n, d, y, r], i) => `<li style="view-transition-name:p${i}"><a href="https://github.com/ZIADAYMAN81/${r}"><b>${n}</b><span>${d}</span><time datetime="${y}">${y}</time></a></li>`).join("");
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
  let len = 0, top = 0, span = 1;
  const lay = () => {
    top = hero.offsetHeight; const h = document.documentElement.scrollHeight - top - 260; span = h;
    svg.style.height = document.documentElement.scrollHeight + "px";
    let d = `M45 ${top}`; const n = Math.max(6, Math.round(h / 420)), s = h / n;
    for (let i = 0; i < n; i++) { const y = top + i * s, w = 26 * Math.exp(-i / n * 2.2) * (i % 2 ? -1 : 1); d += ` C${45 + w} ${y + s * .3} ${45 + w} ${y + s * .7} 45 ${y + s}`; }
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
  const N = {"R": ["RAG Docs Assistant", "rag-docs-assistant"], "F": ["Fraud Detection", "fraud-detection-mlflow"], "H": ["Hairify", "hairify"], "S": ["SaveFlight", "saveflight-secure-airport-platform"], "O": ["Hotel cancellations", "hotel-cancellation-prediction"], "N": ["Named entity recognition", "ner-bilstm-skipgram"], "C": ["Used car prices", "used-car-price-prediction"], "I": ["Insurance fraud", "insurance-claim-fraud-detection"], "P": ["Smart Study Planner", "smart-study-planner-nlp"], "W": ["Hairify web app", "hairify-web-app"], "L": ["Lightweight networks", "svhn-lightweight-cnn-benchmark"], "A": ["Credit risk audit", "credit-risk-signal-audit"], "B": ["Library robots", "multi-agent-robot-navigation"], "E": ["Satellite land cover", "eurosat-multispectral-classification"], "J": ["Java distributed systems", "java-rmi-distributed-systems"], "M": ["BMW market", "egypt-bmw-market-analysis"], "V": ["Global poverty", "world-bank-poverty-analysis"], "X": ["C++ search", "cpp-search-algorithms"], "D": ["Social distancing", "social-distancing-monitor-yolov8"], "K": ["Connect-6", "connect6-ai"], "T": ["Distributed bank", "distributed-banking-rmi"], "U": ["Online auction", "online-auction-system"], "Z": ["Prison database", "prison-management-database"]};
  const box = $(".skills"), out = $("#used"); let on = null;
  const show = b => {
    if (!b || b === on) return; on?.classList.remove("on"); on = b; b.classList.add("on");
    const all = [...b.dataset.in], name = b.textContent;
    out.innerHTML = `<b>${name[0].toUpperCase() + name.slice(1)}</b> in ` + all.map(k => `<a href="https://github.com/ZIADAYMAN81/${N[k][1]}">${N[k][0]}</a>`).join(", ") + (name === "Python" ? " and more" : "");
    out.classList.add("on");
  };
  const at = e => e.target.closest("button");
  box.addEventListener("pointerover", e => { if (e.pointerType === "mouse") show(at(e)); });
  box.addEventListener("focusin", e => show(at(e)));
  box.addEventListener("click", e => show(at(e)));
})();
