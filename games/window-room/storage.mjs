import{SAVE_KEY,PHOTO_KEY,normalize,initialState}from'./model.mjs';
export class SaveStore{
 constructor(storage){this.storage=storage;this.error=null;this.photos=[];try{for(let i=storage.length-1;i>=0;i--){const k=storage.key(i);if(k!==SAVE_KEY&&k!==PHOTO_KEY&&(/(?:window.?room|windowside|cozy)/i.test(k))){const value=storage.getItem(k)||'';if(/(?:photo|album)/i.test(k)||value.length>150000)storage.removeItem(k);}}
 const raw=storage.getItem(PHOTO_KEY);if(raw&&raw.length>2400000)storage.removeItem(PHOTO_KEY);else if(raw){const parsed=JSON.parse(raw);this.photos=Array.isArray(parsed)?parsed.filter(p=>p&&typeof p.image==='string'&&p.image.startsWith('data:image/jpeg;')&&p.image.length<200000&&Number.isFinite(p.day)).slice(-12):[];if(this.photos.length!==(parsed?.length||0))this.persistPhotos();}}catch(e){this.error=e;}}
 load(){try{return normalize(JSON.parse(this.storage.getItem(SAVE_KEY)||'null'));}catch{return initialState();}}
 save(state){try{this.storage.setItem(SAVE_KEY,JSON.stringify(state));return true;}catch(e){this.error=e;return false;}}
 persistPhotos(){this.storage.setItem(PHOTO_KEY,JSON.stringify(this.photos));}
 addPhoto(image,day,time){if(typeof image!=='string'||image.length>200000||!image.startsWith('data:image/jpeg;'))return false;const next=[...this.photos,{id:globalThis.crypto?.randomUUID?.()||String(Date.now()),image,day,time}].slice(-12);try{this.storage.setItem(PHOTO_KEY,JSON.stringify(next));this.photos=next;return true;}catch(e){this.error=e;return false;}}
 deletePhoto(id){const next=this.photos.filter(p=>p.id!==id);try{this.storage.setItem(PHOTO_KEY,JSON.stringify(next));this.photos=next;return true;}catch{return false;}}
 reset(){const fresh=initialState();this.save(fresh);return fresh;}
}
