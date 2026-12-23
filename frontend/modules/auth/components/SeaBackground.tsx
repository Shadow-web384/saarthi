'use client';

import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';

export type ShipSize = 'smallest' | 'small' | 'large' | 'largest';

const SHIP_META: Record<ShipSize, { src: string; width: number; duration: number; label: string; wake: string }> = {
  smallest: { src: '/ships/skiff.png', width: 280, duration: 26, label: 'Harbor skiff', wake: 'Day Pass' },
  small: { src: '/ships/coaster.png', width: 380, duration: 32, label: 'Coaster', wake: 'Starter' },
  large: { src: '/ships/bulker.png', width: 540, duration: 40, label: 'Bulker', wake: 'Professional' },
  largest: { src: '/ships/tanker.png', width: 700, duration: 48, label: 'ULCC tanker', wake: 'Enterprise' },
};

export default function SeaBackground({ ship }: { ship: ShipSize }) {
  const meta = SHIP_META[ship];

  return (
    <div aria-hidden="true" style={{ position: 'fixed', inset: 0, zIndex: 0, overflow: 'hidden', pointerEvents: 'none', background: '#0b3a52' }}>
      <img
        src="/sea/ocean.jpg"
        alt=""
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center 46%' }}
      />
      <MovingOcean />
      <div style={{ position: 'absolute', left: '62%', top: '8%', width: 140, height: 140, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,248,220,0.95) 0%, rgba(255,214,120,0.55) 28%, rgba(255,180,60,0) 68%)', filter: 'blur(1px)', mixBlendMode: 'screen' }} />
      {[-24, -10, 4, 18, 32].map((angle) => (
        <div
          key={angle}
          style={{
            position: 'absolute',
            left: '66%',
            top: '12%',
            width: 70,
            height: '48%',
            background: 'linear-gradient(180deg, rgba(255,236,190,0.42), transparent 76%)',
            transform: `rotate(${angle}deg)`,
            transformOrigin: 'top center',
            filter: 'blur(8px)',
            mixBlendMode: 'screen',
          }}
        />
      ))}
      <div style={{ position: 'absolute', inset: 0, perspective: '760px', perspectiveOrigin: '50% 42%', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', left: '-40%', width: '180%', top: '46%', height: '120%', transform: 'rotateX(72deg)', transformOrigin: 'center top', background: 'repeating-linear-gradient(0deg, rgba(255,255,255,0.09) 0 2px, transparent 2px 46px), linear-gradient(180deg, rgba(255,236,190,0.18), rgba(8,40,58,0.2))', animation: 'fiq-sea-drift 9s linear infinite' }} />
      </div>
      <style>{'@keyframes fiq-sea-drift { from { background-position: 0 0, 0 0; } to { background-position: 0 220px, 0 0; } }'}</style>

      <motion.div
        key={ship}
        animate={{ x: ['-34vw', '112vw'] }}
        transition={{ duration: meta.duration, repeat: Infinity, ease: 'linear' }}
        style={{ position: 'absolute', top: '52%', left: 0, width: meta.width, maxWidth: '92vw', zIndex: 3, translate: '0 -100%' }}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1, y: [0, -8, 3, -5, 0], rotate: [-0.7, 0.85, -0.25, 0.55, -0.7] }}
          transition={{
            opacity: { duration: 0.35 },
            scale: { type: 'spring', stiffness: 170, damping: 18 },
            y: { duration: 4.8, repeat: Infinity, ease: 'easeInOut' },
            rotate: { duration: 5.4, repeat: Infinity, ease: 'easeInOut' },
          }}
          style={{ transformOrigin: '50% 100%' }}
        >
          <div style={{ marginBottom: 6, textAlign: 'center', color: 'white', fontSize: 12, fontWeight: 800, letterSpacing: '0.05em', textShadow: '0 2px 10px rgba(0,0,0,0.7)' }}>
            {meta.wake} · {meta.label}
          </div>
          <div style={{ position: 'relative', transform: 'perspective(900px) rotateX(7deg)', transformOrigin: '50% 100%' }}>
            <img src={meta.src} alt="" draggable={false} style={{ width: '100%', height: 'auto', display: 'block', filter: 'drop-shadow(0 18px 14px rgba(0,0,0,0.38))' }} />
            <img
              src={meta.src}
              alt=""
              draggable={false}
              style={{
                position: 'absolute',
                left: 0,
                top: '100%',
                width: '100%',
                height: 'auto',
                transform: 'scaleY(-1)',
                transformOrigin: 'top center',
                opacity: 0.32,
                filter: 'blur(1.2px) saturate(0.8)',
                WebkitMaskImage: 'linear-gradient(to bottom, rgba(0,0,0,0.7), transparent 58%)',
                maskImage: 'linear-gradient(to bottom, rgba(0,0,0,0.7), transparent 58%)',
              }}
            />
            <span style={{ position: 'absolute', left: '-18%', bottom: 6, width: '34%', height: 16, borderRadius: '50%', background: 'rgba(255,255,255,0.38)', filter: 'blur(2px)' }} />
            <span style={{ position: 'absolute', left: '-8%', bottom: -2, width: '22%', height: 10, borderRadius: '50%', background: 'rgba(255,255,255,0.5)', filter: 'blur(1px)' }} />
            <span style={{ position: 'absolute', right: '2%', bottom: 2, width: 18, height: 8, borderRadius: '50%', background: 'rgba(255,255,255,0.72)', filter: 'blur(0.5px)' }} />
          </div>
        </motion.div>
      </motion.div>

      <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at 50% 42%, transparent 46%, rgba(2,8,16,0.28) 100%)', zIndex: 4 }} />
    </div>
  );
}

function MovingOcean() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const image = new Image();
    image.src = '/sea/ocean.jpg';
    let frame = 0;
    let raf = 0;
    let alive = true;

    const draw = () => {
      if (!alive) return;
      const viewW = canvas.clientWidth;
      const viewH = canvas.clientHeight;
      if (viewW < 2 || viewH < 2 || !image.complete || image.naturalWidth === 0) {
        raf = window.requestAnimationFrame(draw);
        return;
      }
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.floor(viewW * dpr);
      const h = Math.floor(viewH * dpr);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      frame += 1;
      const scale = Math.max(w / image.naturalWidth, h / image.naturalHeight);
      const srcW = w / scale;
      const srcH = h / scale;
      const sx0 = (image.naturalWidth - srcW) / 2;
      const sy0 = (image.naturalHeight - srcH) * 0.42;
      const bands = 42;
      for (let i = 0; i < bands; i += 1) {
        const depth = i / (bands - 1);
        const amp = depth < 0.34 ? 1.4 : 3 + (depth - 0.34) * 22;
        const shift = Math.sin(frame * 0.025 + i * 0.42) * amp + Math.sin(frame * 0.01) * 4;
        const sy = sy0 + (srcH * i) / bands;
        const sh = srcH / bands + 0.8;
        const dy = (h * i) / bands;
        const dh = h / bands + 1.5;
        ctx.drawImage(image, sx0 - shift / scale, sy, srcW, sh, 0, dy, w, dh);
      }
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const glitter = ctx.createLinearGradient(w * 0.55, h * 0.32, w * 0.72, h);
      const pulse = 0.08 + Math.sin(frame * 0.04) * 0.04;
      glitter.addColorStop(0, `rgba(255,236,190,${pulse})`);
      glitter.addColorStop(0.45, `rgba(255,214,140,${pulse * 0.45})`);
      glitter.addColorStop(1, 'rgba(255,214,140,0)');
      ctx.fillStyle = glitter;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
      raf = window.requestAnimationFrame(draw);
    };

    image.onload = () => {
      raf = window.requestAnimationFrame(draw);
    };
    if (image.complete) raf = window.requestAnimationFrame(draw);
    return () => {
      alive = false;
      window.cancelAnimationFrame(raf);
    };
  }, []);

  return <canvas ref={ref} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />;
}