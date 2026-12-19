import { useEffect } from 'react';

const REVEAL_SELECTOR = [
  '.premium-section-head',
  '.premium-section-head-simple',
  '.premium-expertise-card',
  '.project-card-exact',
  '.premium-lab-card',
  '.premium-callout',
  '.about-pillar-card',
  '.about-focus-card',
  '.about-fact-card',
  '.article-card',
  '.lab-selector-btn',
  '.contact-aside',
  '.premium-contact',
].join(', ');

const TILT_SELECTOR = '.hero-visual-glow-wrap, .project-card-exact, .premium-expertise-card';

export function useMotion(pathname) {
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return undefined;

    const tracked = new Set();

    const revealNode = (el) => {
      if (!el.classList.contains('is-revealed')) {
        el.classList.add('is-revealed');
        tracked.delete(el);
        observer?.unobserve(el);
      }
    };

    const observer = 'IntersectionObserver' in window
      ? new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (entry.isIntersecting || entry.boundingClientRect.top < window.innerHeight + 80) {
                revealNode(entry.target);
              }
            });
          },
          { threshold: 0, rootMargin: '0px 0px 80px 0px' },
        )
      : null;

    const checkVisible = () => {
      const limit = (window.innerHeight || 900) + 60;
      tracked.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.top < limit && rect.bottom > -200) {
          revealNode(el);
        } else if (rect.bottom < 0) {
          // Already scrolled past — reveal immediately so scrolling back up never shows a blank gap
          revealNode(el);
        }
      });
    };

    const registerElements = () => {
      const nodes = document.querySelectorAll(REVEAL_SELECTOR);
      const limit = (window.innerHeight || 900) + 40;
      let stagger = 0;

      nodes.forEach((el) => {
        if (el.dataset.motionBound) return;
        el.dataset.motionBound = '1';
        el.classList.add('motion-reveal');

        const rect = el.getBoundingClientRect();
        if (!observer || rect.top < limit || rect.bottom < 0) {
          el.classList.add('is-revealed');
        } else {
          const delay = Math.min((stagger % 3) * 55, 110);
          el.style.setProperty('--reveal-delay', `${delay}ms`);
          stagger += 1;
          tracked.add(el);
          observer.observe(el);
        }
      });
    };

    registerElements();

    let scrollRaf = 0;
    const onScroll = () => {
      if (scrollRaf) return;
      scrollRaf = requestAnimationFrame(() => {
        scrollRaf = 0;
        checkVisible();
      });
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    // Watch for async-loaded content (projects, labs, articles fetched from FastAPI)
    const mutationObserver = new MutationObserver(() => {
      registerElements();
      checkVisible();
    });
    const main = document.getElementById('main-content');
    if (main) {
      mutationObserver.observe(main, { childList: true, subtree: true });
    }

    // Safety net: after 900ms, ensure anything currently near/above viewport is revealed
    const safetyTimer = setTimeout(checkVisible, 350);

    // Subtle pointer-driven 3D tilt + spotlight (desktop / fine pointer only)
    const finePointer = window.matchMedia?.('(hover: hover) and (pointer: fine)').matches;
    let activeCard = null;
    let tiltRaf = 0;

    const resetCard = (card) => {
      if (!card) return;
      card.style.removeProperty('--tilt-x');
      card.style.removeProperty('--tilt-y');
      card.style.removeProperty('--spot-x');
      card.style.removeProperty('--spot-y');
      card.classList.remove('is-tilting');
    };

    const onPointerMove = (event) => {
      const card = event.target.closest?.(TILT_SELECTOR);
      if (!card) {
        if (activeCard) {
          resetCard(activeCard);
          activeCard = null;
        }
        return;
      }
      if (activeCard && activeCard !== card) resetCard(activeCard);
      activeCard = card;
      const { clientX, clientY } = event;
      cancelAnimationFrame(tiltRaf);
      tiltRaf = requestAnimationFrame(() => {
        const rect = card.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const px = (clientX - rect.left) / rect.width;
        const py = (clientY - rect.top) / rect.height;
        const maxTilt = card.classList.contains('hero-visual-glow-wrap') ? 4.5 : 5;
        card.style.setProperty('--tilt-x', `${((0.5 - py) * maxTilt * 2).toFixed(2)}deg`);
        card.style.setProperty('--tilt-y', `${((px - 0.5) * maxTilt * 2).toFixed(2)}deg`);
        card.style.setProperty('--spot-x', `${(px * 100).toFixed(1)}%`);
        card.style.setProperty('--spot-y', `${(py * 100).toFixed(1)}%`);
        card.classList.add('is-tilting');
      });
    };

    const onPointerLeave = () => {
      cancelAnimationFrame(tiltRaf);
      if (activeCard) {
        resetCard(activeCard);
        activeCard = null;
      }
    };

    if (finePointer) {
      document.addEventListener('pointermove', onPointerMove, { passive: true });
      document.addEventListener('pointerleave', onPointerLeave, { passive: true });
    }

    return () => {
      clearTimeout(safetyTimer);
      cancelAnimationFrame(scrollRaf);
      cancelAnimationFrame(tiltRaf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      observer?.disconnect();
      mutationObserver.disconnect();
      if (finePointer) {
        document.removeEventListener('pointermove', onPointerMove);
        document.removeEventListener('pointerleave', onPointerLeave);
      }
      if (activeCard) resetCard(activeCard);
    };
  }, [pathname]);
}
