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
  const physicalGlyphs = {
    'tai-quick-punch':'<path d="M17 29h7v-7h6v6h5v-7h6v8h5v14H25l-8-7z"/><path d="M25 35h20M19 46l-5 4M44 46l6 4"/>',
    'tai-rising-kick':'<path d="M19 49l12-19 9 6 11-5M30 30l-4-13M40 36l5 12"/><path d="M44 18v12m-5-5 5-7 5 7"/>',
    'tai-sweep':'<path d="M12 39c10 14 30 15 41 0M18 34l-6 5 7 4M36 31l8-12 8 5-8 14"/><path d="M22 47l-4 5M47 46l5 5"/>',
    'tai-rush':'<path d="m14 23 11 9-11 9m14-18 11 9-11 9m14-18 10 9-10 9"/><path d="M11 48h42"/>',
    'tai-heavy-fist':'<path d="M19 27h7v-7h6v7h5v-7h6v7h5v17H25l-6-7z"/><path d="M9 18l5 5M8 32h6m-4 13 5-5M50 19l5-5m-2 20h5"/>',
    'tai-aerial-combo':'<path d="M16 47h31M22 40l8-11 7 7 10-5M30 29V12m-6 7 6-7 6 7"/><path d="M18 25l-5-5m38 6 5-5"/>',
    'tai-cyclone-kick':'<path d="M49 32c0 12-9 20-20 19-10-1-17-9-16-18 1-9 9-16 18-15 7 1 12 6 11 12-1 6-6 9-11 8-4-1-6-4-5-7"/><path d="m44 17 6 4-2 7M17 49l-5 3"/>',
    'tai-shadow-step':'<path d="M11 27h23m-17 8h22m-21 8h30"/><path d="m35 19 15 13-15 13M9 21l5-5m-4 32 5-5"/>',
    'tai-primary-lotus':'<path d="M32 50c-3-9-12-13-12-23 8 1 11 5 12 10 1-5 4-9 12-10 0 10-9 14-12 23Z"/><path d="M32 42c-9-4-16-4-20-13 6-2 12-1 17 3m6 0c5-4 11-5 17-3-4 9-11 9-20 13M32 36V14m-6 7 6-7 6 7"/>',
    'tai-hidden-lotus':'<path d="M32 51c-3-10-12-14-12-23 8 1 11 5 12 10 1-5 4-9 12-10 0 9-9 13-12 23Z"/><path d="M32 43c-9-4-16-4-20-13 6-2 12-1 17 3m6 0c5-4 11-5 17-3-4 9-11 9-20 13M32 35V14M16 17l-4-5m36 5 4-5M9 43l-5 3m51-3 5 3"/>',
  };
  // Each gate has its own mark: opening, healing, life, pain, limit, sight, wonder and death.
  const gateMarks = {
    1:'<path d="M18 18h10v28H18zM36 18h10v28H36zM25 32h14m-6-5 6 5-6 5"/>',
    2:'<path d="M32 42V22m-10 9h20"/><path d="M18 44c2-6 6-8 14-8s12 2 14 8M20 24c1-5 5-8 10-8m14 8c-1-5-5-8-10-8"/>',
    3:'<path d="M14 34h10l4-9 6 18 4-9h12"/><path d="M32 47c-13-8-17-15-14-23 2-6 10-7 14-2 4-5 12-4 14 2 3 8-1 15-14 23Z"/>',
    4:'<path d="M32 46c-12-7-17-14-15-22 2-6 10-7 15-1 5-6 13-5 15 1 2 8-3 15-15 22Z"/><path d="m36 19-7 10 7 4-9 13"/>',
    5:'<path d="M21 18v28m22-28v28M16 18h33M16 46h33"/><path d="m30 22-5 10 8 2-4 10 12-16-8-2 4-8"/>',
    6:'<path d="M13 32c6-9 12-14 19-14s13 5 19 14c-6 9-12 14-19 14S19 41 13 32Z"/><circle cx="32" cy="32" r="8"/><circle cx="32" cy="32" r="2" fill="currentColor" stroke="none"/>',
    7:'<path d="m32 13 4 12 12-5-5 12 9 7-13 2-7 11-7-11-13-2 9-7-5-12 12 5z"/><path d="M26 35c4-6 8-6 12 0m-10 3h8"/>',
    8:'<path d="M32 47c-12-8-17-15-15-23 2-7 10-8 15-2 5-6 13-5 15 2 2 8-3 15-15 23Z"/><path d="M32 15v9m-6-4 6 6 6-6M32 33v10m-5-5h10"/>',
  };
  const gateColors = ['#e7b66d','#8bd2b0','#75d58a','#e09a75','#a7d978','#78d9be','#7cc9ee','#ef7773'];
  const gateColor = gate => gateColors[gate - 1] || '#ef7773';
  const icon = skill => {
    if (skill.element !== 'taijutsu') return 'assets/jutsu/'+skill.id+'/3.png';
    const color = skill.gate ? gateColor(skill.gate) : '#e7bd78';
    const symbol = skill.gate
      ? `<g fill="none" stroke="${color}" stroke-width="3.3" stroke-linecap="round" stroke-linejoin="round" color="${color}">${gateMarks[skill.gate]}</g><text x="32" y="56" text-anchor="middle" font-family="Arial,sans-serif" font-size="8" font-weight="bold" fill="${color}">${String(skill.gate).padStart(2,'0')}</text>`
      : `<g fill="none" stroke="${color}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round">${physicalGlyphs[skill.id] || physicalGlyphs['tai-quick-punch']}</g>`;
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><radialGradient id="plate" cx="36%" cy="28%" r="78%"><stop stop-color="#2b3940"/><stop offset=".62" stop-color="#17212b"/><stop offset="1" stop-color="#0a1119"/></radialGradient></defs><circle cx="32" cy="32" r="30" fill="#080d13" stroke="${color}" stroke-width="1.5"/><circle cx="32" cy="32" r="26" fill="url(#plate)" stroke="${color}" stroke-opacity=".48" stroke-width="1"/><path d="M32 3v5M32 56v5M3 32h5M56 32h5" stroke="${color}" stroke-width="1.4" stroke-linecap="round" opacity=".65"/>${symbol}</svg>`);
  };
  window.ElementalArt={paint,icon,gateColor};
})();
