const fs = require('node:fs');
const path = require('node:path');
const { createDatabase } = require('../server/database');
const { renderBlogExport } = require('../server');

const db = createDatabase(':memory:');

try {
  const posts = db.prepare('SELECT * FROM posts ORDER BY datetime(created_at) DESC, id DESC').all();
  const outputDirectory = path.join(__dirname, '..', 'dist');
  fs.mkdirSync(outputDirectory, { recursive: true });
  fs.writeFileSync(path.join(outputDirectory, 'index.html'), renderBlogExport(posts));
  console.log(`GitHub Pages gerado com ${posts.length} publicações em dist/index.html`);
} finally {
  db.close();
}
