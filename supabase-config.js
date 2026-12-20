// ============================================================================
// CONFIGURAÇÃO DO SERVIDOR (nuvem grátis — Supabase)
// -----------------------------------------------------------------------------
// É AQUI que a loja liga o servidor. Sem preencher nada, o site continua
// funcionando só neste aparelho (modo offline) — nada quebra.
//
// PARA LIGAR A NUVEM (uma vez só, na configuração da loja):
//   1. Siga o passo a passo do arquivo GUIA-SERVIDOR-GRATIS.md
//      (criar conta grátis no Supabase, rodar o SQL, copiar 2 chaves).
//   2. Cole a URL do projeto em "url" e a chave "anon public" em "anonKey".
//   3. Salve este arquivo e publique o site de novo. Pronto.
//
// O que essas 2 chaves fazem: o site passa a gravar os pedidos, o cardápio
// e as configurações no banco de dados da loja. O pedido feito no celular
// do cliente aparece sozinho no painel, em tempo real, em qualquer aparelho.
// A chave "anon" é pública por desenho do Supabase (ela vai no site mesmo);
// cada loja tem o SEU projeto, então a chave só dá acesso aos dados
// desta loja. NUNCA cole aqui a chave "service_role" (essa é secreta).
// ============================================================================
window.SUPABASE_CONFIG = {
  url: '',      // ex.: 'https://abcdefghijklm.supabase.co'
  anonKey: ''   // ex.: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...'
};
