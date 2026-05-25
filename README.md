# Finança·ia 💚

App de controle financeiro pessoal — PWA instalável no celular.

## Como rodar localmente

```bash
npm install
npm run dev
```

## Como fazer deploy (Vercel)

1. Suba este projeto para um repositório no GitHub
2. Acesse [vercel.com](https://vercel.com) e importe o repositório
3. Configurações de build (já detectadas automaticamente):
   - Framework: Vite
   - Build command: `npm run build`
   - Output dir: `dist`
4. Clique em Deploy

Pronto! Após o deploy, acesse a URL no celular e toque em **"Adicionar à tela inicial"** para instalar como app.

## Funcionalidades

- Dashboard com visão mensal, gráficos e envelopes de orçamento
- Lançamentos com busca, filtros, edição e recorrentes
- Metas financeiras com progresso visual
- Categorias personalizáveis (ícone, cor, orçamento)
- Backup e restauração em JSON
- 100% offline após instalação (PWA)
- Dados salvos no dispositivo (localStorage)
