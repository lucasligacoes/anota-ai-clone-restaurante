# ☁️ Como ligar o servidor grátis do cardápio (Supabase)

**Para que serve:** sem servidor, o pedido feito no celular do cliente só
aparece no painel se o cliente mandar no WhatsApp e o dono registrar na mão.
Com o servidor ligado, **o pedido cai no painel sozinho, em tempo real** —
em qualquer aparelho (computador, celular, tablet). O cardápio que o dono
muda no painel também muda na hora no site do cliente.

**Quanto custa:** R$ 0. O plano grátis do Supabase não pede cartão de crédito.
Ele aguenta uma lanchonete pequena com folga (500 MB de banco de dados,
50 mil clientes por mês). Se um dia a loja crescer muito, o próprio Supabase
cobra a loja — a Heidi não paga nada por isso.

**Quanto tempo leva:** uns 10 minutos, uma vez só.

> ⚠️ **Quem tem que criar a conta é o dono da loja** (ou a Heidi, para o
> comprador, com o e-mail dele). Não dá para criar com um e-mail descartável:
> o projeto guarda os pedidos e o cardápio DA LOJA — se a conta for de um
> e-mail que ninguém controla, o dono perde o acesso aos próprios dados
> depois. O Muse não pode criar a conta por você: ela precisa do seu e-mail
> e da confirmação que chega nele.

---

## Passo 1 — Criar a conta grátis

1. Abra o navegador e vá para **https://supabase.com**
2. Clique em **Start your project** (ou "Começar").
3. Clique em **Sign up** e cadastre-se com o **e-mail da loja** (pode ser
   e-mail comum, Gmail etc.) e uma senha. Confirme o e-mail que chegar.
   (Também dá para entrar com a conta do GitHub, se preferir.)

## Passo 2 — Criar o projeto da loja

1. Depois de entrar, clique em **New project**.
2. **Name:** escreva o nome da loja (ex.: `lanche-do-ze`).
3. **Database Password:** crie uma senha forte e **anote em um lugar seguro**
   (ela é a senha do banco de dados — quase nunca vai precisar dela).
4. **Region:** escolha **South America (São Paulo)** — fica mais rápido.
5. Clique em **Create new project** e espere 1 a 2 minutos (ele mostra
   "Setting up your project..."). Quando terminar, você cai no painel.

## Passo 3 — Criar as tabelas (copiar e colar)

1. No menu da esquerda, clique em **SQL Editor**.
2. Clique em **New query**.
3. Abra o arquivo **`supabase-schema.sql`** que veio junto com o site,
   copie TUDO e cole na janela do SQL Editor.
4. Clique em **Run** (ou aperte Ctrl+Enter). Tem que aparecer
   **"Success. No rows returned"** — se aparecer erro em vermelho, copie
   o erro e peça ajuda; não continue sem resolver.
5. Pronto: as tabelas `stores`, `categories`, `menu_items`, `addons` e
   `orders` foram criadas.

## Passo 4 — Copiar as 2 chaves

1. No menu da esquerda, clique em **Settings** (engrenagem) → **API**.
2. Copie **Project URL** (começa com `https://...supabase.co`).
3. Copie **anon `public`** (é uma chave bem longa que começa com `eyJ...`).
   > ⚠️ Copie a chave **`anon public`**. NUNCA copie a chave
   > `service_role` — ela é secreta e passa por cima de todas as regras.

## Passo 5 — Colar as chaves no site

1. Abra o arquivo **`supabase-config.js`** (na mesma pasta do `index.html`).
2. Cole a URL e a chave nos campos:
   ```js
   window.SUPABASE_CONFIG = {
     url: 'https://SEU-PROJETO.supabase.co',
     anonKey: 'eyJhbGciOi...'
   };
   ```
3. Salve o arquivo e **publique o site de novo** (o mesmo lugar de sempre).

## Passo 6 — Testar (2 minutos)

1. Abra o **cardápio no celular** e faça um pedido de teste.
2. Abra o **painel no computador** (ou em outro celular).
3. O pedido tem que aparecer na coluna **Novo** sozinho, em segundos,
   e o painel tem que **falar o pedido em voz alta** (se a voz estiver
   ligada nas configurações).
4. No painel, avance o pedido para "Em preparo" — no celular do cliente,
   na tela de acompanhamento, o status muda sozinho.

Se o pedido apareceu sozinho: **o servidor está funcionando.** ✅

---

## Se não funcionar

| O que aparece | O que fazer |
|---|---|
| Painel diz "Servidor não configurado" | As chaves não foram coladas no `supabase-config.js` (ou o site não foi publicado de novo depois de colar). |
| "Não consegui falar com o servidor" | Confira a URL e a chave (espaço a mais no começo/fim atrapalha). Confira se o Passo 3 foi feito (tabelas criadas). |
| Pedido não aparece no painel | Veja se o `supabase-config.js` do **cardápio** e do **painel** são o mesmo arquivo (os dois precisam das mesmas chaves). |
| Erro ao rodar o SQL | Rode de novo do zero. Se persistir, o erro em vermelho diz qual linha falhou. |

## Sem servidor, o que continua funcionando?

Tudo — só que **só neste aparelho**. O cliente faz o pedido, paga no Pix
(chave da loja) e manda no WhatsApp da loja; o dono registra o pedido no
painel colando a mensagem. O painel mostra isso honestamente ("Modo só
neste aparelho"). Nada é fingido.

## O que o servidor NÃO resolve (nem o Anota Aí de verdade faz sem conta)

- **Robô respondendo sozinho no WhatsApp:** precisa da API oficial do
  WhatsApp Business (conta de desenvolvedor da Meta + número verificado).
  O site deixa claro que o robô dele é uma demonstração dentro do
  cardápio. O que funciona de verdade é o **Recuperador** (o dono manda
  a mensagem no WhatsApp com um toque) e o pedido chegando no WhatsApp.
- **Cartão online e carteiras (NuPay, Google Pay, Apple Pay):** precisam
  da conta da loja num provedor de pagamento (Mercado Pago ou Stripe).
  O **Pix funciona sem provedor**: o dinheiro cai direto na conta da loja
  pela chave Pix cadastrada no painel.
- **Importar o cardápio do iFood sozinho:** o iFood não libera acesso
  automático. Na configuração, a gente copia o cardápio na mão, ou o dono
  cadastra tudo de uma vez em Cardápio → Cadastrar itens em massa.
