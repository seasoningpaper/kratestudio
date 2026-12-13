import { liveResponse } from '../apps/portal/chat-live-server.mjs';
import { publicSearchResponse } from '../apps/portal/chat-public-search-server.mjs';
import { articleResponse, newsResponse, timeResponse } from '../apps/portal/news-server.mjs';
import { warningResponse, weatherResponse } from '../apps/portal/weather-server.mjs';

const headers = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
};
const routes = new Map([
  ['time', timeResponse],
  ['news', newsResponse],
  ['weather', weatherResponse],
  ['weather/warnings', warningResponse],
  ['chat/live', liveResponse],
  ['chat/public-search', request => publicSearchResponse(request, process.env)],
]);
const originPath = '/api/';
const parameter = '__krate_route';

export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (url.searchParams.has(parameter)) {
      return Response.json({ error: 'INVALID_ROUTE' }, { status: 400, headers });
    }
    const path = url.pathname.startsWith(originPath) ? url.pathname.slice(originPath.length) : '';
    const handler = path.startsWith('news/article/') ? articleResponse : routes.get(path);
    if (!handler) return Response.json({ error: 'NOT_FOUND' }, { status: 404, headers });

    const forwardedHeaders = new Headers(request.headers);
    // Vercel normalizes x-forwarded-for. Sites identity headers have no authority here.
    const ip = forwardedHeaders.get('x-forwarded-for')?.split(',')[0].trim();
    forwardedHeaders.delete('oai-authenticated-user-id');
    forwardedHeaders.delete('CF-Connecting-IP');
    if (ip) forwardedHeaders.set('CF-Connecting-IP', ip);
    const response = await handler(new Request(request, { headers: forwardedHeaders }));
    return request.method === 'HEAD'
      ? new Response(null, { status: response.status, headers: response.headers })
      : response;
  },
};
