const fs = require('node:fs');
const path = require('node:path');
const Database = require('better-sqlite3');

const initialPosts = [
  {
    title: 'O que faz uma boa história de super-herói?',
    excerpt: 'Poderes impressionam. Mas são as escolhas difíceis que fazem a gente ficar até a última página.',
    content: `Quando a gente pensa em super-heróis, é fácil começar pelos poderes: voar, atravessar paredes, conversar com animais. Mas uma boa história nasce mesmo quando o personagem precisa decidir o que fazer com tudo isso.\n\nÉ aí que o herói deixa de ser invencível e começa a parecer com a gente. Valores, perdas, amizades e até os erros que ele tenta corrigir importam mais do que qualquer uniforme.\n\nNo fim, a pergunta que fica não é “quem venceria essa luta?”, mas “o que essa pessoa está disposta a arriscar por quem ama?”.`,
    category: 'Quadrinhos',
    author: 'Samuel Locatelli',
    cover: 'https://images.unsplash.com/photo-1608889175123-8ee362201f81?auto=format&fit=crop&w=1400&q=85'
  },
  {
    title: 'Do papel para a tela: adaptações que respeitam os quadrinhos',
    excerpt: 'Uma adaptação não precisa copiar cada quadro. Precisa entender por que aquela história funciona.',
    content: `Adaptar uma história em quadrinhos para o cinema é traduzir, não transcrever. O ritmo, os silêncios e a imaginação de quem lê funcionam de um jeito diferente de uma cena filmada.\n\nAs melhores adaptações encontram o coração dos personagens e recriam o caminho até ele. Um detalhe visual pode mudar; o que precisa continuar presente é aquilo que tornou a história especial para os leitores.\n\nEssa liberdade criativa é justamente o que mantém as duas versões interessantes. A gente pode revisitar os mesmos personagens e ainda descobrir algo novo.`,
    category: 'Cinema',
    author: 'Samuel Locatelli',
    cover: 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=1200&q=85'
  },
  {
    title: 'Por onde começar a ler histórias em quadrinhos?',
    excerpt: 'Um guia sem complicação para encontrar sua primeira aventura — ou a próxima favorita.',
    content: `Não existe uma ordem universal para começar a ler quadrinhos. Histórias fechadas e minisséries são ótimas portas de entrada porque você consegue aproveitar tudo sem conhecer décadas de continuidade.\n\nEscolha primeiro o que desperta sua curiosidade: um personagem, um artista ou um gênero. Depois, procure uma edição introdutória e leia no seu ritmo. Se gostar, explore outras fases daquele universo.\n\nE não se preocupe em entender todas as referências de primeira. Até os leitores mais antigos começaram sem conhecer cada detalhe.`,
    category: 'Guias',
    author: 'Samuel Locatelli',
    cover: 'https://images.unsplash.com/photo-1612036782180-6f0b6cd846fe?auto=format&fit=crop&w=1200&q=85'
  },
  {
    title: 'O valor dos heróis que erram',
    excerpt: 'Personagens imperfeitos nos lembram que crescer também faz parte de salvar o mundo.',
    content: `Heróis impecáveis podem ser admiráveis, mas são os personagens que tropeçam que costumam ficar com a gente. Eles tomam decisões ruins, encaram as consequências e tentam fazer diferente da próxima vez.\n\nEssa jornada cria espaço para falar de responsabilidade, coragem e recomeços sem transformar ninguém em exemplo perfeito. O erro não apaga as boas intenções, mas também não deixa de ter peso.\n\nTalvez seja por isso que acompanhamos esses personagens por tantos anos: a mudança deles nunca termina de verdade.`,
    category: 'Opinião',
    author: 'Samuel Locatelli',
    cover: 'https://images.unsplash.com/photo-1531259683007-016a7b628fc3?auto=format&fit=crop&w=1200&q=85'
  },
  {
    title: 'Como ler uma página de quadrinhos com outros olhos',
    excerpt: 'Balões, enquadramentos e espaços entre quadros contam uma parte da história também.',
    content: `Em uma página de quadrinhos, a história não está apenas nas palavras. O tamanho de cada quadro, a posição dos personagens e o espaço entre uma cena e outra conduzem o olhar e criam ritmo.\n\nExperimente observar para onde os personagens olham e quais detalhes aparecem ao fundo. Às vezes, a imagem antecipa uma surpresa; em outras, um quadro silencioso diz mais do que um diálogo inteiro.\n\nNa próxima leitura, volte alguns segundos para apreciar a composição. Você pode descobrir pistas que passaram despercebidas na primeira vez.`,
    category: 'Dicas',
    author: 'Samuel Locatelli',
    cover: 'https://images.unsplash.com/photo-1516979187457-637abb4f9353?auto=format&fit=crop&w=1200&q=85'
  },
  {
    title: 'O que uma boa cena pós-créditos precisa entregar?',
    excerpt: 'Uma surpresa funciona melhor quando também é uma pequena história por si só.',
    content: `Uma cena pós-créditos pode apresentar um mistério, encerrar uma piada ou simplesmente deixar a gente sorrindo. Mas o gancho mais empolgante é aquele que não depende de uma explicação longa para funcionar.\n\nQuando a cena faz sentido dentro do filme que acabou de passar, ela recompensa quem ficou sem tornar a experiência incompleta para quem foi embora. O segredo está em prometer algo sem transformar a promessa em obrigação.\n\nUma boa cena extra não precisa ser enorme. Às vezes, uma imagem marcante basta para alimentar a conversa no caminho de casa.`,
    category: 'Cinema',
    author: 'Samuel Locatelli',
    cover: 'https://images.unsplash.com/photo-1478720568477-152d9b164e26?auto=format&fit=crop&w=1200&q=85'
  }
];

function createDatabase(dbPath = path.join(__dirname, '..', 'data', 'blog.sqlite')) {
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }

  const db = new Database(dbPath);
  db.pragma('journal_mode = WAL');
  db.exec(`
    CREATE TABLE IF NOT EXISTS posts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      excerpt TEXT NOT NULL,
      content TEXT NOT NULL,
      category TEXT NOT NULL,
      author TEXT NOT NULL,
      cover TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  const count = db.prepare('SELECT COUNT(*) AS count FROM posts').get().count;
  if (count === 0) {
    const insert = db.prepare(`
      INSERT INTO posts (title, excerpt, content, category, author, cover)
      VALUES (@title, @excerpt, @content, @category, @author, @cover)
    `);
    const seedPosts = db.transaction((posts) => {
      for (const post of posts) insert.run(post);
    });
    seedPosts(initialPosts.toReversed());
  }

  return db;
}

module.exports = { createDatabase };
