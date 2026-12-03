(() => {
  'use strict';
  const KEY = 'arena_draft';
  const STEPS = ['calendario', 'lineup', 'equipe', 'evento', 'aceites'];
  const MONTHS = [[2026, 12, 'Dezembro 2026'], [2027, 1, 'Janeiro 2027']];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const load = () => { try { return JSON.parse(sessionStorage.getItem(KEY)) || {}; } catch { return {}; } };
  const save = (d) => { try { sessionStorage.setItem(KEY, JSON.stringify(d)); } catch {} };
  const dayOk = (iso) => {
    const [y, m, d] = iso.split('-').map(Number);
    if (y === 2026 && m === 12) return [5, 11, 12, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23].includes(d);
    if (y === 2027 && m === 1) { const w = new Date(Date.UTC(y, 0, d)).getUTCDay(); return (w === 5 || w === 6) && d < 24; }
    return false;
  };
  const fmtDate = (iso) => { const [y, m, d] = iso.split('-'); return `${d}/${m}/${y}`; };
  const greet = () => { const h = new Date().getHours(); return h < 5 ? 'Boa noite' : h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'; };
  const arrow = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>';

  function shell(step, title, sub, body, back) {
    const bars = STEPS.map((_, i) => `<i class="${i <= step ? 'on' : ''}"></i>`).join('');
    return `<main class="af">
      <div class="af-top"><a class="af-pill" href="${back}">${arrow}Voltar</a><span class="af-logo">Arena</span><a class="af-pill af-i" href="/arena/termos-de-arena" title="Termos de eventos">i</a></div>
      <div class="af-steps">${bars}</div>
      <h1>${title}</h1><p class="af-sub">${sub}</p>${body}</main>`;
  }

  async function img(file) { // reduz a imagem antes de enviar
    const url = URL.createObjectURL(file);
    const im = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; });
    const k = Math.min(1, 1600 / Math.max(im.width, im.height));
    const c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
    URL.revokeObjectURL(url);
    return c.toDataURL('image/jpeg', 0.82);
  }
  async function upload(file) {
    const data = await img(file);
    const r = await BX.api('arena/image', { method: 'POST', body: { data } });
    return r.id;
  }
  // Seletor de imagens: ids guardados em draft[key]; max = quantidade.
  function uploader(el, key, max, label, draft, onChange) {
    const draw = () => {
      const ids = draft[key] || [];
      el.innerHTML = `<div class="af-up">${ids.map((id, i) => `<div class="af-thumb"><img src="/api/arena/image/${id}" alt=""><button type="button" data-rm="${i}" aria-label="Remover">×</button></div>`).join('')}${ids.length < max ? `<button type="button" class="af-add" data-add>${label}</button>` : ''}</div><input type="file" accept="image/*" hidden>`;
      const input = el.querySelector('input');
      el.querySelector('[data-add]')?.addEventListener('click', () => input.click());
      input.addEventListener('change', async () => {
        const f = input.files[0]; if (!f) return;
        const btn = el.querySelector('[data-add]'); if (btn) btn.textContent = 'Enviando…';
        try { const id = await upload(f); draft[key] = [...(draft[key] || []), id]; save(draft); onChange && onChange(); }
        catch (e) { BX.toast(BX.errMsg ? BX.errMsg(e) : 'Não foi possível enviar a imagem'); }
        draw();
      });
      el.querySelectorAll('[data-rm]').forEach((b) => b.addEventListener('click', () => { draft[key].splice(Number(b.dataset.rm), 1); save(draft); onChange && onChange(); draw(); }));
    };
    draw();
  }

  const pages = {
    async calendario(v, ctx) {
      const st = ctx.status, draft = ctx.draft;
      if (!st.open && !st.admin) { location.replace('/arena'); return; }
      if (!draft.map) { location.replace('/arena'); return; }
      if (!st.eligible) {
        const left = Math.max(1, st.need_days + 1 - (st.days || 0));
        v.innerHTML = shell(0, 'Sua conta ainda é nova', 'Para agendar um evento na Arena, a conta precisa ter mais de 15 dias.', `<div class="af-warn">Sua conta tem ${st.days ?? 0} dia(s). Faltam cerca de ${left} dia(s) para liberar o agendamento.</div>`, '/arena');
        return;
      }
      const booked = new Set(st.booked);
      const cell = (iso, d) => {
        const free = dayOk(iso) && iso > st.today && !booked.has(iso);
        const cls = (draft.date === iso ? 'sel ' : '') + (dayOk(iso) && booked.has(iso) ? 'booked' : '');
        return `<button type="button" class="af-d ${cls}" data-d="${iso}" ${free ? '' : 'disabled'} ${booked.has(iso) ? 'title="Data já ocupada"' : ''}>${d}</button>`;
      };
      const cals = MONTHS.map(([y, m, name]) => {
        const first = new Date(Date.UTC(y, m - 1, 1)).getUTCDay(), n = new Date(Date.UTC(y, m, 0)).getUTCDate();
        let cells = '<b>D</b><b>S</b><b>T</b><b>Q</b><b>Q</b><b>S</b><b>S</b>' + '<span></span>'.repeat(first);
        for (let d = 1; d <= n; d++) cells += cell(`${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`, d);
        return `<section class="af-cal"><h3>${name}</h3><div class="af-grid">${cells}</div></section>`;
      }).join('');
      v.innerHTML = shell(0, `${greet()}, ${esc(ctx.first)}!`, 'Escolha o dia do seu evento na Arena. Datas ocupadas ou que já passaram ficam indisponíveis.',
        `<div class="af-cals">${cals}</div><div class="af-legend"><span class="a">Disponível</span><span class="s">Selecionado</span><span class="u">Indisponível</span></div>
        <div class="af-actions"><button class="af-btn" id="go" ${draft.date ? '' : 'disabled'}>Continuar${draft.date ? ' · ' + fmtDate(draft.date) : ''}</button></div>`, '/arena');
      const go = v.querySelector('#go');
      v.querySelectorAll('.af-d:not(:disabled)').forEach((b) => b.addEventListener('click', () => {
        draft.date = b.dataset.d; save(draft);
        v.querySelectorAll('.af-d').forEach((x) => x.classList.toggle('sel', x === b));
        go.disabled = false; go.textContent = 'Continuar · ' + fmtDate(draft.date);
      }));
      go.addEventListener('click', () => { location.href = '/arena/lineup'; });
    },

    lineup(v, ctx) {
      const d = ctx.draft; d.lineup = d.lineup && d.lineup.length ? d.lineup : [''];
      v.innerHTML = shell(1, 'Line-up e horário', `Evento em <b>${fmtDate(d.date)}</b>. Conte quem vai se apresentar e a que horas começa.`,
        `<section class="af-sec"><div class="af-kicker">Line-up</div><h2>Quem se apresenta?</h2><div id="lu"></div><button type="button" class="af-pill" id="addlu">+ Adicionar artista</button></section>
        <section class="af-sec"><div class="af-kicker">Horário</div><h2>Que horas começa?</h2><label class="af-field"><input type="time" id="time" value="${esc(d.time || '')}"></label></section>
        <section class="af-sec"><div class="af-kicker">Luzes</div><h2>Você deseja controle de luzes no evento?</h2>
          <div class="af-chips"><button type="button" class="af-chip ${d.lights === true ? 'on' : ''}" data-l="1">Sim</button><button type="button" class="af-chip ${d.lights === false ? 'on' : ''}" data-l="0">Não</button></div>
          <small class="af-note">Há um pequeno valor, que depende de mudanças de última hora conforme o evento. Preço a combinar.</small>
          <div id="contact" style="margin-top:26px"></div></section>
        <p class="af-err" id="err"></p>
        <div class="af-actions"><button class="af-btn" id="next">Continuar</button></div>`, '/arena/calendario');
      const lu = v.querySelector('#lu');
      const drawLu = () => {
        lu.innerHTML = d.lineup.map((n, i) => `<div class="af-row"><input type="text" maxlength="60" placeholder="Artista ${i + 1}" value="${esc(n)}" data-i="${i}">${d.lineup.length > 1 ? `<button type="button" class="af-x" data-x="${i}" aria-label="Remover">×</button>` : ''}</div>`).join('');
        lu.querySelectorAll('input').forEach((el) => el.addEventListener('input', () => { d.lineup[el.dataset.i] = el.value; save(d); }));
        lu.querySelectorAll('[data-x]').forEach((b) => b.addEventListener('click', () => { d.lineup.splice(Number(b.dataset.x), 1); save(d); drawLu(); }));
      };
      drawLu();
      v.querySelector('#addlu').addEventListener('click', () => { if (d.lineup.length < 25) { d.lineup.push(''); drawLu(); lu.querySelector('.af-row:last-child input').focus(); } });
      const contact = v.querySelector('#contact');
      const drawContact = () => {
        const c = d.contact || {};
        contact.innerHTML = d.lights === true ? `<div class="af-card"><p class="af-note" style="margin:0 0 18px;color:#111">Para falarmos sobre as luzes, como podemos entrar em contato?</p>
          <label class="af-field"><span>E-mail</span><input type="email" id="c-email" value="${esc(c.email || '')}" placeholder="voce@email.com"></label>
          <label class="af-field"><span>Telefone</span><input type="tel" id="c-phone" value="${esc(c.phone || '')}" placeholder="(11) 90000-0000"></label>
          <label class="af-field" style="margin:0"><span>Instagram</span><input type="text" id="c-ig" value="${esc(c.instagram || '')}" placeholder="@seuinstagram"></label></div>` : '';
        [['#c-email', 'email'], ['#c-phone', 'phone'], ['#c-ig', 'instagram']].forEach(([s, k]) => contact.querySelector(s)?.addEventListener('input', (e) => { d.contact = { ...(d.contact || {}), [k]: e.target.value }; save(d); }));
      };
      drawContact();
      v.querySelectorAll('[data-l]').forEach((b) => b.addEventListener('click', () => {
        d.lights = b.dataset.l === '1'; save(d);
        v.querySelectorAll('[data-l]').forEach((x) => x.classList.toggle('on', x === b)); drawContact();
      }));
      v.querySelector('#time').addEventListener('input', (e) => { d.time = e.target.value; save(d); });
      v.querySelector('#next').addEventListener('click', () => {
        const err = v.querySelector('#err'); const c = d.contact || {};
        if (!d.lineup.some((x) => x.trim())) return (err.textContent = 'Informe pelo menos um artista do line-up.');
        if (!/^\d{2}:\d{2}$/.test(d.time || '')) return (err.textContent = 'Escolha o horário do evento.');
        if (typeof d.lights !== 'boolean') return (err.textContent = 'Responda se deseja controle de luzes.');
        if (d.lights && (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(c.email || '') || (c.phone || '').replace(/\D/g, '').length < 8 || !(c.instagram || '').trim())) return (err.textContent = 'Preencha e-mail, telefone e Instagram para falarmos sobre as luzes.');
        d.lineup = d.lineup.map((x) => x.trim()).filter(Boolean); save(d); location.href = '/arena/equipe';
      });
    },

    equipe(v, ctx) {
      const d = ctx.draft; d.admins = d.admins && d.admins.length ? d.admins : ['']; d.mods = d.mods || [];
      v.innerHTML = shell(2, 'Telões e equipe', 'Envie as imagens dos telões e diga quem terá cargo no dia do evento.',
        `<section class="af-sec"><div class="af-kicker">Telões</div><h2>Imagens dos telões</h2><div id="screens"></div><small class="af-note">Envie até 3 imagens.</small></section>
        <section class="af-sec"><div class="af-kicker">Admin</div><h2>Contas com admin no dia</h2><div id="adm"></div><button type="button" class="af-pill" id="addadm">+ Adicionar conta</button><small class="af-note">Use o @ de quem terá admin durante o evento.</small></section>
        <section class="af-sec"><div class="af-kicker">Moderadores</div><h2>Contas com moderador (fly, etc.)</h2><div id="mod"></div><button type="button" class="af-pill" id="addmod">+ Adicionar conta</button><small class="af-note">No máximo 3 pessoas.</small></section>
        <section class="af-sec"><div class="af-card"><b>Camarim</b><p class="af-note" style="margin-bottom:0">O camarim é o camarim de todos — não é exclusivo de nenhum evento.</p></div></section>
        <p class="af-err" id="err"></p><div class="af-actions"><button class="af-btn" id="next">Continuar</button></div>`, '/arena/lineup');
      uploader(v.querySelector('#screens'), 'screens', 3, '+ Enviar imagem', d);
      const list = (sel, key, max, ph) => {
        const el = v.querySelector(sel);
        const draw = () => {
          el.innerHTML = d[key].map((n, i) => `<div class="af-row"><input type="text" maxlength="40" placeholder="${ph}" value="${esc(n)}" data-i="${i}"><button type="button" class="af-x" data-x="${i}" aria-label="Remover">×</button></div>`).join('');
          el.querySelectorAll('input').forEach((x) => x.addEventListener('input', () => { d[key][x.dataset.i] = x.value; save(d); }));
          el.querySelectorAll('[data-x]').forEach((b) => b.addEventListener('click', () => { d[key].splice(Number(b.dataset.x), 1); save(d); draw(); }));
          const add = v.querySelector('#add' + (key === 'admins' ? 'adm' : 'mod')); add.style.display = d[key].length >= max ? 'none' : '';
        };
        draw();
        v.querySelector('#add' + (key === 'admins' ? 'adm' : 'mod')).addEventListener('click', () => { if (d[key].length < max) { d[key].push(''); save(d); draw(); el.querySelector('.af-row:last-child input').focus(); } });
      };
      list('#adm', 'admins', 5, '@conta'); list('#mod', 'mods', 3, '@conta');
      v.querySelector('#next').addEventListener('click', () => {
        const err = v.querySelector('#err'); const clean = (a) => [...new Set(a.map((x) => x.trim().replace(/^@/, '').toLowerCase()).filter(Boolean))];
        d.admins = clean(d.admins); d.mods = clean(d.mods);
        if (!(d.screens || []).length) return (err.textContent = 'Envie pelo menos uma imagem de telão.');
        if (!d.admins.length) return (err.textContent = 'Informe ao menos uma conta com admin.');
        if (d.mods.length > 3) return (err.textContent = 'Apenas 3 moderadores.');
        if (!d.admins.length) d.admins = [''];
        save(d); location.href = '/arena/evento';
      });
    },

    evento(v, ctx) {
      const d = ctx.draft;
      v.innerHTML = shell(3, 'Sobre o evento', 'Essas informações aparecem na divulgação do seu evento.',
        `<div class="af-sum"><span class="af-pill">📅 ${fmtDate(d.date)}</span><span class="af-pill">🕒 ${esc(d.time)}</span></div>
        <section class="af-sec"><div class="af-kicker">Nome</div><h2>Nome do evento</h2><label class="af-field"><input type="text" id="name" maxlength="80" value="${esc(d.name || '')}" placeholder="Ex.: Noite de Verão"></label></section>
        <section class="af-sec"><div class="af-kicker">Banner</div><h2>Banner do evento</h2><div id="banner"></div></section>
        <section class="af-sec"><div class="af-kicker">Foto</div><h2>Foto do evento</h2><div id="photo"></div></section>
        <section class="af-sec"><div class="af-kicker">Observações</div><h2>Observações para a equipe</h2><label class="af-field"><textarea id="notes" maxlength="800" placeholder="Algo que a equipe precisa saber?">${esc(d.notes || '')}</textarea></label></section>
        <p class="af-err" id="err"></p><div class="af-actions"><button class="af-btn" id="next">Continuar</button></div>`, '/arena/equipe');
      uploader(v.querySelector('#banner'), 'banner', 1, '+ Enviar banner', d);
      uploader(v.querySelector('#photo'), 'photo', 1, '+ Enviar foto', d);
      v.querySelector('#name').addEventListener('input', (e) => { d.name = e.target.value; save(d); });
      v.querySelector('#notes').addEventListener('input', (e) => { d.notes = e.target.value; save(d); });
      v.querySelector('#next').addEventListener('click', () => {
        const err = v.querySelector('#err');
        if ((d.name || '').trim().length < 2) return (err.textContent = 'Dê um nome ao evento.');
        if (!(d.banner || []).length) return (err.textContent = 'Envie o banner do evento.');
        if (!(d.photo || []).length) return (err.textContent = 'Envie a foto do evento.');
        location.href = '/arena/aceites';
      });
    },

    aceites(v, ctx) {
      const d = ctx.draft;
      v.innerHTML = shell(4, 'Quase lá', 'Confirme as condições abaixo para enviar o seu pedido.',
        `<label class="af-check"><input type="checkbox" id="terms" ${d.terms ? 'checked' : ''}><div><b>Você aceita os termos de eventos da Arena?</b><span>Você confirma que leu os <a href="/arena/termos-de-arena" target="_blank" style="color:#111">termos de eventos</a>, que seguirá as regras do Bloxter durante o evento e que a equipe pode cancelar ou remover o evento caso elas sejam descumpridas.</span></div></label>
        <label class="af-check"><input type="checkbox" id="promo" ${d.promo ? 'checked' : ''}><div><b>Você aceita que nós podemos divulgar a Bloxter dentro do seu evento?</b><span>A Bloxter poderá ser mencionada e divulgada durante o evento.</span></div></label>
        <p class="af-note" style="margin-top:34px">Não fazemos palcos personalizados, apenas o da própria Arena. Agradecemos a compreensão.</p>
        <p class="af-err" id="err"></p><div class="af-actions"><button class="af-btn" id="next" disabled>Continuar</button></div>`, '/arena/evento');
      const t = v.querySelector('#terms'), p = v.querySelector('#promo'), n = v.querySelector('#next'), err = v.querySelector('#err');
      const upd = () => { d.terms = t.checked; d.promo = p.checked; save(d); n.disabled = !t.checked; };
      t.addEventListener('change', upd); p.addEventListener('change', upd); upd();
      n.addEventListener('click', async () => {
        n.disabled = true; n.textContent = 'Enviando…'; err.textContent = '';
        try {
          await BX.api('arena/events', { method: 'POST', body: { map: d.map, date: d.date, time: d.time, lineup: d.lineup, lights: d.lights, contact: d.lights ? d.contact : null, screens: d.screens, admins: d.admins, mods: d.mods, banner_id: (d.banner || [])[0], photo_id: (d.photo || [])[0], name: d.name, notes: d.notes || '', accept_terms: true, accept_promo: !!d.promo } });
          sessionStorage.removeItem(KEY); sessionStorage.setItem('arena_done', fmtDate(d.date));
          location.href = '/arena/congratulations';
        } catch (e) {
          const code = e.message || e.code;
          err.textContent = code === 'date_taken' ? 'Essa data acabou de ser ocupada. Escolha outra no calendário.' : code === 'unknown_accounts' ? 'Alguma conta de admin/moderador não existe no Bloxter. Confira os @.' : code === 'account_too_new' ? 'Sua conta precisa ter mais de 15 dias.' : 'Não foi possível enviar agora. Tente novamente.';
          n.textContent = 'Continuar'; upd();
        }
      });
    },

    congratulations(v) {
      const when = sessionStorage.getItem('arena_done') || '';
      v.innerHTML = `<main class="af"><div class="af-top"><span></span><span class="af-logo">Arena</span><span></span></div>
        <div class="af-ok">✓</div><h1>Parabéns!</h1>
        <p class="af-sub">Recebemos o seu pedido${when ? ' para <b>' + esc(when) + '</b>' : ''}. Nossa equipe vai analisar e entrar em contato. Obrigado por fazer parte da Arena.</p>
        <a class="af-btn" href="/arena">Voltar para a Arena</a></main>`;
    },
  };

  window.ArenaFlow = {
    async run(page) {
      const v = await BX.init({ auth: 'required', shell: 'public' });
      if (!v) return;
      document.documentElement.setAttribute('data-theme', 'light');
      const meta = document.querySelector('meta[name=theme-color]'); if (meta) meta.content = '#fff';
      let status;
      try { status = await BX.api('arena/status'); } catch { status = { open: false, admin: false }; }
      const me = BX.state.me || {};
      const ctx = { status, draft: load(), first: String(me.name || me.username || '').split(' ')[0].toLowerCase() };
      if (!status.open && !status.admin) { location.replace('/arena'); return; }
      const i = STEPS.indexOf(page);
      if (page !== 'calendario' && page !== 'congratulations') {
        const d = ctx.draft;
        const need = [!d.date, !d.time || !d.lineup, !(d.screens || []).length, !d.name];
        for (let k = 0; k < i; k++) if (need[k]) { location.replace('/arena/' + STEPS[k]); return; }
      }
      if (page === 'congratulations' && !sessionStorage.getItem('arena_done')) { location.replace('/arena'); return; }
      pages[page](v, ctx);
    },
  };
})();
