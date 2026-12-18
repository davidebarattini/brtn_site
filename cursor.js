// ---------------- Cursore: puntino bianco come il punto di "BRTN." ----------------
// Solo con mouse/trackpad (su touch resta il comportamento normale).
// Leggero: un solo elemento fisso spostato con transform, aggiornato al massimo
// una volta per fotogramma; nessun calcolo di impaginazione.
// Qui anche l'effetto sul logo: le lettere di BRTN. si scostano dal cursore e
// si ingrandiscono appena, come le lettere del titolo in home.
(function () {
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

  // Stili in motion.css (la Content Security Policy blocca i <style> creati da qui)

  const dot = document.createElement("div");
  dot.className = "cursor-dot";
  dot.setAttribute("aria-hidden", "true");
  dot.innerHTML = '<div class="cursor-dot-inner"></div>';

  // Elementi su cui il punto si ingrandisce
  const INTERACTIVE = "a, button:not(.submenu-toggle), [role='button'], .gallery-item img, .masonry img, .cover-zoomable, .project-card";

  // Lettere del logo, in pixel dell'immagine originale (1005×400): B, R, T, N, .
  // I tagli stanno a metà tra una lettera e l'altra
  const LOGO_W = 1005;
  const LOGO_CUTS = [0, 232, 452, 674, 925, 1005];
  const LOGO_RADIUS = 90; // px: distanza entro cui le lettere reagiscono
  const LOGO_SHIFT = 3; // px: spostamento massimo
  const LOGO_SCALE = 0.1; // ingrandimento massimo (10%)
  let logoLetters = [];

  function setupLogos() {
    document.querySelectorAll(".navbar-brand img, .menu-logo img").forEach((img) => {
      if (!/logo_white\.png/.test(img.getAttribute("src") || "")) return;
      // Serve la larghezza reale: se l'immagine non è ancora caricata si aspetta
      if (img.complete && img.naturalWidth) splitLogo(img);
      else img.addEventListener("load", () => splitLogo(img), { once: true });
    });
  }

  function splitLogo(img) {
    {
      const width = img.getBoundingClientRect().width || img.width;
      if (!width) return;
      const scale = width / LOGO_W;
      const wrap = document.createElement("span");
      wrap.className = "logo-fx";
      img.parentNode.insertBefore(wrap, img);
      wrap.appendChild(img);
      for (let i = 0; i < LOGO_CUTS.length - 1; i += 1) {
        const left = LOGO_CUTS[i] * scale;
        const letter = document.createElement("span");
        letter.className = "logo-fx-letter";
        letter.setAttribute("aria-hidden", "true");
        letter.style.left = `${left}px`;
        letter.style.width = `${(LOGO_CUTS[i + 1] - LOGO_CUTS[i]) * scale}px`;
        letter.style.backgroundImage = `url("${img.currentSrc || img.src}")`;
        letter.style.backgroundSize = `${width}px 100%`;
        letter.style.backgroundPosition = `-${left}px 0`;
        wrap.appendChild(letter);
        logoLetters.push(letter);
      }
    }
  }

  function updateLogos() {
    logoLetters.forEach((letter) => {
      const r = letter.getBoundingClientRect();
      if (!r.width) return; // logo non visibile (es. menu chiuso)
      const dx = x - (r.left + r.width / 2);
      const dy = y - (r.top + r.height / 2);
      const dist = Math.sqrt(dx * dx + dy * dy);
      const w = Math.max(0, 1 - dist / LOGO_RADIUS);
      const weight = w * w;
      const push = dist > 0 ? (weight * LOGO_SHIFT) / dist : 0;
      letter.style.setProperty("--dx", `${(-dx * push).toFixed(2)}px`);
      letter.style.setProperty("--dy", `${(-dy * push).toFixed(2)}px`);
      letter.style.setProperty("--s", (1 + weight * LOGO_SCALE).toFixed(3));
    });
  }

  let x = 0;
  let y = 0;
  let scheduled = false;

  function render() {
    scheduled = false;
    dot.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    // Le lettere si calcolano solo con il cursore nella parte alta della pagina
    if (logoLetters.length && y < 140) updateLogos();
    else if (logoLetters.length && logoActive) resetLogos();
    logoActive = y < 140;
  }

  let logoActive = false;
  function resetLogos() {
    logoLetters.forEach((letter) => {
      letter.style.setProperty("--dx", "0px");
      letter.style.setProperty("--dy", "0px");
      letter.style.setProperty("--s", "1");
    });
  }

  function onMove(e) {
    x = e.clientX;
    y = e.clientY;
    dot.classList.add("is-visible");
    if (!scheduled) {
      scheduled = true;
      requestAnimationFrame(render);
    }
  }

  function init() {
    setupLogos();
    document.body.appendChild(dot);
    document.documentElement.classList.add("has-dot-cursor");

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", () => dot.classList.add("is-down"));
    window.addEventListener("pointerup", () => dot.classList.remove("is-down"));

    document.addEventListener("pointerover", (e) => {
      dot.classList.toggle("is-hover", !!(e.target.closest && e.target.closest(INTERACTIVE)));
    });

    // Fuori dalla finestra (o sopra un video incorporato) il punto sparisce
    document.addEventListener("pointerleave", () => dot.classList.remove("is-visible"));
    window.addEventListener("blur", () => dot.classList.remove("is-visible"));
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
