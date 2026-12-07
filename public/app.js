const postsGrid = document.querySelector('#posts-grid');
const emptyState = document.querySelector('#empty-state');
const searchInput = document.querySelector('#search-input');
const articleDialog = document.querySelector('#article-dialog');
const editorSection = document.querySelector('#editor');
const postForm = document.querySelector('#post-form');
const toast = document.querySelector('#toast');

let posts = [];
let activeCategory = 'Todos';
let toastTimer;
const currentDate = new Date();
document.querySelector('#today-date').textContent = currentDate
  .toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' })
  .toLocaleUpperCase('pt-BR');
document.querySelector('#issue-year').textContent = currentDate.getFullYear();
document.querySelector('#copyright-year').textContent = currentDate.getFullYear();

const categoryColors = {
  Quadrinhos: '#ff7773',
  Cinema: '#7ca9f0',
  Guias: '#dfb958',
  Opinião: '#b985e5',
  Dicas: '#6bc48d'
};

function formatDate(value) {
  return new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' })
    .format(new Date(`${value.replace(' ', 'T')}Z`))
    .replace('.', '');
}

function createElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function createPostCard(post) {
  const card = createElement('article', 'post-card');
  card.tabIndex = 0;
  card.setAttribute('role', 'button');
  card.setAttribute('aria-label', `Ler: ${post.title}`);
  const cover = createElement('div', 'post-cover');
  const image = document.createElement('img');
  image.src = post.cover;
  image.alt = '';
  image.loading = 'lazy';
  image.addEventListener('error', () => image.remove(), { once: true });
  cover.append(image);

  const copy = createElement('div', 'post-card-copy');
  const category = createElement('span', 'post-category', post.category);
  category.dataset.category = post.category;
  const title = createElement('h3', '', post.title);
  const excerpt = createElement('p', 'post-card-excerpt', post.excerpt);
  const meta = createElement('div', 'post-card-meta');
  meta.append(createElement('span', '', formatDate(post.created_at)), createElement('span', 'post-read-time', '↗  Ler artigo'));
  copy.append(category, title, excerpt, meta);
  card.append(cover, copy);
  card.addEventListener('click', () => openArticle(post));
  card.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      openArticle(post);
    }
  });
  return card;
}

function renderPosts() {
  const search = searchInput.value.trim().toLocaleLowerCase('pt-BR');
  const filteredPosts = posts.filter((post) => {
    const matchesCategory = activeCategory === 'Todos' || post.category === activeCategory;
    const searchableText = `${post.title} ${post.excerpt} ${post.category}`.toLocaleLowerCase('pt-BR');
    return matchesCategory && searchableText.includes(search);
  });
  postsGrid.replaceChildren(...filteredPosts.map(createPostCard));
  emptyState.hidden = filteredPosts.length > 0;
  document.querySelector('#post-count').textContent = String(filteredPosts.length).padStart(2, '0');
}

function setFeaturedPost(post) {
  if (!post) return;
  const featuredCard = document.querySelector('#featured-card');
  featuredCard.dataset.postId = post.id;
  featuredCard.querySelector('.feature-image').style.backgroundImage = `url("${post.cover.replaceAll('"', '%22')}")`;
  document.querySelector('#featured-category').textContent = post.category.toLocaleUpperCase('pt-BR');
  document.querySelector('#featured-title').textContent = post.title;
  document.querySelector('#featured-excerpt').textContent = post.excerpt;
  document.querySelector('#featured-date').textContent = formatDate(post.created_at);
  document.querySelector('#featured-heading').textContent = 'A história da semana';
}

function openArticle(post) {
  document.querySelector('#dialog-cover').style.backgroundImage = `url("${post.cover.replaceAll('"', '%22')}")`;
  document.querySelector('#dialog-category').textContent = post.category.toLocaleUpperCase('pt-BR');
  document.querySelector('#dialog-category').style.setProperty('--category-color', categoryColors[post.category] || '#ff7773');
  document.querySelector('#dialog-title').textContent = post.title;
  document.querySelector('#dialog-excerpt').textContent = post.excerpt;
  document.querySelector('#dialog-date').textContent = formatDate(post.created_at);
  const content = document.querySelector('#dialog-content');
  content.replaceChildren(...post.content.split(/\n{2,}/).filter(Boolean).map((paragraph) => createElement('p', '', paragraph)));
  articleDialog.showModal();
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 3000);
}

async function loadPosts() {
  const response = await fetch('/api/posts');
  if (!response.ok) throw new Error('Não foi possível carregar as publicações.');
  posts = await response.json();
  document.querySelector('#all-count').textContent = String(posts.length).padStart(2, '0');
  setFeaturedPost(posts[0]);
  renderPosts();
}

document.querySelectorAll('[data-category]').forEach((button) => {
  if (!button.classList.contains('topic-link') && !button.classList.contains('filter-chip')) return;
  button.addEventListener('click', () => {
    activeCategory = button.dataset.category;
    document.querySelectorAll('.filter-chip').forEach((chip) => {
      chip.classList.toggle('is-selected', chip.dataset.category === activeCategory);
    });
    renderPosts();
    document.querySelector('#publicacoes').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
});

document.querySelector('#clear-filters').addEventListener('click', () => {
  activeCategory = 'Todos';
  searchInput.value = '';
  document.querySelectorAll('.filter-chip').forEach((chip) => {
    chip.classList.toggle('is-selected', chip.dataset.category === 'Todos');
  });
  renderPosts();
});

searchInput.addEventListener('input', renderPosts);
document.querySelector('#featured-card').addEventListener('click', () => {
  const post = posts.find((item) => String(item.id) === document.querySelector('#featured-card').dataset.postId);
  if (post) openArticle(post);
});

document.querySelector('#open-editor').addEventListener('click', () => {
  editorSection.hidden = false;
  editorSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
  postForm.elements.title.focus({ preventScroll: true });
});

document.querySelector('#close-editor').addEventListener('click', () => {
  editorSection.hidden = true;
});

document.querySelector('#dialog-close').addEventListener('click', () => articleDialog.close());
articleDialog.addEventListener('click', (event) => {
  if (event.target === articleDialog) articleDialog.close();
});

document.addEventListener('keydown', (event) => {
  if (event.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) {
    event.preventDefault();
    searchInput.focus();
  }
});

postForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const submitButton = postForm.querySelector('button[type="submit"]');
  submitButton.disabled = true;
  try {
    const formData = new FormData(postForm);
    const response = await fetch('/api/posts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.fromEntries(formData))
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Não foi possível publicar sua história.');
    posts.unshift(result);
    activeCategory = 'Todos';
    searchInput.value = '';
    document.querySelectorAll('.filter-chip').forEach((chip) => {
      chip.classList.toggle('is-selected', chip.dataset.category === 'Todos');
    });
    document.querySelector('#all-count').textContent = String(posts.length).padStart(2, '0');
    renderPosts();
    setFeaturedPost(result);
    postForm.reset();
    editorSection.hidden = true;
    showToast('História publicada com sucesso!');
    document.querySelector('#publicacoes').scrollIntoView({ behavior: 'smooth', block: 'start' });
  } catch (error) {
    showToast(error.message);
  } finally {
    submitButton.disabled = false;
  }
});

loadPosts().catch((error) => {
  showToast(error.message);
  emptyState.hidden = false;
  emptyState.textContent = 'Não foi possível carregar as publicações. Atualize a página para tentar novamente.';
});
