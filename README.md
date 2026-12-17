# 📜 Fatos Históricos (1920–2026)

API REST em **Node.js + Express 5** e interface web interativa para explorar fatos históricos marcantes de **1920 a 2026**, com busca por palavra-chave, navegação por teclado, URL compartilhável (`?ano=YYYY`) e deploy na Vercel.

🔗 **Demo:** [https://api-historical-facts-iota.vercel.app/](https://api-historical-facts-iota.vercel.app/)

---

## 🚀 Execução Local

```bash
git clone https://github.com/fau-33/-APIHistoricalFacts.git
cd -APIHistoricalFacts
npm install
```

- **Desenvolvimento (auto-reload):** `npm run dev`
- **Produção:** `npm start`
- **Servidor local:** `http://localhost:8080`

---

## 🧪 Testes

Os testes unitários (`servico.js`) e de integração das rotas usam o módulo nativo `node:test`:

```bash
npm test
```

---

## 📡 Endpoints da API

Todos os retornos de fatos seguem o formato camelCase: `{ "ano": number, "fato": string }`.

| Método | Rota | Descrição | Status |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/fatos` | Lista todos os fatos históricos (1920–2026) | `200` |
| `GET` | `/api/fatos?busca=termo` | Filtra fatos por palavra-chave ou ano (ignora acentos e maiúsculas) | `200` |
| `GET` | `/api/fatos/:ano` | Retorna o fato do ano informado | `200`, `400`, `404` |
| `GET` | `/api/fato?ano=YYYY` | Rota de compatibilidade para busca por ano | `200`, `400`, `404` |
| `*` | `/api/*` | Fallback para rotas inexistentes da API | `404` |

> Erros inesperados retornam `500` com `{ "erro": "Erro interno do servidor" }`.

### Exemplos com `curl`

```bash
# Listar todos os fatos
curl http://localhost:8080/api/fatos

# Buscar por palavra-chave (sem diferenciar acentos)
curl "http://localhost:8080/api/fatos?busca=revolucao"

# Buscar por ano (REST)
curl http://localhost:8080/api/fatos/1969

# Buscar por ano (compatibilidade)
curl "http://localhost:8080/api/fato?ano=1950"
```

**Exemplo de resposta (`200 OK`):**

```json
{
  "ano": 1969,
  "fato": "Neil Armstrong pisa na Lua"
}
```

**Exemplo de erro (`400 Bad Request`):**

```json
{
  "erro": "Ano inválido ou ausente. Informe um ano numérico entre 1920 e 2026."
}
```

---

## 📄 Licença

ISC — desenvolvido por [fau-33](https://github.com/fau-33).
