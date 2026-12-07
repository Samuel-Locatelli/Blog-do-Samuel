# HQ & Hype

Blog pessoal em português sobre quadrinhos, cinema e cultura de super-heróis. Inclui uma interface responsiva, leitura de artigos, busca, filtros por categoria e formulário para publicar novas histórias.

## Requisitos

- Node.js 22.5 ou superior
- npm

## Executar localmente

```bash
npm install
npm start
```

Abra [http://localhost:3000](http://localhost:3000). As publicações são salvas em `data/blog.sqlite`; esse arquivo é criado automaticamente na primeira execução. Para escolher outro caminho, defina `DATABASE_PATH`.

## API

- `GET /api/posts` — lista as publicações.
- `GET /api/posts/:id` — consulta uma publicação.
- `POST /api/posts` — cria uma publicação com `title`, `excerpt`, `content` e `category`; `cover` é opcional.
- `GET /api/export` — baixa um único arquivo HTML com todas as publicações para leitura offline.

Categorias disponíveis: `Quadrinhos`, `Cinema`, `Guias`, `Opinião` e `Dicas`.

## Testes

```bash
npm test
```
