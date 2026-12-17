const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const {
  ANO_MIN,
  ANO_MAX,
  servicoValidaAno,
  servicoBuscarFatoPorAno,
  servicoBuscarFatosPorTermo,
} = require('../servico');
const { fatosHistoricos } = require('../fatos');

describe('servico.js', () => {
  it('calcula ANO_MIN e ANO_MAX dinamicamente a partir dos fatos', () => {
    assert.equal(ANO_MIN, 1920);
    assert.equal(ANO_MAX, 2026);
    assert.equal(fatosHistoricos.length, 107);
  });

  describe('servicoValidaAno', () => {
    it('aceita anos válidos dentro do intervalo (número ou string)', () => {
      assert.equal(servicoValidaAno(1920), true);
      assert.equal(servicoValidaAno('1969'), true);
      assert.equal(servicoValidaAno(' 2026 '), true);
    });

    it('rejeita valores vazios, não numéricos ou fora do intervalo', () => {
      assert.equal(servicoValidaAno(undefined), false);
      assert.equal(servicoValidaAno(null), false);
      assert.equal(servicoValidaAno(''), false);
      assert.equal(servicoValidaAno('   '), false);
      assert.equal(servicoValidaAno('abc'), false);
      assert.equal(servicoValidaAno('1969a'), false);
      assert.equal(servicoValidaAno('1969.5'), false);
      assert.equal(servicoValidaAno(ANO_MIN - 1), false);
      assert.equal(servicoValidaAno(ANO_MAX + 1), false);
    });
  });

  describe('servicoBuscarFatoPorAno', () => {
    it('retorna o fato correspondente em camelCase com ano numérico', () => {
      const fato1950 = servicoBuscarFatoPorAno('1950');
      assert.equal(fato1950.ano, 1950);
      assert.equal(
        fato1950.fato,
        'Uruguai vence o Brasil na final da Copa do Mundo (Maracanazo)'
      );
      assert.equal(typeof fato1950.imagem, 'string');
      assert.ok(fato1950.imagem.startsWith('https://'));

      const fato2026 = servicoBuscarFatoPorAno(2026);
      assert.equal(fato2026.ano, 2026);
      assert.equal(typeof fato2026.fato, 'string');
      assert.equal(typeof fato2026.imagem, 'string');
      assert.ok(fato2026.imagem.startsWith('https://'));
    });

    it('retorna undefined para anos inválidos ou fora do intervalo', () => {
      assert.equal(servicoBuscarFatoPorAno('abc'), undefined);
      assert.equal(servicoBuscarFatoPorAno(1800), undefined);
      assert.equal(servicoBuscarFatoPorAno(''), undefined);
    });
  });

  describe('servicoBuscarFatosPorTermo', () => {
    it('busca ignorando maiúsculas e acentos', () => {
      const resultados = servicoBuscarFatosPorTermo('REVOLUCAO');
      assert.ok(resultados.length > 0);
      assert.ok(resultados.some((item) => item.fato.includes('Revolução')));
    });

    it('busca também por ano', () => {
      const resultados = servicoBuscarFatosPorTermo('2025');
      assert.equal(resultados.length, 1);
      assert.equal(resultados[0].ano, 2025);
    });

    it('retorna todos os fatos quando o termo está vazio e array vazio quando não há correspondência', () => {
      assert.equal(servicoBuscarFatosPorTermo('').length, fatosHistoricos.length);
      assert.deepEqual(servicoBuscarFatosPorTermo('termo-inexistente-xyz'), []);
    });
  });
});
