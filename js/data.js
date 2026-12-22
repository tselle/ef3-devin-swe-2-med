/* data.js — ITEMS, SHOPS, SPELLS, MONSTERS, MAPS, QUESTS, rumors, pregens.
   Shares classic-script scope. Namespace: DB. */
'use strict';
var DB = (function(){

  /* ---------- map builder: produces grid:string[] ---------- */
  function mb(w,h,fill){
    fill = fill || '.';
    var g=[]; for(var y=0;y<h;y++){ var r=[]; for(var x=0;x<w;x++) r.push(fill); g.push(r); }
    return {
      w:w,h:h,g:g,
      rect:function(x,y,rw,rh,ch){ for(var j=y;j<y+rh;j++) for(var i=x;i<x+rw;i++) if(j>=0&&j<h&&i>=0&&i<w) g[j][i]=ch; return this;},
      row:function(y,x0,x1,ch){ for(var i=x0;i<=x1;i++) if(y>=0&&y<h&&i>=0&&i<w) g[y][i]=ch; return this;},
      col:function(x,y0,y1,ch){ for(var j=y0;j<=y1;j++) if(j>=0&&j<h&&x>=0&&x<w) g[j][x]=ch; return this;},
      put:function(x,y,ch){ if(y>=0&&y<h&&x>=0&&x<w) g[y][x]=ch; return this;},
      putStr:function(x,y,s){ // s: string or array of strings
        var rows = Array.isArray(s)?s:[s];
        for(var j=0;j<rows.length;j++){ var st=rows[j]; for(var i=0;i<st.length;i++) this.put(x+i,y+j,st[i]); }
        return this;
      },
      border:function(ch){ this.rect(0,0,w,1,ch);this.rect(0,h-1,w,1,ch);this.col(0,0,h-1,ch);this.col(w-1,0,h-1,ch); return this;},
      done:function(){ return g.map(function(r){return r.join('');}); }
    };
  }

  /* ================= ITEMS ================= */
  // types: w melee weapon, r missile, a armor, s shield, g wearable accessory,
  // m misc, p potion, d device, x scroll, k book, v valuable, q quest
  var ITEMS = {};
  function IT(id,def){ def.id=id; ITEMS[id]=def; return def; }

  /* ---- mundane weapons ---- */
  IT('dagger',{n:'Dagger',t:'w',dmg:'1d4',hands:1,handsOpt:true,pr:4,wt:'l',cls:'all'});
  IT('short_sword',{n:'Short Sword',t:'w',dmg:'1d6',hands:1,pr:10,wt:'l'});
  IT('long_sword',{n:'Long Sword',t:'w',dmg:'1d8',hands:1,pr:15,wt:'l'});
  IT('broad_sword',{n:'Broad Sword',t:'w',dmg:'1d8',hands:1,pr:20,wt:'l'});
  IT('two_hand_sword',{n:'Two-Handed Sword',t:'w',dmg:'1d10',hands:2,pr:30,wt:'h'});
  IT('mace',{n:'Mace',t:'w',dmg:'1d6',hands:1,pr:6,wt:'l'});
  IT('morning_star',{n:'Morning Star',t:'w',dmg:'1d8',hands:1,pr:12,wt:'l'});
  IT('flail',{n:'Flail',t:'w',dmg:'1d8',hands:1,pr:8,wt:'l'});
  IT('battle_axe',{n:'Battle Axe',t:'w',dmg:'1d8',hands:1,pr:10,wt:'m'});
  IT('war_hammer',{n:'War Hammer',t:'w',dmg:'1d6',hands:1,pr:12,wt:'m'});
  IT('halberd',{n:'Halberd',t:'w',dmg:'1d10',hands:2,pr:15,wt:'m'});
  IT('spear',{n:'Spear',t:'w',dmg:'1d8',hands:1,pr:3,wt:'l',thrown:'1d6'});
  IT('pike',{n:'Pike',t:'w',dmg:'1d10',hands:2,pr:8,wt:'m'});
  IT('staff',{n:'Staff',t:'w',dmg:'1d6',hands:2,pr:2,wt:'l'});
  IT('quarterstaff',{n:'Quarterstaff',t:'w',dmg:'1d6',hands:2,pr:1,wt:'l'});
  IT('club',{n:'Club',t:'w',dmg:'1d6',hands:1,pr:1,wt:'l'});
  IT('sling',{n:'Sling',t:'r',dmg:'1d4',hands:1,rng:2,rate:[3,2,1],pr:1,wt:'l'});
  IT('short_bow',{n:'Short Bow',t:'r',dmg:'1d6',hands:2,rng:5,rate:[2,2,1],pr:25,wt:'m'});
  IT('long_bow',{n:'Long Bow',t:'r',dmg:'1d8',hands:2,rng:6,rate:[3,3,2],pr:40,wt:'h',strReq:12});
  IT('crossbow',{n:'Crossbow',t:'r',dmg:'1d8',hands:2,rng:6,rate:[1,1,1],pr:30,wt:'h'});
  IT('dart',{n:'Dart',t:'r',dmg:'1d3',hands:1,rng:3,rate:[3,1,0],pr:0.2,wt:'l',stack:true});
  IT('arrow',{n:'Arrows',t:'m',dmg:'1d6',pr:0.1,wt:'l',stack:true,ammoFor:['short_bow','long_bow']});
  IT('crossbow_bolt',{n:'Crossbow Bolts',t:'m',dmg:'1d8',pr:0.2,wt:'l',stack:true,ammoFor:['crossbow']});
  IT('sling_bullet',{n:'Sling Bullets',t:'m',dmg:'1d4',pr:0.05,wt:'l',stack:true,ammoFor:['sling']});

  /* ---- armor ---- */
  IT('leather',{n:'Leather Armor',t:'a',ac:8,wt:'l',pr:20,cls:'FPRT'});
  IT('studded',{n:'Studded Leather',t:'a',ac:7,wt:'m',pr:30,cls:'FRCT'});
  IT('ring_mail',{n:'Ring Mail',t:'a',ac:7,wt:'m',pr:30,cls:'FPC'});
  IT('chain',{n:'Chain Mail',t:'a',ac:5,wt:'m',pr:75,cls:'FPC'});
  IT('scale',{n:'Scale Mail',t:'a',ac:6,wt:'m',pr:45,cls:'FPC'});
  IT('splint',{n:'Splint Mail',t:'a',ac:4,wt:'h',pr:200,cls:'FPC'});
  IT('plate',{n:'Plate Mail',t:'a',ac:3,wt:'h',pr:400,cls:'FPC'});
  IT('padded',{n:'Padded Armor',t:'a',ac:8,wt:'l',pr:5,cls:'all'});
  IT('shield_wood',{n:'Wooden Shield',t:'s',plus:1,wt:'m',pr:10,cls:'FPC'});
  IT('shield_steel',{n:'Steel Shield',t:'s',plus:1,wt:'m',pr:15,cls:'FPC'});
  IT('shield_tower',{n:'Tower Shield',t:'s',plus:2,wt:'h',pr:30,cls:'FP'});

  /* ---- accessories (t:'g') ---- */
  IT('ring_prot1',{n:'Ring of Protection +1',t:'g',slot:'ring1',acBonus:1,pr:250,magic:true});
  IT('ring_prot2',{n:'Ring of Protection +2',t:'g',slot:'ring1',acBonus:2,pr:500,magic:true});
  IT('ring_add1',{n:'Ring of Addition +1',t:'g',slot:'ring2',hitBonus:1,dmgBonus:1,pr:250,magic:true});
  IT('ring_add2',{n:'Ring of Addition +2',t:'g',slot:'ring2',hitBonus:2,dmgBonus:2,pr:500,magic:true});
  IT('ring_regen',{n:'Ring of Regeneration',t:'g',slot:'ring1',regen:true,pr:750,magic:true});
  IT('ring_fire',{n:'Ring of Fire Resistance',t:'g',slot:'ring1',resist:'fire',pr:400,magic:true});
  IT('ring_cold',{n:'Ring of Cold Resistance',t:'g',slot:'ring1',resist:'cold',pr:400,magic:true});
  IT('ring_invis',{n:'Ring of Invisibility',t:'g',slot:'ring1',invis:true,uses:1,pr:1200,magic:true});
  IT('ring_wiz1',{n:'Ring of Wizardry',t:'g',slot:'ring2',wizDouble:1,pr:1500,magic:true});
  IT('ring_wiz2',{n:'Ring of Wizardry',t:'g',slot:'ring2',wizDouble:2,pr:3000,magic:true});
  IT('ring_stealth',{n:'Ring of Stealth',t:'g',slot:'ring1',hideBonus:10,pr:300,magic:true});
  IT('ring_search',{n:'Ring of Searching',t:'g',slot:'ring1',search:true,pr:200,magic:true});
  IT('cloak_prot1',{n:'Cloak of Protection +1',t:'g',slot:'cloak',acBonus:1,pr:300,magic:true});
  IT('cloak_prot2',{n:'Cloak of Protection +2',t:'g',slot:'cloak',acBonus:2,pr:600,magic:true});
  IT('cloak_elven',{n:'Cloak of Elvenkind',t:'g',slot:'cloak',hideBonus:15,pr:400,magic:true});
  IT('boots_speed',{n:'Boots of Speed',t:'g',slot:'boots',speed:true,pr:600,magic:true});
  IT('boots_striding',{n:'Boots of Striding',t:'g',slot:'boots',mvBonus:2,pr:200,magic:true});
  IT('boots_water',{n:'Boots of Water Walking',t:'g',slot:'boots',waterWalk:true,pr:400,magic:true});
  IT('gaunt_str',{n:'Gauntlets of Ogre Power',t:'g',slot:'gloves',strSet:18,pr:800,magic:true});
  IT('gaunt_dex',{n:'Gauntlets of Dexterity',t:'g',slot:'gloves',dexBonus:2,pr:500,magic:true});
  IT('belt_giant',{n:'Belt of Giant Strength',t:'g',slot:'belt',strSet:19,pr:1000,magic:true});
  IT('belt_dwarf',{n:'Belt of Dwarvenkind',t:'g',slot:'belt',conBonus:2,pr:600,magic:true});
  IT('periapt',{n:'Periapt of Health',t:'g',slot:'neck',conBonus:2,pr:900,magic:true});
  IT('amulet_yr',{n:'Amulet of Ythryn',t:'g',slot:'neck',pr:250,magic:true});
  IT('charm_luck',{n:'Lucky Charm',t:'g',slot:'charm',luck:1,pr:300,magic:true});
  IT('bracer_ac1',{n:'Bracers of Armor Class',t:'g',slot:'gloves',acBonus:1,pr:350,magic:true});
  IT('bracer_ac2',{n:'Bracers of Armor Class',t:'g',slot:'gloves',acBonus:2,pr:700,magic:true});
  IT('bracer_dex',{n:'Bracers of Dexterity',t:'g',slot:'gloves',dexBonus:1,pr:350,magic:true});
  IT('neck_adapt',{n:'Necklace of Adaptation',t:'g',slot:'neck',env:true,pr:500,magic:true});

  /* ---- enchanted weapons ---- */
  function WP(id,n,dmg,plus,extra){ return IT(id,Object.assign({n:n,t:'w',dmg:dmg,hands:1,plus:plus||0,pr:((plus||0)+2)*30,wt:'m',magic:true},extra||{})); }
  WP('long_sword_p1','Long Sword +1','1d8',1);
  WP('long_sword_p2','Long Sword +2','1d8',2);
  WP('short_sword_p1','Short Sword +1','1d6',1);
  WP('dagger_p1','Dagger +1','1d4',1);
  WP('mace_p1','Mace +1','1d6',1);
  WP('morning_star_p1','Morning Star +1','1d8',1);
  WP('battle_axe_p1','Battle Axe +1','1d8',1);
  WP('battle_axe_p2','Battle Axe +2','1d8',2);
  WP('war_hammer_p1','War Hammer +1','1d6',1);
  WP('spear_p1','Spear +1','1d8',1);
  WP('halberd_p1','Halberd +1','1d10',1);
  WP('two_hand_sword_p1','Two-Handed Sword +1','1d10',1,{hands:2,wt:'h'});
  WP('staff_p1','Staff +1','1d6',1,{hands:2,wt:'l'});
  WP('long_sword_silver','Silver Long Sword','1d8',0,{silver:true,pr:60});
  WP('mace_silver','Silver Mace','1d6',0,{silver:true,pr:45});
  WP('dagger_silver','Silver Dagger','1d4',0,{silver:true,pr:25});
  WP('sword_flame','Flame Tongue Longsword','1d8',1,{flame:true,pr:900});
  WP('axe_giant','Axe of Giant Slaying','1d8',1,{slay:'giant',pr:1200});
  WP('sword_undead','Sword of Undead Slaying','1d8',1,{slay:'undead',pr:1400});
  WP('mace_undead','Mace of Disruption','1d6',1,{disrupt:true,pr:1600});
  WP('sword_vorpal','Vorpal Longsword','1d8',2,{vorpal:true,pr:3000});
  WP('bow_long_p1','Long Bow +1',null,1,{t:'r',dmg:'1d8',hands:2,rng:6,rate:[3,3,2],wt:'h',strReq:12});
  WP('crossbow_p1','Crossbow +1',null,1,{t:'r',dmg:'1d8',hands:2,rng:6,rate:[1,1,1],wt:'h'});
  WP('sling_p1','Sling +1',null,1,{t:'r',dmg:'1d4',hands:1,rng:2,rate:[3,2,1],wt:'l'});

  /* enchanted armor */
  IT('chain_p1',{n:'Chain Mail +1',t:'a',ac:5,plus:1,wt:'m',pr:225,magic:true});
  IT('chain_p2',{n:'Chain Mail +2',t:'a',ac:5,plus:2,wt:'m',pr:375,magic:true});
  IT('plate_p1',{n:'Plate Mail +1',t:'a',ac:3,plus:1,wt:'h',pr:500,magic:true});
  IT('plate_p2',{n:'Plate Mail +2',t:'a',ac:3,plus:2,wt:'h',pr:700,magic:true});
  IT('leather_p1',{n:'Leather Armor +1',t:'a',ac:8,plus:1,wt:'l',pr:80,magic:true});
  IT('studded_p1',{n:'Studded Leather +1',t:'a',ac:7,plus:1,wt:'m',pr:105,magic:true});
  IT('shield_p1',{n:'Shield +1',t:'s',plus:2,wt:'m',pr:60,magic:true});
  IT('shield_p2',{n:'Shield +2',t:'s',plus:3,wt:'m',pr:120,magic:true});
  IT('shield_silver',{n:'Silver Shield',t:'s',plus:1,wt:'m',pr:80,silver:true});
  IT('ring_mail_p1',{n:'Ring Mail +1',t:'a',ac:7,plus:1,wt:'m',pr:105,magic:true});
  IT('splint_p1',{n:'Splint Mail +1',t:'a',ac:4,plus:1,wt:'h',pr:275,magic:true});

  /* ---- consumables / devices ---- */
  IT('potion_heal',{n:'Potion of Healing',t:'p',heal:'2d8+2',pr:50});
  IT('potion_extra',{n:'Potion of Extra Healing',t:'p',heal:'4d8+4',pr:150});
  IT('potion_full',{n:'Potion of Full Healing',t:'p',heal:'8d8+8',pr:400});
  IT('potion_super',{n:'Potion of Super Healing',t:'p',heal:'10d10+20',pr:800});
  IT('potion_antivenom',{n:'Antivenom',t:'p',antivenom:true,pr:40});
  IT('potion_poison',{n:'Potion of Poison',t:'p',poison:true,pr:10});
  IT('potion_sleep',{n:'Potion of Sleep',t:'p',sleep:'2d6',pr:60});
  IT('potion_gain',{n:'Potion of Gain Strength',t:'p',gainStr:true,pr:120});
  IT('potion_might',{n:'Potion of Cloud Giant Strength',t:'p',strSet:23,pr:400});
  IT('potion_fire',{n:'Potion of Fire Resistance',t:'p',resistTemp:'fire',uses:1,pr:90});
  IT('potion_cold',{n:'Potion of Cold Resistance',t:'p',resistTemp:'cold',uses:1,pr:90});
  IT('potion_clair',{n:'Potion of Clairvoyance',t:'p',clair:true,pr:100});
  IT('potion_luck',{n:'Potion of Luck',t:'p',luck:true,pr:150});
  IT('potion_heroism',{n:'Potion of Heroism',t:'p',heroism:true,pr:200});
  IT('potion_invis',{n:'Potion of Invisibility',t:'p',invis:true,uses:1,pr:300});
  IT('potion_polymorph',{n:'Potion of Polymorph',t:'p',polymorph:true,pr:200});
  IT('potion_speed',{n:'Potion of Speed',t:'p',speed:true,uses:1,pr:250});
  IT('potion_sustenance',{n:'Potion of Sustenance',t:'p',sustenance:true,pr:100});
  IT('oil_ethereal',{n:'Oil of Etherealness',t:'p',ethereal:true,pr:500});
  IT('oil_sharp',{n:'Oil of Sharpness',t:'p',sharp:true,pr:300});
  IT('keoghtom_oil',{n:"Keoghtom's Ointment",t:'p',keoghtom:true,pr:150});

  // devices: cast listed power(s) at own level; multi-power picks one
  function DV(id,n,powers,charges,pr){ IT(id,{n:n,t:'d',powers:powers,charges:charges,pr:pr||200,wt:'m'}); }
  DV('wand_magic_missile','Wand of Magic Missile',['magic_missile'],8,500);
  DV('wand_fire','Wand of Fire',['fireball'],6,900);
  DV('wand_lightning','Wand of Lightning',['lightning_bolt'],6,900);
  DV('wand_healing','Wand of Healing',['cure_light_wounds'],8,400);
  DV('wand_sleep','Wand of Sleep',['sleep'],6,300);
  DV('wand_web','Wand of Web',['web'],6,350);
  DV('wand_polymorph','Wand of Polymorph',['polymorph'],3,800);
  DV('wand_striking','Wand of Striking',[],8,350);
  DV('wand_fear','Wand of Fear',['fear'],5,600);
  DV('wand_slow','Wand of Slow',['slow'],5,600);
  DV('wand_haste','Wand of Haste',['haste'],5,600);
  DV('wand_invis','Wand of Invisibility',['invisibility'],5,700);
  DV('wand_wonder','Wand of Wonder',['magic_missile','fireball','lightning_bolt','sleep','web','invisibility'],5,1200);
  DV('rod_lordly','Rod of Lordly Might',['fireball','lightning_bolt','cone_of_cold'],5,2500);
  DV('rod_paralysis','Rod of Paralysis',['hold_person'],6,1200);
  DV('rod_negation','Rod of Negation',['dispel_magic'],5,1500);
  DV('rod_striking','Rod of Striking',[],10,400);
  DV('rod_resurrection','Rod of Resurrection',['raise_dead'],1,5000);
  DV('staff_power','Staff of Power',['magic_missile','fireball','lightning_bolt','cure_serious_wounds','raise_dead'],20,6000);
  DV('staff_fire','Staff of Fire',['fireball','wall_of_fire'],15,3000);
  DV('staff_power_arcane','Staff of the Arcane',[],0,2000); // handled as spellbook-like
  DV('orb_aggravate','Orb of Dragonkind',[],3,4000);
  DV('helm_command','Helm of Commanding Water Weirds',[],5,1500);
  DV('helm_horror','Helm of Horrors',[],3,2000);

  // spell scrolls resolve dynamically: scroll:<spellId>
  // ability books (t:'k') grant +1 ability up to 18
  ['str','dex','con','int','wis','cha'].forEach(function(a){
    IT('book_'+a,{n:'Tome of '+({str:'Strength',dex:'Dexterity',con:'Constitution',int:'Intelligence',wis:'Wisdom',cha:'Charisma'}[a]),t:'k',ability:a,pr:1500});
  });

  /* ---- valuables ---- */
  IT('gem_10',{n:'10 gp Gem',t:'v',worth:10});
  IT('gem_50',{n:'50 gp Gem',t:'v',worth:50});
  IT('gem_100',{n:'100 gp Gem',t:'v',worth:100});
  IT('gem_500',{n:'500 gp Gem',t:'v',worth:500});
  IT('gem_1000',{n:'1000 gp Gem',t:'v',worth:1000});
  IT('jewel_250',{n:'Jewelry',t:'v',worth:250});
  IT('jewel_750',{n:'Fine Jewelry',t:'v',worth:750});
  IT('idol_500',{n:'Idol',t:'v',worth:500});
  IT('art_1000',{n:'Ornate Statuette',t:'v',worth:1000});
  IT('coins_pouch',{n:'Purse of Coin',t:'v',worth:0,pouch:true});

  /* ---- misc ---- */
  IT('torch',{n:'Torch',t:'m',pr:0.1,wt:'l',stack:true,light:true});
  IT('rope_50',{n:'Rope, 50 ft',t:'m',pr:1,wt:'m'});
  IT('iron_spikes',{n:'Iron Spikes',t:'m',pr:0.1,wt:'l',stack:true});
  IT('mirror',{n:'Mirror',t:'m',pr:10,wt:'l'});
  IT('holy_symbol',{n:'Holy Symbol',t:'m',pr:25,wt:'l',needFor:['C','P']});
  IT('spellbook',{n:'Spellbook',t:'m',pr:15,wt:'l',needFor:['M']});
  IT(' thieves_tools',{n:"Thieves' Tools",t:'m',pr:25,wt:'l'});

  /* ---- quest items ---- */
  IT('cellar_key',{n:'Brass Cellar Key',t:'q',pr:0});
  IT('widow_ring',{n:"Widow Marrow's Ring",t:'q',pr:0,ringFx:{acBonus:1}});
  IT('dawn_reliquary',{n:'Dawn Reliquary',t:'q',pr:0});
  IT('ogre_key',{n:"Ogre's Iron Key",t:'q',pr:0});
  IT('iron_king_seal',{n:"Iron King's Seal",t:'q',pr:0});
  IT('iron_king_blade',{n:'Blade of the Iron King',t:'q',pr:0,dmg:'1d10',t2:'w',magic:true,drain:true});
  IT('foreman_tally',{n:"Foreman's Tally Book",t:'q',pr:0});
  IT('patrol_badge',{n:'Patrol Badge',t:'q',pr:0,stack:true});
  IT('gnashrot_head',{n:"Gnashrot's Head",t:'q',pr:0});
  IT('witch_crown',{n:"Witch-Queen's Crown",t:'q',pr:0});
  IT('tamsin',{n:"Tamsin's Hair Ribbon",t:'q',pr:0});
  IT('tower_lantern',{n:'Bloodmane Tower Lantern',t:'q',pr:0});

  /* ---------- item lookup ---------- */
  function item(id){
    if(!id) return null;
    if(typeof id==='object') return id;
    id=String(id);
    if(ITEMS[id]) return ITEMS[id];
    if(id.indexOf('scroll:')===0){
      var sp=id.slice(7); var s=SPELLS[sp];
      if(s) return {id:id,n:'Scroll of '+s.name,t:'x',spell:sp,pr:Math.max(10,s.l*25),magic:true};
      return null;
    }
    // device#charges: "wand_fire#3"
    var h=id.indexOf('#');
    if(h>0){
      var base=id.slice(0,h), ch=+id.slice(h+1);
      if(ITEMS[base] && ITEMS[base].t==='d'){
        var d=Object.assign({},ITEMS[base]); d.id=id; d.charges=ch; return d;
      }
    }
    return null;
  }
  function isEquipable(it){ return it && ['w','r','a','s','g'].indexOf(it.t)>=0; }
  function slotFor(it){
    if(!it) return null;
    if(it.t==='w') return 'melee';
    if(it.t==='r') return 'missile';
    if(it.t==='a') return 'armor';
    if(it.t==='s') return 'shield';
    if(it.t==='g') return it.slot||'ring1';
    return null;
  }
  function classCanUse(c,it){
    if(!it) return false;
    if(it.t==='x'){ var s=SPELLS[it.spell]; if(!s) return false; if(c.cls==='M') return s.c==='M'; if(c.cls==='C') return s.c==='C'; if(c.cls==='P') return s.c==='C'&&paladinSpell(s); return false; }
    if(it.t==='k') return c.cls==='M';
    var allow = it.cls||it.needFor;
    if(allow && allow!=='all'){
      var ok = allow.indexOf(c.cls)>=0 || (c.cls==='T'&&allow.indexOf('T')>=0);
      // thieves can use most mundane gear
      if(c.cls==='T' && !it.magic) ok=true;
      if(!ok && c.cls==='M' && (it.t==='a'||it.t==='s')) ok=false;
      if(!ok) return false;
    }
    if(c.cls==='M' && (it.t==='a'||it.t==='s') && !it.magic) return false;
    if(c.cls==='M' && it.t==='w' && !/dagger|staff|dart/.test(it.id) && it.t!=='r') return false;
    return true;
  }
  function paladinSpell(s){ return s.pal===true || s.l<=4 && ['cure_light_wounds','bless','protection_from_evil','command','cause_light_wounds','magical_stone','remove_paralysis','resist_fire_cold','neutralize_poison','free_action','cure_serious_wounds','cure_critical_wounds','flame_strike','slay_living','dispel_evil','heal'].indexOf(s.id)>=0; }

  /* ---------- SHOPS ---------- */
  // stock entries: item id, [id,qty?], or 'gems'/'scrolls:l1' etc; function(lvl) for band shops
  var SHOPS = {
    shop_village:{name:"Hesk's General Goods", kind:'general', stock:['leather','studded','chain','leather_p1','studded_p1','shield_wood','shield_steel','short_sword','long_sword','mace','battle_axe','spear','short_bow','long_bow','crossbow','dagger','sling','staff','potion_heal','potion_antivenom','scroll:cure_light_wounds','scroll:magic_missile','gem_10','gem_50','holy_symbol','spellbook',"thieves_tools".trim(),'rope_50','torch'], buyback:0.5},
    shop_armory:{name:'Ironhand Outfitters', kind:'armory', stock:function(l){ return armoryStock(l); }},
    shop_apoth:{name:'Gilded Mortar', kind:'apoth', stock:function(l){ return apothStock(l); }},
    shop_general:{name:'Town Provisioner', kind:'general', stock:function(l){ return generalStock(l); }},
    shop_forge:{name:"Dunmore's Forge", kind:'armory', stock:function(l){ return armoryStock(l).concat(['silver_note']); }},
    inn:{name:'Inn',kind:'inn'}, tavern:{name:'Tavern',kind:'tavern'}, shrine:{name:'Shrine',kind:'temple'},
    hall:{name:'Adventurers\' Hall',kind:'hall'}, train:{name:'Training Hall',kind:'train'}, yard:{name:'Brask\'s Yard',kind:'train'}
  };
  function bandFor(lvl){ return Math.max(1,Math.min(5,Math.ceil((lvl||1)/4))); }
  function armoryStock(lvl){
    var t=bandFor(lvl), out=['leather','studded','ring_mail','chain','scale','splint','plate','shield_wood','shield_steel','shield_tower',
      'dagger','short_sword','long_sword','broad_sword','two_hand_sword','mace','morning_star','flail','battle_axe','war_hammer','halberd','spear','pike','quarterstaff','staff',
      'sling','short_bow','long_bow','crossbow'];
    var magic=[['leather_p1','studded_p1','chain_p1','ring_mail_p1','splint_p1','plate_p1','shield_p1','shield_p2','shield_silver',
      'long_sword_p1','long_sword_p2','short_sword_p1','dagger_p1','mace_p1','morning_star_p1','battle_axe_p1','battle_axe_p2','war_hammer_p1','spear_p1','halberd_p1','two_hand_sword_p1','staff_p1','bow_long_p1','crossbow_p1','sling_p1',
      'long_sword_silver','mace_silver','dagger_silver','sword_flame','axe_giant','sword_undead','mace_undead']];
    // sell through tier t-1 of treasure table; approximate by index slices
    var all=magic[0];
    var upto = Math.min(all.length, 8 + t*6);
    return out.concat(all.slice(0,upto));
  }
  function apothStock(lvl){
    var t=bandFor(lvl);
    var out=['potion_heal','potion_extra','potion_antivenom','potion_poison','potion_sleep','oil_sharp','keoghtom_oil','potion_gain','potion_fire','potion_cold','potion_clair','potion_luck'];
    if(t>=2) out=out.concat(['potion_full','potion_super','potion_might','potion_invis','potion_speed','potion_heroism','potion_sustenance','oil_ethereal','potion_polymorph']);
    // scroll top levels by band: bands sell scrolls of spell levels ~1,3,5,7,9 across bands
    var tops={1:[1,2],2:[1,2,3],3:[3,4,5],4:[5,6,7],5:[7,8,9]}[t]||[1,2];
    Object.keys(SPELLS).forEach(function(id){ var s=SPELLS[id]; if(s.c==='M'&&tops.indexOf(s.l)>=0 && !s.explore) out.push('scroll:'+id); });
    // some devices
    if(t>=2) out=out.concat(['wand_magic_missile','wand_healing','wand_sleep','wand_fire','wand_lightning','wand_striking']);
    if(t>=3) out=out.concat(['wand_web','wand_fear','wand_slow','wand_haste','wand_invis','wand_polymorph']);
    if(t>=4) out=out.concat(['wand_wonder','rod_lordly','rod_paralysis','rod_negation','rod_striking','staff_power']);
    if(t>=5) out=out.concat(['rod_resurrection','staff_fire','orb_aggravate']);
    return out;
  }
  function generalStock(lvl){
    return ['torch','rope_50','iron_spikes','mirror','holy_symbol','spellbook',"thieves_tools",'gem_10','gem_50','gem_100','gem_500','gem_1000','jewel_250','jewel_750','idol_500','art_1000','potion_heal','potion_antivenom','scroll:cure_light_wounds','scroll:magic_missile','book_str','book_dex','book_con','book_int','book_wis','book_cha'];
  }

  /* ================= SPELLS ================= */
  // c:'M' wizard, 'C' cleric/priest; tgt: enemy|ally|self|party|area|cone|line|explore
  var SPELLS = {};
  function SP(id,name,c,l,tgt,range,desc,extra){ SPELLS[id]={id:id,name:name,c:c,l:l,tgt:tgt,range:range,desc:desc}; if(extra) Object.assign(SPELLS[id],extra); return SPELLS[id]; }
  // ---- wizard ----
  SP('magic_missile','Magic Missile','M',1,'enemy',6,'2-5 darts of 1d4+1 damage, automatic hit.',{auto:true,dice:'1d4+1'});
  SP('sleep','Sleep','M',1,'enemy',6,'Puts HD-worth of creatures to sleep, weakest first.',{hd:'2d4',status:'asleep'});
  SP('burning_hands','Burning Hands','M',1,'cone',1,'Cone of fire, 1d6 per level.',{dice:'1d6',perLvl:true});
  SP('armor','Armor','M',1,'self',0,'Sets AC to 6 until 8+level damage is taken.',{armorAc:6});
  SP('shield','Shield','M',1,'self',0,'Negates magic missile for 5 rounds.',{shield:true});
  SP('color_spray','Color Spray','M',1,'cone',1,'Cone; low-HD foes blinded or frozen.',{status:'blind',hd:'1d10'});
  SP('spook','Spook','M',1,'enemy',6,'1d4+level damage, save for half.',{dice:'1d4',perLvl:true,saveHalf:true});
  SP('stinking_cloud','Stinking Cloud','M',2,'area',6,'Noxious cloud; repeated saves, victims stagger.',{cloud:'stink',save:'spell',dur:6});
  SP('mirror_image','Mirror Image','M',2,'self',0,'Creates 1d4 mirror images that intercept attacks.',{images:true});
  SP('strength','Strength','M',2,'ally',6,'+1d4 to STR for 1 hour per level.',{tempStr:true,durPerLvl:true});
  SP('knock','Knock','M',2,'explore',1,'Opens a stuck or locked door.',{explore:true});
  SP('web','Web','M',2,'area',6,'Entangles creatures in an area.',{status:'webbed',area:true});
  SP('acid_arrow','Acid Arrow','M',2,'enemy',6,'Arrow of acid, 2d4 damage + ongoing.',{dice:'2d4',acid:true});
  SP('invisibility','Invisibility','M',2,'ally',6,'Target invisible until it attacks or is dispelled.',{status:'invis'});
  SP('blindness','Blindness','M',2,'enemy',6,'Blinds target for 1d4+1 rounds.',{status:'blind',dur:'1d4+1'});
  SP('scare','Scare','M',2,'enemy',6,'Foes flee in fear.',{status:'fear'});
  SP('fireball','Fireball','M',3,'area',12,'Explosion radius ~2.3 squares, 10d6 fire, save half, hits allies too.',{dice:'10d6',radius:2.3,saveHalf:true,elem:'fire'});
  SP('lightning_bolt','Lightning Bolt','M',3,'line',12,'Bolt travels in a line until obstructed, 6d6.',{dice:'6d6',line:true,elem:'lightning'});
  SP('haste','Haste','M',3,'ally',6,'Doubles movement and attacks.',{status:'haste'});
  SP('hold_person','Hold Person','M',3,'enemy',6,'Paralyzes humanoids; break with damage.',{status:'held',save:'spell'});
  SP('slow','Slow','M',3,'enemy',6,'Halves movement and attacks; can undo haste.',{status:'slow'});
  SP('dispel_magic','Dispel Magic','M',3,'enemy',6,'Dispels magical effects in an area.',{dispel:true});
  SP('vampiric_touch','Vampiric Touch','M',3,'enemy',1,'Drain 1d6 HP/level, heal self.',{dice:'1d6',perLvl:true,drain:true});
  SP('ice_storm','Ice Storm','M',4,'area',8,'Hail of ice, 2d8 cold, save half.',{dice:'2d8',radius:1.5,saveHalf:true,elem:'cold'});
  SP('stoneskin','Stoneskin','M',4,'ally',6,'Negates a limited number of blows.',{stoneskin:true,count:'1d8'});
  SP('fear','Fear','M',4,'enemy',6,'Area fear; foes flee.',{status:'fear',area:true});
  SP('cone_of_cold','Cone Of Cold','M',5,'cone',8,'Cone of cold, 10d8, save half.',{dice:'10d8',saveHalf:true,elem:'cold'});
  SP('hold_monster','Hold Monster','M',5,'enemy',6,'Paralyzes any creature.',{status:'held',save:'spell'});
  SP('cloudkill','Cloudkill','M',5,'area',8,'Deadly green cloud, 1d10 per round.',{cloud:'kill',dice:'1d10',save:'spell'});
  SP('chain_lightning','Chain Lightning','M',6,'enemy',8,'Lightning arcs between targets, 6d6.',{dice:'6d6',chain:true,elem:'lightning'});
  SP('disintegrate','Disintegrate','M',6,'enemy',8,'Disintegrates one creature unless it saves.',{save:'spell',autoKill:true});
  SP('flesh_to_stone','Flesh to Stone','M',6,'enemy',6,'Petrifies target.',{status:'petrified',save:'petrification'});
  SP('death_spell','Death Spell','M',6,'enemy',8,'Kills creatures with ≤20 HP unless save.',{autoKill:true,hpMax:20,save:'spell'});
  SP('delayed_blast_fireball','Delayed Blast Fireball','M',7,'area',12,'Delayed explosion, 20d6 fire.',{dice:'20d6',radius:2.5,saveHalf:true,elem:'fire',delay:true});
  SP('finger_of_death','Finger Of Death','M',7,'enemy',8,'Instant death unless save; half damage on save.',{save:'spell',halfOnSave:true});
  SP('power_word_stun','Power Word Stun','M',7,'enemy',8,'Stuns creatures with ≤30 HP.',{hpMax:30,status:'stunned'});
  SP('incendiary_cloud','Incendiary Cloud','M',8,'area',10,'Fire cloud, 10d6 per round.',{cloud:'fire',dice:'10d6'});
  SP('power_word_blind','Power Word Blind','M',8,'enemy',8,'Blinds creatures with ≤30 HP.',{hpMax:30,status:'blind'});
  SP('meteor_swarm','Meteor Swarm','M',9,'area',12,'Four meteors, 20d6 fire each.',{dice:'20d6',radius:2.3,saveHalf:true,elem:'fire',multi:4});
  SP('power_word_kill','Power Word Kill','M',9,'enemy',8,'Kills creatures with ≤50 HP.',{hpMax:50,autoKill:true});
  SP('polymorph','Polymorph','M',8,'ally',6,'Transforms target into another creature.',{polymorph:true});
  // ---- priest ----
  SP('cure_light_wounds','Cure Light Wounds','C',1,'ally',1,'Restores 1d8 HP.',{heal:'1d8'});
  SP('bless','Bless','C',1,'party',6,'Party gains +1 to hit for 6 rounds.',{buff:'bless'});
  SP('protection_from_evil','Protection From Evil','C',1,'ally',6,'Ward vs evil for 6 rounds.',{buff:'protEvil'});
  SP('command','Command','C',1,'enemy',6,'Command foe to flee or stay.',{status:'command'});
  SP('cause_light_wounds','Cause Light Wounds','C',1,'enemy',6,'Deals 1d8 damage.',{dice:'1d8'});
  SP('magical_stone','Magical Stone','C',1,'enemy',6,'Hurls a stone, 1d4+level damage.',{dice:'1d4',perLvl:true});
  SP('hold_person_p','Hold Person','C',2,'enemy',6,'Paralyzes humanoids.',{status:'held',save:'spell'});
  SP('aid','Aid','C',2,'party',6,'Party gains +1 HP and +1 to hit for 6 rounds.',{buff:'aid'});
  SP('slow_poison','Slow Poison','C',2,'ally',1,'Stops poison progression.',{curePoison:true});
  SP('silence','Silence','C',2,'area',8,'Silences spellcasters in area.',{silence:true,area:true});
  SP('resist_fire_cold','Resist Fire/Cold','C',2,'ally',6,'Resists fire and cold for 6 rounds.',{buff:'resistFC'});
  SP('prayer','Prayer','C',3,'party',6,'Party +1 hit/dmg, foes -1, 3 rounds.',{buff:'prayer'});
  SP('dispel_magic_p','Dispel Magic','C',3,'enemy',6,'Dispels magic in area.',{dispel:true});
  SP('remove_paralysis','Remove Paralysis','C',3,'ally',1,'Removes paralysis/hold.',{cureStatus:['held','stunned','petrified']});
  SP('magical_vestment','Magical Vestment','C',3,'ally',6,'+2 effective armor class bonus.',{buff:'vestment'});
  SP('cause_blindness','Cause Blindness','C',3,'enemy',6,'Blinds target.',{status:'blind',save:'spell'});
  SP('cure_blindness','Cure Blindness','C',3,'ally',1,'Cures blindness.',{cureStatus:['blind']});
  SP('cure_serious_wounds','Cure Serious Wounds','C',4,'ally',1,'Restores 2d8+1 HP.',{heal:'2d8+1'});
  SP('neutralize_poison','Neutralize Poison','C',4,'ally',1,'Cures poison.',{curePoison:true});
  SP('cause_serious_wounds','Cause Serious Wounds','C',4,'enemy',6,'Deals 2d8+1 damage.',{dice:'2d8+1'});
  SP('free_action','Free Action','C',4,'ally',6,'Immune to hold/paralysis/web for 6 rounds.',{buff:'freeAction'});
  SP('protection_evil_10','Protection From Evil 10 Radius','C',4,'party',10,'Party-wide ward vs evil.',{buff:'protEvil'});
  SP('cure_critical_wounds','Cure Critical Wounds','C',5,'ally',1,'Restores 3d8+3 HP.',{heal:'3d8+3'});
  SP('flame_strike','Flame Strike','C',5,'area',8,'Half divine half fire: 6d6+6 fire in area.',{dice:'6d6+6',radius:1.5,saveHalf:true,elem:'fire'});
  SP('cause_critical_wounds','Cause Critical Wounds','C',5,'enemy',6,'Deals 3d8+3 damage.',{dice:'3d8+3'});
  SP('slay_living','Slay Living','C',5,'enemy',6,'Kills or cripples living creatures.',{autoKill:true,hpMax:8,save:'spell'});
  SP('dispel_evil','Dispel Evil','C',5,'enemy',6,'Damages/turns evil creatures.',{turnsEvil:true});
  SP('raise_dead','Raise Dead','C',5,'ally',1,'Raises dead companion at 1 HP, -1 CON.',{raise:true,explore:true});
  SP('heal','Heal','C',6,'ally',1,'Restores all but 1d4 missing HP; cures afflictions.',{healFull:true});
  SP('blade_barrier','Blade Barrier','C',6,'party',6,'Wall of blades; 6d6 to foes passing.',{buff:'bladeBarrier'});
  SP('harm','Harm','C',6,'enemy',6,'Deals 10d6 damage.',{dice:'10d6'});
  SP('holy_word','Holy Word','C',7,'enemy',8,'Powerful word; kills/blinds/deafs by HD.',{powerWord:true});
  SP('destruction','Destruction','C',7,'enemy',8,'Deals 25d6 damage.',{dice:'25d6'});
  SP('resurrection','Resurrection','C',7,'ally',1,'Fully restores even a lost companion.',{resurrect:true,explore:true});
  // paladin restricted subset flagged pal
  ['cure_light_wounds','bless','protection_from_evil','command','cause_light_wounds','magical_stone','remove_paralysis','resist_fire_cold','neutralize_poison','free_action','cure_serious_wounds','cure_critical_wounds','flame_strike','slay_living','dispel_evil','heal'].forEach(function(id){ if(SPELLS[id]) SPELLS[id].pal=true; });

  /* ================= MONSTERS (saga bestiary) ================= */
  var MONSTERS = {};
  function MO(id,name,hd,ac,mv,thac0,atk,xp,gold,tags,extra){
    var m={id:id,name:name,hd:hd,ac:ac,mv:mv,thac0:thac0,atk:atk||['1d4'],xp:xp||10,gold:gold||'1d6',tags:tags||['beast'],size:'M'};
    if(extra) Object.assign(m,extra); MONSTERS[id]=m; return m;
  }
  // vermin & beasts
  MO('rat','Giant Rat','0.5',7,12,19,['1d3'],4,'1d4',['beast','vermin']);
  MO('giant_rat','Giant Rat','1',7,12,18,['1d4'],5,'1d4',['beast','vermin']);
  MO('centipede','Giant Centipede','1',8,9,18,['1d4'],6,'1d4',['insect','vermin']);
  MO('beetle','Giant Beetle','1',3,6,19,['1d6'],5,'1d4',['insect']);
  MO('spider','Giant Spider','2',6,12,17,['1d6','1d4poison'],15,'1d6',['arachnid','poison']);
  MO('wolf','Wolf','2',6,12,18,['1d6'],12,'1d6',['beast']);
  MO('worg','Worg','3',5,12,17,['1d8'],20,'1d6',['beast']);
  MO('dire_wolf','Dire Wolf','4',5,12,16,['1d8','1d6'],30,'1d6',['beast']);
  MO('boar','Boar','3',4,12,17,['1d8'],18,'1d6',['beast']);
  MO('bear','Bear','4',3,12,16,['1d8'],35,'1d6',['beast']);
  MO('owlbear','Owlbear','5',4,12,16,['2d6'],60,'2d6',['beast']);
  MO('rhino','Rhinoceros','5',2,12,16,['2d6'],60,'2d6',['beast']);
  MO('bat','Giant Bat','1',7,18,18,['1d4'],5,'1d4',['beast']);
  MO('hawk','Giant Hawk','2',7,18,17,['1d4'],10,'1d6',['beast','bird']);
  // humanoids
  MO('kobold','Kobold','1',7,12,18,['1d4'],7,'2d6',['humanoid','kobold']);
  MO('kobold_archer','Kobold Archer','1',7,12,18,['1d6'],9,'2d6',['humanoid','kobold'],{ranged:'1d6'});
  MO('goblin','Goblin','1',6,9,18,['1d6'],8,'2d6',['humanoid','goblin']);
  MO('goblin_archer','Goblin Archer','1',6,9,18,['1d6'],10,'2d6',['humanoid','goblin'],{ranged:'1d6'});
  MO('hobgoblin','Hobgoblin','1',5,12,17,['1d8'],15,'3d6',['humanoid','goblin']);
  MO('orc','Orc','1',6,9,18,['1d8'],12,'3d6',['humanoid','orc']);
  MO('gnoll','Gnoll','2',6,12,18,['1d8'],18,'3d6',['humanoid','gnoll']);
  MO('bandit','Bandit','1',7,12,19,['1d6'],8,'2d4',['humanoid','bandit']);
  MO('thug','Thug','2',6,12,18,['1d8'],18,'3d6',['humanoid','bandit']);
  MO('cult_fanatic','Cult Fanatic','2',7,12,18,['1d8'],25,'3d6',['humanoid','cult']);
  MO('cult_acolyte','Cult Acolyte','1',7,12,19,['1d6'],10,'2d6',['humanoid','cult'],{caster:1,list:'clerevil'});
  MO('cult_magus','Cult Magus','3',5,12,16,['1d4'],40,'3d6',['humanoid','cult'],{caster:3,list:'mage'});
  MO('berserker','Berserker','3',4,12,17,['2d4'],30,'3d6',['humanoid','bandit']);
  MO('guard','Guard','1',7,12,18,['1d8'],10,'3d6',['humanoid']);
  MO('noble','Noble','2',6,12,17,['1d4'],30,'5d6',['humanoid']);
  MO('assassin','Assassin','4',2,15,16,['1d4','1d4'],45,'4d6',['humanoid','bandit'],{backstab:true});
  MO('drow','Drow','3',2,12,16,['1d8'],40,'4d6',['humanoid','elf'],{ranged:'1d8'});
  // undead
  MO('skeleton','Skeleton','1',7,12,18,['1d6+1'],6,'2d6',['undead','skeleton']);
  MO('zombie','Zombie','2',8,6,18,['1d8'],10,'2d6',['undead','zombie'],{slow:true});
  MO('ghoul','Ghoul','2',6,12,18,['1d4','paralysis'],20,'3d6',['undead','ghoul'],{paralysis:true});
  MO('ghast','Ghast','4',4,12,16,['1d8','1d6paralysis'],45,'4d6',['undead','ghoul'],{paralysis:true,stench:true});
  MO('wight','Wight','4',4,12,16,['1d6','1d4drain'],50,'4d6',['undead','wight'],{drain:true});
  MO('wraith','Wraith','5',4,12,15,['1d6','1d4drain'],75,'5d6',['undead','wraith'],{drain:true,incorporeal:true});
  MO('vampire','Vampire','7',1,15,13,['1d10','1d4drain'],200,'10d6',['undead','vampire'],{drain:true,regen:true,charm:true});
  MO('specter','Specter','5',3,15,15,['1d8'],70,'5d6',['undead','specter'],{incorporeal:true});
  MO('mummy','Mummy','6',3,6,15,['1d12'],120,'6d6',['undead','mummy'],{slow:true,paralysis:true});
  MO('lich','Lich','8',0,12,12,['1d8','spells'],400,'20d6',['undead','lich'],{caster:8,list:'mage',legendary:true});
  MO('shadow','Shadow','3',8,12,17,['1d4'],30,'3d6',['undead','shadow'],{drain:true});
  // specials
  MO('gargoyle','Gargoyle','4',4,9,16,['2d4'],55,'4d6',['construct','stone'],{flying:false});
  MO('hell_hound','Hell Hound','5',5,12,16,['1d8fire','1d8fire'],80,'5d6',['fiend','fire'],{elem:['fire'],breath:'fire'});
  MO('troll','Troll','6',4,12,15,['2d6'],120,'6d6',['giant','troll'],{regen:true,weakness:'fire'});
  MO('hill_giant','Hill Giant','7',4,12,14,['2d8'],150,'7d6',['giant'],{throw:'2d6'});
  MO('ogre','Ogre','5',5,9,16,['1d10'],80,'5d6',['giant','ogre'],{throw:'1d8'});
  MO('bugbear','Bugbear','3',5,12,17,['2d4'],40,'4d6',['humanoid','goblin']);
  MO('harpy','Harpy','3',7,12,17,['1d6','1d4'],35,'3d6',['beast','harpy'],{lure:true});
  MO('wyvern','Wyvern','7',3,15,14,['2d8','1d6poison'],200,'8d6',['dragon','wyvern'],{poison:true,air:true});
  MO('young_dragon','Young Black Dragon','8',2,12,13,['2d8fire','1d8'],350,'10d6',['dragon','fire'],{elem:['fire'],breath:'fire',air:false});
  MO('black_dragon','Adult Black Dragon','10',2,12,11,['3d8fire','2d6'],900,'20d6',['dragon','fire'],{elem:['fire'],breath:'fire'});
  MO('elemental_fire','Fire Elemental','7',2,12,14,['2d8fire'],200,'8d6',['elemental','fire'],{elem:['fire'],immune:['fire'],noCold:true});
  MO('demon','Demon','6',5,12,15,['2d8'],300,'10d6',['fiend','demon'],{mr:true});
  MO('devil','Devil','7',2,12,14,['2d8'],350,'12d6',['fiend','devil'],{mr:true});
  MO('dryad','Dryad','2',7,12,17,['1d4'],30,'3d6',['plant','dryad'],{charm:true});
  MO('unicorn','Unicorn','4',3,18,16,['1d8'],80,'4d6',['beast','unicorn'],{holy:true});
  MO('pegasus','Pegasus','4',5,18,16,['1d6','1d4'],60,'4d6',['beast','pegasus'],{holy:true});
  MO('phoenix','Phoenix','8',2,18,12,['2d6fire','1d8'],500,'10d6',['elemental','fire'],{elem:['fire'],rebirth:true});
  MO('basilisk','Basilisk','6',3,6,15,['2d6','petrify'],300,'8d6',['beast','basilisk'],{gaze:'petrify'});
  MO('medusa','Medusa','7',2,12,14,['1d6','gaze'],400,'10d6',['monstrosity','medusa'],{gaze:'petrify',caster:7,list:'mage'});
  MO('minotaur','Minotaur','5',4,12,16,['2d4','charge'],120,'6d6',['monstrosity','minotaur']);
  MO('manticore','Manticore','7',2,12,14,['1d6','2d6spike'],250,'8d6',['monstrosity','manticore'],{ranged:'2d6'});
  MO('rust_monster','Rust Monster','3',2,6,17,['1d4rust'],60,'4d6',['construct','rust'],{rust:true});
  MO('purple_worm','Purple Worm','8',4,6,13,['3d6'],400,'12d6',['worm','purple'],{tunnel:true});
  MO('roper','Roper','5',7,3,16,['1d6','1d4'],80,'5d6',['monstrosity','roper'],{grapple:true});
  MO('remorhaz','Remorhaz','6',3,9,15,['2d8'],150,'6d6',['beast','remorhaz'],{cold:true});
  MO('bulette','Bulette','7',3,9,14,['3d8'],300,'8d6',['beast','bulette'],{tunnel:true});
  MO('ankheg','Ankheg','4',3,9,16,['2d6'],80,'5d6',['insect','ankheg'],{poison:true});
  MO('displacer_beast','Displacer Beast','4',3,15,15,['1d8'],70,'5d6',['beast','displacer'],{displace:true});
  MO('owlbear_matriarch','Owlbear Matriarch','6',2,12,14,['2d8','1d8'],140,'6d6',['beast','owlbear']);
  MO('banshee','Banshee','7',4,15,13,['1d6','wail'],350,'8d6',['undead','banshee'],{wail:true,drain:true});
  MO('nightmare','Nightmare','5',4,18,15,['1d8','1d4fire'],100,'5d6',['fiend','nightmare'],{fire:true,ethereal:true});
  MO('phase_spider','Phase Spider','4',3,15,15,['1d8','1d6poison'],90,'5d6',['arachnid','poison'],{ethereal:true,poison:true});
  MO('chuul','Chuul','5',3,6,15,['2d6','1d4grapple'],120,'6d6',['monstrosity','chuul'],{grapple:true});
  MO('rust_drake','Rust Drake','6',2,9,15,['2d8rust'],180,'6d6',['dragon','rust'],{rust:true});
  MO('bone_dragon','Bone Dragon','9',1,12,12,['3d8','1d6drain'],800,'15d6',['dragon','undead'],{undead:true,drain:true});
  MO('green_dragon','Adult Green Dragon','10',2,12,11,['2d10poison','2d6'],950,'20d6',['dragon','poison'],{poison:true,breath:'poison'});
  MO('red_dragon','Adult Red Dragon','10',2,12,10,['3d10fire','2d8'],1000,'20d6',['dragon','fire'],{elem:['fire'],breath:'fire'});
  MO('blue_dragon','Adult Blue Dragon','10',0,12,10,['4d10cold','2d8'],950,'20d6',['dragon','cold'],{elem:['cold'],breath:'cold'});
  MO('silver_dragon','Adult Silver Dragon','10',0,12,10,['3d10cold','2d8'],980,'20d6',['dragon','cold','holy'],{elem:['cold'],breath:'cold',holy:true});
  MO('gold_dragon','Adult Gold Dragon','10',0,12,10,['4d10fire','2d8'],1100,'25d6',['dragon','fire','holy'],{elem:['fire'],breath:'fire',holy:true});
  MO('adult_white','Adult White Dragon','10',2,12,11,['3d10cold','2d8'],950,'20d6',['dragon','cold'],{elem:['cold'],breath:'cold'});
  MO('adult_black','Adult Black Dragon','10',2,12,11,['3d8fire','2d6'],900,'20d6',['dragon','fire'],{elem:['fire'],breath:'fire'});
  MO('adult_green','Adult Green Dragon','10',2,12,11,['2d10poison','2d6'],950,'20d6',['dragon','poison'],{poison:true,breath:'poison'});
  MO('adult_brass','Adult Brass Dragon','10',0,12,11,['3d10fire','2d8'],1000,'22d6',['dragon','fire','holy'],{elem:['fire'],breath:'fire',holy:true});
  MO('adult_copper','Adult Copper Dragon','10',1,12,11,['3d10fire','2d8'],980,'20d6',['dragon','fire'],{elem:['fire'],breath:'fire'});
  MO('adult_bronze','Adult Bronze Dragon','10',1,12,10,['4d10cold','2d8'],1000,'22d6',['dragon','cold','lightning'],{elem:['cold','lightning'],breath:'lightning'});
  MO('adult_gold2','Adult Gold Dragon','10',0,12,10,['4d10fire','2d8'],1100,'25d6',['dragon','fire','holy'],{elem:['fire'],breath:'fire',holy:true});
  // ---- saga leaders & specials (named) ----
  MO('skarrik','Skarrik the Kettle-Crowned','4.3',3,9,15,['1d8','1d6'],180,'8d6',['humanoid','kobold','leader'],{leader:true,lore:'Kobold boss of the Thornwick cellars, crowned with a stolen kettle.'});
  MO('widow_marrow','Widow Marrow','5',2,12,14,['1d8','1d4drain'],220,'8d6',['undead','spirit','leader'],{leader:true,lore:'A vengeful spirit bound to her ring.'});
  MO('redfang','Redfang','5.5',2,12,14,['1d8','1d6'],260,'8d6',['humanoid','bandit','leader'],{leader:true});
  MO('malvek','Malvek the Ashen','8',0,12,12,['1d8','spells'],600,'20d6',['undead','lich','leader'],{leader:true,caster:8,list:'mage'});
  MO('packlord','Bloodmane Packlord','4.5',3,15,15,['2d4'],160,'6d6',['beast','gnoll','leader'],{leader:true});
  MO('gorrak','Gorrak Skullsplitter','7',3,9,14,['2d6'],300,'8d6',['humanoid','bandit','leader'],{leader:true});
  MO('iron_king','The Iron King','8',0,6,12,['2d8','1d8'],700,'15d6',['undead','wight','leader'],{leader:true,drain:true,lore:'A barrow-king who drains life with his touch.'});
  MO('gnashrot','Gnashrot','9',2,12,13,['2d6','1d8'],650,'15d6',['troll','leader'],{leader:true,regen:true});
  MO('grull','Grull','9.5',1,9,12,['2d10','1d8'],800,'20d6',['giant','hill','leader'],{leader:true,throw:'2d8'});
  MO('vharra','Vharra, Witch-Queen of Ravenmoor','9',0,12,12,['1d8','spells'],900,'25d6',['humanoid','witch','leader'],{leader:true,caster:9,list:'witch'});
  MO('raven_witch','Raven Witch','6',2,15,14,['1d8','1d4'],280,'8d6',['humanoid','witch'],{caster:6,list:'witch'});

  /* ================= MAPS ================= */
  var MAPS = {};
  function MAP(id,def){ def.id=id; MAPS[id]=def; return def; }

  /* ---------- E0: Thornwick village ---------- */
  (function(){
    var b=mb(19,15,',');
    b.border('#');
    // buildings (solid H blocks, digit = service door in wall)
    b.rect(4,1,5,3,'H').put(6,3,'1');      // Sleepy Hen inn
    b.rect(11,1,5,3,'H').put(13,3,'2');     // Hesk's General Goods
    b.rect(3,7,5,3,'H').put(5,9,'4');       // Elder's Longhouse (hall)
    b.rect(12,7,5,3,'H').put(14,9,'5');     // Sergeant Brask's Yard (train)
    b.rect(3,11,5,3,'H').put(5,13,'3');     // Shrine of the Dawn
    // brewery rows10-12 cols11-15 with interior + stairs
    b.rect(11,10,5,3,'H');
    b.row(10,12,14,'H').put(13,10,'D');
    b.put(12,11,'.').put(13,11,'<').put(14,11,'.');
    b.row(12,11,15,'H');
    b.col(11,10,12,'H').col(15,10,12,'H');
    // paths
    b.col(9,4,14,'.'); b.row(6,3,15,'.'); b.row(10,9,15,'.');
    b.put(9,13,'.');
    // trees
    [[1,2],[17,2],[1,5],[17,5],[2,8],[17,8],[7,5],[12,5],[1,13],[17,13]].forEach(function(p){b.put(p[0],p[1],'T');});
    b.put(9,14,'G');
    MAP('thornwick',{
      name:'Thornwick', grid:b.done(), wall:'#', floor:',', outdoor:true, safe:true,
      locs:{'1':'inn','2':'shop_village','3':'shrine','4':'hall','5':'yard'},
      start:{x:9,y:13,dir:0},
      gate:{to:'thorn_wild',x:9,y:1},
      links:{'<':{map:'thorn_cellar',x:3,y:2}},
      ev:{
        a:{x:8,y:10,text:'Villagers mutter of folk gone missing into the old brewery cellars, and of a light that should not burn.'},
        b:{x:10,y:4,text:'A weathered notice board. Commissions are posted at the Elder\'s Longhouse.'}
      },
      wander:[['giant_rat',1,10],['centipede',1,12],['kobold',1,14]],
      blurb:'A quiet farming village at the edge of the Thornwick Vale.'
    });
  })();

  /* ---------- E0: Thornwick cellar ---------- */
  (function(){
    var b=mb(21,15,'#');
    function room(x,y,w,h){ b.rect(x,y,w,h,'.'); }
    room(1,1,4,4);            // entry
    room(5,2,4,2);            // corridor
    room(9,1,6,5);            // kobold room
    b.col(12,6,8,'.'); b.row(6,10,12,'.'); // corridor down
    room(2,9,7,4);            // malt store
    b.col(8,9,9,'.');         // link malt->corridor
    room(11,8,9,5);           // locked room (Skarrik)
    room(16,1,4,3);           // secret cache room
    b.put(15,2,'S');          // secret door between kobold room and cache
    b.put(11,10,'L');         // locked door west of Skarrik room
    b.put(2,1,'>');           // stairs up
    b.put(9,13,'.').put(10,13,'.'); // corridor stub south
    b.col(9,9,13,'.').col(10,9,13,'.');
    MAP('thorn_cellar',{
      name:'Thornwick Brewery Cellars', grid:b.done(), wall:'#', floor:'.',
      start:{x:3,y:2,dir:1},
      links:{'>':{map:'thornwick',x:13,y:11}},
      ev:{
        a:{x:2,y:2,enc:{mons:[['giant_rat',2]],text:'A nest of giant rats boils from the dark.'}},
        b:{x:10,y:7,enc:{mons:[['centipede',3]],text:'Giant centipedes pour from a crack in the wall.'}},
        c:{x:11,y:3,enc:{mons:[['kobold',4],['kobold_archer',1]],text:'Kobold scavengers guard their hoard.',items:['cellar_key'],gold:'2d6'}},
        d:{x:5,y:10,enc:{mons:[['beetle',4]],text:'Giant beetles infest the malt store.'}},
        e:{x:5,y:11,chest:{text:'A small strongbox, its needle lock gleaming.',gold:'1d6',items:['widow_ring'],trap:'needle'}},
        g:{x:16,y:10,enc:{mons:[['skarrik',1],['kobold',2]],text:'Skarrik the Kettle-Crowned blocks the vault!',arena:true}},
        h:{x:17,y:2,chest:{text:'A hidden cache behind a false wall.',gold:'3d6',items:['dagger_p1']}}
      },
      traps:[{x:8,y:9,type:'dart'},{x:12,y:12,type:'pit'}],
      wander:[['giant_rat','1d3',12],['centipede','1d4',14],['kobold','1d2',18]],
      hint:'The kobolds carry the Brass Cellar Key. Something big stirs behind the locked door.'
    });
  })();

  /* ---------- E1: Emberfall town ---------- */
  (function(){
    var b=mb(25,21,',');
    b.border('#');
    // north row buildings
    b.rect(2,2,7,4,'H').put(5,5,'1');    // Drowsy Lantern inn
    b.rect(9,2,7,4,'H').put(12,5,'3');   // Gilded Tankard tavern
    b.rect(16,2,7,4,'H').put(19,5,'5');  // temple
    // south row
    b.rect(2,15,7,4,'H').put(5,18,'2');   // Ironhand Outfitters
    b.rect(16,15,7,4,'H').put(19,18,'4'); // Gilded Mortar apothecary
    b.rect(9,15,7,4,'H').put(12,18,'6');  // town hall
    b.rect(11,9,3,3,'H').put(12,11,'7');  // training hall
    // streets
    b.col(12,6,14,'.'); b.row(10,2,22,'.'); b.col(5,6,14,'.'); b.col(19,6,14,'.');
    b.row(12,9,15,'.'); b.put(12,11,'7');
    // alley (ambush spot)
    b.col(4,6,14,'.').col(4,6,14,'.');
    [[1,2],[23,2],[1,12],[23,12],[1,19],[23,19],[7,7],[17,7],[8,12],[16,12]].forEach(function(p){b.put(p[0],p[1],'T');});
    b.put(12,20,'G');
    MAP('town',{
      name:'Emberfall', grid:b.done(), wall:'#', floor:',', outdoor:true, safe:true,
      locs:{'1':'inn','2':'shop_armory','3':'tavern','4':'shop_apoth','5':'shrine','6':'hall','7':'train'},
      start:{x:12,y:14,dir:0},
      gate:{to:'wild',x:24,y:2},
      ev:{
        a:{x:4,y:10,enc:{mons:[['bandit',3],['thug',1]],text:'Steel flashes from the alley!',hidden:true,surprise:true}},
        b:{x:12,y:8,text:'A dry fountain. Pigeons outnumber the townsfolk today.'},
        c:{x:10,y:10,text:'A weathered board: "The abbey sleeps uneasily. Reeve Halda pays for its silence."'}
      },
      wander:[],
      blurb:'A fortified market town on the Emberwild\'s edge.'
    });
  })();

  /* ---------- E1 crypts ---------- */
  function cryptMap(id,name,hallLoc){
    return function(){
      var b=mb(25,21,'#');
      function room(x,y,w,h){ b.rect(x,y,w,h,'.'); }
      if(id==='crypt1'){
        room(1,1,23,3);            // entry hall row
        room(1,5,5,4);             // ossuary west
        room(9,5,7,4);             // central chamber
        room(17,5,7,4);            // ghoul shrine east
        b.col(3,5,8,'.'); b.col(12,5,8,'.'); b.col(20,5,8,'.');
        room(2,10,6,5);            // coffin hall
        room(10,10,8,5);           // corridor junction
        room(18,10,5,5);           // descent room
        b.col(5,9,9,'.'); b.col(14,9,9,'.'); b.col(20,9,9,'.');
        b.put(21,12,'<');
        b.put(1,1,'>').put(23,1,'>').put(12,1,'>').put(1,3,'>').put(23,3,'>');
        // '>' handled via links to return
        MAP('crypt1',{
          name:'Abbey Undercroft', grid:b.done(), wall:'#', floor:'.',
          start:{x:12,y:2,dir:1},
          links:{'>':{map:'wild',x:20,y:8},'<':{map:'crypt2',x:12,y:2}},
          ev:{
            a:{x:3,y:7,enc:{mons:[['skeleton',4]],text:'Skeletons in rusty mail rattle to attention.'}},
            b:{x:12,y:7,enc:{mons:[['ghoul',2],['skeleton',2]],text:'Ghouls snatch at your heels!'}},
            c:{x:20,y:7,enc:{mons:[['ghast',1],['ghoul',2]],text:'A ghast\'s stench precedes it.',hidden:true}},
            d:{x:4,y:12,chest:{text:'A looted reliquary coffin.',gold:'2d6',items:['potion_extra'],trap:'needle'}},
            e:{x:14,y:12,chest:{text:'An offering chest before the shrine.',gold:'4d6',items:['gem_50'],guard:'b'}},
            f:{x:16,y:7,enc:{mons:[['cult_acolyte',2],['skeleton',2]],text:'Cult acolytes guard the passage.'}},
            g:{x:13,y:13,enc:{mons:[['redfang',1],['thug',2]],text:'Redfang the bandit-chief bars the way!',arena:true}},
            h:{x:6,y:2,text:'Mold blooms over frescos of the Dawn. Something was hidden here once.'}
          },
          traps:[{x:10,y:9,type:'pit'},{x:16,y:9,type:'gas'}],
          wander:[['skeleton','1d4',14],['ghoul','1d3',16],['rat','1d4',10]],
          hint:'The chieftain Redfang holds the undercroft. Find him before pressing deeper.'
        });
      } else {
        room(1,1,23,3);
        room(2,5,6,5); room(9,5,7,5); room(16,5,7,5);
        b.col(5,5,9,'.'); b.col(12,5,9,'.'); b.col(19,5,9,'.');
        room(1,11,7,7); room(9,11,7,7); room(17,11,7,7);
        b.col(4,10,10,'.'); b.col(12,10,10,'.'); b.col(20,10,10,'.');
        b.put(1,1,'>').put(23,1,'>').put(12,1,'>').put(1,3,'>').put(23,3,'>').put(12,3,'>');
        MAP('crypt2',{
          name:'Abbey Deep Vaults', grid:b.done(), wall:'#', floor:'.',
          start:{x:12,y:2,dir:1},
          links:{'>':{map:'crypt1',x:22,y:12},'<':null},
          ev:{
            a:{x:4,y:7,enc:{mons:[['ghoul',3],['ghast',1]],text:'The dead rise!'}},
            b:{x:12,y:7,enc:{mons:[['cult_magus',1],['cult_acolyte',2],['skeleton',2]],text:'A magus of the ash cult guards the reliquary.'}},
            c:{x:19,y:7,enc:{mons:[['wight',1],['skeleton',3]],text:'A wight glides between the tombs.'}},
            d:{x:4,y:14,chest:{text:'A votive chest.',gold:'5d6',items:['scroll:cure_serious_wounds','gem_100'],trap:'fire'}},
            e:{x:12,y:14,chest:{text:'The Dawn Reliquary rests on a bloodied altar.',gold:'8d6',items:['dawn_reliquary','scroll:raise_dead'],guard:'b'}},
            f:{x:20,y:14,enc:{mons:[['malvek',1],['cult_fanatic',2],['cult_acolyte',2]],text:'Malvek the Ashen awaits, ring of fire about him!',arena:true}},
            g:{x:2,y:13,text:'Names scratched into the stone — the abbey\'s dead, one after another.'}
          },
          traps:[{x:9,y:10,type:'dart'},{x:16,y:10,type:'pit'},{x:21,y:13,type:'needle'}],
          wander:[['skeleton','1d6',14],['ghoul','1d4',16],['zombie','1d4',12]],
          hint:'The Reliquary and Malvek both wait below.',
          final:true
        });
      }
    };
  }
  cryptMap('crypt1','Abbey Undercroft')();
  cryptMap('crypt2','Abbey Deep Vaults')();

  /* ---------- E1 watchtower ---------- */
  (function(){
    var b=mb(19,15,'#');
    function room(x,y,w,h){ b.rect(x,y,w,h,'.'); }
    room(1,1,17,4); room(2,6,7,4); room(10,6,8,4); room(2,11,7,4); room(10,11,8,4);
    b.col(4,5,5,'.'); b.col(14,5,5,'.'); b.col(5,10,10,'.'); b.col(14,10,10,'.');
    b.put(1,1,'>').put(17,1,'>').put(9,1,'>').put(1,3,'>').put(17,3,'>').put(9,3,'>');
    MAP('tower',{
      name:'Bloodmane Watchtower', grid:b.done(), wall:'#', floor:'.',
      start:{x:9,y:2,dir:1},
      links:{'>':{map:'wild',x:30,y:20}},
      ev:{
        a:{x:5,y:7,enc:{mons:[['gnoll',3]],text:'Gnolls in bloody harness!'}},
        b:{x:14,y:8,enc:{mons:[['gnoll',2],['packlord',1]],text:'The Bloodmane Packlord howls from the tower top!'}},
        c:{x:4,y:13,chest:{text:'A slain watcher\'s footlocker.',gold:'3d6',items:['potion_extra','tower_lantern']}},
        d:{x:15,y:12,text:'Charred corpses. The watch fell to the Bloodmane.'}
      },
      traps:[{x:8,y:8,type:'pit'}],
      wander:[['gnoll','1d3',16]],
      safe:false,
      hint:'The Packlord holds the tower. His banner still flies.'
    });
  })();

  /* ---------- E2: Coldharrow ---------- */
  (function(){
    var b=mb(23,17,',');
    b.border('#');
    b.rect(1,1,6,4,'H').put(4,4,'2');    // hall
    b.rect(8,1,7,4,'H').put(11,4,'3');   // inn
    b.rect(16,1,6,4,'H').put(19,4,'4');  // temple
    b.rect(4,12,7,4,'H').put(7,15,'1');  // forge
    b.rect(13,12,6,4,'H').put(15,15,'5'); // train
    b.col(11,5,11,'.'); b.row(8,1,22,'.'); b.col(4,5,11,'.'); b.col(19,5,11,'.');
    [[1,7],[21,7],[1,15],[21,15],[7,8],[16,8]].forEach(function(p){b.put(p[0],p[1],'n');});
    b.put(11,16,'G');
    MAP('cold_town',{
      name:'Coldharrow', grid:b.done(), wall:'#', floor:',', outdoor:true, safe:true,
      locs:{'1':'shop_forge','2':'hall','3':'inn','4':'shrine','5':'train'},
      start:{x:11,y:9,dir:0},
      gate:{to:'cold_wild',x:11,y:1},
      ev:{
        a:{x:8,y:10,text:'Snow drifts against the smithy wall. The forge still burns.'},
        b:{x:2,y:9,text:'A frozen well. Something was pushed through the ice last winter.'}
      },
      wander:[],
      blurb:'A grim mining town in the Harrow Hills.'
    });
  })();

  /* ---------- E2 mine & barrow ---------- */
  (function(){
    var b=mb(25,21,'#');
    function room(x,y,w,h){ b.rect(x,y,w,h,'.'); }
    room(1,1,23,3); room(1,5,5,4); room(8,5,8,4); room(17,5,7,4);
    b.col(3,5,8,'.'); b.col(12,5,8,'.'); b.col(20,5,8,'.');
    room(2,10,7,6); room(11,10,6,6); room(18,10,5,6);
    b.col(5,9,9,'.'); b.col(14,9,9,'.'); b.col(20,9,9,'.');
    b.put(1,1,'>').put(23,1,'>').put(12,1,'>').put(1,3,'>').put(23,3,'>').put(12,3,'>');
    b.put(21,15,'<');
    MAP('cold_mine',{
      name:'Deepcut Mine', grid:b.done(), wall:'#', floor:'.',
      start:{x:12,y:2,dir:1},
      links:{'>':{map:'cold_wild',x:18,y:10},'<':{map:'cold_barrow',x:12,y:2}},
      ev:{
        a:{x:3,y:7,enc:{mons:[['kobold',3],['beetle',2]],text:'Delvers\' tools lie scattered — something nests here.'}},
        b:{x:12,y:7,enc:{mons:[['thug',3],['bandit',2]],text:'Deserters from the northern roads.'}},
        c:{x:20,y:7,enc:{mons:[['drow',2],['drow',1]],text:'Drow scouts mark the deep levels.'}},
        d:{x:5,y:13,chest:{text:'A collapsed ore cart.',gold:'4d6',items:['gem_100'],trap:'gas'}},
        e:{x:14,y:13,chest:{text:'A foreman\'s strongbox.',gold:'6d6',items:['silver_note','scroll:magic_missile'],guard:'b'}},
        f:{x:20,y:15,enc:{mons:[['gorrak',1],['thug',2],['berserker',1]],text:'Gorrak Skullsplitter guards the deepest vein!',arena:true}}
      },
      traps:[{x:8,y:9,type:'pit'},{x:16,y:9,type:'dart'},{x:10,y:13,type:'needle'}],
      wander:[['kobold','1d4',16],['giant_rat','1d4',10],['thug','1d3',18]],
      hint:'Gorrak Skullsplitter hoards the deep gold.'
    });
  })();
  (function(){
    var b=mb(25,21,'#');
    function room(x,y,w,h){ b.rect(x,y,w,h,'.'); }
    room(1,1,23,3); room(1,5,7,5); room(9,5,7,5); room(17,5,7,5);
    b.col(4,5,9,'.'); b.col(12,5,9,'.'); b.col(20,5,9,'.');
    room(3,11,19,9);
    b.col(12,10,10,'.');
    b.put(1,1,'>').put(23,1,'>').put(12,1,'>').put(1,3,'>').put(23,3,'>').put(12,3,'>');
    MAP('cold_barrow',{
      name:"Barrow of the Iron King", grid:b.done(), wall:'#', floor:'.',
      start:{x:12,y:2,dir:1},
      links:{'>':{map:'cold_mine',x:22,y:15},'<':null},
      ev:{
        a:{x:5,y:7,enc:{mons:[['skeleton',3],['wight',1]],text:'Barrow-dead stir at your tread.'}},
        b:{x:12,y:7,enc:{mons:[['ghoul',2],['skeleton',2]],text:'The barrow\'s hunger wakes.'}},
        c:{x:20,y:7,enc:{mons:[['specter',1],['wight',1]],text:'A cold breath ghosts past.'}},
        d:{x:8,y:15,chest:{text:'A chieftain\'s tomb.',gold:'5d6',items:['iron_king_seal','gem_500'],trap:'needle'}},
        e:{x:16,y:15,chest:{text:'The king\'s own blade rests in the hoard.',gold:'8d6',items:['iron_king_blade','potion_full'],guard:'a'}},
        f:{x:12,y:17,enc:{mons:[['iron_king',1],['wight',2]],text:'The Iron King rises, crown of rust!',arena:true}}
      },
      traps:[{x:7,y:10,type:'pit'},{x:17,y:10,type:'gas'}],
      wander:[['skeleton','1d6',14],['ghoul','1d4',16],['wight','1d3',18]],
      hint:'The Iron King drains the life from all he touches.'
    });
  })();

  /* ---------- E3: Ravenmoor ---------- */
  (function(){
    var b=mb(21,12,',');
    b.border('#');
    b.rect(1,2,6,4,'H').put(4,5,'1');   // hall
    b.rect(8,2,6,4,'H').put(11,5,'2');  // train
    b.rect(14,2,6,4,'H').put(17,5,'3'); // temple
    b.col(10,6,9,'.'); b.row(7,1,19,'.');
    [[1,8],[19,8],[4,8],[16,8]].forEach(function(p){b.put(p[0],p[1],'n');});
    b.put(10,10,'G');
    MAP('rav_fort',{
      name:'Fort Ravel', grid:b.done(), wall:'#', floor:',', outdoor:true, safe:true,
      locs:{'1':'hall','2':'train','3':'shrine'},
      start:{x:10,y:8,dir:0},
      gate:{to:'rav_wild',x:10,y:1},
      ev:{
        a:{x:5,y:7,text:'Raven banners snap over the parapet. Commander Ysolde holds the moors.'}
      },
      wander:[],
      blurb:'A frontier fort on the edge of the Northern Moors.'
    });
  })();

  (function(){
    var b=mb(25,21,'#');
    function room(x,y,w,h){ b.rect(x,y,w,h,'.'); }
    room(1,1,23,3);
    room(1,5,6,5); room(9,5,7,5); room(17,5,7,5);
    b.col(3,5,9,'.'); b.col(12,5,9,'.'); b.col(20,5,9,'.');
    room(2,11,7,8); room(11,11,5,8); room(18,11,5,8);
    b.col(5,10,10,'.'); b.col(13,10,10,'.'); b.col(20,10,10,'.');
    b.put(1,1,'>').put(23,1,'>').put(12,1,'>').put(1,3,'>').put(23,3,'>').put(12,3,'>');
    MAP('rav_moor',{
      name:'Gnashrot\'s Village', grid:b.done(), wall:'#', floor:'.',
      start:{x:12,y:2,dir:1},
      links:{'>':{map:'rav_wild',x:18,y:12}},
      ev:{
        a:{x:4,y:7,enc:{mons:[['troll',2]],text:'Trolls pick through the ruins.'}},
        b:{x:12,y:7,enc:{mons:[['raven_witch',1],['troll',1]],text:'A raven witch watches from a rooftop.'}},
        c:{x:20,y:7,enc:{mons:[['troll',3]],text:'Gnashrot\'s get strays into the longhouse.'}},
        d:{x:5,y:14,chest:{text:'A buried strongbox.',gold:'6d6',items:['gem_500'],trap:'pit'}},
        e:{x:13,y:14,enc:{mons:[['gnashrot',1],['troll',2]],text:'Gnashrot himself lumbers from the keep!',arena:true}},
        f:{x:20,y:15,chest:{text:'A witch\'s cache.',gold:'8d6',items:['scroll:cone_of_cold','potion_full'],guard:'b'}}
      },
      traps:[{x:9,y:11,type:'pit'},{x:16,y:11,type:'needle'}],
      wander:[['troll','1d3',18],['hell_hound','1d2',20],['wolf','1d4',12]],
      hint:'Gnashrot rules the burned village.'
    });
  })();
  (function(){
    var b=mb(25,19,'#');
    function room(x,y,w,h){ b.rect(x,y,w,h,'.'); }
    room(1,1,23,3);
    room(1,5,8,6); room(10,5,6,6); room(17,5,7,6);
    b.col(4,5,10,'.'); b.col(13,5,10,'.'); b.col(20,5,10,'.');
    room(2,12,9,6); room(12,12,6,6); room(19,12,4,6);
    b.col(6,11,11,'.'); b.col(15,11,11,'.'); b.col(20,11,11,'.');
    b.put(1,1,'>').put(23,1,'>').put(12,1,'>').put(1,3,'>').put(23,3,'>').put(12,3,'>');
    MAP('rav_keep',{
      name:'Gnashrot\'s Keep', grid:b.done(), wall:'#', floor:'.',
      start:{x:12,y:2,dir:1},
      links:{'>':{map:'rav_wild',x:24,y:14}},
      ev:{
        a:{x:4,y:7,enc:{mons:[['troll',2],['hell_hound',1]],text:'Hounds and their troll keepers.'}},
        b:{x:13,y:8,enc:{mons:[['gargoyle',2]],text:'Gargoyles peel from the rafters!',hidden:true}},
        c:{x:20,y:7,enc:{mons:[['hill_giant',1],['ogre',2]],text:'A hill giant strides the hall.'}},
        d:{x:6,y:15,chest:{text:'A trollish strongbox.',gold:'6d6',items:['patrol_badge','gem_500'],trap:'needle'}},
        e:{x:14,y:15,chest:{text:'The patrol\'s seized banners.',gold:'8d6',items:['patrol_badge','patrol_badge','scroll:fireball'],guard:'c'}},
        f:{x:20,y:15,chest:{text:'Commander\'s cache.',gold:'10d6',items:['potion_full','scroll:chain_lightning'],guard:'c'}}
      },
      traps:[{x:10,y:11,type:'pit'},{x:17,y:12,type:'gas'}],
      wander:[['troll','1d3',18],['gargoyle','1d3',20],['hell_hound','1d3',16]],
      hint:'The keep\'s hoard holds patrol badges — and worse.'
    });
  })();
  (function(){
    var b=mb(25,18,'#');
    function room(x,y,w,h){ b.rect(x,y,w,h,'.'); }
    room(1,1,23,3);
    room(1,5,7,5); room(9,5,7,5); room(17,5,7,5);
    b.col(4,5,9,'.'); b.col(12,5,9,'.'); b.col(20,5,9,'.');
    room(2,11,8,6); room(11,11,6,6); room(18,11,5,6);
    b.col(5,10,10,'.'); b.col(14,10,10,'.'); b.col(20,10,10,'.');
    b.put(1,1,'>').put(23,1,'>').put(12,1,'>').put(1,3,'>').put(23,3,'>').put(12,3,'>');
    MAP('rav_pit',{
      name:'The Witch-Pit', grid:b.done(), wall:'#', floor:'.',
      start:{x:12,y:2,dir:1},
      links:{'>':{map:'rav_wild',x:6,y:18}},
      ev:{
        a:{x:4,y:7,enc:{mons:[['raven_witch',2],['cult_acolyte',1]],text:'Ravens scatter as the witches rise.'}},
        b:{x:12,y:7,enc:{mons:[['shadow',2],['specter',1]],text:'Shadows pool in the pit\'s throat.'}},
        c:{x:20,y:7,enc:{mons:[['raven_witch',1],['banshee',1]],text:'A banshee\'s wail freezes the blood.'}},
        d:{x:5,y:14,chest:{text:'A desiccated offering.',gold:'6d6',items:['scroll:cone_of_cold','gem_500'],trap:'gas'}},
        e:{x:14,y:14,chest:{text:'The coven\'s hoard.',gold:'10d6',items:['scroll:power_word_kill','potion_super'],guard:'a'}},
        f:{x:20,y:14,enc:{mons:[['vharra',1],['raven_witch',2]],text:'Vharra, Witch-Queen of Ravenmoor!',arena:true}}
      },
      traps:[{x:8,y:10,type:'pit'},{x:16,y:11,type:'needle'}],
      wander:[['raven_witch','1d3',18],['shadow','1d4',14],['specter','1d3',20]],
      hint:'Vharra waits at the pit\'s heart.'
    });
  })();

  /* ---- more items ---- */
  IT('silver_note',{n:'Silver Purchase Order',t:'v',worth:500});
  IT('abbey_key',{n:'Abbey Crypt Key',t:'q',pr:0});

  /* ================= QUESTS (commissions) ================= */
  // name, lead, goal, offer, done, gold, xp; side?, needItem?, reveal?
  var QUESTS = {
    // ---- E0 Thornwick ----
    thorn_kobolds:{mod:'thornwick',name:'The Cellar Vermin',lead:"Elder Maddoc",side:false,
      offer:'Kobolds have infested the brewery cellars beneath the north longhouse. Their chief Skarrik must die.',
      goal:'Kill Skarrik in the brewery cellars.',done:'Skarrik is dead. The cellars are safe — for now.',gold:150,xp:200,needMap:'thorn_cellar'},
    thorn_ring:{mod:'thornwick',name:"The Widow's Ring",lead:'Widow Marrow',side:true,
      offer:'My ring — brass, kettle-crowned — was stolen by something in the cellars. Bring it home.',
      goal:"Recover Widow Marrow's Ring.",done:'You returned the ring. She wept, then paid you well.',gold:50,xp:50,needItem:'widow_ring'},
    // ---- E1 Emberfall ----
    redfang:{mod:'town',name:'The Redfang Menace',lead:'Reeve Halda',side:false,
      offer:'Redfang leads a band of cutthroats from the Abbey Undercroft. End him.',
      goal:'Defeat Redfang in the Abbey Undercroft.',done:'The undercroft is quiet. Halda thanks you.',gold:250,xp:190,needMap:'crypt1'},
    reliquary:{mod:'town',name:'The Dawn Reliquary',lead:'Reeve Halda',side:false,
      offer:'The Dawn Reliquary was carried into the deep vaults. Recover it — and beware Malvek.',
      goal:'Recover the Dawn Reliquary from the Deep Vaults.',done:'The Reliquary gleams again. Emberfall rejoices.',gold:300,xp:240,needItem:'dawn_reliquary',needMap:'crypt2'},
    malvek:{mod:'town',name:'Malvek the Ashen',lead:'Reeve Halda',side:false,
      offer:'Malvek the Ashen plots the town\'s ruin from below. Put him down.',
      goal:'Destroy Malvek the Ashen.',done:'The Ashen One is dust. Emberfall is safe — and richer.',gold:500,xp:400,needMap:'crypt2'},
    gnolls:{mod:'town',name:'The Bloodmane Pack',lead:'Tamsin Hask',side:true,
      offer:'The Bloodmane gnolls took my brother. Kill their Packlord in the watchtower.',
      goal:'Defeat the Bloodmane Packlord in the Watchtower.',done:'My brother came home. Bless you.',gold:200,xp:150,needItem:'tower_lantern',needMap:'tower'},
    // ---- E2 Coldharrow ----
    cold_mine:{mod:'cold_town',name:'Gorrak Skullsplitter',lead:"Thane Bergen",side:false,
      offer:'Gorrak Skullsplitter raids the Deepcut Mine and its approaches. End him.',
      goal:'Kill Gorrak in the Deepcut Mine.',done:'The mine rings with honest hammers once more.',gold:400,xp:320,needMap:'cold_mine'},
    cold_king:{mod:'cold_town',name:'The Iron King',lead:"Thane Bergen",side:false,
      offer:'A barrow-king stirs beneath the hills, draining life itself. Lay him to rest.',
      goal:"Lay the Iron King to rest in his barrow.",done:'The hills are quiet. The thane owes you a debt.',gold:600,xp:500,needItem:'iron_king_seal',needMap:'cold_barrow'},
    cold_tally:{mod:'cold_town',name:'The Foreman\'s Tally',lead:'Foreman Aldous',side:true,
      offer:'My tally book fell to the mine cutthroats. Retrieve it and I\'ll pay.',
      goal:"Recover the Foreman's Tally Book.",done:'Counted and accounted. You have my thanks.',gold:150,xp:120,needItem:'foreman_tally',needMap:'cold_mine'},
    // ---- E3 Ravenmoor ----
    rav_moor:{mod:'rav_fort',name:'Gnashrot',lead:'Commander Ysolde',side:false,
      offer:'Gnashrot the troll warlord burns the moor villages. Take his head.',
      goal:"Kill Gnashrot and take his head.",done:'The moors breathe again. Ysolde salutes you.',gold:700,xp:600,needItem:'gnashrot_head',needMap:'rav_moor'},
    rav_keep:{mod:'rav_fort',name:'The Hill Giant',lead:'Commander Ysolde',side:false,
      offer:'Grull the hill giant holds the keep and laughs at Fort Ravel. Bring him down.',
      goal:'Defeat Grull in his keep.',done:'The giant lies still at last.',gold:700,xp:600,needMap:'rav_keep'},
    rav_witch:{mod:'rav_fort',name:'The Witch-Queen',lead:'Commander Ysolde',side:false,
      offer:'Vharra, Witch-Queen of Ravenmoor, sows ruin from the Witch-Pit. End her.',
      goal:'Defeat Vharra in the Witch-Pit.',done:'The moors are free of her shadow.',gold:900,xp:800,needMap:'rav_pit'},
    rav_patrol:{mod:'rav_fort',name:'The Lost Patrol',lead:'Commander Ysolde',side:true,
      offer:'Twelve of my patrol\'s badges were seized by the raiders. Recover them.',
      goal:'Recover twelve patrol badges.',done:'Every badge accounted for. The patrol is whole.',gold:300,xp:250,needItem:'patrol_badge'}
  };
  // quest chain order per module: main quests in sequence
  var QUEST_ORDER = {
    thornwick:['thorn_kobolds','thorn_ring'],
    town:['redfang','reliquary','malvek','gnolls'],
    cold_town:['cold_mine','cold_king','cold_tally'],
    rav_fort:['rav_moor','rav_keep','rav_witch','rav_patrol']
  };

  /* ================= RUMORS ================= */
  var RUMORS = {
    thornwick:[
      'They say Skarrik wears a kettle for a crown, down in the cellars.',
      'The Widow Marrow\'s ring brought her luck — and her grief.',
      'Brask drills recruits in the yard when the snow melts.'
    ],
    town:[
      'Redfang\'s cutthroats drink in the Tankard and pay in stolen plate.',
      'The abbey crypts have been restless since the Ashen One returned.',
      'Bloodmane gnolls took a Hask boy to the watchtower.',
      'Halda pays well for relics and worse for rumors.'
    ],
    cold_town:[
      'Gorrak splits skulls for sport and silver for pay.',
      'The Iron King drains the life from anything that sleeps in his barrow.',
      'Dunmore forges silver that holds an edge on things that should not die.'
    ],
    rav_fort:[
      'Gnashrot laughs when arrow-fire touches him — it takes silver or magic.',
      'Vharra keeps ravens like a court, and they watch everything.',
      'The keep giant Grull throws boulders like quarried stone.',
      'Trolls in the moor regenerate — fire is the only honest answer.'
    ]
  };

  /* ================= PREGENERATED HEROES ================= */
  function pregen(name,race,cls,align,scores,spec,foe,color){
    return {name:name,race:race,cls:cls,align:align,scores:scores,spec:spec,foe:foe,color:color};
  }
  var PREGENS = [
    pregen('Aldric Thorne','human','F','N',{str:17,dex:12,con:16,int:10,wis:11,cha:10},'long_sword',null,'#b0402e'),
    pregen('Seraphine Vale','human','P','LG',{str:14,dex:11,con:13,int:10,wis:15,cha:17},'broad_sword',null,'#d8c25a'),
    pregen('Borin Stonehand','dwarf','C','N',{str:13,dex:9,con:16,int:8,wis:15,cha:11},null,null,'#8a6f4d'),
    pregen('Lyra Windwhisper','halfelf','R','NG',{str:13,dex:16,con:14,int:11,wis:15,cha:12},'long_sword','goblin','#5f8f6a'),
    pregen('Pip Quickfinger','halfling','T','CG',{str:8,dex:16,con:13,int:13,wis:11,cha:15},'short_sword',null,'#c8873a'),
    pregen('Elowen Starfall','elf','M','NG',{str:8,dex:14,con:9,int:17,wis:13,cha:12},'staff',null,'#7a6fc0')
  ];

  /*__MORE5__*/
  return {ITEMS:ITEMS, item:item, isEquipable:isEquipable, slotFor:slotFor, classCanUse:classCanUse,
    paladinSpell:paladinSpell, SHOPS:SHOPS, mb:mb,
    SPELLS:SPELLS, MONSTERS:MONSTERS, MAPS:MAPS, QUESTS:QUESTS, QUEST_ORDER:QUEST_ORDER,
    RUMORS:RUMORS, PREGENS:PREGENS, addMap:function(id,def){def.id=id;MAPS[id]=def;}, map:function(id){return MAPS[id];}};
})();
