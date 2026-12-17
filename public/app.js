// Estado da aplicação
let allFacts = [];
let filteredFacts = [];
let currentYear = null;
let selectedCategory = '';
let selectedDecade = '';
let searchQuery = '';

// Elementos DOM
const searchInput = document.getElementById('searchInput');
const filterFeedbackRow = document.getElementById('filterFeedbackRow');
const searchFeedback = document.getElementById('searchFeedback');
const clearFiltersBtn = document.getElementById('clearFiltersBtn');
const decadeSelect = document.getElementById('decadeSelect');
const categoryChips = document.getElementById('categoryChips');
const yearSelect = document.getElementById('yearSelect');
const randomBtn = document.getElementById('randomBtn');
const loadingState = document.getElementById('loadingState');
const errorState = document.getElementById('errorState');
const errorMessage = document.getElementById('errorMessage');
const factCard = document.getElementById('factCard');
const factYear = document.getElementById('factYear');
const decadeBadge = document.getElementById('decadeBadge');
const categoryBadge = document.getElementById('categoryBadge');
const factDescription = document.getElementById('factDescription');
const factImage = document.getElementById('factImage');
const factImageContainer = factImage ? factImage.closest('.fact-image-container') : null;
const prevBtn = document.getElementById('prevBtn');
const nextBtn = document.getElementById('nextBtn');

const FALLBACK_SVG_DATA_URI =
  'data:image/svg+xml;charset=UTF-8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 400">' +
      '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0%" stop-color="#1b1f3a"/><stop offset="50%" stop-color="#2b2452"/>' +
      '<stop offset="100%" stop-color="#16354d"/></linearGradient></defs>' +
      '<rect width="800" height="400" fill="url(#g)"/>' +
      '<circle cx="640" cy="90" r="140" fill="#7c5cff" fill-opacity="0.16"/>' +
      '<circle cx="160" cy="330" r="160" fill="#2ea8e6" fill-opacity="0.14"/>' +
    '</svg>'
  );

function normalizeText(text) {
  return String(text)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

// Inicializar aplicação
async function init() {
  showLoading();
  try {
    await loadAllFacts();
    filteredFacts = [...allFacts];
    populateDecadeSelect(allFacts);
    renderCategoryChips(allFacts);
    populateYearSelect(filteredFacts);
    if (window.QuizUI && typeof window.QuizUI.init === 'function') {
      window.QuizUI.init(allFacts);
    }
    setupEventListeners();
    loadInitialFact();
  } catch (error) {
    showError('Erro ao carregar a aplicação. Por favor, recarregue a página.');
    console.error('Erro na inicialização:', error);
  }
}

// Carregar todos os fatos da API uma única vez
async function loadAllFacts() {
  const response = await fetch('/api/fatos', {
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) {
    throw new Error(`Erro ao buscar fatos históricos (HTTP ${response.status})`);
  }
  const data = await response.json();
  if (!Array.isArray(data)) {
    throw new Error('Resposta inválida da API de fatos históricos');
  }
  allFacts = data;
}

// Popular o select de décadas a partir dos fatos carregados
function populateDecadeSelect(facts) {
  if (!decadeSelect) return;

  decadeSelect.replaceChildren();
  const defaultOption = document.createElement('option');
  defaultOption.value = '';
  defaultOption.textContent = 'Todas as décadas';
  decadeSelect.appendChild(defaultOption);

  const decades = Array.from(
    new Set(facts.map((fact) => Math.floor(Number(fact.ano) / 10) * 10))
  ).sort((a, b) => a - b);

  decades.forEach((decade) => {
    const option = document.createElement('option');
    option.value = String(decade);
    option.textContent = `Anos ${decade}`;
    decadeSelect.appendChild(option);
  });
}

// Renderizar faixa de chips de categorias com contadores
function renderCategoryChips(facts) {
  if (!categoryChips) return;

  categoryChips.replaceChildren();

  const countsBySlug = new Map();
  facts.forEach((fact) => {
    const label = typeof fact.categoria === 'string' ? fact.categoria.trim() : '';
    const slug = fact.categoriaSlug || (label ? toCategorySlug(label) : '');
    if (!slug || !label) return;

    if (!countsBySlug.has(slug)) {
      countsBySlug.set(slug, { categoria: label, slug, total: 0 });
    }
    countsBySlug.get(slug).total += 1;
  });

  const categories = Array.from(countsBySlug.values()).sort((a, b) =>
    a.categoria.localeCompare(b.categoria, 'pt-BR')
  );

  const allChip = document.createElement('button');
  allChip.type = 'button';
  allChip.className = 'category-chip';
  allChip.dataset.category = '';
  allChip.setAttribute('aria-pressed', selectedCategory === '' ? 'true' : 'false');
  allChip.textContent = `Todos (${facts.length})`;
  categoryChips.appendChild(allChip);

  categories.forEach((cat) => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'category-chip';
    chip.dataset.category = cat.slug;
    chip.setAttribute('aria-pressed', selectedCategory === cat.slug ? 'true' : 'false');
    chip.textContent = `${cat.categoria} (${cat.total})`;
    categoryChips.appendChild(chip);
  });
}

function updateActiveCategoryChip() {
  if (!categoryChips) return;
  const chips = categoryChips.querySelectorAll('.category-chip');
  chips.forEach((chip) => {
    const isActive = (chip.dataset.category || '') === selectedCategory;
    chip.setAttribute('aria-pressed', isActive ? 'true' : 'false');
  });
}

// Popular o select com os anos disponíveis na lista atual
function populateYearSelect(facts) {
  yearSelect.replaceChildren();

  const placeholder = document.createElement('option');
  placeholder.value = '';
  placeholder.textContent = facts.length ? 'Escolha um ano...' : 'Nenhum ano encontrado';
  yearSelect.appendChild(placeholder);

  facts.forEach((fact) => {
    const option = document.createElement('option');
    option.value = String(fact.ano);
    option.textContent = String(fact.ano);
    yearSelect.appendChild(option);
  });
}

// Configurar event listeners
function setupEventListeners() {
  if (yearSelect) yearSelect.addEventListener('change', handleYearChange);
  if (decadeSelect) decadeSelect.addEventListener('change', handleDecadeChange);
  if (searchInput) searchInput.addEventListener('input', handleSearchInput);
  if (categoryChips) categoryChips.addEventListener('click', handleCategoryChipClick);
  if (clearFiltersBtn) clearFiltersBtn.addEventListener('click', clearFilters);
  if (prevBtn) prevBtn.addEventListener('click', showPreviousFact);
  if (nextBtn) nextBtn.addEventListener('click', showNextFact);
  if (randomBtn) randomBtn.addEventListener('click', showRandomFact);
  document.addEventListener('keydown', handleKeyDown);
  if (factImage) {
    factImage.addEventListener('load', handleImageLoad);
    factImage.addEventListener('error', handleImageError);
  }
}

// Carregar fato inicial (URL ?ano=YYYY ou ano mais recente)
function loadInitialFact() {
  if (!allFacts.length) {
    showError('Nenhum fato histórico disponível.');
    return;
  }

  const params = new URLSearchParams(window.location.search);
  const yearParam = params.get('ano');
  const parsedYear = yearParam ? Number(yearParam) : NaN;
  const factFromUrl = Number.isInteger(parsedYear)
    ? allFacts.find((f) => f.ano === parsedYear)
    : null;

  const initialFact = factFromUrl || allFacts[allFacts.length - 1];
  selectFactByYear(initialFact.ano);
}

function extractSearchTerms(query) {
  return normalizeText(String(query || '').trim())
    .split(/\s+/)
    .filter(Boolean);
}

function matchesSearchTerms(fact, terms) {
  if (!terms.length) return true;

  const fields = [
    String(fact.ano ?? ''),
    normalizeText(fact.fato ?? ''),
    normalizeText(fact.categoria ?? ''),
    normalizeText(fact.categoriaSlug ?? ''),
    ...(Array.isArray(fact.tags) ? fact.tags.map((tag) => normalizeText(tag)) : []),
  ];

  return terms.every((term) => fields.some((field) => field.includes(term)));
}

function handleSearchInput(event) {
  searchQuery = event.target.value.trim();
  applyFilters();
}

function handleDecadeChange(event) {
  selectedDecade = event.target.value;
  applyFilters();
}

function handleCategoryChipClick(event) {
  const chip = event.target.closest('.category-chip');
  if (!chip) return;

  const clickedSlug = chip.dataset.category || '';
  selectedCategory = clickedSlug;
  updateActiveCategoryChip();
  applyFilters();
}

function clearFilters() {
  searchQuery = '';
  selectedCategory = '';
  selectedDecade = '';

  if (searchInput) searchInput.value = '';
  if (decadeSelect) decadeSelect.value = '';
  updateActiveCategoryChip();
  applyFilters();
}

// Combinar busca multi-termo, categoria e década em memória
function applyFilters() {
  const terms = extractSearchTerms(searchQuery);
  const decadeNum = selectedDecade ? Number(selectedDecade) : null;
  const hasActiveFilters = Boolean(terms.length || selectedCategory || selectedDecade);

  filteredFacts = allFacts.filter((fact) => {
    if (terms.length && !matchesSearchTerms(fact, terms)) {
      return false;
    }

    if (selectedCategory) {
      const factSlug = fact.categoriaSlug || toCategorySlug(fact.categoria || '');
      if (factSlug !== selectedCategory) {
        return false;
      }
    }

    if (decadeNum !== null) {
      const factDecade = Math.floor(Number(fact.ano) / 10) * 10;
      if (factDecade !== decadeNum) {
        return false;
      }
    }

    return true;
  });

  populateYearSelect(filteredFacts);

  if (!filteredFacts.length) {
    updateSearchFeedback('Nenhum fato encontrado para os filtros aplicados.', true);
    factCard.classList.add('hidden');
    prevBtn.disabled = true;
    nextBtn.disabled = true;
    if (randomBtn) randomBtn.disabled = true;
    return;
  }

  if (randomBtn) randomBtn.disabled = false;

  if (hasActiveFilters) {
    const label = filteredFacts.length === 1 ? 'fato encontrado' : 'fatos encontrados';
    updateSearchFeedback(`${filteredFacts.length} ${label}.`, false);
  } else {
    updateSearchFeedback('');
  }

  const currentStillVisible = filteredFacts.some((f) => f.ano === currentYear);
  if (currentStillVisible) {
    selectFactByYear(currentYear);
  } else {
    const fallbackFact = hasActiveFilters
      ? filteredFacts[0]
      : filteredFacts[filteredFacts.length - 1];
    selectFactByYear(fallbackFact.ano);
  }
}

function updateSearchFeedback(message, isEmpty = false) {
  if (!message) {
    searchFeedback.textContent = '';
    searchFeedback.classList.remove('is-empty');
    if (clearFiltersBtn) clearFiltersBtn.classList.add('hidden');
    if (filterFeedbackRow) filterFeedbackRow.classList.add('hidden');
    return;
  }

  searchFeedback.textContent = message;
  searchFeedback.classList.toggle('is-empty', isEmpty);
  if (clearFiltersBtn) clearFiltersBtn.classList.toggle('hidden', !isEmpty);
  if (filterFeedbackRow) filterFeedbackRow.classList.remove('hidden');
}

// Handler para mudança de ano no select
function handleYearChange(event) {
  const year = Number(event.target.value);
  if (Number.isInteger(year) && year > 0) {
    selectFactByYear(year);
  }
}

// Navegação pelo teclado (← / →), ignorando campos de formulário e aba Quiz
function handleKeyDown(event) {
  if (window.QuizUI && typeof window.QuizUI.isQuizActive === 'function' && window.QuizUI.isQuizActive()) {
    return;
  }

  const active = document.activeElement;
  const tag = active ? active.tagName : '';
  if (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    (active && active.isContentEditable)
  ) {
    return;
  }

  if (event.key === 'ArrowLeft') {
    event.preventDefault();
    showPreviousFact();
  } else if (event.key === 'ArrowRight') {
    event.preventDefault();
    showNextFact();
  }
}

function setImageLoading(isLoading) {
  if (factImage) {
    factImage.classList.toggle('is-loading', isLoading);
  }
  if (factImageContainer) {
    factImageContainer.classList.toggle('is-loading', isLoading);
  }
}

function formatDecade(year) {
  return `Anos ${Math.floor(Number(year) / 10) * 10}`;
}

function toCategorySlug(category) {
  return normalizeText(category)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function updateFactBadges(fact) {
  if (decadeBadge) {
    decadeBadge.textContent = formatDecade(fact.ano);
  }

  if (categoryBadge) {
    const rawCategory = typeof fact.categoria === 'string' ? fact.categoria.trim() : '';
    if (rawCategory) {
      categoryBadge.textContent = rawCategory;
      categoryBadge.dataset.category = fact.categoriaSlug || toCategorySlug(rawCategory);
      categoryBadge.classList.remove('hidden');
    } else {
      categoryBadge.textContent = '';
      delete categoryBadge.dataset.category;
      categoryBadge.classList.add('hidden');
    }
  }
}

function handleImageLoad() {
  setImageLoading(false);
}

// Fallback seguro (SVG inline) se a imagem externa falhar
function handleImageError() {
  if (factImage.src !== FALLBACK_SVG_DATA_URI) {
    factImage.src = FALLBACK_SVG_DATA_URI;
  }
  setImageLoading(false);
}

// Selecionar e exibir fato a partir dos dados em memória
function selectFactByYear(year) {
  const numericYear = Number(year);
  const fact = allFacts.find((f) => f.ano === numericYear);

  if (!fact) {
    showError('Fato não encontrado para o ano informado.');
    return;
  }

  currentYear = fact.ano;
  yearSelect.value = String(fact.ano);
  syncUrlWithYear(fact.ano);
  displayFact(fact);
  updateNavigationButtons();
}

// Sincronizar URL com ?ano=YYYY sem recarregar a página
function syncUrlWithYear(year) {
  try {
    const url = new URL(window.location.href);
    url.searchParams.set('ano', String(year));
    window.history.replaceState(null, '', url.toString());
  } catch {
    // Ignora falha de history API em ambientes restritos
  }
}

// Exibir fato na tela usando textContent (prevenção XSS)
function displayFact(fact) {
  factYear.textContent = String(fact.ano);
  updateFactBadges(fact);
  factDescription.textContent = fact.fato;

  const imagePath = fact.imagem || FALLBACK_SVG_DATA_URI;
  factImage.alt = `Fato histórico de ${fact.ano}: ${fact.fato}`;
  factImage.referrerPolicy = 'no-referrer';
  factImage.loading = 'eager';

  if (factImage.src !== imagePath) {
    setImageLoading(true);
    factImage.src = imagePath;
  }

  if (factImage.complete && factImage.naturalWidth > 0) {
    setImageLoading(false);
  }

  hideLoading();
  hideError();
  factCard.classList.remove('hidden');

  // Trigger reflow para animação
  void factCard.offsetWidth;
}

// Mostrar fato anterior na lista ativa
function showPreviousFact() {
  const list = filteredFacts;
  const currentIndex = list.findIndex((f) => f.ano === currentYear);
  if (currentIndex > 0) {
    selectFactByYear(list[currentIndex - 1].ano);
  }
}

// Mostrar próximo fato na lista ativa
function showNextFact() {
  const list = filteredFacts;
  const currentIndex = list.findIndex((f) => f.ano === currentYear);
  if (currentIndex >= 0 && currentIndex < list.length - 1) {
    selectFactByYear(list[currentIndex + 1].ano);
  }
}

// Mostrar fato aleatório a partir da lista ativa em memória
function showRandomFact() {
  const list = filteredFacts;
  if (!list.length) return;
  if (list.length === 1) {
    selectFactByYear(list[0].ano);
    return;
  }

  let candidate = null;
  do {
    const randomIndex = Math.floor(Math.random() * list.length);
    candidate = list[randomIndex];
  } while (candidate.ano === currentYear);

  selectFactByYear(candidate.ano);
}

// Atualizar estado dos botões de navegação
function updateNavigationButtons() {
  const list = filteredFacts;
  const currentIndex = list.findIndex((f) => f.ano === currentYear);

  prevBtn.disabled = currentIndex <= 0;
  nextBtn.disabled = currentIndex === -1 || currentIndex === list.length - 1;
}

// Mostrar estado de loading
function showLoading() {
  factCard.classList.add('hidden');
  errorState.classList.add('hidden');
  loadingState.classList.remove('hidden');
}

// Esconder estado de loading
function hideLoading() {
  loadingState.classList.add('hidden');
}

// Mostrar erro
function showError(message) {
  factCard.classList.add('hidden');
  loadingState.classList.add('hidden');
  errorMessage.textContent = message;
  errorState.classList.remove('hidden');
}

// Esconder erro
function hideError() {
  errorState.classList.add('hidden');
}

// Inicializar quando o DOM estiver pronto
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
