const path = require('node:path');
const express = require('express');
const { createDatabase } = require('./database');

const categories = ['Quadrinhos', 'Cinema', 'Guias', 'Opinião', 'Dicas'];

function createApp(dbPath) {
  const app = express();
  const db = createDatabase(dbPath);

  app.use(express.json({ limit: '30kb' }));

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

module.exports = { createApp };
