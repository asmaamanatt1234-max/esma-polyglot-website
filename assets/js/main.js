(() => {
  const CFG = window.SITE_CONFIG || {};
  const I18N = window.I18N || {};
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  /* ---------- Language ---------- */
  // Keep the Turkish text from the HTML as the "tr" dictionary.
  const tr = Object.assign({}, I18N.tr);
  $$("[data-i18n]").forEach(el => { tr[el.dataset.i18n] ??= el.textContent; });
  $$("[data-i18n-html]").forEach(el => { tr[el.dataset.i18nHtml] ??= el.innerHTML; });
  $$("[data-i18n-ph]").forEach(el => { tr[el.dataset.i18nPh] ??= el.placeholder; });
  tr["meta.title"] = document.title;
  tr["meta.desc"] = $('meta[name="description"]').content;
  I18N.tr = tr;

  let lang = "tr";
  const t = key => (I18N[lang] && I18N[lang][key]) ?? tr[key] ?? key;

  function setLang(next) {
    if (!I18N[next]) next = "tr";
    lang = next;
    document.documentElement.lang = next;
    $$("[data-i18n]").forEach(el => { el.textContent = t(el.dataset.i18n); });
    $$("[data-i18n-html]").forEach(el => { el.innerHTML = t(el.dataset.i18nHtml); });
    $$("[data-i18n-ph]").forEach(el => { el.placeholder = t(el.dataset.i18nPh); });
    document.title = t("meta.title");
    $('meta[name="description"]').content = t("meta.desc");
    $$(".lang button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.lang === next)));
    $("#f-hint").textContent = t(CFG.whatsapp ? "f.hintWa" : "f.hintIg");
    try { localStorage.setItem("lang", next); } catch (_) {}
  }

  $$(".lang button").forEach(b => b.addEventListener("click", () => setLang(b.dataset.lang)));
  const urlLang = new URLSearchParams(location.search).get("lang");
  let saved = null;
  try { saved = localStorage.getItem("lang"); } catch (_) {}
  setLang(urlLang || saved || "tr");

  /* ---------- Contact links from config ---------- */
  const ig = CFG.instagram || "esma_polyglot";
  const igDm = `https://ig.me/m/${ig}`;
  $$(".js-ig").forEach(a => {
    a.href = a.href.includes("ig.me") ? igDm : `https://instagram.com/${ig}`;
  });
  const wa = (CFG.whatsapp || "").replace(/\D/g, "");
  if (wa) {
    const btn = $("#ct-whatsapp");
    btn.href = `https://wa.me/${wa}`;
    btn.hidden = false;
  }
  if (CFG.calendar) {
    const cal = $("#ct-calendar");
    cal.href = CFG.calendar;
    cal.hidden = false;
  }

  /* ---------- Booking form ---------- */
  const toastEl = $("#toast");
  let toastTimer;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("is-on"), 4500);
  }

  async function copy(text) {
    try { await navigator.clipboard.writeText(text); return true; }
    catch (_) {
      const ta = Object.assign(document.createElement("textarea"), { value: text });
      ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      const ok = document.execCommand("copy");
      ta.remove();
      return ok;
    }
  }

  const form = $("#booking-form");
  form.addEventListener("submit", async e => {
    e.preventDefault();
    const name = $("#f-name").value.trim();
    if (!name) { toast(t("toast.name")); $("#f-name").focus(); return; }

    const sel = id => { const s = $(id); return s.options[s.selectedIndex].textContent.trim(); };
    const langLabel = $('input[name="lang"]:checked').nextElementSibling.textContent.trim();
    const lines = [
      t("msg.hello"),
      `${t("msg.name")}: ${name}`,
      `${t("msg.lang")}: ${langLabel}`,
      `${t("msg.goal")}: ${sel("#f-goal")}`,
      `${t("msg.level")}: ${sel("#f-level")}`,
      `${t("msg.type")}: ${sel("#f-type")}`
    ];
    const time = $("#f-time").value.trim();
    const note = $("#f-msg").value.trim();
    if (time) lines.push(`${t("msg.time")}: ${time}`);
    if (note) lines.push(`${t("msg.note")}: ${note}`);
    const text = lines.join("\n");

    if (wa) {
      window.open(`https://wa.me/${wa}?text=${encodeURIComponent(text)}`, "_blank", "noopener");
    } else {
      await copy(text);
      window.open(igDm, "_blank", "noopener");
      toast(t("toast.copied"));
    }
  });

  /* ---------- Header, menu, reveal ---------- */
  const header = $(".header");
  const onScroll = () => header.classList.toggle("is-scrolled", scrollY > 8);
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  const menuBtn = $("#menu-btn");
  menuBtn.addEventListener("click", () => {
    const open = header.classList.toggle("is-open");
    menuBtn.setAttribute("aria-expanded", String(open));
  });
  $$("#nav a").forEach(a => a.addEventListener("click", () => {
    header.classList.remove("is-open");
    menuBtn.setAttribute("aria-expanded", "false");
  }));

  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (!en.isIntersecting) return;
        const sibs = [...en.target.parentElement.children].filter(c => c.classList.contains("reveal"));
        en.target.style.transitionDelay = `${Math.min(sibs.indexOf(en.target), 4) * 90}ms`;
        en.target.classList.add("is-in");
        io.unobserve(en.target);
      });
    }, { threshold: .12, rootMargin: "0px 0px -40px 0px" });
    $$(".reveal").forEach(el => io.observe(el));
  } else {
    $$(".reveal").forEach(el => el.classList.add("is-in"));
  }

  $("#year").textContent = new Date().getFullYear();
})();
