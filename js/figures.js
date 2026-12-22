/* figures.js — shared procedural figure/portrait drawing.
   drawFig(ctx,desc,x,y,h,opts), figForChar(c), portrait(c|monsterId) -> canvas.
   Namespace: FIG. */
'use strict';
var FIG = (function(){

  function shade(hex,f){ // f -1..1 darken/lighten
    var n=parseInt(hex.slice(1),16); var r=n>>16,g=(n>>8)&255,b=n&255;
    var t=f<0?0:255, p=Math.abs(f);
    r=Math.round(r+(t-r)*p); g=Math.round(g+(t-g)*p); b=Math.round(b+(t-b)*p);
    return 'rgb('+r+','+g+','+b+')';
  }

  /* desc: {kind:'humanoid'|'rat'|'spider'|'wolf'|'centipede'|'beast'|'dragon'|'blob'|'serpent'|'orb'|'bird'|'insect'|'construct'|'undead'|'fiend'|'plant'|'aberration'|'elemental'|'monstrosity'|'worm'|'golem',
             size:'S'|'M'|'L'|'G', color, accent, gear:{weapon,shield,armor,head}, race, cls, facing } */
  function kindOf(m){
    if(!m) return 'humanoid';
    var t=(m.tags||[]).join(' ');
    if(m.fig) return m.fig;
    if(/rat|vermin/.test(t)) return /spider|arachnid/.test(t)?'spider':'rat';
    if(/spider|arachnid/.test(t)) return 'spider';
    if(/centipede|insect|ankheg/.test(t)) return 'centipede';
    if(/wolf|worg|dire|winter|beast/.test(t)&&!/owlbear|ape|croc|elephant|stag|goat|boar|unicorn|pegasus|bat|hawk/.test(t)) return 'wolf';
    if(/owlbear/.test(t)) return 'owlbear';
    if(/dragon|wyvern/.test(t)) return 'dragon';
    if(/serpent|snake|lizard/.test(t)) return 'serpent';
    if(/ooze|blob|slime/.test(t)) return 'blob';
    if(/orb|eye|beholder|illithid|mind|gibbering|aberration/.test(t)) return 'orb';
    if(/bird|hawk|phoenix|bat/.test(t)) return 'bird';
    if(/undead|skeleton|zombie|ghoul|ghast|wight|wraith|vampire|specter|mummy|lich|shadow|banshee|wraith/.test(t)) return 'undead';
    if(/construct|golem/.test(t)) return 'construct';
    if(/fiend|demon|devil|imp|quasit|satyr|succubus|incubus|balor|marilith|hezrou|vrock|nalfeshnee|bulezau|glabrezu/.test(t)) return 'fiend';
    if(/elemental|fire|cold|lightning|acid/.test(t)) return 'elemental';
    if(/plant|fungus|treant|shrieker|violet/.test(t)) return 'plant';
    if(/worm|purple/.test(t)) return 'worm';
    if(/monstrosity|minotaur|manticore|medusa|basilisk|roper|chuul|rust|displacer/.test(t)) return 'monstrosity';
    if(/giant|troll|ogre/.test(t)) return 'giant';
    return 'humanoid';
  }

  var PALETTE={
    rat:{body:'#6a5a48',belly:'#8a7a68',accent:'#3a2f24'},
    spider:{body:'#2e2438',accent:'#c8502c',eye:'#e3b54a'},
    wolf:{body:'#5a5a60',belly:'#8a8a90',accent:'#2e2e34'},
    centipede:{body:'#7a4a2a',accent:'#c8502c'},
    beast:{body:'#7a6248',belly:'#a89070',accent:'#4a3828'},
    dragon:{body:'#4a5a3a',belly:'#7a8a5a',accent:'#c8502c',wing:'#3a4a2e'},
    blob:{body:'#5a7a4a',accent:'#3a5a2e'},
    serpent:{body:'#4a6a3a',belly:'#7a9a5a',accent:'#2e4a24'},
    orb:{body:'#3a4a6a',accent:'#b48ad6',eye:'#e3b54a'},
    bird:{body:'#6a5a48',belly:'#a89070',accent:'#4a3828'},
    humanoid:{body:'#8a7a68',belly:'#a89880',accent:'#5a4a3a'},
    undead:{body:'#9aa0a8',belly:'#c0c8d0',accent:'#6a7a88'},
    construct:{body:'#7a7a72',belly:'#9a9a92',accent:'#5a5a52'},
    fiend:{body:'#8a3a3a',belly:'#a85a5a',accent:'#e3b54a'},
    elemental:{body:'#5a8ab8',belly:'#8ab8e3',accent:'#b48ad6'},
    plant:{body:'#4a6a3a',belly:'#6a8a5a',accent:'#3a5a2e'},
    monstrosity:{body:'#6a5a4a',belly:'#8a7a68',accent:'#4a3828'},
    giant:{body:'#7a6a58',belly:'#9a8a78',accent:'#5a4a3a'},
    worm:{body:'#8a6a4a',belly:'#a89070',accent:'#6a4a3a'},
    owlbear:{body:'#7a6248',belly:'#a89070',accent:'#4a3828',owl:'#8a7a58'},
    golem:{body:'#8a8a80',belly:'#a8a89e',accent:'#6a6a60'}
  };

  function ellipse(ctx,x,y,rx,ry){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill();}
  function limb(ctx,x1,y1,x2,y2,w,col){ctx.strokeStyle=col;ctx.lineWidth=w;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();}

  /* Draw a figure. x,y = feet center baseline; h = pixel height. opts: {pose:'idle'|'attack'|'dead'|'sit', t:time, flip} */
  function drawFig(ctx,desc,x,y,h,opts){
    opts=opts||{};
    var kind=desc.kind||'humanoid';
    var size=desc.size||'M';
    var pal=PALETTE[kind]||PALETTE.humanoid;
    var body=desc.color||pal.body, accent=desc.accent||pal.accent, belly=desc.belly||pal.belly;
    var s=h/100; // scale unit: h≈100px reference
    ctx.save();
    ctx.translate(x,y);
    if(opts.flip)ctx.scale(-1,1);
    var pose=opts.pose||'idle';
    var t=opts.t||0;
    var bob=pose==='idle'?Math.sin(t*2)*1.5:0;

    if(kind==='humanoid'||kind==='undead'||kind==='construct'||kind==='golem'||kind==='giant'){
      humanoid(ctx,desc,pal,s,bob,pose,opts);
    } else if(kind==='rat'||kind==='wolf'||kind==='beast'||kind==='owlbear'){
      quadruped(ctx,desc,pal,s,bob,pose,kind);
    } else if(kind==='spider'){
      spider(ctx,desc,pal,s,bob,pose);
    } else if(kind==='centipede'){
      centipede(ctx,desc,pal,s,bob,pose);
    } else if(kind==='dragon'){
      dragon(ctx,desc,pal,s,bob,pose);
    } else if(kind==='serpent'){
      serpent(ctx,desc,pal,s,bob,pose);
    } else if(kind==='blob'){
      blob(ctx,desc,pal,s,bob,pose);
    } else if(kind==='orb'){
      orb(ctx,desc,pal,s,bob,pose);
    } else if(kind==='bird'){
      bird(ctx,desc,pal,s,bob,pose);
    } else if(kind==='fiend'){
      fiend(ctx,desc,pal,s,bob,pose);
    } else if(kind==='elemental'){
      elemental(ctx,desc,pal,s,bob,pose);
    } else if(kind==='plant'){
      plant(ctx,desc,pal,s,bob,pose);
    } else if(kind==='worm'){
      worm(ctx,desc,pal,s,bob,pose);
    } else {
      monstrosity(ctx,desc,pal,s,bob,pose);
    }
    // contact shadow
    ctx.fillStyle='rgba(0,0,0,.35)';
    ctx.beginPath();ctx.ellipse(0,2,size==='G'?38:size==='L'?26:16,5,0,0,Math.PI*2);ctx.fill();
    ctx.restore();
  }

  function humanoid(ctx,d,pal,s,bob,pose,opts){
    var armor=d.gear&&d.gear.armor, weapon=d.gear&&d.gear.weapon, shield=d.gear&&d.gear.shield;
    var skin=d.color||pal.body;
    var legH=28*s, torsoH=34*s, headR=9*s;
    var cx=0, base=-2;
    // legs
    var legCol=armor?shade(skin,-0.3):skin;
    limb(ctx,-4*s,base-legH,-5*s,base,5*s,legCol);
    limb(ctx,4*s,base-legH,5*s,base,5*s,legCol);
    // torso
    var ty=base-legH-torsoH;
    ctx.fillStyle=armor?shade(skin,0.05):skin;
    ctx.beginPath();
    ctx.moveTo(cx-11*s,ty);ctx.lineTo(cx+11*s,ty);ctx.lineTo(cx+9*s,ty+torsoH);ctx.lineTo(cx-9*s,ty+torsoH);ctx.closePath();ctx.fill();
    // belt
    ctx.fillStyle=shade(skin,-0.4);ctx.fillRect(cx-9*s,ty+torsoH-4*s,18*s,3*s);
    // head
    var hy=ty-headR-2*s+bob*0.3;
    ctx.fillStyle=skin;ellipse(ctx,cx,hy,headR,headR*1.1);
    // helm/hood
    var head=d.gear&&d.gear.head;
    if(head==='helm'){ctx.fillStyle=shade(skin,-0.2);ctx.beginPath();ctx.arc(cx,hy,headR+1*s,Math.PI,0);ctx.fill();ctx.fillRect(cx-headR-1*s,hy,2*headR+2*s,2*s);}
    else if(head==='hood'){ctx.fillStyle=shade(skin,-0.15);ctx.beginPath();ctx.arc(cx,hy-1*s,headR+2*s,Math.PI*0.9,Math.PI*2.1);ctx.fill();}
    else if(head==='hat'){ctx.fillStyle='#3a2f24';ctx.fillRect(cx-8*s,hy-headR-6*s,16*s,3*s);ctx.fillRect(cx-5*s,hy-headR-3*s,10*s,8*s);}
    else if(head==='crown'){ctx.fillStyle='#e3b54a';ctx.beginPath();ctx.arc(cx,hy-headR,headR*0.7,Math.PI,0);ctx.fill();for(var i=0;i<5;i++){ctx.fillRect(cx-headR*0.6+i*headR*0.3,hy-headR-4*s,2*s,4*s);}}
    // eyes
    ctx.fillStyle='#1a1a1a';ellipse(ctx,cx-3*s,hy+1*s,1.2*s,1.2*s);ellipse(ctx,cx+3*s,hy+1*s,1.2*s,1.2*s);
    // arms + weapon
    var armY=ty+8*s;
    var wieldX=pose==='attack'?14*s:10*s, wieldY=armY+10*s;
    limb(ctx,-9*s,armY,-wieldX,-(legH+torsoH)*0+wieldY-40*s,4*s,skin);
    // simpler: arms to sides holding weapon forward
    limb(ctx,-9*s,armY,-14*s,armY+16*s,4*s,skin);
    limb(ctx,9*s,armY,wieldX,wieldY-30*s,4*s,skin);
    if(weapon){
      ctx.strokeStyle='#c8c8d0';ctx.lineWidth=3*s;ctx.lineCap='round';
      ctx.beginPath();ctx.moveTo(wieldX-6*s,wieldY-6*s);ctx.lineTo(wieldX+10*s,wieldY-34*s);ctx.stroke();
      ctx.strokeStyle='#6a4a2a';ctx.lineWidth=2*s;ctx.beginPath();ctx.moveTo(wieldX+8*s,wieldY-32*s);ctx.lineTo(wieldX+14*s,wieldY-38*s);ctx.stroke();
    }
    if(shield){ctx.fillStyle='#7a5a3a';ctx.beginPath();ctx.arc(-14*s,armY+8*s,8*s,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#5a3a2a';ctx.lineWidth=1.5*s;ctx.stroke();}
    // cloak
    if(d.gear&&d.gear.cloak){ctx.fillStyle=shade(skin,-0.2);ctx.beginPath();ctx.moveTo(cx-10*s,ty);ctx.lineTo(cx+10*s,ty);ctx.lineTo(cx+13*s,ty+torsoH+10*s);ctx.lineTo(cx-13*s,ty+torsoH+10*s);ctx.closePath();ctx.fill();}
  }

  function quadruped(ctx,d,pal,s,bob,pose,kind){
    var body=d.color||pal.body;
    var len=kind==='owlbear'?44:40, h=24+ (kind==='owlbear'?8:0);
    var y=-h-bob;
    // body
    ctx.fillStyle=body;ellipse(ctx,0,y,len*s*0.5,h*s*0.4);
    // legs
    var legCol=shade(body,-0.25);
    [[-len*0.3],[len*0.3]].forEach(function(px){
      limb(ctx,px[0]*s,y+h*s*0.2,px[0]*s-2*s,y+2*s,4*s,legCol);
      limb(ctx,px[0]*s+8*s,y+h*s*0.2,px[0]*s+10*s,y+2*s,4*s,legCol);
    });
    // neck/head
    var hx=pose==='attack'?len*0.42:len*0.4, hy=y-h*s*0.35;
    limb(ctx,len*0.32*s,y-h*s*0.1,hx*s,hy,7*s,body);
    ctx.fillStyle=body;ellipse(ctx,hx*s,hy,9*s,8*s);
    // snout
    ctx.fillStyle=pal.accent||shade(body,-0.2);
    ctx.beginPath();ctx.ellipse(hx*s+7*s,hy+2*s,5*s,3.5*s,0,0,Math.PI*2);ctx.fill();
    // eye
    ctx.fillStyle='#e3b54a';ellipse(ctx,hx*s+2*s,hy-2*s,1.5*s,1.5*s);
    // ears/horns
    if(kind==='owlbear'){ctx.fillStyle=pal.owl||'#8a7a58';ellipse(ctx,hx*s-4*s,hy-7*s,4*s,4*s);ellipse(ctx,hx*s+5*s,hy-7*s,4*s,4*s);}
    else {ctx.fillStyle=shade(body,-0.3);ctx.beginPath();ctx.moveTo(hx*s-6*s,hy-6*s);ctx.lineTo(hx*s-2*s,hy-12*s);ctx.lineTo(hx*s+2*s,hy-6*s);ctx.fill();}
    // tail
    ctx.strokeStyle=legCol;ctx.lineWidth=3*s;ctx.beginPath();ctx.moveTo(-len*0.48*s,y);ctx.quadraticCurveTo(-len*0.6*s,y-6*s,-len*0.55*s,y-12*s);ctx.stroke();
    // fur tufts
    ctx.strokeStyle=shade(body,-0.15);ctx.lineWidth=1*s;
    for(var i=0;i<5;i++){ctx.beginPath();ctx.moveTo(-10*s+i*5*s,y-h*s*0.35);ctx.lineTo(-12*s+i*5*s,y-h*s*0.5);ctx.stroke();}
  }

  function spider(ctx,d,pal,s,bob,pose){
    var body=d.color||pal.body;
    var y=-14*s-bob;
    ctx.strokeStyle=shade(body,-0.2);ctx.lineWidth=2*s;
    for(var i=0;i<8;i++){var a=i*Math.PI/4;var r1=10*s,r2=20*s;
      var kx=Math.cos(a)*r1,ky=Math.sin(a)*r1*0.5;
      var fx=Math.cos(a)*r2,fy=y+Math.sin(a)*r2*0.4;
      ctx.beginPath();ctx.moveTo(kx,ky-8*s);ctx.lineTo(fx,fy);ctx.stroke();
      ctx.beginPath();ctx.moveTo(fx,fy);ctx.lineTo(fx+3*s,fy+4*s);ctx.stroke();
    }
    ctx.fillStyle=body;ellipse(ctx,0,y-6*s,10*s,9*s);ellipse(ctx,0,y+4*s,7*s,6*s);
    ctx.fillStyle=pal.accent||'#c8502c';ellipse(ctx,0,y+6*s,3*s,2*s);
    ctx.fillStyle=pal.eye||'#e3b54a';ellipse(ctx,8*s,y-10*s,1.5*s,1.5*s);ellipse(ctx,11*s,y-9*s,1.5*s,1.5*s);
  }

  function centipede(ctx,d,pal,s,bob,pose){
    var body=d.color||pal.body;
    var y=-8*s-bob;
    for(var i=0;i<7;i++){var x=-30*s+i*9*s;var yy=y+Math.sin(i*0.8+t()*4)*2*s;
      ctx.fillStyle=i%2?shade(body,0.1):body;ellipse(ctx,x,yy,6*s,5*s);
      if(i<6){ctx.strokeStyle=shade(body,-0.3);ctx.lineWidth=1.5*s;ctx.beginPath();ctx.moveTo(x+4*s,yy+3*s);ctx.lineTo(x+7*s,yy+6*s);ctx.stroke();}
    }
    ctx.fillStyle=shade(body,-0.3);ellipse(ctx,32*s,y,6*s,5*s);
    ctx.fillStyle='#e3b54a';ellipse(ctx,35*s,y-1*s,1.2*s,1.2*s);
  }

  function dragon(ctx,d,pal,s,bob,pose){
    var body=d.color||pal.body, wing=d.color?shade(d.color,-0.15):(pal.wing||'#3a4a2e');
    var y=-30*s-bob;
    // wings
    ctx.fillStyle=wing;
    ctx.beginPath();ctx.moveTo(-5*s,y-5*s);ctx.quadraticCurveTo(-30*s,y-40*s,-45*s,y-20*s);ctx.quadraticCurveTo(-30*s,y-15*s,-8*s,y+2*s);ctx.fill();
    ctx.beginPath();ctx.moveTo(5*s,y-5*s);ctx.quadraticCurveTo(30*s,y-40*s,45*s,y-20*s);ctx.quadraticCurveTo(30*s,y-15*s,8*s,y+2*s);ctx.fill();
    // body
    ctx.fillStyle=body;ellipse(ctx,0,y,26*s,14*s);
    ctx.fillStyle=pal.belly||shade(body,0.2);ellipse(ctx,0,y+5*s,20*s,8*s);
    // neck+head
    var hx=pose==='attack'?30*s:24*s, hy=y-12*s;
    limb(ctx,18*s,y-6*s,hx,hy,8*s,body);
    ctx.fillStyle=body;ellipse(ctx,hx,hy,9*s,7*s);
    ctx.fillStyle=pal.accent||'#c8502c';
    ctx.beginPath();ctx.moveTo(hx+6*s,hy-3*s);ctx.lineTo(hx+16*s,hy-1*s);ctx.lineTo(hx+6*s,hy+2*s);ctx.fill();
    // horns
    ctx.fillStyle='#e8dcc0';ctx.beginPath();ctx.moveTo(hx-4*s,hy-6*s);ctx.lineTo(hx-8*s,hy-14*s);ctx.lineTo(hx-1*s,hy-7*s);ctx.fill();
    ctx.beginPath();ctx.moveTo(hx+2*s,hy-6*s);ctx.lineTo(hx+6*s,hy-14*s);ctx.lineTo(hx+8*s,hy-6*s);ctx.fill();
    // legs
    limb(ctx,-14*s,y+8*s,-16*s,y+24*s,5*s,shade(body,-0.15));
    limb(ctx,14*s,y+8*s,16*s,y+24*s,5*s,shade(body,-0.15));
    // tail
    ctx.strokeStyle=body;ctx.lineWidth=6*s;ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(-24*s,y);ctx.quadraticCurveTo(-45*s,y+5*s,-55*s,y-8*s);ctx.stroke();
    ctx.fillStyle=pal.accent||'#c8502c';
    ctx.beginPath();ctx.moveTo(-55*s,y-8*s);ctx.lineTo(-62*s,y-10*s);ctx.lineTo(-57*s,y-3*s);ctx.fill();
    // eye
    ctx.fillStyle='#e3b54a';ellipse(ctx,hx+3*s,hy-2*s,1.5*s,1.5*s);
  }

  function serpent(ctx,d,pal,s,bob,pose){
    var body=d.color||pal.body;
    var y=-10*s-bob;
    ctx.strokeStyle=body;ctx.lineWidth=8*s;ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(-40*s,y);
    for(var i=0;i<=6;i++){var x=-40*s+i*12*s;var yy=y+Math.sin(i*1.2+t()*3)*6*s;ctx.lineTo(x,yy);}
    ctx.stroke();
    // head
    var hx=pose==='attack'?32*s:30*s, hy=y+Math.sin(7*1.2+t()*3)*6*s;
    ctx.fillStyle=body;ellipse(ctx,hx,hy,8*s,6*s);
    ctx.fillStyle='#e3b54a';ellipse(ctx,hx+2*s,hy-1*s,1.5*s,1.5*s);
    ctx.strokeStyle=shade(body,-0.3);ctx.lineWidth=1.5*s;
    ctx.beginPath();ctx.moveTo(hx-2*s,hy+4*s);ctx.lineTo(hx-8*s,hy+10*s);ctx.stroke();
  }

  function blob(ctx,d,pal,s,bob,pose){
    var body=d.color||pal.body;
    var y=-20*s-bob+Math.sin(t()*3)*3*s;
    ctx.fillStyle=body;
    ctx.beginPath();ctx.moveTo(-25*s,y+15*s);
    ctx.quadraticCurveTo(-30*s,y-10*s,-15*s,y-18*s);
    ctx.quadraticCurveTo(0,y-25*s,15*s,y-18*s);
    ctx.quadraticCurveTo(30*s,y-10*s,25*s,y+15*s);
    ctx.quadraticCurveTo(0,y+22*s,-25*s,y+15*s);ctx.fill();
    ctx.fillStyle=shade(body,0.15);
    ctx.beginPath();ctx.ellipse(0,y+8*s,15*s,8*s,0,0,Math.PI);ctx.fill();
    ctx.fillStyle='#e3b54a';ellipse(ctx,-8*s,y-8*s,2*s,2*s);ellipse(ctx,8*s,y-8*s,2*s,2*s);
  }

  function orb(ctx,d,pal,s,bob,pose){
    var body=d.color||pal.body;
    var y=-30*s-bob;
    // eyestalks
    ctx.strokeStyle=shade(body,-0.2);ctx.lineWidth=3*s;
    for(var i=-1;i<=1;i++){ctx.beginPath();ctx.moveTo(i*8*s,y+10*s);ctx.quadraticCurveTo(i*12*s,y-5*s,i*14*s,y-15*s);ctx.stroke();
      ctx.fillStyle=pal.accent||'#b48ad6';ellipse(ctx,i*14*s,y-17*s,4*s,4*s);
      ctx.fillStyle='#1a1a1a';ellipse(ctx,i*14*s,y-17*s,1.5*s,1.5*s);}
    ctx.fillStyle=body;ellipse(ctx,0,y,18*s,16*s);
    ctx.fillStyle=shade(body,0.15);ellipse(ctx,0,y+5*s,12*s,8*s);
    // teeth
    ctx.fillStyle='#e8dcc0';
    for(var j=0;j<5;j++){ctx.beginPath();ctx.moveTo(-8*s+j*4*s,y+10*s);ctx.lineTo(-6*s+j*4*s,y+15*s);ctx.lineTo(-4*s+j*4*s,y+10*s);ctx.fill();}
    // central eye
    ctx.fillStyle='#e3b54a';ellipse(ctx,0,y-4*s,4*s,4*s);ctx.fillStyle='#1a1a1a';ellipse(ctx,0,y-4*s,2*s,2*s);
  }

  function bird(ctx,d,pal,s,bob,pose){
    var body=d.color||pal.body;
    var y=-30*s-bob;
    // wings
    ctx.fillStyle=shade(body,-0.1);
    ctx.beginPath();ctx.moveTo(0,y-5*s);ctx.quadraticCurveTo(-20*s,y-30*s,-35*s,y-10*s);ctx.quadraticCurveTo(-20*s,y-5*s,-2*s,y+5*s);ctx.fill();
    ctx.beginPath();ctx.moveTo(0,y-5*s);ctx.quadraticCurveTo(20*s,y-30*s,35*s,y-10*s);ctx.quadraticCurveTo(20*s,y-5*s,2*s,y+5*s);ctx.fill();
    ctx.fillStyle=body;ellipse(ctx,0,y,8*s,14*s);
    ctx.fillStyle=pal.belly||shade(body,0.2);ellipse(ctx,0,y+4*s,5*s,8*s);
    ctx.fillStyle=pal.accent||'#c8502c';
    ctx.beginPath();ctx.moveTo(0,y-12*s);ctx.lineTo(-2*s,y-20*s);ctx.lineTo(2*s,y-20*s);ctx.fill();
    ctx.fillStyle='#e3b54a';ellipse(ctx,-2*s,y-10*s,1.2*s,1.2*s);ellipse(ctx,2*s,y-10*s,1.2*s,1.2*s);
  }

  function fiend(ctx,d,pal,s,bob,pose){
    humanoid(ctx,Object.assign({},d,{color:d.color||pal.body}),{body:pal.body,belly:pal.belly,accent:pal.accent},s,bob,pose,{});
    // horns + tail
    var skin=d.color||pal.body;
    ctx.fillStyle='#e8dcc0';
    ctx.beginPath();ctx.moveTo(-8*s,-86*s+bob*0.3);ctx.lineTo(-12*s,-96*s+bob*0.3);ctx.lineTo(-5*s,-88*s+bob*0.3);ctx.fill();
    ctx.beginPath();ctx.moveTo(8*s,-86*s+bob*0.3);ctx.lineTo(12*s,-96*s+bob*0.3);ctx.lineTo(5*s,-88*s+bob*0.3);ctx.fill();
    ctx.strokeStyle=shade(skin,-0.3);ctx.lineWidth=3*s;ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(0,-50*s);ctx.quadraticCurveTo(15*s,-45*s,18*s,-55*s);ctx.stroke();
    ctx.fillStyle='#e3b54a';ctx.beginPath();ctx.moveTo(18*s,-55*s);ctx.lineTo(24*s,-52*s);ctx.lineTo(18*s,-49*s);ctx.fill();
  }

  function elemental(ctx,d,pal,s,bob,pose){
    var body=d.color||pal.body;
    var y=-30*s-bob+Math.sin(t()*4)*4*s;
    ctx.fillStyle=body;ctx.globalAlpha=0.85;
    ctx.beginPath();ctx.moveTo(-20*s,y+18*s);
    ctx.quadraticCurveTo(-26*s,y-15*s,-10*s,y-22*s);
    ctx.quadraticCurveTo(0,y-28*s,10*s,y-22*s);
    ctx.quadraticCurveTo(26*s,y-15*s,20*s,y+18*s);
    ctx.quadraticCurveTo(0,y+26*s,-20*s,y+18*s);ctx.fill();
    ctx.globalAlpha=1;
    ctx.fillStyle=shade(body,0.2);ellipse(ctx,0,y+10*s,12*s,7*s);
    ctx.fillStyle='#e3b54a';ellipse(ctx,-6*s,y-8*s,2.5*s,2.5*s);ellipse(ctx,6*s,y-8*s,2.5*s,2.5*s);
    // flame wisps
    ctx.fillStyle=pal.accent||'#b48ad6';
    for(var i=0;i<4;i++){var fx=-15*s+i*10*s;var fh=8*s+Math.sin(t()*5+i)*4*s;
      ctx.beginPath();ctx.moveTo(fx-3*s,y-20*s);ctx.quadraticCurveTo(fx,y-20*s-fh,fx+3*s,y-20*s);ctx.fill();}
  }

  function plant(ctx,d,pal,s,bob,pose){
    var body=d.color||pal.body;
    var y=-25*s-bob;
    // stalks
    ctx.strokeStyle=shade(body,-0.1);ctx.lineWidth=5*s;ctx.lineCap='round';
    for(var i=-2;i<=2;i++){var sway=Math.sin(t()*2+i)*3*s;
      ctx.beginPath();ctx.moveTo(i*6*s,0);ctx.quadraticCurveTo(i*6*s+sway,-30*s,i*8*s+sway,-55*s+Math.abs(i)*4*s);ctx.stroke();
      // cap
      ctx.fillStyle=i%2?pal.accent||'#8a5a9a':body;
      ellipse(ctx,i*8*s+sway,-57*s+Math.abs(i)*4*s,7*s,5*s);}
    ctx.fillStyle='#e3b54a';ellipse(ctx,0,-30*s,2*s,2*s);
  }

  function worm(ctx,d,pal,s,bob,pose){
    var body=d.color||pal.body;
    var y=-14*s-bob;
    ctx.strokeStyle=body;ctx.lineWidth=12*s;ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(-45*s,y);
    for(var i=0;i<=8;i++){var x=-45*s+i*11*s;var yy=y+Math.sin(i*0.9+t()*2)*5*s;ctx.lineTo(x,yy);}
    ctx.stroke();
    // head with mandibles
    var hx=38*s,hy=y+Math.sin(8*0.9+t()*2)*5*s;
    ctx.fillStyle=shade(body,-0.1);ellipse(ctx,hx,hy,9*s,8*s);
    ctx.strokeStyle='#e8dcc0';ctx.lineWidth=2*s;
    ctx.beginPath();ctx.moveTo(hx+4*s,hy-2*s);ctx.lineTo(hx+14*s,hy-6*s);ctx.stroke();
    ctx.beginPath();ctx.moveTo(hx+4*s,hy+2*s);ctx.lineTo(hx+14*s,hy+6*s);ctx.stroke();
    ctx.fillStyle='#e3b54a';ellipse(ctx,hx+3*s,hy-2*s,1.5*s,1.5*s);
  }

  function monstrosity(ctx,d,pal,s,bob,pose){
    var body=d.color||pal.body;
    var y=-28*s-bob;
    // bulky body
    ctx.fillStyle=body;ellipse(ctx,0,y,22*s,18*s);
    ctx.fillStyle=pal.belly||shade(body,0.15);ellipse(ctx,0,y+6*s,15*s,9*s);
    // head
    var hx=pose==='attack'?24*s:20*s, hy=y-10*s;
    limb(ctx,14*s,y-4*s,hx,hy,7*s,body);
    ctx.fillStyle=body;ellipse(ctx,hx,hy,8*s,7*s);
    // horns/spikes
    ctx.fillStyle=pal.accent||'#e8dcc0';
    for(var i=0;i<3;i++){ctx.beginPath();ctx.moveTo(hx-5*s+i*5*s,hy-5*s);ctx.lineTo(hx-3*s+i*5*s,hy-13*s);ctx.lineTo(hx+1*s+i*5*s,hy-5*s);ctx.fill();}
    // limbs
    limb(ctx,-12*s,y+10*s,-14*s,y+26*s,6*s,shade(body,-0.2));
    limb(ctx,12*s,y+10*s,14*s,y+26*s,6*s,shade(body,-0.2));
    limb(ctx,-8*s,y+12*s,-10*s,y+24*s,5*s,shade(body,-0.2));
    limb(ctx,8*s,y+12*s,10*s,y+24*s,5*s,shade(body,-0.2));
    // eyes
    ctx.fillStyle='#e3b54a';ellipse(ctx,hx+2*s,hy-2*s,1.5*s,1.5*s);ellipse(ctx,hx-3*s,hy-2*s,1.2*s,1.2*s);
    // tail
    ctx.strokeStyle=shade(body,-0.2);ctx.lineWidth=4*s;ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(-20*s,y+4*s);ctx.quadraticCurveTo(-35*s,y+8*s,-42*s,y-2*s);ctx.stroke();
  }

  /* ---------- descriptors ---------- */
  function figForChar(c){
    var weapon=c.eq&&c.eq.melee?DB.item(c.eq.melee):null;
    var missile=c.eq&&c.eq.missile?DB.item(c.eq.missile):null;
    var armor=c.eq&&c.eq.armor?DB.item(c.eq.armor):null;
    var shield=c.eq&&c.eq.shield?DB.item(c.eq.shield):null;
    var head=null;
    if(c.cls==='P')head='helm'; else if(c.cls==='M')head='hat'; else if(c.cls==='C'&&c.race!=='elf')head='hood';
    return {kind:'humanoid',size:c.race==='halfling'?'S':'M',color:c.color||'#8a7a68',race:c.race,cls:c.cls,
      gear:{weapon:weapon?'w':null,shield:shield?1:0,armor:armor?1:0,head:head,cloak:null}};
  }
  function figForMonster(m){
    return {kind:kindOf(m),size:m.size||'M',color:null,accent:null,tags:m.tags,name:m.name,monster:m};
  }
  function figColorFor(desc,m){
    if(desc.color)return desc.color;
    if(m&&m.color)return m.color;
    return null;
  }

  /* portrait: returns canvas 96x96 */
  function portrait(subject,size){
    size=size||96;
    var cv=document.createElement('canvas');cv.width=size;cv.height=size;
    var ctx=cv.getContext('2d');
    // background
    var grad=ctx.createLinearGradient(0,0,0,size);
    grad.addColorStop(0,'#2a2f3d');grad.addColorStop(1,'#171922');
    ctx.fillStyle=grad;ctx.fillRect(0,0,size,size);
    var desc;
    if(subject&&subject.monster){desc=figForMonster(subject.monster);}
    else if(subject&&subject.cls){desc=figForChar(subject);}
    else if(typeof subject==='string'){var m=DB.item?null:null; desc={kind:'humanoid'};}
    else desc={kind:'humanoid'};
    // bust: draw upper body centered
    ctx.save();ctx.translate(size/2,size*0.92);ctx.scale(size/140,size/140);
    drawFig(ctx,desc,0,0,110,{pose:'idle'});
    ctx.restore();
    // frame
    ctx.strokeStyle='#3a4152';ctx.lineWidth=3;ctx.strokeRect(1.5,1.5,size-3,size-3);
    return cv;
  }
  function portraitForChar(c){return portrait(c,96);}
  function portraitForMonster(m){return portrait({monster:m},96);}

  return {drawFig:drawFig,kindOf:kindOf,figForChar:figForChar,figForMonster:figForMonster,
    portrait:portrait,portraitForChar:portraitForChar,portraitForMonster:portraitForMonster,PALETTE:PALETTE};
})();
