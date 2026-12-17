const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const {
  embaralharArray,
  mascararAnoNoTexto,
  gerarOpcoesDeAno,
  criarPartidaQuiz,
  avaliarResposta,
} = require('../public/quiz-logic');
const { fatosHistoricos } = require('../fatos');

describe('public/quiz-logic.js', () => {
  describe('embaralharArray', () => {
    it('não muta o array original e preserva todos os elementos', () => {
      const original = [1920, 1930, 1940, 1950, 1960, 1970, 1980, 1990];
      const snapshot = [...original];

      const embaralhado = embaralharArray(original);

      assert.deepEqual(original, snapshot);
      assert.notEqual(embaralhado, original);
      assert.equal(embaralhado.length, original.length);
      assert.deepEqual([...embaralhado].sort((a, b) => a - b), original);
    });
  });

  describe('mascararAnoNoTexto', () => {
    it('oculta o ano com "____" quando citado no texto do fato', () => {
      assert.equal(
        mascararAnoNoTexto('Revolução de 1930 no Brasil - Getúlio Vargas assume', 1930),
        'Revolução de ____ no Brasil - Getúlio Vargas assume'
      );
      assert.equal(
        mascararAnoNoTexto('Em 1988 foi promulgada a Constituição de 1988', 1988),
        'Em ____ foi promulgada a Constituição de ____'
      );
    });

    it('mantém o texto inalterado quando o ano não aparece', () => {
      const texto = 'Neil Armstrong pisa na Lua';
      assert.equal(mascararAnoNoTexto(texto, 1969), texto);
    });
  });

  describe('gerarOpcoesDeAno', () => {
    it('sempre inclui o ano correto e retorna 4 opções únicas', () => {
      const todosOsAnos = fatosHistoricos.map((item) => item.ano);

      for (const anoCorreto of [1920, 1964, 1989, 2026]) {
        const opcoes = gerarOpcoesDeAno(anoCorreto, todosOsAnos, 4);
        assert.equal(opcoes.length, 4);
        assert.equal(new Set(opcoes).size, 4);
        assert.ok(opcoes.includes(anoCorreto));
      }
    });
  });

  describe('criarPartidaQuiz', () => {
    it('seleciona 10 perguntas únicas no modo geral com estado inicial zerado', () => {
      const partida = criarPartidaQuiz(fatosHistoricos, { quantidade: 10 });

      assert.equal(partida.perguntas.length, 10);
      assert.equal(new Set(partida.perguntas.map((p) => p.anoCorreto)).size, 10);
      assert.equal(partida.indiceAtual, 0);
      assert.equal(partida.pontos, 0);
      assert.equal(partida.acertos, 0);
      assert.equal(partida.erros, 0);
      assert.equal(partida.sequencia, 0);
      assert.equal(partida.melhorSequencia, 0);
      assert.equal(partida.finalizado, false);
    });

    it('respeita o total disponível quando filtrado por categoria com menos de 10 fatos', () => {
      const contagemPorSlug = new Map();
      for (const item of fatosHistoricos) {
        contagemPorSlug.set(
          item.categoriaSlug,
          (contagemPorSlug.get(item.categoriaSlug) || 0) + 1
        );
      }

      const [slugMenor, totalDisponivel] = Array.from(contagemPorSlug.entries()).sort(
        (a, b) => a[1] - b[1]
      )[0];

      const esperado = Math.min(10, totalDisponivel);
      const partida = criarPartidaQuiz(fatosHistoricos, {
        quantidade: 10,
        categoriaSlug: slugMenor,
      });

      assert.equal(partida.perguntas.length, esperado);
      assert.ok(partida.perguntas.every((p) => p.categoriaSlug === slugMenor));
      assert.equal(new Set(partida.perguntas.map((p) => p.anoCorreto)).size, esperado);

      // Também valida explicitamente com amostra menor que 10 fatos
      const amostraPequena = fatosHistoricos.slice(0, 4);
      const partidaPequena = criarPartidaQuiz(amostraPequena, { quantidade: 10 });
      assert.equal(partidaPequena.perguntas.length, 4);
    });
  });

  describe('avaliarResposta', () => {
    it('soma +100 no acerto, subtrai -50 no erro sem ficar abaixo de 0 e atualiza sequência sem mutar estado anterior', () => {
      const estadoInicial = criarPartidaQuiz(fatosHistoricos.slice(0, 5), { quantidade: 5 });
      const snapshotInicial = structuredClone(estadoInicial);

      // 1) Erro com 0 pontos -> piso mínimo 0
      const p0 = estadoInicial.perguntas[0];
      const passo1 = avaliarResposta(estadoInicial, p0.anoCorreto + 1);
      assert.deepEqual(estadoInicial, snapshotInicial);
      assert.equal(passo1.resultado.acertou, false);
      assert.equal(passo1.resultado.deltaPontos, -50);
      assert.equal(passo1.resultado.anoCorreto, p0.anoCorreto);
      assert.equal(passo1.estado.pontos, 0);
      assert.equal(passo1.estado.erros, 1);
      assert.equal(passo1.estado.sequencia, 0);
      assert.equal(passo1.estado.melhorSequencia, 0);
      assert.equal(passo1.estado.indiceAtual, 1);

      // 2) Acerto -> +100, sequencia 1
      const p1 = passo1.estado.perguntas[1];
      const passo2 = avaliarResposta(passo1.estado, p1.anoCorreto);
      assert.equal(passo2.resultado.acertou, true);
      assert.equal(passo2.resultado.deltaPontos, 100);
      assert.equal(passo2.estado.pontos, 100);
      assert.equal(passo2.estado.acertos, 1);
      assert.equal(passo2.estado.sequencia, 1);
      assert.equal(passo2.estado.melhorSequencia, 1);

      // 3) Segundo acerto seguido -> +100 (200), sequencia 2, melhorSequencia 2
      const p2 = passo2.estado.perguntas[2];
      const passo3 = avaliarResposta(passo2.estado, p2.anoCorreto);
      assert.equal(passo3.estado.pontos, 200);
      assert.equal(passo3.estado.acertos, 2);
      assert.equal(passo3.estado.sequencia, 2);
      assert.equal(passo3.estado.melhorSequencia, 2);

      // 4) Erro -> -50 (150), sequencia zera, melhorSequencia mantém 2
      const p3 = passo3.estado.perguntas[3];
      const passo4 = avaliarResposta(passo3.estado, p3.anoCorreto + 1);
      assert.equal(passo4.resultado.acertou, false);
      assert.equal(passo4.resultado.deltaPontos, -50);
      assert.equal(passo4.estado.pontos, 150);
      assert.equal(passo4.estado.erros, 2);
      assert.equal(passo4.estado.sequencia, 0);
      assert.equal(passo4.estado.melhorSequencia, 2);
      assert.equal(passo4.estado.finalizado, false);

      // 5) Última pergunta -> finaliza partida
      const p4 = passo4.estado.perguntas[4];
      const passo5 = avaliarResposta(passo4.estado, p4.anoCorreto);
      assert.equal(passo5.estado.pontos, 250);
      assert.equal(passo5.estado.acertos, 3);
      assert.equal(passo5.estado.sequencia, 1);
      assert.equal(passo5.estado.melhorSequencia, 2);
      assert.equal(passo5.estado.finalizado, true);
    });
  });
});
