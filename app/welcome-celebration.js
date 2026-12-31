'use client';

import { useEffect, useRef } from 'react';

// Comemoração de boas-vindas de quem acabou de criar a conta (apelido/senha
// ou primeira entrada pelo Google): coraçãozinho grande pulsando, confete e
// fumacinha nas cores dos elementos na tela toda por ~3 segundos e um
// cartãozinho simples com botão fechar. Não bloqueia o uso — a camada da
// animação e o entorno do cartão não recebem clique; só o cartão recebe.
// Quem usa movimento reduzido vê só o cartão, sem animação.
const COLORS = ['#7bc47f', '#ffb347', '#c9b8ff', '#6ec3ff', '#ff7a9e'];

export default function WelcomeCelebration({ name, onShown, onClose }) {
  const canvasRef = useRef(null);
  const shownRef = useRef(false);

  useEffect(() => {
    // Marca como vista logo que aparece (aparelho + conta, via onShown),
    // pra não repetir a cada login mesmo se a pessoa não fechar o cartão.
    if (!shownRef.current) {
      shownRef.current = true;
      onShown?.();
    }

    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = window.innerWidth;
    const height = window.innerHeight;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    const particles = [];
    for (let i = 0; i < 300; i += 1) {
      const confetti = i % 5 < 3; // maioria confete caindo; resto, fumacinha subindo
      particles.push({
        confetti,
        x: Math.random() * width,
        y: confetti ? -20 - Math.random() * height * 0.45 : height * (0.35 + Math.random() * 0.75),
        vx: (Math.random() - 0.5) * 110,
        vy: confetti ? 130 + Math.random() * 190 : -(55 + Math.random() * 140),
        size: confetti ? 5 + Math.random() * 7 : 10 + Math.random() * 26,
        color: COLORS[i % COLORS.length],
        alpha: confetti ? 0.85 : 0.26 + Math.random() * 0.3,
        age: -Math.random() * 0.35,
        life: 2.3 + Math.random() * 0.9,
        sway: 16 + Math.random() * 42,
        swaySpeed: 2.2 + Math.random() * 3.6,
        phase: Math.random() * Math.PI * 2,
        angle: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 9,
      });
    }

    let frame = null;
    let last = 0;
    function draw(now) {
      const dt = Math.min((now - (last || now)) / 1000, 0.05);
      last = now;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, width, height);
      let alive = false;
      for (const p of particles) {
        p.age += dt;
        if (p.age < 0 || p.age >= p.life) continue;
        alive = true;
        const progress = p.age / p.life;
        p.x += (p.vx + Math.sin(p.age * p.swaySpeed + p.phase) * p.sway) * dt;
        p.y += p.vy * dt;
        if (!p.confetti) p.vy -= 16 * dt; // a fumacinha continua subindo
        p.angle += p.spin * dt;
        const fade = Math.min(progress / 0.12, 1) * Math.pow(1 - progress, 1.25);
        ctx.save();
        ctx.globalAlpha = p.alpha * fade;
        ctx.fillStyle = p.color;
        if (p.confetti) {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.angle);
          // Papelzinho virando: a largura achata e volta, como confete de verdade.
          ctx.fillRect(-p.size / 2, -p.size / 4, p.size * Math.abs(Math.cos(p.angle * 1.7)) + 1, p.size / 2);
        } else {
          ctx.globalCompositeOperation = 'lighter';
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 24;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * (0.55 + progress * 1.9), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      if (alive) frame = requestAnimationFrame(draw);
      else ctx.clearRect(0, 0, width, height);
    }
    frame = requestAnimationFrame(draw);
    return () => { if (frame) cancelAnimationFrame(frame); };
    // Só na montagem: a comemoração é uma vez só.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const firstName = String(name || '').trim().split(/\s+/)[0];
  return (
    <>
      <canvas ref={canvasRef} className="celebration-canvas" aria-hidden="true" />
      <div className="celebration-wrap">
        <div className="celebration-card" role="status" aria-live="polite" aria-label="Boas-vindas ao HUB">
          <div className="celebration-heart" aria-hidden="true">❤️‍🔥</div>
          <h2>Bem-vindo ao HUB ❤️‍🔥</h2>
          <p>{firstName ? `Que bom que tu chegaste, ${firstName}.` : 'Que bom que tu chegaste.'} Fica à vontade — a casa é tua também.</p>
          <button type="button" className="btn gold" onClick={onClose}>Vamos lá 🎊</button>
        </div>
      </div>
    </>
  );
}
