(() => {
  'use strict';

  const escape = value => String(value ?? '').replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const number = value => Number(value).toLocaleString('tr-TR');
  const date = at => new Date(at).toLocaleDateString('tr-TR',{dateStyle:'full'})+' günü · '+new Date(at).toLocaleTimeString('tr-TR',{hour:'2-digit',minute:'2-digit'});
  const result = run => `${number(run.score)} ${escape(run.unit)}`;
  const icons = {
    back: 'M20 12H4m7-7-7 7 7 7',
    next: 'M4 12h16m-7-7 7 7-7 7',
    close: 'M5 5l14 14M19 5 5 19',
    games: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
    play: 'M6 3l14 9-14 9z',
    medal: 'M12 17a7 7 0 1 1 0-14 7 7 0 0 1 0 14zm-5-2-2 7 7-3 7 3-2-7',
    flag: 'M5 22V4c6-6 10 5 15 0v10c-6 5-10-6-15 0',
    share: 'M12 15V2m-5 5 5-5 5 5M4 12v9h16v-9',
    replay: 'M4 11a8 8 0 1 1 2 7M4 5v6h6',
    check: 'M4 12l5 5L20 6',
    lock: 'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3',
    star: 'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z'
  };
  const icon = key => `<svg aria-hidden="true" class="gp-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[key]}"/></svg>`;
  const heading = (key, title) => `<h2>${icon(key)}${title}</h2>`;
  const gameIcon = game => `<span aria-hidden="true" class="gp-game-icon" style="--game:${escape(game.color)}">${escape(game.icon)}</span>`;

  function visual(item, game, fraction = 1, ghost) {
    if ((!item.path?.length || !item.steps) && /^data:image\/(png|jpeg|webp|gif);base64,/i.test(item.art)) {
      return `<img alt="" loading="lazy" src="${escape(item.art)}">`;
    }
    if (item.path?.length) {
      const points = item.path.slice(0, Math.ceil(item.path.length * fraction))
        .map(([x, y]) => [5 + x * 90, 5 + y * 90]);
      const [x, y] = points[points.length - 1];
      return `<svg viewBox="0 0 100 100" aria-hidden="true">
        ${ghost?.length ? '<polyline class="gp-ghost" points="'+ghost.map(([x,y])=>[5+x*90,5+y*90]).join(' ')+'" fill="none" stroke="currentColor" stroke-dasharray="3 2" stroke-width="1.5"/>' : ''}
        <polyline points="${points.join(' ')}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="${x}" cy="${y}" r="4" fill="currentColor"/></svg>`;
    }
    return `<span aria-hidden="true">${escape(item.icon || game.icon)}</span>`;
  }

  function challenge(goal, title) {
    const done = goal.value >= goal.target;
    return `<div class="gp-goal">
      <div class="gp-row"><strong>${title}</strong>
        <span class="${done ? 'gp-won' : ''}">${done ? icon('check') + ' Tamamlandı' : number(goal.value) + ' / ' + number(goal.target)}</span>
      </div>
      <p>${escape(goal.label)}</p>
      <progress aria-label="${title}" max="${Number(goal.target)}" value="${Number(goal.value)}"></progress>
    </div>`;
  }

  function comparison(runs, index) {
    const current = runs[index];
    const previous = runs.slice(0, index).reverse().find(run =>
      run.context === current.context && run.unit === current.unit && run.lower === current.lower);
    if (!previous) return 'Bu koşullardaki ilk kayıtlı turunuz.';
    if(previous.win!==current.win)return current.win?'Bu kez hedefe ulaştınız.':'Önceki turda hedefe ulaşmıştınız.'
    const diff = (current.score - previous.score) * (current.lower ? -1 : 1);
    const change = diff === 0 ? 'Sonucunuz aynı.' :
      `${number(Math.abs(diff))} ${escape(current.unit)} daha ${diff > 0 ? 'iyi' : 'kötü'}.`;
    return `Önceki turda ${result(previous)}. ${change}`;
  }

  function history(state) {
    return state.runs.map((run, i) => {
      const prior=state.runs.slice(0,i).reverse().find(x=>x.context===run.context)
      return `
      <details class="gp-run" ${i === state.runs.length - 1 ? 'open' : ''}>
        <summary><span>${date(run.at)} · ${escape(run.context)}</span><strong>${result(run)}</strong></summary>
        <p><strong>${run.win?'Hedefe ulaştınız':'Hedefe ulaşamadınız'} · Ustalık %${number(run.skill)}</strong></p>
        <p>${comparison(state.runs, i)}</p>
        <dl>${Object.entries(run.metrics || {}).map(([title, value]) =>
          `<div><dt>${escape(title)}</dt><dd>${typeof value==='number'&&typeof prior?.metrics[title]==='number'?'<small>Önceki '+number(prior.metrics[title])+'</small>':''}${escape(value)}</dd></div>`).join('')}</dl>
        ${run.tip ? `<p class="gp-tip">${escape(run.tip)}</p>` : ''}
        <div class="gp-actions">
          ${run.steps?.length || run.path?.length || run.art ? `<button data-replay="${i}">${icon('replay')}Turu inceleyin</button>` : ''}
          <button data-share="${i}">${icon('share')}Sonucu paylaşın</button>
          ${run.steps?.length? `<button data-share="${i}" data-solution>Hamleleri paylaşın</button>`:''}
        </div>
        <p role="status"></p>
      </details>`}).reverse().join('') || '<p>İlk turunuzdan sonra sonuçlarınızı burada karşılaştırabilirsiniz.</p>';
  }

  function setupMetrics(root) {
    if (location.hostname !== 'karacaismail.github.io' || window.Capacitor?.isNativePlatform?.()) return;
    const key = 'kg.metrics.optin.v1';
    const details = document.createElement('details');
    details.className = 'gp-metrics';
    details.id = 'olcum';
    details.innerHTML = `
      <summary>Anonim oyun ölçümü · <span></span></summary>
      <p id="gp-info">Oyunları geliştirmek için bu tarayıcıdaki etkinliklerinizi paylaşabilirsiniz.
        Tercihiniz bu tarayıcıdaki 27 web oyunu için geçerlidir.
        Açarsanız ziyaret, başlangıç, tekrar, tur sonucu, gelişim ve ustalık bilgileri Cloudflare üzerinden gönderilir.
        Herkes son 30 günün oyun toplamlarını ve en yüksek ustalığı görebilir.
        Günler dünya saatine (UTC) göre hesaplanır.
        Cloudflare IP adresinizi görür. Ölçüm kayıtlarında IP adresiniz ve kullanıcı kimliğiniz saklanmaz.
        İstediğiniz zaman kapatabilirsiniz. Önceki katkılarınız toplamlarda kalır.</p>
      <button type="button" role="switch" aria-checked="false" aria-describedby="gp-info">
        Anonim ölçüme katılın <strong aria-hidden="true"></strong>
      </button>
      <p role="alert"></p>`;
    root.querySelector('.gp-intro').append(details);
    const toggle = details.querySelector('button');
    const error = details.querySelector('[role=alert]');
    function sync() {
      try {
        const enabled = localStorage.getItem(key) === '1';
        toggle.setAttribute('aria-checked', String(enabled));
        details.querySelector('span').textContent = details.querySelector('strong').textContent =
          enabled ? 'Açık' : 'Kapalı';
        toggle.disabled = false;
        error.textContent = '';
      } catch {
        toggle.disabled = true;
        details.querySelector('span').textContent = 'Tercih okunamadı';
        error.textContent = 'Tarayıcının depolama izinlerini kontrol edip sayfayı yenileyin.';
      }
    }
    toggle.onclick = () => {
      try {
        localStorage.setItem(key, toggle.getAttribute('aria-checked') === 'true' ? '0' : '1');
        sync();
      } catch {
        error.textContent = 'Tercihiniz değişmedi. Tarayıcının depolama izinlerini kontrol edip tekrar deneyin.';
      }
    };
    window.addEventListener('storage', event => { if (!event.key || event.key === key) sync(); });
    window.addEventListener('pageshow', sync);
    function showPreference() {
      if (location.hash !== '#olcum') return;
      details.open = true;
      details.scrollIntoView({ block: 'start' });
    }
    window.addEventListener('hashchange', showPreference);
    showPreference();
    sync();
  }

  function render(root, slug) {
    const api = window.KG;
    const games = api.games.map(game => ({ ...game, state: api.get(game.slug) }));
    const sum = fn => games.reduce((total, game) => total + fn(game.state), 0);
    const last = games.reduce((a, b) =>
      (a.state.runs.at(-1)?.at || 0) >= (b.state.runs.at(-1)?.at || 0) ? a : b);
    const game = games.find(g => g.slug === slug) || last;
    const { state } = game;
    const incoming=api.shared(game.slug);
    const items = state.items.slice().sort((a, b) => b.at - a.at).slice(0, 12);
    const earned = s => s.badges.filter(b => b.earned).length;
    const name = escape(game.name);
    const records = Object.values(state.best);
    root.classList.add('gp');
    root.innerHTML = `
      <header class="gp-row">
        <a href="/games/">${icon('back')}Oyunlara dönün</a>
        <button data-choose>${icon('games')}Oyun seçin</button>
      </header>
      <section class="gp-intro">
        <h1>Gelişimim</h1>
        <div class="gp-actions">
          <span>${sum(s => Number(s.total > 0))} / ${games.length} oyun</span>
          <span>${number(sum(s => s.total))} tur</span>
          <span>${number(sum(earned))} rozet</span>
          <span>${number(sum(s => Math.min(s.items.length, 12)))} anı</span>
        </div>
      </section>
      ${api.durable ? '' : '<p role="alert">Tarayıcı ilerlemenizi saklayamıyor. Sayfadan ayrılırsanız sonuçlarınız kaybolabilir.</p>'}
      ${slug && game.slug !== slug ? '<p role="alert">Bu oyunu bulamadık. Oyun seçerek diğer kayıtlarınıza bakabilirsiniz.</p>' : ''}
      <section class="gp-hero" style="--game:${escape(game.color)}">
        ${gameIcon(game)}
        <div class="gp-title">
          <h2>${name}</h2>
          <p>${number(state.total)} tur · ${number(state.wins)} galibiyet</p>
        </div>
        <div class="gp-mastery">
          <div class="gp-row"><strong>En yüksek ustalık</strong><strong>%${number(state.mastery)}</strong></div>
          <progress aria-label="En yüksek ustalık" max="100" value="${Number(state.mastery)}"></progress>
        </div>
        <a class="gp-play" href="${escape(game.href)}">${icon('play')}${state.total ? 'Tekrar oynayın' : 'Oynayın'}</a>
      </section>
      ${incoming?`<section class="gp-guest"><h2>Paylaşılan tur · ${escape(incoming.context)}</h2>
      <p>${result(incoming)} · Bu tur kişisel rekorlarınıza eklenmez.</p>
      <div class="gp-actions"><button data-replay="guest">Hamleleri inceleyin</button><a href="${escape(api.gameUrl(game,incoming))}">Oyunu açın</a></div></section>`:location.hash.startsWith('#tur=')?'<p role="alert">Paylaşılan tur açılamadı.</p>':''}
      <div class="gp-grid">
        <section>
          ${heading('star', escape(game.world))}
          <p>Koleksiyonum · ${number(items.length)} / 12 seçilmiş anı</p>
          ${items.length ? `<div class="gp-items">${items.map((item, index) =>
            `<button data-item="${index}"><span class="gp-art">${visual(item, game)}</span>${escape(item.name)}</button>`).join('')}</div>` :
          `<div class="gp-empty"><span aria-hidden="true">${escape(game.icon)}</span>Oyunlarınızdan seçilen anılar burada birikir.</div>`}
        </section>
        <section>
          ${heading('flag', 'Hedeflerim')}
          ${challenge(state.daily, 'Bugün')}
          ${challenge(state.weekly, 'Bu hafta')}
        </section>
        <section>
          ${heading('medal', 'Rekorlarım')}
          ${records.length ? `<dl>${records.map(run =>
            `<div><dt>${escape(run.context)}</dt><dd>${result(run)}</dd></div>`).join('')}</dl>` :
            '<p>İlk rekorunuz için bir turu başarıyla tamamlayın.</p>'}
          ${heading('replay', 'Son turlarım')}
          ${history(state)}
        </section>
        <section>
          ${heading('star', `Rozetlerim · ${earned(state)} / ${state.badges.length}`)}
          ${state.badges.map(b => `<div class="gp-badge">
            <span class="${b.earned ? 'gp-won' : ''}" role="img" aria-label="${b.earned ? 'Kazanıldı' : 'Kilitli'}">${icon(b.earned ? 'medal' : 'lock')}</span>
            <div><strong>${escape(b.name)}</strong><p>${escape(b.detail)}</p></div>
          </div>`).join('')}
        </section>
      </div>
      <dialog aria-labelledby="gp-dialog-title"></dialog>`;

    setupMetrics(root);
    const dialog = root.querySelector('dialog');
    function open(title, body) {
      dialog.innerHTML = `<div class="gp-row gp-head"><h2 id="gp-dialog-title">${title}</h2>
        <button autofocus aria-label="Kapatın">${icon('close')}</button></div>${body}`;
      dialog.querySelector('button').onclick = () => dialog.close();
      dialog.showModal();
      dialog.scrollTop = 0;
    }
    root.querySelector('[data-choose]').onclick = () => {
      open('Oyun seçin', `<div class="gp-games">${games.map(g =>
        `<a href="?game=${encodeURIComponent(g.slug)}" ${g === game ? 'aria-current="page"' : ''}>
          ${gameIcon(g)}<span>${escape(g.name)}<small>${g.state.total ? 'Ustalık %' + number(g.state.mastery) : 'Henüz oynanmadı'}</small></span>
          ${g === game ? icon('check') : ''}
        </a>`).join('')}</div>`);
    };
    root.querySelectorAll('[data-item]').forEach(button => {
      button.onclick = () => {
        const item = items[button.dataset.item];
        open(escape(item.name), `<div class="gp-art">${visual(item, game)}</div>
          <p>${escape(item.detail)}</p><small>${date(item.at)}</small>`);
      };
    });
    root.querySelectorAll('[data-share]').forEach(button => {
      button.onclick = async () => {
        const feedback = button.parentElement.nextElementSibling;
        if (button.getAttribute('aria-disabled') === 'true') return;
        button.setAttribute('aria-disabled', 'true');
        feedback.textContent = 'Sonuç hazırlanıyor…';
        try {
          feedback.textContent = await api.share(game.slug, state.runs[button.dataset.share],button.hasAttribute('data-solution'));
        } catch (error) {
          feedback.textContent = error.name === 'AbortError' ? 'Paylaşım iptal edildi.' : 'Sonuç paylaşılamadı. Tekrar deneyin.';
        } finally {
          button.removeAttribute('aria-disabled');
        }
      };
    });
    root.querySelectorAll('[data-replay]').forEach(button => {
      button.onclick = () => {
        const run = button.dataset.replay==='guest'?incoming:state.runs[button.dataset.replay];
        const count = run.steps?.length || run.path?.length || 1;
        const best=state.best[run.context]
        const other=best?.at!==run.at?best:state.runs.slice(0,Number(button.dataset.replay)).reverse().find(x=>x.context===run.context)
        const ghost=run.path?.length&&other?.path?.length?other.path:null
        let step = 1;
        open(escape(run.context) + ' · ' + result(run),
          `<div class="gp-frame" role="status"></div>
          ${count > 1 ? `<div class="gp-row">
            <button data-prev>${icon('back')}Önceki</button>
            <button data-next>Sonraki${icon('next')}</button>
          </div>` : ''}`);
        const prev = dialog.querySelector('[data-prev]');
        const next = dialog.querySelector('[data-next]');
        function update() {
          dialog.querySelector('.gp-frame').innerHTML = `
            ${run.path?.length || run.art ? `<div class="gp-art">${visual(run, game, step / count,ghost)}</div>` : ''}
            ${ghost?'<p class="gp-ghost">Kesikli çizgi · '+(other===best?'En iyi tur':'Önceki tur')+'</p>':''}
            <small>Adım ${step} / ${count}</small><p>${escape(run.steps?.[step - 1])}</p>`;
          prev?.setAttribute('aria-disabled', String(step === 1));
          next?.setAttribute('aria-disabled', String(step === count));
        }
        if (count > 1) {
          prev.onclick = () => { if (step > 1) { step--; update(); } };
          next.onclick = () => { if (step < count) { step++; update(); } };
        }
        update();
      };
    });
  }

  window.renderProgress = (root, slug) => {
    try {
      render(root, slug);
    } catch (error) {
      console.error(error);
      root.classList.add('gp');
      root.innerHTML = '<h1>Gelişimim</h1><p role="alert">İlerleme bilgileri açılamadı.</p><div class="gp-actions"><button>Tekrar deneyin</button><a href="/games/">Oyunlara dönün</a></div>';
      root.querySelector('button').onclick = () => location.reload();
    }
  };
})();
