'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { randomBytes, randomUUID, scrypt, timingSafeEqual } = require('node:crypto');
const deriveKey = require('node:util').promisify(scrypt);
const developerKey = Buffer.from('db14ab1b56fb3552461bd9251a37595db54079a3eeaf5d24b2a5481c41208d45', 'hex');
const { performance } = require('node:perf_hooks');
const { createProfile } = require('./profile');
const {createTrainingProfile,configureTraining}=require('./training');
const { effects, skillEffects } = require('./elemental-status');
const { createRun, creatureCatalog, encounterWaves } = require('./combat');
const config = require('../public/js/catalogos/rpg-config');
const database = require('../public/js/catalogos/item-database');
const elements = require('../public/js/catalogos/elements');
const { rules } = require('./creature-rules');
const { openAccounts, cookieName, sessionSeconds } = require('./accounts');
const loopback = req => ['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress);
const behindProxy = req => process.env.SHINOBI_TRUST_PROXY === '1' && loopback(req);
function localDeveloper(req) {
  return loopback(req) && !behindProxy(req)
    && /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(req.headers.host || '');
}

async function createApi(dataDir) {
  fs.mkdirSync(dataDir, { recursive: true });
  const lootPath = path.join(dataDir, 'creature-loot.json');
  const lootOverrides = fs.existsSync(lootPath) ? JSON.parse(fs.readFileSync(lootPath, 'utf8')) : {};
  const sessions = new Map();
  const accessAttempts = new Map();
  const cookie = 'shinobi_profile';
  const storage = await require('./storage').openStorage();
  const accounts = await openAccounts(storage);

  function setCookie(req, res, name, value, maxAge) {
    const secure = req.socket.encrypted || (behindProxy(req) && req.headers['x-forwarded-proto'] === 'https');
    const header = `${name}=${value}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${maxAge}${secure ? '; Secure' : ''}`;
    res.appendHeader('Set-Cookie', header);
  }

  function getSession(req, res, identity = accounts.identify(req.headers.cookie)) {
    if (!identity) return { profile: createProfile(null, () => {}), id: null };
    const requested = identity.profileId;
    if (accounts.isDeleting(requested)) throw Object.assign(new Error('Personagem em exclusão.'), { status:409 });
    if (sessions.has(requested)) return sessions.get(requested);
    const saved = storage.characters.get(requested);
    if (!saved || saved.username !== identity.username) throw new Error('Personagem inválido.');
    const persist = state => { saved.profile = state; storage.save(requested, state); };
    const profile = createProfile(saved.profile, persist, lootOverrides);
    persist(profile.data);
    const session = {id: requested, profile, run: null, touched: performance.now()};
    sessions.set(requested, session);
    return session;
  }

  async function json(res, status, value) {
    await storage.flush();
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(value));
  }

  async function body(req) {
    const parts = [];
    let length = 0;
    for await (const chunk of req) {
      length += chunk.length;
      if (length > 8192) throw new RangeError('Requisição muito grande.');
      parts.push(chunk);
    }
    const value = JSON.parse(Buffer.concat(parts).toString('utf8'));
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new SyntaxError('JSON inválido.');
    return value;
  }

  const profileData = profile => ({ profile: profile.data, stats: profile.combatStats() });
  const conflict = { ok: false, reason: 'A partida não está mais ativa.' };
  const badRequest = { ok: false, reason: 'Requisição inválida.' };
  const staleInput = 900;
  let previousTick = performance.now();
  let lastCleanup = previousTick;
  const timer = setInterval(() => {
    const now = performance.now();
    const dt = Math.min(.05, (now - previousTick) / 1000);
    previousTick = now;
    for (const session of sessions.values()) {
      const run = session.run;
      if (run && !run.engine.finished && now - run.lastInput < staleInput) {
        try { run.engine.tick(dt); }
        catch (error) { session.run = null; console.error('Falha na partida:', error.message); }
      }
    }
    if (now - lastCleanup > 60000) {
      lastCleanup = now;
      for (const [id, session] of sessions) if (now - session.touched > 900000) sessions.delete(id);
      for (const [ip, attempt] of accessAttempts) if (now >= attempt.until) accessAttempts.delete(ip);
      accounts.cleanup();
    }
  }, 1000 / 60);
  timer.unref();
  const saveTimer = setInterval(() => storage.flush().catch(error => console.error('Falha ao salvar banco:', error.code)), 1000);
  saveTimer.unref();

  return async function api(req, res, route) {
    try {
      if (route === '/api/dev/catalog' && req.method === 'GET') {
        if (getSession(req, res).profile.data.accountType !== 'developer') return await json(res, 403, badRequest);
        const query = new URL(req.url, 'http://localhost').searchParams;
        const bounded = (key, max) => Math.max(0, Math.min(max, Number.parseInt(query.get(key), 10) || 0));
        const area = bounded('area', config.areas.length - 1);
        const difficulty = bounded('difficulty', config.difficulties.length - 1);
        const room = bounded('room', config.areas[area].rooms.length - 1);
        const road = Boolean(config.areas[area].parent && query.get('road') === '1');
        return await json(res, 200, {
          effects, waves: encounterWaves(area, road, room, difficulty),
          selection: { area, difficulty, room, road },
          areas: config.areas.map(map => ({ id: map.id, name: map.name, parent: map.parent, labels: map.labels, rooms: map.rooms.length })),
          difficulties: config.difficulties,
          chakra: config.chakra,
          skills: Object.values(elements.skills).filter(skill => skill.element !== 'taijutsu').map(skill => ({ id: skill.id, name: skill.name, element: skill.element,
            effects: skillEffects(skill), description: skill.description, tier: skill.tier, damage: skill.damage, cooldown: skill.cooldown, chakraCost: skill.chakraCost })),
          items: database.items.map(item => ({ id: item.id, name: item.name, category: item.category, family: item.family,
            rarity: item.rarity, requiredLevel: item.requiredLevel, price: item.price, stats: item.stats, asset: item.asset })),
          canEditLoot: localDeveloper(req), creatures: creatureCatalog(0, 0, 0, lootOverrides),
        });
      }
      if (route === '/api/profile' && req.method === 'GET') {
        const identity = accounts.identify(req.headers.cookie);
        const session = getSession(req, res, identity);
        session.touched = performance.now();
        return await json(res, 200, { ...profileData(session.training || session.profile), username:identity?.username ?? null, characters:identity ? accounts.list(identity.username) : [], characterId:identity?.profileId ?? null });
      }
      const accountAction = route.match(/^\/api\/account\/(register|login|logout|select|create|delete-character)$/)?.[1];
      if (!accountAction && !['/api/dev/training', '/api/dev/access', '/api/dev/loot', '/api/profile/action', '/api/run/start', '/api/run/input', '/api/run/stop'].includes(route)) {
        return await json(res, 404, { ok: false, reason: 'Rota não encontrada.' });
      }
      if (req.method !== 'POST') return await json(res, 405, badRequest);
      if (req.headers.origin && new URL(req.headers.origin).host !== req.headers.host) return await json(res, 403, badRequest);
      if (!/^application\/json(?:;|$)/i.test(req.headers['content-type'] || '')) return await json(res, 415, badRequest);
      const data = await body(req);
      if (accountAction) {
        const identity = accounts.identify(req.headers.cookie);
        if (accountAction === 'logout') {
          const active=identity && sessions.get(identity.profileId);
          if(active){active.run=null;active.training=null;}
          await accounts.revoke(identity);
          setCookie(req, res, cookieName, '', 0);
          return await json(res, 200, {ok:true});
        }
        if (accountAction === 'delete-character') {
          if (!identity) return await json(res,401,{ok:false,reason:'Entre na sua conta.'});
          if (data.id !== identity.profileId || data.confirmation !== 'EXCLUIR')
            return await json(res,400,{ok:false,reason:'Confirme a exclusão do personagem ativo.'});
          const active = sessions.get(identity.profileId);
          if (active?.run || active?.training) return await json(res,409,{ok:false,reason:'Saia da partida ou do treino antes de excluir o personagem.'});
          const deletedId = identity.profileId;
          const outcome = await accounts.deleteCharacter(identity, deletedId);
          sessions.delete(deletedId);
          return await json(res,200,{ok:true,createdBlank:outcome.createdBlank,characterId:outcome.replacementId});
        }
        if (accountAction === 'select' || accountAction === 'create') {
          if (!identity) return await json(res,401,{ok:false,reason:'Entre na sua conta.'});
          if (sessions.get(identity.profileId)?.run) return await json(res,409,{ok:false,reason:'Saia da sala primeiro.'});
          const id = accountAction === 'create' ? await accounts.createCharacter(identity) : data.id;
          if (!await accounts.select(identity,id)) return await json(res,403,{ok:false,reason:'Personagem inválido.'});
          return await json(res,200,{ok:true});
        }
        if (identity) return await json(res, 409, {ok:false, reason:'Saia da conta atual primeiro.'});
        const current = null;
        const ip = behindProxy(req) ? req.headers['x-real-ip'] || req.socket.remoteAddress : req.socket.remoteAddress;
        const result = await accounts.authorize(accountAction, data, current, ip);
        if (!result.cookie) return await json(res, result.status, {ok:false, reason:result.reason});
        setCookie(req, res, cookieName, result.cookie, sessionSeconds);
        if (accountAction === 'register') setCookie(req, res, cookie, '', 0);
        return await json(res, 200, {ok:true});
      }
      if (!accounts.identify(req.headers.cookie)) return await json(res,401,{ok:false,reason:'Entre na sua conta para jogar.'});
      if (route === '/api/dev/access') {
        const profile = getSession(req, res).profile;
        const ip = req.socket.remoteAddress;
        let attempt = accessAttempts.get(ip);
        if (!attempt || performance.now() >= attempt.until) {
          attempt = { count: 0, until: performance.now() + 60000 };
          accessAttempts.set(ip, attempt);
        }
        if (attempt.count >= 5) return await json(res, 429, {ok:false, reason:'Aguarde um minuto antes de tentar novamente.'});
        if (typeof data.password !== 'string' || data.password.length > 128) return await json(res, 400, badRequest);
        attempt.count++;
        const key = await deriveKey(data.password, '3dfa1d739a1beeaf5898b410f09712d6', developerKey.length);
        if (!timingSafeEqual(key, developerKey)) return await json(res, 403, {ok:false, reason:'Senha incorreta.'});
        accessAttempts.delete(ip);
        profile.grantDeveloperAccess();
        return await json(res, 200, {ok:true, ...profileData(profile)});
      }
      if (route === '/api/dev/loot') {
        if (!localDeveloper(req) || getSession(req, res).profile.data.accountType !== 'developer') return await json(res, 403, badRequest);
        if (!Object.hasOwn(rules, data.kind) || !Array.isArray(data.items) || data.items.length > database.items.length ||
            !data.items.every(id => typeof id === 'string' && Object.hasOwn(database.byId,id)) ||
            ![data.chance,data.eliteChance].every(n => Number.isFinite(n) && n >= 0 && n <= 1)) return await json(res, 400, badRequest);
        const table = { items:[...new Set(data.items)], chance:data.chance, eliteChance:data.eliteChance };
        fs.writeFileSync(lootPath + '.tmp', JSON.stringify({...lootOverrides, [data.kind]:table}, null, 2));
        fs.renameSync(lootPath + '.tmp', lootPath);
        lootOverrides[data.kind] = table;
        return await json(res, 200, { ok:true, table });
      }
      const session = getSession(req, res);
      if (route === '/api/dev/training') {
        if (session.profile.data.accountType !== 'developer') return await json(res,403,{ok:false,reason:'Acesso restrito ao desenvolvedor.'});
        if (data.action === 'leave') {
          session.run = null; session.training = null;
          return await json(res,200,{ok:true,...profileData(session.profile)});
        }
        if (session.run && !session.run.engine.finished) return await json(res,409,{ok:false,reason:'Saia da sala para alterar a build de treino.'});
        if (data.action === 'enter') {
          session.training ||= createTrainingProfile(session.profile.data);
          return await json(res,200,{ok:true,...profileData(session.training)});
        }
        if (!session.training) return await json(res,409,{ok:false,reason:'Ative o modo de teste primeiro.'});
        const result = configureTraining(session.training,data);
        return await json(res,result.ok?200:400,{...result,...profileData(session.training)});
      }
      const profile = session.training || session.profile;
      const now = performance.now();
      session.touched = now;

      if (route === '/api/profile/action') {
        if (typeof data.action !== 'string' || !Array.isArray(data.args) || data.args.length > 3) return await json(res, 400, badRequest);
        if (session.run && !session.run.engine.finished && data.action !== 'setSetting') {
          if (now - session.run.lastInput < staleInput) return await json(res, 409, { ok: false, reason: 'Volte ao menu para alterar seu Ninja.' });
          session.run = null;
        }
        const result = profile.apply(data.action, data.args);
        return await json(res, 200, { ...result, ...profileData(profile) });
      }

      if (route === '/api/run/start') {
        if (session.training) {
          if (session.profile.data.accountType !== 'developer') return await json(res,403,badRequest);
          const mission={areaIndex:0,road:false,stage:0,key:'training',training:true};
          const engine=createRun(profile,mission,0),id=randomUUID();
          session.run={engine,id,lastInput:now};
          return await json(res,200,{ok:true,id,world:engine.snapshot(0),...profileData(profile)});
        }
        const player = profile.data;
        if (!player.baseElement || !profile.isDifficultyUnlocked(player.selectedArea, player.selectedDifficulty)) {
          return await json(res, 409, { ok: false, reason: 'Selecione um mapa e uma dificuldade disponíveis.' });
        }
        if (data.origin !== player.selectedArea || data.difficulty !== player.selectedDifficulty) return await json(res, 409, badRequest);
        const mission = require('../public/js/catalogos/journey').mission(player, player.selectedArea, player.selectedDifficulty, data.key, data.stage);
        if (!mission) return await json(res, 409, { ok: false, reason: 'Essa fase ainda está bloqueada.' });
        const engine = createRun(profile, mission, player.selectedDifficulty);
        const id = randomUUID();
        session.run = { engine, id, lastInput: now };
        return await json(res, 200, { ok: true, id, world: engine.snapshot(0), ...profileData(profile) });
      }

      if (!session.run || data.id !== session.run.id) return await json(res, 409, conflict);
      if (route === '/api/run/stop') {
        session.run = null;
        return await json(res, 200, { ok: true, ...profileData(profile) });
      }
      const { engine } = session.run;
      session.run.lastInput = now;
      engine.input(data.held, Array.isArray(data.actions) ? data.actions.slice(0, 6) : []);
      const after = Number.isInteger(data.after) && data.after >= 0 ? data.after : 0;
      const updated = data.revision === profile.data.revision ? {} : profileData(profile);
      return await json(res, 200, { ok: true, world: engine.snapshot(after), ...updated });
    } catch (error) {
      if (error instanceof SyntaxError || error instanceof RangeError) return await json(res, 400, badRequest);
      console.error('Falha na API:', error.message);
      res.writeHead(error.status || 503, {'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});
      return res.end(JSON.stringify({ok:false,reason:error.status ? error.message : 'Não foi possível salvar no banco. Tente novamente.'}));
    }
  };
}

module.exports = { createApi };
