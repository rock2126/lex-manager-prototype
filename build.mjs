import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Script } from 'node:vm';

process.chdir(dirname(fileURLToPath(import.meta.url)));
const read = file => readFileSync(file, 'utf8');
const { pages } = JSON.parse(read('pages.json'));
const entries = new Set(pages.map(page => page.url));
const hash = createHash('sha256').update(read('build.mjs'));
const sources = execFileSync('git', ['ls-files', '-z'], { maxBuffer: 4_000_000 })
  .toString().split('\0').filter(file =>
    /^(?:_assets|_runtime|data|files|plugins|resources)\//.test(file) ||
    /^(?:[^/]+\.html|shouldShow\w+Hint)$/.test(file));
for (const file of sources) hash.update(file).update(readFileSync(file));
const prefix = 'v/' + hash.digest('hex').slice(0, 16);
const base = '<base href="/' + prefix + '/">';

function write(file, data) {
  const destination = 'dist/' + file;
  mkdirSync(dirname(destination), { recursive: true });
  writeFileSync(destination, data);
}

function scripts(html) {
  return [...html.matchAll(/<script src="([^"]+)"><\/script>/g)];
}

function bundle(name, tags) {
  const code = tags.map(tag => read(tag[1])).join('\n;\n');
  new Script(code, { filename: name });
  write(prefix + '/' + name, code);
}

function replaceScripts(html, tags, name) {
  const block = html.slice(tags[0].index, tags.at(-1).index + tags.at(-1)[0].length);
  if (block.replace(/<script src="[^"]+"><\/script>/g, '').trim()) {
    throw new Error('Unexpected inline code between scripts in ' + name);
  }
  return html.replace(block, '<script src="' + name + '"></script>');
}

rmSync('dist', { recursive: true, force: true });
const shell = read('index.html');
const player = scripts(shell).filter(tag => tag[1].startsWith('_runtime/'));
bundle('player.js', player);
const shared = scripts(read(pages[0].url)).filter(tag =>
  (tag[1].startsWith('_runtime/') && !tag[1].endsWith('/ios.js')) || tag[1] === 'data/document.js');
bundle('page.js', shared);

const preload = ['data/document.js', 'plugins/sitemap/sitemap.js', 'plugins/debug/debug.js',
  'plugins/page_notes/page_notes.js', '_runtime/gsr/4137/scripts/hintmanager.js']
  .map(file => '<link rel="preload" as="script" href="' + file + '">').join('\n');
write('index.html', replaceScripts(shell, player, 'player.js')
  .replace('<head>', '<head>\n' + base + '\n' + preload));

const redirects = ['/ /index.html 200'];
for (const dir of ['_runtime', '_assets', 'data', 'plugins', 'files', 'resources']) {
  redirects.push('/' + dir + '/* /' + prefix + '/' + dir + '/:splat 302');
}
for (const file of sources) {
  if (file === 'index.html') continue;
  if (file === 'start.html') {
    write(file, read(file));
  } else if (entries.has(file)) {
    const html = read(file);
    const tags = scripts(html).slice(0, shared.length);
    if (tags.length !== shared.length || tags.some((tag, i) => tag[1] !== shared[i][1])) {
      throw new Error('Unexpected script order in ' + file);
    }
    const packed = replaceScripts(html, tags, 'page.js');
    write(prefix + '/' + file, packed);
    write(file, packed.replace('<head>', '<head>\n' + base));
    entries.delete(file);
  } else if (file.startsWith('shouldShow')) {
    write(file, readFileSync(file));
    write(prefix + '/' + file, readFileSync(file));
  } else {
    write(prefix + '/' + file, readFileSync(file));
  }
}
if (entries.size) throw new Error('Missing pages: ' + [...entries].join(', '));
write('_redirects', redirects.join('\n') + '\n');
write('robots.txt', 'User-agent: *\nDisallow: /\n');
write('_headers', `/*
  X-Robots-Tag: noindex, nofollow, noarchive
  Referrer-Policy: no-referrer
  X-Content-Type-Options: nosniff
  Content-Security-Policy: form-action 'none'; frame-ancestors 'self'; base-uri 'self'
/v/*
  Cache-Control: public, max-age=31536000, immutable
`);
console.log(prefix, pages.length, 'pages');
