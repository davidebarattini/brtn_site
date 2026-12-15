// ---------------- Action / People / Places: foto che segue il cursore ----------------
// Solo con mouse/trackpad. La foto della categoria compare centrata sul
// cursore e lo segue con un leggero ritardo; si aggiorna una volta per
// fotogramma e solo mentre è visibile o in movimento.
(function () {
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

  document.querySelectorAll(".cat-list-section").forEach((section) => {
    const float = section.querySelector(".cat-float");
    if (!float) return;
    const imgs = Array.from(float.querySelectorAll("img"));
    let targetX = 0;
    let targetY = 0;
    let x = 0;
    let y = 0;
    let running = false;

    function tick() {
      x += (targetX - x) * 0.18;
      y += (targetY - y) * 0.18;
      float.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      if (float.classList.contains("is-visible") || Math.abs(targetX - x) + Math.abs(targetY - y) > 0.5) {
        requestAnimationFrame(tick);
      } else {
        running = false;
      }
    }

    section.addEventListener("pointermove", (e) => {
      targetX = e.clientX;
      targetY = e.clientY;
    });

    section.querySelectorAll("[data-cat]").forEach((link) => {
      link.addEventListener("mouseenter", (e) => {
        if (!float.classList.contains("is-visible")) {
          // Compare già sotto il cursore, senza "volare" da dove era rimasta
          x = targetX = e.clientX;
          y = targetY = e.clientY;
          float.style.transform = `translate3d(${x}px, ${y}px, 0)`;
        }
        imgs.forEach((img) => img.classList.toggle("is-active", img.dataset.cat === link.dataset.cat));
        float.classList.add("is-visible");
        if (!running) {
          running = true;
          requestAnimationFrame(tick);
        }
      });
      link.addEventListener("mouseleave", () => float.classList.remove("is-visible"));
    });
  });
})();
