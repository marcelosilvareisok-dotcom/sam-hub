'use client';

import { useEffect, useRef, useState } from 'react';

// Coraçãozinho do topo (marca): ao tocar, é a comemoração grande —
// explosão de fogos de artifício tipo fim de ano, com confete caindo
// na tela toda. Os elementos e o coraçãozinho junto deles têm cada um
// o seu efeito próprio (ver element-party.js). É só diversão — a tela
// continua livre, porque o desenho não recebe clique e some em ~3s.
const COLORS = ['#7bc47f', '#ffb347', '#c9b8ff', '#6ec3ff', '#ff7a9e'];
const MAX_PARTICLES = 220;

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
      if (particle.age < 0) return true;
      if (particle.age >= particle.life) return false;

      const progress = particle.age / particle.life;
      if (particle.shape === 'firework') {
        // Faísca de fogo de artifício: sai explodindo, freia e cai.
        particle.vx *= 0.985;
        particle.vy = particle.vy * 0.985 + 150 * dt;
        particle.x += particle.vx * dt;
        particle.y += particle.vy * dt;
      } else {
        // Confete caindo e balançando.
        particle.x += (particle.vx + Math.sin(particle.age * 5 + particle.phase) * 80) * dt;
        particle.y += particle.vy * dt;
      }

      const fadeIn = Math.max(0, Math.min(progress / 0.08, 1));
      const alpha = particle.alpha * fadeIn * Math.pow(1 - progress, 1.15);

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = particle.color;
      ctx.strokeStyle = particle.color;
      ctx.shadowColor = particle.color;
      ctx.shadowBlur = 0;

      if (particle.shape === 'firework') {
        // Rastro da faísca, contrário ao movimento.
        ctx.lineWidth = particle.radius;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(particle.x, particle.y);
        ctx.lineTo(particle.x - particle.vx * 0.045, particle.y - particle.vy * 0.045);
        ctx.stroke();
        ctx.fillStyle = '#fff8e7';
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, Math.max(particle.radius * 0.55, 0.8), 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.translate(particle.x, particle.y);
        ctx.rotate(particle.phase + particle.age * particle.spin);
        ctx.fillRect(-particle.radius, -particle.radius * 0.45, particle.radius * 2, particle.radius * 0.9);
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
    closeTimerRef.current = setTimeout(() => setCelebrating(false), 3400);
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
    const fresh = [];

    // Explosões de fogos: uma saindo do coração do topo e outras
    // espalhadas pela tela, estourando uma depois da outra.
    const bursts = [
      { x: originX, y: Math.max(originY, height * 0.18), delay: 0 },
      { x: width * (0.18 + Math.random() * 0.2), y: height * (0.16 + Math.random() * 0.2), delay: 0.18 },
      { x: width * (0.62 + Math.random() * 0.24), y: height * (0.14 + Math.random() * 0.22), delay: 0.36 },
      { x: width * (0.3 + Math.random() * 0.4), y: height * (0.3 + Math.random() * 0.22), delay: 0.55 },
      { x: width * (0.12 + Math.random() * 0.76), y: height * (0.12 + Math.random() * 0.3), delay: 0.78 },
    ];
    bursts.forEach((burst, burstIndex) => {
      const color = COLORS[burstIndex % COLORS.length];
      const sparks = 26;
      for (let i = 0; i < sparks; i += 1) {
        const angle = (i / sparks) * Math.PI * 2 + Math.random() * 0.22;
        const speed = 130 + Math.random() * Math.min(width, height) * 0.42;
        fresh.push({
          shape: 'firework',
          x: burst.x,
          y: burst.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          radius: 2 + Math.random() * 2.2,
          color: i % 4 === 0 ? '#fff3d6' : color,
          alpha: 0.85 + Math.random() * 0.15,
          age: -burst.delay,
          life: 1.25 + Math.random() * 0.75,
          phase: Math.random() * Math.PI * 2,
          spin: 0,
        });
      }
    });

    // Confete caindo por cima de tudo, nas cores dos elementos.
    for (let i = 0; i < 60; i += 1) {
      fresh.push({
        shape: 'confetti',
        x: Math.random() * width,
        y: height * (-0.25 + Math.random() * 0.45),
        vx: (Math.random() - 0.5) * 130,
        vy: 150 + Math.random() * 230,
        radius: 3.5 + Math.random() * 4,
        color: COLORS[i % COLORS.length],
        alpha: 0.8 + Math.random() * 0.2,
        age: -Math.random() * 0.3,
        life: 1.9 + Math.random() * 0.9,
        phase: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 16,
      });
    }

    particlesRef.current.push(...fresh.slice(0, room));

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
        aria-label="Coração do HUB — tocar para soltar fogos e confete"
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
