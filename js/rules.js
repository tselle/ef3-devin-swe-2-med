/* rules.js — dice, races/classes, THAC0, saves, spells, advancement, PC creation.
   Shares the classic-script global scope. Namespace: R. */
'use strict';
var R = (function(){

  /* ---------- dice ---------- */
  function roll(spec){ // "NdS+K" / "NdS-K" / fixed number
    var m = /^(-?\d+)(?:d(\d+)([+-]\d+)?)?$/.exec(String(spec).trim());
    if(!m) return 0;
    var n = +m[1], sides = m[2] ? +m[2] : 0, mod = m[3] ? +m[3] : 0;
    if(!sides) return n + mod;
    var t = 0;
    for(var i=0;i<n;i++) t += 1 + Math.floor(Math.random()*sides);
    return t + mod;
  }
  function rollFixed(rng, spec){ // rng: ()=>[0,1) seeded
    var m = /^(-?\d+)(?:d(\d+)([+-]\d+)?)?$/.exec(String(spec).trim());
    if(!m) return 0;
    var n=+m[1], sides=m[2]?+m[2]:0, mod=m[3]?+m[3]:0, t=0;
    if(!sides) return n+mod;
    for(var i=0;i<n;i++) t += 1 + Math.floor(rng()*sides);
    return t+mod;
  }
  function parseDice(s){ // "4d8+3" -> {n,s,k}
    var m=/^(\d+)d(\d+)([+-]\d+)?$/.exec(s); if(!m) return {n:0,s:0,k:+s||0};
    return {n:+m[1], s:+m[2], k:m[3]?+m[3]:0};
  }
  function avgDice(spec){ var d=parseDice(spec); if(!d.n) return +spec||0; return d.n*(d.s+1)/2+d.k; }

  /* ---------- ability modifiers ---------- */
  function mod(score){ // AD&D-style: (score-10)/2 floor, -5..+5ish
    return Math.floor((score-10)/2);
  }
  // Special: STR 18 uses percentile table 0-100; store as strx 0..100 where 100==18/00.
  function strScore(c){ return c.strx!=null ? c.strx : c.scores.str; }
  function strMod(c){
    var s = strScore(c);
    if(s>18){ // 19-100 -> table
      if(s>=100) return 3; // 18/00
      if(s>=96) return 2;
      if(s>=86) return 1;
      return 0;
    }
    return mod(s);
  }

  /* ---------- races ---------- */
  var RACES = {
    human:   {name:'Human',    adj:{str:0,dex:0,con:0,int:0,wis:0,cha:0}, mv:12, min:{str:3,dex:3,con:3,int:3,wis:3,cha:3}, max:{str:18,dex:18,con:18,int:18,wis:18,cha:18}, classes:'FPRMC T'.replace(/ /g,''), desc:'Any class. Versatile and hardy.'},
    dwarf:   {name:'Dwarf',    adj:{str:0,dex:0,con:1,int:0,wis:0,cha:-1}, mv:10, min:{str:3,dex:3,con:3,int:3,wis:3,cha:3}, max:{str:18,dex:18,con:18,int:18,wis:18,cha:12}, classes:'FCT', desc:'+1 CON, -1 CHA, MV 10. Save vs poison; bonuses vs orc/goblin.'},
    elf:     {name:'Elf',      adj:{str:0,dex:1,con:-1,int:0,wis:0,cha:0}, mv:12, min:{str:3,dex:3,con:3,int:3,wis:3,cha:3}, max:{str:18,dex:18,con:18,int:18,wis:18,cha:18}, classes:'FRMCT', desc:'+1 DEX, -1 CON, MV 12. Sleep resist 90%, secret doors, sword/bow bonus.'},
    gnome:   {name:'Gnome',    adj:{str:0,dex:0,con:0,int:1,wis:-1,cha:-1}, mv:10, min:{str:3,dex:3,con:3,int:3,wis:3,cha:3}, max:{str:18,dex:18,con:18,int:18,wis:18,cha:12}, classes:'FCT', desc:'+1 INT, -1 WIS/-1 CHA, MV 10. Illusions do not affect; +1 save vs illusion.'},
    halfelf: {name:'Half-Elf', adj:{str:0,dex:0,con:0,int:0,wis:0,cha:0}, mv:12, min:{str:3,dex:3,con:3,int:3,wis:3,cha:3}, max:{str:18,dex:18,con:18,int:18,wis:18,cha:18}, classes:'FRMCT', desc:'No ability adjustments, MV 12. Sleep resist 30%, secret doors.'},
    halfling:{name:'Halfling', adj:{str:-1,dex:1,con:0,int:0,wis:0,cha:0}, mv:10, min:{str:3,dex:3,con:3,int:3,wis:3,cha:3}, max:{str:18,dex:18,con:18,int:18,wis:18,cha:18}, classes:'FCT', desc:'+1 DEX, -1 STR, MV 10. Save vs poison; sling/thrown bonuses.'}
  };

  /* ---------- classes ---------- */
  // thac0 formula: warrior 20-(lvl-1); priest 20-2*floor((lvl-1)/3); thief 20-floor((lvl-1)/2); mage 20-floor((lvl-1)/3)
  var CLASSES = {
    F:{name:'Fighter', hd:'1d10', min:{str:9}, prime:['str'], xp2:2000, gold:'5d4',
       melee:true, thac0:function(l){return 20-(l-1);},
       saves:function(l){ // fighter group save per level (par,rod/petr,breath,spell order w/ poison)
         return saveTable(l,'warrior');},
       hpDie:'d10', hpFixedFrom:9, hpStep:3},
    P:{name:'Paladin', hd:'1d10', min:{str:12,con:9,wis:13,cha:17}, prime:['str','cha'], xp2:2250, gold:'5d4',
       melee:true, lawfulGoodOnly:true,
       thac0:function(l){return 20-(l-1);},
       saves:function(l){return saveTable(l,'paladin');},
       hpDie:'d10', hpFixedFrom:9, hpStep:3},
    R:{name:'Ranger', hd:'1d10', min:{str:13,dex:13,con:14,wis:14}, prime:['str','dex','wis'], xp2:2250, gold:'5d4',
       melee:true, goodOnly:true, speciesEnemies:['goblin','orc','kobold','undead','giant','troll'],
       thac0:function(l){return 20-(l-1);},
       saves:function(l){return saveTable(l,'warrior');},
       hpDie:'d10', hpFixedFrom:9, hpStep:3},
    M:{name:'Mage', hd:'1d4', min:{int:9}, prime:['int'], xp2:2500, gold:'1d4+1',
       thac0:function(l){return 20-Math.floor((l-1)/3);},
       saves:function(l){return saveTable(l,'mage');},
       hpDie:'d4', hpFixedFrom:10, hpStep:2, noArmor:true},
    C:{name:'Cleric', hd:'1d8', min:{wis:9}, prime:['wis'], xp2:1500, gold:'3d6',
       thac0:function(l){return 20-2*Math.floor((l-1)/3);},
       saves:function(l){return saveTable(l,'priest');},
       hpDie:'d8', hpFixedFrom:9, hpStep:3},
    T:{name:'Thief', hd:'1d6', min:{dex:9}, prime:['dex'], xp2:1250, gold:'2d6',
       thac0:function(l){return 20-Math.floor((l-1)/2);},
       saves:function(l){return saveTable(l,'thief');},
       hpDie:'d6', hpFixedFrom:10, hpStep:2}
  };

  /* Group save tables: rows = level-1 (0..19), cols = paralyzation/poison/death,
     rod/staff/wand, petrification/polymorph, breath, spell. Values are d20 targets. */
  var SAVES = {
    // [par, rod, petr, breath, spell]
    warrior:[[14,16,15,17,17],[13,15,14,16,16],[12,14,13,15,15],[11,13,12,14,14],[10,12,11,13,13],
             [9,11,10,12,12],[8,10,9,11,11],[7,9,8,10,10],[6,8,7,9,9],[5,7,6,8,8],
             [4,6,5,7,7],[3,5,4,6,6],[2,4,3,5,5],[1,3,2,4,4],[0,2,1,3,3],
             [-1,1,0,2,2],[-2,0,-1,1,1],[-3,-1,-2,0,0],[-4,-2,-3,-1,-1],[-5,-3,-4,-2,-2]],
    priest:[[13,15,14,16,15],[12,14,13,15,14],[11,13,12,14,13],[10,12,11,13,12],[9,11,10,12,11],
            [8,10,9,11,10],[7,9,8,10,9],[6,8,7,9,8],[5,7,6,8,7],[4,6,5,7,6],
            [3,5,4,6,5],[2,4,3,5,4],[1,3,2,4,3],[0,2,1,3,2],[-1,1,0,2,1],
            [-2,0,-1,1,0],[-3,-1,-2,0,-1],[-4,-2,-3,-1,-2],[-5,-3,-4,-2,-3],[-6,-4,-5,-3,-4]],
    thief:[[13,15,15,17,16],[12,14,14,16,15],[11,13,13,15,14],[10,12,12,14,13],[9,11,11,13,12],
           [8,10,10,12,11],[7,9,9,11,10],[6,8,8,10,9],[5,7,7,9,8],[4,6,6,8,7],
           [3,5,5,7,6],[2,4,4,6,5],[1,3,3,5,4],[0,2,2,4,3],[-1,1,1,3,2],
           [-2,0,0,2,1],[-3,-1,-1,1,0],[-4,-2,-2,0,-1],[-5,-3,-3,-1,-2],[-6,-4,-4,-2,-3]],
    mage:[[16,13,15,17,13],[15,12,14,16,12],[14,11,13,15,11],[13,10,12,14,10],[12,9,11,13,9],
          [11,8,10,12,8],[10,7,9,11,7],[9,6,8,10,6],[8,5,7,9,5],[7,4,6,8,4],
          [6,3,5,7,3],[5,2,4,6,2],[4,1,3,5,1],[3,0,2,4,0],[2,-1,1,3,-1],
          [1,-2,0,2,-2],[0,-3,-1,1,-3],[-1,-4,-2,0,-4],[-2,-5,-3,-1,-5],[-3,-6,-4,-2,-6]],
    paladin:[[14,16,15,17,17],[13,15,14,16,16],[12,14,13,15,15],[11,13,12,14,14],[10,12,11,13,13],
             [9,11,10,12,12],[8,10,9,11,11],[7,9,8,10,10],[6,8,7,9,9],[5,7,6,8,8],
             [4,6,5,7,7],[3,5,4,6,6],[2,4,3,5,5],[1,3,2,4,4],[0,2,1,3,3],
             [-1,1,0,2,2],[-2,0,-1,1,1],[-3,-1,-2,0,0],[-4,-2,-3,-1,-1],[-5,-3,-4,-2,-2]]
  };
  var SAVE_NAMES = ['paralysis/poison/death','rod/staff/wand','petrification/polymorph','breath weapon','spell'];
  function saveTable(lvl, group){
    var t = SAVES[group]||SAVES.warrior;
    var row = t[Math.min(19, Math.max(0, lvl-1))];
    // paladin = warrior +2 (lower target is harder? AD&D: lower is better; +2 means easier) -> subtract 2
    if(group==='paladin') return row.map(function(v){return v-2;});
    return row.slice();
  }
  var SAVE_IDX = {paralysis:0, poison:0, death:0, rod:1, staff:1, wand:1, petrification:2, polymorph:2, breath:3, spell:4, gaze:4};
  // racial save bonuses: dwarf/gnome +1 all saves vs magic at lvl? keep simple: dwarf/gnome +1 vs spell & poison; halfling +1 vs poison
  function saveBonus(c, kind){
    var b = 0; var race = c.race;
    if(kind==='poison' && (race==='dwarf'||race==='gnome'||race==='halfling')) b+=1;
    if(kind==='spell' && (race==='gnome')) b+=1;
    if(kind==='spell' && c.cls==='P') b+=2;
    // WIS mental adjustment: WIS 15+ -> +1..+4 vs spells/paralysis (approx)
    var w = c.scores?c.scores.wis:10;
    if((kind==='spell'||kind==='paralysis') && w>=15) b += Math.min(4, Math.floor((w-12)/2));
    return b; // positive = easier (subtract from target)
  }

  /* ---------- XP / advancement ---------- */
  var XP_TABLE = { // first-level-up threshold per class level; generated style: XP needed to REACH level n
    F:[0,2000,4000,8000,16000,32000,64000,125000,250000,500000,1000000,1500000,2000000,2500000,3000000,3500000,4000000,4500000,5000000,6000000,7000000],
    P:[0,2250,4500,9000,18000,36000,72000,140000,280000,560000,1120000,1680000,2240000,2800000,3360000,3920000,4480000,5040000,5600000,6400000,7200000],
    R:[0,2250,4500,9000,18000,36000,72000,140000,280000,560000,1120000,1680000,2240000,2800000,3360000,3920000,4480000,5040000,5600000,6400000,7200000],
    M:[0,2500,5000,10000,20000,40000,80000,160000,320000,640000,1280000,1920000,2560000,3200000,3840000,4480000,5120000,5760000,6400000,7200000,8000000],
    C:[0,1500,3000,6000,12000,24000,48000,96000,192000,384000,768000,1536000,2304000,3072000,3840000,4608000,5376000,6144000,6912000,7680000,8448000],
    T:[0,1250,2500,5000,10000,20000,40000,80000,160000,320000,640000,1280000,1920000,2560000,3200000,3840000,4480000,5120000,5760000,6400000,7040000]
  };
  function xpForLevel(cls, lvl){ return (XP_TABLE[cls]||XP_TABLE.F)[Math.min(lvl,20)]; }
  function nextLevelXp(c){ return xpForLevel(c.cls, Math.min(20, c.lvl+1)); }
  // cap: cannot gain more than one level below the level-two-ahead threshold
  function xpCap(c){
    var t2 = xpForLevel(c.cls, Math.min(20, c.lvl+2));
    return Math.max(0, t2 - xpForLevel(c.cls, c.lvl+1) - 1 + xpForLevel(c.cls,c.lvl));
  }
  function canLevel(c){ return c.lvl<20 && c.xp >= xpForLevel(c.cls, c.lvl+1); }
  function hpGainOnLevel(cls, lvl){ // level being GAINED (new level)
    if(lvl<= (cls==='M'||cls==='T'?10:9)) return null; // rolled instead
    return cls==='M'?2 : cls==='T'?2 : 3;
  }

  /* ---------- spell slots ---------- */
  // returns array of slot counts index 0..8 for spell levels 1..9
  function spellSlots(cls, lvl){
    var s=[0,0,0,0,0,0,0,0,0];
    if(cls==='M'){
      var M=[[0],[4,2],[4,3],[4,3,2],[5,4,3,1],[5,4,3,2],[5,4,3,3,1],[6,5,3,3,2],[6,5,4,3,3,1],[6,5,4,4,3,2],[7,6,5,4,3,2,1],[7,6,5,4,4,3,2],[8,7,6,5,4,3,2,1],[8,7,6,5,5,4,3,2,1],[9,8,7,6,5,4,3,3,1],[9,8,7,6,5,5,4,3,2],[10,9,8,7,6,5,5,4,3],[10,9,8,7,6,6,5,4,3,1],[11,10,9,8,7,7,6,5,4,2],[11,10,9,8,7,7,6,5,4,3,1],[12,11,10,9,8,8,7,6,5,4,2]];
      // index lvl-1; lvl1 -> [4,2]? mage lvl1 has 4 lvl1 2 lvl2? classic: 1st lvl mage: 4 1st, 2 2nd. ok
      var row = M[Math.min(21,lvl+1)-1] || M[0];
      // simpler: build manually
      s=[0,0,0,0,0,0,0,0,0];
      var tbl={1:[4,2],2:[4,3],3:[4,3,2],4:[5,4,3,1],5:[5,4,3,2],6:[5,4,3,3,1],7:[6,5,3,3,2],8:[6,5,4,3,3,1],9:[6,5,4,4,3,2],10:[7,6,5,4,3,2,1],11:[7,6,5,4,4,3,2],12:[8,7,6,5,4,3,2,1],13:[8,7,6,5,5,4,3,2,1],14:[9,8,7,6,5,4,3,3,1],15:[9,8,7,6,5,5,4,3,2],16:[10,9,8,7,6,5,5,4,3],17:[10,9,8,7,6,6,5,4,3,1],18:[11,10,9,8,7,7,6,5,4,2],19:[11,10,9,8,7,7,6,5,4,3,1],20:[12,11,10,9,8,8,7,6,5,4,2]};
      var r = tbl[lvl]||tbl[1];
      for(var i=0;i<r.length;i++) s[i]=r[i];
      return s;
    }
    if(cls==='C'||cls==='P'){
      // priest slots: level -> per-spell-level counts
      var P={1:[0,3,0,0,0,0,0,0,0],2:[0,4,0,0,0,0,0,0,0],3:[0,4,2,0,0,0,0,0,0],4:[0,4,3,0,0,0,0,0,0],
        5:[0,5,3,0,0,0,0,0,0],6:[0,5,4,0,0,0,0,0,0],7:[0,5,4,3,0,0,0,0,0],8:[0,5,4,3,0,0,0,0,0],
        9:[0,6,5,4,0,0,0,0,0],10:[0,6,5,4,3,0,0,0,0],11:[0,6,5,4,3,0,0,0,0],12:[0,6,5,4,4,0,0,0,0],
        13:[0,6,5,4,4,3,0,0,0],14:[0,6,5,4,4,3,0,0,0],15:[0,6,5,4,4,4,0,0,0],16:[0,6,5,4,4,4,3,0,0],
        17:[0,6,5,4,4,4,3,0,0],18:[0,6,5,4,4,4,3,3,0],19:[0,6,5,4,4,4,3,3,0],20:[0,6,5,4,4,4,3,3,1]};
      var pr = P[lvl]||P[1];
      s=pr.slice();
      if(cls==='P'){ // paladin casts at clamp(lvl-8,1,9) using cleric table of that level
        var cl = Math.min(20, Math.max(1, lvl-8));
        var pr2 = P[cl];
        s = pr2.slice();
      }
      return s;
    }
    return s;
  }

  /* ---------- thief skills ---------- */
  function thiefSkill(c, name){
    if(c.cls!=='T') return 0;
    var base = {openLocks:30, findTraps:30, moveSilent:25, hideInShadows:20, hearNoise:25, readLanguages:0, climbWalls:0, pickPockets:15}[name]||0;
    if(name==='readLanguages') base=0; if(name==='climbWalls') base=0; if(name==='pickPockets') base=15;
    // scale by level: roughly +3%/lvl after 1
    var pct = base + (c.lvl-1)*3;
    pct += Math.floor((c.scores.dex-10)/2)*3;
    var race=c.race;
    if(race==='halfling') pct+=5; if(race==='elf'||race==='halfelf') pct+=5; if(race==='dwarf') pct+=-5;
    if(race==='gnome') pct+=5;
    return Math.max(0, Math.min(95, pct));
  }
  function backstabMult(lvl){ return lvl>=13?5 : lvl>=9?4 : lvl>=5?3 : 2; }

  /* ---------- character creation ---------- */
  var ABILITIES=['str','dex','con','int','wis','cha'];
  function rollAbility(){ var t=99,vals=[]; for(var i=0;i<4;i++) vals.push(roll('1d6')); vals.sort(function(a,b){return b-a;}); return vals[0]+vals[1]+vals[2]+vals[3]; }
  function rollScores(){ var s={}; for(var i=0;i<ABILITIES.length;i++) s[ABILITIES[i]]=rollAbility(); return s; }

  function canBeClass(race, cls, scores, align){
    var rc = RACES[race], cc = CLASSES[cls];
    if(rc.classes.indexOf(cls)<0) return 'That race cannot be a '+cc.name+'.';
    if(cc.lawfulGoodOnly && !(align==='LG')) return 'Paladins must be lawful good.';
    if(cc.goodOnly && !(align==='LG'||align==='NG'||align==='CG')) return 'Rangers must be good.';
    for(var k in cc.min){ if((scores[k]||0) < cc.min[k]) return cc.name+' requires '+ABILITIES.indexOf(k)>=0?abilityName(k)+' '+cc.min[k]+'+':''; }
    // racial bounds (raw)
    for(var a of ABILITIES){
      var v=scores[a];
      if(v>rc.max[a]) return race+' cannot have '+abilityName(a)+' above '+rc.max[a]+'.';
      if(v<rc.min[a]) return race+' cannot have '+abilityName(a)+' below '+rc.min[a]+'.';
    }
    return null;
  }
  function abilityName(k){ return {str:'STR',dex:'DEX',con:'CON',int:'INT',wis:'WIS',cha:'CHA'}[k]; }

  var RACE_NAMES={'':[],'F':['Fighter'],'P':['Paladin'],'R':['Ranger'],'M':['Mage'],'C':['Cleric'],'T':['Thief']};
  var ALIGNMENTS=['LG','NG','CG','LN','N','CN','LE','NE','CE'];
  var ALIGN_NAMES={LG:'Lawful Good',NG:'Neutral Good',CG:'Chaotic Good',LN:'Lawful Neutral',N:'Neutral',CN:'Chaotic Neutral',LE:'Lawful Evil',NE:'Neutral Evil',CE:'Chaotic Evil'};

  /* Build a character object. opts: {name,race,cls,align,color,scores,fighterSpec,speciesEnemy, pregenerated}
     Advances to target level, rolls hp, assigns starting gold. */
  function makeCharacter(opts){
    opts = opts||{};
    var race=opts.race||'human', cls=opts.cls||'F', align=opts.align||'N';
    var rc=RACES[race], cc=CLASSES[cls];
    var scores = opts.scores ? JSON.parse(JSON.stringify(opts.scores)) : rollScores();
    // apply racial adjustments
    for(var a of ABILITIES) scores[a]+=rc.adj[a];
    var c={
      id:uid(), name:opts.name||'Nameless', race:race, cls:cls, align:align,
      color:opts.color||'#888', scores:scores, strx:null,
      lvl:1, xp:0, hp:1, maxhp:1,
      eq:{melee:null,missile:null,armor:null,shield:null,ring1:null,ring2:null,cloak:null,boots:null,gloves:null,belt:null,neck:null,charm:null},
      inv:[], spec:opts.fighterSpec||null, foe:opts.speciesEnemy||'goblin',
      book:[], prep:{}, mem:{}, fx:{}, poison:null,
      dead:false, layUsed:false, lost:false,
      created:true
    };
    // STR 18 percentile for warriors
    if((cls==='F'||cls==='P'||cls==='R') && scores.str===18){
      c.strx = 86 + Math.floor(Math.random()*15); // 86..100 (18/00..18/15)
    }
    // first level hp = full die + CON mod
    var conMod = mod(scores.con);
    var hp = roll(cc.hpDie) + conMod; if(hp<1) hp=1;
    c.hp=c.maxhp=hp;
    c.gold = roll(cc.gold);
    // mage starting spells
    if(cls==='M'){ c.book=['magic_missile','sleep','burning_hands','armor','shield']; }
    advanceTo(c, opts.targetLevel||1, {pregenerated:opts.pregenerated});
    return c;
  }
  function uid(){ return 'c'+Date.now().toString(36)+Math.floor(Math.random()*1e6).toString(36); }
  function advanceTo(c, target, opts){
    opts=opts||{};
    while(c.lvl < target){
      var newLvl = c.lvl+1;
      var gain = hpGainOnLevel(c.cls, newLvl);
      if(gain!=null){ c.maxhp += gain; c.hp += gain; }
      else {
        // rolled HD + CON through lvl 9 warriors/priests, 10 thieves/mages
        var lim = (c.cls==='F'||c.cls==='P'||c.cls==='R'||c.cls==='C')?9:10;
        if(newLvl<=lim){ var g = roll(CLASS_DIE[c.cls]) + mod(c.scores.con); c.maxhp += Math.max(1,g); c.hp += Math.max(1,g); }
        else { c.maxhp += hpGainOnLevel(c.cls,newLvl)||3; c.hp += hpGainOnLevel(c.cls,newLvl)||3; }
      }
      c.lvl = newLvl;
      if(c.lvl===3 && c.cls==='P'){} // nothing special
      if(c.cls==='M' && newLvl>1){
        // mage gains one new spell per level — choose later; flag eligible
        c.fx.newSpells=(c.fx.newSpells||0)+1;
      }
    }
    if(c.lvl>=1) c.hp=Math.min(c.hp,c.maxhp);
  }
  var CLASS_DIE={F:'1d10',P:'1d10',R:'1d10',M:'1d4',C:'1d8',T:'1d6'};

  /* ---------- derived stats ---------- */
  function thac0(c){ return CLASSES[c.cls].thac0(c.lvl); }
  function attackBonus(c){
    var b = 0;
    if(c.cls==='F'||c.cls==='P'||c.cls==='R'){
      b += strMod(c);
      if(c.spec && wieldedMatchesSpec(c)) b += 1;
    } else if(c.cls==='M') b += mod(c.scores.int);
    else if(c.cls==='C'||c.cls==='P') b += mod(c.scores.wis);
    else if(c.cls==='T') b += Math.floor((c.scores.dex-10)/3);
    // magic weapon bonus added elsewhere via item lookup
    return b;
  }
  function meleeHitBonus(c){
    var w = wieldedWeapon(c);
    var b = attackBonus(c) + (w?w.hit||0:0);
    // elf sword bonus, dwarf/gnome/human? keep elf +1 vs swords/bows, halfling sling
    if((c.race==='elf'||c.race==='halfelf') && w && /sword|bow/i.test(w.id+' '+w.name)) b+=1;
    if(c.race==='halfling' && w && /sling|dart|thrown/i.test(w.id+' '+w.name)) b+=1;
    return b;
  }
  function meleeDmgBonus(c){
    var w=wieldedWeapon(c), b=0;
    if(c.cls==='F'||c.cls==='P'||c.cls==='R') b += strMod(c);
    if(c.cls==='C') b += mod(c.scores.wis);
    if(c.cls==='M') b += mod(c.scores.int);
    if(w && w.dmg) b += (w.dmgBonus||0);
    return b;
  }
  function acOf(c){
    var base=10, dex=0;
    // armor
    var armor = equippedItem(c,'armor');
    if(armor){ base = armor.ac!=null?armor.ac:armor.baseAc; if(armor.plus) base-=armor.plus; }
    else if(c.cls==='M'){ base = 10; }
    // shield usable?
    var sh = equippedItem(c,'shield');
    if(sh && canUseShield(c)){ base -= (1 + (sh.plus||0)); }
    // dex defense: full if no armor/light, limited otherwise
    var armorClass = armor? armor.weight||'m':'n';
    var dexCap = armorClass==='n'?99 : armorClass==='l'?8 : armorClass==='m'?4 : 0;
    dex = Math.min(mod(c.scores.dex), dexCap);
    // magic AC from rings/cloak/boots etc via fx
    var magic=0;
    forEachEquipped(c,function(it){ if(it.acBonus) magic-=it.acBonus; });
    var total = base + dex - magic;
    // temporary spells e.g. armor spell sets AC 6 field
    if(c.fx.armorAc!=null && c.fx.armorAc>0) total=Math.min(total,6+ (dex>0?0:0));
    return total;
  }
  function canUseShield(c){ return !(c.cls==='M'); }
  function movement(c){ return RACES[c.race].mv; }
  function forEachEquipped(c,fn){ for(var k in c.eq){ var id=c.eq[k]; if(id){ var it=(typeof id==='object')?id:DB.item(id); if(it) fn(it,k); } } }
  function equippedItem(c,slot){ var id=c.eq[slot]; return id?DB.item(id):null; }
  function itemInSlot(c,slot){ return c.eq[slot]||null; }
  function wieldedWeapon(c){ return equippedItem(c,'melee')||equippedItem(c,'missile')||{id:'unarmed',name:'Fists',dmg:'1d2',melee:true}; }
  function wieldedMatchesSpec(c){ var w=wieldedWeapon(c); return c.spec && w && specMatches(c.spec,w); }
  function specMatches(spec,w){
    var s=spec.toLowerCase(), id=(w.id+' '+(w.name||'')).toLowerCase();
    var fam={long_sword:['long sword','longsword','broadsword'], short_sword:['short sword','shortsword','dagger'],
      broad_sword:['broad sword','broadsword','long sword','longsword'], two_hand_sword:['two-handed','two handed','bastard'],
      mace:['mace','morning star','flail'], axe:['axe','battle axe','war hammer','halberd'],
      spear:['spear','pike','lance'], staff:['staff','quarterstaff']};
    var keys=Object.keys(fam);
    for(var i=0;i<keys.length;i++) if(s===keys[i]||s===keys[i].replace(/_/g,' ')){
      return fam[keys[i]].some(function(k){return id.indexOf(k)>=0;});
    }
    return false;
  }
  function attacksPerRound(c){
    if(c.cls==='F'||c.cls==='P'||c.cls==='R'){
      if(c.lvl>=13) return 2;
      if(c.lvl>=7) return 1.5;
      return 1;
    }
    return 1;
  }
  function turnLevel(c){ // paladin/cleric turning level
    if(c.cls==='C') return c.lvl;
    if(c.cls==='P') return c.lvl<3?0:c.lvl-2;
    return 0;
  }
  function layHandsPool(c){ return c.cls==='P'? c.lvl*2 : 0; }
  function layHandsLeft(c){ return c.layUsed?0:layHandsPool(c); }
  function paladinCastLevel(c){ return Math.max(1, Math.min(9, c.lvl-8)); }

  /* ---------- misc rules ---------- */
  function isUndead(m){ return m.tags && m.tags.indexOf('undead')>=0; }
  function hdOf(m){ // "4.3"->4d8+3, "0.5"->1d4, "0.9"->1d8-1
    var v=m.hd;
    if(typeof v==='number' && v<1 && v>0){
      if(v===0.5) return '1d4';
      return '1d'+Math.max(4, Math.round(10*v));
    }
    if(typeof v==='string' && v.indexOf('d')>=0) return v;
    if(typeof v==='number'){ var whole=Math.floor(v), frac=v-whole;
      if(frac>0.7) return whole+'d8+'+Math.round(frac*10);
      if(frac>0.4) return whole+'d8+'+Math.round(frac*10);
      if(frac>0.1) return whole+'d8';
      return whole+'d8';
    }
    return '1d8';
  }
  function hdCount(m){ var d=parseDice(hdOf(m)); return d.n; }

  return {roll:roll, rollFixed:rollFixed, parseDice:parseDice, avgDice:avgDice,
    mod:mod, RACES:RACES, CLASSES:CLASSES, saveTable:saveTable, SAVE_NAMES:SAVE_NAMES, saveBonus:saveBonus,
    SAVE_IDX:SAVE_IDX, XP_TABLE:XP_TABLE, xpForLevel:xpForLevel, nextLevelXp:nextLevelXp, xpCap:xpCap,
    canLevel:canLevel, hpGainOnLevel:hpGainOnLevel, spellSlots:spellSlots,
    thiefSkill:thiefSkill, backstabMult:backstabMult, rollAbility:rollAbility, rollScores:rollScores,
    canBeClass:canBeClass, abilityName:abilityName, ALIGNMENTS:ALIGNMENTS, ALIGN_NAMES:ALIGN_NAMES,
    makeCharacter:makeCharacter, advanceTo:advanceTo, uid:uid,
    thac0:thac0, attackBonus:attackBonus, meleeHitBonus:meleeHitBonus, meleeDmgBonus:meleeDmgBonus,
    acOf:acOf, canUseShield:canUseShield, movement:movement, equippedItem:equippedItem,
    itemInSlot:itemInSlot, wieldedWeapon:wieldedWeapon, wieldedMatchesSpec:wieldedMatchesSpec, specMatches:specMatches,
    attacksPerRound:attacksPerRound, turnLevel:turnLevel, layHandsPool:layHandsPool, layHandsLeft:layHandsLeft,
    paladinCastLevel:paladinCastLevel, isUndead:isUndead, hdOf:hdOf, hdCount:hdCount, strScore:strScore, strMod:strMod};
})();
