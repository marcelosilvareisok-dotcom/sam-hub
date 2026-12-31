'use client';

import { useEffect, useRef, useState } from 'react';

// Coraçãozinho da marca: ao tocar, solta uma fumacinha de balada nas cores
// dos elementos que toma a tela toda. É só diversão — a tela continua livre
// para usar, porque o desenho fica numa camada que não recebe clique e
// some em ~2 segundos.
const COLORS = ['#7bc47f', '#ffb347', '#c9b8ff', '#6ec3ff', '#ff7a9e'];
const MAX_PARTICLES = 90;

export default function HeartParty() {
  const canvasRef = useRef(null);
  const particlesRef = useRef([]);
  const frameRef = useRef(null);
  const lastTimeRef = useRef(0);
  const popTimerRef = useRef(null);
  const [popping, setPopping] = useState(false);
  const [celebrating, setCelebrating] = useState(false);
  const closeTimerRef = useRef(null);

  useEffect(() => () => {
    if (frameRef.current) cancelAnimationFrame(frameRef.current);
    if (popTimerRef.current) clearTimeout(popTimerRef.current);
    particlesRef.current = [];
  }, []);

  function resizeCanvas(canvas) {
    const ratio = Math.min(window.devicePixelRatio || 1, 1.25);
    canvas.width = Math.round(window.innerWidth * ratio);
    canvas.height = Math.round(window.innerHeight * ratio);
    canvas.style.width = `${window.innerWidth}px`;
    canvas.style.height = `${window.innerHeight}px`;
    return ratio;
  }

  function draw(now) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const ratio = Math.min(window.devicePixelRatio || 1, 1.25);
    const dt = Math.min((now - (lastTimeRef.current || now)) / 1000, 0.05);
    lastTimeRef.current = now;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

    particlesRef.current = particlesRef.current.filter((particle) => {
      particle.age += dt;
      if (particle.age >= particle.life) return false;

      const progress = particle.age / particle.life;
      particle.x += (particle.vx + Math.sin((particle.age * particle.swaySpeed) + particle.phase) * particle.sway) * dt;
      particle.y += particle.vy * dt;
      particle.vx *= 0.992;
      particle.vy -= 18 * dt; // a fumacinha continua subindo

      const fadeIn = Math.max(0, Math.min(progress / 0.14, 1));
      const fadeOut = Math.pow(1 - progress, 1.35);
      const radius = particle.radius * (0.55 + progress * 1.9);
      const alpha = particle.alpha * fadeIn * fadeOut;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.globalCompositeOperation = 'lighter';
      ctx.shadowColor = particle.color;
      ctx.shadowBlur = 0;
      ctx.fillStyle = particle.color;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, radius, 0, Math.PI * 2);
      ctx.fill();

      if (particle.sparkle) {
        ctx.globalAlpha = Math.min(alpha * 1.8, 0.95);
        ctx.fillStyle = '#fff8e7';
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, Math.max(radius * 0.24, 0.8), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      return true;
    });

    if (particlesRef.current.length) {
      frameRef.current = requestAnimationFrame(draw);
    } else {
      frameRef.current = null;
      lastTimeRef.current = 0;
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    }
  }

  function closeParty() {
    particlesRef.current = [];
    if (frameRef.current) cancelAnimationFrame(frameRef.current);
    frameRef.current = null;
    const canvas = canvasRef.current;
    if (canvas) canvas.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
    setCelebrating(false);
  }

  function party(event) {
    setCelebrating(true);
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    closeTimerRef.current = setTimeout(() => setCelebrating(false), 2800);
    setPopping(false);
    if (popTimerRef.current) clearTimeout(popTimerRef.current);
    // Reinicia a pulsada mesmo em toques seguidos.
    requestAnimationFrame(() => setPopping(true));
    popTimerRef.current = setTimeout(() => setPopping(false), 480);

    // Toque explícito do usuário: celebra mesmo com animações reduzidas no aparelho.

    const canvas = canvasRef.current;
    if (!canvas) return;
    resizeCanvas(canvas);

    const rect = event.currentTarget.getBoundingClientRect();
    const originX = rect.left + rect.width / 2;
    const originY = rect.top + rect.height / 2;
    const width = window.innerWidth;
    const height = window.innerHeight;
    const room = Math.max(MAX_PARTICLES - particlesRef.current.length, 0);
    const amount = Math.min(70, room);

    for (let i = 0; i < amount; i += 1) {
      const sparkle = Math.random() < 0.24;
      // Parte sai do coração em explosão; o resto nasce espalhado pela
      // tela toda, subindo como fumacinha de balada — a animação cobre a
      // viewport inteira, não só o cantinho do coração.
      const fromHeart = i % 5 < 2;
      const angle = Math.random() * Math.PI * 2;
      const speed = 90 + Math.random() * Math.max(width, height) * 0.55;
      particlesRef.current.push({
        x: fromHeart ? originX + (Math.random() - 0.5) * 12 : Math.random() * width,
        y: fromHeart ? originY + (Math.random() - 0.5) * 8 : height * (0.25 + Math.random() * 0.85),
        vx: fromHeart ? Math.cos(angle) * speed : (Math.random() - 0.5) * 90,
        vy: fromHeart
          ? Math.sin(angle) * speed * 0.6 - 60 - Math.random() * 90
          : -(55 + Math.random() * 150),
        radius: sparkle ? 2.2 + Math.random() * 3.6 : 9 + Math.random() * 26,
        color: COLORS[i % COLORS.length],
        alpha: sparkle ? 0.72 : 0.3 + Math.random() * 0.3,
        age: -Math.random() * 0.22,
        life: 1.55 + Math.random() * 0.7,
        sway: 14 + Math.random() * 36,
        swaySpeed: 2.4 + Math.random() * 3.6,
        phase: Math.random() * Math.PI * 2,
        sparkle,
      });
    }

    if (!frameRef.current) {
      lastTimeRef.current = 0;
      frameRef.current = requestAnimationFrame(draw);
    }
  }

  return (
    <>
      <button
        type="button"
        className={`mark heart-mark${popping ? ' partying' : ''}`}
        onClick={party}
        aria-label="Coração do HUB — tocar para soltar as cores dos elementos"
        title="Toca aqui"
      >
        ❤️‍🔥
      </button>
      <canvas ref={canvasRef} className="heart-party-canvas" aria-hidden="true" />
      {celebrating && (
        <button type="button" className="party-close" onClick={closeParty} aria-label="Fechar a animação">✕</button>
      )}
    </>
  );
}
