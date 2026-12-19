// ---------------- Action / People / Places: foto che segue il cursore ----------------
// Vale per la sezione "Some shots" in fondo alle pagine e per le stesse voci
// nel menu. Solo con mouse/trackpad: la foto compare centrata sul cursore e
// lo segue con un leggero ritardo, aggiornata una volta per fotogramma e solo
// mentre è visibile o in movimento.
// A ogni passaggio compare una foto a caso della galleria di quella categoria
// (diversa dalla precedente); finché gli elenchi non sono pronti si usa la
// foto della card. Si usa la miniatura leggera (img/thumbs/) se c'è, e il
// riquadro prende il formato della foto: verticale o orizzontale.
(function () {
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

  // Elenchi delle foto delle gallerie, scaricati quando la sezione si avvicina
  const GALLERIES = { action: "action", people: "people", places: "places" };
  const pools = {};
  const lastPick = {};
  let poolsPromise = null;

  function loadPools() {
    if (poolsPromise) return poolsPromise;
    poolsPromise = Promise.all(Object.entries(GALLERIES).map(([cat, key]) =>
      fetch(`/galleries/${key}.json`, { cache: "no-cache" })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          const images = Array.isArray(data?.images) ? data.images : [];
          if (images.length) pools[cat] = images.map((img) => `/${img.thumb || img.src}`);
        })
        .catch(() => {})
    ));
    return poolsPromise;
  }

  // Foto a caso della categoria, mai uguale all'ultima mostrata
  function randomPhoto(cat) {
    const pool = pools[cat];
    if (!pool || pool.length === 0) return null;
    let pick = pool[Math.floor(Math.random() * pool.length)];
    if (pool.length > 1) {
      while (pick === lastPick[cat]) pick = pool[Math.floor(Math.random() * pool.length)];
    }
    lastPick[cat] = pick;
    return pick;
  }

  document.querySelectorAll(".cat-list-section, [data-cat-float]").forEach((section) => {
    const float = section.querySelector(".cat-float");
    if (!float) return;
    const imgs = Array.from(float.querySelectorAll("img"));
    // Le foto della cornice partono dalla WebP 800 della card: se non si
    // carica si usa il JPG (data-fallback)
    imgs.forEach((i) => {
      i.addEventListener("error", () => {
        const fallback = i.dataset.fallback;
        if (fallback && !i.src.endsWith(fallback)) i.src = fallback;
      });
    });
    let targetX = 0;
    let targetY = 0;
    let x = 0;
    let y = 0;
    let running = false;
    let hoverToken = 0;
    let activeLink = null; // voce sotto il cursore, se c'è
    let cleanupTimer = 0;
    const ready = {};   // prossima foto di ogni voce, già scaricata e decodificata
    const pending = {}; // foto in preparazione
    const shown = {};   // ultima foto mostrata per ogni voce

    // Prepara in anticipo la prossima foto: al passaggio del mouse è già pronta
    function prepare(cat) {
      if (ready[cat] || pending[cat]) return;
      pending[cat] = loadPools().then(() => {
        const src = randomPhoto(cat);
        if (!src) return;
        const photo = new Image();
        photo.alt = "";
        photo.dataset.temp = "";
        photo.src = src;
        return photo.decode().then(() => { ready[cat] = photo; });
      }).catch(() => {}).then(() => { pending[cat] = null; });
    }

    function prepareAll() {
      imgs.forEach((i) => {
        i.loading = "eager"; // foto della card: riserva se la prossima non è pronta
        prepare(i.dataset.cat);
      });
    }

    // Parte quando la sezione si avvicina allo schermo (o si apre il menu)
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver((entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        io.disconnect();
        prepareAll();
      }, { rootMargin: "800px 0px" });
      io.observe(section);
    }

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

    // Verticale o orizzontale secondo la foto da mostrare (source: l'immagine
    // caricata da cui leggere le dimensioni)
    function setShape(source) {
      if (!source || !source.naturalWidth) return;
      const landscape = source.naturalWidth > source.naturalHeight;
      float.classList.toggle("is-landscape", landscape);
      float.classList.toggle("is-portrait", !landscape);
    }

    function show(img, source = img) {
      const activate = () =>
        float.querySelectorAll("img").forEach((i) => i.classList.toggle("is-active", i === img));
      if (!float.classList.contains("is-visible")) {
        // Da nascosta cambia formato di colpo: niente riquadro che si
        // allarga o si stringe mentre compare
        // e la foto è già piena: sfuma solo il riquadro
        float.classList.add("snap");
        setShape(source);
        activate();
        void float.offsetWidth;
        float.classList.remove("snap");
      } else {
        setShape(source);
        activate();
      }
      float.classList.add("is-visible");
      // Le foto aggiunte per i passaggi precedenti, ormai sparite, si tolgono
      clearTimeout(cleanupTimer);
      cleanupTimer = setTimeout(() => {
        float.querySelectorAll("img[data-temp]:not(.is-active)").forEach((i) => i.remove());
      }, 700);
      if (!running) {
        running = true;
        requestAnimationFrame(tick);
      }
    }

    function hide() {
      hoverToken += 1;
      activeLink = null;
      float.classList.remove("is-visible");
    }

    section.addEventListener("pointermove", (e) => {
      targetX = e.clientX;
      targetY = e.clientY;
    });

    // "mouseleave" a volte non arriva: la foto non deve restare appesa.
    // Il mouse si è mosso fuori dalla voce
    document.addEventListener("pointermove", (e) => {
      if (activeLink && !activeLink.contains(e.target)) hide();
    }, { passive: true });
    // Scroll con la rotella senza muovere il mouse: la voce scivola via
    window.addEventListener("scroll", () => {
      if (!activeLink) return;
      const el = document.elementFromPoint(targetX, targetY);
      if (!el || !activeLink.contains(el)) hide();
    }, { passive: true });
    // Mouse fuori dalla finestra, cambio scheda, ritorno con "indietro"
    // (la pagina tornerebbe com'era, con la foto ancora visibile)
    document.documentElement.addEventListener("mouseleave", () => activeLink && hide());
    window.addEventListener("blur", () => activeLink && hide());
    window.addEventListener("pagehide", hide);
    window.addEventListener("pageshow", hide);

    section.querySelectorAll("[data-cat]").forEach((link) => {
      link.addEventListener("mouseenter", (e) => {
        const cat = link.dataset.cat;
        const img = imgs.find((i) => i.dataset.cat === cat);
        if (!img) return;
        activeLink = link;
        if (!float.classList.contains("is-visible")) {
          // Compare già sotto il cursore, senza "volare" da dove era rimasta
          x = targetX = e.clientX;
          y = targetY = e.clientY;
          float.style.transform = `translate3d(${x}px, ${y}px, 0)`;
        }
        const token = ++hoverToken;
        let revealed = false;
        const reveal = () => {
          if (revealed || token !== hoverToken) return; // il mouse è già su un'altra voce
          revealed = true;
          // Foto nuova se è pronta, altrimenti l'ultima vista o quella della
          // card: mai aspettare il download. Ogni foto è un <img> a sé, così
          // quella che sta svanendo non cambia di colpo
          const photo = ready[cat] || shown[cat] || img;
          if (photo === ready[cat]) {
            ready[cat] = null;
            shown[cat] = photo;
          }
          if (photo.parentNode !== float) {
            float.appendChild(photo);
            void photo.offsetWidth; // parte da trasparente, poi sfuma
          }
          show(photo);
          prepare(cat); // la foto per il prossimo passaggio
        };
        if (ready[cat] || shown[cat] || (img.complete && img.naturalWidth)) {
          reveal();
        } else {
          // Nemmeno la foto della card è arrivata: si mostra la prima pronta
          prepareAll();
          img.addEventListener("load", reveal, { once: true });
          pending[cat]?.then(reveal);
        }
      });
      link.addEventListener("mouseleave", hide);
    });
  });
})();
