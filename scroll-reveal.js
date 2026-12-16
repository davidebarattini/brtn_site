// ---------------- Home: comparsa elementi allo scroll ----------------
// Gli elementi sotto la piega partono trasparenti e leggermente spostati in
// basso, poi salgono in dissolvenza quando entrano nel viewport. Gli elementi
// che arrivano insieme (es. card della stessa riga) escono a cascata.
// La linea prima di "Some shots" e quelle di Action/People/Places invece si
// disegnano da sinistra a destra, una volta sola, con la stessa curva della
// linea di scroll della hero; le parole salgono appena dopo.
(function () {
  if (!("IntersectionObserver" in window)) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const SELECTORS = [
    ".section-title",
    ".project-card",
    ".category-card",
    "#more-projects-btn",
    ".footer-top",
    ".footer-bottom",
  ].join(",");

  const LINE_SELECTORS = ".divider-after-cards, .cat-list li";

  const DURATION = 1100; // ms
  const STAGGER = 90; // ms tra un elemento e il successivo
  const MAX_DELAY = 450; // ms
  const WORD_DELAY = 250; // ms tra l'inizio della linea e la parola

  const style = document.createElement("style");
  style.textContent = `
    .reveal {
      opacity: 0;
      transform: translate3d(0, 48px, 0);
      transition:
        opacity ${DURATION}ms cubic-bezier(0.22, 1, 0.36, 1),
        transform ${DURATION}ms cubic-bezier(0.22, 1, 0.36, 1);
      transition-delay: var(--reveal-delay, 0ms);
      will-change: opacity, transform;
    }
    .reveal.is-visible {
      opacity: 1;
      transform: translate3d(0, 0, 0);
    }

    /* Linee che si disegnano. Nella lista il bordo vero resta trasparente
       finché la linea disegnata sopra non è completa, poi torna lui */
    .line-reveal .section-divider,
    .cat-list li.line-reveal a::before,
    .cat-list li.line-reveal:last-child a::after {
      transform: scaleX(0);
      transform-origin: left center;
      transition: transform ${DURATION}ms cubic-bezier(0.65, 0, 0.35, 1) var(--reveal-delay, 0ms);
    }
    .cat-list li.line-reveal a {
      border-color: transparent;
    }
    .cat-list li.line-reveal a::before,
    .cat-list li.line-reveal:last-child a::after {
      content: "";
      position: absolute;
      left: 0;
      right: 0;
      top: -1px;
      height: 1px;
      background: rgba(127, 127, 127, 0.25); /* come il bordo in categories.css */
      pointer-events: none;
    }
    .cat-list li.line-reveal:last-child a::after {
      top: auto;
      bottom: -1px;
    }
    .line-reveal.is-visible .section-divider,
    .cat-list li.line-reveal.is-visible a::before,
    .cat-list li.line-reveal.is-visible:last-child a::after {
      transform: scaleX(1);
    }

    /* Parola e miniatura: salgono mentre la linea si sta disegnando */
    .cat-list li.line-reveal .cat-word,
    .cat-list li.line-reveal .cat-thumb {
      transition:
        opacity ${DURATION - WORD_DELAY}ms cubic-bezier(0.22, 1, 0.36, 1),
        transform ${DURATION - WORD_DELAY}ms cubic-bezier(0.22, 1, 0.36, 1);
      transition-delay: calc(var(--reveal-delay, 0ms) + ${WORD_DELAY}ms);
    }
    .cat-list li.line-reveal:not(.is-visible) .cat-word,
    .cat-list li.line-reveal:not(.is-visible) .cat-thumb {
      opacity: 0;
      transform: translate3d(0, 24px, 0);
    }
  `;
  document.head.appendChild(style);

  const observer = new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter((e) => e.isIntersecting)
        .sort(
          (a, b) =>
            a.boundingClientRect.top - b.boundingClientRect.top ||
            a.boundingClientRect.left - b.boundingClientRect.left
        );

      visible.forEach((entry, i) => {
        const el = entry.target;
        observer.unobserve(el);

        const delay = Math.min(i * STAGGER, MAX_DELAY);
        el.style.setProperty("--reveal-delay", `${delay}ms`);
        el.classList.add("is-visible");

        // A fine animazione l'elemento torna ai suoi stili (hover, transition…)
        window.setTimeout(() => {
          el.classList.remove("reveal", "line-reveal", "is-visible");
          el.style.removeProperty("--reveal-delay");
        }, DURATION + delay + 100);
      });
    },
    { rootMargin: "0px 0px -8% 0px", threshold: 0.05 }
  );

  document.addEventListener("DOMContentLoaded", () => {
    const viewportH = window.innerHeight;
    document.querySelectorAll(`${SELECTORS},${LINE_SELECTORS}`).forEach((el) => {
      const rect = el.getBoundingClientRect();
      const isHidden = rect.width === 0 && rect.height === 0;
      // Già visibile al caricamento (o sopra la piega): lo lasciamo com'è,
      // così non "lampeggia". I progetti nascosti (d-none) invece si animano.
      if (!isHidden && rect.top < viewportH) return;

      el.classList.add(el.matches(LINE_SELECTORS) ? "line-reveal" : "reveal");
      observer.observe(el);
    });
  });
})();
