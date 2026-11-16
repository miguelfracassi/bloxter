(async () => {
  const { $, root, esc, debounce, store, state, t, errMsg, api, toast, ICON, avatar, ago, hhmm, fmt, accountPath, toggles, langToggle, setTitle, go, safeNext, appShell, publicShell, refreshShellText, setActiveNav, updateBadge, pollUnread, userRow, usernameChecker, postHTML, loadMoreBtn, feed, loadPosts, setFeed, forms, actions, applyLang, applyTheme } = window.BX;
  const v = await BX.init({ auth: 'guest', shell: 'public' });
  if (!v) return;

  setTitle('');
  const pt = document.documentElement.lang.startsWith('pt');
  const L = (a, b) => (pt ? a : b);
  const svg = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const features = [
    [svg('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>'), L('Poste sua história', 'Post your story'), L('Escreva até 500 caracteres, anexe imagens, use hashtags e marque outros personagens com @.', 'Write up to 500 characters, attach images, use hashtags and tag other characters with @.')],
    [svg('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'), L('Perfis para cada personagem', 'A profile for every character'), L('Foto, capa, bio e status da conta. Tenha o seu espaço e mostre quem você é no roleplay.', 'Photo, cover, bio and account status. Have your own space and show who you are in the roleplay.')],
    [svg('<path d="M9 12l2 2 4-4"/><path d="M12 3l2.4 1.7 2.9-.1 1 2.7 2.4 1.7-.9 2.8.9 2.8-2.4 1.7-1 2.7-2.9-.1L12 21l-2.4-1.7-2.9.1-1-2.7L3.3 15l.9-2.8-.9-2.8 2.4-1.7 1-2.7 2.9.1Z"/>'), L('Selo de verificado', 'Verified badge'), L('Poste e interaja por dois dias e conquiste o selo. Acompanhe o progresso nas notificações.', 'Post and interact for two days to earn the badge. Track your progress in notifications.')],
    [svg('<path d="M4 20V10"/><path d="M10 20V4"/><path d="M16 20v-7"/><path d="M22 20H2"/>'), L('Enquetes e perguntas', 'Polls and questions'), L('Contas liberadas podem criar enquetes e perguntas para a comunidade responder.', 'Approved accounts can create polls and questions for the community to answer.')],
    [svg('<path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2Z"/>'), L('Salve e agende', 'Save and schedule'), L('Guarde posts para ler depois e programe os seus para sair na hora certa.', 'Keep posts to read later and schedule yours to go out at the right time.')],
    [svg('<path d="M20 12v9H4v-9"/><path d="M2 7h20v5H2Z"/><path d="M12 22V7"/><path d="M12 7H7.5a2.5 2.5 0 1 1 0-5C11 2 12 7 12 7Z"/><path d="M12 7h4.5a2.5 2.5 0 1 0 0-5C13 2 12 7 12 7Z"/>'), L('Convide e ganhe', 'Invite and earn'), L('Compartilhe seu link, chame amigos e acompanhe quem entrou e quanto você ganhou.', 'Share your link, bring friends and track who joined and what you earned.')],
  ];
  const steps = [
    [L('Crie sua conta', 'Create your account'), L('Leva menos de um minuto, só escolher um @usuário e uma senha.', 'Takes under a minute: just pick a @username and a password.')],
    [L('Monte seu perfil', 'Set up your profile'), L('Coloque foto, bio e conte quem é o seu personagem.', 'Add a photo, a bio and tell who your character is.')],
    [L('Poste e interaja', 'Post and interact'), L('Siga outros jogadores, responda posts e entre nas conversas.', 'Follow other players, reply to posts and join the conversations.')],
  ];
  v.innerHTML = `
    <section class="hero">
      <h1>${t('slogan')}</h1>
      <p>${t('heroSub')}</p>
      <div class="cta">
        <a class="btn lg" href="/signup">${t('signup')}</a>
        <a class="btn lg ghost" href="/login">${t('login')}</a>
      </div>
      <ul class="hero-pills">
        <li>${L('100% gratuito', '100% free')}</li><li>${L('Feito para roleplay', 'Built for roleplay')}</li><li>${L('Funciona no celular', 'Works on mobile')}</li>
      </ul>
    </section>
    <section class="land-sec" aria-labelledby="lf">
      <h2 id="lf">${L('Tudo que você precisa para viver o roleplay', 'Everything you need to live the roleplay')}</h2>
      <div class="land-grid">
        ${features.map(([ic, h, d]) => `<article class="land-card"><span class="land-ic">${ic}</span><h3>${esc(h)}</h3><p>${esc(d)}</p></article>`).join('')}
      </div>
    </section>
    <section class="land-sec" aria-labelledby="ls">
      <h2 id="ls">${L('Como começar', 'How to start')}</h2>
      <ol class="land-steps">
        ${steps.map(([h, d], i) => `<li><b>${i + 1}</b><div><h3>${esc(h)}</h3><p>${esc(d)}</p></div></li>`).join('')}
      </ol>
    </section>
    <section class="land-sec land-final">
      <h2>${L('Pronto para entrar?', 'Ready to join?')}</h2>
      <a class="btn lg" href="/signup">${t('signup')}</a>
    </section>`;
})();
