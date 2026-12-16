// ---------------- Home: titolo della hero ----------------
// 1. "Let's ___ together.": la parola centrale cambia ogni pochi secondi
//    (esce verso l'alto, la nuova entra dal basso; lo spazio si adatta).
// 2. Lettere che prendono peso: con il mouse vicino diventano più "bold",
//    come il logo BRTN, e si scostano leggermente dal cursore. Il peso è
//    simulato con un contorno dello stesso colore
//    (-webkit-text-stroke): non cambia la larghezza delle lettere, quindi la
//    riga non si sposta e il browser non ricalcola l'impaginazione.
(function () {
  const title = document.querySelector(".hero-text h1");
  if (!title) return;

  const WORDS = ["create", "capture", "shoot", "edit", "tell stories"];
  const WORD_MS = 2600; // ogni quanto cambia la parola
  const RADIUS = 160; // px: distanza entro cui le lettere prendono peso
  const MAX_STROKE = 0.07; // em: contorno massimo (≈ bold pieno)
  const MAX_SHIFT = 4; // px: di quanto una lettera si scosta dal cursore
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  const style = document.createElement("style");
  style.textContent = `
    .hero-text h1 .hl {
      display: inline-block;
      -webkit-text-stroke: calc(var(--w, 0) * ${MAX_STROKE}em) currentColor;
      transform: translate(var(--dx, 0px), var(--dy, 0px));
      transition: -webkit-text-stroke-width 0.25s ease, transform 0.35s cubic-bezier(0.22, 1, 0.36, 1);
    }
    /* Area visibile della parola: aperta ai lati e sotto, così le lettere
       che diventano bold o si scostano non vengono tagliate; durante il cambio
       si chiude ai lati, per non far sovrapporre la parola a "together." */
    .hero-word {
      display: inline-block;
      position: relative;
      vertical-align: bottom;
      white-space: nowrap;
      clip-path: inset(-0.2em -0.6em -0.3em -0.6em);
      transition: width 0.6s cubic-bezier(0.22, 1, 0.36, 1);
    }
    .hero-word.is-switching { clip-path: inset(-0.2em 0 -0.3em 0); }
    .hero-word-inner {
      display: inline-block;
      transition: transform 0.6s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.4s ease;
    }
    .hero-word-inner.is-out { transform: translateY(-100%); opacity: 0; }
    .hero-word-inner.is-in-start { transform: translateY(100%); opacity: 0; transition: none; }
  `;
  document.head.appendChild(style);

  // Testo completo per screen reader; le lettere divise restano solo visive
  title.setAttribute("aria-label", "Hi, I’m Davide. Let’s create together.");

  function splitLetters(text) {
    const frag = document.createDocumentFragment();
    for (const ch of text) {
      if (ch === " ") {
        frag.appendChild(document.createTextNode(" "));
      } else {
        const s = document.createElement("span");
        s.className = "hl";
        s.textContent = ch;
        frag.appendChild(s);
      }
    }
    return frag;
  }

  // Ricostruisce il titolo: "Hi, I’m Davide.<br>Let’s [parola] together."
  title.textContent = "";
  const visual = document.createElement("span");
  visual.setAttribute("aria-hidden", "true");
  // Ogni riga sta in un suo contenitore: nell'entrata salgono a cascata
  const addLine = () => {
    const line = document.createElement("span");
    line.className = "hero-line";
    visual.appendChild(line);
    return line;
  };
  addLine().appendChild(splitLetters("Hi, I’m Davide."));
  const secondLine = addLine();
  secondLine.appendChild(splitLetters("Let’s "));
  const word = document.createElement("span");
  word.className = "hero-word";
  const inner = document.createElement("span");
  inner.className = "hero-word-inner";
  inner.appendChild(splitLetters(WORDS[0]));
  word.appendChild(inner);
  secondLine.appendChild(word);
  secondLine.appendChild(splitLetters(" together."));
  title.appendChild(visual);

  // ---------- Entrata all'apertura del sito ----------
  // La classe "intro" la mette lo script in cima a index.html, gli stili sono
  // in style.css. Alla fine si tolgono le classi e tutto torna ai suoi stili.
  const html = document.documentElement;
  let introMs = 0;
  if (html.classList.contains("intro")) {
    introMs = 1500; // durata + ritardo dell'ultimo elemento (style.css)
    // Doppio frame: lo stato iniziale viene disegnato prima di partire
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        html.classList.add("intro-go");
        window.setTimeout(() => {
          html.classList.remove("intro", "intro-go");
        }, introMs);
      })
    );
  }

  // ---------- Parola che cambia ----------
  if (!reduceMotion) {
    let index = 0;
    const measure = (text) => {
      const probe = document.createElement("span");
      probe.style.cssText = "position:absolute;visibility:hidden;white-space:nowrap";
      probe.textContent = text;
      word.appendChild(probe);
      const w = probe.getBoundingClientRect().width;
      probe.remove();
      return w;
    };
    word.style.width = `${measure(WORDS[0])}px`;

    const switchWord = () => {
      if (document.hidden) return;
      index = (index + 1) % WORDS.length;
      const next = WORDS[index];
      word.classList.add("is-switching");
      inner.classList.add("is-out");
      word.style.width = `${measure(next)}px`;
      window.setTimeout(() => word.classList.remove("is-switching"), 1100);
      window.setTimeout(() => {
        inner.textContent = "";
        inner.appendChild(splitLetters(next));
        inner.classList.remove("is-out");
        inner.classList.add("is-in-start");
        // Doppio frame: parte da sotto e sale al suo posto
        requestAnimationFrame(() =>
          requestAnimationFrame(() => inner.classList.remove("is-in-start"))
        );
      }, 400);
    };
    // La prima parola cambia a entrata finita
    window.setTimeout(() => window.setInterval(switchWord, WORD_MS), introMs);

    // Al ridimensionamento la larghezza della parola va rimisurata
    window.addEventListener("resize", () => {
      word.style.width = `${measure(inner.textContent)}px`;
    });
  }

  // ---------- Lettere che prendono peso ----------
  if (!finePointer || reduceMotion) return;


  const hero = document.querySelector(".hero-image") || title;
  let mouseX = 0;
  let mouseY = 0;
  let scheduled = false;

  function update() {
    scheduled = false;
    title.querySelectorAll(".hl").forEach((letter) => {
      const r = letter.getBoundingClientRect();
      const dx = mouseX - (r.left + r.width / 2);
      const dy = mouseY - (r.top + r.height / 2);
      const dist = Math.sqrt(dx * dx + dy * dy);
      const w = Math.max(0, 1 - dist / RADIUS);
      const weight = w * w; // curva morbida
      letter.style.setProperty("--w", weight.toFixed(3));
      // Spostamento in direzione opposta al cursore, più forte da vicino
      const push = dist > 0 ? (weight * MAX_SHIFT) / dist : 0;
      letter.style.setProperty("--dx", `${(-dx * push).toFixed(2)}px`);
      letter.style.setProperty("--dy", `${(-dy * push).toFixed(2)}px`);
    });
  }

  hero.addEventListener("pointermove", (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
    if (!scheduled) {
      scheduled = true;
      requestAnimationFrame(update);
    }
  });

  hero.addEventListener("pointerleave", () => {
    title.querySelectorAll(".hl").forEach((letter) => {
      letter.style.setProperty("--w", "0");
      letter.style.setProperty("--dx", "0px");
      letter.style.setProperty("--dy", "0px");
    });
  });
})();
