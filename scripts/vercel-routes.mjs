const exact = path => '^' + path.replace(/[.*+?^$${}()|[\]\\]/g, '\\$&') + '$';
const readMethods = ['GET', 'HEAD'];
const redirect = (src, location, status) => ({
  src, methods: readMethods, status, headers: { Location: location },
});
const gmLegacy = /^\/audio\/gm-sgm\/([0-9]+)\/([0-9]+)\.mp3$/;

export function vercelConfig(baseline, localAssets) {
  const aliasEntries = Object.entries(baseline.aliases);
  const gm = aliasEntries.filter(([path]) => gmLegacy.test(path));
  if (gm.length !== 1216 || gm.some(([path, dest]) => dest !== path.replace(/mp3$/, 'ogg'))) {
    throw new Error('The frozen GM aliases do not match the audio rewrite');
  }
  const aliases = aliasEntries.filter(([path]) => !gmLegacy.test(path));
  if (aliases.length !== 96 || baseline.pages.length !== 43) throw new Error('Unexpected Rev 305 route counts');

  const optimized = Object.entries(localAssets.optimized);
  const compatibility = (path, dest) => {
    const source = localAssets.optimized[dest];
    if (!source) return { src: exact(path), dest };
    return {
      src: exact(path), dest: source,
      headers: { 'Content-Type': source.endsWith('.woff2') ? 'font/woff2' : 'image/webp' },
    };
  };
  return {
    $schema: 'https://openapi.vercel.sh/vercel.json',
    framework: null,
    buildCommand: 'npm run build:vercel',
    outputDirectory: 'dist',
    routes: [
      { src: '^/api/.*$', dest: '/api/router' },
      { src: '^/.*$', methods: ['POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'], status: 405, headers: { Allow: 'GET, HEAD' } },
      redirect('^/maker/04012r4/?$', '/maker/', 302),
      redirect('^/maker/04012r4/local$', '/maker/04012r4/local/', 308),
      redirect('^/maker/04012r4/(?!local(?:/|$)).+$', '/login/', 302),
      redirect('^/live-news/([1-9][0-9]{0,8})$', '/live-news/$1/', 308),
      { src: '^/live-news/[1-9][0-9]{0,8}/$', dest: '/live-news/read/index.html' },
      {
        src: gmLegacy.source, dest: '/audio/gm-sgm/$1/$2.ogg',
        headers: { 'Content-Type': 'audio/ogg' },
      },
      ...aliases.map(([path, dest]) => compatibility(path, dest)),
      ...optimized.map(([path]) => compatibility(path, path)),
      ...localAssets.media.map(path => ({ src: exact(path), dest: '/games/star-letter' + path })),
      ...baseline.pages.filter(path => path !== '/').map(path => redirect(exact(path.slice(0, -1)), path, 308)),
      ...[...baseline.pages, '/maker/04012r4/local/'].map(path => ({ src: exact(path), dest: path + 'index.html' })),
      { handle: 'filesystem' },
      { src: '^/.*$', dest: '/404.html', status: 404 },
    ],
  };
}

export const renderVercelConfig = (baseline, localAssets) => JSON.stringify(vercelConfig(baseline, localAssets), null, 2) + '\n';
