/* ========================================
   Portfolio — Interactive JavaScript
   Bhanu Pratap Singh Bhadauria
   ======================================== */

document.addEventListener("DOMContentLoaded", () => {
  // Initialize Lucide icons
  if (typeof lucide !== "undefined") {
    lucide.createIcons();
  }

  // ============================
  // Navigation — scroll behavior
  // ============================
  const nav = document.getElementById("nav");
  const sections = document.querySelectorAll(".section, .hero");
  const navLinks = document.querySelectorAll(".nav__link");
  let lastScroll = 0;

  function handleNavScroll() {
    const scrollY = window.scrollY;

    // Add glass effect after scrolling past hero
    if (scrollY > 80) {
      nav.classList.add("nav--scrolled");
    } else {
      nav.classList.remove("nav--scrolled");
    }

    lastScroll = scrollY;
  }

  // Active section tracking
  function updateActiveNav() {
    const scrollPos = window.scrollY + window.innerHeight / 3;

    sections.forEach((section) => {
      const id = section.getAttribute("id");
      if (!id) return;
      const link = document.querySelector(`.nav__link[href="#${id}"]`);
      if (!link) return;

      const top = section.offsetTop;
      const height = section.offsetHeight;

      if (scrollPos >= top && scrollPos < top + height) {
        navLinks.forEach((l) => l.classList.remove("nav__link--active"));
        link.classList.add("nav__link--active");
      }
    });
  }

  window.addEventListener("scroll", () => {
    handleNavScroll();
    updateActiveNav();
  }, { passive: true });

  handleNavScroll();

  // ============================
  // Mobile menu
  // ============================
  const navToggle = document.getElementById("navToggle");
  const mobileMenu = document.getElementById("mobileMenu");
  const mobileLinks = document.querySelectorAll(".mobile-menu__link");

  function toggleMobileMenu() {
    const isOpen = navToggle.classList.toggle("is-open");
    mobileMenu.classList.toggle("is-open", isOpen);
    mobileMenu.setAttribute("aria-hidden", !isOpen);
    navToggle.setAttribute("aria-expanded", isOpen);
    document.body.style.overflow = isOpen ? "hidden" : "";
  }

  navToggle.addEventListener("click", toggleMobileMenu);

  mobileLinks.forEach((link) => {
    link.addEventListener("click", () => {
      if (mobileMenu.classList.contains("is-open")) {
        toggleMobileMenu();
      }
    });
  });

  // Close mobile menu on Escape
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && mobileMenu.classList.contains("is-open")) {
      toggleMobileMenu();
    }
  });


  // ============================
  // Scroll reveal (IntersectionObserver)
  // ============================
  const revealElements = document.querySelectorAll(".reveal");

  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          revealObserver.unobserve(entry.target);
        }
      });
    },
    {
      threshold: 0.12,
      rootMargin: "0px 0px -40px 0px",
    }
  );

  revealElements.forEach((el) => revealObserver.observe(el));


  // ============================
  // Hero pointer-reactive glow
  // ============================
  const hero = document.querySelector(".hero");
  const heroGlow = document.getElementById("heroGlow");

  if (hero && heroGlow && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    hero.addEventListener("pointermove", (e) => {
      const rect = hero.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      hero.style.setProperty("--mouse-x", `${x}px`);
      hero.style.setProperty("--mouse-y", `${y}px`);
    });
  }


  // ============================
  // Back to top
  // ============================
  const backToTop = document.getElementById("backToTop");

  if (backToTop) {
    const backToTopObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            backToTop.classList.remove("is-visible");
          } else {
            backToTop.classList.add("is-visible");
          }
        });
      },
      { threshold: 0 }
    );

    backToTopObserver.observe(hero);

    backToTop.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }


  // ============================
  // Footer year
  // ============================
  const footerYear = document.getElementById("footerYear");
  if (footerYear) {
    footerYear.textContent = new Date().getFullYear();
  }


  // ============================
  // Smooth scroll for anchors
  // ============================
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener("click", (e) => {
      const targetId = anchor.getAttribute("href");
      if (targetId === "#") return;

      const target = document.querySelector(targetId);
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: "smooth" });
      }
    });
  });


  // ============================
  // Typing-style counter animation for hero stats
  // ============================
  const statNumbers = document.querySelectorAll(".hero__stat-number");

  const counterObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          animateCounter(entry.target);
          counterObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.5 }
  );

  statNumbers.forEach((el) => counterObserver.observe(el));

  function animateCounter(el) {
    const text = el.textContent.trim();
    const hasPlus = text.includes("+");
    const num = parseInt(text.replace(/\D/g, ""), 10);

    if (isNaN(num)) return;

    const duration = 1200;
    const startTime = performance.now();

    function update(now) {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(eased * num);

      el.textContent = current + (hasPlus ? "+" : "");

      if (progress < 1) {
        requestAnimationFrame(update);
      }
    }

    requestAnimationFrame(update);
  }
});
