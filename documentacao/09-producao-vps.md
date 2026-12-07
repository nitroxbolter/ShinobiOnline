# Produção e acesso à VPS

| Configuração | Valor |
|---|---|
| Host SSH | `srv1466565.hstgr.cloud` |
| Usuário SSH | `root` |
| Porta SSH | `22` |
| Pasta do jogo | `/var/www/html3/shinobi` |
| Serviço systemd | `shinobi-online.service` |
| Acesso ao jogo | [Shinobi Online](https://www.mundovolei.online/shinobi/) |
| Servidor interno | `127.0.0.1:3007` |
| Dados persistentes | `/var/lib/shinobi` |

```powershell
ssh -p 22 root@srv1466565.hstgr.cloud
```

A senha de SSH foi guardada em `documentacao/vps-ssh.local.dpapi`, protegida pelo Windows para o usuário que a gravou. O arquivo é local, está no `.gitignore` e fica fora do pacote de publicação. No mesmo perfil do Windows, use `ConvertTo-SecureString (Get-Content -Raw documentacao/vps-ssh.local.dpapi).Trim()` para carregar a credencial como `SecureString`.

## Dados e publicação

O jogo roda em Node.js como usuário de serviço `shinobi`, atrás do Nginx. Contas, personagens e sessões ficam no MariaDB, banco `shinobi`. A configuração privada fica em `/etc/shinobi-database.json` (root:shinobi, 640), carregada por `SHINOBI_DB_CONFIG` no serviço. O usuário `shinobi_game` só tem permissões no banco do jogo e conecta em 127.0.0.1. `/var/lib/shinobi` continua guardando ajustes de drops; os JSON antigos de personagens não são mais usados. Faça backup do banco com `mariadb-dump shinobi` e preserve a configuração privada ao publicar.

Publique `server.js`, `package.json`, `package-lock.json`, `server/` e `public/`; execute `npm ci --omit=dev --ignore-scripts`. Depois de substituir a versão em produção, reinicie `shinobi-online.service` e confira a página e a API no endereço público.

O endereço anterior `/Republic/` continua disponível. Para recuperar o personagem salvo pelo navegador nesse endereço, crie uma conta ali e entre com ela em `/shinobi/`.
