(() => {
  'use strict';
  const lifetime = 560;
  const shadows = new Map();
  const mobile = matchMedia('(pointer: coarse)').matches;
  let effects = [];

  function silhouette(data, look) {
    const pose = data.airborne ? 'jump' : 'idle';
    const key = JSON.stringify([look, data.facing, pose]);
    if (shadows.has(key)) return shadows.get(key);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 192;
    const brush = canvas.getContext('2d');
    brush.save();
    brush.translate(96, 174);
    brush.scale(data.facing * 1.5, 1.5);
    window.ninjaDoll.draw(brush, pose, data.airborne ? 2 : 0, look);
    brush.restore();
    brush.globalCompositeOperation = 'source-in';
    brush.fillStyle = '#0b2029';
    brush.fillRect(0, 0, 192, 192);
    if (shadows.size >= 4) shadows.delete(shadows.keys().next().value);
    shadows.set(key, canvas);
    return canvas;
  }

  window.DashEffects = {
    clear() { effects = []; },
    opacity(remaining) {
      if (!(remaining > 0)) return 1;
      const progress = Math.max(0, Math.min(1, 1 - remaining / .18));
      if (progress < .2) return 1 - progress / .2;
      if (progress > .78) return (progress - .78) / .22;
      return 0;
    },
    spawn(arriving, data, look) {
      if (!data || !Number.isFinite(data.x) || !Number.isFinite(data.y)) return;
      effects.push({ ...data, arriving, started: performance.now(), shadow: silhouette(data, look) });
      if (effects.length > 6) effects.shift();
    },
    draw(ctx, cameraX, foreground) {
      const now = performance.now();
      if (!foreground) effects = effects.filter(effect => now - effect.started < lifetime);
      const settings = window.RPGSaveSystem.get().settings;
      if (!settings.effects) return;
      const subtle = settings.reducedFlashes;
      for (const effect of effects) {
        const t = Math.min(1, (now - effect.started) / lifetime);
        const fade = (1 - t) ** 2;
        const x = effect.x - cameraX;
        if (!foreground) {
          // Reuse a small silhouette texture instead of filtering the sprite every frame.
          const copies = effect.arriving ? 1 : mobile ? 2 : 3;
          for (let i = 0; i < copies; i++) {
            ctx.save();
            ctx.globalAlpha = fade * (subtle ? .26 : .56) / (i + 1);
            ctx.translate(x + effect.direction * i * (12 + t * 28), effect.y - t * 9);
            ctx.scale(1 + t * .12, 1 - t * .24);
            ctx.drawImage(effect.shadow, -96, -174);
            ctx.restore();
          }
          continue;
        }
        const count = mobile || settings.particles === 'low' ? 5 : 8;
        ctx.save();
        // Soft overlapping flat puffs: no blur or flashing on mobile.
        for (let i = 0; i < count; i++) {
          const angle = i * 2.399;
          const spread = 8 + t * (25 + i % 3 * 7);
          const px = x + Math.cos(angle) * spread;
          const py = effect.y - 47 + Math.sin(angle) * spread * .8 - t * 31;
          const radius = (11 + i % 3 * 5) * (.55 + t * .8);
          ctx.globalAlpha = fade * (subtle ? .28 : .58);
          ctx.fillStyle = i % 2 ? '#d0d6cb' : '#85958c';
          ctx.beginPath(); ctx.ellipse(px, py, radius * 1.15, radius, 0, 0, Math.PI * 2); ctx.fill();
          ctx.globalAlpha = fade * .3;
          ctx.strokeStyle = '#e4e7d8'; ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.arc(px - radius * .15, py - 2, radius * .58, 3.4, 5.6); ctx.stroke();
        }
        ctx.restore();
      }
    },
  };
})();
