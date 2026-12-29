// Öffnungszeiten: Tag 0 = Sonntag ... 6 = Samstag.
// Jeder Eintrag ist eine Liste von Zeitfenstern in Minuten seit Mitternacht.
const HOURS = {
  0: [[10 * 60, 17 * 60]],
  1: [],
  2: [[9 * 60, 12 * 60 + 30], [14 * 60 + 30, 18 * 60]],
  3: [[9 * 60, 12 * 60 + 30], [14 * 60 + 30, 18 * 60]],
  4: [[9 * 60, 12 * 60 + 30], [14 * 60 + 30, 18 * 60]],
  5: [[9 * 60, 12 * 60 + 30], [14 * 60 + 30, 18 * 60]],
  6: [[10 * 60, 17 * 60]],
};

const WEEKDAYS = ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"];
const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0]; // Montag zuerst
const EMAIL = "info@salzkruemel.de";

const $ = (id) => document.getElementById(id);

function berlinNow() {
  // Aktuelle Uhrzeit in Wiesbaden (Europe/Berlin), unabhängig von der Zeitzone des Geräts.
  const parts = new Intl.DateTimeFormat("de-DE", {
    timeZone: "Europe/Berlin",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());
  const get = (type) => parts.find((p) => p.type === type)?.value ?? "";
  const names = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
  const day = names.indexOf(get("weekday"));
  const minutes = Number(get("hour")) * 60 + Number(get("minute"));
  return { day: day < 0 ? new Date().getDay() : day, minutes };
}

function fmt(min) {
  const m = min % 60;
  return `${Math.floor(min / 60)}:${String(m).padStart(2, "0")}`;
}

function slotsText(day) {
  const slots = HOURS[day];
  if (!slots.length) return "Geschlossen";
  return slots.map(([s, e]) => `${fmt(s)}–${fmt(e)}`).join(" | ");
}

function getStatus(now) {
  const today = HOURS[now.day] || [];
  for (const [start, end] of today) {
    if (now.minutes >= start && now.minutes < end) {
      return { open: true, end, text: `Jetzt geöffnet · heute bis ${fmt(end)} Uhr` };
    }
  }
  for (const [start] of today) {
    if (now.minutes < start) {
      return { open: false, text: `Gerade geschlossen · öffnet heute um ${fmt(start)} Uhr` };
    }
  }
  for (let i = 1; i <= 7; i++) {
    const d = (now.day + i) % 7;
    const slots = HOURS[d] || [];
    if (slots.length) {
      const when = i === 1 ? "morgen" : WEEKDAYS[d];
      return { open: false, text: `Gerade geschlossen · öffnet ${when} um ${fmt(slots[0][0])} Uhr` };
    }
  }
  return { open: false, text: "Gerade geschlossen" };
}

function renderStatus() {
  const now = berlinNow();
  const status = getStatus(now);

  const statusEl = $("open-status");
  if (statusEl) {
    statusEl.innerHTML = `<span class="dot"></span>${status.text}`;
    statusEl.classList.toggle("open", status.open);
    statusEl.classList.toggle("closed", !status.open);
  }

  document.querySelectorAll(".hours tr[data-day]").forEach((row) => {
    row.classList.toggle("today", Number(row.dataset.day) === now.day);
  });

  const note = $("hours-note");
  if (note) {
    note.textContent = status.open
      ? `${WEEKDAYS[now.day]}: jetzt geöffnet bis ${fmt(status.end)} Uhr`
      : `${WEEKDAYS[now.day]}: ${status.text.replace(/^Gerade /, "").replace(" · ", " – ")}`;
  }

  const clock = $("clock-line");
  if (clock) {
    clock.textContent = `Es ist ${fmt(now.minutes)} Uhr in Wiesbaden. ${status.text}.`;
  }

  const quickToday = $("quick-today");
  if (quickToday) {
    quickToday.textContent = `Heute ${WEEKDAYS[now.day]}: ${slotsText(now.day)}`;
  }
}

/* ---------- Mobiles Menü ---------- */
const burger = $("burger");
const nav = $("main-nav");
if (burger && nav) {
  const closeMenu = () => {
    nav.classList.remove("open");
    burger.setAttribute("aria-expanded", "false");
    burger.setAttribute("aria-label", "Menü öffnen");
  };
  burger.addEventListener("click", () => {
    const isOpen = nav.classList.toggle("open");
    burger.setAttribute("aria-expanded", String(isOpen));
    burger.setAttribute("aria-label", isOpen ? "Menü schließen" : "Menü öffnen");
  });
  nav.querySelectorAll("a").forEach((a) => a.addEventListener("click", closeMenu));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeMenu();
  });
}

/* ---------- Aktiver Menüpunkt + Schatten beim Scrollen ---------- */
const headerEl = document.querySelector(".nav");
const navLinks = Array.from(document.querySelectorAll('#main-nav a[href^="#"]:not(.nav-cta)'));
const sections = navLinks
  .map((a) => document.querySelector(a.getAttribute("href")))
  .filter(Boolean);

function onScroll() {
  if (headerEl) headerEl.classList.toggle("scrolled", window.scrollY > 8);
  const topBtn = $("to-top");
  if (topBtn) topBtn.hidden = window.scrollY < 500;

  let current = "";
  const y = window.scrollY + 120;
  for (const sec of sections) {
    if (sec.offsetTop <= y) current = `#${sec.id}`;
  }
  navLinks.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === current));
}
window.addEventListener("scroll", onScroll, { passive: true });

/* ---------- Einblenden beim Scrollen ---------- */
const revealEls = document.querySelectorAll(".reveal");
if ("IntersectionObserver" in window) {
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          io.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -40px 0px" },
  );
  revealEls.forEach((el) => io.observe(el));
} else {
  revealEls.forEach((el) => el.classList.add("in"));
}

/* ---------- FAQ: nur eine Antwort offen ---------- */
const faqItems = Array.from(document.querySelectorAll(".faq details"));
faqItems.forEach((item) => {
  item.addEventListener("toggle", () => {
    if (!item.open) return;
    faqItems.forEach((other) => {
      if (other !== item) other.open = false;
    });
  });
});

/* ---------- Zurück nach oben ---------- */
const toTop = $("to-top");
if (toTop) {
  toTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
}

/* ---------- Reservierungs-Formular ---------- */
const form = $("reserve-form");
const daySel = $("r-day");
const timeSel = $("r-time");
const adultsIn = $("r-adults");
const kidsIn = $("r-kids");
const nameIn = $("r-name");
const noteIn = $("r-note");
const errEl = $("form-error");

function buildSlots(day) {
  const out = [];
  for (const [start, end] of HOURS[day]) {
    for (let t = start; t + 30 <= end; t += 30) out.push(t);
  }
  return out;
}

function initForm() {
  if (!form) return;
  const now = berlinNow();

  // Tage füllen (Montag zuerst). Standard: heute, wenn noch eine Uhrzeit frei ist, sonst der nächste Öffnungstag.
  const todayHasSlot = buildSlots(now.day).some((m) => m > now.minutes + 30);
  let defaultDay = null;
  if (todayHasSlot) {
    defaultDay = now.day;
  } else {
    for (let i = 1; i <= 7; i++) {
      const d = (now.day + i) % 7;
      if (HOURS[d].length) { defaultDay = d; break; }
    }
  }

  DAY_ORDER.forEach((d) => {
    const opt = document.createElement("option");
    opt.value = String(d);
    opt.textContent = HOURS[d].length ? WEEKDAYS[d] : `${WEEKDAYS[d]} – geschlossen`;
    if (!HOURS[d].length) opt.disabled = true;
    if (d === defaultDay) opt.selected = true;
    daySel.appendChild(opt);
  });

  const fillTimes = (preserve) => {
    const day = Number(daySel.value);
    const slots = buildSlots(day);
    timeSel.innerHTML = "";
    slots.forEach((m) => {
      const opt = document.createElement("option");
      opt.value = String(m);
      opt.textContent = `${fmt(m)} Uhr`;
      timeSel.appendChild(opt);
    });
    // Für heute nur Zeiten anbieten, die noch bevorstehen.
    if (day === now.day) {
      const next = slots.find((m) => m > now.minutes + 30);
      const hint = $("day-hint");
      if (next === undefined) {
        slots.length = 0;
        timeSel.innerHTML = "";
        const opt = document.createElement("option");
        opt.value = "";
        opt.textContent = "Keine Uhrzeit mehr frei";
        timeSel.appendChild(opt);
        timeSel.disabled = true;
        if (hint) hint.textContent = "Für heute ist keine Uhrzeit mehr frei. Bitte wähle einen anderen Tag.";
        updatePreview();
        return;
      }
      timeSel.disabled = false;
      Array.from(timeSel.options).forEach((o) => {
        if (Number(o.value) < next) o.hidden = true;
      });
      timeSel.value = String(next);
      if (hint) hint.textContent = "Für heute sind nur spätere Uhrzeiten wählbar.";
    } else {
      timeSel.disabled = false;
      if (preserve && slots.includes(Number(preserve))) timeSel.value = String(preserve);
      const hint = $("day-hint");
      if (hint) hint.textContent = `Geöffnet: ${slotsText(day)}`;
    }
    updatePreview();
  };

  daySel.addEventListener("change", () => fillTimes(null));
  fillTimes(null);
}

function currentRequest() {
  const day = Number(daySel.value);
  const time = Number(timeSel.value);
  const adults = Math.max(1, Number(adultsIn.value) || 0);
  const kids = Math.max(0, Number(kidsIn.value) || 0);
  const name = nameIn.value.trim();
  const note = noteIn.value.trim();
  return { day, time, adults, kids, name, note };
}

function guestText(adults, kids) {
  const parts = [`${adults} ${adults === 1 ? "Erwachsener" : "Erwachsene"}`];
  if (kids > 0) parts.push(`${kids} ${kids === 1 ? "Kind" : "Kinder"}`);
  return parts.join(", ");
}

function updatePreview() {
  if (!form) return;
  const r = currentRequest();
  $("pv-day").textContent = WEEKDAYS[r.day];
  $("pv-time").textContent = timeSel.value ? `${fmt(r.time)} Uhr` : "–";
  $("pv-guests").textContent = guestText(r.adults, r.kids);
  $("pv-name").textContent = r.name || "–";
}

function setupSteppers() {
  document.querySelectorAll(".stepper .step").forEach((btn) => {
    btn.addEventListener("click", () => {
      const input = $(btn.dataset.target);
      const min = Number(input.min);
      const max = Number(input.max);
      const dir = Number(btn.dataset.dir);
      const next = Math.min(max, Math.max(min, (Number(input.value) || min) + dir));
      input.value = String(next);
      updatePreview();
    });
  });
  [adultsIn, kidsIn].forEach((input) => {
    if (!input) return;
    input.addEventListener("input", () => {
      const min = Number(input.min);
      const max = Number(input.max);
      if (input.value !== "") {
        input.value = String(Math.min(max, Math.max(min, Number(input.value) || min)));
      }
      updatePreview();
    });
  });
  nameIn.addEventListener("input", updatePreview);
}

function submitForm(e) {
  e.preventDefault();
  const r = currentRequest();
  if (!nameIn.value.trim()) {
    errEl.textContent = "Bitte gib deinen Namen ein.";
    errEl.hidden = false;
    nameIn.focus();
    return;
  }
  if (timeSel.disabled || !timeSel.value) {
    errEl.textContent = "Bitte wähle eine Uhrzeit.";
    errEl.hidden = false;
    return;
  }
  errEl.hidden = true;

  const subject = `Reservierungsanfrage Salzkrümel – ${WEEKDAYS[r.day]}, ${fmt(r.time)} Uhr`;
  const lines = [
    "Hallo Salzkrümel-Team,",
    "",
    "ich möchte gerne einen Tisch anfragen:",
    "",
    `Tag: ${WEEKDAYS[r.day]}`,
    `Uhrzeit: ${fmt(r.time)} Uhr`,
    `Gäste: ${guestText(r.adults, r.kids)}`,
    `Name: ${r.name}`,
    "",
  ];
  if (r.note) {
    lines.push("Nachricht:", r.note, "");
  }
  lines.push("Viele Grüße", r.name);

  const url = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join("\n"))}`;
  window.location.href = url;
}

if (form) {
  initForm();
  setupSteppers();
  form.addEventListener("submit", submitForm);
  updatePreview();
}

/* ---------- Start ---------- */
renderStatus();
onScroll();
setInterval(renderStatus, 30 * 1000);
