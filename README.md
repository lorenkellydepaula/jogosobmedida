# Jogo Sob Medida (Vercel + Gemini)

Arquivos do projeto (a estrutura precisa ficar assim na raiz do repositório):

```
index.html
api/generate.js
vercel.json
package.json
.gitignore
```

## Chave do Gemini (grátis)
1. Entre em https://aistudio.google.com com sua conta Google.
2. Clique em **Get API key** → **Create API key**.
3. Copie a chave. NÃO coloque no código nem envie a ninguém.

## Vercel
1. Importe o repositório (framework: Other; não precisa de build).
2. Em **Settings → Environment Variables** crie:
   - `GEMINI_API_KEY` = sua chave
   - (opcional) `GEMINI_MODEL` = nome do modelo, se o padrão deixar de existir (veja a lista no AI Studio)
3. Faça **Redeploy** depois de salvar as variáveis.
