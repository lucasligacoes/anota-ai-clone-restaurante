-- ============================================================================
-- ANOTA AÍ CLONE — tabelas do servidor (Supabase, plano grátis)
-- -----------------------------------------------------------------------------
-- COMO USAR: no painel do Supabase, abra "SQL Editor" > "New query", cole
-- TODO este arquivo e clique em "Run". Pronto — não precisa entender SQL.
--
-- O que cada tabela guarda:
--   stores      = dados da loja (nome, horários, chave Pix, taxas...) + nº do próximo pedido
--   categories  = categorias do cardápio (Lanches, Pizzas...)
--   menu_items  = itens do cardápio (nome, preço, foto, disponibilidade)
--   addons      = adicionais (bacon extra, queijo extra...)
--   orders      = pedidos (cliente, itens, total, status, histórico completo)
--
-- Segurança: cada loja tem o SEU projeto Supabase. As políticas abaixo
-- liberam a chave "anon" (que vai no site) para ler e escrever SÓ neste
-- projeto — ou seja, só os dados desta loja. NUNCA use a chave
-- "service_role" no site: ela passa por cima de todas as regras.
--
-- Tempo real: a última linha liga o Realtime nessas tabelas, para o pedido
-- aparecer no painel sozinho, sem precisar recarregar a página.
-- ============================================================================

create table if not exists stores (
  slug text primary key,
  name text not null,
  next_order_number int not null default 1001,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists categories (
  store_slug text not null references stores (slug) on delete cascade,
  id text not null,
  name text not null,
  sort int not null default 0,
  primary key (store_slug, id)
);

create table if not exists menu_items (
  store_slug text not null references stores (slug) on delete cascade,
  id text not null,
  cat text not null,
  name text not null,
  description text not null default '',
  price numeric not null default 0,
  img text not null default '',
  available boolean not null default true,
  badges jsonb not null default '[]'::jsonb,
  avail_mode text not null default 'sempre',
  avail_hours jsonb,
  sort int not null default 0,
  primary key (store_slug, id)
);

create table if not exists addons (
  store_slug text not null references stores (slug) on delete cascade,
  id text not null,
  name text not null,
  price numeric not null default 0,
  sort int not null default 0,
  primary key (store_slug, id)
);

create table if not exists orders (
  id text primary key,
  store_slug text not null references stores (slug) on delete cascade,
  number int not null,
  status text not null,
  customer jsonb not null default '{}'::jsonb,
  items jsonb not null default '[]'::jsonb,
  total numeric not null default 0,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Segurança por linha (RLS): sem isso o Supabase bloqueia tudo.
alter table stores enable row level security;
alter table categories enable row level security;
alter table menu_items enable row level security;
alter table addons enable row level security;
alter table orders enable row level security;

-- Políticas: a chave anon (a do site) pode ler e escrever neste projeto.
-- Como cada loja tem o seu próprio projeto, isso só alcança os dados
-- desta loja. (Se um dia a loja quiser travar mais, é aqui que se aperta.)
drop policy if exists "loja tudo" on stores;
create policy "loja tudo" on stores for all to anon using (true) with check (true);
drop policy if exists "loja tudo" on categories;
create policy "loja tudo" on categories for all to anon using (true) with check (true);
drop policy if exists "loja tudo" on menu_items;
create policy "loja tudo" on menu_items for all to anon using (true) with check (true);
drop policy if exists "loja tudo" on addons;
create policy "loja tudo" on addons for all to anon using (true) with check (true);
drop policy if exists "loja tudo" on orders;
create policy "loja tudo" on orders for all to anon using (true) with check (true);

-- Tempo real: o pedido aparece no painel sozinho, sem recarregar a página.
alter publication supabase_realtime add table stores;
alter publication supabase_realtime add table categories;
alter publication supabase_realtime add table menu_items;
alter publication supabase_realtime add table addons;
alter publication supabase_realtime add table orders;
