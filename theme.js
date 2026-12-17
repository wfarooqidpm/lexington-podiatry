/* Light/dark switch. Light is the default; the visitor's choice is remembered. */
(function () {
  var root = document.documentElement;
  var KEY = 'lp-theme';
  function saved() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function apply(dark) {
    if (dark) root.setAttribute('data-theme', 'dark');
    else root.removeAttribute('data-theme');
  }
  apply(saved() === 'dark');

  var MOON = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10Z"/></svg>';
  var SUN = '<svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M19 5l-1.5 1.5M6.5 17.5 5 19"/></svg>';

  document.addEventListener('DOMContentLoaded', function () {
    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'theme-toggle';
    function label() {
      var dark = root.getAttribute('data-theme') === 'dark';
      var text = dark ? 'Light mode' : 'Dark mode';
      button.innerHTML = (dark ? SUN : MOON) + '<span>' + text + '</span>';
      button.title = text;
    }
    button.addEventListener('click', function () {
      var dark = root.getAttribute('data-theme') !== 'dark';
      apply(dark);
      try { localStorage.setItem(KEY, dark ? 'dark' : 'light'); } catch (e) {}
      label();
    });
    label();
    var bar = document.querySelector('header.nav .wrap');
    var simple = document.querySelector('body > header:not(.nav)');
    if (bar) bar.insertBefore(button, bar.querySelector('.menu-toggle, nav.links'));
    else if (simple && simple.lastElementChild) simple.insertBefore(button, simple.lastElementChild);
    else { button.classList.add('floating'); document.body.appendChild(button); }
    window.addEventListener('storage', function (e) {
      if (e.key === KEY) { apply(e.newValue === 'dark'); label(); }
    });
  });
})();

/* Holiday hours banner (Dec 2026). Shows on every page that loads this file and
   hides itself after New Year's Day. To remove early, delete this block. */
(function () {
  var END = Date.UTC(2027, 0, 2, 5, 0, 0); /* Jan 2, 2027, 12:00 AM Eastern */
  if (Date.now() >= END) return;
  var css = '.holiday-banner{background:#DDC488;color:#2B2118;font-size:15px;line-height:1.4;text-align:center;padding:10px 16px;border-bottom:1px solid rgba(43,33,24,.18);}' +
    '.holiday-banner strong{font-weight:700;}' +
    '.holiday-banner a{color:#2B2118;font-weight:600;text-decoration:underline;white-space:nowrap;}' +
    /* Festive touches (Dec 2026). Remove with this block after the holidays. */
    'html.holiday .holiday-banner{background:#8E1F2B;color:#FAF7F0;border-bottom:0;}' +
    'html.holiday .holiday-banner a{color:#F3E2B3;}' +
    'html.holiday .holiday-banner::before{content:"\\2744";margin-right:8px;color:#F3E2B3;}' +
    'html.holiday header.nav::after{content:"";position:absolute;left:0;right:0;bottom:-9px;height:16px;pointer-events:none;' +
      'background:radial-gradient(circle at 12px 9px,#C8323E 0 4px,transparent 5px) 0 0/72px 16px,' +
      'radial-gradient(circle at 36px 9px,#E2B93B 0 4px,transparent 5px) 0 0/72px 16px,' +
      'radial-gradient(circle at 60px 9px,#2F7A55 0 4px,transparent 5px) 0 0/72px 16px;' +
      'animation:lp-twinkle 2.4s ease-in-out infinite alternate;}' +
    '@keyframes lp-twinkle{from{opacity:.75}to{opacity:1}}' +
    'html.holiday h1 em,html.holiday h2 em{color:#A3263A;}' +
    'html.holiday[data-theme="dark"] h1 em,html.holiday[data-theme="dark"] h2 em{color:#E57A84;}' +
    'html.holiday .hero::before{content:"";position:absolute;inset:0;pointer-events:none;z-index:0;opacity:.55;' +
      'background-image:radial-gradient(circle,rgba(170,150,120,.55) 0 2px,transparent 3px),radial-gradient(circle,rgba(170,150,120,.4) 0 1.5px,transparent 2.5px);' +
      'background-size:140px 140px,90px 90px;background-position:0 0,45px 30px;animation:lp-snow 18s linear infinite;}' +
    'html.holiday .hero>.wrap{position:relative;z-index:1;}' +
    '@keyframes lp-snow{from{background-position:0 0,45px 30px}to{background-position:40px 560px,85px 390px}}' +
    '@media (prefers-reduced-motion:reduce){html.holiday header.nav::after,html.holiday .hero::before{animation:none;}}';
  function add() {
    if (document.querySelector('.holiday-banner')) return;
    document.documentElement.classList.add('holiday');
    var style = document.createElement('style');
    style.textContent = css;
    document.head.appendChild(style);
    var bar = document.createElement('div');
    bar.className = 'holiday-banner';
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', 'Holiday hours');
    bar.innerHTML = '<strong>Holiday hours:</strong> Thursday, Dec 24, open until 4 PM. ' +
      'Closed Friday, Dec 25 and Friday, Jan 1. <a href="/hours.html">See all hours</a>';
    document.body.insertBefore(bar, document.body.firstChild);
  }
  if (document.body) add();
  else document.addEventListener('DOMContentLoaded', add);
})();
