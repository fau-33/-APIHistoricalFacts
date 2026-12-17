const { fatosHistoricos } = require('./fatos.js');

const anosDisponiveis = fatosHistoricos.map((item) => item.ano);
const ANO_MIN = Math.min(...anosDisponiveis);
const ANO_MAX = Math.max(...anosDisponiveis);

function normalizarTexto(texto) {
  return String(texto)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function servicoValidaAno(ano) {
  if (ano === undefined || ano === null) {
    return false;
  }

  const texto = String(ano).trim();
  if (!/^\d+$/.test(texto)) {
    return false;
  }

  const anoNumerico = Number(texto);
  return Number.isInteger(anoNumerico) && anoNumerico >= ANO_MIN && anoNumerico <= ANO_MAX;
}

function servicoBuscarFatoPorAno(ano) {
  if (!servicoValidaAno(ano)) {
    return undefined;
  }

  const anoNumerico = Number(String(ano).trim());
  return fatosHistoricos.find((fato) => fato.ano === anoNumerico);
}

function extrairTermos(termo) {
  if (termo === undefined || termo === null) {
    return [];
  }

  return normalizarTexto(String(termo).trim())
    .split(/\s+/)
    .filter(Boolean);
}

function fatoCasaTermos(item, termos) {
  if (termos.length === 0) {
    return true;
  }

  const campos = [
    String(item.ano ?? ''),
    normalizarTexto(item.fato ?? ''),
    normalizarTexto(item.categoria ?? ''),
    normalizarTexto(item.categoriaSlug ?? ''),
    ...(Array.isArray(item.tags) ? item.tags.map((tag) => normalizarTexto(tag)) : []),
  ];

  return termos.every((termo) => campos.some((campo) => campo.includes(termo)));
}

function servicoValidaDecada(decada) {
  if (decada === undefined || decada === null) {
    return false;
  }

  const texto = String(decada).trim();
  return /^\d+$/.test(texto);
}

function servicoBuscarFatosPorTermo(termo) {
  const termos = extrairTermos(termo);
  if (termos.length === 0) {
    return fatosHistoricos;
  }

  return fatosHistoricos.filter((item) => fatoCasaTermos(item, termos));
}

function servicoFiltrarFatos({ busca, categoria, decada } = {}) {
  const termos = extrairTermos(busca);
  const categoriaNormalizada =
    categoria !== undefined && categoria !== null && String(categoria).trim()
      ? normalizarTexto(String(categoria).trim())
      : null;

  const temDecada =
    decada !== undefined && decada !== null && String(decada).trim() !== '';
  let inicioDecada = null;

  if (temDecada) {
    if (!servicoValidaDecada(decada)) {
      return [];
    }
    const decadaNumerica = Number(String(decada).trim());
    inicioDecada = Math.floor(decadaNumerica / 10) * 10;
  }

  return fatosHistoricos.filter((item) => {
    if (termos.length > 0 && !fatoCasaTermos(item, termos)) {
      return false;
    }

    if (categoriaNormalizada) {
      const nomeMatch = normalizarTexto(item.categoria ?? '') === categoriaNormalizada;
      const slugMatch = normalizarTexto(item.categoriaSlug ?? '') === categoriaNormalizada;
      if (!nomeMatch && !slugMatch) {
        return false;
      }
    }

    if (inicioDecada !== null) {
      if (item.ano < inicioDecada || item.ano > inicioDecada + 9) {
        return false;
      }
    }

    return true;
  });
}

function servicoListarCategorias() {
  const mapa = new Map();

  for (const item of fatosHistoricos) {
    const slug = item.categoriaSlug || normalizarTexto(item.categoria ?? '');
    if (!slug) {
      continue;
    }

    if (!mapa.has(slug)) {
      mapa.set(slug, {
        categoria: item.categoria,
        slug,
        total: 0,
      });
    }

    mapa.get(slug).total += 1;
  }

  return Array.from(mapa.values()).sort((a, b) =>
    a.categoria.localeCompare(b.categoria, 'pt-BR')
  );
}

module.exports = {
  ANO_MIN,
  ANO_MAX,
  servicoValidaAno,
  servicoValidaDecada,
  servicoBuscarFatoPorAno,
  servicoBuscarFatosPorTermo,
  servicoFiltrarFatos,
  servicoListarCategorias,
};
