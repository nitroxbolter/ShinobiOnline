'use strict';
const assert = require('node:assert/strict');
const mysql = require('mysql2/promise');
const fs = require('node:fs');
(async () => {
  const base = process.env.SHINOBI_TEST_URL || 'http://127.0.0.1:3000/api/';
  const config = JSON.parse(fs.readFileSync(process.env.SHINOBI_DB_CONFIG || 'database.local.json', 'utf8'));
  const db = await mysql.createConnection(config);
  const users = ['verify_' + Date.now(), 'verifyb_' + Date.now()];
  let cookie = '';
  async function request(route, data, session = cookie) {
    const response = await fetch(base + route, {
      method: data ? 'POST' : 'GET', headers: { ...(data ? { 'Content-Type': 'application/json' } : {}), ...(session ? { Cookie: session } : {}) },
      body: data ? JSON.stringify(data) : undefined,
    });
    return { status: response.status, data: await response.json(), cookie: response.headers.get('set-cookie')?.split(';')[0] };
  }
  try {
    assert.equal((await request('profile/action', { action: 'setSetting', args: ['soundEnabled', false] }, '')).status, 401);
    assert.equal((await request('account/register', { username: users[0], password: 'Verify1234!', confirmPassword: 'wrong' })).status, 400);
    let result = await request('account/register', { username: users[0], password: 'Verify1234!', confirmPassword: 'Verify1234!' });
    assert.equal(result.data.ok, true); cookie = result.cookie;
    result = await request('profile'); assert.equal(result.data.characters.length, 1);
    const first = result.data.characterId;
    assert.equal((await request('profile/action', { action: 'createCharacter', args: [{ name: 'Primeiro', element: 'fire' }] })).data.ok, true);
    assert.equal((await request('account/create', {})).data.ok, true);
    result = await request('profile'); assert.equal(result.data.characters.length, 2); assert.notEqual(result.data.characterId, first); assert.equal(result.data.profile.baseElement, null);
    await request('profile/action', { action: 'createCharacter', args: [{ name: 'Segundo', element: 'water' }] });
    assert.equal((await request('account/select', { id: first })).data.ok, true);
    assert.equal((await request('profile')).data.profile.ninjaName, 'Primeiro');
    const other = await request('account/register', { username: users[1], password: 'Verify1234!', confirmPassword: 'Verify1234!' }, '');
    assert.equal((await request('profile/action', { action:'createCharacter', args:[{name:'Corpo a corpo',element:'taijutsu'}] }, other.cookie)).data.ok,true);
    const physicalProfile = (await request('profile', null, other.cookie)).data.profile;
    assert.equal(physicalProfile.baseElement,'taijutsu');
    assert.equal(physicalProfile.loadout[0],'tai-quick-punch');
    assert.equal((await request('profile/action', {action:'learnElement',args:['fire']}, other.cookie)).data.ok,false);
    assert.equal((await request('account/select', { id: first }, other.cookie)).status, 403);
    await request('account/logout', {}); assert.equal((await request('profile')).data.username, null);
    assert.equal((await request('account/login', { username: users[0], password: 'Wrong1234!' }, '')).status, 401);
    result = await request('account/login', { username: users[0], password: 'Verify1234!' }, ''); cookie = result.cookie;
    assert.equal((await request('profile')).data.profile.ninjaName, 'Primeiro');
    for (let n = 2; n < 6; n++) assert.equal((await request('account/create', {})).data.ok, true);
    assert.equal((await request('account/create', {})).status, 409);
    const [rows] = await db.execute('SELECT profile FROM characters WHERE id=?', [first]);
    const profile = JSON.parse(rows[0].profile);
    assert.equal(profile.ninjaName, 'Primeiro'); assert.equal(profile.baseElement, 'fire');
    for (const field of ['level', 'attributes', 'attributePoints', 'inventory', 'equipment', 'skillRanks', 'loadout', 'stageClears']) assert.ok(field in profile, field);
    assert.equal((await request('account/delete-character', { id:first, confirmation:'EXCLUIR' }, other.cookie)).status, 400);
    assert.equal((await request('account/delete-character', { id:first, confirmation:'ERRADO' })).status, 400);
    assert.equal((await request('account/select', { id:first })).data.ok, true);
    const secondLogin = await request('account/login', { username:users[0], password:'Verify1234!' }, '');
    assert.equal((await request('account/select', { id:first }, secondLogin.cookie)).data.ok, true);
    result = await request('account/delete-character', { id:first, confirmation:'EXCLUIR' });
    assert.equal(result.data.ok, true); assert.equal(result.data.createdBlank, false);
    assert.equal((await db.execute('SELECT id FROM characters WHERE id=?', [first]))[0].length, 0);
    assert.notEqual((await request('profile')).data.characterId, first);
    assert.notEqual((await request('profile', null, secondLogin.cookie)).data.characterId, first);
    for (let n = 0; n < 5; n++) {
      const activeId = (await request('profile')).data.characterId;
      result = await request('account/delete-character', { id:activeId, confirmation:'EXCLUIR' });
      assert.equal(result.data.ok, true);
      assert.equal(result.data.createdBlank, n === 4);
      assert.equal((await db.execute('SELECT id FROM characters WHERE id=?', [activeId]))[0].length, 0);
    }
    result = await request('profile');
    assert.equal(result.data.characters.length, 1);
    assert.equal(result.data.profile.baseElement, null);
    console.log('OK: cadastro, login, persistência, isolamento, limite de 6 e exclusão completa com substituição de sessões.');
  } finally {
    await db.execute('DELETE FROM accounts WHERE username IN (?,?)', users); await db.end();
  }
})().catch(error => { console.error(error.stack || error.message); process.exitCode = 1; });
