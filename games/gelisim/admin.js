(() => {
  'use strict';

  const root = document.getElementById('app');
  const games = window.KG.games.map(game => ({ ...game, state: KG.get(game.slug) }));
  const escape = value => String(value ?? '').replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const key = game => 'kg.decision.v1.' + game.slug;
  const fields = ['Bakım saati', 'Maliyet', 'Gelir', 'Karar notu'];
  const metrics = {
    visits: 'Görüntüleme', starts: 'Başlangıç', total: 'Biten tur', wins: 'Galibiyet',
    replays: 'Tekrar', improved: 'Gelişen tur', compared: 'Kıyaslanan tur', mastery: 'En yüksek ustalık (%)'
  };
  const labels = ['Oyun', 'Görüntüleme', 'Başlangıç', 'Biten tur', 'Galibiyet', 'Tekrar', 'Gelişim', 'Ustalık', 'Karar'];
  const number = n => Number(n || 0).toLocaleString('tr-TR');
  function metricCells(s, webReport = false) {
    const ratio = s.compared ? `${number(s.improved)} / ${number(s.compared)}` : 'Yok';
    const mastery = webReport && !s.total ? 'Yok' : '%' + number(s.mastery);
    return [s.visits, s.starts, s.total, s.wins, s.replays].map(number).concat(ratio, mastery)
      .map((value, i) => `<td><span aria-hidden="true">${labels[i + 1]}</span>${value}</td>`).join('');
  }
  const records = new Map();
  const unreadable = new Set();
  for (const game of games) {
    try {
      const row = JSON.parse(localStorage.getItem(key(game)) || '[]');
      if (!Array.isArray(row)) throw Error();
      records.set(game.slug, row);
    } catch {
      unreadable.add(game.slug);
    }
  }

  root.classList.add('gd');
  root.innerHTML = `
    <a href="/games/">← Oyunlara dönün</a>
    <h1>Oyun kararları</h1>
    <div class="gd-source" role="group" aria-label="Veri kaynağı">
      <button id="gd-web" aria-pressed="false">Web toplamları · Son 30 gün</button>
      <button id="gd-local" aria-pressed="true">Bu tarayıcı</button>
      <button id="gd-refresh" hidden>Yenileyin</button>
    </div>
    <div id="gd-scope" hidden>
      <p>Yalnız ölçüme izin verenlerin web etkinlikleri sayılır. Aynı oyuncu birden fazla kez sayılabilir.</p>
      <p>Toplamlar herkese açıktır. Karar notları ve mali bilgiler bu tarayıcıda kalır.</p>
      <p id="gd-period"></p>
    </div>
    <div id="gd-private">
    <p>Yalnız bu tarayıcıdaki etkinlikleri görüyorsunuz. Sayılar tüm oyuncuları temsil etmez.</p>
    ${!KG.durable || unreadable.size ? '<p role="alert">Bazı yerel kayıtlara erişilemiyor. Veriler eksik olabilir.</p>' : ''}
    </div>
    <details>
      <summary>Ölçümler nasıl hesaplanıyor?</summary>
      <p>Görüntüleme, oyun sayfasının yüklenme sayısıdır. İlk hamle veya ilk tur sonu başlangıç sayılır.</p>
      <p>Tekrar, aynı oturumda biten turun ardından yeni bir tura başlamaktır.</p>
      <p>Gelişim, aynı koşullardaki önceki sonucu geçen turların kıyaslanabilen turlara oranıdır.</p>
      <p>Ustalık, seçili kayıtlardaki en yüksek düzeydir. Yok ifadesi henüz kıyaslama yapılamadığını gösterir.</p>
      <p>Bakım, maliyet, gelir ve karar notunu elle girebilirsiniz. Aynı dönemi ve para birimini kullanın.</p>
      <p>Kayıtlar bu tarayıcıda saklanır. Tarayıcı verileri silinirse kayıtlar da silinir.</p>
    </details>
    <div class="gd-tools">
      <label>Oyun arayın<input type="search" placeholder="Oyun adı" autocomplete="off"></label>
      <label class="gd-toggle"><input type="checkbox"> Sadece tur tamamlananlar</label>
      <button id="gd-export">Görünen oyunları indirin (CSV)</button>
    </div>
    <p role="status" id="gd-count"></p>
    <p role="alert" id="gd-error"></p>
    <div class="gd-scroll" tabindex="0" role="region" aria-label="Oyun tablosu"><table aria-label="Bu tarayıcıdaki oyun sonuçları">
      <thead><tr>${labels.map(title => `<th scope="col">${title}</th>`).join('')}</tr></thead>
      ${games.map(({ slug, state: s, name }, index) => {
        const saved = records.get(slug) || [];
        return `<tbody>
          <tr>
            <th scope="row">${escape(name)}</th>
            ${metricCells(s)}
            <td><button aria-controls="gd-row-${index}" aria-expanded="false" aria-label="${saved.some(Boolean) ? 'Düzenleyin' : 'Ekleyin'} · ${escape(name)}">${saved.some(Boolean) ? 'Düzenleyin' : 'Ekleyin'}</button></td>
          </tr>
          <tr id="gd-row-${index}" hidden><td colspan="${labels.length}">
          ${unreadable.has(slug) ? '<p role="alert">Karar kaydı okunamadı. Tarayıcı depolama izinlerini kontrol edip sayfayı yenileyin.</p>' :
            `<form aria-label="${escape(name)} karar bilgileri">
              ${fields.map((label, i) => `<label>${label}${i === 3
                ? `<textarea maxlength="1500" rows="3">${escape(saved[i])}</textarea>`
                : `<input type="number" step="any" min="0" value="${escape(saved[i])}">`}</label>`).join('')}
              <div><button>Kaydedin</button> <button type="button">Vazgeçin</button></div>
            </form>`}
          </td></tr>
          <tr class="gd-feedback" hidden><td colspan="${labels.length}" role="status"></td></tr>
        </tbody>`;
      }).join('')}
    </table></div>`;

  const search = root.querySelector('[type=search]');
  const played = root.querySelector('[type=checkbox]');
  const download = root.querySelector('#gd-export');
  const count = root.querySelector('#gd-count');
  const error = root.querySelector('#gd-error');
  const rows = [...root.querySelectorAll('tbody')];
  const dirty = new Set();
  const web = root.querySelector('#gd-web');
  const local = root.querySelector('#gd-local');
  const refresh = root.querySelector('#gd-refresh');
  const period = root.querySelector('#gd-period');
  const table = root.querySelector('table');
  const scroll = root.querySelector('.gd-scroll');
  const webRows = table.createTBody();
  const date = value => new Date(value + 'T00:00:00Z').toLocaleDateString('tr-TR',
    { dateStyle: 'full', timeZone: 'UTC' });
  let report = null;
  let online = false;
  let request = 0;
  let source = games;
  let filtered = games;

  function filter() {
    const query = search.value.toLocaleLowerCase('tr-TR').trim();
    filtered = source.filter((game, i) => {
      const match = (!played.checked || game.state.total > 0) &&
        game.name.toLocaleLowerCase('tr-TR').includes(query);
      (online ? webRows.rows[i] : rows[i]).hidden = !match;
      return match;
    });
    scroll.hidden = !filtered.length;
    download.disabled = !filtered.length;
    if (online && !report) return;
    count.textContent = !source.length ? 'Son 30 gün için henüz web ölçümü yok.' :
      filtered.length ? `${filtered.length} / ${source.length} oyun` :
      'Oyun bulunamadı. Aramayı veya filtreyi değiştirin.';
    error.textContent = !online && dirty.size ? 'Kaydedilmemiş değişiklikler var. İndirmeye yalnız kayıtlı bilgiler eklenir.' : '';
  }
  search.oninput = played.onchange = filter;

  async function selectSource(useWeb) {
    const id = ++request;
    online = useWeb;
    report = null;
    source = online ? [] : games;
    web.setAttribute('aria-pressed', String(online));
    local.setAttribute('aria-pressed', String(!online));
    refresh.hidden = root.querySelector('#gd-scope').hidden = !online;
    root.querySelector('#gd-private').hidden = online;
    table.setAttribute('aria-label', online ? 'Son 30 günün web toplamları' : 'Bu tarayıcıdaki oyun sonuçları');
    table.tHead.rows[0].lastElementChild.hidden = online;
    rows.forEach(row => { row.hidden = online; });
    webRows.replaceChildren();
    period.textContent = error.textContent = '';
    scroll.scrollLeft = 0;
    filter();
    if (!online) return;
    count.textContent = 'Web toplamları yükleniyor…';
    refresh.textContent = 'Yenileyin';
    refresh.setAttribute('aria-disabled', 'true');
    try {
      const data = await KG.report();
      if (id !== request) return;
      const measured = games.filter(game => data.games[game.slug])
        .map(game => ({ ...game, state: data.games[game.slug] }))
        .filter(({ state }) => Object.keys(metrics).some(key => state[key] > 0));
      webRows.innerHTML = measured.map(({ name, state }) =>
        `<tr><th scope="row">${escape(name)}</th>${metricCells(state, true)}</tr>`).join('');
      period.textContent = `${date(data.from)} ile ${date(data.to)} arası (UTC). Yalnız ölçüm gelen oyunlar listelenir.`;
      source = measured;
      report = data;
      filter();
    } catch {
      if (id !== request) return;
      count.textContent = '';
      error.textContent = 'Web toplamları yüklenemedi. Bağlantınızı kontrol edip tekrar deneyin.';
      refresh.textContent = 'Tekrar deneyin';
    } finally {
      if (id === request) refresh.removeAttribute('aria-disabled');
    }
  }
  local.onclick = () => { if (online) selectSource(false); };
  web.onclick = () => { if (!online) selectSource(true); };
  refresh.onclick = () => { if (!refresh.hasAttribute('aria-disabled')) selectSource(true); };
  selectSource(location.hostname === 'karacaismail.github.io' && !window.Capacitor?.isNativePlatform?.());

  rows.forEach((row, i) => {
    const game = games[i];
    const button = row.querySelector('button');
    const editor = row.rows[1];
    const feedback = row.rows[2];
    const form = editor.querySelector('form');
    function message(text) {
      feedback.hidden = !text;
      feedback.cells[0].textContent = text;
    }
    function toggle(open) {
      editor.hidden = !open;
      button.setAttribute('aria-expanded', String(open));
      if (open) form?.querySelector('input').focus();
      else button.focus();
    }
    button.onclick = () => { message(''); toggle(editor.hidden); };
    if (!form) return;
    form.oninput = () => {
      dirty.add(game.slug);
      message('');
      filter();
    };
    form.querySelector('[type=button]').onclick = () => {
      form.reset();
      dirty.delete(game.slug);
      message('');
      toggle(false);
      filter();
    };
    form.onsubmit = event => {
      event.preventDefault();
      const inputs = [...form.querySelectorAll('input,textarea')];
      const data = inputs.map(el => el.value.trim());
      try {
        localStorage.setItem(key(game), JSON.stringify(data));
      } catch {
        message('Kaydedilemedi. Tarayıcı depolama izinlerini ve boş alanı kontrol edip tekrar deneyin.');
        return;
      }
      records.set(game.slug, data);
      inputs.forEach((input, index) => { input.defaultValue = data[index]; });
      dirty.delete(game.slug);
      button.textContent = data.some(Boolean) ? 'Düzenleyin' : 'Ekleyin';
      button.setAttribute('aria-label', button.textContent+' · '+game.name);
      toggle(false);
      message('Bu tarayıcıya kaydedildi.');
      filter();
    };
  });

  window.addEventListener('beforeunload', event => {
    if (dirty.size) {
      event.preventDefault();
      event.returnValue = '';
    }
  });

  function csvCell(value) {
    const text = String(value ?? '').replace(/[\x00-\x1f\x7f]/g, ' ');
    const safe = /^[\s\uFEFF]*[=+@\-＝＋＠－]/u.test(text) ? "'" + text : text;
    return '"' + safe.replace(/"/g, '""') + '"';
  }
  download.onclick = () => {
    if (!filtered.length) return;
    const data = [['Oyun', ...Object.values(metrics), ...(online ? [] : fields)]];
    for (const game of filtered) {
      const values = [game.name, ...Object.keys(metrics).map(k =>
        online && k === 'mastery' && !game.state.total ? '' : Number(game.state[k] || 0))];
      if (!online) values.push(...fields.map((_, i) => records.get(game.slug)?.[i] ?? ''));
      data.push(values);
    }
    try {
      const csv = data.map(row => row.map(csvCell).join(';')).join('\r\n');
      const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = online ? `web-toplamlari-${report.from}-${report.to}.csv` : 'oyun-kararlari.csv';
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    } catch {
      error.textContent = 'Dosya hazırlanamadı. Tarayıcı indirme izinlerini kontrol edip tekrar deneyin.';
    }
  };
})();
