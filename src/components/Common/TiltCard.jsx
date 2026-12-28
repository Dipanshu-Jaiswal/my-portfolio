import React, { useRef, useState, useCallback, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useReducedMotion } from '../../hooks/useReducedMotion';

export const TiltCard = ({
  children,
  className = '',
  maxTilt = 10,
  scale = 1.02,
  perspective = 1000,
  glow = true,
  onClick
}) => {
  const wrapperRef = useRef(null);
  const rectRef = useRef(null);
  const rafRef = useRef(null);
  const [isHovered, setIsHovered] = useState(false);
  const [rotation, setRotation] = useState({ x: 0, y: 0 });
  const [glowPos, setGlowPos] = useState({ x: 50, y: 50, opacity: 0 });
  const [canHover, setCanHover] = useState(false);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(hover: hover) and (pointer: fine)');
    const update = () => setCanHover(mq.matches);
    update();
    if (mq.addEventListener) {
      mq.addEventListener('change', update);
      return () => mq.removeEventListener('change', update);
    }
    mq.addListener(update);
    return () => mq.removeListener(update);
  }, []);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const handlePointerEnter = useCallback(() => {
    if (reducedMotion || !canHover || !wrapperRef.current) return;
    // Cache bounding rect from the STATIC outer wrapper once on enter
    rectRef.current = wrapperRef.current.getBoundingClientRect();
    setIsHovered(true);
  }, [reducedMotion, canHover]);

  const handlePointerMove = useCallback((e) => {
    if (reducedMotion || !canHover || !wrapperRef.current) return;
    const rect = rectRef.current || wrapperRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const clientX = e.clientX;
    const clientY = e.clientY;

    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      const x = Math.min(Math.max(clientX - rect.left, 0), rect.width);
      const y = Math.min(Math.max(clientY - rect.top, 0), rect.height);
      const centerX = rect.width / 2;
      const centerY = rect.height / 2;

      const rotateX = ((y - centerY) / centerY) * -maxTilt;
      const rotateY = ((x - centerX) / centerX) * maxTilt;

      setRotation({ x: rotateX, y: rotateY });
      setGlowPos({
        x: (x / rect.width) * 100,
        y: (y / rect.height) * 100,
        opacity: 1
      });
    });
  }, [maxTilt, reducedMotion, canHover]);

  const handlePointerLeave = useCallback((e) => {
    if (wrapperRef.current && e.relatedTarget instanceof Node && wrapperRef.current.contains(e.relatedTarget)) {
      return;
    }
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    rectRef.current = null;
    setIsHovered(false);
    setRotation({ x: 0, y: 0 });
    setGlowPos((prev) => ({ ...prev, opacity: 0 }));
  }, []);

  const isActive = !reducedMotion && canHover && isHovered;

  return (
    <div
      ref={wrapperRef}
      className={`tilt-card-wrapper ${className}`}
      onPointerEnter={handlePointerEnter}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onClick={onClick}
      style={{
        perspective: `${perspective}px`
      }}
    >
      <motion.div
        className="tilt-card-inner"
        animate={{
          rotateX: isActive ? rotation.x : 0,
          rotateY: isActive ? rotation.y : 0,
          scale: isActive ? scale : 1
        }}
        transition={{
          type: 'spring',
          stiffness: 280,
          damping: 24,
          mass: 0.6
        }}
        style={{
          transformStyle: 'preserve-3d',
          willChange: 'transform'
        }}
      >
        <div className="tilt-card-content">
          {children}
          {glow && !reducedMotion && canHover && (
            <div
              className="tilt-card-glow"
              style={{
                background: `radial-gradient(circle 280px at ${glowPos.x}% ${glowPos.y}%, var(--accent-soft), transparent 70%)`,
                opacity: glowPos.opacity
              }}
              aria-hidden="true"
            />
          )}
        </div>
      </motion.div>
    </div>
  );
};
