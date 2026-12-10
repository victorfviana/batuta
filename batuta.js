/* Batuta — protótipo. Tudo fica guardado só neste aparelho (localStorage). Nada é enviado. */
(function () {
  'use strict';
  var PREFIX = 'batuta:';
  function get(k) { try { return localStorage.getItem(PREFIX + k); } catch (e) { return null; } }
  function set(k, v) { try { localStorage.setItem(PREFIX + k, v); } catch (e) {} }
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }

  function copy(text, btn) {
    var done = function () {
      var old = btn.textContent;
      btn.textContent = 'Copiado';
      setTimeout(function () { btn.textContent = old; }, 1600);
    };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done, function () { fallback(); });
    } else { fallback(); }
    function fallback() {
      var t = document.createElement('textarea');
      t.value = text; t.style.position = 'fixed'; t.style.opacity = '0';
      document.body.appendChild(t); t.select();
      try { document.execCommand('copy'); done(); } catch (e) {}
      document.body.removeChild(t);
    }
  }

  /* Respostas guardadas: qualquer campo com data-key. */
  $$('[data-key]').forEach(function (el) {
    var k = el.getAttribute('data-key');
    var v = get(k);
    if (el.type === 'radio' || el.type === 'checkbox') {
      if (el.type === 'radio') { if (v === el.value) el.checked = true; }
      else {
        var list = v ? v.split('|') : [];
        if (list.indexOf(el.value) >= 0) el.checked = true;
      }
      el.addEventListener('change', function () {
        if (el.type === 'radio') { set(k, el.value); }
        else {
          var on = $$('[data-key="' + k + '"]').filter(function (c) { return c.checked; }).map(function (c) { return c.value; });
          set(k, on.join('|'));
        }
      });
    } else {
      if (v !== null) el.value = v;
      el.addEventListener('input', function () { set(k, el.value); });
    }
  });

  /* Perguntas com retorno: mostra o texto ligado à opção escolhida. */
  $$('[data-feedback]').forEach(function (input) {
    var show = function () {
      var box = document.getElementById(input.getAttribute('data-feedback'));
      if (!box) return;
      if (input.type === 'radio') {
        $$('input[name="' + input.name + '"]').forEach(function (o) {
          var b = document.getElementById(o.getAttribute('data-feedback'));
          if (b) b.hidden = !o.checked;
        });
      } else { box.hidden = !input.checked; }
    };
    input.addEventListener('change', show);
    show();
  });

  /* Texto de um pedido montado na página: a linha de um campo opcional vazio não entra. */
  function textOf(el) {
    var c = el.cloneNode(true);
    $$('mark[data-optional]', c).forEach(function (m) { if (m.textContent === m.getAttribute('data-empty')) m.textContent = '\u0000'; });
    return c.textContent.split('\n').filter(function (l) { return l.indexOf('\u0000') < 0; }).join('\n').trim();
  }

  /* Pedidos simples da missão: troca os campos e copia. */
  $$('[data-copy]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var src = document.getElementById(btn.getAttribute('data-copy'));
      if (src) copy(textOf(src), btn);
    });
  });

  /* Missão feita. */
  $$('[data-done]').forEach(function (btn) {
    var k = 'feita:' + btn.getAttribute('data-done');
    var paint = function () {
      var out = $('#feita-msg');
      if (get(k)) { btn.textContent = 'Missão feita'; btn.setAttribute('aria-pressed', 'true'); if (out) out.hidden = false; }
    };
    btn.addEventListener('click', function () { set(k, new Date().toISOString().slice(0, 10)); paint(); });
    paint();
  });
  /* Trilha: a primeira missão não feita é a da vez. */
  var cards = $$('[data-mission]'), next = 0;
  cards.forEach(function (card) {
    var n = +card.getAttribute('data-mission');
    var st = $('.bt-mission__state', card), b = $('.bt-btn', card);
    card.classList.remove('is-current');
    if (get('feita:' + n)) {
      card.classList.add('is-done');
      if (st) st.textContent = 'Feita';
      if (b) { b.className = 'bt-btn bt-btn--secondary'; b.textContent = 'Ver de novo'; }
    } else if (!next) {
      next = n; card.classList.add('is-current');
      if (st) st.textContent = 'Missão da vez';
      if (b) { b.className = 'bt-btn bt-btn--primary'; b.textContent = 'Começar a missão'; }
    } else {
      if (st) st.textContent = 'A fazer';
      if (b) { b.className = 'bt-btn bt-btn--quiet'; b.textContent = 'Abrir'; }
    }
  });
  if (cards.length) {
    var mov = next ? Math.ceil(next / 2) : 5;
    $$('.bt-map__step').forEach(function (s, i) {
      var note = $('.bt-map__note', s), what = note ? note.getAttribute('data-what') : '';
      s.classList.toggle('is-current', i + 1 === mov);
      s.classList.toggle('is-done', i + 1 < mov);
      if (note) note.textContent = (i + 1 < mov ? 'Feito' : i + 1 === mov ? 'Você está aqui' : 'A fazer') + ' · ' + what;
    });
  }

  /* Campos que entram no texto de um pedido: <mark data-fill="chave">[o que falta]</mark>. */
  var marks = $$('mark[data-fill]');
  function paintMarks() {
    marks.forEach(function (m) {
      if (!m.hasAttribute('data-empty')) m.setAttribute('data-empty', m.textContent);
      var v = (get(m.getAttribute('data-fill')) || '').trim();
      m.textContent = v || m.getAttribute('data-empty');
    });
  }
  if (marks.length) {
    paintMarks();
    document.addEventListener('input', function () { setTimeout(paintMarks, 0); });
  }

  /* Mostra uma resposta guardada em outra missão. */
  $$('[data-show]').forEach(function (el) {
    var v = (get(el.getAttribute('data-show')) || '').trim();
    if (v) el.textContent = v;
  });

  /* Situações: qualquer escolha dentro do grupo mostra o comentário. */
  $$('[data-reveal]').forEach(function (group) {
    var box = document.getElementById(group.getAttribute('data-reveal'));
    var show = function () { if (box) box.hidden = !$$('input', group).some(function (i) { return i.checked; }); };
    group.addEventListener('change', show);
    show();
  });

  /* Guarda um pedido da missão em "Meus pedidos". */
  $$('[data-save]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var el = document.getElementById(btn.getAttribute('data-save'));
      if (!el) return;
      var all = [];
      try { all = JSON.parse(get('meus-pedidos') || '[]'); } catch (e) { all = []; }
      var title = btn.getAttribute('data-save-title') || 'Meu pedido';
      all = all.filter(function (s) { return s.title !== title; });
      all.unshift({ title: title, text: textOf(el) });
      set('meus-pedidos', JSON.stringify(all));
      var old = btn.textContent; btn.textContent = 'Guardado'; setTimeout(function () { btn.textContent = old; }, 1600);
    });
  });

  /* Apagar tudo. */
  $$('[data-clear]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (!confirm('Apagar todas as suas respostas e pedidos guardados neste aparelho?')) return;
      try {
        Object.keys(localStorage).forEach(function (k) { if (k.indexOf(PREFIX) === 0) localStorage.removeItem(k); });
      } catch (e) {}
      location.reload();
    });
  });

  /* ---------- Banco de pedidos ---------- */
  var src = document.getElementById('banco-md');
  if (!src) return;

  var LABELS = ['CONTEXTO', 'TOM', 'TAREFA', 'EXEMPLOS', 'QUALIDADE', 'FORMATO'];
  var labelRe = /^(CONTEXTO|TOM|TAREFA|EXEMPLOS|QUALIDADE|FORMATO):\s*/;

  function unwrap(text) {
    /* O arquivo de origem quebra as linhas em ~90 colunas. Junta o que é quebra de margem. */
    var out = [];
    text.split('\n').forEach(function (line) {
      var prev = out.length ? out[out.length - 1] : null;
      var prevRaw = unwrap.last || '';
      if (prev !== null && prevRaw.length >= 68 && line.trim() !== '' && prev.trim() !== '' && !labelRe.test(line)) {
        out[out.length - 1] = prev + ' ' + line.trim();
      } else { out.push(line); }
      unwrap.last = line;
    });
    unwrap.last = '';
    return out.join('\n');
  }

  function parse(md) {
    var items = [];
    md.split(/^## /m).slice(1).forEach(function (chunk) {
      var h = /^(.+?) (\d+) · (.+)\n/.exec(chunk);
      var f = /```\n([\s\S]*?)\n```/.exec(chunk);
      if (!h || !f) return;
      var clean = function (s) { return s.replace(/^---$/m, '').replace(/^# .*$/m, '').replace(/\s*\n\s*/g, ' ').trim(); };
      items.push({
        disc: h[1], n: h[2], title: h[3], text: unwrap(f[1]),
        before: clean(chunk.slice(h[0].length, f.index)),
        after: clean(chunk.slice(f.index + f[0].length))
      });
    });
    return items;
  }
  function note(s) { return esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>'); }

  function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function fieldsOf(text) {
    var seen = [], m, re = /\[([^\]\n]+)\]/g;
    while ((m = re.exec(text))) { if (seen.indexOf(m[1]) < 0) seen.push(m[1]); }
    return seen;
  }
  function fill(text, values) {
    return text.replace(/\[([^\]\n]+)\]/g, function (all, name) {
      var v = (values[name] || '').trim();
      return v ? v : all;
    });
  }
  function partsHtml(text, values) {
    var html = '', n = 0;
    var mark = function (s) {
      return esc(s).replace(/\[([^\]\n]+)\]/g, function (all, name) {
        var v = (values[name] || '').trim();
        return '<mark class="bt-field">' + (v ? esc(v) : all) + '</mark>';
      });
    };
    var blocks = [], cur = null;
    text.split('\n').forEach(function (line) {
      var m = labelRe.exec(line);
      if (m) { cur = { label: m[1], lines: [line.replace(labelRe, '')] }; blocks.push(cur); }
      else if (line.trim() === '' && cur && cur.label) { cur = null; }
      else if (cur) { cur.lines.push(line); }
      else if (line.trim() !== '') { cur = { label: '', lines: [line] }; blocks.push(cur); }
    });
    blocks.forEach(function (b) {
      if (b.label) {
        n = LABELS.indexOf(b.label) + 1;
        html += '<div class="bt-prompt__part"><span class="bt-prompt__label">' + n + ' · ' + b.label.charAt(0) + b.label.slice(1).toLowerCase() + '</span><p class="bt-prompt__text">' + mark(b.lines.join('\n')) + '</p></div>';
      } else {
        html += '<p class="bt-prompt__text">' + mark(b.lines.join('\n')) + '</p>';
      }
    });
    return html;
  }

  var items = parse(src.textContent.replace(/\r/g, ''));
  var discs = [];
  items.forEach(function (i) { if (discs.indexOf(i.disc) < 0) discs.push(i.disc); });
  var chips = $('#disciplinas'), list = $('#pedidos'), savedBox = $('#meus-pedidos');
  var shared = {};
  try { shared = JSON.parse(get('campos') || '{}'); } catch (e) { shared = {}; }
  var SHARED = ['ano', 'como aprendo melhor'];

  function savedList() { try { return JSON.parse(get('meus-pedidos') || '[]'); } catch (e) { return []; } }
  function renderSaved() {
    var all = savedList();
    savedBox.innerHTML = '';
    if (!all.length) {
      savedBox.innerHTML = '<p class="small">Nada guardado ainda. Quando um pedido ficar do seu jeito, toque em "Guardar em Meus pedidos".</p>';
      return;
    }
    all.forEach(function (s, idx) {
      var d = document.createElement('div'); d.className = 'saved';
      d.innerHTML = '<h3 class="title-3">' + esc(s.title) + '</h3><pre>' + esc(s.text) + '</pre><div class="row"><button class="bt-btn bt-btn--secondary" type="button">Copiar pedido</button><button class="bt-btn bt-btn--quiet" type="button">Apagar</button></div>';
      var bs = $$('button', d);
      bs[0].addEventListener('click', function () { copy(s.text, bs[0]); });
      bs[1].addEventListener('click', function () { var a = savedList(); a.splice(idx, 1); set('meus-pedidos', JSON.stringify(a)); renderSaved(); });
      savedBox.appendChild(d);
    });
  }

  function renderDisc(disc) {
    set('disciplina', disc);
    $$('.chip', chips).forEach(function (c) { c.setAttribute('aria-pressed', c.textContent === labelOf(disc) ? 'true' : 'false'); });
    list.innerHTML = '';
    items.filter(function (i) { return i.disc === disc; }).forEach(function (item) {
      var values = {};
      var names = fieldsOf(item.text);
      names.forEach(function (nm) { if (SHARED.indexOf(nm) >= 0 && shared[nm]) values[nm] = shared[nm]; });
      var sec = document.createElement('section'); sec.className = 'bt-prompt';
      var fieldsHtml = names.map(function (nm, i) {
        var id = 'f-' + item.disc.replace(/\W/g, '') + item.n + '-' + i;
        var big = /^cole|tentei|resolu|texto|rascunho|resposta|sei$/i.test(nm) || nm.length > 28;
        var ctl = big ? '<textarea id="' + id + '" data-f="' + esc(nm) + '"></textarea>' : '<input type="text" id="' + id + '" data-f="' + esc(nm) + '" autocomplete="off">';
        return '<label for="' + id + '">' + esc(nm.charAt(0).toUpperCase() + nm.slice(1)) + ctl + '</label>';
      }).join('');
      sec.innerHTML = '<div class="bt-prompt__head"><span>' + esc(item.title) + '</span></div>' +
        (item.before ? '<p class="bt-prompt__note">' + note(item.before) + '</p>' : '') +
        (names.length ? '<div class="fields">' + fieldsHtml + '</div>' : '') +
        '<div class="bt-prompt__body"></div>' +
        (item.after ? '<p class="bt-prompt__note bt-prompt__note--after">' + note(item.after) + '</p>' : '') +
        '<div class="bt-prompt__foot"><button class="bt-btn bt-btn--secondary" type="button" data-a="copy">Copiar pedido</button><button class="bt-btn bt-btn--quiet" type="button" data-a="save">Guardar em Meus pedidos</button><span class="bt-prompt__hint" aria-live="polite"></span></div>';
      var body = $('.bt-prompt__body', sec), hint = $('.bt-prompt__hint', sec);
      var paint = function () {
        body.innerHTML = partsHtml(item.text, values);
        var left = names.filter(function (nm) { return !(values[nm] || '').trim(); }).length;
        hint.textContent = left ? (left === 1 ? 'Falta 1 campo.' : 'Faltam ' + left + ' campos.') : 'Pronto para copiar.';
      };
      $$('[data-f]', sec).forEach(function (inp) {
        var nm = inp.getAttribute('data-f');
        if (values[nm]) inp.value = values[nm];
        inp.addEventListener('input', function () {
          values[nm] = inp.value;
          if (SHARED.indexOf(nm) >= 0) { shared[nm] = inp.value; set('campos', JSON.stringify(shared)); }
          paint();
        });
      });
      $('[data-a=copy]', sec).addEventListener('click', function (e) { copy(fill(item.text, values), e.currentTarget); });
      $('[data-a=save]', sec).addEventListener('click', function (e) {
        var a = savedList();
        a.unshift({ title: labelOf(item.disc) + ' · ' + item.title, text: fill(item.text, values) });
        set('meus-pedidos', JSON.stringify(a)); renderSaved();
        var b = e.currentTarget, old = b.textContent; b.textContent = 'Guardado'; setTimeout(function () { b.textContent = old; }, 1600);
      });
      paint();
      list.appendChild(sec);
    });
  }
  function labelOf(d) { return d === 'Todas' ? 'Para todas' : d; }

  discs.forEach(function (d) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'chip'; b.textContent = labelOf(d); b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', function () { renderDisc(d); });
    chips.appendChild(b);
  });
  var start = decodeURIComponent(location.hash.slice(1)) || get('disciplina');
  renderDisc(discs.indexOf(start) >= 0 ? start : discs[0]);
  renderSaved();
})();
