import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

export const articleId = '834884';
const articleUrl = 'https://news.pts.org.tw/article/' + articleId;
const publicationTime = new Date(Date.now() - 60_000).toISOString();
export const articleTitle = '公視遷移驗收';

export async function upstreamFixture(input) {
  const url = new URL(input instanceof Request ? input.url : input);
  if (url.hostname.includes('amazonaws.com')) {
    const file = url.pathname.split('/').pop();
    return new Response(await readFile(join('tests/fixtures/cwa', file)));
  }
  if (url.hostname === 'earthquake.usgs.gov') {
    return Response.json({ metadata: { generated: Date.now() }, features: [] });
  }
  if (url.hostname === 'travel.tycg.gov.tw') {
    return Response.json({ Infos: { Info: [{
      Name: '桃園景點', Description: '土地公文化館位於桃園市區，展示在地民俗文化。',
      District: '桃園區', TYWebsite: 'https://travel.tycg.gov.tw/zh-tw/travel/attraction/1',
    }] } });
  }
  if (url.href === articleUrl) {
    return new Response('<meta property="og:title" content="' + articleTitle +
      '"><meta property="article:published_time" content="' + publicationTime + '">');
  }
  if (url.hostname === 'news.pts.org.tw' && url.pathname === '/xml/newsfeed.xml') {
    return new Response('<feed><entry><title>' + articleTitle + '</title><link href="' +
      articleUrl + '"/><updated>' + publicationTime + '</updated></entry></feed>');
  }
  return new Response(null, { status: 404 });
}
