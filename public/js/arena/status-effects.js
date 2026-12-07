(() => {
  'use strict';
  const mobile = matchMedia('(pointer: coarse)').matches;
  window.StatusEffects = {
    drawBurn(ctx, target, clock, cameraX, settings) {
      if (target.dead || !(clock < target.burnUntil) || !settings.effects) return;
      const count = mobile || settings.particles === 'low' ? 7 : 13;
      const seed = String(target.id || '').split('').reduce((n, char) => n + char.charCodeAt(0), 0);
      const fade = Math.min(1, (target.burnUntil - clock) / .3);
      const scale = Math.min(1.25, Math.max(.8, target.h / 100));
      ctx.save();
      for (let i = 0; i < count; i++) {
        const phase = (i * .618 + seed * .037) % 1;
        const t = (clock * (.65 + (i % 3) * .09) + phase) % 1;
        const spread = Math.sin(seed + i * 2.17) * target.w * .38;
        const drift = Math.sin(clock * 2.4 + i) * (2 + t * 4);
        const x = target.x - cameraX + spread + drift;
        const y = target.y + target.h * (.94 - t * .82);
        const radius = (1.05 + (i % 3) * .45) * scale * (1 - t * .3);
        const alpha = Math.min(1, t * 8) * (1 - t) * fade * (settings.reducedFlashes ? .48 : .85);
        ctx.globalAlpha = alpha * .3;
        ctx.fillStyle = '#ef5c1c';
        ctx.beginPath(); ctx.arc(x, y, radius + .8, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = i % 3 ? '#ff9b32' : '#ffd668';
        ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = alpha * .7;
        ctx.fillStyle = '#ffe8a2';
        ctx.beginPath(); ctx.arc(x - radius * .18, y - radius * .2, radius * .4, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    },
  };
})();
