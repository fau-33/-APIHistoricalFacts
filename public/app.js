// Estado da aplicação
let allFacts = [];
let currentYear = null;

// Elementos DOM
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

const DEFAULT_PEXELS_ID = '1461360';

// Inicializar aplicação
async function init() {
  showLoading();
  try {
    await loadAllFacts();
    populateYearSelect();
    setupEventListeners();
    loadInitialFact();
  } catch (error) {
    showError('Erro ao carregar a aplicação. Por favor, recarregue a página.');
    console.error('Erro na inicialização:', error);
  }
}

// Carregar todos os fatos da API uma única vez
async function loadAllFacts() {
  const response = await fetch('/api/fatos');
  if (!response.ok) {
    throw new Error('Erro ao buscar fatos históricos');
  }
  allFacts = await response.json();
}

// Popular o select com os anos
function populateYearSelect() {
  allFacts.forEach((fact) => {
    const option = document.createElement('option');
    option.value = String(fact.ano);
    option.textContent = String(fact.ano);
    yearSelect.appendChild(option);
  });
}

// Configurar event listeners
function setupEventListeners() {
  yearSelect.addEventListener('change', handleYearChange);
  prevBtn.addEventListener('click', showPreviousFact);
  nextBtn.addEventListener('click', showNextFact);
  randomBtn.addEventListener('click', showRandomFact);
  document.addEventListener('keydown', handleKeyDown);
  factImage.addEventListener('error', handleImageError);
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

// Fallback se a imagem falhar
function handleImageError() {
  const fallbackUrl = buildPexelsUrl(DEFAULT_PEXELS_ID);
  if (factImage.src !== fallbackUrl) {
    factImage.src = fallbackUrl;
  }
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
  const url = new URL(window.location.href);
  url.searchParams.set('ano', String(year));
  window.history.replaceState(null, '', url.toString());
}

// Exibir fato na tela usando textContent (prevenção XSS)
function displayFact(fact) {
  factYear.textContent = String(fact.ano);
  factDescription.textContent = fact.fato;

  const imagePath = getImagePath(String(fact.ano));
  factImage.src = imagePath;
  factImage.alt = `Imagem representando: ${fact.fato}`;

  hideLoading();
  hideError();
  factCard.classList.remove('hidden');

  // Trigger reflow para animação
  void factCard.offsetWidth;
}

function buildPexelsUrl(id) {
  return `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=1`;
}

// Obter caminho da imagem
function getImagePath(year) {
  const imageMap = {
    '1920': '466685',   // Sufrágio / Época vintage
    '1922': '1183992',  // Arte moderna / Galeria
    '1929': '220201',   // Wall Street / Cidade antiga
    '1939': '163428',   // Guerra / História
    '1944': '163428',   // Guerra / História
    '1945': '163428',   // Guerra / História
    '1950': '1884574',  // Estádio de futebol
    '1960': '1106476',  // Arquitetura moderna
    '1961': '41162',    // Espaço / Astronauta
    '1969': '41162',    // Lua / Espaço
    '1970': '1884574',  // Futebol / Estádio
    '1976': '16129703', // Computador antigo
    '1981': '15852419', // Tecnologia retro
    '1989': '1548398',  // Muro / História
    '1996': '15403241', // Ciência (Dolly)
    '1998': '15731647', // Tecnologia (Google)
    '2001': '161901',   // Memorial
    '2002': '15183316', // Troféu / Esporte
    '2007': '15566567', // iPhone / Smartphone
    '2008': '16119747', // Gráficos (Crise)
    '2014': '15080986', // Estádio / Copa
    '2020': '4033148',  // COVID / Saúde
    '2022': '16462412', // Guerra / Bandeira (conceitual)
  };

  const id = imageMap[year] || DEFAULT_PEXELS_ID;
  return buildPexelsUrl(id);
}

// Mostrar fato anterior
function showPreviousFact() {
  const currentIndex = allFacts.findIndex((f) => f.ano === currentYear);
  if (currentIndex > 0) {
    selectFactByYear(allFacts[currentIndex - 1].ano);
  }
}

// Mostrar próximo fato
function showNextFact() {
  const currentIndex = allFacts.findIndex((f) => f.ano === currentYear);
  if (currentIndex >= 0 && currentIndex < allFacts.length - 1) {
    selectFactByYear(allFacts[currentIndex + 1].ano);
  }
}

// Mostrar fato aleatório a partir da lista em memória
function showRandomFact() {
  if (!allFacts.length) return;
  if (allFacts.length === 1) {
    selectFactByYear(allFacts[0].ano);
    return;
  }

  let candidate = null;
  do {
    const randomIndex = Math.floor(Math.random() * allFacts.length);
    candidate = allFacts[randomIndex];
  } while (candidate.ano === currentYear);

  selectFactByYear(candidate.ano);
}

// Atualizar estado dos botões de navegação
function updateNavigationButtons() {
  const currentIndex = allFacts.findIndex((f) => f.ano === currentYear);

  prevBtn.disabled = currentIndex <= 0;
  nextBtn.disabled = currentIndex === -1 || currentIndex === allFacts.length - 1;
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
