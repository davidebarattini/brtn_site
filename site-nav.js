(function () {
  function initSiteNav(options) {
    options = options || {};
    const galleryDropdown = !!options.galleryDropdown;

    const navbar = document.querySelector(".custom-navbar");
    const portfolioDropdown = document.querySelector(".nav-item.dropdown");
    const scrollIndicator = document.querySelector(".scroll-indicator");

    const dropdownMenus = galleryDropdown
      ? document.querySelectorAll(".dropdown-menu")
      : [];

    let navbarScrolled = null;
    let indicatorHidden = null;

    function updateDropdownBackground() {
      if (!galleryDropdown || !navbar) return;
      const scrolled = navbar.classList.contains("scrolled");
      const bg = scrolled ? "rgba(0,0,0,0.8)" : "rgba(0,0,0,0.4)";
      dropdownMenus.forEach((menu) => {
        menu.style.backgroundColor = bg;
      });
    }

    let hoverTimeout;

    function setupDropdown() {
      if (!portfolioDropdown) return;
      const dropdownMenu = portfolioDropdown.querySelector(".dropdown-menu");
      const portfolioLink = portfolioDropdown.querySelector("#portfolioDropdown");
      if (!dropdownMenu || !portfolioLink) return;

      if (galleryDropdown) {
        dropdownMenu.style.marginTop = "16px";
      }

      portfolioLink.addEventListener("click", (e) => e.preventDefault());

      function showDropdown() {
        dropdownMenu.style.display = "block";
        dropdownMenu.style.opacity = "1";
        dropdownMenu.style.visibility = "visible";
        if (galleryDropdown) {
          dropdownMenu.style.backdropFilter = "blur(6px)";
          dropdownMenu.style.webkitBackdropFilter = "blur(6px)";
        }
      }

      function hideDropdown() {
        dropdownMenu.style.display = "none";
        dropdownMenu.style.opacity = "0";
        dropdownMenu.style.visibility = "hidden";
      }

      portfolioDropdown.addEventListener("mouseenter", () => {
        clearTimeout(hoverTimeout);
        showDropdown();
      });
      portfolioDropdown.addEventListener("mouseleave", () => {
        hoverTimeout = setTimeout(hideDropdown, 150);
      });
    }

    function setupMobileMenu() {
      const toggler = document.querySelector(".custom-toggler");
      const mobileMenu = document.querySelector(".mobile-menu");
      const closeBtn = document.querySelector(".mobile-menu .close-menu");
      if (!toggler || !mobileMenu || !closeBtn) return;

      // "Some shots": su desktop si apre col mouse (solo CSS); su telefono e
      // tablet si apre e chiude toccando la voce, con il + e il −
      const subToggle = mobileMenu.querySelector(".submenu-toggle");
      const subItem = subToggle && subToggle.closest(".has-submenu");
      function setSubmenu(open) {
        if (!subItem) return;
        subItem.classList.toggle("is-open", open);
        subToggle.setAttribute("aria-expanded", open ? "true" : "false");
      }
      if (subToggle) {
        subToggle.addEventListener("click", () => {
          setSubmenu(!subItem.classList.contains("is-open"));
        });
      }

      function setMenu(open) {
        if (!open) setSubmenu(false);
        mobileMenu.classList.toggle("active", open);
        toggler.classList.toggle("active", open);
        // Blocca lo scroll della pagina mentre il menu copre tutto
        document.body.classList.toggle("menu-open", open);
        toggler.setAttribute("aria-expanded", open ? "true" : "false");
      }

      toggler.addEventListener("click", () => {
        setMenu(!mobileMenu.classList.contains("active"));
      });
      closeBtn.addEventListener("click", () => setMenu(false));

      mobileMenu.querySelectorAll("a").forEach((link) => {
        link.addEventListener("click", () => setMenu(false));
      });

      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") setMenu(false);
      });
    }

    let scrollScheduled = false;
    function handleScrollFrame() {
      const scrollY = window.scrollY;

      if (navbar) {
        const shouldScrolled = scrollY > 50;
        if (navbarScrolled !== shouldScrolled) {
          navbarScrolled = shouldScrolled;
          navbar.classList.toggle("scrolled", shouldScrolled);
          if (galleryDropdown) updateDropdownBackground();
        }
      }

      if (scrollIndicator) {
        const hide = scrollY > 100;
        if (indicatorHidden !== hide) {
          indicatorHidden = hide;
          scrollIndicator.style.opacity = hide ? "0" : "1";
          scrollIndicator.style.pointerEvents = hide ? "none" : "auto";
          // Tornando su l'animazione della linea riparte da capo: mentre era
          // nascosta il browser può averla messa in pausa e non riprenderla
          const fill = scrollIndicator.querySelector(".scroll-indicator-fill");
          if (!hide && fill) {
            fill.style.animation = "none";
            void fill.offsetWidth; // forza il ricalcolo prima di ripartire
            fill.style.animation = "";
          }
        }
      }
    }

    window.addEventListener(
      "scroll",
      () => {
        if (scrollScheduled) return;
        scrollScheduled = true;
        requestAnimationFrame(() => {
          scrollScheduled = false;
          handleScrollFrame();
        });
      },
      { passive: true }
    );

    // Freccia "indietro" dei progetti: torna alla pagina precedente se arriva
    // dal sito, altrimenti segue il link (home)
    function setupBackLink() {
      const backLink = document.querySelector(".back-link");
      if (!backLink) return;
      backLink.addEventListener("click", (e) => {
        let fromSite = false;
        try {
          fromSite = new URL(document.referrer).origin === window.location.origin;
        } catch {
          fromSite = false;
        }
        if (fromSite && window.history.length > 1) {
          e.preventDefault();
          window.history.back();
        }
      });
    }

    setupDropdown();
    setupMobileMenu();
    setupBackLink();

    if (galleryDropdown && navbar) {
      updateDropdownBackground();
    }
  }

  window.initSiteNav = initSiteNav;

  document.addEventListener("DOMContentLoaded", function () {
    initSiteNav({
      galleryDropdown: document.body.classList.contains("gallery-page"),
    });
  });
})();
