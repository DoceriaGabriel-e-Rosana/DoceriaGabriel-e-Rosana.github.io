(function () {
  'use strict';

  var WA = '5519997318130';
  var carrinho = new Map();

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function reais(v) { return 'R$ ' + v.toFixed(2).replace('.', ','); }
  function linkWa(texto) { return 'https://wa.me/' + WA + '?text=' + encodeURIComponent(texto); }

  var sacola = $('#sacola');
  var painel = $('.sacola-painel', sacola);
  var form = $('[data-form]');
  var lista = $('[data-itens]');
  var status = $('[data-status]');
  var ultimoFoco = null;

  function totais() {
    var t = 0, n = 0;
    carrinho.forEach(function (item) { t += item.preco * item.qtd; n += item.qtd; });
    return { t: t, n: n };
  }

  function botao(txt, rotulo, acao, id) {
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = txt;
    b.setAttribute('aria-label', rotulo);
    b.setAttribute('data-acao', acao);
    b.setAttribute('data-id', id);
    return b;
  }

  function desenhar() {
    lista.innerHTML = '';
    carrinho.forEach(function (item, id) {
      var li = document.createElement('li');
      li.className = 'item-sacola';

      var nome = document.createElement('span');
      nome.className = 'nome';
      nome.textContent = item.nome;

      var sub = document.createElement('span');
      sub.className = 'sub';
      sub.textContent = reais(item.preco * item.qtd);

      var qtd = document.createElement('div');
      qtd.className = 'qtd';
      var num = document.createElement('output');
      num.textContent = item.qtd;
      qtd.appendChild(botao('−', 'Diminuir ' + item.nome, 'menos', id));
      qtd.appendChild(num);
      qtd.appendChild(botao('+', 'Aumentar ' + item.nome, 'mais', id));

      var rem = botao('Remover', 'Remover ' + item.nome, 'remover', id);
      rem.className = 'remover';

      li.appendChild(nome);
      li.appendChild(sub);
      li.appendChild(qtd);
      li.appendChild(rem);
      lista.appendChild(li);
    });

    var tt = totais();
    $('[data-total]').textContent = reais(tt.t);
    $('[data-contador]').textContent = tt.n;
    $('[data-vazio]').hidden = tt.n > 0;
  }

  // adicionar pelos cards do cardápio
  $('#grade').addEventListener('click', function (e) {
    var b = e.target.closest('[data-adicionar]');
    if (!b) return;
    var card = b.closest('.produto');
    var id = card.getAttribute('data-id');
    if (carrinho.has(id)) {
      carrinho.get(id).qtd += 1;
    } else {
      carrinho.set(id, {
        nome: card.getAttribute('data-nome'),
        preco: parseFloat(card.getAttribute('data-preco')),
        qtd: 1
      });
    }
    desenhar();
    status.textContent = card.getAttribute('data-nome') + ' adicionado à sacola.';
  });

  // ajustar quantidades e remover dentro da sacola
  lista.addEventListener('click', function (e) {
    var b = e.target.closest('[data-acao]');
    if (!b) return;
    var id = b.getAttribute('data-id');
    var item = carrinho.get(id);
    if (!item) return;
    var acao = b.getAttribute('data-acao');
    if (acao === 'mais') item.qtd += 1;
    if (acao === 'menos') {
      item.qtd -= 1;
      if (item.qtd < 1) carrinho.delete(id);
    }
    if (acao === 'remover') carrinho.delete(id);
    desenhar();
  });

  // filtros do cardápio
  $$('[data-filtro]').forEach(function (b) {
    b.addEventListener('click', function () {
      var f = b.getAttribute('data-filtro');
      $$('[data-filtro]').forEach(function (x) {
        x.setAttribute('aria-pressed', x === b ? 'true' : 'false');
      });
      $$('.produto').forEach(function (p) {
        p.hidden = !(f === 'todos' || p.getAttribute('data-tipo') === f);
      });
    });
  });

  // abrir e fechar a sacola
  function abrir() {
    ultimoFoco = document.activeElement;
    sacola.hidden = false;
    document.body.classList.add('travado');
    $('[data-abrir-sacola]').setAttribute('aria-expanded', 'true');
    $('.fechar', sacola).focus();
  }

  function fechar() {
    sacola.hidden = true;
    document.body.classList.remove('travado');
    $('[data-abrir-sacola]').setAttribute('aria-expanded', 'false');
    if (ultimoFoco) ultimoFoco.focus();
  }

  $('[data-abrir-sacola]').addEventListener('click', abrir);
  $$('[data-fechar]', sacola).forEach(function (b) { b.addEventListener('click', fechar); });

  document.addEventListener('keydown', function (e) {
    if (sacola.hidden) return;
    if (e.key === 'Escape') { fechar(); return; }
    if (e.key === 'Tab') {
      var focaveis = $$('button, input, textarea, a[href]', painel).filter(function (el) {
        return !el.disabled && el.offsetParent !== null;
      });
      if (!focaveis.length) return;
      var primeiro = focaveis[0];
      var ultimo = focaveis[focaveis.length - 1];
      if (e.shiftKey && document.activeElement === primeiro) {
        e.preventDefault(); ultimo.focus();
      } else if (!e.shiftKey && document.activeElement === ultimo) {
        e.preventDefault(); primeiro.focus();
      }
    }
  });

  // retirada ou entrega
  function aplicarModo() {
    var modo = form.elements['modo'].value;
    $$('[data-bloco]').forEach(function (b) {
      b.hidden = b.getAttribute('data-bloco') !== modo;
    });
  }
  $$('input[name="modo"]', form).forEach(function (r) { r.addEventListener('change', aplicarModo); });
  aplicarModo();

  // montar a mensagem e abrir o WhatsApp
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var erro = $('[data-erro]');
    var tt = totais();
    var nome = form.elements['nome'].value.trim();
    var modo = form.elements['modo'].value;
    var bairro = form.elements['bairro'].value.trim();
    var janela = form.elements['janela'].value.trim();
    var obs = form.elements['obs'].value.trim();
    var msg = '';

    if (tt.n === 0) msg = 'Adicione pelo menos um item ao pedido.';
    else if (!nome) msg = 'Informe seu nome para o pedido.';
    else if (modo === 'entrega' && !bairro) msg = 'Informe o bairro para a entrega.';

    if (msg) {
      erro.textContent = msg;
      erro.hidden = false;
      return;
    }
    erro.hidden = true;

    var linhas = [
      'Olá! Quero fazer um pedido pelo site.',
      '',
      'Nome: ' + nome,
      'Modo: ' + (modo === 'entrega' ? 'Entrega' : 'Retirada')
    ];
    if (modo === 'entrega') {
      linhas.push('Bairro: ' + bairro);
      if (janela) linhas.push('Melhor horário: ' + janela);
    }
    linhas.push('', 'Itens:');
    carrinho.forEach(function (item) {
      linhas.push('- ' + item.qtd + 'x ' + item.nome + ' (' + reais(item.preco * item.qtd) + ')');
    });
    linhas.push('', 'Total dos itens: ' + reais(tt.t) + (modo === 'entrega' ? ' (taxa de entrega a combinar)' : ''));
    if (obs) linhas.push('', 'Observações: ' + obs);

    window.open(linkWa(linhas.join('\n')), '_blank', 'noopener');
  });

  desenhar();
})();
