(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var cfg = window.SITE_CONFIG || {};
  var SONGS = window.SONGS || [], FILMS = window.FILMS || [];
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function norm(s) { return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’'`´\-]/g, " ").replace(/[^a-z0-9 ]/g, "").replace(/\s+/g, " ").trim(); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  /* ---------- storage / score ---------- */
  var S;
  try { S = JSON.parse(localStorage.getItem("esma_paris") || "{}"); } catch (e) { S = {}; }
  S.xp = S.xp || 0; S.streak = S.streak || 0; S.last = S.last || ""; S.known = S.known || {}; S.done = S.done || {};
  function save() { try { localStorage.setItem("esma_paris", JSON.stringify(S)); } catch (e) {} }
  (function streak() {
    var d = new Date().toISOString().slice(0, 10);
    if (S.last !== d) {
      var y = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
      S.streak = (S.last === y) ? S.streak + 1 : 1; S.last = d; save();
    }
  })();
  function paint() { $("#xp").textContent = S.xp; $("#streak").textContent = S.streak; }
  function toast(t) { var e = document.createElement("div"); e.className = "toast"; e.textContent = t; document.body.appendChild(e); setTimeout(function () { e.remove(); }, 1600); }
  function addXP(n, why) { S.xp += n; save(); paint(); if (why) toast("+" + n + " XP · " + why); }
  paint();

  /* ---------- contact links ---------- */
  var wa = $("#ct-wa");
  if (cfg.whatsapp) { wa.href = "https://wa.me/" + cfg.whatsapp + "?text=" + encodeURIComponent("Merhaba Esma, ücretsiz deneme dersi almak istiyorum."); wa.hidden = false; }
  if (cfg.instagram) $("#ct-ig").href = "https://ig.me/m/" + cfg.instagram;
  $("#year").textContent = new Date().getFullYear();

  /* ---------- street walk ---------- */
  var walk = $("#sokak"), track = $("#track"), bar = $("#walkbar"), intro = $(".walk__intro");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function onScroll() {
    if (reduce) return;
    var r = walk.getBoundingClientRect(), total = walk.offsetHeight - innerHeight;
    var p = Math.min(1, Math.max(0, -r.top / total));
    var max = track.scrollWidth - innerWidth * 1.15;
    track.style.transform = "translate3d(" + (-p * max) + "px,0,0)";
    bar.style.width = (p * 100) + "%";
    var f = Math.max(0, 1 - p * 9);
    intro.style.opacity = f; intro.style.transform = "translateY(" + (-(1 - f) * 40) + "px)";
  }
  addEventListener("scroll", onScroll, { passive: true }); addEventListener("resize", onScroll); onScroll();

  /* ---------- reveal ---------- */
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }); }, { threshold: .12 });
    $$(".room .wrap > *").forEach(function (el) { el.classList.add("reveal"); io.observe(el); });
  }

  /* ---------- iTunes lookup (artwork + 30s preview) ---------- */
  var cache; try { cache = JSON.parse(localStorage.getItem("esma_itunes") || "{}"); } catch (e) { cache = {}; }
  function lookup(s) {
    if (cache[s.id]) return Promise.resolve(cache[s.id]);
    var u = "https://itunes.apple.com/search?media=music&entity=song&limit=5&country=fr&term=" + encodeURIComponent(s.q);
    return fetch(u).then(function (r) { return r.json(); }).then(function (j) {
      var key = norm(s.song).split(" ")[0], hit = null;
      (j.results || []).forEach(function (t) { if (!hit && t.previewUrl && norm(t.trackName).indexOf(key) > -1) hit = t; });
      hit = hit || (j.results || []).filter(function (t) { return t.previewUrl; })[0];
      var d = hit ? { art: hit.artworkUrl100.replace("100x100", "400x400"), prev: hit.previewUrl, apple: hit.trackViewUrl } : { none: 1 };
      cache[s.id] = d; try { localStorage.setItem("esma_itunes", JSON.stringify(cache)); } catch (e) {}
      return d;
    }).catch(function () { return { none: 1 }; });
  }

  /* ---------- crate ---------- */
  var crate = $("#crate"), era = "Hepsi", q = "";
  var eras = ["Hepsi"].concat(SONGS.map(function (s) { return s.era; }).filter(function (v, i, a) { return a.indexOf(v) === i; }));
  $("#count").textContent = SONGS.length;
  $("#chips").innerHTML = eras.map(function (e) { return '<button class="chip' + (e === era ? " on" : "") + '" data-era="' + e + '">' + e + "</button>"; }).join("");
  $("#chips").addEventListener("click", function (e) {
    var b = e.target.closest(".chip"); if (!b) return; era = b.dataset.era;
    $$(".chip").forEach(function (c) { c.classList.toggle("on", c === b); }); renderCrate();
  });
  $("#search").addEventListener("input", function (e) { q = norm(e.target.value); renderCrate(); });
  function renderCrate() {
    var list = SONGS.filter(function (s) { return (era === "Hepsi" || s.era === era) && (!q || norm(s.name + " " + s.song).indexOf(q) > -1); });
    crate.innerHTML = list.length ? list.map(function (s) {
      return '<button class="disc" data-id="' + s.id + '" aria-label="' + esc(s.name) + '"><span class="lv">' + s.level + "</span>" + (S.done[s.id] ? '<span class="done">✅</span>' : "") +
        '<span class="sleeve"><em>' + esc(s.name.charAt(0)) + '</em><img alt="" hidden></span><b>' + esc(s.name) + "</b><small>" + esc(s.song) + "</small></button>";
    }).join("") : '<p style="grid-column:1/-1">Bu aramada plak yok. 🎶</p>';
    list.forEach(function (s) {
      lookup(s).then(function (d) {
        var el = crate.querySelector('[data-id="' + s.id + '"] img'); if (!el || !d.art) return;
        el.src = d.art; el.hidden = false; el.previousElementSibling.hidden = true;
      });
    });
  }
  crate.addEventListener("click", function (e) {
    var d = e.target.closest(".disc"); if (!d) return;
    var s = SONGS.filter(function (x) { return x.id === d.dataset.id; })[0];
    lookup(s).then(function (info) { openStudy({ id: s.id, kind: "song", title: s.name, sub: s.era + " · " + s.level, song: s.song, words: s.words, info: info, q: s.q }); });
  });
  renderCrate();

  /* ---------- films ---------- */
  $("#films").innerHTML = FILMS.map(function (f) {
    return '<article class="film"><small>' + f.year + " · " + f.level + "</small><h3>" + esc(f.title) + "</h3><p>" + esc(f.desc) + '</p><div class="row"><button class="btn btn--gold" data-film="' + f.id + '">🎬 Kelimeler &amp; test</button>' +
      '<a class="btn" target="_blank" rel="noopener" href="https://www.youtube.com/results?search_query=' + encodeURIComponent(f.q) + '">▶ Fragman</a></div></article>';
  }).join("");
  $("#films").addEventListener("click", function (e) {
    var b = e.target.closest("[data-film]"); if (!b) return;
    var f = FILMS.filter(function (x) { return x.id === b.dataset.film; })[0];
    openStudy({ id: "film-" + f.id, kind: "film", title: f.title, sub: "Film · " + f.year + " · " + f.level, song: f.desc, words: f.words, info: { none: 1 }, q: f.q });
  });
  $("#megaquiz").addEventListener("click", function () {
    var all = []; SONGS.forEach(function (s) { s.words.forEach(function (w) { all.push(w); }); });
    var seen = {}, uniq = all.filter(function (w) { if (seen[w[0]]) return false; seen[w[0]] = 1; return true; });
    openStudy({ id: "mega", kind: "mega", title: "Tüm dükkân testi", sub: "Karışık · " + SONGS.length + " şarkıcıdan", song: "Her plaktan rastgele kelimeler", words: shuffle(uniq).slice(0, 30), info: { none: 1 } });
  });

  /* ---------- modal ---------- */
  var modal = $("#modal"), pane = $("#pane"), audio = new Audio(), cur = null, tab = "cards";
  audio.preload = "none";
  var playBtn = $("#m-play"), vinyl = $("#m-vinyl");
  function setPlaying(on) { playBtn.textContent = on ? "❚❚" : "▶"; vinyl.classList.toggle("spin", on); }
  audio.addEventListener("timeupdate", function () {
    if (!audio.duration) return; $("#m-prog").style.width = (audio.currentTime / audio.duration * 100) + "%";
    var left = Math.max(0, Math.round(audio.duration - audio.currentTime)); $("#m-time").textContent = "0:" + (left < 10 ? "0" : "") + left;
  });
  audio.addEventListener("ended", function () { setPlaying(false); if (cur) { addXP(5, "şarkıyı dinledin"); } });
  playBtn.addEventListener("click", function () { if (audio.paused) { audio.play(); setPlaying(true); } else { audio.pause(); setPlaying(false); } });
  function speak(t) {
    if (!window.speechSynthesis) return; speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(t); u.lang = "fr-FR"; u.rate = .85; speechSynthesis.speak(u);
  }
  function openStudy(it) {
    cur = it; audio.pause(); setPlaying(false);
    $("#m-title").textContent = it.title; $("#m-sub").textContent = it.sub; $("#m-song").textContent = it.kind === "song" ? "“" + it.song + "”" : it.song;
    var hasAudio = it.info && it.info.prev;
    $("#m-player").hidden = !hasAudio; $("#m-prog").style.width = "0"; $("#m-time").textContent = "0:30";
    var art = $("#m-art"); if (it.info && it.info.art) { art.src = it.info.art; art.hidden = false; } else { art.hidden = true; }
    if (hasAudio) audio.src = it.info.prev;
    var links = "";
    if (it.kind === "song") {
      links += '<a class="sp" target="_blank" rel="noopener" href="https://open.spotify.com/search/' + encodeURIComponent(it.title + " " + it.song) + '">Spotify\'da aç</a>';
      links += '<a target="_blank" rel="noopener" href="https://www.youtube.com/results?search_query=' + encodeURIComponent(it.title + " " + it.song) + '">YouTube</a>';
      if (it.info && it.info.apple) links += '<a target="_blank" rel="noopener" href="' + it.info.apple + '">Apple Music</a>';
      links += '<a target="_blank" rel="noopener" href="https://www.google.com/search?q=' + encodeURIComponent(it.title + " " + it.song + " paroles") + '">Sözleri bul</a>';
    } else if (it.kind === "film") {
      links += '<a class="sp" style="background:var(--gold);color:#241a05" target="_blank" rel="noopener" href="https://www.youtube.com/results?search_query=' + encodeURIComponent(it.q) + '">▶ Fragmanı izle</a>';
    }
    $("#m-links").innerHTML = links;
    modal.hidden = false; document.body.style.overflow = "hidden";
    setTab("cards");
    vinyl.style.animation = "none"; void vinyl.offsetWidth; vinyl.style.animation = "";
  }
  function closeStudy() { audio.pause(); setPlaying(false); modal.hidden = true; document.body.style.overflow = ""; renderCrate(); }
  modal.addEventListener("click", function (e) { if (e.target.closest("[data-close]")) closeStudy(); });
  addEventListener("keydown", function (e) { if (e.key === "Escape" && !modal.hidden) closeStudy(); });
  $("#tabs").addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) setTab(b.dataset.tab); });
  function setTab(t) {
    tab = t; $$("#tabs button").forEach(function (b) { b.classList.toggle("on", b.dataset.tab === t); });
    ({ cards: cards, quiz: quiz, match: match, listen: listen, type: typing })[t]();
  }
  function markDone() { if (cur && cur.kind !== "mega") { S.done[cur.id] = 1; save(); } }
  function pool() { var all = []; SONGS.forEach(function (s) { s.words.forEach(function (w) { all.push(w); }); }); return all; }

  /* flashcards */
  function cards() {
    var deck = cur.words.slice(), i = 0, known = S.known[cur.id] || (S.known[cur.id] = []), knownN = 0;
    function show() {
      if (i >= deck.length) { markDone(); addXP(10, "kartlar bitti"); pane.innerHTML = '<div class="result"><b>🎉</b><p>Kartları bitirdin! Şimdi testi dene.</p><div class="row"><button class="btn btn--gold" data-go="quiz">Teste geç</button><button class="btn" data-go="cards">Tekrar</button></div></div>'; return; }
      var w = deck[i];
      pane.innerHTML = '<div class="fc"><span class="cnt">' + (i + 1) + " / " + deck.length + '</span><button class="card" id="card" aria-label="Kartı çevir"><div><span class="f">' + esc(w[0]) + '<small>çevirmek için dokun</small></span><span class="b">' + esc(w[1]) + "</span></div></button>" +
        '<div class="row"><button class="speak" id="say">🔊 Dinle</button></div><div class="row"><button class="btn" id="again">🔁 Tekrar göster</button><button class="btn btn--gold" id="know">✓ Biliyorum</button></div></div>';
      $("#card").onclick = function () { this.classList.toggle("flip"); };
      $("#say").onclick = function () { speak(w[0].replace(/\(.*?\)/g, "")); };
      $("#know").onclick = function () { if (known.indexOf(w[0]) < 0) { known.push(w[0]); save(); } addXP(1); i++; show(); };
      $("#again").onclick = function () { deck.push(w); i++; show(); };
    }
    show();
  }
  pane.addEventListener("click", function (e) { var g = e.target.closest("[data-go]"); if (g) setTab(g.dataset.go); });

  /* quiz */
  function quiz() {
    var base = shuffle(cur.words).slice(0, 10), n = 0, score = 0, all = pool();
    function ask() {
      if (n >= base.length) {
        markDone(); var xp = score * 3; addXP(xp, "test bitti");
        pane.innerHTML = '<div class="result"><p>Sonucun</p><b>' + score + " / " + base.length + "</b><p>" + (score === base.length ? "Mükemmel! 🌟" : score >= base.length * .7 ? "Çok iyi! 👏" : "Kartlara bir daha bak, sonra tekrar dene.") + '</p><div class="row"><button class="btn btn--gold" data-go="quiz">Tekrar test</button><button class="btn" data-go="cards">Kartlar</button></div></div>'; return;
      }
      var w = base[n], toTr = n % 2 === 0, qs = toTr ? w[0] : w[1], ans = toTr ? w[1] : w[0], idx = toTr ? 1 : 0;
      var wrong = shuffle(cur.words.concat(all)).map(function (x) { return x[idx]; }).filter(function (x, i, a) { return x !== ans && a.indexOf(x) === i; }).slice(0, 3);
      var opts = shuffle(wrong.concat([ans]));
      pane.innerHTML = '<div class="q"><span class="cnt">Soru ' + (n + 1) + " / " + base.length + " · " + (toTr ? "Fransızca → Türkçe" : "Türkçe → Fransızca") + "</span><h4>" + esc(qs) + (toTr ? ' <button class="speak" id="say">🔊</button>' : "") + '</h4><div class="opts">' +
        opts.map(function (o) { return '<button class="opt">' + esc(o) + "</button>"; }).join("") + "</div></div>";
      var say = $("#say"); if (say) say.onclick = function () { speak(w[0]); };
      $$(".opt").forEach(function (b) {
        b.onclick = function () {
          var ok = b.textContent === ans; if (ok) score++;
          $$(".opt").forEach(function (x) { x.disabled = true; if (x.textContent === ans) x.classList.add("ok"); }); if (!ok) b.classList.add("no");
          setTimeout(function () { n++; ask(); }, 900);
        };
      });
    }
    ask();
  }

  /* match */
  function match() {
    var ws = shuffle(cur.words).slice(0, 6), tiles = [];
    ws.forEach(function (w, i) { tiles.push({ t: w[0], k: i }); tiles.push({ t: w[1], k: i }); });
    tiles = shuffle(tiles); var sel = null, left = ws.length, bad = 0;
    pane.innerHTML = '<p class="hint">Fransızca kelimeyi Türkçe karşılığıyla eşleştir.</p><div class="mg">' + tiles.map(function (t, i) { return '<button class="mt" data-i="' + i + '">' + esc(t.t) + "</button>"; }).join("") + "</div>";
    $$(".mt").forEach(function (b) {
      b.onclick = function () {
        if (b.classList.contains("gone")) return;
        if (!sel) { sel = b; b.classList.add("sel"); return; }
        if (sel === b) { b.classList.remove("sel"); sel = null; return; }
        var a = tiles[+sel.dataset.i], c = tiles[+b.dataset.i];
        if (a.k === c.k) { sel.classList.add("gone"); b.classList.add("gone"); left--; sel = null; if (!left) { markDone(); addXP(Math.max(4, 12 - bad * 2), "eşleştirme"); pane.innerHTML = '<div class="result"><b>🔗</b><p>Hepsini eşleştirdin! Hata: ' + bad + '</p><div class="row"><button class="btn btn--gold" data-go="match">Yeni set</button><button class="btn" data-go="listen">Dinle &amp; yaz</button></div></div>'; } }
        else { bad++; b.classList.add("bad"); sel.classList.add("bad"); var s2 = sel; sel = null; setTimeout(function () { b.classList.remove("bad", "sel"); s2.classList.remove("bad", "sel"); }, 450); }
      };
    });
  }

  /* typing helpers */
  function typeGame(mode) {
    var base = shuffle(cur.words).slice(0, 8), n = 0, score = 0;
    function ask() {
      if (n >= base.length) { markDone(); addXP(score * 3, mode === "listen" ? "dinleme" : "yazma"); pane.innerHTML = '<div class="result"><b>' + score + " / " + base.length + '</b><p>Tamamlandı!</p><div class="row"><button class="btn btn--gold" data-go="' + mode + '">Tekrar</button><button class="btn" data-go="quiz">Teste geç</button></div></div>'; return; }
      var w = base[n], clean = w[0].replace(/\(.*?\)/g, "").trim();
      pane.innerHTML = '<div class="ty"><span class="cnt">' + (n + 1) + " / " + base.length + "</span>" +
        (mode === "listen" ? '<h4>Duyduğunu yaz</h4><button class="btn btn--gold" id="say">🔊 Dinle</button><p class="hint">Anlamı: ' + esc(w[1]) + "</p>" : "<h4>" + esc(w[1]) + '</h4><p class="hint">Fransızcasını yaz</p>') +
        '<input id="ans" autocomplete="off" autocapitalize="off" spellcheck="false"><div class="fb" id="fb"></div><div class="row"><button class="btn btn--gold" id="chk">Kontrol et</button><button class="btn" id="skip">Geç</button></div></div>';
      var inp = $("#ans"); inp.focus();
      if (mode === "listen") { $("#say").onclick = function () { speak(clean); }; setTimeout(function () { speak(clean); }, 300); }
      var done = false;
      function next() { setTimeout(function () { n++; ask(); }, 1100); }
      function check() {
        if (done) return; done = true; var ok = norm(inp.value) === norm(clean), fb = $("#fb");
        if (ok) { score++; fb.className = "fb ok"; fb.textContent = "✓ Doğru!"; } else { fb.className = "fb no"; fb.textContent = "✗ Doğrusu: " + clean; }
        next();
      }
      $("#chk").onclick = check; inp.onkeydown = function (e) { if (e.key === "Enter") check(); };
      $("#skip").onclick = function () { if (done) return; done = true; var fb = $("#fb"); fb.className = "fb no"; fb.textContent = "Doğrusu: " + clean; next(); };
    }
    ask();
  }
  function listen() { if (!window.speechSynthesis) { pane.innerHTML = '<p>Tarayıcın sesli okumayı desteklemiyor. “Yaz” sekmesini dene.</p>'; return; } typeGame("listen"); }
  function typing() { typeGame("type"); }
})();
