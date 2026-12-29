import React, { useEffect, useRef, useState, useCallback } from 'react';
import { ArrowUpIcon, GithubIcon, LinkedinIcon, MailIcon } from '../Common/Icons';
import { personalInfo } from '../../data/skills';
import { getLenis } from '../../hooks/useLenis';
import { useReducedMotion } from '../../hooks/useReducedMotion';

const FULL_NAME = 'DIPANSHU JAISWAL';
const FIRST_NAME = 'DIPANSHU';
const LAST_NAME = 'JAISWAL';
const REF_FONT_SIZE = 100;

function getLetterClass(index, activeIndex) {
  if (activeIndex === null) return '';
  const dist = Math.abs(index - activeIndex);
  if (dist === 0) return 'is-hovered';
  if (dist === 1) return 'is-neighbor-1';
  if (dist === 2) return 'is-neighbor-2';
  return '';
}

export const Footer = () => {
  const prefersReducedMotion = useReducedMotion();
  const wrapRef = useRef(null);
  const line1Ref = useRef(null);
  const line2Ref = useRef(null);
  const waveTimersRef = useRef([]);
  const hasPlayedWaveRef = useRef(false);

  const [isMobileStacked, setIsMobileStacked] = useState(
    typeof window !== 'undefined' ? window.innerWidth < 640 : false
  );
  const [lineSizes, setLineSizes] = useState({ line1: 96, line2: 96 });
  const [activeIndex, setActiveIndex] = useState(null);

  const lastWidthRef = useRef(0);
  const rafRef = useRef(null);

  const measureAndFit = useCallback((force = false) => {
    const wrap = wrapRef.current;
    if (!wrap) return;

    const availableWidth = wrap.clientWidth;
    if (availableWidth <= 0) return;

    // Ignore height-only ResizeObserver notifications to avoid feedback loops
    if (!force && Math.abs(availableWidth - lastWidthRef.current) < 1) return;
    lastWidthRef.current = availableWidth;

    const stacked = window.innerWidth < 640;
    setIsMobileStacked((prev) => (prev === stacked ? prev : stacked));

    const fitElement = (el) => {
      if (!el) return REF_FONT_SIZE;
      const prevSize = el.style.fontSize;
      const prevWidth = el.style.width;
      const prevDisplay = el.style.display;
      el.style.width = 'auto';
      el.style.display = 'inline-block';
      el.style.fontSize = `${REF_FONT_SIZE}px`;
      const measured = el.getBoundingClientRect().width;
      el.style.width = prevWidth;
      el.style.display = prevDisplay;
      el.style.fontSize = prevSize;
      if (measured <= 0) return REF_FONT_SIZE;
      // Slight 0.992 safety factor prevents sub-pixel right-edge clipping
      return Math.max(16, (availableWidth / measured) * REF_FONT_SIZE * 0.992);
    };

    const nextSizes = stacked
      ? { line1: fitElement(line1Ref.current), line2: fitElement(line2Ref.current) }
      : (() => {
          const s1 = fitElement(line1Ref.current);
          return { line1: s1, line2: s1 };
        })();

    setLineSizes((prev) => {
      if (
        Math.abs(prev.line1 - nextSizes.line1) < 0.5 &&
        Math.abs(prev.line2 - nextSizes.line2) < 0.5
      ) {
        return prev;
      }
      return nextSizes;
    });
  }, []);

  const scheduleMeasure = useCallback((force = false) => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      measureAndFit(force);
    });
  }, [measureAndFit]);

  useEffect(() => {
    scheduleMeasure(true);

    const wrap = wrapRef.current;
    let ro;
    if (wrap && typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => scheduleMeasure(false));
      ro.observe(wrap);
    }

    const handleResize = () => scheduleMeasure(false);
    window.addEventListener('resize', handleResize);

    let cancelled = false;
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) scheduleMeasure(true);
      });
    }

    return () => {
      cancelled = true;
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      window.removeEventListener('resize', handleResize);
      if (ro) ro.disconnect();
    };
  }, [scheduleMeasure, isMobileStacked]);

  // One-time slow wave on touch devices when scrolled into view
  useEffect(() => {
    if (prefersReducedMotion || hasPlayedWaveRef.current) return;
    const isTouch =
      typeof window !== 'undefined' &&
      ('ontouchstart' in window ||
        navigator.maxTouchPoints > 0 ||
        window.matchMedia('(pointer: coarse)').matches);
    if (!isTouch) return;

    const wrap = wrapRef.current;
    if (!wrap || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || hasPlayedWaveRef.current) return;
        hasPlayedWaveRef.current = true;
        observer.disconnect();

        const total = FULL_NAME.length;
        for (let i = 0; i < total; i++) {
          const timer = setTimeout(() => setActiveIndex(i), i * 85);
          waveTimersRef.current.push(timer);
        }
        const clearTimer = setTimeout(() => setActiveIndex(null), total * 85 + 450);
        waveTimersRef.current.push(clearTimer);
      },
      { threshold: 0.25 }
    );

    observer.observe(wrap);

    return () => {
      observer.disconnect();
      waveTimersRef.current.forEach((t) => clearTimeout(t));
      waveTimersRef.current = [];
    };
  }, [prefersReducedMotion]);

  const handleLetterEnter = (idx) => {
    if (prefersReducedMotion) return;
    setActiveIndex(idx);
  };

  const handleLetterLeave = () => {
    if (prefersReducedMotion) return;
    setActiveIndex(null);
  };

  const handleLetterTap = (idx) => {
    if (prefersReducedMotion) return;
    setActiveIndex((prev) => (prev === idx ? null : idx));
  };

  const scrollToTop = () => {
    const lenis = getLenis();
    if (lenis) {
      lenis.scrollTo(0, { duration: 1.2 });
    } else {
      window.scrollTo({
        top: 0,
        behavior: 'smooth'
      });
    }
  };

  const renderLetters = (text, offset = 0) =>
    text.split('').map((char, i) => {
      const globalIdx = offset + i;
      const isSpace = char === ' ';
      const stateClass = prefersReducedMotion ? '' : getLetterClass(globalIdx, activeIndex);
      return (
        <span
          key={`${offset}-${i}`}
          className={`footer-wordmark-slot${isSpace ? ' is-space' : ''}`}
          aria-hidden="true"
          onPointerEnter={isSpace ? undefined : () => handleLetterEnter(globalIdx)}
          onClick={isSpace ? undefined : () => handleLetterTap(globalIdx)}
        >
          <span
            className={`footer-wordmark-letter${isSpace ? ' is-space' : ''}${stateClass ? ` ${stateClass}` : ''}`}
          >
            {isSpace ? '\u00A0' : char}
          </span>
        </span>
      );
    });

  return (
    <footer className="site-footer">
      <div className="container footer-container">
        {/* Giant Full-Width Interactive Filled Wordmark */}
        <div
          ref={wrapRef}
          className="footer-giant-brand-wrap"
          aria-label={FULL_NAME}
          onMouseLeave={handleLetterLeave}
        >
          <h2 className="footer-giant-text">
            {isMobileStacked ? (
              <>
                <span
                  ref={line1Ref}
                  className="footer-wordmark-line"
                  style={{ fontSize: `${lineSizes.line1}px` }}
                >
                  {renderLetters(FIRST_NAME, 0)}
                </span>
                <span
                  ref={line2Ref}
                  className="footer-wordmark-line"
                  style={{ fontSize: `${lineSizes.line2}px` }}
                >
                  {renderLetters(LAST_NAME, FIRST_NAME.length + 1)}
                </span>
              </>
            ) : (
              <span
                ref={line1Ref}
                className="footer-wordmark-line"
                style={{ fontSize: `${lineSizes.line1}px` }}
              >
                {renderLetters(FULL_NAME, 0)}
              </span>
            )}
          </h2>
        </div>

        {/* Action Row */}
        <div className="footer-action-row">
          <div className="footer-tagline">
            <span className="footer-dot-indicator" />
            <p className="footer-sub">
              B.Tech Computer Science (2022–2026) • Shri Vaishnav Vidyapeeth Vishwavidyalaya
            </p>
          </div>

          {/* Social Links (Strictly GitHub, LinkedIn, Email only) */}
          <div className="footer-social-links">
            <a
              href={personalInfo.github}
              target="_blank"
              rel="noopener noreferrer"
              className="footer-social-pill"
              aria-label="GitHub Profile"
            >
              <GithubIcon size={16} />
              <span>GitHub</span>
            </a>
            <a
              href={personalInfo.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="footer-social-pill"
              aria-label="LinkedIn Profile"
            >
              <LinkedinIcon size={16} />
              <span>LinkedIn</span>
            </a>
            <a
              href={`mailto:${personalInfo.email}`}
              className="footer-social-pill"
              aria-label="Send Email to Dipanshu"
            >
              <MailIcon size={16} />
              <span>Email</span>
            </a>
          </div>

          {/* Back to top pill (static outer button, inner label/icon lifts smoothly) */}
          <button
            type="button"
            onClick={scrollToTop}
            className="footer-back-to-top"
            aria-label="Scroll back to top of the page"
          >
            <span className="footer-back-to-top-inner">
              <span>BACK TO TOP</span>
              <span className="top-arrow-circle">
                <ArrowUpIcon size={16} />
              </span>
            </span>
          </button>
        </div>

        <div className="footer-divider-line" />

        {/* Bottom copyright row */}
        <div className="footer-bottom-row">
          <p className="footer-copy">
            &copy; {new Date().getFullYear()} Dipanshu Jaiswal. Engineered with React, Three.js & Lenis.
          </p>
          <p className="footer-location">
            Ujjain / Indore, Madhya Pradesh • Open for Software Opportunities
          </p>
        </div>
      </div>
    </footer>
  );
};
