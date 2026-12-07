(() => {
  'use strict';

  const root = 'assets/personagem/';
  const revision = '?v=combo-extra-1';
  const cell = 96;
  const anchor = 48;
  const feet = 84;
  const layers = {};
  const requests = new Map();
  const skinAtlases = new Map();
  const comboWearables = new Map();
  const hair = {
    'topknot-side': { width: 30, x:.55, y:.77 },
    'braid-side': { width: 47, x:.75, y:.53 },
    'bowl-side': { width: 24, x:.53, y:.68 },
    'buns-side': { width: 32, x:.56, y:.68 },
    'crest-side': { width: 31, x:.55, y:.74 },
    'short-side': { width: 28, x: .51, y: .62 },
    'tied-side': { width: 34, x: .67, y: .64 },
    'silver-side': { width: 30, x: .59, y: .69 },
    'mohawk-side': { width: 27, x: .57, y: .77 },
  };
  const helmets = {
    'mascara-coruja': { width:18, x:.38, y:.48, showsHair:true },
    'mascara-espiral': { width:18, x:.38, y:.48, showsHair:true },
    'mascara-hannya': { width:21, x:.42, y:.52, showsHair:true },
    'visor-kara': { width:17, x:.35, y:.37, showsHair:true },
    'capuz-shinobi': { width: 24, x: .57, y: .60 },
    'kabuto-rubro': { width: 28, x: .55, y: .65 },
    'elmo-ferro': { width: 24, x: .57, y: .58 },
    'kabuto-marfim': { width: 28, x: .54, y: .65 },
    'kabuto-dourado': { width: 29, x: .55, y: .64 },
    'capuz-anbu': { width: 24, x: .60, y: .58 },
    'bandana-folha': { width: 23, x: .42, y: 1.03, showsHair: true },
    'mascara-anbu': { width: 17, x: .35, y: .49, showsHair: true },
    'mascara-bijuu': { width: 21, x: .42, y: .52, showsHair: true },
  };
  const baseFiles = ['body', 'shirt', 'pants', 'vest', 'shinobi-pants', 'kunai', ...Object.keys(hair).map(key => 'hair-' + key)];

  function solidWearable(image) {
    const atlas = document.createElement('canvas');
    atlas.width = image.width;
    atlas.height = image.height;
    const context = atlas.getContext('2d', { willReadFrequently: true });
    context.drawImage(image, 0, 0);
    const pixels = context.getImageData(0, 0, atlas.width, atlas.height);
    const rgba = pixels.data;
    for (let i = 3; i < rgba.length; i += 4) {
      // Cloth covers the skin inside the garment. Keep the translucent outline
      // pixels so the sprite still has smooth edges when the pose tilts.
      if (rgba[i] >= 158) rgba[i] = 255;
    }
    context.putImageData(pixels, 0, 0);
    return atlas;
  }

  function loadImage(name) {
    if (requests.has(name)) return requests.get(name);
    const image = new Image();
    const promise = new Promise((resolve, reject) => {
      image.onload = () => {
        const wearableAtlas = name !== 'body' && image.width === cell * 8 && image.height === cell * 12;
        layers[name] = wearableAtlas ? solidWearable(image) : image;
        resolve();
      };
      image.onerror = () => reject(new Error('Não foi possível carregar o sprite do Ninja: ' + name));
      const folder = name === 'body' ? root : name.startsWith('hair-') ? root + 'cabelos/' : 'assets/itens/equipados/';
      image.src = folder + name + '.png' + revision;
    });
    requests.set(name, promise);
    return promise;
  }

  function drawAttachment(context, image, x, y, width, pivotX, pivotY, angle, maxHeight = Infinity) {
    if (!image) return;
    const height = Math.min(maxHeight, image.height * width / image.width);
    const fittedWidth = height * image.width / image.height;
    context.save();
    context.translate(x, y);
    context.rotate(angle);
    context.drawImage(image, -fittedWidth * pivotX, -height * pivotY, fittedWidth, height);
    context.restore();
  }

  function bodyForSkin(tone) {
    const body = layers.body;
    const { defaultSkinTone, ninjaSkinTones } = window.RPG_CONFIG;
    if (!tone || tone === defaultSkinTone) return body;
    if (skinAtlases.has(tone)) return skinAtlases.get(tone);

    const atlas = document.createElement('canvas');
    atlas.width = body.width;
    atlas.height = body.height;
    const context = atlas.getContext('2d', { willReadFrequently: true });
    context.drawImage(body, 0, 0);
    const pixels = context.getImageData(0, 0, atlas.width, atlas.height);
    const data = pixels.data;
    const shades = ninjaSkinTones[tone].shades;
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i], g = data[i + 1], b = data[i + 2];
      // Only recolor the orange skin palette on the body atlas. Keep the eyes,
      // shorts and dark outline as drawn, and leave equipment layers alone.
      if (!data[i + 3] || r < 55 || r - g < 12 || g - b < 5 || r - b < 27) continue;
      const luminance = r * .2126 + g * .7152 + b * .0722;
      const position = Math.min(2, Math.max(0, (luminance - 40) / 82));
      const lower = position < 1 ? 0 : 1;
      for (let channel = 0; channel < 3; channel++) {
        const start = shades[lower][channel];
        data[i + channel] = start + (shades[lower + 1][channel] - start) * (position - lower);
      }
    }
    context.putImageData(pixels, 0, 0);
    skinAtlases.set(tone, atlas);
    return atlas;
  }

  // Keep only the selected tint for each cut, including when a color picker is dragged.
  const tintedHair = new Map();
  function hairForColor(style, color) {
    const image = layers['hair-' + style];
    if (!image) return null;
    if (tintedHair.get(style)?.color === color) return tintedHair.get(style).image;
    const rgb = [1,3,5].map(start => parseInt(color.slice(start, start + 2), 16));
    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(image, 0, 0);
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
    for (let i = 0; i < pixels.data.length; i += 4) {
      if (!pixels.data[i + 3]) continue;
      const light = pixels.data[i] / 255;
      for (let ch = 0; ch < 3; ch++) {
        const mid = rgb[ch];
        pixels.data[i + ch] = light < .55 ? mid * light / .55 :
          mid + (255 - mid) * (light - .55) * 1.65;
      }
    }
    ctx.putImageData(pixels, 0, 0);
    tintedHair.set(style, { color, image:canvas });
    return canvas;
  }

  const weaponSizes = {
    'cutelo-kiri': [53,.16], 'espada-tubarao':[50,.13], 'machado-pedreira':[41,.22],
    'machado-chakra':[36,.19], 'tchaco-folha':[36,.21], 'bastao-triplo':[49,.22],
    'bastao-peregrino':[57,.32], 'foice-tripla':[55,.22], 'kanabo-ferro':[44,.16],
    'clava-raiz':[39,.18], 'gunbai-guerra':[47,.18],
  };
  const doll = {
    poses: {},
    look(state) {
      const item = slot => window.ItemDatabase.byId[state?.equipment?.[slot]?.templateId];
      const armor = item('armor');
      const accessory = item('accessory')?.visual;
      return {
        hair: state?.ninjaHair || 'short', hairColor: state?.ninjaHairColor || window.RPG_CONFIG.defaultHairColor,
        skin: state?.ninjaSkinTone || window.RPG_CONFIG.defaultSkinTone,
        shirt: armor?.visual,
        cape: armor?.family === 'cloaks' ? armor.visual + '-cape' : undefined,
        pants: item('pants')?.visual,
        weapon: item('weapon')?.visual,
        weaponFamily: item('weapon')?.family,
        boots: item('boots')?.visual,
        helmet: item('helmet')?.visual,
        gloves: item('gloves')?.visual,
        accessory,
      };
    },
    showsHair(helmet) {
      return !helmet || Boolean(helmets[helmet]?.showsHair);
    },
    prepare(look) {
      const names = [look.shirt, look.cape, look.pants, look.weapon, look.boots, look.helmet,
        look.gloves, look.accessory].filter(Boolean);
      return Promise.all(names.map(loadImage));
    },
    draw(context, action, index, look) {
      const frames = doll.poses[action];
      if (!frames?.length) return;
      const [row, column, headX, headY, tilt, gripX, gripY, weaponAngle, gearRow = row, gearColumn = column] = frames[Math.min(Math.max(0, index), frames.length - 1)];
      const body = bodyForSkin(look.skin);
      const head = { x: headX - anchor, y: headY - feet };
      const shoulder = { x: head.x * .60, y: head.y + 13 };
      const waist = { x: head.x * .18, y: Math.min(-10, head.y + 29) };
      const hand = { x: gripX - anchor, y: gripY - feet };
      function drawLayer(name) {
        const image = layers[name];
        if (!image) return;
        const extraComboPose = action === 'combo' && row === 0 && column >= 2 && column <= 5;
        if (!extraComboPose) {
          context.drawImage(image, gearColumn * cell, gearRow * cell, cell, cell, -anchor, -feet, cell, cell);
          return;
        }
        const shirt = name === look.shirt;
        const sourceRow = shirt ? 5 : gearRow;
        const sourceColumn = shirt ? 0 : gearColumn;
        const offsetX = shirt ? Math.round(headX - 54.8) : 0;
        const offsetY = shirt ? Math.round(headY - 34.7) : 0;
        const key = [name, row, column, sourceRow, sourceColumn, offsetX, offsetY].join(':');
        let tile = comboWearables.get(key);
        if (!tile) {
          tile = document.createElement('canvas');
          tile.width = tile.height = cell;
          const tileContext = tile.getContext('2d');
          tileContext.drawImage(image, sourceColumn * cell, sourceRow * cell, cell, cell,
            offsetX, offsetY, cell, cell);
          tileContext.globalCompositeOperation = 'destination-in';
          tileContext.drawImage(layers.body, column * cell, row * cell, cell, cell,
            0, 0, cell, cell);
          comboWearables.set(key, tile);
        }
        context.drawImage(tile, -anchor, -feet);
      }
      drawAttachment(context, layers[look.cape], shoulder.x - 4, shoulder.y - 4, 38, .77, .09, tilt * .7, -shoulder.y - 1);
      context.drawImage(body, column * cell, row * cell, cell, cell, -anchor, -feet, cell, cell);
      drawLayer(look.pants);
      drawLayer(look.boots);
      drawLayer(look.shirt);
      const accessory = layers[look.accessory];
      if (look.accessory === 'amuleto-selo')
        drawAttachment(context, accessory, shoulder.x + 2, shoulder.y + 3, 9, .48, .12, tilt);
      if (look.accessory === 'cinto-tatico') {
        drawAttachment(context, accessory, waist.x, waist.y - 1, 21, .51, .38, tilt, 10);
      } else if (look.accessory === 'orbe-da-verdade') {
        drawAttachment(context, accessory, shoulder.x - 16, waist.y, 12, .5, .5, tilt);
      }
      const weapon = layers[look.weapon];
      if (weapon) {
        const held = row <= 5;
        const shuriken = look.weaponFamily === 'shuriken';
        const longWeapon = look.weaponFamily === 'ninja-weapon';
        const [size, grip] = weaponSizes[look.weapon] || (shuriken ? [17,.48] : longWeapon ? [39,.19] : [24,.30]);
        const width = held ? size : size * .72;
        drawAttachment(context, weapon, hand.x, hand.y, width, grip, .5, weaponAngle * Math.PI / 180);
        if (held) {
          // A small part of the grip stays behind the fingers.
          const x = Math.floor(gripX), y = Math.floor(gripY);
          context.drawImage(body, column * cell + x - 2, row * cell + y - 2, 4, 4,
            x - anchor - 2, y - feet - 2, 4, 4);
        }
      }
      if (look.gloves) {
        const reach = Math.atan2(hand.y - shoulder.y, hand.x - shoulder.x);
        drawAttachment(context, layers[look.gloves],
          hand.x - 5 * Math.cos(reach), hand.y - 5 * Math.sin(reach), 10, .5, .5, reach, 7);
      }
      if (look.accessory?.startsWith('anel-')) {
        drawAttachment(context, accessory, hand.x + 2, hand.y + 1, 6, .5, .5, 0);
      }
      const helmet = layers[look.helmet];
      const style = hair[look.hair + '-side'] ? look.hair + '-side' : 'short-side';
      if ((!helmet || doll.showsHair(look.helmet)) && look.hair !== 'bald') {
        const fit = hair[style];
        drawAttachment(context, hairForColor(style, look.hairColor || window.RPG_CONFIG.defaultHairColor), head.x, head.y, fit.width, fit.x, fit.y, tilt);
      }
      if (helmet) {
        const fit = helmets[look.helmet];
        drawAttachment(context, helmet, head.x, head.y, fit.width, fit.x, fit.y, tilt, 29);
      }
    },
  };

  const images = baseFiles.map(loadImage);
  const manifest = fetch(root + 'poses.json' + revision).then(response => {
    if (!response.ok) throw new Error('Não foi possível carregar as poses do Ninja.');
    return response.json();
  });
  doll.ready = Promise.all([manifest, ...images]).then(([poses]) => { doll.poses = poses; });
  window.ninjaDoll = doll;
})();
