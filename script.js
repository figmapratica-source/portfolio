const WHATSAPP = "916383316971";
const root = document.documentElement;
const themeColor = document.querySelector("meta[name=theme-color]");

const calm = matchMedia("(prefers-reduced-motion: reduce)").matches; // visitor asked for less motion

/* Cards fade up on load, on a tab change, and when scrolled to */
const cards = [...document.querySelectorAll(".card")];
const seen = new IntersectionObserver(entries => {
  entries.filter(e => e.isIntersecting).forEach(({ target }, i) => fadeIn(target, i));
}, { rootMargin: "0px 0px -6% 0px" });

function fadeIn(card, i) {
  seen.unobserve(card);
  card.classList.remove("wait", "rise");
  card.offsetWidth; // restart the animation
  card.style.setProperty("--d", `${i * 0.09}s`);
  card.classList.add("rise");
}
const onScreen = () => cards.filter(card => {
  const box = card.getBoundingClientRect();
  return box.height && box.top < innerHeight && box.bottom > 0;
});
const fadeVisibleCards = () => { if (!calm) onScreen().forEach(fadeIn); };

if (!calm) {
  cards.forEach(card => {
    card.classList.add("wait");
    seen.observe(card);
  });
}

/* About: the story types itself quickly. A click or key finishes it at once. */
const story = document.querySelector(".story");
const read = document.querySelector(".read");
const storyHTML = read.innerHTML;
let typingFrame = 0;

function stopTyping() {
  cancelAnimationFrame(typingFrame);
  typingFrame = 0;
  read.innerHTML = storyHTML;
  story.classList.remove("typing");
}

function typeStory() {
  stopTyping();
  if (calm) return;
  const walker = document.createTreeWalker(read, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) if (walker.currentNode.data.trim()) nodes.push(walker.currentNode);
  const parts = nodes.map(node => {
    const rest = document.createElement("span");
    rest.className = "rest";
    rest.textContent = node.data;
    const part = { full: node.data, shown: node, rest };
    node.after(rest);
    node.data = "";
    return part;
  });
  const caret = document.createElement("span");
  caret.className = "caret";
  story.classList.add("typing");

  const speed = 170; // letters per second
  const total = parts.reduce((n, p) => n + p.full.length, 0);
  const start = performance.now() + 150;
  let current = null;

  const step = now => {
    let left = Math.min(total, Math.max(0, Math.floor((now - start) / 1000 * speed)));
    const done = left >= total;
    for (const p of parts) {
      const n = Math.min(left, p.full.length);
      if (p.shown.data.length !== n) {
        p.shown.data = p.full.slice(0, n);
        p.rest.textContent = p.full.slice(n);
      }
      left -= n;
      if ((n < p.full.length || p === parts[parts.length - 1]) && current !== p) {
        current = p;
        p.rest.before(caret);
      }
      if (n < p.full.length) break;
    }
    if (done) {
      typingFrame = 0;
      caret.classList.add("end");
      story.classList.remove("typing");
    } else {
      typingFrame = requestAnimationFrame(step);
    }
  };
  typingFrame = requestAnimationFrame(step);
}
["pointerdown", "keydown"].forEach(type => addEventListener(type, () => { if (typingFrame) stopTyping(); }));

/* Views: Home, About and Contact live in this one page and swap instantly.
   The address keeps #about or #contact, so Back and shared links work. */
let homeScroll = 0;
if ("scrollRestoration" in history) history.scrollRestoration = "manual";

const viewFromHash = () => {
  const v = location.hash.slice(1);
  return v === "about" || v === "contact" ? v : "home";
};

function show(view, focus) {
  const from = root.dataset.view;
  if (from === "home" && view !== "home") homeScroll = scrollY;
  root.dataset.view = view;
  themeColor.content = view === "about" ? "#0b0b0b" : "#ffffff";
  document.querySelectorAll("nav [data-go]").forEach(a => {
    if (a.dataset.go === view) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  if (from !== view) scrollTo(0, view === "home" ? homeScroll : 0);
  if (view === "about") typeStory();
  else stopTyping();
  if (focus) document.querySelector(`.v-${view} h1`).focus({ preventScroll: true });
}

document.addEventListener("click", e => {
  const link = e.target.closest("[data-go]");
  if (!link || e.metaKey || e.ctrlKey || e.shiftKey) return;
  e.preventDefault();
  const toWork = link.dataset.go === "work"; // "See work" lands on the project tabs
  const view = toWork ? "home" : link.dataset.go;
  if (view === root.dataset.view) return scrollTo(0, 0);
  show(view, true);
  if (toWork) {
    const work = document.getElementById("projects-and-visuals");
    scrollTo(0, work.getBoundingClientRect().top + scrollY - document.querySelector(".top").offsetHeight - 16);
    fadeVisibleCards();
  }
  location.hash = view;
});
addEventListener("hashchange", () => {
  const view = viewFromHash();
  if (view !== root.dataset.view) show(view, true);
});
show(viewFromHash(), false);

/* Work tabs */
const tabs = [...document.querySelectorAll("[role=tab]")];
function pick(tab) {
  if (tab.getAttribute("aria-selected") === "true") return;
  tabs.forEach(t => {
    const on = t === tab;
    t.setAttribute("aria-selected", on);
    t.tabIndex = on ? 0 : -1;
    document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
  });
  fadeVisibleCards();
}
tabs.forEach((tab, i) => {
  tab.addEventListener("click", () => pick(tab));
  tab.addEventListener("keydown", e => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const next = tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
    next.focus();
    pick(next);
  });
});

/* Both forms write a WhatsApp message */
document.querySelectorAll(".ask").forEach(form => {
  form.addEventListener("submit", e => {
    e.preventDefault();
    const name = form.querySelector("[data-name]").value.trim();
    const kind = form.querySelector("[name=kind]:checked").value;
    const msg = form.querySelector("[data-msg]").value.trim();
    const text = `Hi Arshad, I'm ${name}. I'm looking for ${kind}.` + (msg ? `\n\n${msg}` : "");
    const a = document.createElement("a");
    a.href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`;
    a.target = "_blank";
    a.rel = "noopener";
    a.click();
  });
});
