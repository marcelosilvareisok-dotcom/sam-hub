'use client';

import { useEffect, useRef, useState } from 'react';

// Símbolos dos elementos no começo da página: tocar em cada um solta a
// animação dele na tela toda por ~2 segundos — terra com pedrinhas e
// poeira subindo, fogo com chamas e faíscas, ar com vento e folhas
// girando, água com gotas e ondas. É só diversão, igual ao coraçãozinho:
// a camada do desenho não recebe clique, então a tela continua livre.
// Quem usa o aparelho com movimento reduzido não vê a animação.
const ELEMENTS = [
  { key: 'terra', icon: '🌍', label: 'Terra' },
  { key: 'fogo', icon: '☀️', label: 'Fogo' },
  { key: 'ar', icon: '☄️', label: 'Ar' },
  { key: 'agua', icon: '🌊', label: 'Água' },
];
const MAX_PARTICLES = 110;
const rand = (min, max) => min + Math.random() * (max - min);
const pick = (list) => list[Math.floor(Math.random() * list.length)];

function makeParticles(kind, width, height) {
  const list = [];
  const add = (p) => list.push({ kind, age: -Math.random() * 0.25, phase: Math.random() * Math.PI * 2, ...p });

  if (kind === 'terra') {
    // Pedrinhas subindo do chão + poeira marrom/verde espalhada.
    for (let i = 0; i < 30; i += 1) {
      add({
        shape: 'pebble', x: Math.random() * width, y: height * rand(0.55, 1.05),
        vx: rand(-35, 35), vy: rand(-190, -70), radius: rand(2, 6),
        color: pick(['#b08968', '#8a6d4f', '#7bc47f', '#a3b18a', '#d6ccc2']),
        alpha: rand(0.55, 0.95), life: rand(1.5, 2.2), spin: rand(-4, 4),
      });
    }
    for (let i = 0; i < 18; i += 1) {
      add({
        shape: 'dust', x: Math.random() * width, y: height * rand(0.35, 1.05),
        vx: rand(-25, 25), vy: rand(-95, -35), radius: rand(12, 34),
        color: pick(['#b08968', '#7bc47f', '#a3b18a']),
        alpha: rand(0.12, 0.3), life: rand(1.6, 2.3), spin: 0,
      });
    }
  } else if (kind === 'fogo') {
    // Chamas subindo rápido e faíscas brilhando.
    for (let i = 0; i < 31; i += 1) {
      add({
        shape: 'flame', x: Math.random() * width, y: height * rand(0.5, 1.08),
        vx: rand(-30, 30), vy: rand(-330, -150), radius: rand(8, 24),
        color: pick(['#ff6b35', '#ffb347', '#f4845f', '#ffd166']),
        alpha: rand(0.3, 0.62), life: rand(1.2, 2), spin: 0,
      });
    }
    for (let i = 0; i < 23; i += 1) {
      add({
        shape: 'spark', x: Math.random() * width, y: height * rand(0.4, 1.05),
        vx: rand(-70, 70), vy: rand(-420, -180), radius: rand(1.4, 3.4),
        color: pick(['#ffe8a3', '#ffb347', '#fff3d6']),
        alpha: rand(0.7, 1), life: rand(1.1, 2), spin: 0,
      });
    }
  } else if (kind === 'ar') {
    // Vento atravessando a tela com folhas girando no redemoinho.
    for (let i = 0; i < 26; i += 1) {
      add({
        shape: 'leaf', x: rand(-0.1, 0.75) * width, y: Math.random() * height,
        vx: rand(120, 300), vy: rand(-45, 25), radius: rand(4, 9),
        color: pick(['#a7d7a9', '#c9b8ff', '#e6e2ff', '#7bc47f']),
        alpha: rand(0.5, 0.95), life: rand(1.6, 2.3), spin: rand(-7, 7),
      });
    }
    for (let i = 0; i < 15; i += 1) {
      add({
        shape: 'gust', x: rand(-0.1, 0.6) * width, y: Math.random() * height,
        vx: rand(190, 380), vy: rand(-20, 20), radius: rand(16, 42),
        color: pick(['#c9b8ff', '#e6e2ff', '#ffffff']),
        alpha: rand(0.08, 0.2), life: rand(1.4, 2.1), spin: 0,
      });
    }
  } else if (kind === 'coracao') {
    // Coração dos elementos: confete caindo, fumacinha subindo e faíscas
    // nas cores dos quatro elementos + rosa do coração, tela toda.
    const cores = ['#7bc47f', '#ffb347', '#c9b8ff', '#6ec3ff', '#ff7a9e'];
    for (let i = 0; i < 43; i += 1) {
      add({
        shape: 'confetti', x: Math.random() * width, y: height * rand(-0.2, 0.45),
        vx: rand(-70, 70), vy: rand(150, 360), radius: rand(3.5, 7),
        color: pick(cores), alpha: rand(0.75, 1), life: rand(1.6, 2.4), spin: rand(-9, 9),
      });
    }
    for (let i = 0; i < 23; i += 1) {
      add({
        shape: 'dust', x: Math.random() * width, y: height * rand(0.35, 1.08),
        vx: rand(-35, 35), vy: rand(-170, -65), radius: rand(10, 32),
        color: pick(cores), alpha: rand(0.16, 0.38), life: rand(1.6, 2.4), spin: 0,
      });
    }
    for (let i = 0; i < 23; i += 1) {
      add({
        shape: 'spark', x: Math.random() * width, y: height * rand(0.15, 1.02),
        vx: rand(-90, 90), vy: rand(-300, -90), radius: rand(1.5, 3.6),
        color: pick([...cores, '#fff3d6']), alpha: rand(0.75, 1), life: rand(1.2, 2.2), spin: 0,
      });
    }
  } else if (kind === 'agua') {
    // Gotas caindo e ondinhas abrindo pela tela.
    for (let i = 0; i < 40; i += 1) {
      add({
        shape: 'drop', x: Math.random() * width, y: height * rand(-0.15, 0.55),
        vx: rand(-18, 18), vy: rand(190, 380), radius: rand(2, 5),
        color: pick(['#6ec3ff', '#a5ddff', '#4dabf7', '#d6f0ff']),
        alpha: rand(0.55, 0.95), life: rand(1.3, 2.1), spin: 0,
      });
    }
    for (let i = 0; i < 12; i += 1) {
      add({
        shape: 'ring', x: Math.random() * width, y: height * rand(0.25, 0.98),
        vx: 0, vy: rand(-14, 6), radius: rand(6, 16),
        color: pick(['#6ec3ff', '#a5ddff']),
        alpha: rand(0.35, 0.7), life: rand(1.5, 2.3), spin: 0,
      });
    }
  }
  return list;
}

export default function ElementParty() {
  const canvasRef = useRef(null);
  const particlesRef = useRef([]);
  const frameRef = useRef(null);
  const lastTimeRef = useRef(0);
  const popTimerRef = useRef(null);
  const [popping, setPopping] = useState('');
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

    particlesRef.current = particlesRef.current.filter((p) => {
      p.age += dt;
      if (p.age < 0) return true;
      if (p.age >= p.life) return false;

      const progress = p.age / p.life;
      // Cada elemento se mexe do seu jeito.
      if (p.kind === 'ar') {
        p.x += p.vx * dt;
        p.y += (p.vy + Math.sin(p.age * 3.4 + p.phase) * 85) * dt;
      } else if (p.kind === 'terra' && p.shape === 'pebble') {
        p.vy += 130 * dt; // pedrinha sobe e perde força
        p.x += (p.vx + Math.sin(p.age * 2.6 + p.phase) * 16) * dt;
        p.y += p.vy * dt;
      } else if (p.shape === 'confetti') {
        p.x += (p.vx + Math.sin(p.age * 5 + p.phase) * 75) * dt;
        p.y += p.vy * dt;
      } else if (p.kind === 'fogo') {
        p.x += (p.vx + Math.sin(p.age * 6 + p.phase) * 42) * dt;
        p.y += p.vy * dt;
      } else {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }

      const fadeIn = Math.max(0, Math.min(progress / 0.12, 1));
      const alpha = p.alpha * fadeIn * Math.pow(1 - progress, 1.25);

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = p.color;
      ctx.strokeStyle = p.color;
      ctx.shadowColor = p.color;

      if (p.shape === 'confetti') {
        ctx.shadowBlur = 0;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.phase + p.age * p.spin);
        ctx.fillRect(-p.radius, -p.radius * 0.45, p.radius * 2, p.radius * 0.9);
      } else if (p.shape === 'ring') {
        // Ondinha: círculo abrindo e afinando.
        ctx.shadowBlur = 0;
        ctx.lineWidth = Math.max(2.4 * (1 - progress), 0.6);
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, p.radius * (1 + progress * 4.2), p.radius * 0.42 * (1 + progress * 4.2), 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.shape === 'leaf') {
        ctx.shadowBlur = 0;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.phase + p.age * p.spin);
        ctx.beginPath();
        ctx.ellipse(0, 0, p.radius * 1.5, p.radius * 0.62, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.shape === 'flame') {
        // Chama: gota esticada pra cima, encolhendo no caminho.
        const r = p.radius * (1 - progress * 0.65);
        ctx.shadowBlur = 0;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, r * 0.62, r * 1.45, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.shape === 'drop') {
        ctx.shadowBlur = 0;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, p.radius * 0.62, p.radius * 1.6, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.shape === 'pebble') {
        ctx.shadowBlur = 0;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.phase + p.age * p.spin);
        ctx.beginPath();
        ctx.ellipse(0, 0, p.radius * 1.25, p.radius * 0.85, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Poeira, vento e faísca: bolinha macia (vento esticado de lado).
        const grow = p.shape === 'spark' ? 1 - progress * 0.5 : 0.6 + progress * 1.7;
        ctx.shadowBlur = 0;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, p.radius * grow * (p.shape === 'gust' ? 2.1 : 1), p.radius * grow, 0, 0, Math.PI * 2);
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

  function party(kind) {
    setCelebrating(true);
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    closeTimerRef.current = setTimeout(() => setCelebrating(false), 2800);
    setPopping('');
    if (popTimerRef.current) clearTimeout(popTimerRef.current);
    requestAnimationFrame(() => setPopping(kind));
    popTimerRef.current = setTimeout(() => setPopping(''), 480);

    // Toque explícito do usuário: celebra mesmo com animações reduzidas no aparelho.

    const canvas = canvasRef.current;
    if (!canvas) return;
    resizeCanvas(canvas);

    const fresh = makeParticles(kind, window.innerWidth, window.innerHeight);
    const room = Math.max(MAX_PARTICLES - particlesRef.current.length, 0);
    particlesRef.current.push(...fresh.slice(0, room));

    if (!frameRef.current) {
      lastTimeRef.current = 0;
      frameRef.current = requestAnimationFrame(draw);
    }
  }

  return (
    <div className="elements" aria-label="Elementos do HUB — toca num pra ver a animação dele">
      {ELEMENTS.map((el) => (
        <button
          key={el.key}
          type="button"
          className={`element-btn${popping === el.key ? ' popping' : ''}`}
          onClick={() => party(el.key)}
          aria-label={`${el.label} — tocar para soltar a animação`}
          title={`Toca aqui: ${el.label}`}
        >
          {el.icon}
        </button>
      ))}
      <button
        type="button"
        className={`element-btn${popping === 'coracao' ? ' popping' : ''}`}
        onClick={() => party('coracao')}
        aria-label="Coração — tocar para celebrar com as cores dos elementos"
        title="Toca aqui: Coração"
      >
        ❤️‍🔥
      </button>
      <canvas ref={canvasRef} className="element-party-canvas" aria-hidden="true" />
      {celebrating && (
        <button type="button" className="party-close" onClick={closeParty} aria-label="Fechar a animação">✕</button>
      )}
    </div>
  );
}
