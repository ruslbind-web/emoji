const PAGE_SIZE = 60;

const searchInput = document.getElementById('search-input');
const emojiGrid = document.getElementById('emoji-grid');
const resultsCount = document.getElementById('results-count');
const loadMoreWrap = document.getElementById('load-more-wrap');
const loadMoreBtn = document.getElementById('load-more-btn');
const emptyState = document.getElementById('empty-state');
const toastEl = document.getElementById('toast');

let allEmojis = [];
let filteredEmojis = [];
let visibleCount = PAGE_SIZE;
let toastTimerId = null;

function formatKeywords(rawKeywords) {
  const uniqueWords = [];
  const seen = new Set();

  for (const word of String(rawKeywords || '').trim().split(/\s+/)) {
    if (!word) continue;
    const lower = word.toLowerCase();
    if (!seen.has(lower)) {
      seen.add(lower);
      uniqueWords.push(lower);
    }
  }

  return uniqueWords.join(', ');
}

function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.add('visible');

  if (toastTimerId !== null) {
    clearTimeout(toastTimerId);
  }
  toastTimerId = setTimeout(() => {
    toastEl.classList.remove('visible');
    toastTimerId = null;
  }, 1600);
}

function createEmojiCard(item) {
  const card = document.createElement('article');
  card.className = 'emoji-card';
  card.dataset.emoji = item.emoji;
  card.title = 'Click to copy emoji';

  const glyph = document.createElement('div');
  glyph.className = 'emoji-glyph';
  glyph.textContent = item.emoji;

  const title = document.createElement('h2');
  title.className = 'emoji-title';
  title.textContent = item.title;

  const keywords = document.createElement('p');
  keywords.className = 'emoji-keywords';
  keywords.textContent = item.displayKeywords;

  card.append(glyph, title, keywords);
  return card;
}

function render(resetLimit = false) {
  if (resetLimit) {
    visibleCount = PAGE_SIZE;
  }

  const slice = filteredEmojis.slice(0, visibleCount);
  const fragment = document.createDocumentFragment();
  slice.forEach((item) => fragment.append(createEmojiCard(item)));

  emojiGrid.textContent = '';
  emojiGrid.append(fragment);

  const total = filteredEmojis.length;
  emptyState.hidden = total > 0;
  loadMoreWrap.hidden = visibleCount >= total;

  if (total === 0) {
    resultsCount.textContent = '';
  } else if (visibleCount < total) {
    resultsCount.textContent = `Showing ${slice.length} of ${total}`;
  } else {
    resultsCount.textContent = `${total} emoji`;
  }
}

function applyFilter() {
  const terms = searchInput.value.trim().toLowerCase().split(/\s+/).filter(Boolean);

  if (terms.length === 0) {
    filteredEmojis = allEmojis;
  } else {
    filteredEmojis = allEmojis.filter((item) =>
      terms.every((term) => item.searchText.includes(term))
    );
  }

  render(true);
}

function prepareData(rawList) {
  allEmojis = rawList.map((item) => {
    const title = String(item.title || '');
    const displayKeywords = formatKeywords(item.keywords);
    const searchText = `${title} ${displayKeywords}`.toLowerCase();
    return {
      title,
      emoji: item.emoji || '',
      displayKeywords,
      searchText,
    };
  });
  filteredEmojis = allEmojis;
  render(true);
}

async function init() {
  if (Array.isArray(window.EMOJIS_DATA)) {
    prepareData(window.EMOJIS_DATA);
    return;
  }

  try {
    const response = await fetch('./emojis.json');
    if (!response.ok) throw new Error('Failed to load emojis.json');
    const data = await response.json();
    prepareData(data);
  } catch (error) {
    emptyState.hidden = false;
    emptyState.textContent = 'Could not load emojis.json.';
    console.error(error);
  }
}

let searchTimerId = null;
searchInput.addEventListener('input', () => {
  if (searchTimerId !== null) clearTimeout(searchTimerId);
  searchTimerId = setTimeout(applyFilter, 60);
});

loadMoreBtn.addEventListener('click', () => {
  visibleCount += PAGE_SIZE;
  render(false);
});

// Делегирование: клик по карточке копирует emoji в буфер обмена
emojiGrid.addEventListener('click', async (e) => {
  const card = e.target.closest('.emoji-card');
  if (!card) return;

  const emoji = card.dataset.emoji;
  try {
    await navigator.clipboard.writeText(emoji);
    showToast(`Copied ${emoji}`);
  } catch {
    showToast(emoji);
  }
});

init();
