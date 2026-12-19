/* Demo shell: screen list, deep links (#/screen) and the top bar shared by every page. */
(function () {
  const APP = [
    ['Get started', [
      ['welcome', 'Welcome'], ['otp', 'Sign in (OTP)'], ['consent', 'Consent'], ['profile', 'About you'],
      ['assess', 'Health assessment'], ['lab', 'Lab results']]],
    ['Recommendations', [
      ['gaps', 'Today · nutrition gaps'], ['matches', 'Discover · matches'], ['product', 'Product detail'],
      ['product-seller', 'Buy from seller', { start: 'product', sheet: 'seller' }],
      ['product-lead', 'Contact the brand', { start: 'product', sheet: 'lead' }],
      ['compare', 'Compare products'], ['review', 'Professional review']]],
    ['Shop & pay', [
      ['cart', 'Cart'], ['checkout', 'Checkout'], ['pay', 'Payment · UPI'],
      ['pay-card', 'Payment · card', { start: 'pay', method: 'credit' }],
      ['pay-nb', 'Payment · netbanking', { start: 'pay', method: 'nb' }],
      ['paying', 'Processing payment'], ['success', 'Order placed'], ['failed', 'Payment failed'],
      ['track', 'Track order'], ['orders', 'My orders']]],
    ['Account', [['progress', 'Progress'], ['me', 'You & privacy']]]
  ];
  const ADMIN = [
    ['Console', [['signin', 'Sign in (MFA)'], ['overview', 'Overview'], ['analytics', 'App analytics']]],
    ['Catalogue', [['products', 'Products'], ['editor', 'Edit product'], ['fields', 'Product upload fields'],
      ['editor-media', 'Upload documents', { start: 'editor', tab: 'media' }],
      ['review', 'Review queue'], ['rules', 'Safety rules']]],
    ['Commerce', [['orders', 'Orders'], ['commerce', 'Sales funnel'], ['customers', 'Customer activity'], ['leads', 'Leads']]],
    ['Governance', [['brands', 'Brands'], ['users', 'Users & roles'], ['incidents', 'Incidents'], ['audit', 'Audit log']]],
    ['Brand portal', [['brandHome', 'Brand dashboard'], ['brandLeads', 'Brand leads']]]
  ];

  function topbar(active) {
    const links = [['index.html', 'Home', 'home'], ['app.html', 'Mobile app', 'app'], ['admin.html', 'Admin web', 'admin'],
      ['product.html', 'Public product page', 'product'], ['overview.html', 'Design overview', 'overview']];
    const bar = document.createElement('header');
    bar.className = 'demo-bar';
    bar.innerHTML = '<a class="brand" href="index.html"><span class="logo"></span>Nutrisign <em>demo</em></a><nav>' +
      links.map(([href, label, key]) => '<a href="' + href + '"' + (key === active ? ' class="on" aria-current="page"' : '') + '>' + label + '</a>').join('') + '</nav>';
    document.body.prepend(bar);
    // Phone demo mode: a small floating button opens the page links and the screen list.
    const fab = document.createElement('button');
    fab.className = 'm-fab'; fab.type = 'button'; fab.setAttribute('aria-label', 'Demo menu');
    fab.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"></path></svg>';
    const sheet = document.createElement('div');
    sheet.className = 'm-sheet';
    sheet.innerHTML = '<div class="in" role="dialog" aria-label="Demo menu"><button class="close" type="button">Close</button><div class="links">' +
      links.map(([href, label, key]) => '<a href="' + href + '"' + (key === active ? ' class="on"' : '') + '>' + label + '</a>').join('') + '</div></div>';
    const close = () => sheet.removeAttribute('open');
    fab.onclick = () => sheet.setAttribute('open', '');
    sheet.onclick = (e) => { if (e.target === sheet || e.target.classList.contains('close')) close(); };
    document.body.append(fab, sheet);
    const picker = document.getElementById('picker');
    if (picker) {
      const lbl = document.createElement('label');
      lbl.style.cssText = 'display:flex;flex-direction:column;gap:6px;font-weight:700;font-size:13px;color:#56635D';
      lbl.textContent = 'Jump to screen';
      const sel = picker.cloneNode(false); sel.id = 'mpicker'; sel.style.display = 'block'; sel.className = '';
      lbl.append(sel); sheet.querySelector('.in').append(lbl);
      // mirror options once the prototype fills the main picker
      setTimeout(() => { sel.innerHTML = picker.innerHTML; sel.value = picker.value; }, 0);
      sel.onchange = () => { location.hash = '#/' + sel.value; close(); };
      window.addEventListener('hashchange', () => { sel.value = picker.value; });
      new MutationObserver(() => { sel.value = picker.value; }).observe(picker, { attributes: true, childList: true, subtree: true });
    }
  }
  // Scale the 390x844 phone design to fill a real phone screen.
  function fitPhone() {
    const f = () => document.documentElement.style.setProperty('--fit', Math.min(window.innerWidth / 390, window.innerHeight / 844));
    f(); window.addEventListener('resize', f);
  }

  // A screen-list prototype page: sidebar of screens + the live component.
  function prototype({ file, groups, stateKey, defaultKey, mountEl, listEl, selectEl }) {
    const flat = [];
    groups.forEach(([, items]) => items.forEach((it) => flat.push(it)));
    const byKey = Object.fromEntries(flat.map((it) => [it[0], it]));
    let mountKey = null;

    listEl.innerHTML = groups.map(([g, items]) => '<div class="grp">' + g + '</div>' +
      items.map(([k, l]) => '<a href="#/' + k + '" data-k="' + k + '">' + l + '</a>').join('')).join('');
    selectEl.innerHTML = groups.map(([g, items]) => '<optgroup label="' + g + '">' +
      items.map(([k, l]) => '<option value="' + k + '">' + l + '</option>').join('') + '</optgroup>').join('');
    selectEl.onchange = () => { location.hash = '#/' + selectEl.value; };

    function mark(k) {
      listEl.querySelectorAll('a').forEach((a) => a.classList.toggle('on', a.dataset.k === k));
      if (byKey[k]) { selectEl.value = k; const mp = document.getElementById('mpicker'); if (mp) mp.value = k; }
    }
    // Follow in-prototype clicks: keep the list and the URL on the current screen.
    function observe(state) {
      const cur = state[stateKey];
      if (!cur) return;
      let k = cur;
      const m = byKey[mountKey];
      if (m && m[2] && m[2].start === cur) k = mountKey; // still on a variant entry
      if (!byKey[k]) return;
      mark(k);
      if (location.hash !== '#/' + k) history.replaceState(null, '', '#/' + k);
    }
    function go() {
      const k = (location.hash.match(/^#\/(.+)$/) || [])[1];
      const key = byKey[k] ? k : defaultKey;
      if (key === mountKey) return;
      mountKey = key;
      const it = byKey[key];
      const props = Object.assign({ start: key }, it[2] || {}, { __observe: observe, key: key + ':' + Date.now() });
      DC.load(file).then((f) => DC.render(DC.h(f.Cls, props), mountEl));
      mark(key);
      window.scrollTo(0, 0);
    }
    window.addEventListener('hashchange', () => { mountKey = null; go(); });
    go();
  }

  window.Demo = { APP, ADMIN, topbar, prototype, fitPhone };
})();
