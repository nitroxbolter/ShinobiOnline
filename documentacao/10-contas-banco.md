# Contas, personagens e banco de dados

O login da conta usa de 3 a 24 letras, números, `_` ou `-`. A senha tem de 8 a 128 caracteres; a criação exige confirmação. A senha original não é salva: o servidor guarda um verificador scrypt de 32 bytes com salt aleatório por conta. O cookie de sessão é HttpOnly e SameSite=Strict, com Secure no HTTPS. O banco guarda somente o SHA-256 do token de sessão.

Cada conta pode ter até 6 personagens. O primeiro espaço é criado no cadastro. Depois de conectar, a tela inicial mostra apenas Jogar e Desconectar. Em Configurações → Conta ficam os dados da conta, um retrato frontal do personagem entre setas de navegação, os botões para selecionar ou criar personagens e a exclusão do personagem ativo; a aba Geral reúne som, vídeo e acesso ao desenvolvedor. Ao escolher ou criar um personagem, o jogo entra diretamente nele. Nome, elemento e aparência são definidos ao jogar com um personagem novo. A seleção é independente por sessão de login.

Para excluir o personagem ativo, saia da partida ou do treino, clique em **Excluir personagem** e digite `EXCLUIR`. A exclusão apaga a linha inteira de `characters`, incluindo nível, progresso, moedas, jutsus, inventário e itens equipados. As sessões que usavam o personagem passam para outro personagem da mesma conta. Se era o único, um espaço novo e vazio é criado para manter a conta acessível. A ação não pode ser desfeita; o banco deve ser restaurado de backup para recuperar o perfil.

| Tabela | Conteúdo |
|---|---|
| `accounts` | Login, salt, verificador de senha e data de criação |
| `characters` | Identificador, conta proprietária e perfil completo em JSON (`LONGTEXT`) |
| `sessions` | Hash do token, conta, personagem selecionado e validade |

O perfil em `characters.profile` contém nível, XP, moedas, atributos e pontos restantes, inventário, equipamentos, consumíveis, jutsus, níveis das técnicas, hotkeys, elemento inicial, fases concluídas, territórios liberados, aparência e configurações. Cada personagem tem seu próprio perfil. As consultas usam parâmetros e os endpoints verificam a conta proprietária antes de trocar personagens.

As gravações são assíncronas, agrupadas por personagem, e a resposta da API aguarda a confirmação do banco. Um salvamento periódico de 1 segundo cobre recompensas geradas pelo combate entre requisições. Se o banco falhar, a API informa erro e mantém a gravação pendente para nova tentativa. Não edite perfis diretamente no banco enquanto o servidor está rodando, pois há estado em memória.

## Local com XAMPP

Inicie o MySQL/MariaDB pelo XAMPP e depois use `Servidor Shinobi Corrigido.exe`. Node continua servindo o jogo na porta 3000; o Apache não é necessário para ele. O iniciador reconhece uma instância Shinobi já ativa na porta 3000 e abre o navegador sem iniciar outro Node; o segundo clique encerra apenas a instância que o próprio iniciador criou. Execute `npm ci` ao instalar o código em outro computador.

Banco: `shinobi`, em `127.0.0.1:3306`. A conexão fica em `database.local.json`, ignorado pelo Git e excluído da publicação. Neste computador foi usada a conexão root local sem senha já existente no XAMPP: as tabelas internas de permissões `roles_mapping`, `tables_priv`, `procs_priv` e `proxies_priv` apresentaram corrupção e impediram criar um usuário dedicado. Essas tabelas não foram alteradas nesta implementação.

## VPS

Banco MariaDB `shinobi`, com usuário dedicado `shinobi_game` restrito ao banco. Conexão privada em `/etc/shinobi-database.json`, permissão 640, grupo shinobi. O serviço lê o caminho por `SHINOBI_DB_CONFIG`. Não publique a configuração local na VPS.

Os perfis JSON e contas antigos foram retirados do uso após a validação. Foram preservadas cópias para recuperação. O sistema novo inicia sem as contas antigas; não há importação automática.

## Verificação

`node scripts/verify-accounts.js` verifica cadastro, confirmação, login/logout, persistência dos campos, personagens independentes, isolamento entre contas, limite de 6 e exclusão completa do personagem ativo. Usa contas temporárias e remove apenas as próprias contas ao terminar. `SHINOBI_TEST_URL` muda o endereço da API; `SHINOBI_DB_CONFIG` muda o arquivo privado de conexão.

## Desempenho mobile

Em dispositivos com ponteiro de toque, o canvas usa densidade máxima 1 em vez de 2, limita o desenho a até 60 quadros por segundo, reutiliza o cenário com filtro já desenhado, reduz partículas e sombras e usa efeitos menos intensos. A trepidação que forçava recálculo de layout foi desativada no toque. O menu desenha menos quadros; abas ocultas suspendem desenho. A frequência da simulação no servidor não foi reduzida. O armazenamento deixa de gravar arquivos sincronamente durante o combate. A confirmação do ganho real de FPS depende de um aparelho físico; a verificação por viewport confirma apenas o layout.
