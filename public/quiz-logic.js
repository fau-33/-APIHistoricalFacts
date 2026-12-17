(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (root && typeof root === 'object') {
    root.QuizLogic = api;
  }
})(typeof window !== 'undefined' ? window : globalThis, function () {
  const PONTOS_ACERTO = 100;
  const PONTOS_ERRO = -50;

  function embaralharArray(lista) {
    const copia = Array.isArray(lista) ? [...lista] : [];
    for (let i = copia.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copia[i], copia[j]] = [copia[j], copia[i]];
    }
    return copia;
  }

  function mascararAnoNoTexto(texto, ano) {
    if (typeof texto !== 'string') {
      return '';
    }
    if (ano === undefined || ano === null || String(ano).trim() === '') {
      return texto;
    }

    const anoEscapado = String(ano)
      .trim()
      .replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`\\b${anoEscapado}\\b`, 'g');
    return texto.replace(regex, '____');
  }

  function gerarOpcoesDeAno(anoCorreto, todosOsAnos, totalOpcoes = 4) {
    const correto = Number(anoCorreto);
    const limite = Math.max(1, Number(totalOpcoes) || 4);
    const unicos = Array.from(
      new Set(
        (Array.isArray(todosOsAnos) ? todosOsAnos : [])
          .map((ano) => Number(ano))
          .filter((ano) => Number.isInteger(ano) && ano !== correto)
      )
    );

    const proximos = unicos.filter((ano) => Math.abs(ano - correto) <= 15);
    const medios = unicos.filter(
      (ano) => Math.abs(ano - correto) > 15 && Math.abs(ano - correto) <= 30
    );
    const distantes = unicos.filter((ano) => Math.abs(ano - correto) > 30);

    const distratores = [];
    const precisam = limite - 1;

    for (const grupo of [proximos, medios, distantes]) {
      if (distratores.length >= precisam) break;
      const embaralhado = embaralharArray(grupo);
      for (const ano of embaralhado) {
        if (distratores.length >= precisam) break;
        distratores.push(ano);
      }
    }

    return embaralharArray([correto, ...distratores]);
  }

  function criarPartidaQuiz(fatos, { quantidade = 10, categoriaSlug = '' } = {}) {
    const listaBase = Array.isArray(fatos) ? fatos : [];
    const slugFiltro = typeof categoriaSlug === 'string' ? categoriaSlug.trim() : '';

    const filtrados = slugFiltro
      ? listaBase.filter((item) => item.categoriaSlug === slugFiltro)
      : listaBase;

    const todosOsAnos = Array.from(new Set(listaBase.map((item) => item.ano)));
    const totalPerguntas = Math.min(Math.max(0, Number(quantidade) || 0), filtrados.length);
    const selecionados = embaralharArray(filtrados).slice(0, totalPerguntas);

    const perguntas = selecionados.map((item) => ({
      anoCorreto: item.ano,
      enunciado: mascararAnoNoTexto(item.fato, item.ano),
      fatoOriginal: item.fato,
      imagem: item.imagem,
      categoria: item.categoria,
      categoriaSlug: item.categoriaSlug,
      opcoes: gerarOpcoesDeAno(item.ano, todosOsAnos, 4),
    }));

    return {
      perguntas,
      indiceAtual: 0,
      pontos: 0,
      acertos: 0,
      erros: 0,
      sequencia: 0,
      melhorSequencia: 0,
      finalizado: perguntas.length === 0,
    };
  }

  function avaliarResposta(estado, anoEscolhido) {
    if (!estado || estado.finalizado || !estado.perguntas[estado.indiceAtual]) {
      return {
        estado: estado ? { ...estado } : estado,
        resultado: {
          acertou: false,
          deltaPontos: 0,
          anoCorreto: null,
        },
      };
    }

    const perguntaAtual = estado.perguntas[estado.indiceAtual];
    const anoCorreto = perguntaAtual.anoCorreto;
    const acertou = Number(anoEscolhido) === Number(anoCorreto);
    const deltaPontos = acertou ? PONTOS_ACERTO : PONTOS_ERRO;
    const pontos = Math.max(0, estado.pontos + deltaPontos);
    const acertos = acertou ? estado.acertos + 1 : estado.acertos;
    const erros = acertou ? estado.erros : estado.erros + 1;
    const sequencia = acertou ? estado.sequencia + 1 : 0;
    const melhorSequencia = Math.max(estado.melhorSequencia, sequencia);
    const proximoIndice = estado.indiceAtual + 1;
    const finalizado = proximoIndice >= estado.perguntas.length;

    return {
      estado: {
        ...estado,
        indiceAtual: proximoIndice,
        pontos,
        acertos,
        erros,
        sequencia,
        melhorSequencia,
        finalizado,
      },
      resultado: {
        acertou,
        deltaPontos,
        anoCorreto,
      },
    };
  }

  return {
    embaralharArray,
    mascararAnoNoTexto,
    gerarOpcoesDeAno,
    criarPartidaQuiz,
    avaliarResposta,
  };
});
