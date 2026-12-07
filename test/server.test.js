const { after, before, test } = require('node:test');
const assert = require('node:assert/strict');
const { createServer } = require('node:http');
const { createApp } = require('../server');

let app;
let server;
let baseUrl;

before(async () => {
  app = createApp(':memory:');
  server = createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
  app.locals.db.close();
});

test('lista publicações iniciais persistidas no banco', async () => {
  const response = await fetch(`${baseUrl}/api/posts`);
  const posts = await response.json();

  assert.equal(response.status, 200);
  assert.equal(posts.length, 6);
  assert.ok(posts.every((post) => post.id && post.title && post.created_at));
});

test('exporta todas as publicações como HTML completo e seguro para leitura offline', async () => {
  app.locals.db.prepare(`
    INSERT INTO posts (title, excerpt, content, category, author, cover)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run('<script>alert(1)</script>', 'Resumo especial', 'Conteúdo completo.', 'Guias', 'Samuel Locatelli', '');

  const response = await fetch(`${baseUrl}/api/export`);
  const html = await response.text();

  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type'), /text\/html/);
  assert.match(response.headers.get('content-disposition'), /attachment; filename="hq-e-hype\.html"/);
  assert.match(html, /O que faz uma boa história de super-herói\?/);
  assert.match(html, /No fim, a pergunta que fica/);
  assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.doesNotMatch(html, /<script>alert\(1\)<\/script>/);
  assert.doesNotMatch(html, /<script\b/i);
});

test('cria publicação e permite consultá-la pelo identificador', async () => {
  const response = await fetch(`${baseUrl}/api/posts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title: 'Nova aventura',
      excerpt: 'Uma aventura recém-publicada.',
      content: 'Primeiro parágrafo.\n\nSegundo parágrafo.',
      category: 'Guias'
    })
  });
  const created = await response.json();
  const detailResponse = await fetch(`${baseUrl}/api/posts/${created.id}`);
  const detail = await detailResponse.json();

  assert.equal(response.status, 201);
  assert.equal(detailResponse.status, 200);
  assert.equal(detail.title, 'Nova aventura');
  assert.equal(detail.content, 'Primeiro parágrafo.\n\nSegundo parágrafo.');
  assert.equal(detail.category, 'Guias');
});

test('rejeita categoria desconhecida e identificador inexistente', async () => {
  const invalidResponse = await fetch(`${baseUrl}/api/posts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title: 'Título', excerpt: 'Resumo', content: 'Conteúdo', category: 'Inválida'
    })
  });
  const missingResponse = await fetch(`${baseUrl}/api/posts/99999`);

  assert.equal(invalidResponse.status, 400);
  assert.equal(missingResponse.status, 404);
});
