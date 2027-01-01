// Заставка до загрузки приложения, а на главной — сразу сама главная: слова и кнопки. Золото прибывает вместе с настоящими файлами, а при обрыве связи человек видит причину и кнопку, а не вечное ожидание.
// Отдельный файл, а не код в странице: правила безопасности сервера запрещают встроенные скрипты (кроме одной строки о теме, её он узнаёт по отпечатку). Пишем просто — его должен понять и старый браузер.
(function () {
  var doc = document, box = doc.getElementById('boot'), text = box.querySelector('.say'), count = box.querySelector('.n'), bar = box.querySelector('[role=progressbar]'), best = 0, seen = {}, over = false, old = false, fail = false, bare = false, timer = 0;
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  var lang = get('tamyr.lang') || (navigator.language || 'ru').slice(0, 2); if (lang !== 'kk' && lang !== 'en') lang = 'ru'; doc.documentElement.lang = lang;
  if (lang !== 'ru') doc.title = lang === 'kk' ? 'TAMYR — отбасы шежіресі' : 'TAMYR — your family tree'; // русское название уже стоит в index.html
  var T = {
    kk: ['Жүктеу әдеттегіден ұзаққа созылды. Байланысты тексеріңіз.', 'Сайт жүктелмеді. Байланысты тексеріп, қайталап көріңіз.', 'Бұл браузер ескірген. Safari 16.4, Chrome 111, Firefox 128 немесе одан жаңа нұсқасын ашыңыз.', 'Қайталау'],
    ru: ['Загрузка идёт дольше обычного. Проверьте соединение.', 'Сайт не загрузился. Проверьте соединение и попробуйте ещё раз.', 'Этот браузер устарел. Нужен Safari 16.4, Chrome 111, Firefox 128 или новее.', 'Повторить'],
    en: ['This is taking longer than usual. Please check your connection.', 'The site did not load. Check your connection and try again.', 'This browser is out of date. Please use Safari 16.4, Chrome 111, Firefox 128 or newer.', 'Try again']
  }[lang];
  var me = doc.currentScript, base = me && me.src.replace(/boot\.js.*$/, ''), flat = !!me && /^\.\//.test(me.getAttribute('src')), trees = [], time = 'day', got = {};
  try { trees = JSON.parse(get('tamyr.device.trees') || '[]').filter(function (f) { return f && f.slug; }); } catch (e) { /* испорченная запись */ }
  var view = {}, dark = false; try { view = JSON.parse(get('tamyr.view') || '{}') || {}; } catch (e) { /* испорченная запись */ } time = view.time || 'day'; dark = view.theme === 'dark';
  // Тема — до первого кадра, как в src/ui/env.ts: светлая у всех, тёмная — только у того, кто её выбрал. И пейзаж ей под стать (useLight в src/pages/public/parts/shell.tsx)
  doc.documentElement.setAttribute('data-tone', dark ? 'dark' : 'light'); if (dark) { time = 'night'; [['color-scheme', 'dark'], ['theme-color', '#0c241e']].forEach(function (m) { var e = doc.querySelector('meta[name="' + m[0] + '"]'); if (e) e.setAttribute('content', m[1]); }); } else if (time === 'night') time = 'day';
  var known = /^(dawn|day|dusk|night)$/.test(time); // «по часам» считает само приложение
  function media(q) { return !!window.matchMedia && matchMedia(q).matches; }
  function early(rel, href, as, later) {
    if (!href || got[href]) return; got[href] = 1; if (later && as) { if (window.fetch) fetch(base + href, { cache: 'force-cache', priority: 'low' }).catch(function () { /* понадобится — придёт */ }); return; } // стили впрок — в кеш: о ссылке, которая долго не нужна, браузер ворчит в консоли
    var l = doc.createElement('link'); l.rel = rel; if (as) l.as = as; if (as !== 'image') l.crossOrigin = ''; if (later) l.setAttribute('fetchpriority', 'low'); l.href = base + href; doc.head.appendChild(l);
  }
  /** Код и стили страниц одной группы: front, about, start, app, local. Что в какую входит, знает сборка (data-with, vite.config.ts); words — все слова языка, а не только слова открытых страниц */
  function take(name, later) {
    if (name === 'words') return early('modulepreload', me.getAttribute('data-' + doc.documentElement.lang + '-more'), '', later);
    (me.getAttribute('data-with') || '').split(' ').forEach(function (s) { if (s.indexOf(name + ':') === 0) s.slice(name.length + 1).split(',').forEach(function (f) { if (/\.css$/.test(f)) early('preload', 'assets/' + f, 'style', later); else early('modulepreload', 'assets/' + f, '', later); }); });
  }
  // имена снимков и правило, какой из двух нужен, — как в src/pages/public/parts/scenery.tsx
  function still(wide) { return 'landing/scene/hero-' + time + (media('(max-aspect-ratio: 1/1)') && !(wide && media('(min-width: 640px)')) ? '-p' : '-w') + '.webp'; }
  // Словарь, код, стили и снимок открываемой страницы просим сразу, все вместе: по цепочке «основной код — страница — её стили — снимок» они пришли бы на секунду позже
  function route() {
    var here = location.href.split(/[?#]/)[0], at = (/^#\/([^?#]*)/.exec(location.hash) || ['', here.indexOf(base) ? '' : here.slice(base.length).replace(/^index\.html$/, '')])[1].split('/'), k = at[0];
    var family = /^(app|tree|family|relatives|zheti-ata|album|timeline|map|stats|exchange|settings)$/.test(k), door = /^(login|register|forgot|reset-password|join)$/.test(k), paper = /^(terms|privacy)$/.test(k), wizard = /^(create|onboarding)$/.test(k);
    // короткий адрес без единого древа ведёт к списку деревьев
    var page = k === 'demo' || (family && (at[1] || trees.length)) ? 'app' : !k || k === 'home' ? 'front' : k === 'about' ? k : family || door || paper || wizard || k === 'trees' ? 'start' : '';
    early('modulepreload', me.getAttribute('data-' + lang)); if (page) take(page);
    if (page === 'app' && (flat || k === 'demo' || /^~/.test(at[1] || ''))) take('local'); if (page === 'app' || paper || (door && !flat)) take('words');
    if (known && page && page !== 'app' && !paper) early('preload', still(wizard || k === 'about'), 'image');
  }
  if (base) route(); window.__take = take;
  // Главная видна сразу: кнопки — обычные ссылки и работают, пока приложение ещё едет. Вид задают правила .hm в index.html — те же, что у src/pages/public/Landing.tsx, поэтому замена незаметна
  var pre = null, H = {
    kk: ['', 'Өз шежіремді құру', 'Үлгіні көру', 'Сақталған шежірені ашу', 'Шежіремді жалғастыру', 'Тегін, тіркелусіз. Шежіре Сіздің құрылғыңызда сақталады.', 'Тағы бір шежіре құру', 'Жоба туралы', 'Көлемді ағашқа кіру', '3D · Оспановтар әулетінің үлгісі'],
    ru: ['Познай свои корни. Сохрани свою историю.', 'Создать моё древо', 'Посмотреть пример', 'Открыть сохранённое древо', 'Продолжить моё древо', 'Бесплатно, без регистрации. Древо хранится на Вашем устройстве.', 'Создать ещё одно древо', 'О проекте', 'Войти в объёмное дерево', '3D · пример семьи Оспановых'],
    en: ['Discover your roots. Preserve your story.', 'Create my family tree', 'Explore the demo', 'Open a saved tree', 'Continue my family tree', 'Free, no sign-up. Your tree is stored on your device.', 'Create another tree', 'About', 'Step into the 3D tree', '3D · the Ospanov family example']
  }[lang];
  function svg(size, d) { return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg>'; }
  function put(tag, cls, words, into) { var e = doc.createElement(tag); if (cls) e.className = cls; if (words) e.textContent = words; into.appendChild(e); return e; }
  function font(family, want, range) { // шрифты первого экрана: имена файлов знает сборка (data-code)
    var name = (' ' + (me.getAttribute('data-code') || '')).split(' ').filter(function (f) { return f.indexOf(want) === 0 && /woff2$/.test(f); })[0]; if (!name || !window.FontFace) return;
    try { var f = new FontFace(family, 'url(' + base + 'assets/' + name + ')', { weight: family === 'Forum' ? '400' : '400 900', display: 'swap', unicodeRange: range }); doc.fonts.add(f); f.load().catch(function () { /* останется системный */ }); } catch (e) { /* старый браузер */ }
  }
  function home() {
    var root = doc.createElement('a'), hash = location.hash, last = get('tamyr.family'), mine = null, path; root.href = base; path = location.pathname.replace(/index\.html$/, '');
    if (!known || (!(path === root.pathname && /^(#\/?(home)?)?$/.test(hash)) && !(path === root.pathname + 'home' && !hash))) return;
    trees.forEach(function (f) { if (f.slug === last) mine = f; }); if (!mine) { if (last && last !== '~demo') return; /* древо из аккаунта: чьё оно, знает только сервер */ mine = trees.sort(function (a, b) { return a.updatedAt < b.updatedAt ? 1 : -1; })[0]; }
    var go = flat || /^#\//.test(hash) ? '#/' : base;
    var LAT = 'U+0-FF,U+2000-206F', CYR = 'U+301,U+400-45F,U+490-491,U+4B0-4B1,U+2116', EXT = 'U+460-48F,U+492-4AF,U+4B2-52F';
    font('Forum', 'forum-latin-400', LAT); font('Forum', 'forum-cyrillic-400', CYR); font('Forum', 'forum-cyrillic-ext-400', EXT); if (lang !== 'en') font('Golos Text Variable', 'golos-text-cyrillic-wght', CYR); font('Golos Text Variable', 'golos-text-latin-wght', LAT); if (lang === 'kk') font('Golos Text Variable', 'golos-text-cyrillic-ext-wght', EXT);
    pre = doc.createElement('div'); pre.id = 'pre'; var main = put('main', 'hm', '', pre); main.setAttribute('data-pic', time);
    var pic = put('img', 'hm-pic', '', main); pic.alt = ''; pic.src = base + still(); pic.setAttribute('fetchpriority', 'high');
    var deep = put('a', 'hm-3d', '', main); deep.href = go + 'app/' + (mine ? mine.slug : '~demo') + '?mode=3d'; deep.innerHTML = '<span aria-hidden="true" class="hm-3d-i">' + svg(24, 'M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 12l8-4.5M12 12v9M12 12 4 7.5') + '</span>'; put('small', '', mine ? '3D · ' + ((lang === 'kk' && mine.nameKk) || mine.name) : H[9], put('span', '', H[8], deep)); deep.insertAdjacentHTML('beforeend', svg(18, 'M9 6l6 6-6 6'));
    var card = put('div', 'hm-card', '', main); put('h1', '', 'TAMYR', card); put('p', 'hm-kk', 'Тамырыңды таны. Тарихыңды сақта.', card).lang = 'kk'; if (H[0]) put('p', 'hm-tr', H[0], card);
    var list = put('div', 'hm-go', '', card), I = { sprout: 'M12 20v-9M8 20h8M12 14.5c0-3.3-2.3-5.5-6.5-5.5 0 3.5 2.5 5.5 6.5 5.5M12 11c0-3.5 2.4-6 7-6 0 3.9-2.7 6-7 6', tree: 'M12 21v-8M8 21h8M12 13c-4 0-6.5-2-6.5-5S8 3 12 3s6.5 2 6.5 5-2.5 5-6.5 5M12 13l-3-3M12 11l3-3', eye: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6', archive: 'M5.5 8v11a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1V8M10 12h4M4 4h16v4H4z' };
    function button(cls, to, icon, words, sub) { var a = put('a', 'hm-b ' + cls, '', list); a.href = go + to; a.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + I[icon] + '"/></svg>'; var s = put('span', '', words, a); if (sub) put('small', '', sub, s); }
    function count(n) { var d = n % 10, h = n % 100; return n + '\u00a0' + (lang === 'kk' ? 'адам' : lang === 'en' ? (n === 1 ? 'person' : 'people') : d > 1 && d < 5 && (h < 12 || h > 14) ? 'человека' : 'человек'); }
    if (mine) button('hm-1', 'app/' + mine.slug, 'tree', H[4], ((lang === 'kk' && mine.nameKk) || mine.name) + ' · ' + count(mine.persons)); else button('hm-1', 'create', 'sprout', H[1]);
    button('hm-2', 'demo', 'eye', H[2]); button('', 'trees', 'archive', H[3]);
    if (!mine) put('p', 'hm-free', H[5], card); var more = put('p', 'hm-more', '', card); if (mine) put('a', '', H[6], more).href = go + 'create'; put('a', 'hm-about', H[7], more).href = go + 'about'; put('div', 'hm-band', '', main);
    doc.body.insertBefore(pre, box); addEventListener('hashchange', drop);
  }
  /** Нажали кнопку или случилась ошибка раньше, чем приложение пришло: дальше говорит заставка */
  function drop() { removeEventListener('hashchange', drop); if (pre && pre.parentNode && !over) pre.parentNode.removeChild(pre); if (!over) pre = null; }
  if (base) home();
  function say(i, again) {
    if (over || old) return; if (i) drop(); old = i === 2; text.textContent = T[i]; var b = box.querySelector('button');
    if (again && !b) { b = doc.createElement('button'); b.type = 'button'; b.textContent = T[3]; b.onclick = function () { location.reload(); }; box.appendChild(b); } else if (!again && b) box.removeChild(b);
  }
  function show(p) { best = p; box.style.setProperty('--p', p); count.textContent = Math.round(p * 100) + (lang === 'ru' ? '\u00a0%' : '%'); bar.setAttribute('aria-valuenow', Math.round(p * 100)); }
  // ждём, пока приходят файлы: двенадцать секунд тишины — уже повод сказать об этом
  function wait() { clearTimeout(timer); if (!fail) timer = setTimeout(function () { say(0, true); }, 12000); }
  function step() { var n = 0, k; for (k in seen) n++; var p = Math.min(0.97, n / Math.max(8, doc.querySelectorAll('script[src],link[rel=modulepreload],link[rel=stylesheet]').length + 1)); if (p > best) show(p); if (over) return; wait(); if (text.textContent === T[0]) { text.textContent = ''; var b = box.querySelector('button'); if (b) box.removeChild(b); } }
  show(0.04); wait();
  try { new PerformanceObserver(function (l) { l.getEntries().forEach(function (e) { if (/\.(js|css|woff2)(\?|$)/.test(e.name)) seen[e.name] = 1; }); step(); }).observe({ type: 'resource', buffered: true }); } catch (e) { /* старый браузер: золото просто стоит */ }
  function lost() { fail = true; clearTimeout(timer); say(1, true); }
  // без стилей страницу не показываем: лучше честно сказать и дать повторить
  addEventListener('error', function (e) { var t = e.target, css = t && t.tagName === 'LINK' && t.rel === 'stylesheet'; if (css) bare = true; if (css || (t && t.tagName === 'SCRIPT')) lost(); else if (window.SyntaxError && e.error instanceof SyntaxError) say(2, false); else if (base && e.filename && e.filename.indexOf(base + 'assets/') === 0) lost(); }, true); // упал сам код сайта: приложение уже не откроется, ждать нечего
  addEventListener('vite:preloadError', lost); addEventListener('unhandledrejection', lost);
  if (!('noModule' in HTMLScriptElement.prototype) || !window.CSS || !CSS.supports('color', 'color-mix(in srgb, red, blue)')) say(2, false);
  window.__up = function () { if (over || bare) return; over = true; clearTimeout(timer); show(1); box.className = 'up'; if (pre) { box.style.display = 'none'; pre.className = 'up'; pre.setAttribute('aria-hidden', 'true'); pre.inert = true; } setTimeout(function () { [box, pre].forEach(function (e) { if (e && e.parentNode) e.parentNode.removeChild(e); }); }, 650); };
})();
