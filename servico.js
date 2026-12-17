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

function servicoBuscarFatosPorTermo(termo) {
  if (termo === undefined || termo === null || !String(termo).trim()) {
    return fatosHistoricos;
  }

  const termoNormalizado = normalizarTexto(String(termo).trim());
  return fatosHistoricos.filter(
    (item) =>
      normalizarTexto(item.fato).includes(termoNormalizado) ||
      String(item.ano).includes(termoNormalizado)
  );
}

module.exports = {
  ANO_MIN,
  ANO_MAX,
  servicoValidaAno,
  servicoBuscarFatoPorAno,
  servicoBuscarFatosPorTermo,
};
