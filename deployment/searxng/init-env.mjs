import {randomBytes} from 'node:crypto';
import {writeFile} from 'node:fs/promises';
const host=process.argv[2];
if(!host||!/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i.test(host)){console.error('請指定已指向這台伺服器的網域名稱。');process.exit(1);}
const content='SEARXNG_HOSTNAME='+host+'\nSEARXNG_VERSION=latest\nSEARXNG_SECRET='+randomBytes(32).toString('hex')+'\nSEARXNG_ACCESS_TOKEN='+randomBytes(32).toString('hex')+'\n';
await writeFile(new URL('./.env',import.meta.url),content,{flag:'wx',mode:0o600});console.log('已建立本機 .env；請勿將它提交或分享。');
