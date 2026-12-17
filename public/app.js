// Estado da aplicação
let allFacts = [];
let filteredFacts = [];
let currentYear = null;

// Elementos DOM
const searchInput = document.getElementById('searchInput');
const searchFeedback = document.getElementById('searchFeedback');
const yearSelect = document.getElementById('yearSelect');
const randomBtn = document.getElementById('randomBtn');
const loadingState = document.getElementById('loadingState');
const errorState = document.getElementById('errorState');
const errorMessage = document.getElementById('errorMessage');
const factCard = document.getElementById('factCard');
const factYear = document.getElementById('factYear');
const factDescription = document.getElementById('factDescription');
const factImage = document.getElementById('factImage');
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

const YEAR_IMAGE_MAP = {
  '1920': '466685',
  '1922': '1183992',
  '1929': '220201',
  '1950': '1884574',
  '1960': '1106476',
  '1969': '41162',
  '1976': '16129703',
  '1989': '1548398',
  '2001': '161901',
  '2007': '15566567',
  '2020': '4033148',
};

const THEME_IMAGE_RULES = [
  { keywords: ['lua', 'espaco', 'sputnik', 'astronauta', 'eclipse', 'gagarin', 'armstrong'], id: '41162' },
  { keywords: ['guerra', 'militar', 'batalha', 'ataque', 'invasao', 'pearl harbor', 'normandia', 'capitolio', 'terrorista'], id: '163428' },
  { keywords: ['copa', 'futebol', 'olimpic', 'mundial', 'bicampeao', 'tricampeao', 'pentacampeao'], id: '1884574' },
  { keywords: ['computador', 'intel', 'ibm', 'apple', 'google', 'iphone', 'twitter', 'televisao', 'bug do milenio', 'y2k'], id: '15731647' },
  { keywords: ['dna', 'penicilina', 'hiv', 'covid', 'pandemia', 'transplante', 'clonagem', 'boson', 'cientista'], id: '4033148' },
  { keywords: ['terremoto', 'tsunami', 'furacao', 'chernobyl', 'incendio', 'clima', 'ozonio', 'cop30', 'paris'], id: '1118873' },
  { keywords: ['arte', 'star wars', 'filme', 'catedral', 'arquitetura', 'empire state', 'brasilia'], id: '1183992' },
  { keywords: ['constituicao', 'presidente', 'vargas', 'lula', 'obama', 'kennedy', 'hitler', 'lenin', 'impeachment', 'revolucao', 'independencia', 'uniao europeia', 'plano real', 'euro', 'crise', 'bolsa'], id: '220201' },
];

const DECADE_IMAGE_MAP = {
  1920: '466685',
  1930: '220201',
  1940: '163428',
  1950: '1106476',
  1960: '41162',
  1970: '16129703',
  1980: '15852419',
  1990: '1548398',
  2000: '15566567',
  2010: '15080986',
  2020: '16462412',
};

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
    populateYearSelect(filteredFacts);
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
  if (searchInput) searchInput.addEventListener('input', handleSearchInput);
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

// Filtrar fatos em memória por palavra-chave ou ano
function handleSearchInput(event) {
  const query = event.target.value.trim();

  if (!query) {
    filteredFacts = [...allFacts];
    populateYearSelect(filteredFacts);
    updateSearchFeedback('');
    if (currentYear !== null) {
      yearSelect.value = String(currentYear);
      updateNavigationButtons();
    } else if (filteredFacts.length) {
      selectFactByYear(filteredFacts[filteredFacts.length - 1].ano);
    }
    return;
  }

  const normalizedQuery = normalizeText(query);
  filteredFacts = allFacts.filter(
    (fact) =>
      normalizeText(fact.fato).includes(normalizedQuery) ||
      String(fact.ano).includes(normalizedQuery)
  );

  populateYearSelect(filteredFacts);

  if (!filteredFacts.length) {
    updateSearchFeedback(`Nenhum fato encontrado para "${query}".`, true);
    factCard.classList.add('hidden');
    prevBtn.disabled = true;
    nextBtn.disabled = true;
    return;
  }

  const label = filteredFacts.length === 1 ? 'fato encontrado' : 'fatos encontrados';
  updateSearchFeedback(`${filteredFacts.length} ${label} para "${query}".`, false);

  const currentStillVisible = filteredFacts.some((f) => f.ano === currentYear);
  const targetYear = currentStillVisible ? currentYear : filteredFacts[0].ano;
  selectFactByYear(targetYear);
}

function updateSearchFeedback(message, isEmpty = false) {
  if (!message) {
    searchFeedback.textContent = '';
    searchFeedback.classList.add('hidden');
    searchFeedback.classList.remove('is-empty');
    return;
  }

  searchFeedback.textContent = message;
  searchFeedback.classList.remove('hidden');
  searchFeedback.classList.toggle('is-empty', isEmpty);
}

// Handler para mudança de ano no select
function handleYearChange(event) {
  const year = Number(event.target.value);
  if (Number.isInteger(year) && year > 0) {
    selectFactByYear(year);
  }
}

// Navegação pelo teclado (← / →), ignorando campos de formulário
function handleKeyDown(event) {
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

function handleImageLoad() {
  factImage.classList.remove('is-loading');
}

// Fallback seguro (SVG inline) se a imagem externa falhar
function handleImageError() {
  if (factImage.src !== FALLBACK_SVG_DATA_URI) {
    factImage.src = FALLBACK_SVG_DATA_URI;
  }
  factImage.classList.remove('is-loading');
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
  factDescription.textContent = fact.fato;

  const imagePath = getImagePath(fact);
  factImage.alt = `Fato histórico de ${fact.ano}: ${fact.fato}`;

  if (factImage.src !== imagePath) {
    factImage.classList.add('is-loading');
    factImage.src = imagePath;
  } else if (factImage.complete && factImage.naturalWidth > 0) {
    factImage.classList.remove('is-loading');
  }

  hideLoading();
  hideError();
  factCard.classList.remove('hidden');

  // Trigger reflow para animação
  void factCard.offsetWidth;
}

function buildPexelsUrl(id) {
  return `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=800`;
}

// Obter imagem por ano específico, tema do fato ou década
function getImagePath(fact) {
  const yearKey = String(fact.ano);
  if (YEAR_IMAGE_MAP[yearKey]) {
    return buildPexelsUrl(YEAR_IMAGE_MAP[yearKey]);
  }

  const normalizedFact = normalizeText(fact.fato);
  const matchedTheme = THEME_IMAGE_RULES.find((rule) =>
    rule.keywords.some((keyword) => normalizedFact.includes(keyword))
  );
  if (matchedTheme) {
    return buildPexelsUrl(matchedTheme.id);
  }

  const decade = Math.floor(fact.ano / 10) * 10;
  const decadeId = DECADE_IMAGE_MAP[decade];
  return decadeId ? buildPexelsUrl(decadeId) : FALLBACK_SVG_DATA_URI;
}

// Mostrar fato anterior na lista ativa
function showPreviousFact() {
  const list = filteredFacts.length ? filteredFacts : allFacts;
  const currentIndex = list.findIndex((f) => f.ano === currentYear);
  if (currentIndex > 0) {
    selectFactByYear(list[currentIndex - 1].ano);
  }
}

// Mostrar próximo fato na lista ativa
function showNextFact() {
  const list = filteredFacts.length ? filteredFacts : allFacts;
  const currentIndex = list.findIndex((f) => f.ano === currentYear);
  if (currentIndex >= 0 && currentIndex < list.length - 1) {
    selectFactByYear(list[currentIndex + 1].ano);
  }
}

// Mostrar fato aleatório a partir da lista ativa em memória
function showRandomFact() {
  const list = filteredFacts.length ? filteredFacts : allFacts;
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
  const list = filteredFacts.length ? filteredFacts : allFacts;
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
