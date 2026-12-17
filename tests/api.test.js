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

  it('GET /api/fatos?busca=termo filtra por palavra-chave sem diferenciar acentos', async () => {
    const res = await fetch(`${baseUrl}/api/fatos?busca=constituicao`);
    assert.equal(res.status, 200);

    const data = await res.json();
    assert.ok(data.length >= 3);
    assert.ok(data.every((item) => typeof item.ano === 'number' && typeof item.fato === 'string'));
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
