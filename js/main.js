(() => {
  'use strict';

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const morphSection = document.getElementById('dualitas');
  const readProgress = document.getElementById('read-progress');
  const spideyLayer = document.getElementById('morph-spidey-layer');
  const morphSeam = document.getElementById('morph-seam');
  const morphKicker = document.getElementById('morph-kicker');
  const panelPeter = document.getElementById('panel-peter');
  const panelSpidey = document.getElementById('panel-spidey');
  const morphRange = document.getElementById('morph-range');
  const morphPct = document.getElementById('morph-pct');
  const btnPeter = document.getElementById('btn-to-peter');
  const btnSpidey = document.getElementById('btn-to-spidey');
  const navLinks = Array.from(document.querySelectorAll('.site-nav a'));

  // Apply reversible Peter Parker <-> Spider-Man morph state (progress 0..1)
  function applyMorph(progress, syncSlider = true) {
    const p = Math.max(0, Math.min(1, progress));
    const pct = Math.round(p * 100);
    // Diagonal curtain split for organic mask reveal in both directions
    const topEdge = Math.min(100, p * 114);
    const botEdge = Math.max(0, p * 114 - 14);

    if (spideyLayer) {
      spideyLayer.style.clipPath = `polygon(0% 0%, ${topEdge.toFixed(2)}% 0%, ${botEdge.toFixed(2)}% 100%, 0% 100%)`;
    }
    if (morphSeam) {
      morphSeam.style.transform = `translateX(${(p * 100).toFixed(2)}%)`;
      morphSeam.style.opacity = p > 0.02 && p < 0.98 ? '1' : '0';
    }

    const isSpidey = p >= 0.5;
    if (morphSection) {
      morphSection.setAttribute('data-identity', isSpidey ? 'spiderman' : 'peter');
    }

    if (morphKicker) {
      morphKicker.textContent = isSpidey
        ? 'Identitas Ganda · Spider-Man'
        : 'Identitas Ganda · Peter Parker';
    }
    if (panelPeter && panelSpidey) {
      panelPeter.setAttribute('data-state', isSpidey ? 'inactive' : 'active');
      panelSpidey.setAttribute('data-state', isSpidey ? 'active' : 'inactive');
    }
    if (btnPeter && btnSpidey) {
      btnPeter.setAttribute('aria-pressed', String(!isSpidey));
      btnSpidey.setAttribute('aria-pressed', String(isSpidey));
    }
    if (morphPct) {
      morphPct.textContent = `${pct}%`;
    }
    if (syncSlider && morphRange) {
      morphRange.value = String(pct);
    }
  }

  // Wire manual reversible controls (works on mobile, keyboard, and reduced-motion)
  let manualOverride = false;
  let manualTimer = null;

  function setManualMorph(targetProgress) {
    manualOverride = true;
    clearTimeout(manualTimer);
    applyMorph(targetProgress, true);
    manualTimer = setTimeout(() => {
      manualOverride = false;
    }, 1200);
  }

  if (morphRange) {
    morphRange.addEventListener('input', (e) => {
      const val = Number(e.target.value) / 100;
      setManualMorph(val);
    });
  }

  if (btnPeter) {
    btnPeter.addEventListener('click', () => setManualMorph(0));
  }
  if (btnSpidey) {
    btnSpidey.addEventListener('click', () => setManualMorph(1));
  }

  // Initial state: Peter Parker before the mask sweeps in
  applyMorph(0, true);

  // Reading progress bar (compositor-only scaleX)
  function updateReadProgress() {
    if (!readProgress) return;
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = maxScroll > 0 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0;
    readProgress.style.transform = `scaleX(${ratio.toFixed(4)})`;
  }
  window.addEventListener('scroll', updateReadProgress, { passive: true });
  updateReadProgress();

  // Active nav highlighting via IntersectionObserver
  const sections = navLinks
    .map((link) => document.querySelector(link.getAttribute('href')))
    .filter(Boolean);

  if ('IntersectionObserver' in window && sections.length) {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const id = `#${entry.target.id}`;
            navLinks.forEach((a) => {
              a.setAttribute('aria-current', a.getAttribute('href') === id ? 'true' : 'false');
            });
          }
        }
      },
      { rootMargin: '-40% 0px -50% 0px' }
    );
    sections.forEach((sec) => observer.observe(sec));
  }

  // Guard GSAP + Lenis setup for reduced motion or offline CDN fallback
  if (prefersReduced || typeof window.gsap === 'undefined' || typeof window.ScrollTrigger === 'undefined') {
    return;
  }

  const { gsap, ScrollTrigger } = window;
  gsap.registerPlugin(ScrollTrigger);

  // Lenis smooth scroll synced cleanly with GSAP ticker
  if (typeof window.Lenis !== 'undefined') {
    const lenis = new window.Lenis({
      duration: 1.1,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });
    lenis.on('scroll', () => {
      ScrollTrigger.update();
      updateReadProgress();
    });
    gsap.ticker.add((time) => {
      lenis.raf(time * 1000);
    });
    gsap.ticker.lagSmoothing(0);
  }

  // 1. Multi-Plane Parallax Scrolling (GPU translateY only)
  document.querySelectorAll('[data-parallax-speed]').forEach((el) => {
    const speed = Number(el.getAttribute('data-parallax-speed')) || 0;
    gsap.to(el, {
      yPercent: speed * 100,
      ease: 'none',
      scrollTrigger: {
        trigger: el.closest('section') || el,
        start: 'top bottom',
        end: 'bottom top',
        scrub: true,
      },
    });
  });

  // 2. Scroll-Triggered Curtain Unmasking for Biography Chapters & Doomsday Plate
  document.querySelectorAll('.reveal-curtain').forEach((el) => {
    gsap.fromTo(
      el,
      { clipPath: 'inset(12% 0% 0% 0%)', y: 24, opacity: 0.25 },
      {
        clipPath: 'inset(0% 0% 0% 0%)',
        y: 0,
        opacity: 1,
        duration: 0.9,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: el,
          start: 'top 84%',
          once: true,
        },
      }
    );
  });

  // 3. Desktop Pinned Choreography: Reversible Morph & Horizontal Scroll Track
  const mm = gsap.matchMedia();

  mm.add('(min-width: 961px)', () => {
    // Reversible Peter Parker <-> Spider-Man pinned scrollytelling
    ScrollTrigger.create({
      trigger: '#morph-pin',
      start: 'top top',
      end: '+=160%',
      pin: true,
      scrub: 0.6,
      onUpdate: (self) => {
        if (!manualOverride) {
          applyMorph(self.progress, true);
        }
      },
    });

    // Horizontal Scroll for the 3 Main Spider-Man Variants
    const track = document.getElementById('variants-track');
    const fill = document.getElementById('variants-progress-fill');
    if (track) {
      const getScrollAmount = () => Math.max(0, track.scrollWidth - window.innerWidth + 48);

      gsap.to(track, {
        x: () => -getScrollAmount(),
        ease: 'none',
        scrollTrigger: {
          trigger: '#variants-pin',
          start: 'top top',
          end: () => `+=${getScrollAmount()}`,
          pin: true,
          scrub: 0.9,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            if (fill) {
              fill.style.transform = `scaleX(${self.progress.toFixed(4)})`;
            }
          },
        },
      });
    }
  });

  // Mobile (< 961px): scrub morph smoothly without pinning so touch scroll stays native
  mm.add('(max-width: 960px)', () => {
    ScrollTrigger.create({
      trigger: '#dualitas',
      start: 'top 65%',
      end: 'bottom 45%',
      scrub: 0.5,
      onUpdate: (self) => {
        if (!manualOverride) {
          applyMorph(self.progress, true);
        }
      },
    });
  });
})();
