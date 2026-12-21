import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

app.disable('x-powered-by');

app.use('/icons', express.static(path.join(__dirname, 'icons'), {
  maxAge: '1d',
}));

app.get('/manifest.webmanifest', (_req, res) => {
  res.type('application/manifest+json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache');
  res.sendFile(path.join(__dirname, 'manifest.webmanifest'));
});

app.get('/sw.js', (_req, res) => {
  res.type('application/javascript; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache');
  res.sendFile(path.join(__dirname, 'sw.js'));
});

app.get('/slovnik.html', (_req, res) => {
  res.type('text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache');
  res.sendFile(path.join(__dirname, 'slovnik.html'));
});

const MORPHOLOGY_PAGES = new Set(['pronoun.html', 'verb.html', 'adj.html', 'numeral.html']);
app.get('/:page', (req, res, next) => {
  if (!MORPHOLOGY_PAGES.has(req.params.page)) return next();
  res.type('text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache');
  res.sendFile(path.join(__dirname, req.params.page));
});

const SLOVNIK_SCRIPTS = new Set(['data.js', 'data-revision.js', 'logic.js', 'app.js', 'morph.js', 'paradigms.js']);
app.get('/src/slovnik/:file', (req, res, next) => {
  if (!SLOVNIK_SCRIPTS.has(req.params.file)) return next();
  res.type('application/javascript; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache');
  res.sendFile(path.join(__dirname, 'src', 'slovnik', req.params.file));
});

app.get('/src/parable/:file', (req, res, next) => {
  if (!['reader.css', 'reader.js', 'text.js'].includes(req.params.file)) return next();
  res.setHeader('Cache-Control', 'no-cache');
  res.sendFile(path.join(__dirname, 'src', 'parable', req.params.file));
});

const MORPHOLOGY_ASSETS = new Map([
  ['ponomar.css', 'text/css; charset=utf-8'],
  ['chains.css', 'text/css; charset=utf-8'],
  ['style.css', 'text/css; charset=utf-8'],
  ['chains.js', 'application/javascript; charset=utf-8'],
  ['translations.js', 'application/javascript; charset=utf-8'],
  ['forms.js', 'application/javascript; charset=utf-8'],
  ['engine.js', 'application/javascript; charset=utf-8'],
  ['data-pronoun.js', 'application/javascript; charset=utf-8'],
  ['data-verb.js', 'application/javascript; charset=utf-8'],
  ['data-adj.js', 'application/javascript; charset=utf-8'],
  ['data-numeral.js', 'application/javascript; charset=utf-8'],
]);
app.get('/src/morphology/:file', (req, res, next) => {
  const mime = MORPHOLOGY_ASSETS.get(req.params.file);
  if (!mime) return next();
  res.type(mime);
  res.setHeader('Cache-Control', 'no-cache');
  res.sendFile(path.join(__dirname, 'src', 'morphology', req.params.file));
});

app.get(['/', '/index.html'], (_req, res) => {
  res.type('text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache');
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, HOST, () => {
  console.log(`Server listening on http://${HOST}:${PORT}`);
});
