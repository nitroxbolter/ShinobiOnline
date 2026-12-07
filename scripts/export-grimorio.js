'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {elements,ranked,categories}=require('../public/js/catalogos/elements');
const fmt=n=>n.toLocaleString('pt-BR',{maximumFractionDigits:2});
const labels={radius:'raio (px)',range:'alcance (px)',speed:'velocidade (px/s)',splash:'raio da explosão (px)',push:'empurrão (px)',pull:'atração (px)',trigger:'raio de ativação (px)',duration:'duração (s)',pulses:'impactos programados',damage:'dano base por impacto',burn:'queimadura (s)',slow:'lentidão (s)',bind:'congelamento (s)',curse:'maldição (s)',illusion:'genjutsu (s)',lift:'lançamento (s)',stun:'paralisia (s)',stagger:'desequilíbrio (s)',shield:'proteção (s)',jumps:'saltos',falloff:'dano conservado por salto',bossBonus:'multiplicador contra chefes',durability:'projéteis interceptados'};
const doc=['# Grimório de combate — 40 jutsus','',
'Cada elemento contém oito técnicas. Os quatro atalhos aceitam qualquer técnica aprendida. Aprender um elemento concede a primeira técnica. Cada nova técnica custa um ponto e exige o nível mínimo do ninja e a técnica anterior do ramo. Cada melhoria custa um ponto até o grau 5.','',
'## Dano, custo e evolução','',
'O dano de cada acerto é arredondado separadamente. Com 15 de poder elemental, no nível 1 e sem crítico, o dano por impacto contra defesa zero é o valor da tabela. A defesa base da criatura multiplica o dano por 100 / (100 + 4 × defesa). A maldição multiplica o dano recebido por 1,2. Para outro ninja, multiplique o dano base pelo poder elemental dividido por 15, pelo fator do nível da técnica (1 / 1,12 / 1,24 / 1,36 / 1,48) e pelo multiplicador crítico quando houver. Poder elemental = 15 + 0,35 × pontos em Chakra + (nível − 1). Ataque físico, pontos em Taijutsu e bônus de Ataque dos itens não aumentam esses jutsus. A evolução final pode trocar parte do dano por impactos extras.','',
'Os custos de chakra foram aumentados em 20% sobre os valores originais, arredondados para cima. O chakra máximo inicial é 50; técnicas acima desse valor exigem pontos no atributo Chakra. No nível 2 aumenta o alcance ou a área. No nível 3 cai o custo. No nível 4 cai a recarga. As colunas com uma seta indicam o valor inicial e o valor após a melhoria. A preparação é o tempo até o primeiro disparo ou a criação do efeito. Armadilhas, meteoros e projéteis ainda precisam alcançar o alvo.','',
'**Leitura dos impactos.** Cada projétil perfurante acerta cada alvo uma vez. O bumerangue pode acertar o mesmo inimigo uma vez na ida e outra na volta. Uma corrente usa cada alvo uma vez por lançamento. Campos e invocações só acertam quem estiver na área de cada pulso. A muralha causa dano ao expirar. O golem perde uma carga de resistência por projétil interceptado.','',
'**Efeitos secundários.** Queimadura causa 4 de dano base a cada segundo. Reaplicar renova a duração e mantém uma única queimadura. Explosões das brasas causam 55% do impacto aos vizinhos. O Raio Celestial aplica 45% aos vizinhos. O último pulso do Julgamento usa 1,6× o dano e 2,4× o raio. Lentidão reduz o ritmo de aproximação em 45%. A proteção da montanha reduz em 40% o dano direto recebido.','',
'**Controle.** Chefes e elites resistem a deslocamento e lançamento, sofrem metade da duração da lentidão e até 0,18 s de interrupção, com 2,8 s de imunidade ao próximo controle forte. Nos inimigos comuns a janela de imunidade é de 0,3 s após o controle. Prisões, paralisias e desequilíbrios interrompem ataques.',''];
for(const e of elements){
  doc.push('## '+e.name+' · '+e.style,'','| Técnica | Categoria · nível do ninja | Dano por impacto nos níveis 1 / 2 / 3 / 4 / 5 | Dano direto por uso¹ | Chakra | Recarga (s) | Preparação (s) |','|---|---|---|---:|---:|---:|---:|');
  for(const s of e.skills){
    const m=ranked(s.id,5),damages=[1,2,3,4,5].map(r=>Math.round(ranked(s.id,r).damage*(1+(r-1)*.12)));
    doc.push('| '+[s.name,categories[s.tier-1]+' · '+s.level,damages.join(' / '),s.mode==='judgment'?fmt(s.damage*(s.pulses-1)+Math.round(s.damage*1.6)):s.damage*(s.mode==='return'?2:s.pulses),s.chakraCost+' → '+m.chakraCost,fmt(s.cooldown)+' → '+fmt(m.cooldown),fmt(s.prep)].join(' | ')+' |');
  }
  doc.push('','| Técnica | Comportamento e impactos no nível 1 | Nível 2 | Evolução no nível 5 |','|---|---|---|---|');
  for(const s of e.skills){
    const m=ranked(s.id,2);
    const reach=m.radius!==s.radius?'Raio '+m.radius+' px':'Alcance '+m.range+' px';
    const notes=[s.description];
    if(s.pulses>1)notes.push(s.pulses+' emissões a intervalos de '+fmt(s.interval)+' s.');
    else if(s.mode==='chain')notes.push('Até '+(s.jumps+1)+' alvos, conservando '+Math.round(s.falloff*100)+'% do dano a cada salto.');
    else if(s.mode!=='return')notes.push('Um impacto principal por alvo.');
    for(const key of ['burn','slow','bind','curse','illusion','lift','stun','stagger','shield','duration','durability'])if(s[key])notes.push(labels[key]+' '+fmt(s[key])+'.');
    const evo=Object.entries(s.mastery).map(([key,val])=>labels[key]+' '+fmt(val)).join(' · ');
    doc.push('| '+[s.name,notes.join(' '),reach,evo].join(' | ')+' |');
  }
  doc.push('');
}
doc.push('¹ Total direto condicional a 15 de ataque, técnica no nível 1 e sem crítico, se todos os impactos principais alcançarem o mesmo alvo. Para correntes, o valor corresponde ao primeiro alvo. Explosões secundárias, bônus contra chefes e queimadura são contabilizados separadamente.','');
doc.push('Fontes do jogo: [catálogo](../public/js/catalogos/elements.js), [motor dos jutsus](../server/jutsu-engine.js), [efeitos elementais](../server/elemental-status.js) e [combate](../server/combat.js).','');
fs.writeFileSync(path.join(__dirname,'../documentacao/07-grimorio-danos-e-comportamentos.md'),doc.join('\n'));

