// Dog House Grooming — site interactions
(function () {
  "use strict";

  const header = document.querySelector(".site-header");
  const nav = document.getElementById("main-nav");
  const hamburger = document.getElementById("hamburger");

  // ---------- Mobile menu ----------
  function setMenu(open) {
    nav.classList.toggle("open", open);
    hamburger.setAttribute("aria-expanded", String(open));
    hamburger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  }
  hamburger.addEventListener("click", () => setMenu(!nav.classList.contains("open")));
  document.addEventListener("click", (e) => {
    if (nav.classList.contains("open") && !nav.contains(e.target) && !hamburger.contains(e.target)) setMenu(false);
  });

  // ---------- Smooth scroll for in-page links ----------
  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener("click", (e) => {
      const id = link.getAttribute("href");
      const target = id === "#top" ? document.body : document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      setMenu(false);
      const y = id === "#top" ? 0 : target.getBoundingClientRect().top + window.scrollY - header.offsetHeight - 8;
      window.scrollTo({ top: y, behavior: "smooth" });
      history.replaceState(null, "", id);
    });
  });

  // Arriving from the gallery page with a #section link: jump to it once
  // images and web fonts are in (late fonts re-wrap text and shift the page)
  if (location.hash.length > 1) {
    window.addEventListener("load", () => {
      const fontsReady = document.fonts ? document.fonts.ready : Promise.resolve();
      fontsReady.then(() => {
        const target = document.querySelector(location.hash);
        if (target) window.scrollTo({ top: target.getBoundingClientRect().top + window.scrollY - header.offsetHeight - 8, behavior: "instant" });
      });
    });
  }

  // ---------- Header shadow, active nav link, floating CTA ----------
  const floatCta = document.getElementById("float-cta");
  const hero = document.querySelector(".hero");
  const navLinks = [...document.querySelectorAll('.main-nav a[href^="#"]')];
  const sections = navLinks.map((a) => document.querySelector(a.getAttribute("href")));

  function onScroll() {
    const y = window.scrollY;
    header.classList.toggle("scrolled", y > 10);
    if (floatCta) floatCta.classList.toggle("visible", y > (hero ? hero.offsetHeight * 0.6 : 150));

    let current = -1;
    sections.forEach((s, i) => {
      if (s && s.getBoundingClientRect().top - header.offsetHeight - 40 <= 0) current = i;
    });
    navLinks.forEach((a, i) => a.classList.toggle("active", i === current));
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // ---------- Fade-in on scroll ----------
  const fadeEls = document.querySelectorAll(".fade-in");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    fadeEls.forEach((el) => io.observe(el));
  } else {
    fadeEls.forEach((el) => el.classList.add("visible"));
  }

  // ---------- Service filter ----------
  const filterBtns = document.querySelectorAll(".filter-btn");
  const cards = document.querySelectorAll(".service-card");
  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const pet = btn.dataset.filter;
      filterBtns.forEach((b) => {
        b.classList.toggle("active", b === btn);
        b.setAttribute("aria-pressed", String(b === btn));
      });
      cards.forEach((card) => {
        const show = pet === "all" || card.dataset.pets.split(" ").includes(pet);
        card.classList.toggle("hidden", !show);
        card.classList.remove("pop");
        if (show) {
          card.classList.add("visible");
          void card.offsetWidth; // restart animation
          card.classList.add("pop");
        }
      });
    });
  });

  // ---------- Gallery lightbox (gallery page) ----------
  const lb = document.getElementById("lightbox");
  if (lb) initLightbox();

  function initLightbox() {
    const items = [...document.querySelectorAll(".gallery-item")];
    const lbImg = document.getElementById("lb-img");
    const lbCaption = document.getElementById("lb-caption");
    let index = 0;
    let lastFocus = null;

    function show(i) {
      index = (i + items.length) % items.length;
      const thumb = items[index].querySelector("img");
      lbImg.src = items[index].dataset.full;
      lbImg.alt = thumb.alt;
      lbCaption.textContent = `${thumb.alt} (${index + 1} of ${items.length})`;
      // Preload neighbours for snappy navigation
      [index + 1, index - 1].forEach((n) => {
        const it = items[(n + items.length) % items.length];
        new Image().src = it.dataset.full;
      });
    }
    function openLb(i) {
      lastFocus = document.activeElement;
      show(i);
      lb.hidden = false;
      document.body.style.overflow = "hidden";
      document.getElementById("lb-close").focus();
    }
    function closeLb() {
      lb.hidden = true;
      lbImg.src = "";
      document.body.style.overflow = "";
      if (lastFocus) lastFocus.focus();
    }

    items.forEach((item, i) => item.addEventListener("click", () => openLb(i)));
    document.getElementById("lb-close").addEventListener("click", closeLb);
    document.getElementById("lb-prev").addEventListener("click", () => show(index - 1));
    document.getElementById("lb-next").addEventListener("click", () => show(index + 1));
    // Tap outside the photo closes
    lb.addEventListener("click", (e) => {
      if (e.target === lb || e.target.classList.contains("lb-figure")) closeLb();
    });
    document.addEventListener("keydown", (e) => {
      if (lb.hidden) return;
      if (e.key === "Escape") closeLb();
      else if (e.key === "ArrowRight") show(index + 1);
      else if (e.key === "ArrowLeft") show(index - 1);
    });
    // Swipe on phones
    let touchX = null;
    lb.addEventListener("touchstart", (e) => { touchX = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener("touchend", (e) => {
      if (touchX === null) return;
      const dx = e.changedTouches[0].clientX - touchX;
      if (Math.abs(dx) > 50) show(index + (dx < 0 ? 1 : -1));
      touchX = null;
    });
  }

  // ---------- Appointment request form (appointment page) ----------
  const bookingForm = document.getElementById("booking-form");
  if (bookingForm) initBookingForm();

  function initBookingForm() {
    const submitBtn = document.getElementById("booking-submit");
    const errorBox = document.getElementById("form-error");
    const success = document.getElementById("booking-success");
    const datePicker = initDatePicker();

    function showError(html) {
      errorBox.innerHTML = html;
      errorBox.hidden = false;
      errorBox.scrollIntoView({ behavior: "smooth", block: "center" });
    }

    bookingForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      errorBox.hidden = true;
      bookingForm.classList.add("was-validated");
      if (!bookingForm.checkValidity()) {
        bookingForm.reportValidity();
        datePicker.validate();
        return;
      }
      if (!datePicker.validate()) {
        datePicker.focus();
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = "Sending…";
      try {
        const res = await fetch(bookingForm.action, {
          method: "POST",
          body: new FormData(bookingForm),
          headers: { Accept: "application/json" },
        });
        if (!res.ok) throw new Error("Formspree responded " + res.status);
        bookingForm.hidden = true;
        success.hidden = false;
        success.focus();
        success.scrollIntoView({ behavior: "smooth", block: "center" });
      } catch (err) {
        showError('Sorry, something went wrong sending your request. Please try again, or call us at <a href="tel:+18187664269">(818) 766-4269</a>.');
        submitBtn.disabled = false;
        submitBtn.textContent = "Request Appointment";
      }
    });
  }

  // Calendar for the preferred date: past days and Sundays (we're closed) can't be picked.
  // Without JavaScript the plain date input in the HTML is used instead.
  function initDatePicker() {
    const wrap = document.getElementById("date-field");
    const input = document.getElementById("preferred_date");
    const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

    // Dates are handled as UTC midnights so the visitor's own time zone never shifts a day;
    // "today" is today in Los Angeles.
    const todayIso = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles" }).format(new Date());
    const toDate = (iso) => { const [y, m, d] = iso.split("-").map(Number); return new Date(Date.UTC(y, m - 1, d)); };
    const toIso = (dt) => dt.toISOString().slice(0, 10);
    const today = toDate(todayIso);
    const isBookable = (dt) => dt >= today && dt.getUTCDay() !== 0;

    input.type = "hidden";
    input.removeAttribute("required");
    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "date-trigger";
    trigger.id = "date-trigger";
    trigger.setAttribute("aria-haspopup", "dialog");
    trigger.setAttribute("aria-expanded", "false");
    trigger.setAttribute("aria-labelledby", "date-label date-trigger");
    trigger.innerHTML = '<span class="date-text">Select a date</span><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M19 4h-1V2h-2v2H8V2H6v2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zm0 16H5V10h14z"/></svg>';
    document.querySelector('label[for="preferred_date"]').htmlFor = "date-trigger";
    const err = document.createElement("small");
    err.className = "field-error";
    err.id = "date-error";
    err.hidden = true;
    err.textContent = "Please choose a date.";
    const pop = document.createElement("div");
    pop.className = "date-pop";
    pop.setAttribute("role", "dialog");
    pop.setAttribute("aria-label", "Choose a date");
    pop.hidden = true;
    wrap.append(trigger, pop, err);

    let selected = null;
    let view = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1));
    const firstMonth = view.getTime();

    function render() {
      const y = view.getUTCFullYear(), m = view.getUTCMonth();
      const start = new Date(Date.UTC(y, m, 1)).getUTCDay();
      const days = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
      let cells = "";
      for (let i = 0; i < start; i++) cells += "<span></span>";
      for (let d = 1; d <= days; d++) {
        const dt = new Date(Date.UTC(y, m, d));
        const iso = toIso(dt);
        const ok = isBookable(dt);
        const cls = [iso === todayIso ? "is-today" : "", selected === iso ? "is-selected" : ""].join(" ").trim();
        cells += `<button type="button" data-iso="${iso}"${cls ? ` class="${cls}"` : ""}${ok ? "" : " disabled"} aria-label="${DAYS[dt.getUTCDay()]}, ${MONTHS[m]} ${d}${ok ? "" : dt.getUTCDay() === 0 ? ", closed" : ", unavailable"}"${selected === iso ? ' aria-pressed="true"' : ""}>${d}</button>`;
      }
      pop.innerHTML = `
        <div class="dp-head">
          <button type="button" class="dp-nav" data-step="-1" aria-label="Previous month"${view.getTime() <= firstMonth ? " disabled" : ""}>‹</button>
          <strong>${MONTHS[m]} ${y}</strong>
          <button type="button" class="dp-nav" data-step="1" aria-label="Next month">›</button>
        </div>
        <div class="dp-grid dp-week" aria-hidden="true"><span>Su</span><span>Mo</span><span>Tu</span><span>We</span><span>Th</span><span>Fr</span><span>Sa</span></div>
        <div class="dp-grid">${cells}</div>`;
    }

    function open() {
      if (selected) { const s = toDate(selected); view = new Date(Date.UTC(s.getUTCFullYear(), s.getUTCMonth(), 1)); }
      render();
      pop.hidden = false;
      trigger.setAttribute("aria-expanded", "true");
      (pop.querySelector(".is-selected") || pop.querySelector(".dp-grid button:not([disabled])") || pop.querySelector(".dp-nav[data-step='1']")).focus();
    }
    function close(focusTrigger) {
      pop.hidden = true;
      trigger.setAttribute("aria-expanded", "false");
      if (focusTrigger) trigger.focus();
    }
    function choose(iso) {
      selected = iso;
      const dt = toDate(iso);
      const label = `${DAYS[dt.getUTCDay()]}, ${MONTHS[dt.getUTCMonth()]} ${dt.getUTCDate()}, ${dt.getUTCFullYear()}`;
      input.value = label;
      trigger.querySelector(".date-text").textContent = label;
      trigger.classList.add("has-value");
      validate();
      close(true);
    }
    function validate() {
      const ok = !!selected;
      err.hidden = ok;
      trigger.classList.toggle("is-invalid", !ok);
      if (ok) trigger.removeAttribute("aria-describedby"); else trigger.setAttribute("aria-describedby", "date-error");
      return ok;
    }

    trigger.addEventListener("click", () => (pop.hidden ? open() : close(false)));
    pop.addEventListener("click", (e) => {
      const nav = e.target.closest(".dp-nav");
      if (nav) {
        view = new Date(Date.UTC(view.getUTCFullYear(), view.getUTCMonth() + Number(nav.dataset.step), 1));
        render();
        pop.querySelector(`.dp-nav[data-step="${nav.dataset.step}"]:not([disabled])`)?.focus();
        return;
      }
      const day = e.target.closest("button[data-iso]");
      if (day && !day.disabled) choose(day.dataset.iso);
    });
    document.addEventListener("click", (e) => {
      // composedPath() still includes the calendar even after a click re-draws it,
      // so tapping the month arrows doesn't count as a click outside.
      if (!pop.hidden && !e.composedPath().includes(wrap)) close(false);
    });
    pop.addEventListener("keydown", (e) => {
      if (e.key === "Escape") { e.preventDefault(); close(true); }
    });

    return { validate, focus: () => { trigger.focus(); trigger.scrollIntoView({ behavior: "smooth", block: "center" }); } };
  }

  // ---------- Open now / Closed now (Los Angeles time, home page) ----------
  const OPEN_MIN = 9 * 60 + 30; // 9:30 AM
  const CALL_AHEAD_MIN = 15 * 60; // 3:00 PM: afternoon hours depend on appointments
  const END_OF_DAY_MIN = 19 * 60; // 7:00 PM: after this, show Closed until the next opening
  const CLOSED_DAY = 0;      // Sunday
  const badge = document.getElementById("status-badge");
  if (!badge) return;
  const statusTime = document.getElementById("status-time");
  const dayIndex = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

  function laNow() {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: "America/Los_Angeles", weekday: "short", hour: "numeric", minute: "numeric", hourCycle: "h23",
    }).formatToParts(new Date());
    const get = (t) => parts.find((p) => p.type === t).value;
    return { day: dayIndex[get("weekday")], minutes: Number(get("hour")) * 60 + Number(get("minute")) };
  }

  function updateStatus() {
    const { day, minutes } = laNow();
    const inHours = day !== CLOSED_DAY && minutes >= OPEN_MIN && minutes < END_OF_DAY_MIN;
    const callAhead = inHours && minutes >= CALL_AHEAD_MIN;
    const open = inHours && !callAhead;
    badge.textContent = open ? "Open now" : callAhead ? "Call ahead" : "Closed now";
    badge.classList.toggle("open", open);
    badge.classList.toggle("call-ahead", callAhead);
    badge.classList.toggle("closed", !inHours);
    if (open) statusTime.textContent = "Afternoon hours vary. Please call ahead if visiting after 3 PM.";
    else if (callAhead) statusTime.textContent = "Afternoon hours vary. Please call ahead";
    else if (day === CLOSED_DAY || (day === 6 && minutes >= END_OF_DAY_MIN)) statusTime.textContent = "Opens Monday at 9:30 AM";
    else if (minutes < OPEN_MIN) statusTime.textContent = "Opens today at 9:30 AM";
    else statusTime.textContent = "Opens tomorrow at 9:30 AM";

    document.querySelectorAll("#hours-table tr").forEach((tr) => {
      tr.classList.toggle("today", (tr.dataset.days || "").split(" ").map(Number).includes(day));
    });
  }
  updateStatus();
  setInterval(updateStatus, 60 * 1000);
})();
