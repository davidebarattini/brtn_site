// ---------------- Pagine progetto e gallerie: animazione di entrata ----------------
// Usato dalle pagine progetto e da Action / People / Places.
// In alto: freccia, titolo e descrizione entrano da sinistra in dissolvenza,
// la copertina dei progetti (foto o video) si allarga ai lati come uno schermo.
// Sotto: foto della galleria, info del progetto, card e footer salgono in
// dissolvenza quando entrano nello schermo, a cascata, come in home. Anche
// "Some shots" fa come in home: le linee si disegnano da sinistra a destra.
// Va caricato nell'<head>: nasconde il contenuto prima che compaia (niente
// lampeggio) e lo fa entrare appena la pagina è pronta.
(function () {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const REVEAL_MS = 1100;
  const STAGGER = 90; // ms tra elementi che entrano insieme
  const MAX_DELAY = 450;

  const html = document.documentElement;
  html.classList.add("pe");
  let galleryShown = false; // vedi gallery:rendered più sotto

  // Stili in motion.css (la Content Security Policy blocca i <style> creati da qui)

  const observer =
    "IntersectionObserver" in window
      ? new IntersectionObserver(
          (entries) => {
            entries
              .filter((e) => e.isIntersecting)
              .sort(
                (a, b) =>
                  a.boundingClientRect.top - b.boundingClientRect.top ||
                  a.boundingClientRect.left - b.boundingClientRect.left
              )
              .forEach((entry, i) => {
                const el = entry.target;
                observer.unobserve(el);
                if (el.classList.contains("gallery-item")) galleryShown = true;
                const delay = Math.min(i * STAGGER, MAX_DELAY);
                el.style.setProperty("--reveal-delay", `${delay}ms`);
                el.classList.add("is-visible");
                // A fine animazione l'elemento torna ai suoi stili (hover…)
                window.setTimeout(() => {
                  el.classList.remove("pe-reveal", "line-reveal", "is-visible");
                  el.style.removeProperty("--reveal-delay");
                }, REVEAL_MS + delay + 100);
              });
          },
          { rootMargin: "0px 0px -8% 0px", threshold: 0.05 }
        )
      : null;

  function reveal(elements, className = "pe-reveal") {
    if (!observer) return;
    elements.forEach((el) => {
      el.classList.add(className);
      observer.observe(el);
    });
  }

  // Quello che sta sotto la galleria: finché le foto non ci sono la pagina è
  // corta e sarebbe già sullo schermo, quindi l'animazione partirebbe (e
  // finirebbe) prima di arrivarci. Si nasconde subito ma si osserva dopo.
  function revealAfterGallery() {
    if (!observer) return;
    const lines = [
      ...Array.from(document.querySelectorAll(".section-divider"), (hr) => hr.parentElement),
      ...document.querySelectorAll(".cat-list li"),
    ];
    // Il footer entra intero: l'ultima riga da sola non comparirebbe mai, a fine
    // pagina non c'è più scroll per farla salire abbastanza
    const blocks = [...document.querySelectorAll(".cat-list-title, footer :has(> .footer-bottom)")];
    lines.forEach((el) => el.classList.add("line-reveal")); // stili in categories.css
    blocks.forEach((el) => el.classList.add("pe-reveal"));

    let observed = false;
    const observe = () => {
      if (observed) return;
      observed = true;
      [...lines, ...blocks].forEach((el) => observer.observe(el));
    };
    if (!document.querySelector("[data-gallery], [data-project-gallery]")) {
      observe();
      return;
    }
    document.addEventListener("gallery:rendered", observe, { once: true });
    window.setTimeout(observe, 3000); // se la galleria non si carica
  }

  function start() {
    // Doppio frame: lo stato iniziale viene disegnato prima di partire
    requestAnimationFrame(() => requestAnimationFrame(() => html.classList.add("pe-go")));
    reveal(document.querySelectorAll(".project-info, .category-card"));
    revealAfterGallery();
  }

  // Le foto della galleria esistono solo dopo che project-gallery-render.js le
  // ha create, e lo script le ricostruisce (font caricati, ridimensionamento).
  // Finché nessuna foto è ancora comparsa si preparano le nuove; dopo no, così
  // ridimensionando la finestra le foto non rifanno l'animazione.
  document.addEventListener("gallery:rendered", () => {
    if (galleryShown) return;
    reveal(document.querySelectorAll(".project-grid .gallery-item, .action-section .gallery-item"));
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
  // Sicurezza: se qualcosa va storto la testata non resta mai nascosta
  window.setTimeout(() => html.classList.add("pe-go"), 3000);
})();
