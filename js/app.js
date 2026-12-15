(function () {
  "use strict";
  var S = window.SALON, CAT = window.CATALOG, T = window.T, LANGS = window.LANGS, SLIDES = window.SLIDES;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var still = window.matchMedia("(prefers-reduced-motion: reduce)");

  var byId = {};
  CAT.forEach(function (c) {
    c.groups.forEach(function (g) { g.items.forEach(function (it) { byId[it.id] = it; }); });
  });

  function store(key, value) {
    try {
      if (value === undefined) return localStorage.getItem(key);
      localStorage.setItem(key, value);
    } catch (e) { return null; }
  }

  var saved = store("haoaura-lang");
  var browser = (navigator.language || "ru").slice(0, 2);
  var lang = LANGS.indexOf(saved) > -1 ? saved : (LANGS.indexOf(browser) > -1 ? browser : "en");
  var cart = [];
  var guests = 1;

  var li = function () { return LANGS.indexOf(lang); };
  var t = function (key) { return T[key][li()]; };
  var tr = function (arr) { return arr[li()]; };

  var num = function (n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " "); };
  var price = function (p) { return p.length > 1 ? num(p[0]) + "–" + num(p[1]) + " ₫" : num(p[0]) + " ₫"; };
  /* цена + единица («/bộ», «/ngón», «(tùy dáng mi)») */
  var priceOf = function (it) {
    var u = it.u ? tr(it.u) : "";
    return price(it.p) + (u ? (u.charAt(0) === "(" ? " " : "") + u : "");
  };
  var fromText = function (n) {
    var v = num(n) + " ₫";
    return [ "от " + v, "từ " + v, "from " + v, v + "부터" ][li()];
  };

  /* Время салона — Вьетнам (UTC+7), где бы ни открыли сайт. */
  function vnNow() {
    var d = new Date(Date.now() + 7 * 3600 * 1000);
    return { date: d.toISOString().slice(0, 10), minutes: d.getUTCHours() * 60 + d.getUTCMinutes() };
  }
  function addDays(iso, n) {
    var d = new Date(iso + "T00:00:00Z");
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }
  function img(name, alt, pos) {
    var i = el("img");
    i.src = "assets/photos/" + name + ".jpg";
    i.alt = alt || "";
    i.loading = "lazy";
    i.decoding = "async";
    if (pos) i.style.objectPosition = pos;
    return i;
  }

  /* ---------- Первый экран: сменяющиеся фото ---------- */
  var stage = $("#stage"), dots = $("#dots"), tag = $("#heroTag");
  var slide = 0, timer = 0;
  SLIDES.forEach(function (s, i) {
    var pic = img(s.img, "", s.pos);
    pic.loading = "eager";
    stage.appendChild(pic);
    var d = el("button");
    d.type = "button";
    d.dataset.slide = i;
    dots.appendChild(d);
  });
  function showSlide(i) {
    slide = (i + SLIDES.length) % SLIDES.length;
    var s = SLIDES[slide];
    $$("img", stage).forEach(function (n, k) { n.classList.toggle("is-on", k === slide); });
    $$("button", dots).forEach(function (n, k) {
      n.setAttribute("aria-pressed", k === slide);
      n.setAttribute("aria-label", tr(SLIDES[k].label));
    });
    $("b", tag).textContent = tr(s.label);
    $("span", tag).textContent = fromText(s.from);
    tag.href = "#cat-" + s.cat;
    $$("img", stage)[slide].alt = tr(s.label);
  }
  function play() {
    clearInterval(timer);
    if (!still.matches) timer = setInterval(function () { if (!document.hidden) showSlide(slide + 1); }, 1800);
  }

  /* ---------- Каталог ---------- */
  function itemNode(it, view) {
    var node = el("article", view === "rows" ? "row" : "card");
    node.dataset.id = it.id;
    var pic = el("button", "pic");
    pic.type = "button";
    pic.dataset.zoom = it.id;
    pic.setAttribute("aria-label", t("zoom") + ": " + tr(it.n));
    pic.appendChild(img(it.img, tr(it.n), it.pos));
    var body = el("div", "info");
    body.appendChild(el("h5", "", tr(it.n)));
    body.appendChild(el("p", "desc", tr(it.d)));
    if (it.inc) {
      if (it.incNote) body.appendChild(el("p", "inc-note", tr(it.incNote)));
      var inc = el("ul", "inc");
      tr(it.inc).forEach(function (s) { inc.appendChild(el("li", "", s)); });
      body.appendChild(inc);
    }
    body.appendChild(el("p", "price", priceOf(it)));
    var b = el("button", "pick");
    b.type = "button";
    b.dataset.pick = it.id;
    b.appendChild(el("span", "pick-label"));
    node.append(pic, body, b);
    return node;
  }

  function renderCatalog() {
    var root = $("#catalog"), med = $("#medallions");
    root.textContent = "";
    med.textContent = "";
    CAT.forEach(function (c) {
      var a = el("a");
      a.href = "#cat-" + c.id;
      var ring = el("span", "ring");
      var face = img(c.photo);
      face.loading = "eager";
      ring.appendChild(face);
      a.append(ring, el("b", "", tr(c.short || c.title)));
      med.appendChild(a);

      var block = el("section", "category");
      block.id = "cat-" + c.id;
      var head = el("header");
      head.append(el("h3", "", tr(c.title)), el("p", "", tr(c.note)));
      block.appendChild(head);
      c.groups.forEach(function (g) {
        if (g.title) block.appendChild(el("h4", "", tr(g.title)));
        var list = el("div", g.view === "cards" && g.items.length === 3 ? "cards three" : g.view);
        g.items.forEach(function (it) { list.appendChild(itemNode(it, g.view)); });
        block.appendChild(list);
      });
      root.appendChild(block);
    });
  }

  /* ---------- Корзина ---------- */
  function totals() {
    var min = 0, max = 0;
    cart.forEach(function (id) {
      var p = byId[id].p;
      min += p[0];
      max += p[p.length - 1];
    });
    return { min: min * guests, max: max * guests };
  }
  function totalText() {
    var s = totals();
    if (s.min === s.max) return num(s.min) + " ₫";
    return num(s.min) + "–" + num(s.max) + " ₫";
  }

  function renderCart() {
    var list = $("#cart");
    list.textContent = "";
    cart.forEach(function (id) {
      var it = byId[id];
      var row = el("li");
      var x = el("button", "cart-x", "×");
      x.type = "button";
      x.dataset.pick = id;
      x.setAttribute("aria-label", t("remove") + ": " + tr(it.n));
      row.append(el("span", "", tr(it.n)), el("b", "", priceOf(it)), x);
      list.appendChild(row);
    });
    $("#cartEmpty").hidden = cart.length > 0;
    $("#total").textContent = totalText();
    $("#totalLabel").textContent = t("total") + (guests > 1 ? " ×" + guests : "");
    $("#guestHint").hidden = guests < 2;
    var badge = $("#badge");
    badge.hidden = !cart.length;
    badge.textContent = cart.length;
    $$("#catalog [data-id]").forEach(function (n) {
      var on = cart.indexOf(n.dataset.id) > -1;
      n.classList.toggle("is-on", on);
      var b = $(".pick", n);
      b.setAttribute("aria-pressed", on);
      b.setAttribute("aria-label", (on ? t("added") : t("add")) + ": " + tr(byId[n.dataset.id].n));
      $(".pick-label", b).textContent = on ? t("added") : t("add");
    });
  }

  function toggle(id) {
    var i = cart.indexOf(id);
    if (i > -1) cart.splice(i, 1); else cart.push(id);
    $("#formError").textContent = "";
    renderCart();
    var top = $("#topBook");
    top.classList.remove("bump");
    void top.offsetWidth;
    top.classList.add("bump");
  }

  /* ---------- Крупное фото ---------- */
  var viewer = $("#viewer"), viewed = null;
  function syncViewer() {
    var on = cart.indexOf(viewed) > -1;
    $("#viewerPick").textContent = on ? "✓ " + t("added") : "+ " + t("add");
    $("#viewerPick").setAttribute("aria-pressed", on);
  }
  function zoom(id) {
    var it = byId[id];
    viewed = id;
    $("#viewerImg").src = "assets/photos/" + it.img + ".jpg";
    $("#viewerImg").alt = tr(it.n);
    $("#viewerName").textContent = tr(it.n);
    $("#viewerDesc").textContent = tr(it.d);
    $("#viewerPrice").textContent = priceOf(it);
    $("#viewerClose").setAttribute("aria-label", t("close"));
    syncViewer();
    viewer.showModal();
  }
  $("#viewerClose").addEventListener("click", function () { viewer.close(); });
  $("#viewerPick").addEventListener("click", function () { toggle(viewed); syncViewer(); });
  viewer.addEventListener("click", function (e) { if (e.target === viewer) viewer.close(); });

  /* ---------- Дата и время ---------- */
  var form = $("#bookingForm");
  var dateInput = form.elements.date, timeSelect = form.elements.time;

  function fillTimes() {
    var now = vnNow(), keep = timeSelect.value;
    dateInput.min = now.date;
    /* не пересобираем список без нужды: на iPhone это сбивает открытый выбор */
    var key = [lang, dateInput.value, dateInput.value === now.date ? Math.ceil(now.minutes / 30) : 0].join("|");
    if (timeSelect.dataset.key === key) return;
    timeSelect.dataset.key = key;
    timeSelect.textContent = "";
    var first = el("option", "", t("pickTime"));
    first.value = "";
    timeSelect.appendChild(first);
    for (var m = S.open; m <= S.close - 30; m += 30) {
      if (dateInput.value === now.date && m < now.minutes + 30) continue;
      var v = String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
      var o = el("option", "", v);
      o.value = v;
      timeSelect.appendChild(o);
    }
    if (timeSelect.options.length === 1) first.textContent = t("noTimeToday");
    timeSelect.value = keep;
    if (timeSelect.selectedIndex < 0) timeSelect.value = "";
  }
  function syncDayChips() {
    var today = vnNow().date;
    $$("[data-day]").forEach(function (c) {
      c.setAttribute("aria-pressed", dateInput.value === addDays(today, Number(c.dataset.day)));
    });
  }
  function setDate(value) {
    dateInput.value = value;
    syncDayChips();
    fillTimes();
  }

  /* ---------- Панель записи ---------- */
  var booking = $("#booking");
  var lastFocus = null;
  booking.inert = true;

  function setInert(on) {
    $$("body > header, body > main").forEach(function (n) { n.inert = on; });
  }
  function openBooking() {
    lastFocus = document.activeElement;
    booking.inert = false;
    document.body.classList.add("booking-open");
    setInert(true);
    $(".booking-body").scrollTop = 0;
    $(".booking-close").focus({ preventScroll: true });
  }
  function closeBooking() {
    if (!document.body.classList.contains("booking-open")) return;
    document.body.classList.remove("booking-open");
    booking.inert = true;
    setInert(false);
    if (lastFocus) lastFocus.focus({ preventScroll: true });
  }
  $("#chooseBtn").addEventListener("click", function () {
    closeBooking();
    $("#services").scrollIntoView({ behavior: still.matches ? "auto" : "smooth" });
  });

  /* ---------- Отправка ---------- */
  function message() {
    var f = form.elements;
    var d = dateInput.value.split("-").reverse().join(".");
    var lines = [t("msgHello"), "", t("msgServices") + ":"];
    cart.forEach(function (id) { var n = byId[id].n;
      /* вьетнамское название — чтобы мастер понял заявку на любом языке */
      lines.push("• " + tr(n) + (lang === "vi" ? "" : " (" + n[1] + ")") + " — " + priceOf(byId[id])); });
    lines.push("", t("total") + (guests > 1 ? " (×" + guests + ")" : "") + ": " + totalText(), t("day") + ": " + d, t("time") + ": " + timeSelect.value,
      t("msgGuests") + ": " + guests, t("msgName") + ": " + f.namedItem("name").value.trim(), t("contact") + ": " + f.contact.value.trim());
    if (f.comment.value.trim()) lines.push(t("comment").replace(/\s*\(.*\)/, "") + ": " + f.comment.value.trim());
    return lines.join("\n").replace(/ /g, " ");
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (ok, fail) {
      var a = el("textarea");
      a.value = text;
      $("#done").appendChild(a);
      a.select();
      var done = false;
      try { done = document.execCommand("copy"); } catch (e) { done = false; }
      a.remove();
      if (done) ok(); else fail();
    });
  }
  function doCopy() {
    var status = $("#doneStatus");
    return copyText($("#doneText").textContent).then(
      function () { status.textContent = t("copied"); },
      function () { status.textContent = t("copyFail"); });
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var f = form.elements, error = "", bad = null;
    var name = f.namedItem("name");
    if (!cart.length) { error = t("errService"); }
    else if (!dateInput.value || dateInput.value < vnNow().date) { error = t("errDate"); bad = dateInput; }
    else if (!timeSelect.value) { error = t("errTime"); bad = timeSelect; }
    else if (!name.value.trim()) { error = t("errName"); bad = name; }
    else if (f.contact.value.replace(/\D/g, "").length < 7) { error = t("errContact"); bad = f.contact; }
    $("#formError").textContent = error;
    $$("[aria-invalid]", form).forEach(function (n) { n.removeAttribute("aria-invalid"); });
    if (error) {
      if (bad) { bad.setAttribute("aria-invalid", "true"); bad.focus(); }
      return;
    }
    var text = message();
    $("#doneText").textContent = text;
    $("#doneStatus").textContent = "";
    if (S.endpoint) {
      fetch(S.endpoint, { method: "POST", mode: "no-cors", body: JSON.stringify({ text: text }) });
    }
    closeBooking();
    $("#done").showModal();
  });

  /* ---------- Язык и подписи ---------- */
  function openState() {
    var m = vnNow().minutes;
    $("#openState").textContent = m >= S.open && m < S.close ? t("openNow") : t("closedNow");
  }
  function setLang(next) {
    lang = next;
    store("haoaura-lang", next);
    document.documentElement.lang = next;
    document.title = t("pageTitle");
    $("#lang").value = next;
    $$("[data-t]").forEach(function (n) { n.textContent = t(n.dataset.t); });
    $$(".booking-close").forEach(function (b) { b.setAttribute("aria-label", t("close")); });
    renderCatalog();
    renderCart();
    fillTimes();
    openState();
    showSlide(slide);
  }

  /* ---------- Ссылки и события ---------- */
  $$("[data-phone]").forEach(function (a) {
    a.href = "tel:" + S.phone;
    var span = $("span", a);
    if (span) span.textContent = S.phoneText;
  });
  $("[data-phone-btn]").href = "tel:" + S.phone;
  $("#factRating").href = $("#reviewsLink").href = S.reviewsUrl;
  $("#reviewCount").textContent = $("#reviewCount2").textContent = S.reviews;
  $("#igLink").href = $("#igLink2").href = S.instagram;
  $("#threadsLink").href = S.threads;
  $("#fbLink").href = S.facebook;
  $("#zaloLink").href = $("#sendZalo").href = S.zalo;
  $("#routeLink").href = "https://www.google.com/maps/dir/?api=1&destination=" + S.lat + "," + S.lng;
  $("#map").src = "https://maps.google.com/maps?q=" + S.lat + "," + S.lng + "&z=17&output=embed";
  $("#addressText").textContent = S.address;

  document.addEventListener("click", function (e) {
    var z = e.target.closest("[data-zoom]");
    if (z) { zoom(z.dataset.zoom); return; }
    var pick = e.target.closest("[data-pick]");
    if (pick) { toggle(pick.dataset.pick); return; }
    var s = e.target.closest("[data-slide]");
    if (s) { showSlide(Number(s.dataset.slide)); play(); return; }
    if (e.target.closest("[data-open-booking]")) { openBooking(); return; }
    if (e.target.closest("[data-close-booking]")) { closeBooking(); return; }
    var day = e.target.closest("[data-day]");
    if (day) { setDate(addDays(vnNow().date, Number(day.dataset.day))); return; }
    var step = e.target.closest("[data-step]");
    if (step) {
      guests = Math.min(10, Math.max(1, guests + Number(step.dataset.step)));
      $("#guests").textContent = guests;
      renderCart();
    }
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeBooking(); });
  $("#lang").addEventListener("change", function (e) { setLang(e.target.value); });
  dateInput.addEventListener("change", function () { setDate(dateInput.value); });
  form.addEventListener("input", function (e) {
    e.target.removeAttribute("aria-invalid");
    $("#formError").textContent = "";
  });
  $("#copyBtn").addEventListener("click", doCopy);
  $("#sendZalo").addEventListener("click", function () { doCopy(); });
  $("#doneClose").addEventListener("click", function () { $("#done").close(); });

  var header = $("#top");
  function onScroll() { header.classList.toggle("is-stuck", window.scrollY > 16); }
  window.addEventListener("scroll", onScroll, { passive: true });

  var now = vnNow();
  dateInput.min = now.date;
  dateInput.value = now.minutes + 30 > S.close - 30 ? addDays(now.date, 1) : now.date;
  setLang(lang);
  syncDayChips();
  onScroll();
  play();
  setInterval(function () { openState(); fillTimes(); }, 60000);
})();
