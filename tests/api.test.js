const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const app = require('../index');

describe('API de Fatos Históricos', () => {
  let server;
  let baseUrl;

  before(async () => {
    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  it('GET /api/fatos retorna todos os fatos em camelCase com CORS e headers de segurança', async () => {
    const res = await fetch(`${baseUrl}/api/fatos`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('access-control-allow-origin'), '*');
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(res.headers.get('x-frame-options'), 'DENY');
    assert.equal(res.headers.get('x-powered-by'), null);

    const data = await res.json();
    assert.equal(data.length, 107);
    assert.equal(typeof data[0].ano, 'number');
    assert.equal(typeof data[0].fato, 'string');
  });

  it('GET /api/fatos?busca=termo filtra por palavra-chave e múltiplos termos sem diferenciar acentos', async () => {
    const res = await fetch(`${baseUrl}/api/fatos?busca=constituicao`);
    assert.equal(res.status, 200);

    const data = await res.json();
    assert.ok(data.length >= 3);
    assert.ok(data.every((item) => typeof item.ano === 'number' && typeof item.fato === 'string'));

    const resMulti = await fetch(`${baseUrl}/api/fatos?busca=${encodeURIComponent('politica 1964')}`);
    assert.equal(resMulti.status, 200);

    const dataMulti = await resMulti.json();
    assert.ok(dataMulti.length > 0);
    assert.ok(dataMulti.some((item) => item.ano === 1964));
  });

  it('GET /api/fatos combina filtros ?categoria=&decada= corretamente', async () => {
    const res = await fetch(`${baseUrl}/api/fatos?categoria=politica&decada=1960`);
    assert.equal(res.status, 200);

    const data = await res.json();
    assert.ok(data.length > 0);
    assert.ok(data.every((item) => item.ano >= 1960 && item.ano <= 1969));
    assert.ok(data.some((item) => item.ano === 1964));
  });

  it('GET /api/fatos retorna 400 para decada com formato inválido não numérico', async () => {
    const urls = [
      `${baseUrl}/api/fatos?decada=abc`,
      `${baseUrl}/api/fatos?decada=1960s`,
      `${baseUrl}/api/fatos?categoria=politica&decada=19.6`,
    ];

    for (const url of urls) {
      const res = await fetch(url);
      assert.equal(res.status, 400, `Esperado 400 em ${url}`);
      const body = await res.json();
      assert.equal(typeof body.erro, 'string');
    }
  });

  it('GET /api/categorias retorna a lista de categorias ordenadas com contagem de fatos', async () => {
    const res = await fetch(`${baseUrl}/api/categorias`);
    assert.equal(res.status, 200);

    const data = await res.json();
    assert.ok(Array.isArray(data));
    assert.ok(data.length > 0);

    const totalFatos = data.reduce((acc, item) => {
      assert.equal(typeof item.categoria, 'string');
      assert.equal(typeof item.slug, 'string');
      assert.equal(typeof item.total, 'number');
      assert.ok(item.total > 0);
      return acc + item.total;
    }, 0);

    assert.equal(totalFatos, 107);
  });

  it('GET /api/fatos/:ano retorna 200 para ano válido', async () => {
    const res = await fetch(`${baseUrl}/api/fatos/1969`);
    assert.equal(res.status, 200);

    const data = await res.json();
    assert.equal(data.ano, 1969);
    assert.equal(data.fato, 'Neil Armstrong pisa na Lua');
    assert.equal(typeof data.imagem, 'string');
    assert.ok(data.imagem.startsWith('https://'));
  });

  it('GET /api/fato?ano=YYYY mantém compatibilidade retornando camelCase', async () => {
    const res = await fetch(`${baseUrl}/api/fato?ano=2023`);
    assert.equal(res.status, 200);

    const data = await res.json();
    assert.equal(data.ano, 2023);
    assert.equal(typeof data.fato, 'string');
  });

  it('retorna 400 para ano ausente, não numérico ou fora do intervalo', async () => {
    const urls = [
      `${baseUrl}/api/fato`,
      `${baseUrl}/api/fato?ano=abc`,
      `${baseUrl}/api/fatos/abc`,
      `${baseUrl}/api/fatos/1800`,
      `${baseUrl}/api/fatos/2099`,
    ];

    for (const url of urls) {
      const res = await fetch(url);
      assert.equal(res.status, 400, `Esperado 400 em ${url}`);
      const body = await res.json();
      assert.equal(typeof body.erro, 'string');
    }
  });

  it('retorna 404 para rotas inexistentes em /api/*', async () => {
    const res = await fetch(`${baseUrl}/api/rota-que-nao-existe`);
    assert.equal(res.status, 404);

    const body = await res.json();
    assert.deepEqual(body, { erro: 'Rota da API não encontrada' });
  });
});
