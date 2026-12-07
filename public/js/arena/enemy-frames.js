(() => {
  'use strict';
  const villageNames = {
    leaf: 'Batedor da Folha',
    sand: 'Tecelão da Areia',
    mist: 'Lâmina da Névoa',
    cloud: 'Punho da Nuvem',
    stone: 'Guardião da Pedra',
  };
  const campaignNames = {
    cloak: 'Ninja de Manto',
    curse: 'Ninja com a Marca da Maldição',
    beast: 'Criatura das Raízes',
    moon: 'Kaguya',
  };
  const importedEnemies = window.enemyCatalog || {};
  const pixelArtNames = {
    ...villageNames, ...campaignNames,
    ...Object.fromEntries(Object.entries(importedEnemies).map(([id, enemy]) => [id, enemy.name])),
  };
  const atlas = Object.fromEntries(Object.entries(pixelArtNames).map(([id, name]) =>
    [id, { name, pixelArt: true, walk: [], attack: [] }]));
  function loadSheet(path) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error(`Não foi possível carregar a folha ${path}.`));
      image.src = path;
    });
  }

  function visibleHeight(canvas) {
    const { data } = canvas.getContext('2d', { willReadFrequently: true })
      .getImageData(0, 0, canvas.width, canvas.height);
    let top = canvas.height, bottom = -1;
    for (let y = 0; y < canvas.height; y++) for (let x = 0; x < canvas.width; x++) {
      if (data[(y * canvas.width + x) * 4 + 3] < 40) continue;
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
    return bottom >= top ? bottom - top + 1 : canvas.height;
  }

  const pixelArt = Object.keys(pixelArtNames).map(async kind => {
    const folder = importedEnemies[kind]?.boss ? 'chefes' : 'inimigos';
    const sheet = await loadSheet(`assets/${folder}/${kind}.png?v=2`);
    const cell = sheet.width / 3;
    if (!Number.isInteger(cell) || ![160, 256].includes(cell) || sheet.height !== 2 * cell) {
      throw new Error(`Dimensões incorretas na folha de ${pixelArtNames[kind]}.`);
    }
    for (const [row, action] of ['walk', 'attack'].entries()) {
      atlas[kind][action] = Array.from({ length: 3 }, (_, column) => {
        const canvas = document.createElement('canvas');
        canvas.width = cell;
        canvas.height = cell;
        canvas.getContext('2d').drawImage(sheet, column * cell, row * cell, cell, cell, 0, 0, cell, cell);
        return { image: canvas, anchor: cell / 2, feet: cell === 256 ? 230 : 144, scale: 1 };
      });
    }
    const definition = importedEnemies[kind];
    if (definition?.attackFrames) {
      const poses = [...atlas[kind].walk, ...atlas[kind].attack];
      atlas[kind].walk = definition.walkFrames.map(index => poses[index]);
      atlas[kind].attack = definition.attackFrames.map(index => poses[index]);
    }
    atlas[kind].impactFrame = definition?.impactFrame;
    const targetHeight = definition?.h || (['cloud', 'leaf', 'mist', 'sand'].includes(kind) ? 100 : 0);
    if (targetHeight) {
      const scale = targetHeight / visibleHeight(atlas[kind].walk[0].image);
      for (const frame of [...atlas[kind].walk, ...atlas[kind].attack]) frame.scale = scale;
    }
  });
  atlas.ready = Promise.all(pixelArt);
  window.enemyFrames = atlas;
})();
