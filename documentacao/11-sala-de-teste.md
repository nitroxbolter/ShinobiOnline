# Sala de treino do desenvolvedor

Abra Configurações → Geral → Abrir painel de desenvolvedor → Sala de teste.

- Ative o treino ou escolha Conjunto básico / Melhores equipamentos.
- Use Equipamentos para montar a build no inventário e nos slots normais do personagem.
- Use Grimório para escolher os quatro atalhos com a interface normal de jutsus, Taijutsu e portões.
- Em Equipamentos ou Grimório, use **Salvar e voltar ao treino** para aguardar as alterações e abrir a sala com a build equipada. Consultar um ícone do Grimório mostra seus detalhes; para equipar, escolha um dos atalhos 1–4, como no jogo normal.
- Entre na sala: há apenas o personagem, os cinco bonecos próximos e os controles normais de combate. Não há estágio, objetivo, contador de fases ou painel de DPS.
- A seta retorna aos ajustes. Entrar novamente recupera HP, chakra, recargas e bonecos. Encerrar teste restaura o personagem normal.

O personagem temporário é nível 100. Um ninja elemental tem todos os elementos e 40 jutsus no grau 5, além das dez técnicas físicas no grau 5 e dos oito portões. Um ninja com caminho inicial Taijutsu mantém os jutsus elementais bloqueados também no treino, mas tem todas as técnicas físicas e portões. Pode usar e redefinir os pontos de atributo em Jogador → Herói e redefinir pontos no Grimório para testar progressões. Os dois presets usam o mesmo nível. No básico, os itens são comuns; no avançado, lendários. O inventário de teste contém o catálogo completo, exibido na grade e com rolagem normal. A capacidade especial se aplica somente ao treino; o inventário real mantém o limite de 30.

Na sala de treino, o chakra regenera pela mesma fórmula do combate normal: 2 pontos por segundo como base, mais 0,01 por ponto no atributo Chakra e os bônus de itens. Agachar acrescenta 6 pontos por segundo. Assim, os testes de build mostram o ritmo real de uso dos jutsus.

Os cinco bonecos de madeira ficam próximos, sem caminhar nem atacar. Cada um tem 100.000 HP e defesa zero; ao zerar, a vida é restaurada sem morte, recompensas, drops ou progresso de campanha. Recebem dano e efeitos de status normalmente.

O perfil de treino existe apenas na memória do servidor, separado do personagem normal e sem gravação no banco. Encerrar, sair da conta ou reiniciar o servidor descarta o teste. A permissão é validada pelo servidor usando o personagem normal.

Código: server/training.js, server/api.js e server/combat.js. Arte editável dos bonecos: public/assets/inimigos/boneco-treino.svg.
