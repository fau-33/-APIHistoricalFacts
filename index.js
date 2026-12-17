const express = require('express');
const cors = require('cors');
const path = require('path');
const {
  ANO_MIN,
  ANO_MAX,
  servicoValidaAno,
  servicoValidaDecada,
  servicoBuscarFatoPorAno,
  servicoFiltrarFatos,
  servicoListarCategorias,
} = require('./servico');

const app = express();

// Headers básicos de segurança e CORS
app.disable('x-powered-by');
app.use(cors());
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// 1. Arquivos estáticos (CSS, JS, Imagens)
app.use(express.static(path.join(__dirname, 'public')));

// 2. Rota raiz - SERVIR O FRONTEND
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

function responderFatoPorAno(anoParam, res) {
  if (!servicoValidaAno(anoParam)) {
    return res.status(400).json({
      erro: `Ano inválido ou ausente. Informe um ano numérico entre ${ANO_MIN} e ${ANO_MAX}.`,
    });
  }

  const fato = servicoBuscarFatoPorAno(anoParam);
  if (!fato) {
    return res.status(404).json({
      erro: 'Fato não encontrado para o ano informado',
    });
  }

  return res.json(fato);
}

// 3. API - Buscar todos os fatos (com suporte a ?busca=, ?categoria= e ?decada=)
app.get('/api/fatos', (req, res) => {
  const { busca, categoria, decada } = req.query;

  if (decada !== undefined && String(decada).trim() !== '' && !servicoValidaDecada(decada)) {
    return res.status(400).json({
      erro: 'Década inválida. Informe um valor numérico (ex.: 1960).',
    });
  }

  const resultado = servicoFiltrarFatos({ busca, categoria, decada });
  return res.json(resultado);
});

// 4. API - Listar categorias com contagem de fatos
app.get('/api/categorias', (req, res) => {
  res.json(servicoListarCategorias());
});

// 4. API REST - Buscar fato por ano
app.get('/api/fatos/:ano', (req, res) => {
  responderFatoPorAno(req.params.ano, res);
});

// 5. API (compatibilidade) - Buscar fato por ano via query string
app.get('/api/fato', (req, res) => {
  responderFatoPorAno(req.query.ano, res);
});

// 6. Fallback 404 para rotas /api/* inexistentes
app.use('/api', (req, res) => {
  res.status(404).json({ erro: 'Rota da API não encontrada' });
});

// 7. Tratamento global de erro 500
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ erro: 'Erro interno do servidor' });
});

// Porta para rodar localmente (não inicia listen em Serverless Function na Vercel)
const PORT = process.env.PORT || 8080;
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server started on port ${PORT}`);
  });
}

module.exports = app;
