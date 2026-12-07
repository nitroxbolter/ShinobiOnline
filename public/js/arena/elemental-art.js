(() => {
  'use strict';
  // Secondary impact shapes and the fallback for unavailable combat frames.
  function paint(c,shape,x,y,r,color,t,dir=1,quiet=false){
    c.save();c.translate(x,y);c.scale(dir||1,1);c.strokeStyle=color;c.fillStyle=color;
    c.lineWidth=quiet?2:3;c.lineCap='round';c.lineJoin='round';
    const line=(...pts)=>{c.beginPath();c.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);c.stroke();};
    const poly=(...pts)=>{c.beginPath();c.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);c.closePath();c.fill();};
    const oval=(a,b,w,h,fill=false)=>{c.beginPath();c.ellipse(a,b,Math.max(.5,w),Math.max(.5,h),0,0,Math.PI*2);if(fill)c.fill();else c.stroke();};
    const spark=(a,b,w)=>line(a-w*.4,b-w,a+w*.15,b-w*.2,a-w*.12,b,a+w*.45,b+w);
    const spiral=(w,h,loops)=>{c.beginPath();for(let i=0;i<=48;i++){const u=i/48,a=u*loops*6.28+t*4;
      const px=Math.cos(a)*w*u,py=Math.sin(a)*h*u; if(!i)c.moveTo(px,py);else c.lineTo(px,py);}c.stroke();};
    switch(shape){
      case 'beam': line(0,0,r,0);line(0,4,r,4);break;
      case 'cone': poly(0,0,r,-r*.32,r*.84,-r*.07,r,.04*r,r*.83,r*.13,r*.93,r*.32);break;
      case 'mine': poly(-r*.24,0,-r*.18,-12,0,-18,r*.18,-12,r*.24,0);oval(0,-5,r*.32,7);break;
      case 'blast':case 'ring':case 'inferno':
        oval(0,-5,r,r*.23);for(let i=-2;i<=2;i++){const a=i*r*.32,h=r*(.32+.16*Math.sin(t*7+i));poly(a-9,0,a-3,-h*.6,a+9,-h,a+7,-9,a+13,0);}break;
      case 'meteor': line(-r*.7,-r*2.7,0,-9);line(-r*.9,-r*2,-12,-16);oval(0,-14,16,13,true);oval(0,0,r,9);break;
      case 'homing': oval(0,0,r,r,true);oval(-r*1.4,r*.4,r*.4,r*.4);break;
      case 'return': c.rotate(t*8);for(let i=0;i<3;i++){poly(0,0,r,-3,r*.4,r*.48);c.rotate(2.095);}break;
      case 'tsunami':case 'wave': poly(-r,0,-r*.5,-r*.35,-r*.15,-r*.95,r*.24,-r*1.2,r*.7,-r,r*.22,-r*.82,r*.12,-r*.45,r*.75,0);break;
      case 'bubble': oval(0,-35,r*.52,r*.58);oval(-r*.2,-54,r*.1,r*.18);break;
      case 'geyser': for(let i=-1;i<=1;i++)poly(i*r*.35-9,0,i*r*.45,-r*(1.5-.4*Math.abs(i)),i*r*.35+12,0);break;
      case 'vortex':case 'gust':case 'field':spiral(r,r*.28,3);if(shape==='field')for(let i=-1;i<=1;i++)spark(i*r*.6,-22,28);break;
      case 'tornado':for(let i=0;i<5;i++)oval(Math.sin(t*5+i)*5,-i*r*.3,8+i*r*.19,5+i*2);break;
      case 'blades': for(let i=0;i<6;i++){const a=(i/5-.5)*1.65*r;line(a-26,-r*(.25+.2*Math.cos(i+t*4)),a+26,-8);}break;
      case 'chain':case 'dash':case 'sky':case 'judgment':spark(0,-r*.9,r*.95);if(shape==='judgment'){spark(-r*.5,-40,36);spark(r*.5,-40,36);}oval(0,-2,r*.7,8);break;
      case 'spikes':case 'mountain':case 'fissure':case 'quake':
        for(let i=-2;i<=2;i++){const a=i*r*.34,h=r*(shape==='mountain'?.9:.55)*(1-Math.abs(i)*.22);poly(a-12,0,a+3,-h,a+13,-h*.45,a+18,0);}
        line(-r,2,-r*.4,-6,-r*.2,5,r*.35,-4,r,2);break;
      case 'fist':poly(-r*.5,-12,-r*.55,-38,-r*.18,-52,r*.48,-45,r*.6,-22,r*.2,-10);break;
      case 'wall':
        for(let i=0;i<4;i++){const a=(i%2)*4;c.fillRect(-16+a,-29*(i+1),32,26);line(-13+a,-29*i-4,-4+a,-29*i-14);}break;
      case 'golem':{const stride=Math.sin(t*8)*6;c.lineWidth=11;line(-10,-25,-16+stride,-5);line(10,-25,16-stride,-5);
        poly(-20,-59,12,-63,23,-43,10,-23,-12,-24);c.fillRect(-11,-80,23,20);line(-18,-53,-29,-34);line(16,-56,32+stride,-44);break;}
      case 'boulder':c.rotate(t*4);poly(-r,-3,-r*.5,-r,r*.6,-r*.7,r,r*.42,2,r,-r*.7,r*.63);break;
      default: line(-r,5,r,-5);line(-r*.55,10,r*.55,0);
    }
    c.restore();
  }
  const icon = skill => {
    if (skill.element !== 'taijutsu') return 'assets/jutsu/'+skill.id+'/3.png';
    const color = skill.gate ? '#ed8174' : '#e7bd78';
    const symbol = skill.symbol || '拳';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="29" fill="#14212b" stroke="${color}" stroke-width="3"/><text x="32" y="43" text-anchor="middle" font-family="serif" font-size="34" font-weight="bold" fill="${color}">${symbol}</text></svg>`);
  };
  window.ElementalArt={paint,icon};
})();
