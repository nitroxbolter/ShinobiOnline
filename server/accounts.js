'use strict';
const { randomBytes, createHash, scrypt, timingSafeEqual } = require('node:crypto');
const deriveKey = require('node:util').promisify(scrypt);
const { createProfile } = require('./profile');
const cookieName = 'shinobi_account';
const sessionSeconds = 30 * 24 * 60 * 60;
const hashToken = token => createHash('sha256').update(token).digest('hex');
const randomHex = bytes => randomBytes(bytes).toString('hex');
async function openAccounts(storage) {
  const {pool, characters} = storage;
  const [users] = await pool.query('SELECT * FROM accounts');
  const accounts = new Map(users.map(a => [a.username,a]));
  const [tokens] = await pool.query('SELECT * FROM sessions WHERE expires>?',[Date.now()]);
  const sessions = new Map(tokens.map(s=>[s.digest,s]));
  const failures = new Map();
  const deleting = new Set();
  const list = username => [...characters].filter(([,c])=>c.username===username).map(([id,c])=>({
    id,name:c.profile.ninjaName,level:c.profile.level,element:c.profile.baseElement,
    appearance:{hair:c.profile.ninjaHair,hairColor:c.profile.ninjaHairColor,skin:c.profile.ninjaSkinTone,equipment:c.profile.equipment},
  }));
  function identify(header) {
    const token = header?.match(/(?:^|;\s*)shinobi_account=([a-f0-9]{64})(?=;|$)/)?.[1];
    const digest = token && hashToken(token);
    const session = sessions.get(digest);
    return session && Number(session.expires)>Date.now() ? {username:session.username,profileId:session.character_id,digest} : null;
  }
  async function createCharacter(identity) {
    // The account row lock also serializes simultaneous creation requests.
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      await connection.execute('SELECT username FROM accounts WHERE username=? FOR UPDATE',[identity.username]);
      const [count] = await connection.execute('SELECT COUNT(*) AS n FROM characters WHERE username=?',[identity.username]);
      if (count[0].n>=6) throw Object.assign(new Error('Limite de 6 personagens por conta.'),{status:409});
      const id=randomHex(24), profile=createProfile(null,()=>{}).data;
      await connection.execute('INSERT INTO characters(id,username,profile) VALUES(?,?,?)',[id,identity.username,JSON.stringify(profile)]);
      await connection.commit();
      characters.set(id,{username:identity.username,profile});
      return id;
    } catch(error) {await connection.rollback();throw error;} finally {connection.release();}
  }
  async function select(identity,id) {
    if (characters.get(id)?.username!==identity.username) return false;
    await pool.execute('UPDATE sessions SET character_id=? WHERE digest=?',[id,identity.digest]);
    sessions.get(identity.digest).character_id=id;
    return true;
  }
  async function deleteCharacter(identity, id) {
    if (!identity || id !== identity.profileId || characters.get(id)?.username !== identity.username)
      throw Object.assign(new Error('Personagem ativo inválido.'), { status:403 });
    if (deleting.has(id)) throw Object.assign(new Error('A exclusão já está em andamento.'), { status:409 });
    deleting.add(id);
    try {
      await storage.flush();
      const connection = await pool.getConnection();
      let replacementId, newProfile = null;
      try {
        await connection.beginTransaction();
        await connection.execute('SELECT username FROM accounts WHERE username=? FOR UPDATE', [identity.username]);
        const [owned] = await connection.execute('SELECT id FROM characters WHERE id=? AND username=? FOR UPDATE', [id, identity.username]);
        if (!owned.length) throw Object.assign(new Error('Personagem não encontrado.'), { status:404 });
        const [others] = await connection.execute('SELECT id FROM characters WHERE username=? AND id<>? ORDER BY updated_at, id LIMIT 1', [identity.username, id]);
        replacementId = others[0]?.id;
        if (!replacementId) {
          replacementId = randomHex(24);
          newProfile = createProfile(null, () => {}).data;
          await connection.execute('INSERT INTO characters(id,username,profile) VALUES(?,?,?)', [replacementId, identity.username, JSON.stringify(newProfile)]);
        }
        await connection.execute('UPDATE sessions SET character_id=? WHERE username=? AND character_id=?', [replacementId, identity.username, id]);
        await connection.execute('DELETE FROM characters WHERE id=? AND username=?', [id, identity.username]);
        await connection.commit();
      } catch (error) { await connection.rollback(); throw error; }
      finally { connection.release(); }
      storage.forget(id);
      characters.delete(id);
      if (newProfile) characters.set(replacementId, { username:identity.username, profile:newProfile });
      for (const session of sessions.values()) if (session.username === identity.username && session.character_id === id)
        session.character_id = replacementId;
      return { replacementId, createdBlank:Boolean(newProfile) };
    } finally { deleting.delete(id); }
  }
  return {
    identify,list,createCharacter,select,deleteCharacter,isDeleting:id=>deleting.has(id),
    async authorize(action,input,current,ip) {
      const username=typeof input.username==='string'?input.username.trim().toLowerCase():'';
      if(!/^[a-z0-9_-]{3,24}$/.test(username)||typeof input.password!=='string'||input.password.length<8||input.password.length>128)
        return {status:400,reason:'Login: 3 a 24 letras, números, _ ou -. Senha: 8 a 128 caracteres.'};
      let attempt=failures.get(ip);
      if(!attempt||attempt.until<Date.now()) failures.set(ip,attempt={count:0,until:Date.now()+60000});
      if(++attempt.count>8)return {status:429,reason:'Aguarde um minuto antes de tentar novamente.'};
      let account=accounts.get(username);
      if(action==='register') {
        if(input.password!==input.confirmPassword)return {status:400,reason:'As senhas não coincidem.'};
        if(account)return {status:409,reason:'Este login já está em uso.'};
        const salt=randomHex(16),verifier=(await deriveKey(input.password,salt,32)).toString('hex');
        try {await pool.execute('INSERT INTO accounts(username,salt,verifier) VALUES(?,?,?)',[username,salt,verifier]);}
        catch(error){if(error.code==='ER_DUP_ENTRY')return {status:409,reason:'Este login já está em uso.'};throw error;}
        accounts.set(username,account={username,salt,verifier});
      } else {
        const key=await deriveKey(input.password,account?.salt||'00000000000000000000000000000000',32);
        if(!account||!timingSafeEqual(key,Buffer.from(account.verifier,'hex')))return {status:401,reason:'Login ou senha incorretos.'};
      }
      const token=randomHex(32),digest=hashToken(token),expires=Date.now()+sessionSeconds*1000;
      const character_id=list(username)[0]?.id||await createCharacter({username});
      await pool.execute('INSERT INTO sessions(digest,username,character_id,expires) VALUES(?,?,?,?)',[digest,username,character_id,expires]);
      sessions.set(digest,{digest,username,character_id,expires});
      return {status:200,cookie:token};
    },
    async revoke(identity) {if(identity){await pool.execute('DELETE FROM sessions WHERE digest=?',[identity.digest]);sessions.delete(identity.digest);}},
    cleanup(){for(const [ip,a]of failures)if(a.until<Date.now())failures.delete(ip);for(const [id,s]of sessions)if(s.expires<Date.now())sessions.delete(id);},
  };
}
module.exports={openAccounts,cookieName,sessionSeconds};
