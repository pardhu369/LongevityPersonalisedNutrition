/* Minimal runtime for the Nutrisign .dc.html screen files.
 * Renders {{ holes }}, <sc-if>, <sc-for>, <dc-import> and onX handlers with Preact,
 * so the same design files run as a static site (GitHub Pages). */
(function () {
  const { h, render, Component, Fragment } = window.preact;
  const files = {};       // name -> { tpl, Cls }
  const headDone = {};

  function lookup(path, scope) {
    path = path.trim();
    if (path === 'true') return true;
    if (path === 'false') return false;
    if (path === 'null') return null;
    if (path === 'undefined' || path === '') return undefined;
    if (/^-?\d+(\.\d+)?$/.test(path)) return +path;
    if (/^(['"]).*\1$/.test(path)) return path.slice(1, -1);
    let cur = scope;
    for (const k of path.split('.')) {
      if (cur == null) return undefined;
      cur = cur[k];
    }
    return cur;
  }
  const WHOLE = /^\s*\{\{([^}]*)\}\}\s*$/;
  const ANY = /\{\{([^}]*)\}\}/g;
  function attrVal(raw, scope) {
    const m = raw.match(WHOLE);
    if (m) return lookup(m[1], scope);
    if (raw.indexOf('{{') < 0) return raw;
    return raw.replace(ANY, (_, p) => { const v = lookup(p, scope); return v == null ? '' : String(v); });
  }
  const camel = (s) => s.replace(/-([a-z])/g, (_, c) => c.toUpperCase());

  function buildList(nodes, scope) {
    const out = [];
    for (let i = 0; i < nodes.length; i++) {
      const v = build(nodes[i], scope);
      if (v == null) continue;
      if (Array.isArray(v)) out.push.apply(out, v); else out.push(v);
    }
    return out;
  }

  function build(node, scope) {
    if (node.nodeType === 3) {
      const t = node.nodeValue;
      if (t.indexOf('{{') < 0) return t;
      return attrVal(t, scope) == null ? '' : String(attrVal(t, scope));
    }
    if (node.nodeType !== 1) return null;
    const tag = node.localName;
    if (tag === 'helmet' || tag === 'script') return null;
    if (tag === 'template' && node.hasAttribute('data-sc-if')) {
      return lookup(node.getAttribute('value').replace(/^\s*\{\{|\}\}\s*$/g, ''), scope)
        ? buildList(node.content.childNodes, scope) : null;
    }
    if (tag === 'template' && node.hasAttribute('data-sc-for')) {
      const list = attrVal(node.getAttribute('list'), scope) || [];
      const as = node.getAttribute('as') || 'item';
      const out = [];
      list.forEach((item, idx) => {
        const s = Object.create(scope);
        s[as] = item; s.$index = idx;
        out.push.apply(out, buildList(node.content.childNodes, s));
      });
      return out;
    }
    if (tag === 'dc-import') {
      const name = node.getAttribute('name');
      const f = files[name];
      if (!f) return null;
      const props = {};
      for (const a of node.attributes) {
        if (a.name === 'name' || a.name.startsWith('hint-')) continue;
        props[camel(a.name)] = attrVal(a.value, scope);
      }
      return h(f.Cls, props);
    }
    const props = {};
    let hasClick = false;
    for (const a of node.attributes) {
      if (a.name.startsWith('hint-') || a.name === 'data-locked') continue;
      const v = attrVal(a.value, scope);
      if (/^on[a-z]+$/i.test(a.name)) {
        if (typeof v === 'function') { props['on' + a.name.slice(2).toLowerCase()] = v; if (/click/i.test(a.name)) hasClick = true; }
        continue;
      }
      if (v === false || v == null) continue;
      props[a.name] = v === true ? '' : v;
    }
    // Placeholder links: keep the page from jumping.
    if (tag === 'a' && props.href === '#') {
      const fn = props.onclick;
      props.onclick = (e) => { e.preventDefault(); if (fn) fn(e); };
    }
    const kids = buildList((tag === 'template' ? node.content : node).childNodes, scope);
    return h(tag, props, kids.length ? kids : undefined);
  }

  function prep(text) {
    // <template> survives table parsing; custom tags inside <tbody>/<tr> would not.
    return text
      .replace(/<sc-if\b/g, '<template data-sc-if').replace(/<\/sc-if>/g, '</template>')
      .replace(/<sc-for\b/g, '<template data-sc-for').replace(/<\/sc-for>/g, '</template>');
  }

  async function load(name, base) {
    base = base || 'dc/';
    if (files[name]) return files[name];
    const res = await fetch(base + name + '.dc.html');
    const doc = new DOMParser().parseFromString(prep(await res.text()), 'text/html');
    const tpl = doc.querySelector('x-dc');
    const helmet = tpl.querySelector('helmet');
    if (helmet && !headDone[name]) {
      headDone[name] = true;
      for (const el of Array.from(helmet.children)) {
        const n = document.createElement(el.localName);
        for (const a of el.attributes) n.setAttribute(a.name, a.value);
        n.textContent = el.textContent;
        document.head.appendChild(n);
      }
    }
    const script = doc.querySelector('script[data-dc-script]');
    const roots = Array.from(tpl.childNodes);
    class DCLogic extends Component {
      constructor(p) { super(p); this.state = {}; }
      componentDidMount() { this.props.__observe && this.props.__observe(this.state); }
      componentDidUpdate() { this.props.__observe && this.props.__observe(this.state); }
      render() {
        const vals = this.renderVals ? this.renderVals() : {};
        return h(Fragment, null, buildList(roots, vals));
      }
    }
    const Cls = script ? new Function('DCLogic', script.textContent + '\n;return Component;')(DCLogic) : DCLogic;
    files[name] = { tpl, Cls };
    // Preload child components.
    for (const imp of tpl.querySelectorAll('dc-import')) await load(imp.getAttribute('name'), base);
    for (const t of tpl.querySelectorAll('template')) for (const imp of t.content.querySelectorAll('dc-import')) await load(imp.getAttribute('name'), base);
    return files[name];
  }

  async function mount(el, name, props, base) {
    const f = await load(name, base || 'dc/');
    render(h(f.Cls, props || {}), el);
    return f;
  }

  window.DC = { load, mount, h, render };
})();
