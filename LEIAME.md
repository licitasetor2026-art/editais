# Editais localizados

Site publicado em https://licitasetor2026-art.github.io/editais/ (GitHub Pages, branch `main`, pasta raiz).

## Como publicar uma busca nova

1. Grave a página completa da busca como `index.html` na raiz deste repositório, na branch `main`, substituindo a anterior.
2. Não apague nem altere `calendario.js`. Ele é o que faz o botão funcionar sem abrir aba.
3. Logo antes de `</body>`, a página precisa ter esta linha:

   ```html
   <script src="calendario.js"></script>
   ```

4. Em 1 ou 2 minutos o site mostra a versão nova no mesmo endereço.

## Formato do botão "Adicionar ao calendário"

Cada edital com data leva um link com `class="cal"` apontando para o app do calendário, o mesmo endereço usado nos botões da página atual:

```html
<a class="cal" href="URL_DO_APP?pncp=...&amp;nome=...&amp;data=dd/mm/aaaa&amp;hora=hh:mm&amp;link=...">Adicionar ao calendário</a>
```

- `pncp`: número de controle do PNCP (`CNPJ-1-SEQUENCIAL/ANO`) ou um link do PNCP do edital. Quando há PNCP, a data e a hora são conferidas lá.
- `nome`, `data` (dd/mm/aaaa), `hora` (hh:mm) e `link` (endereço do edital).
- Sem PNCP, `nome` e `data` são obrigatórios.
- Use `encodeURIComponent` em cada valor e `&amp;` entre eles.
- Editais sem data (por exemplo, credenciamentos) ficam sem botão.

Ao clicar, o `calendario.js` envia o pedido em segundo plano, confere que entrou e troca o texto do botão por "✅ Adicionado". Nenhuma aba é aberta e não é preciso login. Ao lado aparece "Retirar": só o mesmo navegador que adicionou consegue retirar, e o que outra pessoa adicionou continua na lista.
