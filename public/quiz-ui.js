(function () {
  const RECORD_STORAGE_KEY = 'fatosHistoricosQuizRecord';
  const QUIZ_FALLBACK_SVG =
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

  let factsPool = [];
  let quizState = null;
  let activeMode = 'explore';
  let questionAnswered = false;
  let bestRecord = 0;
  let recordAtMatchStart = 0;
  let initialized = false;

  // Elementos DOM
  const tabExplore = document.getElementById('tabExplore');
  const tabQuiz = document.getElementById('tabQuiz');
  const exploreSection = document.getElementById('exploreSection');
  const quizSection = document.getElementById('quizSection');
  const quizThemeSelect = document.getElementById('quizThemeSelect');
  const quizRestartBtn = document.getElementById('quizRestartBtn');
  const quizProgress = document.getElementById('quizProgress');
  const quizScore = document.getElementById('quizScore');
  const quizStreak = document.getElementById('quizStreak');
  const quizRecord = document.getElementById('quizRecord');
  const quizCard = document.getElementById('quizCard');
  const quizImage = document.getElementById('quizImage');
  const quizImageContainer = quizImage ? quizImage.closest('.fact-image-container') : null;
  const quizCategoryBadge = document.getElementById('quizCategoryBadge');
  const quizQuestion = document.getElementById('quizQuestion');
  const quizOptions = document.getElementById('quizOptions');
  const quizFeedback = document.getElementById('quizFeedback');
  const quizNextBtn = document.getElementById('quizNextBtn');
  const quizNextBtnText = document.getElementById('quizNextBtnText');
  const quizSummary = document.getElementById('quizSummary');
  const quizNewRecordBadge = document.getElementById('quizNewRecordBadge');
  const quizSummaryScore = document.getElementById('quizSummaryScore');
  const quizSummaryHits = document.getElementById('quizSummaryHits');
  const quizSummaryMisses = document.getElementById('quizSummaryMisses');
  const quizSummaryBestStreak = document.getElementById('quizSummaryBestStreak');
  const quizPlayAgainBtn = document.getElementById('quizPlayAgainBtn');

  function loadStoredRecord() {
    try {
      const raw = window.localStorage.getItem(RECORD_STORAGE_KEY);
      const parsed = Number(raw);
      return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
    } catch {
      return 0;
    }
  }

  function saveStoredRecord(value) {
    try {
      window.localStorage.setItem(RECORD_STORAGE_KEY, String(value));
    } catch {
      // Ignora indisponibilidade de localStorage
    }
  }

  function setQuizImageLoading(isLoading) {
    if (quizImage) {
      quizImage.classList.toggle('is-loading', isLoading);
    }
    if (quizImageContainer) {
      quizImageContainer.classList.toggle('is-loading', isLoading);
    }
  }

  function handleQuizImageLoad() {
    setQuizImageLoading(false);
  }

  function handleQuizImageError() {
    if (quizImage && quizImage.src !== QUIZ_FALLBACK_SVG) {
      quizImage.src = QUIZ_FALLBACK_SVG;
    }
    setQuizImageLoading(false);
  }

  function populateThemeSelect(facts) {
    if (!quizThemeSelect) return;

    quizThemeSelect.replaceChildren();
    const allOption = document.createElement('option');
    allOption.value = '';
    allOption.textContent = 'Todos os temas';
    quizThemeSelect.appendChild(allOption);

    const categoryMap = new Map();
    facts.forEach((fact) => {
      if (fact.categoria && fact.categoriaSlug && !categoryMap.has(fact.categoriaSlug)) {
        categoryMap.set(fact.categoriaSlug, fact.categoria);
      }
    });

    const sorted = Array.from(categoryMap.entries()).sort((a, b) =>
      a[1].localeCompare(b[1], 'pt-BR')
    );

    sorted.forEach(([slug, label]) => {
      const option = document.createElement('option');
      option.value = slug;
      option.textContent = label;
      quizThemeSelect.appendChild(option);
    });
  }

  function switchMode(mode) {
    activeMode = mode === 'quiz' ? 'quiz' : 'explore';
    const isQuiz = activeMode === 'quiz';

    if (tabExplore) tabExplore.setAttribute('aria-selected', isQuiz ? 'false' : 'true');
    if (tabQuiz) tabQuiz.setAttribute('aria-selected', isQuiz ? 'true' : 'false');
    if (exploreSection) exploreSection.classList.toggle('hidden', isQuiz);
    if (quizSection) quizSection.classList.toggle('hidden', !isQuiz);

    if (isQuiz && !quizState && factsPool.length > 0) {
      startNewMatch();
    }
  }

  function updateStatusBar() {
    if (!quizState) return;
    const total = quizState.perguntas.length;
    const currentNumber = Math.min(
      quizState.indiceAtual + (questionAnswered ? 0 : 1),
      total
    );

    if (quizProgress) {
      quizProgress.textContent = total ? `${Math.max(1, currentNumber)}/${total}` : '0/0';
    }
    if (quizScore) quizScore.textContent = String(quizState.pontos);
    if (quizStreak) quizStreak.textContent = String(quizState.sequencia);
    if (quizRecord) quizRecord.textContent = String(bestRecord);
  }

  function startNewMatch() {
    if (!window.QuizLogic || !factsPool.length) return;

    const categoriaSlug = quizThemeSelect ? quizThemeSelect.value : '';
    quizState = window.QuizLogic.criarPartidaQuiz(factsPool, {
      quantidade: 10,
      categoriaSlug,
    });
    questionAnswered = false;
    recordAtMatchStart = bestRecord;

    if (quizSummary) quizSummary.classList.add('hidden');
    if (quizNewRecordBadge) quizNewRecordBadge.classList.add('hidden');

    if (!quizState.perguntas.length) {
      if (quizCard) quizCard.classList.add('hidden');
      updateStatusBar();
      return;
    }

    renderCurrentQuestion();
  }

  function renderCurrentQuestion() {
    if (!quizState || quizState.finalizado) {
      renderSummary();
      return;
    }

    const pergunta = quizState.perguntas[quizState.indiceAtual];
    questionAnswered = false;
    updateStatusBar();

    if (quizSummary) quizSummary.classList.add('hidden');
    if (quizCard) quizCard.classList.remove('hidden');

    if (quizCategoryBadge) {
      if (pergunta.categoria) {
        quizCategoryBadge.textContent = pergunta.categoria;
        quizCategoryBadge.dataset.category = pergunta.categoriaSlug || '';
        quizCategoryBadge.classList.remove('hidden');
      } else {
        quizCategoryBadge.textContent = '';
        delete quizCategoryBadge.dataset.category;
        quizCategoryBadge.classList.add('hidden');
      }
    }

    if (quizQuestion) {
      quizQuestion.textContent = pergunta.enunciado;
    }

    if (quizImage) {
      const imagePath = pergunta.imagem || QUIZ_FALLBACK_SVG;
      quizImage.alt = `Imagem histórica do quiz: ${pergunta.enunciado}`;
      quizImage.referrerPolicy = 'no-referrer';
      quizImage.loading = 'eager';

      if (quizImage.src !== imagePath) {
        setQuizImageLoading(true);
        quizImage.src = imagePath;
      }

      if (quizImage.complete && quizImage.naturalWidth > 0) {
        setQuizImageLoading(false);
      }
    }

    if (quizFeedback) {
      quizFeedback.textContent = '';
      quizFeedback.classList.add('hidden');
      quizFeedback.classList.remove('is-correct', 'is-wrong');
    }

    if (quizNextBtn) {
      quizNextBtn.classList.add('hidden');
    }

    if (quizOptions) {
      quizOptions.replaceChildren();
      pergunta.opcoes.forEach((ano) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'quiz-option-btn';
        button.dataset.year = String(ano);
        button.textContent = String(ano);
        quizOptions.appendChild(button);
      });
    }
  }

  function handleOptionClick(event) {
    const button = event.target.closest('.quiz-option-btn');
    if (!button || questionAnswered || !quizState || quizState.finalizado) {
      return;
    }

    questionAnswered = true;
    const chosenYear = Number(button.dataset.year);
    const { estado, resultado } = window.QuizLogic.avaliarResposta(quizState, chosenYear);
    quizState = estado;

    if (quizState.pontos > bestRecord) {
      bestRecord = quizState.pontos;
      saveStoredRecord(bestRecord);
    }

    if (quizOptions) {
      const buttons = quizOptions.querySelectorAll('.quiz-option-btn');
      buttons.forEach((btn) => {
        btn.disabled = true;
        const btnYear = Number(btn.dataset.year);
        if (btnYear === resultado.anoCorreto) {
          btn.classList.add('is-correct');
        } else if (btn === button && !resultado.acertou) {
          btn.classList.add('is-wrong');
        }
      });
    }

    if (quizFeedback) {
      if (resultado.acertou) {
        quizFeedback.textContent = `Acertou! +100 pts — Ano correto: ${resultado.anoCorreto}`;
        quizFeedback.classList.add('is-correct');
        quizFeedback.classList.remove('is-wrong');
      } else {
        quizFeedback.textContent = `Errou! -50 pts — Ano correto: ${resultado.anoCorreto}`;
        quizFeedback.classList.add('is-wrong');
        quizFeedback.classList.remove('is-correct');
      }
      quizFeedback.classList.remove('hidden');
    }

    updateStatusBar();

    if (quizNextBtn && quizNextBtnText) {
      quizNextBtnText.textContent = quizState.finalizado
        ? 'Ver resultado final'
        : 'Próxima pergunta';
      quizNextBtn.classList.remove('hidden');
    }
  }

  function handleNextClick() {
    if (!quizState) return;
    if (quizState.finalizado) {
      renderSummary();
    } else {
      renderCurrentQuestion();
    }
  }

  function renderSummary() {
    if (!quizState) return;

    if (quizCard) quizCard.classList.add('hidden');
    if (quizSummary) quizSummary.classList.remove('hidden');

    if (quizSummaryScore) quizSummaryScore.textContent = String(quizState.pontos);
    if (quizSummaryHits) quizSummaryHits.textContent = String(quizState.acertos);
    if (quizSummaryMisses) quizSummaryMisses.textContent = String(quizState.erros);
    if (quizSummaryBestStreak) {
      quizSummaryBestStreak.textContent = String(quizState.melhorSequencia);
    }

    const bateuRecorde = quizState.pontos > recordAtMatchStart && quizState.pontos > 0;
    if (quizNewRecordBadge) {
      quizNewRecordBadge.classList.toggle('hidden', !bateuRecorde);
    }

    updateStatusBar();
  }

  function setupListeners() {
    if (tabExplore) tabExplore.addEventListener('click', () => switchMode('explore'));
    if (tabQuiz) tabQuiz.addEventListener('click', () => switchMode('quiz'));
    if (quizRestartBtn) quizRestartBtn.addEventListener('click', startNewMatch);
    if (quizPlayAgainBtn) quizPlayAgainBtn.addEventListener('click', startNewMatch);
    if (quizThemeSelect) {
      quizThemeSelect.addEventListener('change', () => {
        if (activeMode === 'quiz') {
          startNewMatch();
        }
      });
    }
    if (quizOptions) quizOptions.addEventListener('click', handleOptionClick);
    if (quizNextBtn) quizNextBtn.addEventListener('click', handleNextClick);
    if (quizImage) {
      quizImage.addEventListener('load', handleQuizImageLoad);
      quizImage.addEventListener('error', handleQuizImageError);
    }
  }

  function init(facts) {
    factsPool = Array.isArray(facts) ? facts : [];
    bestRecord = loadStoredRecord();
    populateThemeSelect(factsPool);

    if (!initialized) {
      setupListeners();
      initialized = true;
    }

    if (quizRecord) {
      quizRecord.textContent = String(bestRecord);
    }
  }

  window.QuizUI = {
    init,
    isQuizActive: () => activeMode === 'quiz',
    switchMode,
  };
})();
