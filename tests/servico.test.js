const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const {
  ANO_MIN,
  ANO_MAX,
  servicoValidaAno,
  servicoValidaDecada,
  servicoBuscarFatoPorAno,
  servicoBuscarFatosPorTermo,
  servicoFiltrarFatos,
  servicoListarCategorias,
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

    it('suporta busca multi-termo combinando campos como ano, fato, categoria, slug e tags', () => {
      const politica1964 = servicoBuscarFatosPorTermo('politica 1964');
      assert.ok(politica1964.length > 0);
      assert.ok(politica1964.some((item) => item.ano === 1964));

      const brasilCopa = servicoBuscarFatosPorTermo('  BRASIL   copa ');
      assert.ok(brasilCopa.length > 0);
      assert.ok(brasilCopa.some((item) => item.ano === 1950));
    });

    it('retorna todos os fatos quando o termo está vazio e array vazio quando não há correspondência', () => {
      assert.equal(servicoBuscarFatosPorTermo('').length, fatosHistoricos.length);
      assert.deepEqual(servicoBuscarFatosPorTermo('termo-inexistente-xyz'), []);
    });
  });

  describe('servicoFiltrarFatos', () => {
    it('filtra por categoria por nome ou slug ignorando acentos e maiúsculas', () => {
      const categorias = servicoListarCategorias();
      assert.ok(categorias.length > 0);

      const primeira = categorias[0];
      const porSlug = servicoFiltrarFatos({ categoria: primeira.slug });
      const porNome = servicoFiltrarFatos({ categoria: primeira.categoria.toUpperCase() });

      assert.equal(porSlug.length, primeira.total);
      assert.equal(porNome.length, primeira.total);
    });

    it('filtra por década (ex.: 1960 retorna fatos de 1960 a 1969)', () => {
      const decada1960 = servicoFiltrarFatos({ decada: 1960 });
      assert.ok(decada1960.length > 0);
      assert.ok(decada1960.every((item) => item.ano >= 1960 && item.ano <= 1969));
    });

    it('combina filtros de categoria, década e busca', () => {
      const combinados = servicoFiltrarFatos({
        categoria: 'politica',
        decada: '1960',
      });
      assert.ok(combinados.length > 0);
      assert.ok(combinados.every((item) => item.ano >= 1960 && item.ano <= 1969));
      assert.ok(combinados.some((item) => item.ano === 1964));

      const comBusca = servicoFiltrarFatos({
        categoria: 'politica',
        decada: '1960',
        busca: '1964',
      });
      assert.equal(comBusca.length, 1);
      assert.equal(comBusca[0].ano, 1964);
    });

    it('valida década numérica corretamente', () => {
      assert.equal(servicoValidaDecada(1960), true);
      assert.equal(servicoValidaDecada('1960'), true);
      assert.equal(servicoValidaDecada('abc'), false);
      assert.equal(servicoValidaDecada('1960s'), false);
      assert.equal(servicoValidaDecada(''), false);
    });
  });

  describe('servicoListarCategorias', () => {
    it('retorna temas ordenados com categoria, slug e total somando todos os fatos', () => {
      const categorias = servicoListarCategorias();
      assert.ok(categorias.length > 0);

      let soma = 0;
      for (const item of categorias) {
        assert.equal(typeof item.categoria, 'string');
        assert.equal(typeof item.slug, 'string');
        assert.equal(typeof item.total, 'number');
        assert.ok(item.total > 0);
        soma += item.total;
      }

      assert.equal(soma, fatosHistoricos.length);

      const ordenadas = [...categorias].sort((a, b) =>
        a.categoria.localeCompare(b.categoria, 'pt-BR')
      );
      assert.deepEqual(categorias, ordenadas);
    });
  });
});
