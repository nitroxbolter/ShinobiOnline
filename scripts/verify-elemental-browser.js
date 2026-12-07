'use strict';
const fs=require('node:fs'), os=require('node:os'), path=require('node:path');
const {spawn}=require('node:child_process');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {createProfile}=require('../server/profile');
async function main(){
  const folder=fs.mkdtempSync(path.join(os.tmpdir(),'shinobi-jutsus-'));
  const port=39841,base='http://127.0.0.1:'+port;
  const server=spawn(process.execPath,[path.join(__dirname,'../server.js')],{windowsHide:true,env:{...process.env,PORT:String(port),HOST:'127.0.0.1',SHINOBI_DATA_DIR:folder}});
  let browser;
  try{
    await new Promise((resolve,reject)=>{server.stdout.once('data',resolve);server.once('exit',()=>reject(Error('Servidor indisponível.')));});
    browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN||undefined});
    for(const viewport of [{width:1280,height:820},{width:844,height:390},{width:390,height:844}]){
      const mobile=viewport.width<1000;
      const seed=createProfile(null,()=>{});seed.data.level=40;seed.apply('createCharacter',[{name:'Shinobi',element:'fire'}]);
      seed.data.attributes.chakra=50;
      seed.data.skillPoints=8;
      assert(seed.apply('learnElement',['water']).ok);
      for(const id of ['fire-burst','fire-circle','fire-inferno']) assert(seed.apply('upgradeSkill',[id]).ok);
      seed.data.skillPoints=1;
      seed.data.stageClears['local/leaf:0']=9;
      seed.data.loadout=['fire-ball','fire-burst','fire-circle','fire-inferno'];
      const inventoryCount = viewport.width===390 ? 35 : 30;
      seed.data.inventory = Array.from({length:inventoryCount}, (_,i)=>({templateId:'kunai',instanceId:'teste-'+i}));
      const cookie=(viewport.width===390?'ef':mobile?'ab':'cd').repeat(24);
      const savePath=path.join(folder,cookie+'.json');
      fs.writeFileSync(savePath,JSON.stringify(seed.data));
      const context=await browser.newContext({hasTouch:mobile,isMobile:mobile,viewport});
      await context.addCookies([{name:'shinobi_profile',value:cookie,url:base}]);
      const page=await context.newPage(), errors=[], requests=[];
      page.on('pageerror',e=>errors.push(e.message));
      page.on('response',r=>{if(r.status()>=400&&r.url().includes(base))errors.push(r.status()+' '+r.url());});
      page.on('request',r=>{if(r.url().endsWith('/api/run/input'))requests.push(...(r.postDataJSON().actions||[]));});
      await page.route(/https:\/\//,r=>r.abort());page.setDefaultTimeout(8000);
      await page.goto(base);await page.click('#welcome-play');
      const bounds=await page.locator('#start-card').boundingBox();
      assert(Math.abs(bounds.width-viewport.width)<2 && Math.abs(bounds.height-viewport.height)<2);
      await page.click('[data-menu=player]');
      for(const tab of ['hero','appearance','equipment']){
        await page.click('[data-player-tab='+tab+']');assert(await page.locator('[data-player-panel='+tab+']').isVisible());
        assert(await page.locator('.player-heading [data-rpg-coins]').isVisible());
      }
      const grid = page.locator('#inventory-grid');
      assert.equal(await grid.locator('[data-instance]').count(),inventoryCount);
      assert.equal(await grid.evaluate(el=>{
        const box=el.getBoundingClientRect();
        return [...el.children].filter(slot=>slot.getBoundingClientRect().bottom<=box.bottom+.5).length;
      }),20);
      await grid.locator('[data-instance]').last().click();
      assert(await grid.evaluate(el=>el.scrollTop>0));
      assert(await page.locator('#item-detail [data-item-action=sell]').isVisible());
      assert.equal(await page.locator('.sound-toggle,.fullscreen-toggle').count(),0);
      await page.click('[data-menu=settings]');
      assert(await page.locator('[data-fullscreen]').isVisible());
      assert(await page.locator('[data-setting=soundEnabled]').isVisible());
      await page.click('[data-menu=skills]');
      for(const el of ['water','earth','wind','lightning','fire']){
        await page.click('[data-action=tab][data-id='+el+']');assert.equal(await page.locator('.seal-node').count(),40);
      }
      await page.click('[data-action=select][data-id=fire-breath]');
      await page.click('.seal-detail [data-action=upgradeSkill][data-id=fire-breath]');
      await page.waitForFunction(()=>window.RPGSaveSystem.get().skillRanks['fire-breath']===1);
      const picker = page.locator('#seal-slot-picker');
      const firstSlot = page.locator('.seal-shortcut[data-id="1"]');
      await page.click('.seal-shortcut[data-id="2"]');
      const learned=['fire-ball','fire-breath','fire-burst','fire-circle','fire-inferno','water-wave'];
      assert.deepEqual(await picker.locator('li button').evaluateAll(buttons => buttons.map(b => b.dataset.id)), learned);
      await picker.getByRole('button', {name:'Fechar lista'}).click();
      assert.equal(await picker.isVisible(), false);
      await firstSlot.click();
      assert.deepEqual(await picker.locator('li button').evaluateAll(buttons => buttons.map(b => b.dataset.id)), learned);
      await picker.locator('[data-action=equipSkill][data-id=fire-breath]').click();
      await page.waitForFunction(()=>window.RPGSaveSystem.get().loadout[0]==='fire-breath');
      assert(await firstSlot.getAttribute('aria-label').then(label => label.includes('Sopro Flamejante')));
      assert.equal(JSON.parse(fs.readFileSync(savePath)).loadout[0], 'fire-breath');
      await page.click('.seal-detail [data-action=equipSkill][data-slot="3"]');
      await page.waitForFunction(()=>window.RPGSaveSystem.get().loadout[2]==='fire-breath');
      await page.click('.seal-shortcut[data-id="2"]');
      await page.click('[data-action=select][data-id=water-wave]');
      await page.waitForFunction(()=>window.RPGSaveSystem.get().loadout[1]==='water-wave');
      await page.click('[data-menu=play]');await page.click('#start-button');
      assert.equal(await page.locator('#journey-chart .selected').textContent(),'10');
      const fight = page.locator('#journey-fight');
      if(mobile){
        for(const size of [viewport,{width:568,height:320},{width:320,height:480},viewport]){
          await page.setViewportSize(size);
          assert(await fight.evaluate(button=>{
            const r=button.getBoundingClientRect(), panel=button.closest('.hub-page');
            return panel.scrollTop===0 && r.top>=0 && r.bottom<=window.innerHeight &&
              document.elementFromPoint(r.x+r.width/2,r.bottom-2)?.closest('button')===button;
          }), 'Jogar fase deve estar visível e acessível sem rolar em '+size.width+'×'+size.height);
        }
      }
      await fight.click();
      await page.waitForSelector('.game-shell.is-playing');
      const back = page.getByRole('button', {name:'Voltar ao mapa', exact:true});
      assert(await back.locator('svg').isVisible());assert.equal((await back.innerText()).trim(),'');
      for(let slot=1;slot<=4;slot++){
        const button=page.locator('.skill-slot[data-skill="'+slot+'"]');
        await page.waitForFunction(n=>!document.querySelector('.skill-slot[data-skill="'+n+'"]').disabled,slot);
        if(mobile)await button.tap();else await page.keyboard.press(String(slot));
        await page.waitForFunction(n=>parseFloat(document.querySelector('.skill-slot[data-skill="'+n+'"] .skill-cooldown').textContent)>0,slot);
      }
      assert.ok([1,2,3,4].every(n=>requests.includes(n)));assert.deepEqual(errors,[]);
      await back.click();
      await page.waitForSelector('[data-page=journey].active');
      await page.click('[data-menu=skills]');
      page.once('dialog',dialog=>dialog.accept());
      await page.click('[data-action=resetSkills]');
      await page.waitForFunction(()=>Object.keys(window.RPGSaveSystem.get().skillRanks).length===1);
      assert.equal(await page.locator('.seal-node.known').count(),1);
      await page.click('[data-action=tab][data-id=wind]');
      assert(await page.locator('[data-action=learnElement][data-id=wind]').isDisabled());
      await page.click('[data-action=tab][data-id=earth]');
      assert(await page.locator('[data-action=learnElement][data-id=earth]').isEnabled());
      await context.close();console.log(viewport.width+'×'+viewport.height+': jogador, grimório, quatro atalhos, combate e reset OK.');
    }
  }finally{if(browser)await browser.close();server.kill();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});

