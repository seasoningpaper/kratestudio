export const OWNER_BUILDING={hina:'flower-shop',mugi:'bakery',shiori:'books',sora:'sora-home',aki:'store',gen:'workshop'};
export const INTERIORS={
 home:{name:'窗邊小屋',shop:null,style:'wood',owner:null},
 'flower-shop':{name:'日菜花店',shop:'flowers',style:'tatami',owner:'hina',props:[['counter',192,184],['flowerShelf',64,128],['flowerShelf',104,128],['flowerShelf',288,128],['flowerShelf',328,128],['vase',56,204],['plant',312,224],['pot',272,214],['rug',192,226]]},
 books:{name:'詩織書店',shop:'books',style:'wood',owner:'shiori',props:[['counter',280,200],['bookshelf',56,128],['bookshelf',96,128],['bookshelf',136,128],['bookshelf',288,128],['bookshelf',328,128],['table',160,194],['chair',150,220],['chair',184,220],['lamp',240,128],['rug',164,222]]},
 store:{name:'阿紀雜貨店',shop:'store',style:'wood',owner:'aki',props:[['counter',248,182],['cash',264,167],['cabinet',64,128],['cabinet',104,128],['pot',54,192],['crate',96,192],['crate',128,192],['shelf',320,128],['plant',328,222],['rug',232,224]]},
 bakery:{name:'小麥烘焙屋',shop:'bakery',style:'wood',owner:'mugi',props:[['counter',192,184],['stove',80,132],['cabinet',128,128],['table',288,190],['chair',268,216],['chair',308,216],['basket',328,130],['lamp',56,224],['rug',192,226]]},
 cafe:{name:'木葉茶屋',shop:'bakery',style:'tatami',owner:null,props:[['counter',80,148],['stove',64,128],['table',160,160],['table',288,160],['table',288,228],['chair',152,185],['chair',280,185],['chair',280,252],['plant',328,128],['lamp',56,228],['rug',192,218]]},
 'sora-home':{name:'小空的房間',style:'tatami',owner:'sora',props:[['bed',304,164],['table',176,192],['shelf',56,132],['pillow',168,216],['pillow',200,216],['plant',328,228],['lamp',264,160],['rug',176,224],['vase',72,208]]},
 'mugi-home':{name:'小麥的房間',style:'wood',owner:'mugi',props:[['bed',304,164],['stove',64,132],['table',160,180],['shelf',96,128],['chair',160,206],['basket',56,224],['plant',328,224],['rug',200,224]]},
 'shiori-home':{name:'詩織的房間',style:'wood',owner:'shiori',props:[['bed',304,164],['bookshelf',56,128],['bookshelf',96,128],['table',160,168],['chair',160,192],['lamp',248,144],['plant',328,224],['rug',192,224]]},
 workshop:{name:'源叔木工房',style:'wood',owner:'gen',props:[['workbench',96,148],['workbench',288,148],['crate',56,216],['crate',88,216],['shelf',64,128],['cabinet',320,224],['lamp',248,128],['bed',304,200]]}
};
export function interiorId(zone){return zone==='room'?'home':zone.startsWith('inside:')?zone.slice(7):null;}
export function roomFurniture(zone){const room=INTERIORS[interiorId(zone)];return(room?.props||[]).map(([type,x,y],i)=>({uid:zone+'-'+i,type,x,y,zone,r:0,level:1,static:true}));}
export function npcZone(n,time){if(time>=7&&time<17)return 'inside:'+OWNER_BUILDING[n.id];if(time>=20||time<7){const home={hina:'flower-shop',mugi:'mugi-home',shiori:'shiori-home',sora:'sora-home',aki:'store',gen:'workshop'}[n.id];return'inside:'+home;}return'world';}
