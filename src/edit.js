/*
 * Blake Canvas Components: editing a component that is already in the page.
 *
 * A component stores the form values it was built from. A teacher may then
 * type in the page, format text, add list items or drop other components
 * inside it. This file does two things with that:
 *
 *   BK.edit.readBack  reads the page's current text into the form values.
 *   BK.edit.rebuild   builds the component again from the form values and
 *                     carries over what the teacher did by hand: formatting
 *                     inside each text the form did not change, and elements
 *                     the teacher added.
 *
 * How it finds where each form field is shown: it renders the component once
 * more with every text replaced by a unique marker, and looks for the markers.
 * No component needs its own code for this.
 */
(function (root) {
  const BK = root.BK;
  if (!root.document) return;

  const TEXT_TYPES = { text: true, textarea: true, url: true };
  const BLOCKS = { P: 1, DIV: 1, LI: 1, UL: 1, OL: 1, H1: 1, H2: 1, H3: 1, H4: 1, H5: 1, TR: 1, SECTION: 1 };

  function clone(v) { return JSON.parse(JSON.stringify(v)); }

  // Every text, long text and address field of a component, including the
  // ones inside its lists.
  function fieldList(id, values) {
    const out = [];
    BK.components[id].fields.forEach(function (f) {
      if (f.type === 'list') {
        (values[f.key] || []).forEach(function (item, i) {
          f.itemFields.forEach(function (g) {
            if (TEXT_TYPES[g.type]) out.push({ list: f.key, index: i, key: g.key, type: g.type, min: f.min });
          });
        });
      } else if (TEXT_TYPES[f.type]) {
        out.push({ key: f.key, type: f.type });
      }
    });
    return out;
  }
  function get(values, f) { return f.list ? values[f.list][f.index][f.key] : values[f.key]; }
  function set(values, f, v) { if (f.list) values[f.list][f.index][f.key] = v; else values[f.key] = v; }
  function sameField(a, b) { return a.key === b.key && a.list === b.list && a.index === b.index; }

  function parse(doc, html) {
    const holder = doc.createElement('div');
    holder.innerHTML = html;
    return holder.firstElementChild;
  }
  function pathOf(top, el) {
    const path = [];
    while (el && el !== top) {
      path.unshift(Array.prototype.indexOf.call(el.parentElement.children, el));
      el = el.parentElement;
    }
    return path;
  }
  function at(top, path) {
    let n = top;
    for (let i = 0; i < path.length && n; i++) n = n.children[path[i]];
    return n || null;
  }
  function sig(el) {
    // A numbered and a bulleted list count as the same thing, so list items
    // added in the page stay in the list when the form switches its style.
    const tag = el.tagName === 'OL' || el.tagName === 'UL' ? 'LIST' : el.tagName;
    return tag + '|' + (el.getAttribute('data-bk') || '') + '|' + (el.hasAttribute('data-bk-slot') ? 'slot' : '');
  }

  // Renders the component with markers in place of its texts and records the
  // element that shows each one. A long text is marked one paragraph at a
  // time, because some components show each paragraph in its own element.
  function mark(doc, id, values, ctx) {
    const fields = fieldList(id, values);
    const marked = clone(values);
    fields.forEach(function (f, i) {
      const v = String(get(values, f) == null ? '' : get(values, f));
      f.tokens = [];
      if (!v.trim()) return;
      if (f.type === 'url') {
        f.tokens = ['https://bk-field.invalid/' + i];
        set(marked, f, f.tokens[0]);
      } else {
        const paras = f.type === 'textarea' ? v.split(/\n\s*\n/).filter(function (p) { return p.trim(); }) : [v];
        f.tokens = paras.map(function (p, j) { return '\uE000' + i + '.' + j + '\uE001'; });
        set(marked, f, f.tokens.join('\n\n'));
      }
    });
    const mRoot = parse(doc, BK.render(id, marked, ctx));
    const pRoot = parse(doc, BK.render(id, values, ctx));
    const all = [mRoot].concat(Array.prototype.slice.call(mRoot.querySelectorAll('*')));
    fields.forEach(function (f) {
      f.parts = [];
      f.attr = null;
      f.tokens.forEach(function (token) {
        let found = null;
        if (f.type !== 'url') {
          const walker = doc.createTreeWalker(mRoot, 4);
          for (let t = walker.nextNode(); t && !found; t = walker.nextNode()) {
            if (t.data.indexOf(token) !== -1) found = t.parentElement;
          }
        }
        if (found) {
          if (f.parts.indexOf(found) === -1) f.parts.push(found);
          return;
        }
        // Shown only as an attribute: a link address, an image address or an
        // image description.
        for (let i = 0; i < all.length && !f.attr; i++) {
          const attrs = all[i].attributes;
          for (let a = 0; a < attrs.length; a++) {
            if (attrs[a].value === token && attrs[a].name !== 'data-bk-v') {
              f.attr = attrs[a].name;
              f.parts = [all[i]];
              break;
            }
          }
        }
      });
      f.paths = f.parts.map(function (el) { return pathOf(mRoot, el); });
    });
    // A field is "mixed" when its element also holds another field, or two
    // fields share one element. Its text can be read, but its formatting
    // cannot be carried over separately.
    fields.forEach(function (f) {
      f.mixed = false;
      f.shared = false;
      if (f.attr) return;
      fields.forEach(function (g) {
        if (g === f || g.attr) return;
        f.parts.forEach(function (el) {
          g.parts.forEach(function (other) {
            if (el === other) f.shared = true;
            else if (el.contains(other)) f.mixed = true;
          });
        });
      });
    });
    return { fields: fields, mRoot: mRoot, pRoot: pRoot };
  }

  // Matches the children of two elements in order, by tag and component id.
  function pairs(a, b) {
    const n = a.length;
    const m = b.length;
    const t = [];
    for (let i = 0; i <= n; i++) { t.push(new Array(m + 1).fill(0)); }
    for (let i = n - 1; i >= 0; i--) {
      for (let j = m - 1; j >= 0; j--) {
        t[i][j] = sig(a[i]) === sig(b[j]) ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1]);
      }
    }
    const out = [];
    let i = 0;
    let j = 0;
    while (i < n && j < m) {
      if (sig(a[i]) === sig(b[j])) { out.push([i, j]); i++; j++; }
      else if (t[i + 1][j] >= t[i][j + 1]) i++;
      else j++;
    }
    return out;
  }

  // Lines up the marked copy with the component in the page.
  //   map      the page element for each marked element
  //   extras   elements in the page that the component's own markup does not
  //            account for: the teacher added them
  //   statics  elements that show fixed text, not a form field (a table
  //            cell, a placeholder), whose content the teacher changed
  // The inside of a field's element is not compared, except where that
  // element also holds another field.
  function align(marks, node) {
    const map = new Map();
    const extras = [];
    const statics = [];
    const fieldEls = new Set();
    const mixedEls = new Set();
    marks.fields.forEach(function (f) {
      if (f.attr) return;
      f.parts.forEach(function (el) { (f.mixed ? mixedEls : fieldEls).add(el); });
    });
    (function walk(m, a, quiet) {
      map.set(m, a);
      if (fieldEls.has(m)) return;
      const inMixed = quiet || mixedEls.has(m);
      const mk = Array.prototype.slice.call(m.children);
      const ak = Array.prototype.slice.call(a.children);
      if (!mk.length) {
        const path = pathOf(marks.mRoot, m);
        const clean = at(marks.pRoot, path);
        if (!inMixed && clean && a !== node && a.innerHTML.trim() !== clean.innerHTML.trim()) {
          statics.push({ node: a, path: path, sig: sig(m) });
        }
        return;
      }
      const matched = pairs(mk, ak);
      const taken = new Set(matched.map(function (p) { return p[1]; }));
      matched.forEach(function (p) { walk(mk[p[0]], ak[p[1]], inMixed); });
      if (inMixed) return;
      ak.forEach(function (child, j) {
        if (taken.has(j) || child.hasAttribute('data-mce-bogus')) return;
        let after = -1;
        matched.forEach(function (p) { if (p[1] < j) after = p[0]; });
        extras.push({ node: child, parentPath: pathOf(marks.mRoot, m), after: after, parentSig: sig(m) });
      });
    })(marks.mRoot, node, false);
    return { map: map, extras: extras, statics: statics };
  }

  // The text a teacher would type to get this element's content: line breaks
  // become new lines and separate blocks become separate paragraphs.
  function textOf(el, type, skip) {
    let out = '';
    (function walk(n) {
      if (n.nodeType === 3) { out += n.data; return; }
      if (n.nodeType !== 1 || (skip && skip.indexOf(n) !== -1)) return;
      if (n.tagName === 'BR') { if (!n.hasAttribute('data-mce-bogus')) out += '\n'; return; }
      const block = n !== el && BLOCKS[n.tagName];
      if (block) out += '\n\n';
      Array.prototype.forEach.call(n.childNodes, walk);
      if (block) out += '\n\n';
    })(el);
    out = out.replace(/\u00a0/g, ' ');
    if (type !== 'textarea') return out.replace(/\s+/g, ' ').trim();
    return out.split('\n').map(function (l) { return l.replace(/[ \t]+/g, ' ').trim(); }).join('\n')
      .replace(/\n{3,}/g, '\n\n').trim();
  }

  function readField(f, els, allFieldEls) {
    if (f.attr) return els[0] ? els[0].getAttribute(f.attr) || '' : '';
    return els.map(function (el) {
      const skip = allFieldEls.filter(function (o) { return o !== el && el.contains(o); });
      return textOf(el, f.type, skip);
    }).filter(function (s) { return f.type !== 'textarea' || s; }).join('\n\n');
  }

  // The text of an element cut into pieces at each line break.
  function segments(el) {
    const out = [''];
    Array.prototype.forEach.call(el.childNodes, function (n) {
      if (n.nodeType === 1 && n.tagName === 'BR') { if (!n.hasAttribute('data-mce-bogus')) out.push(''); }
      else out[out.length - 1] += n.textContent;
    });
    return out.map(function (s) { return s.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim(); });
  }

  // Fields that share one element, such as "Week [#]: [Dates]" in one
  // heading, or office hours and location on two lines of one box. Each
  // line of the marked copy becomes a pattern, with the fixed words kept and
  // a gap where each field goes, and the same line of the page is read with it.
  function readShared(marks, map, values) {
    const done = new Set();
    marks.fields.forEach(function (f) {
      if (!f.shared || f.attr || !f.parts.length || done.has(f.parts[0])) return;
      const el = f.parts[0];
      done.add(el);
      const page = map.get(el);
      if (!page) return;
      const pattern = segments(el);
      const now = segments(page);
      if (pattern.length !== now.length) return;
      pattern.forEach(function (line, i) {
        const inLine = [];
        const source = line.split(/(\uE000[0-9.]+\uE001)/).map(function (piece) {
          const owner = marks.fields.filter(function (g) { return g.tokens.indexOf(piece) !== -1; })[0];
          if (owner) { inLine.push(owner); return '(.*?)'; }
          return piece.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s*');
        }).join('');
        if (!inLine.length) return;
        const found = new RegExp('^\\s*' + source + '\\s*$').exec(now[i]);
        if (!found) return;
        inLine.forEach(function (g, k) {
          // A long text marked as several paragraphs is left as stored.
          if (g.tokens.length === 1) set(values, g, found[k + 1].trim());
        });
      });
    });
  }

  // An Agenda section's activities can be added, moved and removed in the
  // page, so its list is rebuilt from the rows that are there now.
  function syncAgenda(node, values) {
    const rows = node.querySelectorAll('.bk-agenda-row');
    if (!rows.length || !Array.isArray(values.rows)) return;
    values.rows = Array.prototype.map.call(rows, function (r) {
      return {
        label: r.children[0] ? textOf(r.children[0], 'text') : '',
        details: r.children[1] ? textOf(r.children[1], 'textarea') : '',
      };
    });
  }

  // Returns the form values for the component in the page: the stored values
  // with every text replaced by what the page shows now.
  function readBack(doc, id, stored, node, ctx) {
    let values = Object.assign(BK.defaults(id), clone(stored));
    if (id === 'columns') return values;
    if (id === 'agenda-section') syncAgenda(node, values);
    for (let pass = 0; pass < 2; pass++) {
      const marks = mark(doc, id, values, ctx);
      const map = align(marks, node).map;
      // A list item the teacher deleted in the page has no element left.
      const gone = {};
      marks.fields.forEach(function (f) {
        if (!f.list || !f.parts.length) return;
        const k = f.list + '#' + f.index;
        const here = f.parts.some(function (el) { return map.has(el); });
        gone[k] = gone[k] === undefined ? !here : gone[k] && !here;
      });
      const drops = Object.keys(gone).filter(function (k) { return gone[k]; }).map(function (k) {
        const p = k.split('#');
        return { list: p[0], index: Number(p[1]) };
      }).sort(function (a, b) { return b.index - a.index; });
      let dropped = false;
      if (pass === 0) {
        drops.forEach(function (d) {
          const def = BK.components[id].fields.filter(function (f) { return f.key === d.list; })[0];
          if (values[d.list].length > (def ? def.min : 1)) { values[d.list].splice(d.index, 1); dropped = true; }
        });
      }
      if (dropped) continue;
      const pageEls = [];
      const cleanEls = [];
      marks.fields.forEach(function (f) {
        if (f.attr) return;
        f.parts.forEach(function (el, i) {
          if (map.has(el)) pageEls.push(map.get(el));
          const c = at(marks.pRoot, f.paths[i]);
          if (c) cleanEls.push(c);
        });
      });
      marks.fields.forEach(function (f) {
        if (!f.parts.length || f.shared) return;
        const inPage = f.parts.map(function (el) { return map.get(el); }).filter(Boolean);
        if (!inPage.length) return;
        const clean = f.paths.map(function (p) { return at(marks.pRoot, p); }).filter(Boolean);
        const now = readField(f, inPage, pageEls);
        // Unchanged text keeps its stored form, such as {course} in an address.
        if (now !== readField(f, clean, cleanEls)) set(values, f, now);
      });
      readShared(marks, map, values);
      break;
    }
    return values;
  }

  // Builds the component from `values`. `baseline` is what readBack returned
  // when the form was opened: a field the form did not change keeps the
  // page's own HTML, including bold, links and anything typed since.
  function rebuild(doc, id, values, baseline, node, ctx, children) {
    if (id === 'columns' || !baseline) return parse(doc, BK.render(id, values, ctx, children));
    const old = mark(doc, id, baseline, ctx);
    const lined = align(old, node);
    const fresh = mark(doc, id, values, ctx);
    const out = fresh.pRoot;
    fresh.fields.forEach(function (g) {
      if (g.attr || g.mixed || g.shared || !g.parts.length) return;
      const o = old.fields.filter(function (f) { return sameField(f, g); })[0];
      if (!o || o.attr || o.mixed || o.shared || o.parts.length !== g.parts.length) return;
      if (get(values, g) !== get(baseline, o)) return;
      g.paths.forEach(function (path, i) {
        const from = lined.map.get(o.parts[i]);
        const to = at(out, path);
        if (from && to) to.innerHTML = from.innerHTML;
      });
    });
    // Fields that share one element are carried over together, and only
    // when the form changed none of them.
    const sharedDone = new Set();
    fresh.fields.forEach(function (g) {
      if (!g.shared || g.attr || !g.parts.length) return;
      const o = old.fields.filter(function (f) { return sameField(f, g); })[0];
      if (!o || !o.shared || !o.parts.length || sharedDone.has(o.parts[0])) return;
      sharedDone.add(o.parts[0]);
      const group = old.fields.filter(function (f) { return f.shared && f.parts[0] === o.parts[0]; });
      const untouched = group.every(function (f) {
        const n = fresh.fields.filter(function (h) { return sameField(h, f); })[0];
        return n && get(values, n) === get(baseline, f);
      });
      const from = lined.map.get(o.parts[0]);
      const to = at(out, g.paths[0]);
      if (untouched && from && to) to.innerHTML = from.innerHTML;
    });
    // Fixed text the teacher changed, such as the cells of a table.
    lined.statics.forEach(function (x) {
      const to = at(out, x.path);
      if (to && sig(to) === x.sig && !to.children.length) to.innerHTML = x.node.innerHTML;
    });
    // Put back what the teacher added, in the same place where that place
    // still exists, and at the end of the component where it does not.
    const last = new Map();
    lined.extras.forEach(function (x) {
      const copy = x.node.cloneNode(true);
      const parent = at(out, x.parentPath);
      if (!parent || sig(parent) !== x.parentSig) { out.appendChild(copy); return; }
      const key = x.parentPath.join('.') + '@' + x.after;
      const anchor = last.get(key) || (x.after >= 0 ? parent.children[x.after] : null);
      if (anchor && anchor.parentNode === parent) parent.insertBefore(copy, anchor.nextSibling);
      else if (x.after < 0) parent.insertBefore(copy, parent.firstChild);
      else parent.appendChild(copy);
      last.set(key, copy);
    });
    return out;
  }

  function summary(el) {
    return el.textContent.replace(/\s+/g, ' ').trim() + ' | links ' + el.querySelectorAll('a[href]').length +
      ' | images ' + el.querySelectorAll('img').length + ' | components ' + el.querySelectorAll('[data-bk]').length;
  }

  // True when rebuilding with unchanged values would lose or add something:
  // the page holds content this file cannot place.
  function losesContent(doc, id, values, node, ctx, children) {
    const again = rebuild(doc, id, values, clone(values), node, ctx, children);
    return summary(again) !== summary(node);
  }

  BK.edit = { readBack: readBack, rebuild: rebuild, losesContent: losesContent };
})(typeof window !== 'undefined' ? window : globalThis);
