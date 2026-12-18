// ---------------- Lightbox delle gallerie (Action / People / Places e progetti) ----------------
// - Apertura "dalla miniatura": la foto parte dal punto in cui è stata cliccata
//   nella griglia e cresce fino al centro; chiudendo torna al suo posto.
// - Cambiando foto (frecce, tastiera, swipe) la foto scivola nella
//   direzione giusta.
// - "Previous" / "Next": in hover mostrano l'anteprima della foto vicina.
// - Nei progetti anche la copertina (o le due foto della copertina) si apre:
//   è la prima foto della serie, poi si prosegue con la galleria.
// Le animazioni usano solo transform e opacity (Web Animations API).
document.addEventListener("DOMContentLoaded", function () {
  const lightbox = document.getElementById("lightbox");
  const masonries = Array.from(document.querySelectorAll(".masonry"));
  if (!lightbox || masonries.length === 0) return;

  const lightboxImg = lightbox.querySelector(".lightbox-img");
  const caption = lightbox.querySelector(".lightbox-caption");
  const closeBtn = lightbox.querySelector(".close");
  const prevBtn = lightbox.querySelector(".prev");
  const nextBtn = lightbox.querySelector(".next");
  if (!lightboxImg || !closeBtn || !prevBtn || !nextBtn) return;

  const EASE = "cubic-bezier(0.22, 1, 0.36, 1)"; // stessa curva del resto del sito
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canAnimate = !reduceMotion && typeof lightboxImg.animate === "function";

  // Foto di copertina dei progetti (solo foto: le copertine video restano)
  const covers = Array.from(document.querySelectorAll(".foto-wrapper img"));
  covers.forEach((img) => {
    // Versione grande: la WebP più larga del <source>, come data-large delle
    // foto della galleria; l'originale resta il fallback
    const source = img.parentElement.querySelector("source[srcset]");
    const largest = source?.getAttribute("srcset").split(",").pop().trim().split(/\s+/)[0];
    if (largest) img.dataset.large = largest;
    img.dataset.full = img.getAttribute("src");
    img.classList.add("cover-zoomable");
    // Cornice per l'effetto in hover (zoom e credito, in lightbox.css)
    if (img.parentElement.tagName === "PICTURE") img.parentElement.classList.add("cover-frame");
  });

  let currentIndex = 0;
  let activeMasonry = masonries[0];
  let hideTimer = null;
  let navToken = 0; // per ignorare cambi di foto superati da altri più recenti

  function isOpen() {
    return lightbox.classList.contains("is-open");
  }

  function getImages() {
    return [...covers, ...activeMasonry.querySelectorAll("img")];
  }

  function wrap(i, n) {
    return ((i % n) + n) % n;
  }

  // Versione grande della foto: la WebP 1600 (data-large, messa dai renderer);
  // l'originale (data-full) solo se manca o se la WebP non si carica
  function largeSrc(img) {
    return img.dataset.large || img.dataset.full || img.currentSrc || img.src;
  }

  lightboxImg.addEventListener("error", () => {
    const full = lightboxImg.dataset.full;
    if (full && lightboxImg.getAttribute("src") !== full) lightboxImg.src = full;
  });

  function setImage(images) {
    const img = images[currentIndex];
    lightboxImg.dataset.full = img.dataset.full || img.src;
    lightboxImg.src = largeSrc(img);
    lightboxImg.alt = img.alt;
    if (typeof updatePeekImage === "function") updatePeekImage();
  }

  // ---------- Apertura / chiusura ----------
  // Trasformazione che porta la foto grande sopra la miniatura della griglia
  function transformToThumb(thumb) {
    const t = thumb.getBoundingClientRect();
    const f = lightboxImg.getBoundingClientRect();
    if (!t.width || !f.width) return null;
    const scale = Math.max(t.width / f.width, t.height / f.height);
    const dx = t.left + t.width / 2 - (f.left + f.width / 2);
    const dy = t.top + t.height / 2 - (f.top + f.height / 2);
    return `translate(${dx}px, ${dy}px) scale(${scale})`;
  }

  function isInViewport(el) {
    const r = el.getBoundingClientRect();
    return r.bottom > 0 && r.top < window.innerHeight && r.width > 0;
  }

  function openFrom(thumb) {
    window.clearTimeout(hideTimer);
    setImage(getImages());

    lightbox.style.display = "flex";
    void lightbox.offsetWidth;
    lightbox.classList.add("is-open");

    if (!canAnimate) return;
    const run = () => {
      const from = transformToThumb(thumb);
      if (from) {
        lightboxImg.animate([{ transform: from }, { transform: "none" }], {
          duration: 600,
          easing: EASE,
        });
      } else {
        lightboxImg.animate([{ opacity: 0, transform: "scale(0.94)" }, { opacity: 1, transform: "none" }], {
          duration: 500,
          easing: EASE,
        });
      }
      if (caption) caption.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, delay: 350, fill: "backwards" });
    };
    // Serve la misura finale della foto: se non è ancora pronta si aspetta
    if (lightboxImg.complete && lightboxImg.naturalWidth) run();
    else lightboxImg.addEventListener("load", run, { once: true });
  }

  function closeLightbox() {
    if (!isOpen()) return;
    const duration = parseFloat(getComputedStyle(lightbox).transitionDuration) * 1000 || 0;
    const thumb = getImages()[currentIndex];

    // Torna alla miniatura se è visibile nella pagina, altrimenti dissolvenza
    if (canAnimate && thumb && isInViewport(thumb)) {
      const to = transformToThumb(thumb);
      if (to) {
        lightboxImg.animate([{ transform: "none" }, { transform: to }], {
          duration: 450,
          easing: EASE,
          fill: "forwards",
        });
      }
    }

    lightbox.classList.remove("is-open");
    peekDir = 0;
    peek.classList.remove("is-visible");
    window.clearTimeout(hideTimer);
    hideTimer = window.setTimeout(() => {
      lightbox.style.display = "none";
      lightboxImg.getAnimations().forEach((a) => a.cancel());
      lightboxImg.src = "";
    }, Math.max(duration, canAnimate ? 450 : 0));
  }

  // ---------- Cambio foto ----------
  function goTo(index, direction) {
    const images = getImages();
    if (images.length === 0) return;
    const next = wrap(index, images.length);
    if (next === currentIndex) return;
    const dir = direction || (next > currentIndex ? 1 : -1);
    currentIndex = next;

    if (!canAnimate) {
      setImage(images);
      return;
    }

    const token = ++navToken;
    const out = lightboxImg.animate(
      [{ opacity: 1, transform: "none" }, { opacity: 0, transform: `translateX(${-dir * 40}px)` }],
      { duration: 180, easing: "ease-in", fill: "forwards" }
    );
    out.onfinish = () => {
      if (token !== navToken) return; // nel frattempo è stata chiesta un'altra foto
      setImage(images);
      const show = () => {
        if (token !== navToken) return;
        lightboxImg.getAnimations().forEach((a) => a.cancel());
        lightboxImg.animate(
          [{ opacity: 0, transform: `translateX(${dir * 40}px)` }, { opacity: 1, transform: "none" }],
          { duration: 380, easing: EASE }
        );
      };
      // Entra solo quando la nuova foto è pronta (niente foto a metà)
      if (lightboxImg.decode) lightboxImg.decode().then(show, show);
      else show();
    };
  }

  // ---------- Anteprima di "Previous" / "Next" ----------
  // Con il mouse sopra una delle due scritte compare la foto precedente o
  // successiva, che segue il cursore come in "Some shots". Solo con mouse.
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const peek = document.createElement("div");
  peek.className = "lb-peek";
  peek.setAttribute("aria-hidden", "true");
  const peekImg = document.createElement("img");
  peekImg.alt = "";
  peek.appendChild(peekImg);
  lightbox.appendChild(peek);
  let peekDir = 0; // -1 precedente, 1 successiva, 0 nascosta
  let peekX = 0;
  let peekY = 0;
  let peekTargetX = 0;
  let peekTargetY = 0;
  let peekRunning = false;

  function updatePeekImage() {
    if (!peekDir) return;
    const images = getImages();
    if (images.length < 2) return;
    // La versione già scaricata per la griglia (la WebP scelta dal browser)
    const next = images[wrap(currentIndex + peekDir, images.length)];
    peekImg.src = next.currentSrc || next.src;
  }

  function peekTick() {
    peekX += (peekTargetX - peekX) * 0.2;
    peekY += (peekTargetY - peekY) * 0.2;
    // Centrata sul cursore, ma spostata verso il centro dello schermo per non
    // uscire dal bordo
    peek.style.transform = `translate3d(${peekX - (peekDir > 0 ? 220 : -20)}px, ${peekY - peek.offsetHeight / 2}px, 0)`;
    if (peekDir || Math.abs(peekTargetX - peekX) > 0.5) requestAnimationFrame(peekTick);
    else peekRunning = false;
  }

  if (finePointer) {
    [
      [prevBtn, -1],
      [nextBtn, 1],
    ].forEach(([btn, dir]) => {
      btn.addEventListener("mouseenter", (e) => {
        peekDir = dir;
        peekX = peekTargetX = e.clientX;
        peekY = peekTargetY = e.clientY;
        updatePeekImage();
        peek.classList.add("is-visible");
        if (!peekRunning) {
          peekRunning = true;
          requestAnimationFrame(peekTick);
        }
      });
      btn.addEventListener("mousemove", (e) => {
        peekTargetX = e.clientX;
        peekTargetY = e.clientY;
      });
      btn.addEventListener("mouseleave", () => {
        peekDir = 0;
        peek.classList.remove("is-visible");
      });
    });
  }

  masonries.forEach((masonry) => {
    masonry.addEventListener("click", (e) => {
      const target = e.target;
      if (!(target instanceof HTMLImageElement)) return;
      activeMasonry = masonry;
      const index = getImages().indexOf(target);
      if (index < 0) return;
      currentIndex = index;
      openFrom(target);
    });
  });

  covers.forEach((img) => {
    img.addEventListener("click", () => {
      activeMasonry = masonries[0];
      currentIndex = getImages().indexOf(img);
      openFrom(img);
    });
  });

  closeBtn.addEventListener("click", closeLightbox);
  nextBtn.addEventListener("click", () => goTo(currentIndex + 1, 1));
  prevBtn.addEventListener("click", () => goTo(currentIndex - 1, -1));

  document.addEventListener("keydown", (e) => {
    if (!isOpen()) return;
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowRight") goTo(currentIndex + 1, 1);
    if (e.key === "ArrowLeft") goTo(currentIndex - 1, -1);
  });

  let touchStartX = 0;
  lightbox.addEventListener("touchstart", (e) => {
    touchStartX = e.touches[0].clientX;
  });
  lightbox.addEventListener("touchend", (e) => {
    const touchEndX = e.changedTouches[0].clientX;
    const swipeThreshold = 50;
    if (touchStartX - touchEndX > swipeThreshold) goTo(currentIndex + 1, 1);
    else if (touchEndX - touchStartX > swipeThreshold) goTo(currentIndex - 1, -1);
  });

  lightbox.addEventListener("click", (e) => {
    if (e.target === lightbox) closeLightbox();
  });
});
