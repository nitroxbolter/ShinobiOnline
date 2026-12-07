'use strict';

const {applyStatus,clampX}=require('./elemental-status');
const bolts=new Set(['bolt','dragon','homing','return','wave','boulder']);
function createJutsuEngine({player,enemies,width,floor,now,strike,move,visual}) {
  const entities=[], shots=[], falling=[];
  const living=()=>enemies().filter(e=>!e.dead);
  const nearest=(x,range,exclude)=>living().filter(e=>!exclude?.has(e.id)&&Math.abs(e.x-x)<=range)
    .sort((a,b)=>Math.abs(a.x-x)-Math.abs(b.x-x))[0];
  function hit(e,s,power,center,dir,apply=true){
    if(e.dead)return;
    strike(e,s.id,power*(e.boss?(s.bossBonus||1):1));
    if(apply)applyStatus(e,s,now(),center,dir,width);
  }
  function around(s,x,r,power,dir,except){
    for(const e of living())if(e!==except&&Math.abs(e.x-x)<=r && floor()-e.y-e.h<150)
      hit(e,s,power,x,s.push?dir:Math.sign(e.x-x)||dir);
  }
  function pulse(f,s){
    const k=f.emitted,dir=f.facing;
    if(bolts.has(s.mode)){
      const x=player.x+dir*28, y=player.y+player.h*.55;
      shots.push({type:s.id,x,y,start:x,facing:dir,vx:s.speed*dir,vy:0,age:0,hit:new Set(),
        radius:s.radius,color:s.color,life:s.mode==='return'?3:(s.pierce?width+100:s.range)/s.speed,
        target:s.mode==='homing'?nearest(x,s.range,f.used)?.id:null});
      if(shots.at(-1).target)f.used.add(shots.at(-1).target);
      return;
    }
    if(s.mode==='chain'){
      let x=player.x,y=player.y+player.h*.55,power=s.damage;
      for(let n=0;n<=s.jumps;n++){
        const e=nearest(x,n?s.radius:s.range,f.used);if(!e)break;
        f.used.add(e.id);
        visual(s,'arc',e.x,e.y+e.h*.45,s.radius,x,y);
        hit(e,s,power,x,dir);x=e.x;y=e.y+e.h*.45;power*=s.falloff;
      }return;
    }
    if(s.mode==='dash'){
      const start=player.x;
      player.x=clampX(start+dir*s.range/4,width);
      for(const e of living()){
        if(f.used.has(e.id) || (e.x-start)*dir < -12 || (e.x-player.x)*dir > s.radius)continue;
        if(Math.abs(e.y+e.h*.5-player.y-player.h*.5)>=100)continue;
        f.used.add(e.id);
        hit(e,s,s.damage,player.x,dir);
      }
      visual(s,'arc',player.x,player.y+45,s.radius,start,player.y+45);return;
    }
    let x=f.x,r=s.radius,damage=s.damage, target;
    if(['ring','field','cone','fist','gust','spikes','quake','mountain'].includes(s.mode))x=player.x+dir*(s.offset||0);
    if(s.mode==='cone'||s.mode==='beam'){
      for(const e of living()){
        const dx=(e.x-player.x)*dir;
        const halfHeight=s.mode==='cone'?26+dx*.34:(s.thickness||18);
        if(dx>=-8&&dx<=r&&Math.abs(e.y+e.h*.5-player.y-player.h*.5)<halfHeight)hit(e,s,damage,player.x,dir);
      }
      visual(s,s.mode,player.x,player.y+player.h*.52,r,dir);return;
    }
    if(['meteor','sky','judgment','geyser'].includes(s.mode)){
      target=nearest(f.x,s.range,f.used)||nearest(f.x,s.range);
      if(target)f.used.add(target.id);
      x=target?.x??clampX(f.x+Math.sin(k*2)*120,width);
      if(s.mode==='meteor'){
        falling.push({type:s.id,x,y:floor()-300,vx:dir*130,remaining:.46,dir});
        falling.at(-1).x-=dir*130*.46;
        return;
      }
      if(s.mode==='judgment'&&k===s.pulses-1){r*=2.4;damage*=1.6;}
      if(s.mode==='sky'&&target){
        hit(target,s,damage,x,dir);around(s,x,s.splash,damage*.45,dir,target);
        visual(s,'sky',x,floor(),s.splash);return;
      }
    }
    if(s.mode==='golem'&&!nearest(x,r))return;
    if(s.shield)player.shieldUntil=now()+s.shield;
    around(s,x,r,damage,dir);
    visual(s,s.visualShape||s.mode,x,floor(),r,dir);
  }
  function cast(s,dir){
    entities.push({type:s.id,mode:s.mode,x:clampX(player.x+dir*(s.offset||0),width),facing:dir,radius:s.radius,
      age:0,next:0,emitted:0,durability:s.durability,used:new Set()});
  }
  function tick(dt){
    for(let i=entities.length-1;i>=0;i--){
      const f=entities[i],s=move(f.type);f.age+=dt;
      if(s.mode==='wall'){
        if(f.age<s.duration)continue;
      }else if(s.mode==='mine'){
        if(f.age>s.duration){entities.splice(i,1);continue;}
        if(f.age<.24||!nearest(f.x,s.trigger))continue;
      }else if(s.mode==='golem'){
        const target=nearest(f.x,width);
        if(target&&Math.abs(target.x-f.x)>s.radius*.7)f.x+=Math.sign(target.x-f.x)*s.speed*dt;
        if(f.durability<=0){entities.splice(i,1);continue;}
      }else if(['tsunami','tornado','fissure'].includes(s.mode)) f.x+=f.facing*s.speed*dt;
      if(f.age<f.next)continue;
      pulse(f,s);f.emitted++;f.next=f.age+(s.mode==='dash' ? .04 : s.interval);
      if(f.emitted>=(s.mode==='dash'?4:s.pulses))entities.splice(i,1);
    }
    for(let i=falling.length-1;i>=0;i--){
      const rock=falling[i],step=Math.min(dt,rock.remaining),s=move(rock.type);
      rock.x+=rock.vx*step;rock.y+=300/.46*step;rock.remaining-=step;
      if(rock.remaining<=0){
        around(s,rock.x,s.radius,s.damage,rock.dir);
        visual(s,'blast',rock.x,floor(),s.radius);falling.splice(i,1);
      }
    }
    for(let i=shots.length-1;i>=0;i--){
      const shot=shots[i],s=move(shot.type),old=shot.x;
      shot.life-=dt;shot.age+=dt;
      if(s.mode==='return'&&!shot.returning&&(Math.abs(old-shot.start)>=s.range||old<18||old>width-18)){
        shot.returning=true;shot.hit.clear();
      }
      if(shot.returning){
        shot.vx=Math.sign(player.x-old)*s.speed;
        shot.y+=(player.y+player.h*.55-shot.y)*Math.min(1,dt*9);
      }
      if(s.mode==='homing'){
        const e=living().find(e=>e.id===shot.target)||nearest(old,s.range);
        if(e){const dx=e.x-old,dy=e.y+e.h*.5-shot.y,len=Math.hypot(dx,dy)||1;
          shot.vx=s.speed*dx/len;shot.vy=s.speed*dy/len;}
      }
      shot.x+=shot.vx*dt;shot.y+=shot.vy*dt;shot.facing=Math.sign(shot.vx)||shot.facing;
      const candidates=living().filter(e=>!shot.hit.has(e.id)&&Math.abs(shot.y-e.y-e.h*.5)<=s.radius+e.h*.48&&
        Math.min(old,shot.x)<=e.x+s.radius+e.w*.5&&Math.max(old,shot.x)>=e.x-s.radius-e.w*.5)
        .sort((a,b)=>Math.abs(old-a.x)-Math.abs(old-b.x));
      for(const e of candidates){
        shot.hit.add(e.id);hit(e,s,s.damage,old,shot.facing);
        if(s.splash){around(s,e.x,s.splash,s.damage*.55,shot.facing,e);visual(s,'blast',e.x,e.y+e.h*.5,s.splash);}
        if(!s.pierce){shot.life=0;break;}
      }
      if(shot.life<=0||shot.x< -80||shot.x>width+80||(shot.returning&&Math.abs(player.x-shot.x)<s.speed*dt+10))shots.splice(i,1);
    }
    for(const e of living())if(e.burnSource&&now()>=e.burnTick){
      if(e.burnTick<=e.burnUntil+.001){strike(e,e.burnSource,4);e.burnTick+=1;}
      else delete e.burnSource;
    }
  }
  function blockShot(from,to,y){
    for(const f of entities)if((f.mode==='wall'||f.mode==='golem')&&y>floor()-125&&Math.min(from,to)<=f.x+15&&Math.max(from,to)>=f.x-15){
      if(f.mode==='golem'){if(f.durability<=0)continue;f.durability--;}return true;
    }
    return false;
  }
  function blockWalk(e,old){
    if(e.elite)return;
    for(const f of entities)if(f.mode==='wall'&&(Math.abs(e.x-f.x)<e.w*.45+16 || (old-f.x)*(e.x-f.x)<0))e.x=clampX(f.x+(old<f.x?-1:1)*(e.w*.45+16),width);
  }
  return {cast,tick,shots,entities,falling,blockShot,blockWalk};
}
module.exports={createJutsuEngine};

