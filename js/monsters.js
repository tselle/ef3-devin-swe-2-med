/* monsters.js — wider creature catalogue; constructs stat blocks from HD and
   overrides. Source for generated encounters as well as the bestiary.
   Namespace: MON. Extends DB.MONSTERS. */
'use strict';
var MON = (function(){

  var M = DB.MONSTERS;
  function add(id,def){ if(!M[id]){ def.id=id; M[id]=def; } return M[id]; }

  /* ---- programmatic bestiary expansion ----
     Families: [prefix, name, hd, ac, mv, thac0, atk, xp, gold, tags, size] */
  var FAMS = [
    // beasts by HD
    ['rat','Giant Rat',0.5,7,12,19,['1d3'],4,'1d4',['beast','vermin'],'S'],
    ['snake','Giant Snake',2,7,12,18,['1d6','1d4poison'],14,'1d6',['beast','poison'],'M'],
    ['scorpion','Giant Scorpion',3,3,9,17,['1d6','1d4poison'],25,'1d6',['arachnid','poison'],'M'],
    ['lizard','Giant Lizard',3,4,9,17,['1d8'],22,'1d6',['beast'],'M'],
    ['ape','Giant Ape',4,5,12,16,['2d4'],45,'2d6',['beast'],'L'],
    ['croc','Giant Crocodile',5,3,6,15,['2d6','1d4grapple'],80,'3d6',['beast'],'G'],
    ['elephant','Elephant',8,3,12,12,['3d8'],250,'5d6',['beast'],'G'],
    ['rhino2','Rhinoceros',5,2,12,16,['2d6'],60,'2d6',['beast'],'L'],
    ['stag','Giant Stag',3,6,15,17,['1d8','1d4'],30,'2d6',['beast'],'L'],
    ['goat','Giant Goat',2,7,12,18,['1d6'],12,'1d6',['beast'],'M'],
    ['boar2','Boar',3,4,12,17,['1d8'],18,'1d6',['beast'],'M'],
    ['wolf2','Winter Wolf',5,3,15,15,['1d8fire','1d8cold'],95,'3d6',['beast','cold'],{elem:['cold'],breath:'cold'},'L'],
    // humanoids
    ['kobold_s','Kobold Slinger',1,7,12,18,['1d4'],8,'2d6',['humanoid','kobold'],{ranged:'1d6'},'S'],
    ['kobold_lord','Kobold Lord',3,5,9,16,['1d6','1d4'],45,'5d6',['humanoid','kobold','leader'],{leader:true},'M'],
    ['goblin_sh','Goblin Shaman',2,6,9,17,['1d6','spells'],30,'4d6',['humanoid','goblin'],{caster:2,list:'priest'},'M'],
    ['orc_elite','Orc Elite',2,4,9,17,['1d8','1d6'],35,'4d6',['humanoid','orc'],{leader:true},'M'],
    ['ogre_mage','Ogre Mage',6,4,9,14,['1d8','spells'],200,'8d6',['giant','ogre','caster'],{caster:5,list:'mage',leader:true},'L'],
    ['troll2','Ice Troll',7,4,12,14,['2d6','1d6cold'],180,'7d6',['giant','troll'],{regen:true,elem:['cold'],breath:'cold'},'L'],
    ['hill_giant2','Stone Giant',8,0,9,13,['3d8'],300,'10d6',['giant'],{mr:true},'G'],
    ['frost_giant','Frost Giant',9,0,9,12,['3d8','1d6cold'],450,'12d6',['giant'],{elem:['cold'],breath:'cold'},'G'],
    ['fire_giant','Fire Giant',9,0,12,12,['3d8fire','1d8'],500,'12d6',['giant','fire'],{elem:['fire'],breath:'fire'},'G'],
    ['storm_giant','Storm Giant',10,0,12,11,['4d8','1d8'],700,'15d6',['giant','lightning'],{elem:['lightning'],breath:'lightning'},'G'],
    ['cloud_giant','Cloud Giant',11,0,12,10,['4d8','1d10'],900,'20d6',['giant'],{mr:true},'G'],
    ['titan','Titan',13,0,12,8,['6d8'],2000,'50d6',['giant'],{mr:true,legendary:true},'G'],
    // undead variants
    ['skeletal','Skeletal Warrior',2,7,12,17,['1d8'],14,'3d6',['undead','skeleton'],{hpDie:'1d8'},'M'],
    ['bone','Bone Golem',8,0,6,12,['2d8'],300,'8d6',['construct','undead'],{slow:true},'L'],
    ['flesh_golem','Flesh Golem',8,4,6,12,['2d8','1d4acid'],280,'8d6',['construct'],{acid:true},'L'],
    ['stone_golem','Stone Golem',9,0,6,11,['3d8'],400,'10d6',['construct'],{slow:true},'L'],
    ['iron_golem','Iron Golem',10,0,6,10,['3d8','1d6'],600,'15d6',['construct'],{mr:true,slow:true},'L'],
    ['clay','Clay Golem',9,2,6,11,['2d8','1d4'],350,'10d6',['construct'],{slow:true},'L'],
    ['carrion','Carrion Crawler',3,3,9,17,['1d4','1d4poison'],35,'3d6',['insect','poison'],{poison:true},'M'],
    ['rust2','Rust Monster',3,2,6,17,['1d4rust'],60,'4d6',['construct','rust'],{rust:true},'M'],
    // fiends
    ['imp','Imp',1,2,12,18,['1d4','sting'],10,'2d6',['fiend','imp'],{poison:true},'S'],
    ['quasit','Quasit',2,2,15,17,['1d4','1d4poison'],18,'3d6',['fiend','quasit'],{poison:true},'S'],
    ['satyr','Satyr',3,7,12,17,['1d6'],30,'4d6',['fiend','satyr'],{charm:true},'M'],
    ['succubus','Succubus',5,0,12,14,['1d4','energy'],120,'6d6',['fiend','succubus'],{charm:true,drain:true},'M'],
    ['incubus','Incubus',6,0,12,13,['2d4','energy'],250,'8d6',['fiend','incubus'],{charm:true,drain:true},'M'],
    ['balor','Balor',10,0,12,9,['4d10','whip'],1500,'30d6',['fiend','balor'],{mr:true,legendary:true,fire:true},'G'],
    ['marilith','Marilith',10,3,12,10,['3d8','6arms'],1200,'25d6',['fiend','marilith'],{mr:true},'L'],
    ['vrock','Vrock',8,0,12,11,['2d8','1d8'],500,'15d6',['fiend','vrock'],{mr:true,stink:true},'L'],
    ['hezrou','Hezrou',9,0,9,10,['3d8','stink'],800,'18d6',['fiend','hezrou'],{mr:true,stink:true},'L'],
    ['glabrezu','Glabrezu',11,0,12,9,['4d8','tentacles'],1400,'25d6',['fiend','glabrezu'],{mr:true},'L'],
    ['nalfeshnee','Nalfeshnee',10,0,12,10,['3d8','1d8'],1100,'20d6',['fiend','nalfeshnee'],{mr:true,charm:true},'L'],
    ['bulezau','Bulezau',10,0,12,10,['3d8','1d8'],1000,'20d6',['fiend','bulezau'],{mr:true},'L'],
    // dragons young/adult variety
    ['young_red','Young Red Dragon',7,3,12,14,['2d8fire','1d8'],350,'8d6',['dragon','fire'],{elem:['fire'],breath:'fire'},'L'],
    ['young_blue','Young Blue Dragon',7,4,12,14,['2d8cold','1d8'],350,'8d6',['dragon','cold'],{elem:['cold'],breath:'cold'},'L'],
    ['young_green','Young Green Dragon',7,4,12,14,['2d6poison','1d8'],350,'8d6',['dragon','poison'],{poison:true,breath:'poison'},'L'],
    ['young_black','Young Black Dragon',7,5,12,14,['2d6fire','1d8'],330,'8d6',['dragon','fire'],{elem:['fire'],breath:'fire'},'L'],
    ['young_white','Young White Dragon',7,4,12,14,['2d8cold','1d8'],340,'8d6',['dragon','cold'],{elem:['cold'],breath:'cold'},'L'],
    ['young_brass','Young Brass Dragon',7,5,12,14,['2d6fire','1d8'],360,'8d6',['dragon','fire','holy'],{elem:['fire'],breath:'fire',holy:true},'L'],
    ['young_bronze','Young Bronze Dragon',7,5,12,14,['2d8lightning','1d8'],370,'8d6',['dragon','lightning'],{elem:['lightning'],breath:'lightning'},'L'],
    ['young_copper','Young Copper Dragon',7,5,12,14,['2d6acid','1d8'],350,'8d6',['dragon','acid'],{elem:['acid'],breath:'acid'},'L'],
    ['young_silver','Young Silver Dragon',7,3,12,14,['2d8cold','1d8'],380,'8d6',['dragon','cold','holy'],{elem:['cold'],breath:'cold',holy:true},'L'],
    ['young_gold','Young Gold Dragon',7,3,12,14,['2d8fire','1d8'],400,'8d6',['dragon','fire','holy'],{elem:['fire'],breath:'fire',holy:true},'L'],
    ['adult_white2','Adult White Dragon',10,2,12,10,['3d10cold','2d8'],950,'20d6',['dragon','cold'],{elem:['cold'],breath:'cold'},'G'],
    ['adult_black2','Adult Black Dragon',10,2,12,10,['3d8fire','2d6'],900,'20d6',['dragon','fire'],{elem:['fire'],breath:'fire'},'G'],
    ['adult_green2','Adult Green Dragon',10,2,12,10,['2d10poison','2d6'],950,'20d6',['dragon','poison'],{poison:true,breath:'poison'},'G'],
    ['adult_brass2','Adult Brass Dragon',10,0,12,10,['3d10fire','2d8'],1000,'22d6',['dragon','fire','holy'],{elem:['fire'],breath:'fire',holy:true},'G'],
    ['adult_bronze2','Adult Bronze Dragon',10,1,12,10,['4d10lightning','2d8'],1000,'22d6',['dragon','lightning'],{elem:['lightning'],breath:'lightning'},'G'],
    ['adult_copper2','Adult Copper Dragon',10,1,12,10,['4d10acid','2d8'],980,'20d6',['dragon','acid'],{elem:['acid'],breath:'acid'},'G'],
    ['adult_silver2','Adult Silver Dragon',10,0,12,10,['3d10cold','2d8'],980,'20d6',['dragon','cold','holy'],{elem:['cold'],breath:'cold',holy:true},'G'],
    ['adult_gold2b','Adult Gold Dragon',10,0,12,10,['4d10fire','2d8'],1100,'25d6',['dragon','fire','holy'],{elem:['fire'],breath:'fire',holy:true},'G'],
    ['ancient_red','Ancient Red Dragon',11,0,12,9,['4d10fire','2d8'],1600,'40d6',['dragon','fire','legendary'],{elem:['fire'],breath:'fire',legendary:true},'G'],
    ['ancient_black','Ancient Black Dragon',11,0,12,9,['4d8fire','2d8'],1500,'40d6',['dragon','fire','legendary'],{elem:['fire'],breath:'fire',legendary:true},'G'],
    // elemental & planar
    ['air_elem','Air Elemental',7,0,12,14,['2d8'],200,'8d6',['elemental','air'],{immune:['lightning']},'L'],
    ['earth_elem','Earth Elemental',8,0,6,12,['2d8','1d6'],300,'10d6',['elemental','earth'],{slow:true},'L'],
    ['water_elem','Water Elemental',7,5,6,14,['2d8','drown'],250,'8d6',['elemental','water'],{drown:true},'L'],
    ['ice_elem','Ice Elemental',7,3,6,13,['2d8cold','1d4'],280,'9d6',['elemental','cold'],{elem:['cold'],breath:'cold'},'L'],
    ['magma','Magma Elemental',8,0,6,12,['2d8fire','1d6'],350,'10d6',['elemental','fire'],{elem:['fire']},'L'],
    ['shadow2','Shadow',3,8,12,17,['1d4'],30,'3d6',['undead','shadow'],{drain:true},'M'],
    // aberrations
    ['beholder','Beholder',8,0,3,12,['5eye','paralyze'],500,'15d6',['aberration','beholder'],{paralyze:true,mr:true},'M'],
    ['illithid','Illithid',7,0,12,12,['1d4','mindblast'],400,'12d6',['aberration','illithid'],{mindblast:true,mr:true},'M'],
    ['mind_flayer','Mind Flayer',7,0,12,12,['1d6','mindblast'],450,'15d6',['aberration','mindflayer'],{mindblast:true,mr:true},'L'],
    [' Gibbering','Gibbering Mouther',6,8,1,13,['1d6','confusion'],300,'10d6',['aberration','ooze'],{confusion:true},'L'],
    ['rust3','Rust Monster',3,2,6,17,['1d4rust'],60,'4d6',['construct','rust'],{rust:true},'M'],
    // plants & weird
    ['treant','Treant',8,2,6,13,['2d8'],400,'10d6',['plant','treant'],{slow:true,legendary:false},'L'],
    ['violet_fungus','Violet Fungus',3,7,1,18,['1d4'],20,'2d6',['plant','fungus'],{stationary:true},'M'],
    ['shrieker','Shrieker',2,7,0,18,[],10,'1d6',['plant','shrieker'],{alarm:true},'M'],
    ['owlbear2','Owlbear',5,4,12,16,['2d6'],60,'2d6',['beast','owlbear'],'L'],
    ['displacer2','Displacer Beast',4,3,15,15,['1d8'],70,'5d6',['beast','displacer'],{displace:true},'L'],
    ['rust4','Rust Monster',3,2,6,17,['1d4rust'],60,'4d6',['construct','rust'],{rust:true},'M']
  ];
  FAMS.forEach(function(f){
    var id=f[0].trim(), name=f[1], hd=f[2], ac=f[3], mv=f[4], thac0=f[5], atk=f[6], xp=f[7], gold=f[8], tags=f[9];
    var extra={}, size='M';
    if(typeof f[10]==='object' && f[10]!==null){ extra=f[10]; size=f[11]||'M'; }
    else if(typeof f[10]==='string'){ size=f[10]; }
    var hdVal = hd<1? '0.5' : (hd%1? hd.toFixed(1) : hd);
    add(id,{name:name,hd:hdVal,ac:ac,mv:mv,thac0:thac0,atk:atk,xp:xp,gold:gold,tags:tags,size:size});
    if(extra) Object.assign(M[id],extra);
  });

  // fix malformed ids
  if(M[' Gibbering']){ M['gibbering']=M[' Gibbering']; delete M[' Gibbering']; }
  // dedupe
  ['rust_monster','rust2','rust3','rust4'].forEach(function(id,i){ if(i>0&&M[id]){ M[id].name='Rust Monster'; } });
  ['owlbear','owlbear2'].forEach(function(id){ if(M[id]) M[id].name='Owlbear'; });
  ['shadow','shadow2'].forEach(function(id){ if(M[id]) M[id].name='Shadow'; });
  ['adult_white','adult_white2','adult_black','adult_black2','adult_green','adult_green2','adult_brass','adult_brass2','adult_bronze','adult_bronze2','adult_copper','adult_copper2','adult_silver','adult_silver2','adult_gold','adult_gold2','adult_gold2b'].forEach(function(id){ if(M[id]){ var n=M[id].name; M[id].name=n; }});

  /* ---- generated leader factory ---- */
  var LEADER_NAMES=['Vorgath','Morgrath','Zelthis','Karkath','Thraxis','Mordane','Xyphos','Grimnal','Skarn','Volthis','Durgan','Ashkar','Nyxar','Rathul','Koboldar','Vhalis','Mirelle','Thornax','Grizzle','Fangmor'];
  var LEADER_TITLES=['the Ravenous','the Ashen','the Unholy','the Ravager','the Defiler','the Hollow','the Dire','the Pale','the Iron','the Howling','the Cursed','the Merciless'];
  function leader(baseId, tier, rng){
    rng = rng||Math.random;
    var base = M[baseId] || M['goblin'];
    var name = LEADER_NAMES[Math.floor(rng()*LEADER_NAMES.length)]+' '+LEADER_TITLES[Math.floor(rng()*LEADER_TITLES.length)];
    var lvl = Math.max(1, tier||1);
    var id = 'gen_'+baseId+'_'+lvl+'_'+Math.floor(rng()*1e6);
    var hdBonus = Math.min(4, Math.floor(lvl/4));
    var m = Object.assign({}, base);
    m.id=id; m.name=name; m.leader=true; m.generated=true;
    // maximize hp, morale, double xp
    m.xp = Math.round((m.xp||10)*2);
    m.gold = (m.gold||'2d6');
    m.morale = Math.max(m.morale||8,16);
    m.lore = name+' — a named terror of the deep.';
    // boost hd slightly
    var hdNum = parseFloat(m.hd)||1;
    m.hd = (hdNum+hdBonus).toFixed(1);
    return m;
  }

  function byId(id){ return M[id]||null; }
  function all(){ return M; }

  return {leader:leader, byId:byId, all:all};
})();
