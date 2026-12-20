// ============================================================================
// AnitaBackend — servidor em nuvem (Supabase, plano grátis) + modo offline.
// -----------------------------------------------------------------------------
// O que faz:
//  - Sem configuração (supabase-config.js vazio): modo OFFLINE. O site usa só
//    o localStorage deste aparelho, como sempre usou. Nada muda, nada quebra.
//  - Com URL + chave anon configuradas: modo ONLINE. Pedidos, cardápio e
//    configurações são gravados no Supabase e aparecem em TEMPO REAL em
//    qualquer aparelho (o pedido do cliente cai no painel sozinho).
//
// Como funciona por dentro:
//  - Cada mudança local (AnitaClone.save) dispara pushState (com espera de
//    600 ms para juntar várias mudanças): sobe loja, categorias, itens,
//    adicionais e pedidos para o Supabase (upsert por id — nunca duplica).
//  - Mudanças que chegam do servidor (Realtime: INSERT/UPDATE/DELETE nas
//    tabelas) disparam um refresh: baixa o estado, aplica no localStorage
//    (sem reenviar de volta) e avisa a página (onRemote), que redesenha.
//  - O número do pedido é reservado no servidor (update otimista com
//    retry) para dois clientes não pegarem o mesmo número.
//  - Pedidos feitos offline não se perdem: na primeira sincronização eles
//    são unidos aos do servidor (por id) e enviados para a nuvem.
//
// Segurança: cada loja tem o SEU projeto Supabase. A chave anon só dá
// acesso aos dados desta loja (as políticas do SQL liberam só o projeto).
// ============================================================================
(function () {
  var STORE_SLUG = 'loja';
  var CDN_URL = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js';
  var PUSH_DELAY_MS = 600;
  var FETCH_DEBOUNCE_MS = 400;

  var cfg = window.SUPABASE_CONFIG || {};
  var client = null;            // cliente supabase-js (CDN) ou mock (testes)
  var mode = 'offline';
  var reason = 'Servidor não configurado — o site funciona só neste aparelho.';
  var onRemoteCb = null;
  var pushTimer = null;
  var fetchTimer = null;
  var applyingRemote = false;
  var lastPushedJson = '';
  var bootstrapped = false;
  var channel = null;

  function configured() { return !!(cfg.url && cfg.anonKey); }
  function isOnline() { return mode === 'online'; }
  function getStatus() { return { mode: mode, reason: reason, configured: configured() }; }

  // Injeta o cliente oficial do Supabase (CDN) só quando há configuração.
  // Sem internet o carregamento falha e o site continua offline.
  function loadSupabaseJs() {
    if (window.supabase && window.supabase.createClient) return Promise.resolve();
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      var done = false;
      var timer = setTimeout(function () { if (!done) { done = true; reject(new Error('timeout')); } }, 10000);
      s.onload = function () { if (!done) { done = true; clearTimeout(timer); resolve(); } };
      s.onerror = function () { if (!done) { done = true; clearTimeout(timer); reject(new Error('cdn')); } };
      s.src = CDN_URL;
      document.head.appendChild(s);
    });
  }

  // ------------------------- conversão documento <-> linhas -------------------------
  function orderToRow(o) {
    return {
      id: o.id, store_slug: STORE_SLUG, number: o.number, status: o.status,
      customer: o.customer || {}, items: o.items || [], total: o.total || 0,
      data: o, created_at: o.createdAt || new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
  }
  function rowToOrder(r) {
    var o = r.data || {};
    o.id = r.id; o.number = r.number; o.status = r.status;
    o.customer = r.customer || o.customer || {};
    o.items = r.items || o.items || [];
    o.total = (r.total != null ? r.total : o.total) || 0;
    o.createdAt = r.created_at || o.createdAt;
    return o;
  }
  function itemToRow(it, sort) {
    return {
      store_slug: STORE_SLUG, id: it.id, cat: it.cat, name: it.name,
      description: it.desc || '', price: it.price, img: it.img || '',
      available: it.available !== false, badges: it.badges || [],
      avail_mode: it.availMode || 'sempre', avail_hours: it.availHours || null,
      sort: sort
    };
  }
  function rowToItem(r) {
    return {
      id: r.id, cat: r.cat, name: r.name, desc: r.description || '',
      price: Number(r.price), img: r.img || '', available: r.available !== false,
      badges: r.badges || [], availMode: r.avail_mode || 'sempre',
      availHours: r.avail_hours || undefined
    };
  }

  // ------------------------- leitura do servidor -------------------------
  async function fetchState() {
    var s = await client.from('stores').select('data,next_order_number').eq('slug', STORE_SLUG).maybeSingle();
    if (s.error) throw new Error(s.error.message || 'erro ao ler loja');
    if (!s.data) return null; // loja ainda não existe no servidor (primeira vez)
    var sd = s.data.data || {};
    var store = {};
    Object.keys(sd).forEach(function (k) {
      if (['drivers', 'tables', 'abandoned', 'recoverySent'].indexOf(k) < 0) store[k] = sd[k];
    });
    var cats = await client.from('categories').select('*').eq('store_slug', STORE_SLUG).order('sort', { ascending: true });
    if (cats.error) throw new Error(cats.error.message || 'erro ao ler categorias');
    var items = await client.from('menu_items').select('*').eq('store_slug', STORE_SLUG).order('sort', { ascending: true });
    if (items.error) throw new Error(items.error.message || 'erro ao ler itens');
    var adds = await client.from('addons').select('*').eq('store_slug', STORE_SLUG).order('sort', { ascending: true });
    if (adds.error) throw new Error(adds.error.message || 'erro ao ler adicionais');
    var ords = await client.from('orders').select('*').eq('store_slug', STORE_SLUG).order('created_at', { ascending: false }).limit(500);
    if (ords.error) throw new Error(ords.error.message || 'erro ao ler pedidos');
    return {
      store: store,
      categories: (cats.data || []).map(function (c) { return { id: c.id, name: c.name }; }),
      items: (items.data || []).map(rowToItem),
      addons: (adds.data || []).map(function (a) { return { id: a.id, name: a.name, price: Number(a.price) }; }),
      orders: (ords.data || []).map(rowToOrder),
      nextOrderNumber: s.data.next_order_number || 1001,
      drivers: sd.drivers || [],
      tables: sd.tables || [],
      abandoned: sd.abandoned || [],
      recoverySent: sd.recoverySent || {}
    };
  }

  // ------------------------- escrita no servidor -------------------------
  function storeDataOf(d) {
    var sd = {};
    Object.keys(d.store || {}).forEach(function (k) { sd[k] = d.store[k]; });
    sd.drivers = d.drivers || [];
    sd.tables = d.tables || [];
    sd.abandoned = d.abandoned || [];
    sd.recoverySent = d.recoverySent || {};
    return sd;
  }

  async function deleteMissing(table, keepIds) {
    var cur = await client.from(table).select('id').eq('store_slug', STORE_SLUG);
    if (cur.error || !cur.data) return;
    var keep = {};
    keepIds.forEach(function (id) { keep[id] = true; });
    for (var i = 0; i < cur.data.length; i++) {
      var id = cur.data[i].id;
      if (!keep[id]) {
        try { await client.from(table).delete().eq('store_slug', STORE_SLUG).eq('id', id); } catch (e) {}
      }
    }
  }

  async function doPush(d) {
    if (!isOnline() || applyingRemote || !d) return;
    try {
      var json = JSON.stringify([d.store, d.categories, d.items, d.addons, d.orders, d.nextOrderNumber]);
      if (json === lastPushedJson) return; // nada mudou desde o último envio
      lastPushedJson = json;
      var r1 = await client.from('stores').upsert([{
        slug: STORE_SLUG, name: (d.store && d.store.name) || 'Loja',
        next_order_number: d.nextOrderNumber || 1001, data: storeDataOf(d)
      }], { onConflict: 'slug' });
      if (r1.error) throw new Error(r1.error.message || 'erro ao gravar loja');
      var catRows = (d.categories || []).map(function (c, i) { return { store_slug: STORE_SLUG, id: c.id, name: c.name, sort: i }; });
      var r2 = await client.from('categories').upsert(catRows, { onConflict: 'store_slug,id' });
      if (r2.error) throw new Error(r2.error.message || 'erro ao gravar categorias');
      await deleteMissing('categories', catRows.map(function (c) { return c.id; }));
      var itemRows = (d.items || []).map(function (it, i) { return itemToRow(it, i); });
      var r3 = await client.from('menu_items').upsert(itemRows, { onConflict: 'store_slug,id' });
      if (r3.error) throw new Error(r3.error.message || 'erro ao gravar itens');
      await deleteMissing('menu_items', itemRows.map(function (r) { return r.id; }));
      var addRows = (d.addons || []).map(function (a, i) { return { store_slug: STORE_SLUG, id: a.id, name: a.name, price: a.price, sort: i }; });
      var r4 = await client.from('addons').upsert(addRows, { onConflict: 'store_slug,id' });
      if (r4.error) throw new Error(r4.error.message || 'erro ao gravar adicionais');
      await deleteMissing('addons', addRows.map(function (r) { return r.id; }));
      var orderRows = (d.orders || []).map(orderToRow);
      if (orderRows.length) {
        var r5 = await client.from('orders').upsert(orderRows, { onConflict: 'id' });
        if (r5.error) throw new Error(r5.error.message || 'erro ao gravar pedidos');
      }
    } catch (e) {
      // Falha de rede não pode quebrar o site: o próximo save tenta de novo.
      lastPushedJson = '';
    }
  }

  function pushState(d, force) {
    if (!isOnline() || applyingRemote || !d) return;
    if (force) { doPush(d); return; }
    clearTimeout(pushTimer);
    pushTimer = setTimeout(function () { doPush(d); }, PUSH_DELAY_MS);
  }

  // Envio imediato de um pedido (sem esperar o debounce) — usado ao confirmar.
  async function syncOrder(order) {
    if (!isOnline() || !order) return;
    try {
      await client.from('orders').upsert([orderToRow(order)], { onConflict: 'id' });
    } catch (e) {}
  }

  // Reserva um número de pedido único no servidor (dois clientes ao mesmo
  // tempo não pegam o mesmo número). Cai para o número local se falhar.
  async function reserveOrderNumber(fallback) {
    if (!isOnline()) return fallback;
    for (var i = 0; i < 5; i++) {
      try {
        var r = await client.from('stores').select('next_order_number').eq('slug', STORE_SLUG).maybeSingle();
        if (r.error || !r.data) return fallback;
        var n = r.data.next_order_number;
        var u = await client.from('stores').update({ next_order_number: n + 1 })
          .eq('slug', STORE_SLUG).eq('next_order_number', n).select('slug');
        if (!u.error && u.data && u.data.length) return n;
      } catch (e) { return fallback; }
    }
    return fallback;
  }

  // ------------------------- tempo real -------------------------
  function applyRemoteDoc(doc) {
    if (!doc || !window.AnitaClone) return;
    applyingRemote = true;
    try {
      var saved = window.AnitaClone.applyRemote(doc);
      try { lastPushedJson = JSON.stringify([saved.store, saved.categories, saved.items, saved.addons, saved.orders, saved.nextOrderNumber]); } catch (e) {}
    } finally { applyingRemote = false; }
  }

  function mergeOrders(localOrders, remoteOrders) {
    var byId = {};
    (localOrders || []).forEach(function (o) { byId[o.id] = o; });
    (remoteOrders || []).forEach(function (o) { byId[o.id] = o; }); // servidor ganha no conflito
    return Object.keys(byId).map(function (k) { return byId[k]; })
      .sort(function (a, b) { return new Date(b.createdAt) - new Date(a.createdAt); });
  }

  async function refreshFromRemote() {
    if (!isOnline()) return;
    try {
      var remote = await fetchState();
      if (!remote) return;
      var local = window.AnitaClone ? window.AnitaClone.load() : null;
      if (local) {
        remote.orders = mergeOrders(local.orders, remote.orders);
        remote.nextOrderNumber = Math.max(remote.nextOrderNumber || 1001, local.nextOrderNumber || 1001);
      }
      applyRemoteDoc(remote);
      if (onRemoteCb) onRemoteCb({ type: 'remote' });
    } catch (e) {}
  }

  function scheduleFetch() {
    clearTimeout(fetchTimer);
    fetchTimer = setTimeout(refreshFromRemote, FETCH_DEBOUNCE_MS);
  }

  function subscribe() {
    if (!client || typeof client.channel !== 'function') return;
    try {
      channel = client.channel('anota-' + STORE_SLUG);
      var tables = [
        { table: 'orders', filter: 'store_slug=eq.' + STORE_SLUG },
        { table: 'menu_items', filter: 'store_slug=eq.' + STORE_SLUG },
        { table: 'categories', filter: 'store_slug=eq.' + STORE_SLUG },
        { table: 'addons', filter: 'store_slug=eq.' + STORE_SLUG },
        { table: 'stores', filter: 'slug=eq.' + STORE_SLUG }
      ];
      tables.forEach(function (t) {
        channel.on('postgres_changes', { event: '*', schema: 'public', table: t.table, filter: t.filter }, scheduleFetch);
      });
      channel.subscribe();
    } catch (e) {}
  }

  async function bootstrap() {
    var remote = await fetchState();
    if (!remote) {
      // Primeira vez com servidor: sobe o que já existe neste aparelho.
      var local = window.AnitaClone ? window.AnitaClone.load() : null;
      if (local) await doPush(local);
      bootstrapped = true;
      return;
    }
    var localDoc = window.AnitaClone ? window.AnitaClone.load() : null;
    if (localDoc) {
      remote.orders = mergeOrders(localDoc.orders, remote.orders);
      remote.nextOrderNumber = Math.max(remote.nextOrderNumber || 1001, localDoc.nextOrderNumber || 1001);
    }
    applyRemoteDoc(remote);
    await doPush(remote); // devolve à nuvem os pedidos feitos offline
    bootstrapped = true;
  }

  async function init(opts) {
    onRemoteCb = (opts && opts.onRemote) || null;
    if (!configured()) {
      mode = 'offline';
      reason = 'Servidor não configurado — o site funciona só neste aparelho. Para ligar a nuvem grátis, siga o GUIA-SERVIDOR-GRATIS.md.';
      return getStatus();
    }
    try {
      if (!client) {
        await loadSupabaseJs();
        client = window.supabase.createClient(cfg.url, cfg.anonKey);
      }
    } catch (e) {
      mode = 'offline';
      reason = 'Não consegui carregar o Supabase (sem internet ou endereço errado). O site continua só neste aparelho.';
      return getStatus();
    }
    try {
      var probe = await client.from('stores').select('slug').eq('slug', STORE_SLUG).maybeSingle();
      if (probe.error) throw new Error(probe.error.message || 'erro no servidor');
    } catch (e) {
      mode = 'offline';
      reason = 'Não consegui falar com o servidor — confira a URL e a chave no supabase-config.js e se você rodou o SQL do guia (tabelas). O site continua só neste aparelho.';
      return getStatus();
    }
    mode = 'online';
    reason = 'Conectado — pedidos e cardápio sincronizam em tempo real, em qualquer aparelho.';
    try { await bootstrap(); } catch (e) { /* fica online; o próximo save sincroniza */ }
    subscribe();
    return getStatus();
  }

  window.AnitaBackend = {
    init: init,
    isOnline: isOnline,
    getStatus: getStatus,
    pushState: pushState,
    syncOrder: syncOrder,
    reserveOrderNumber: reserveOrderNumber,
    applyRemoteDoc: applyRemoteDoc,
    // Só para testes (injeta um cliente falso em vez do Supabase de verdade):
    _setClient: function (c) { client = c; },
    _fetchState: fetchState,
    _doPush: doPush,
    _refresh: refreshFromRemote
  };
})();
