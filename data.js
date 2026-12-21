// Dados compartilhados do clone Anota Aí — Restaurante Sabor da Casa (loja fictícia)
// Cliente (index.html) e Painel (admin.html) leem e escrevem no mesmo localStorage.
(function () {
  var KEY = 'anotaCloneV2';

  function seed() {
    return {
      store: {
        name: 'Restaurante Sabor da Casa',
        slogan: 'Comida caseira todo dia: pratos executivos, quentinhas e marmitas',
        about: 'O Restaurante Sabor da Casa é um restaurante de bairro no Rio de Janeiro. Aqui a comida é caseira de verdade: pratos executivos, carnes grelhadas, pizzas no forno a lenha e a quentinha do dia, feita toda manhã — com arroz soltinho, feijão temperado e a proteína do dia. Peça pelo site ou pelo WhatsApp e receba em casa, quentinho — ou venha almoçar e jantar com a gente.',
        reviewList: [
          { name: 'Roberto A.', text: 'A picanha grelhada é sensacional, chega quentinha e o arroz com feijão é de verdade.' },
          { name: 'Juliana P.', text: 'A quentinha do dia é comida de verdade, tempero de casa. Peço toda semana no almoço.' },
          { name: 'Carla M.', text: 'A marmita família salvou meu domingo e a pizza de calabresa é muito boa. Preço justo.' }
        ],
        address: 'Rua das Flores, 456 — Madureira, Rio de Janeiro/RJ',
        phone: '(21) 99999-1004',
        whatsapp: '5521999991004',
        rating: 4.8,
        reviews: 420,
        deliveryTime: '30–50 min',
        deliveryTimeMin: 30, deliveryTimeMax: 50,
        deliveryModes: { delivery: true, pickup: true, dineIn: true },
        deliveryRadiusKm: 0, // 0 = entrega só por bairro; maior que 0 = raio em km
        unavailablePeriods: [], // {title, desc, start: 'AAAA-MM-DD', end: 'AAAA-MM-DD'}
        sounds: true, printOnNewOrder: false, robotEnabled: true, voiceAnnounce: true,
        pixKey: '', pixKeyType: 'aleatoria', ifoodUrl: '', // chave Pix real da loja (o Pix do pedido é gerado com ela) + link do iFood (só referência — não há importação automática)
        primaryColor: '#2e7d32',
        coverImg: 'img_057.jpg',
        welcomeMsg: 'Olá! Seja bem-vindo(a) ao Sabor da Casa! Faça seu pedido por aqui 👇',
        closedMsg: 'No momento estamos fechados. Volte no nosso horário de funcionamento!',
        minOrder: 25,
        freeDeliveryAbove: 70,
        paymentMethods: { pix: true, cardOnline: false, cardDelivery: true, cashDelivery: true, nupay: false, googlePay: false, applePay: false },
        hours: { // 0=dom ... 6=sáb ; null = fechado
          0: { open: '11:00', close: '23:00' },
          1: { open: '11:00', close: '23:00' },
          2: { open: '11:00', close: '23:00' },
          3: { open: '11:00', close: '23:00' },
          4: { open: '11:00', close: '23:00' },
          5: { open: '11:00', close: '23:00' },
          6: { open: '11:00', close: '23:00' }
        },
        deliveryFees: [ // por bairro
          { bairro: 'Honório Gurgel', fee: 3 },
          { bairro: 'Turiaçu', fee: 4 },
          { bairro: 'Rocha Miranda', fee: 5 },
          { bairro: 'Madureira', fee: 6 },
          { bairro: 'Engenheiro Leal', fee: 6 },
          { bairro: 'Vaz Lobo', fee: 7 },
          { bairro: 'Outro bairro', fee: 10 }
        ]
      },
      categories: [
        { id: 'pratos', name: 'Pratos principais' },
        { id: 'quentinhas', name: 'Quentinhas e marmitas' },
        { id: 'lanches-pizzas', name: 'Lanches e pizzas' },
        { id: 'acompanhamentos', name: 'Acompanhamentos' },
        { id: 'bebidas-sobremesas', name: 'Bebidas e sobremesas' }
      ],
      items: [
        { id: 'smash-burger', cat: 'pratos', name: 'Smash Burger da Casa', desc: 'Hambúrguer smash 150g, cheddar derretido, alface, tomate e molho da casa no pão tostado.', price: 34.9, img: 'img_057.jpg', available: true, featured: true, badges: ['Mais pedido'] },
        { id: 'combo-casa', cat: 'pratos', name: 'Combo da Casa', desc: 'Hambúrguer duplo com queijo, batata frita crocante e refrigerante gelado — a refeição completa.', price: 44.9, img: 'img_058.jpg', available: true, badges: [] },
        { id: 'picanha-grelhada', cat: 'pratos', name: 'Picanha Grelhada com Arroz e Feijão', desc: 'Picanha grelhada com cebola, arroz, feijão e salada de tomate fresco.', price: 49.9, img: 'img_030.jpg', available: true, featured: true, badges: [] },
        { id: 'carne-panela', cat: 'pratos', name: 'Carne de Panela com Arroz', desc: 'Carne de panela cozida lentamente com arroz, feijão e legumes, servida quentinha.', price: 42.9, img: 'img_029.jpg', available: true, badges: [] },
        { id: 'frango-grelhado', cat: 'pratos', name: 'Prato de Frango Grelhado', desc: 'Frango grelhado com arroz, feijão e batata frita crocante.', price: 39.9, img: 'img_031.jpg', available: true, badges: [] },
        { id: 'quentinha-dia', cat: 'quentinhas', name: 'Quentinha do dia', desc: 'Arroz soltinho, feijão temperado, proteína do dia, legumes e farofa. O cardápio muda todo dia.', price: 22, img: 'pensao-029.jpg', available: true, featured: true, badges: ['Mais pedido'] },
        { id: 'prato-feito', cat: 'quentinhas', name: 'Prato feito completo', desc: 'Servido no salão: arroz, feijão, bife acebolado ou frango grelhado, fritas e salada.', price: 28, img: 'pensao-030.jpg', available: true, badges: [] },
        { id: 'feijoada', cat: 'quentinhas', name: 'Feijoada completa (qua e sáb)', desc: 'Feijoada caprichada com couve, laranja, farofa e torresmo — nos dias de feijoada lota, pede cedo pra garantir.', price: 32, img: 'pensao-030.jpg', available: true, featured: true, badges: [] },
        { id: 'strogonoff-frango', cat: 'quentinhas', name: 'Strogonoff de frango', desc: 'Strogonoff cremoso com arroz soltinho e batata palha crocante — o prato mais elogiado da semana.', price: 26, img: 'pensao-029.jpg', available: true, badges: [] },
        { id: 'parmegiana', cat: 'quentinhas', name: 'Parmegiana de frango ou carne', desc: 'À milanesa, com molho de tomate da casa e queijo gratinado, arroz e fritas acompanhando.', price: 30, img: 'pensao-030.jpg', available: true, badges: [] },
        { id: 'marmita-familia', cat: 'quentinhas', name: 'Marmita família (4 pessoas)', desc: 'Travessa de arroz, feijão, proteína e acompanhamento do dia — o almoço da família resolvido.', price: 45, img: 'pensao-031.jpg', available: true, badges: [] },
        { id: 'porcao-batata', cat: 'quentinhas', name: 'Porção de batata frita', desc: 'Porção generosa, crocante por fora e macia por dentro, com maionese temperada da casa.', price: 18, img: 'pensao-031.jpg', available: true, badges: [] },
        { id: 'frango-passarinho', cat: 'quentinhas', name: 'Frango a passarinho (porção)', desc: 'Frango temperado e frito na hora, com alho dourado por cima — pra família inteira beliscar.', price: 28, img: 'pensao-029.jpg', available: true, badges: [] },
        { id: 'quentinha-executiva', cat: 'quentinhas', name: 'Quentinha executiva (proteína em dobro)', desc: 'A quentinha do dia com proteína em dobro e salada completa — pra quem trabalha pesado e almoça de verdade.', price: 30, img: 'pensao-029.jpg', available: true, badges: [] },
        { id: 'suco-natural', cat: 'quentinhas', name: 'Suco natural 500 ml', desc: 'Laranja, maracujá ou abacaxi com hortelã, feito na hora.', price: 8, img: 'pensao-032.jpg', available: true, badges: [] },
        { id: 'refrigerante', cat: 'quentinhas', name: 'Refrigerante lata 350 ml', desc: 'Coca-Cola, guaraná ou laranja, bem gelado pra acompanhar o almoço.', price: 6, img: 'pensao-032.jpg', available: true, badges: [] },
        { id: 'pudim', cat: 'quentinhas', name: 'Pudim de leite (fatia)', desc: 'Pudim caseiro, com calda de caramelo generosa — acaba rápido, reserva o seu no pedido.', price: 9, img: 'pensao-031.jpg', available: true, badges: [] },
        { id: 'salada-frutas', cat: 'quentinhas', name: 'Salada de frutas', desc: 'Frutas frescas do dia picadas na hora, com leite condensado à parte.', price: 10, img: 'pensao-032.jpg', available: true, badges: [] },
        { id: 'cachorro-quente', cat: 'lanches-pizzas', name: 'Cachorro-Quente', desc: 'Salsicha grelhada, mostarda, ketchup e cebola crocante no pão macio.', price: 19.9, img: 'img_102.jpg', available: true, badges: [] },
        { id: 'pizza-calabresa', cat: 'lanches-pizzas', name: 'Pizza de Calabresa', desc: 'Pizza no forno a lenha com calabresa, muçarela e molho de tomate. 8 fatias.', price: 54.9, img: 'img_054.jpg', available: true, badges: [] },
        { id: 'pizza-queijo', cat: 'lanches-pizzas', name: 'Pizza de Queijo', desc: 'Pizza no forno a lenha com molho de tomate e muçarela derretida. 8 fatias.', price: 49.9, img: 'img_053.jpg', available: true, badges: ['Vegetariana'] },
        { id: 'batata-frita', cat: 'acompanhamentos', name: 'Batata Frita Crocante', desc: 'Batata dourada com sal marinho, crocante por fora e macia por dentro. 300g.', price: 19.9, img: 'img_103.jpg', available: true, badges: ['Vegetariana'] },
        { id: 'suco-laranja', cat: 'bebidas-sobremesas', name: 'Suco de Laranja Natural 500ml', desc: 'Suco de laranja espremido na hora, sem açúcar. Feito na hora.', price: 9.9, img: 'img_032.jpg', available: true, badges: [] },
        { id: 'milkshake-morango', cat: 'bebidas-sobremesas', name: 'Milkshake de Morango 400ml', desc: 'Milkshake cremoso de morango fresco com chantilly.', price: 16.9, img: 'img_104.jpg', available: true, badges: [] },
        { id: 'bolo-chocolate', cat: 'bebidas-sobremesas', name: 'Bolo de Chocolate', desc: 'Fatia de bolo de chocolate com cobertura, feito na casa.', price: 14.9, img: 'img_098.jpg', available: true, badges: [] }
      ],
      addons: [
        { id: 'ad-arroz', name: 'Arroz extra', price: 5 },
        { id: 'ad-feijao', name: 'Feijão extra', price: 4 },
        { id: 'ad-farofa', name: 'Farofa', price: 4 },
        { id: 'ad-salada', name: 'Salada', price: 5 },
        { id: 'ad-ovo', name: 'Ovo extra', price: 3 },
        { id: 'ad-batata', name: 'Batata extra', price: 8 },
        { id: 'ad-molho', name: 'Molho da casa', price: 3 },
        { id: 'ad-grande', name: 'Tamanho grande', price: 8 },
        { id: 'ad-talheres', name: 'Talheres descartáveis', price: 0 }
      ],
      orders: [],
      abandoned: [], // carrinhos abandonados com contato {id, name, phone, wa, items, total, at} // {id, number, createdAt, customer{name,phone}, type:'delivery'|'pickup', address{...}, items[{itemId,name,price,qty,addons[],obs}], subtotal, discount, deliveryFee, total, payment, changeFor, scheduled, status, history[]}
      nextOrderNumber: 1001,
      drivers: [], // entregadores da loja (cadastrar no painel)
      tables: [
        { id: 'mesa-1', name: 'Mesa 1', status: 'livre', items: [] },
        { id: 'mesa-2', name: 'Mesa 2', status: 'livre', items: [] },
        { id: 'mesa-3', name: 'Mesa 3', status: 'livre', items: [] },
        { id: 'mesa-4', name: 'Mesa 4', status: 'livre', items: [] },
        { id: 'mesa-5', name: 'Mesa 5', status: 'livre', items: [] },
        { id: 'mesa-6', name: 'Mesa 6', status: 'livre', items: [] },
        { id: 'balcao', name: 'Balcão', status: 'livre', items: [] }
      ]
    };
  }

  function migrate(d) {
    if (!d) return seed();
    if (!d.store) d.store = {};
    var s = d.store;
    if (s.pixKey == null) s.pixKey = '';
    if (s.pixKeyType == null) s.pixKeyType = 'aleatoria';
    if (s.ifoodUrl == null) s.ifoodUrl = '';
    if (s.sounds == null) s.sounds = true;
    if (s.voiceAnnounce == null) s.voiceAnnounce = true;
    if (s.printOnNewOrder == null) s.printOnNewOrder = false;
    if (s.robotEnabled == null) s.robotEnabled = true;
    if (!Array.isArray(d.abandoned)) d.abandoned = [];
    if (!d.recoverySent) d.recoverySent = {};
    // pagamento online (cartão online, NuPay, Google Pay, Apple Pay) precisa
    // de provedor de pagamento e não funciona num site sem servidor: desliga
    // em dados antigos para o robô/checkout nunca oferecerem o que não existe.
    if (s.paymentMethods) { s.paymentMethods.cardOnline = false; s.paymentMethods.nupay = false;
      s.paymentMethods.googlePay = false; s.paymentMethods.applePay = false; }
    if (!Array.isArray(d.drivers)) d.drivers = [];
    return d;
  }
  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) { var d = migrate(JSON.parse(raw)); save(d); return d; }
    } catch (e) {}
    var d2 = seed();
    save(d2);
    return d2;
  }
  function save(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} try { if (window.AnitaBackend) AnitaBackend.pushState(d); } catch (e) {} }
  // Substitui os dados locais pelos que vieram do servidor (tempo real).
  // Escreve direto no localStorage — NÃO chama save(), para não reenviar
  // de volta ao servidor o que acabou de chegar dele.
  function applyRemote(d) {
    d = migrate(d);
    try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {}
    return d;
  }
  function reset() { localStorage.removeItem(KEY); return load(); }

  function brl(v) { return 'R$ ' + Number(v).toFixed(2).replace('.', ','); }
  function isOpen(store) {
    var now = new Date();
    var todayStr = now.toISOString().slice(0, 10);
    var unav = (store.unavailablePeriods || []).find(function (p) { return todayStr >= p.start && todayStr <= p.end; });
    if (unav) return { open: false, label: 'Fechado: ' + unav.title };
    var h = store.hours[now.getDay()];
    if (!h) return { open: false, label: 'Fechado hoje' };
    var t = now.getHours() * 60 + now.getMinutes();
    function mins(s) { var p = s.split(':'); return (+p[0]) * 60 + (+p[1]); }
    var o = mins(h.open), c = mins(h.close);
    if (c === 0) c = 1440;
    if (t >= o && t < c) return { open: true, label: 'Aberto agora · fecha às ' + h.close };
    if (t < o) return { open: false, label: 'Abre hoje às ' + h.open };
    return { open: false, label: 'Fechado · abre amanhã às ' + (store.hours[(now.getDay() + 1) % 7] ? store.hours[(now.getDay() + 1) % 7].open : '—') };
  }

  window.AnitaClone = { load: load, save: save, reset: reset, brl: brl, isOpen: isOpen, KEY: KEY, applyRemote: applyRemote };
})();
