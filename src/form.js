/*
 * Blake Canvas Components: form builder.
 * Builds the form for one component from its field list. The side panel and
 * the preview page both use it.
 *
 * BK.form.build(id, values, opts)
 *   values            object holding that component's field values (edited in place)
 *   opts.onChange     called after a field value changes
 *   opts.onStructure  called after a list item is added or removed, or the
 *                     form is reset; the caller rebuilds the form
 *   opts.headingTag   tag for the component name, default 'h2'
 *   opts.title        heading to show in place of the component name
 *   opts.resetTo      function returning the values Reset restores
 *   opts.pickLink     when given, each address field gets a button that calls
 *                     it with { image, label, set } to choose a course item
 */
(function (root) {
  const BK = root.BK;
  if (!root.document) return;
  const doc = root.document;

  function el(tag, props, kids) {
    const n = doc.createElement(tag);
    Object.assign(n, props || {});
    (kids || []).forEach(function (k) { n.append(k); });
    return n;
  }

  function control(field, target, opts) {
    const set = function (v) { target[field.key] = v; opts.onChange(); };
    if (field.type === 'toggle') {
      const box = el('input', { type: 'checkbox', checked: !!target[field.key] });
      box.addEventListener('change', function () { set(box.checked); });
      return el('div', { className: 'field toggle' }, [el('label', {}, [box, field.label])]);
    }
    if (field.type === 'swatch' || field.type === 'icon') {
      // A row of buttons: color circles for 'swatch', symbols for 'icon'.
      // In an icon field, the empty option means "no icon".
      const swatch = field.type === 'swatch';
      const row = el('div', { className: swatch ? 'swatches' : 'icons' });
      row.setAttribute('role', 'group');
      row.setAttribute('aria-label', field.label);
      field.options.forEach(function (opt) {
        const b = el('button', { type: 'button', className: swatch ? 'swatch' : 'icon-opt' });
        const name = !swatch ? (opt || 'No icon')
          : opt === 'plain' ? 'No background or border' : opt.charAt(0).toUpperCase() + opt.slice(1);
        if (swatch && opt === 'plain') {
          // White circle with a red slash: no background and no border.
          b.style.background = 'linear-gradient(to top right, #fff 44%, #a12622 44%, #a12622 56%, #fff 56%)';
        } else if (swatch) {
          b.style.backgroundColor = BK.themes[opt].accent;
        }
        else b.textContent = opt || 'None';
        b.title = name;
        b.setAttribute('aria-label', name);
        b.setAttribute('aria-pressed', String(target[field.key] === opt));
        b.addEventListener('click', function () {
          Array.prototype.forEach.call(row.children, function (c) {
            c.setAttribute('aria-pressed', String(c === b));
          });
          set(opt);
        });
        row.append(b);
      });
      return el('div', { className: 'field' }, [el('label', { textContent: field.label }), row]);
    }
    let input;
    if (field.type === 'choice') {
      input = el('select', {}, field.options.map(function (o) {
        return el('option', { value: o[0], textContent: o[1] });
      }));
    } else if (field.type === 'textarea') {
      input = el('textarea');
    } else {
      input = el('input', { type: 'text' });
      if (field.type === 'url') input.placeholder = 'https://';
    }
    input.value = target[field.key] == null ? '' : target[field.key];
    input.addEventListener('input', function () { set(input.value); });
    const box = el('div', { className: 'field' }, [el('label', { textContent: field.label }), input]);
    if (field.type === 'url' && opts.pickLink) {
      // Address fields for pictures are named imageUrl or photo.
      const image = /image|photo/i.test(field.key);
      const pick = el('button', { type: 'button', className: 'small pick',
        textContent: image ? 'Choose a course image' : 'Choose from this course' });
      pick.addEventListener('click', function () {
        opts.pickLink({ image: image, label: field.label, set: function (v) { input.value = v; set(v); } });
      });
      box.append(pick);
    }
    return box;
  }

  function listControl(field, target, opts) {
    const items = target[field.key];
    const wrap = el('div');
    const add = el('button', { type: 'button', className: 'small',
      textContent: 'Add ' + field.itemLabel.toLowerCase(), disabled: items.length >= field.max });
    add.addEventListener('click', function () {
      items.push(JSON.parse(JSON.stringify(field.itemDefault)));
      opts.onStructure();
    });
    wrap.append(el('div', { className: 'list-head' },
      [field.label + ' (' + field.min + ' to ' + field.max + ')', add]));
    items.forEach(function (item, i) {
      const remove = el('button', { type: 'button', className: 'small', textContent: 'Remove',
        disabled: items.length <= field.min });
      remove.addEventListener('click', function () { items.splice(i, 1); opts.onStructure(); });
      const set = el('fieldset', {}, [el('legend', { textContent: field.itemLabel + ' ' + (i + 1) })]);
      field.itemFields.forEach(function (f) { set.append(control(f, item, opts)); });
      set.append(el('div', { className: 'item-foot' }, [remove]));
      wrap.append(set);
    });
    return wrap;
  }

  function build(id, values, opts) {
    const comp = BK.components[id];
    const box = el('div', { className: 'component-form' },
      [el(opts.headingTag || 'h2', { textContent: opts.title || comp.name })]);
    if (comp.description) box.append(el('p', { className: 'desc', textContent: comp.description }));
    comp.fields.forEach(function (f) {
      box.append(f.type === 'list' ? listControl(f, values, opts) : control(f, values, opts));
    });
    const reset = el('button', { type: 'button', className: 'small', textContent: 'Reset ' + comp.name });
    reset.addEventListener('click', function () {
      Object.keys(values).forEach(function (k) { delete values[k]; });
      Object.assign(values, opts.resetTo ? opts.resetTo() : BK.defaults(id));
      opts.onStructure();
    });
    box.append(reset);
    return box;
  }

  BK.form = { build: build, el: el };
})(typeof window !== 'undefined' ? window : globalThis);
