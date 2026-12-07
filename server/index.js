const path = require('node:path');
const express = require('express');
const { createDatabase } = require('./database');

const categories = ['Quadrinhos', 'Cinema', 'Guias', 'Opinião', 'Dicas'];

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[character]);
}

function renderBlogExport(posts) {
  const articles = posts.map((post) => `
    <article>
      <span class="category">${escapeHtml(post.category)}</span>
      <h2>${escapeHtml(post.title)}</h2>
      <p class="excerpt">${escapeHtml(post.excerpt)}</p>
      <p class="meta">Por ${escapeHtml(post.author)} · ${escapeHtml(post.created_at)}</p>
      <div class="content">${post.content.split(/\n{2,}/).filter(Boolean)
        .map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join('\n')}</div>
    </article>
  `).join('\n');

  return `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="Arquivo completo do blog HQ & Hype.">
  <title>HQ &amp; Hype — Arquivo completo</title>
  <style>
    :root{color-scheme:dark;--bg:#111014;--surface:#19181d;--border:#302d35;--text:#f0eef2;--muted:#a19aa5;--accent:#ff7773}
    *{box-sizing:border-box}
    body{margin:0;background:var(--bg);color:var(--text);font:16px/1.8 system-ui,-apple-system,"Segoe UI",sans-serif}
    header,main,footer{margin:auto;max-width:820px;padding-left:24px;padding-right:24px}
    header{padding-bottom:32px;padding-top:48px}
    .brand{color:var(--accent);font-size:13px;font-weight:700;letter-spacing:2px}
    h1{font-size:clamp(32px,7vw,52px);letter-spacing:-2px;line-height:1.1;margin:14px 0}
    header p,.meta{color:var(--muted)}
    article{background:var(--surface);border:1px solid var(--border);border-radius:10px;margin:20px 0;padding:clamp(20px,5vw,36px)}
    .category{color:var(--accent);font-size:12px;font-weight:700;letter-spacing:1px;text-transform:uppercase}
    h2{font-size:clamp(22px,5vw,32px);letter-spacing:-.7px;line-height:1.25;margin:10px 0}
    .excerpt{color:#d2cbd5;font-size:18px}
    .meta{font-size:13px}
    .content{border-top:1px solid var(--border);margin-top:24px;padding-top:12px}
    .content p{margin:16px 0}
    footer{color:var(--muted);font-size:13px;padding-bottom:30px;padding-top:12px}
    @media print{body{background:#fff;color:#19181d}article{break-inside:avoid;background:#fff;border-color:#ccc}.excerpt,.meta,footer{color:#555}.content{border-color:#ccc}}
  </style>
</head>
<body>
  <header>
    <span class="brand">HQ &amp; HYPE</span>
    <h1>Um cantinho para quem nunca parou de imaginar.</h1>
    <p>Arquivo completo do blog: quadrinhos, cinema e histórias de super-heróis. ${posts.length} publicações, disponíveis nesta página sem conexão com a internet.</p>
  </header>
  <main>
${articles}
  </main>
  <footer>HQ &amp; Hype · Samuel Locatelli · Arquivo gerado em ${escapeHtml(new Date().toLocaleDateString('pt-BR'))}</footer>
</body>
</html>`;
}

function createApp(dbPath) {
  const app = express();
  const db = createDatabase(dbPath);

  app.use(express.json({ limit: '30kb' }));

  app.get('/api/export', (_req, res) => {
    const posts = db.prepare('SELECT * FROM posts ORDER BY datetime(created_at) DESC, id DESC').all();
    res
      .type('html')
      .set('Content-Disposition', 'attachment; filename="hq-e-hype.html"')
      .set('Cache-Control', 'no-store')
      .send(renderBlogExport(posts));
  });

  app.get('/api/posts', (_req, res) => {
    const posts = db.prepare('SELECT * FROM posts ORDER BY datetime(created_at) DESC, id DESC').all();
    res.json(posts);
  });

  app.get('/api/posts/:id', (req, res) => {
    const post = db.prepare('SELECT * FROM posts WHERE id = ?').get(req.params.id);
    if (!post) return res.status(404).json({ error: 'Publicação não encontrada.' });
    return res.json(post);
  });

  app.post('/api/posts', (req, res) => {
    const { title, excerpt, content, category, cover } = req.body ?? {};
    const requiredFields = { title, excerpt, content, category };

    for (const [field, value] of Object.entries(requiredFields)) {
      if (typeof value !== 'string' || value.trim().length === 0) {
        return res.status(400).json({ error: 'Preencha todos os campos obrigatórios.' });
      }
    }

    const cleanPost = {
      title: title.trim(),
      excerpt: excerpt.trim(),
      content: content.trim(),
      category: category.trim(),
      author: 'Samuel Locatelli',
      cover: typeof cover === 'string' && cover.trim()
        ? cover.trim()
        : 'https://images.unsplash.com/photo-1608889175123-8ee362201f81?auto=format&fit=crop&w=1200&q=85'
    };

    if (cleanPost.title.length > 120 || cleanPost.excerpt.length > 220) {
      return res.status(400).json({ error: 'O título deve ter até 120 caracteres e o resumo até 220.' });
    }
    if (cleanPost.content.length > 20000) {
      return res.status(400).json({ error: 'O conteúdo deve ter até 20.000 caracteres.' });
    }
    if (!categories.includes(cleanPost.category)) {
      return res.status(400).json({ error: 'Selecione uma categoria válida.' });
    }

    const result = db.prepare(`
      INSERT INTO posts (title, excerpt, content, category, author, cover)
      VALUES (@title, @excerpt, @content, @category, @author, @cover)
    `).run(cleanPost);
    const post = db.prepare('SELECT * FROM posts WHERE id = ?').get(result.lastInsertRowid);
    return res.status(201).json(post);
  });

  app.use(express.static(path.join(__dirname, '..', 'public')));

  app.use((err, _req, res, _next) => {
    if (err instanceof SyntaxError && 'body' in err) {
      return res.status(400).json({ error: 'O corpo da requisição não contém um JSON válido.' });
    }
    console.error(err);
    return res.status(500).json({ error: 'Não foi possível concluir a solicitação.' });
  });

  app.locals.db = db;
  return app;
}

if (require.main === module) {
  const port = Number(process.env.PORT) || 3000;
  const app = createApp(process.env.DATABASE_PATH);
  const server = app.listen(port, () => {
    console.log(`HQ & Hype disponível em http://localhost:${port}`);
  });

  const shutdown = () => {
    server.close(() => {
      app.locals.db.close();
      process.exit(0);
    });
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

module.exports = { createApp, renderBlogExport };
