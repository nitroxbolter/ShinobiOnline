(() => {
  'use strict';

  const effects = {};
  const loads = [];
  for (const id of Object.keys(window.ShinobiElements.skills)) {
    if (window.ShinobiElements.skills[id].element === 'taijutsu') continue;
    effects[id] = Array.from({ length: 4 }, (_, frame) => {
      const image = new Image();
      loads.push(new Promise(resolve => {
        image.onload = resolve;
        image.onerror = resolve;
      }));
      image.src = `assets/jutsu/${id}/${frame}.png`;
      return image;
    });
  }
  function frame(id, index) {
    const image = effects[id]?.[index % 4];
    return image?.complete && image.naturalWidth ? image : null;
  }

  // Feet and ground effects stay anchored across all four 128 px frames.
  const baseline = {
    'fire-mine': 105, 'fire-devastation': 116, 'water-whirl': 109,
    'water-geyser': 125, 'water-tsunami': 117, 'wind-vortex': 104,
    'wind-tornado': 123, 'wind-storm': 115, 'lightning-sky': 125,
    'lightning-judgment': 122, 'earth-wall': 115, 'earth-golem': 115,
    'earth-collapse': 109,
  };
  function draw(ctx, id, index, x, y, width, height, facing = 1, anchorX = 64, anchorY = baseline[id] ?? 64) {
    const image = frame(id, index);
    if (!image) return false;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(facing < 0 ? -1 : 1, 1);
    ctx.drawImage(image, -width * anchorX / 128, -height * anchorY / 128, width, height);
    ctx.restore();
    return true;
  }

  const fieldSize = {
    'fire-mine': () => [62, 62],
    'earth-wall': () => [72, 137],
    'earth-golem': () => [123, 123],
    'water-whirl': r => [2*r, .88*r],
    'wind-vortex': r => [2*r, .9*r],
    'fire-devastation': r => [2*r, .98*r],
    'wind-storm': r => [2*r, .84*r],
    'wind-tornado': r => [1.8*r, 1.9*r],
    'water-tsunami': r => [2*r, 1.55*r],
  };
  function field(ctx, effect, x, y, quiet) {
    if (!fieldSize[effect.type]) return false;
    const [width, height] = fieldSize[effect.type](effect.radius);
    const tick = Math.floor(effect.age * (quiet ? 5 : 10));
    // Build up once, then pulse continuously without collapsing to the charge frame.
    const index = tick < 4 ? tick : [2, 1, 2, 3][tick % 4];
    return draw(ctx, effect.type, index, x, y, width, height, effect.facing);
  }

  function impact(ctx, wave, cameraX, index) {
    const id = wave.type, x = wave.x - cameraX, r = wave.radius;
    if (id === 'lightning-chain' || id === 'lightning-dash') {
      const dx = wave.x - wave.fromX, dy = wave.y - wave.fromY;
      const length = Math.hypot(dx, dy);
      ctx.save();
      ctx.translate(wave.fromX - cameraX, wave.fromY);
      ctx.rotate(Math.atan2(dy, dx));
      const drawn = draw(ctx, id, index, length/2, 0, Math.max(8,length), Math.min(74, 26+length*.2));
      ctx.restore();
      return drawn;
    }
    const dir = wave.fromX || 1;
    switch (id) {
      case 'fire-breath': return draw(ctx, id, index, x, wave.y, r, r*.84, dir, 3);
      case 'earth-fist': return draw(ctx, id, index, x, wave.y-42, 2*r, 1.6*r, dir);
      case 'water-geyser': return draw(ctx, id, index, x, wave.y, 2*r, 2.6*r);
      case 'lightning-sky': case 'lightning-judgment':
        return draw(ctx, id, index, x, wave.y, 2*r, Math.max(180,2.4*r));
      case 'earth-collapse': return draw(ctx, id, index, x, wave.y, 2*r, 1.05*r, dir);
      case 'fire-mine': case 'fire-meteors':
        return draw(ctx, 'fire-devastation', index, x, wave.y, 2*r, 1.5*r);
      case 'earth-wall': return draw(ctx, 'earth-collapse', index, x, wave.y, 2*r, r);
      case 'earth-golem': return draw(ctx, 'earth-fist', index, x+dir*r*.55, wave.y-54, r, r, dir);
      default: return false;
    }
  }
  window.JutsuEffects = {ready: Promise.all(loads), frame, draw, field, impact};
})();
