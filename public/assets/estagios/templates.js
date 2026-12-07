(() => {
  'use strict';
  // Um local por registro. parent aponta para o ID do local anterior.
  // A ordem dos registros é usada pelos perfis salvos. Acrescente novos locais ao final.
  const locais = [
    {
      id: "leaf",
      country: "País do Fogo",
      name: "Aldeia da Folha",
      parent: null,
      depth: 0,
      terrain: "forest",
      boss: "Danzō",
      bossId: "danzo",
      foes: ["leaf", "trail-raider", "root-ent"],
      labels: ["Portões de Konoha", "Bosque de treino", "Mercado da Folha", "Rio Naka", "Distrito Uchiha", "Floresta da Morte", "Posto da ANBU", "Galerias da Raiz", "Conselho da Folha", "Sede da Raiz"]
    },
    {
      id: "sand",
      country: "País do Vento",
      name: "Aldeia da Areia",
      parent: "leaf",
      depth: 2,
      terrain: "desert",
      boss: "Sasori",
      bossId: "sasori",
      foes: ["sand", "dune-scorpion", "cursed-mummy"],
      labels: ["Portão de arenito", "Dunas vermelhas", "Poço do oásis", "Bazar de Suna", "Oficina de venenos", "Passagem das agulhas", "Torre de vigia", "Teatro de bonecos", "Câmara de fios", "Oficina das cem marionetes"]
    },
    {
      id: "rain",
      country: "País da Chuva",
      name: "Aldeia da Chuva",
      parent: "leaf",
      depth: 2,
      terrain: "mist",
      boss: "Konan",
      bossId: "konan",
      foes: ["rain-bow", "red-herald", "cloak"],
      labels: ["Eclusa sul", "Cais silencioso", "Viela dos canos", "Mercado alagado", "Aqueduto", "Antena partida", "Passarela de ferro", "Chaminés", "Ponte de papel", "Santuário do anjo"]
    },
    {
      id: "bridge",
      country: "País das Ondas",
      name: "Grande Ponte Naruto",
      parent: "leaf",
      depth: 2,
      terrain: "bridge",
      boss: "Zabuza",
      bossId: "zabuza",
      foes: ["bridge-blade", "straw-wanderer", "iron-samurai"],
      labels: ["Cais de Tazuna", "Margem leste", "Aldeia pesqueira", "Doca abandonada", "Pilares de concreto", "Armazém costeiro", "Andaimes", "Vão central", "Passarela da névoa", "Topo da ponte"]
    },
    {
      id: "mist",
      country: "País da Água",
      name: "Aldeia da Névoa",
      parent: "bridge",
      depth: 4,
      terrain: "mist",
      boss: "Kisame",
      bossId: "kisame",
      foes: ["mist", "mist-twin-fang", "mist-iron-reaver"],
      labels: ["Enseada oculta", "Estrada de bruma", "Pântano", "Portão de Kiri", "Canal antigo", "Quartel das lâminas", "Bosque de bambu", "Templo submerso", "Lago imóvel", "Arena das sete espadas"]
    },
    {
      id: "sound",
      country: "País dos Campos de Arroz",
      name: "Esconderijo de Orochimaru",
      parent: "oto",
      depth: 6,
      terrain: "vault",
      boss: "Orochimaru",
      bossId: "orochimaru",
      foes: ["seal-infiltrator", "sound-guard", "beast"],
      labels: ["Arrozais", "Túnel das cobras", "Guarita do Som", "Poço de pedra", "Celas", "Arquivo de selos", "Laboratório", "Câmara de mudas", "Galeria branca", "Covil da serpente"]
    },
    {
      id: "akatsuki",
      country: "País dos Rios",
      name: "Esconderijo da Akatsuki",
      parent: "sand",
      depth: 4,
      terrain: "vault",
      boss: "Itachi",
      bossId: "itachi",
      foes: ["shadow-kunai", "crimson-exile", "red-herald"],
      labels: ["Margem do rio", "Ravina", "Cascata oculta", "Barreira dos selos", "Boca da caverna", "Galeria rubra", "Lago interior", "Pilares de pedra", "Círculo ritual", "Salão do selamento"]
    },
    {
      id: "pain",
      country: "País da Chuva",
      name: "Esconderijo de Pain",
      parent: "rain",
      depth: 4,
      terrain: "vault",
      boss: "Pain",
      bossId: "pain",
      foes: ["cloak", "red-herald", "violet-channeler"],
      labels: ["Canal da torre", "Entrada de ferro", "Escada espiral", "Galeria dos receptores", "Condutos", "Câmara animal", "Salão dos caminhos", "Observatório", "Altar negro", "Trono de Pain"]
    },
    {
      id: "cloud",
      country: "País do Relâmpago",
      name: "Aldeia da Nuvem",
      parent: "mist",
      depth: 6,
      terrain: "stone",
      boss: "Terceiro Raikage",
      bossId: "raikage",
      foes: ["cloud", "stone", "iron-samurai"],
      labels: ["Pé da serra", "Escadaria", "Ponte suspensa", "Portão de Kumo", "Cume das águias", "Templo do trovão", "Arena de treino", "Torre do raio", "Pico partido", "Terraço das nuvens"]
    },
    {
      id: "waterfall",
      country: "País da Cachoeira",
      name: "Aldeia da Cachoeira",
      parent: "rain",
      depth: 4,
      terrain: "forest",
      boss: "Kakuzu",
      bossId: "kakuzu",
      foes: ["falls-scarf", "root-ent", "beast"],
      labels: ["Foz do rio", "Caminho das quedas", "Passagem submersa", "Raízes antigas", "Doca dos pescadores", "Ponte de cipó", "Árvore sagrada", "Câmara da água", "Lago dos heróis", "Cascata oculta"]
    },
    {
      id: "grass",
      country: "País da Grama",
      name: "Aldeia da Grama",
      parent: "leaf",
      depth: 2,
      terrain: "forest",
      boss: "Karin",
      bossId: "karin",
      foes: ["rogue", "grass-bow", "curse"],
      labels: ["Campos verdes", "Moita de bambu", "Bosque de espinhos", "Posto de fronteira", "Rio da Grama", "Horto medicinal", "Passadiços", "Pátio dos guardas", "Bastião", "Mirante de Kusagakure"]
    },
    {
      id: "stone",
      country: "País da Terra",
      name: "Aldeia da Pedra",
      parent: "grass",
      depth: 4,
      terrain: "stone",
      boss: "Deidara",
      bossId: "deidara",
      foes: ["stone", "fur-hunter", "moss-golem"],
      labels: ["Desfiladeiro", "Escadaria de argila", "Pedreira", "Portões de Iwa", "Rua das torres", "Ponte de pedra", "Galeria dos mineiros", "Fortaleza", "Terraço elevado", "Oficina de argila"]
    },
    {
      id: "iron",
      country: "País do Ferro",
      name: "Fortaleza dos Samurais",
      parent: "stone",
      depth: 6,
      terrain: "stone",
      boss: "Mifune",
      bossId: "mifune",
      foes: ["iron-samurai", "mist-silver-blade", "iron-lancer"],
      labels: ["Bosque nevado", "Três Lobos", "Muralha norte", "Portões de ferro", "Pátio das espadas", "Dojo", "Passagem gelada", "Torre de vigia", "Salão do conselho", "Guarda de Mifune"]
    },
    {
      id: "steam",
      country: "País das Fontes Termais",
      name: "Aldeia das Fontes Termais",
      parent: "rain",
      depth: 4,
      terrain: "mist",
      boss: "Hidan",
      bossId: "hidan",
      foes: ["cloak", "steam-dual", "red-herald"],
      labels: ["Vale do vapor", "Nascentes", "Ponte escarlate", "Rua das lanternas", "Estalagem", "Banhos antigos", "Bosque termal", "Templo abandonado", "Trilha de cinzas", "Círculo de Jashin"]
    },
    {
      id: "oto",
      country: "País dos Campos de Arroz",
      name: "Aldeia do Som",
      parent: "sand",
      depth: 4,
      terrain: "forest",
      boss: "Kimimaro",
      bossId: "kimimaro",
      foes: ["sound-guard", "curse", "cloud"],
      labels: ["Terraços de arroz", "Posto de escuta", "Canal de irrigação", "Portões do Som", "Campo de treino", "Quartel leste", "Pavilhão dos ecos", "Galeria do selo", "Torre do sino", "Campo dos ossos"]
    },
    {
      id: "war",
      country: "Aliança Shinobi",
      name: "Campo da Quarta Guerra",
      parent: "cloud",
      depth: 8,
      terrain: "roots",
      boss: "Madara",
      bossId: "madara",
      foes: ["moon", "pale-hunter", "beast"],
      labels: ["Acampamento", "Linha de frente", "Trincheiras", "Colina dos sensores", "Bosque queimado", "Planície rachada", "Cratera", "Barreira vermelha", "Raízes do Dez-Caudas", "Campo dos Uchiha"]
    },
    {
      id: "tree",
      country: "Terra",
      name: "Árvore Divina",
      parent: "war",
      depth: 10,
      terrain: "roots",
      boss: "Kaguya",
      bossId: "kaguya",
      foes: ["moon", "lunar-priestess", "pale-hunter"],
      labels: ["Raiz exterior", "Vale branco", "Rochedo lunar", "Bosque de casulos", "Senda da seiva", "Escarpa vazia", "Portal de gelo", "Câmara ancestral", "Jardim do chakra", "Trono de Kaguya"]
    },
    {
      id: "dimension",
      country: "Além da Terra",
      name: "Dimensão Ōtsutsuki",
      parent: "tree",
      depth: 13,
      terrain: "vault",
      boss: "Momoshiki",
      bossId: "momoshiki",
      foes: ["moon", "lunar-priestess", "curse"],
      labels: ["Fenda dimensional", "Deserto rubro", "Escadas suspensas", "Ilhas invertidas", "Mar de cinzas", "Palácio negro", "Eclipse duplo", "Pilares celestes", "Jardim proibido", "Trono Ōtsutsuki"]
    }
  ];
  if (typeof module === 'object') module.exports = locais;
  else window.ShinobiStageTemplates = locais;
})();
