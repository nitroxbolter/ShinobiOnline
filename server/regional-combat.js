'use strict';

// Regional loadouts use existing sprites and occupy normal wave slots, including summons.
function regionalLoadout(region, slot, boss) {
  switch (region) {
    case 'sand':
      if (boss || slot === 0) return { puppeteer:true, displayName:'Marionetista', projectileSpeed:315, attackRange:260, onHit:'poison', color:'#a8d969' };
      return { puppet:true, displayName:'Marionete', dashSpeed:270, onHit:'poison', color:'#a8d969' };
    case 'rain': return { projectileSpeed:390, attackRange:345, kite:true, color:'#85c6f2' };
    case 'waterfall': return { projectileSpeed:325, attackRange:295, color:'#70e0f3' };
    case 'mist': return { stealth:true, dashSpeed:380 };
    case 'stone': return { armor:.38 };
    case 'iron': return { frontalGuard:true };
    case 'bridge': return { dashSpeed:335 };
    case 'grass': return { herbalist:true };
    case 'steam': return { areaAttack:true, projectileSpeed:0, attackRange:145, color:'#ffd3ae' };
    case 'oto': return { onHit:'paralysis', projectileSpeed:285, attackRange:220, color:'#cb93ff' };
    case 'sound': return { onHit:'paralysis', experiment:true, color:'#b68ceb' };
    case 'akatsuki': return slot % 2 ? { dashSpeed:430, attackRange:145, specialist:true }
      : { projectileSpeed:410, attackRange:360, kite:true, specialist:true };
    case 'pain': return { projectileSpeed:355, attackRange:300, areaAttack:true };
    case 'cloud': return { speedFactor:1.35, projectileSpeed:485, attackRange:255, onHit:'shock', color:'#9ae6ff' };
    case 'war': return boss ? {} : { displayName:'Zetsu Branco', swarm:true, projectileSpeed:0, attackRange:94, filter:'saturate(.35) brightness(1.32)' };
    case 'tree': return { onHit:'drain', color:'#ccacf7' };
    case 'dimension': return { warp:true, color:'#db91ff' };
    default: return {};
  }
}

module.exports = { regionalLoadout };
