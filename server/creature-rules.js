'use strict';

// Each row assigns a fixed item pool, base defense and contact effect to its species.
const rules = {};
function assign(species, defense, effect, items) {
  for (const id of species.split(' ')) rules[id] = { defense, effect, items: items.split(' ') };
}
assign('leaf moss-scout', 0, null, 'kunai bandana-folha sandalia-genin');
assign('rogue', 0, null, 'shuriken-aco bolsa-kunai calca-genin');
assign('root-ent moss-golem boss-forest-colossus', 4, 'slow', 'bracadeira-chunin kunai-jade samurai-jade');
assign('danzo', 5, 'illusion', 'mascara-anbu pergaminho-selo colete-jonin');
assign('sand dune-scout dune-wanderer', 1, null, 'colete-dunas calca-dunas shuriken-ambar');
assign('dune-scorpion sand-lizard', 2, 'slow', 'kama bolsa-tatica bota-couro');
assign('cursed-mummy', 3, 'curse', 'capuz-shinobi kunai-sombra pergaminho-selo');
assign('sasori', 6, 'curse', 'lamina-chakra amuleto-selo colete-rubro');
assign('mist mist-tide-hunter', 1, 'slow', 'colete-nevoa bota-nevoa ninjato');
assign('red-herald crimson-exile', 2, 'burn', 'shuriken-rubro kunai-brasa colete-rubro');
assign('cloak', 2, null, 'colete-noite calca-sombra capuz-anbu');
assign('konan', 5, 'slow', 'shuriken-fuuma pergaminho-sombras manto-kage');
assign('straw-wanderer fur-hunter boss-wandering-blade', 2, null, 'ninjato sai bota-shinobi');
assign('iron-samurai boss-iron-titan', 7, null, 'samurai-ferro elmo-ferro bota-samurai');
assign('zabuza mist-great-blade', 5, 'freeze', 'lamina-crescente kunai-geada colete-nevoa');
assign('mist-twin-fang mist-silver-blade', 3, 'freeze', 'kunai-geada shuriken-geada katana-shinobi');
assign('mist-iron-reaver', 6, 'slow', 'lamina-crescente colete-nevoa kabuto-marfim');
assign('kisame', 7, 'slow', 'lamina-chakra manto-kage pergaminho-invocacao');
assign('curse orochimaru boss-serpent-lord', 4, 'curse', 'kunai-sombra pergaminho-selo amuleto-selo');
assign('sound-guard violet-oracle', 2, 'illusion', 'pergaminho-sombras capuz-shinobi shuriken-vento');
assign('beast forest-wolf', 3, null, 'bracadeira-chunin bota-couro colete-chunin');
assign('itachi', 6, 'illusion', 'pergaminho-sombras manto-kage anel-sabio');
assign('pain boss-six-path-prophet', 8, 'curse', 'anel-rinne cajado-rinne armadura-rinne');
assign('cloud mist-storm-runner raikage', 4, 'shock', 'kunai-raio espada-chidori manopla-kage');
assign('stone', 7, null, 'colete-chunin samurai-ferro kabuto-rubro');
assign('kakuzu deidara', 6, 'burn', 'kunai-brasa pergaminho-invocacao samurai-dourada');
assign('karin hidan kimimaro', 5, 'curse', 'foice-selada amuleto-selo kabuto-marfim');
assign('mifune boss-blade-shogun', 8, null, 'katana-shinobi samurai-dourada kabuto-dourado');
assign('moon lunar-priestess', 5, 'freeze', 'orbe-da-verdade anel-sabio manto-seis-caminhos');
assign('pale-hunter', 3, 'slow', 'cinto-tatico calca-sombra lamina-chakra');
assign('zetsu-hunter zetsu-root', 4, 'slow', 'bracadeira-chunin cinto-tatico amuleto-selo');
assign('madara', 9, 'illusion', 'mascara-bijuu manto-seis-caminhos pergaminho-criacao');
assign('kaguya boss-moon-empress', 10, 'freeze', 'orbe-da-verdade pergaminho-criacao armadura-rinne');
assign('momoshiki', 12, 'shock', 'espada-hagoromo cajado-rinne anel-rinne');
assign('trail-raider', 0, null, 'kunai bolsa-kunai calca-genin tchaco-folha');
assign('falls-scarf', 2, null, 'kunai-brasa poncho-cascata bolsa-tatica');
assign('seal-infiltrator', 3, 'curse', 'kunai-sombra kimono-serpente pergaminho-selo');
assign('grass-bow', 1, null, 'rolo-bambu bandana-folha sandalia-genin');
assign('shadow-kunai', 3, null, 'kunai-sombra manto-nuvens mascara-espiral');
assign('bridge-blade', 2, null, 'ninjato katana-shinobi bota-nevoa');
assign('steam-dual', 2, null, 'sai kama bracadeira-chunin');
assign('rain-bow', 1, null, 'shuriken-aco rolo-cartografia capuz-shinobi');
assign('iron-lancer', 6, null, 'bastao-triplo greva-lacada samurai-ferro');
assign('violet-channeler', 3, 'curse', 'pergaminho-sombras anel-rinne capuz-anbu');

// As tabelas personalizadas do desenvolvedor continuam tendo precedência.
for (const [item, species] of [
  ["couraca-kiri", "mist kisame"],
  ["armadura-bambu", "moss-golem root-ent karin boss-forest-colossus"],
  ["couraca-solar", "mifune madara boss-blade-shogun"],
  ["manto-nuvens", "itachi hidan crimson-exile"],
  ["poncho-cascata", "kakuzu straw-wanderer cloak fur-hunter"],
  ["haori-hokage", "danzo zetsu-root"],
  ["kimono-serpente", "orochimaru kimimaro curse boss-serpent-lord"],
  ["jaqueta-cientifica", "momoshiki lunar-priestess"],
  ["mascara-coruja", "rogue danzo"],
  ["mascara-espiral", "madara pain"],
  ["mascara-hannya", "zabuza mist-twin-fang mist-silver-blade"],
  ["visor-kara", "moon momoshiki"],
  ["cutelo-kiri", "zabuza mist-iron-reaver boss-wandering-blade mist-great-blade"],
  ["espada-tubarao", "kisame"],
  ["machado-pedreira", "stone deidara"],
  ["machado-chakra", "raikage momoshiki"],
  ["tchaco-folha", "leaf rogue moss-scout"],
  ["bastao-triplo", "sound-guard kimimaro"],
  ["bastao-peregrino", "pain konan red-herald boss-six-path-prophet"],
  ["foice-tripla", "hidan"],
  ["kanabo-ferro", "iron-samurai mifune boss-iron-titan"],
  ["clava-raiz", "root-ent beast forest-wolf"],
  ["gunbai-guerra", "madara zetsu-hunter"],
  ["rolo-bambu", "leaf rogue"],
  ["rolo-pacto", "karin sasori cursed-mummy violet-oracle"],
  ["rolo-cartografia", "mist konan mist-tide-hunter"],
  ["rolo-interdito", "kaguya orochimaru boss-moon-empress"],
  ["rolo-cartucho", "momoshiki"],
  ["geta-junco", "sand dune-scorpion dune-scout dune-wanderer sand-lizard"],
  ["greva-lacada", "iron-samurai mifune"],
  ["bota-relampago", "cloud raikage mist-storm-runner"],
  ["bota-propulsora", "pale-hunter kaguya"],
]) {
  for (const id of species.split(' ')) rules[id].items.push(item);
}

function lootTable(kind, heavy, boss, overrides) {
  return overrides[kind] || {
    items: rules[kind].items,
    chance: boss ? 1 : heavy ? .08 : .05,
    eliteChance: boss ? 1 : .15,
    guaranteedOnKill: 18,
  };
}
module.exports = { rules, lootTable };
