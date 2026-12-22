// ==UserScript==
// @name         Blake Canvas Components
// @namespace    blake-canvas-components
// @version      0.14.0
// @description  Side panel that inserts Blake upper school page components into the Canvas editor.
// @match        https://blake.instructure.com/*
// @grant        unsafeWindow
// @run-at       document-idle
// @updateURL    https://raw.githubusercontent.com/blakeCS/blake-canvas-components/main/dist/blake-components.user.js
// @downloadURL  https://raw.githubusercontent.com/blakeCS/blake-canvas-components/main/dist/blake-components.user.js
// @noframes
// ==/UserScript==

/*
 * Blake Canvas Components: colors, fonts and text colors.
 * Every hex value used by a component is defined in this file.
 */
(function (root) {
  const BK = (root.BK = root.BK || {});

  BK.version = '0.14.0';

  // Each theme: bg (card background), border, accent (icon square, solid
  // button, table header), link, soft (soft button background), line (row
  // divider inside a card), stripe (alternate table row).
  BK.themes = {
    green: {
      bg: '#f6faf8', border: '#bdd7ce', accent: '#3d6f3a', link: '#2c5c2b',
      soft: '#dcebe3', line: '#e0ebe6', stripe: '#f9fcfa',
    },
    tan: {
      bg: '#faf8f6', border: '#d8c9bd', accent: '#7a5b2f', link: '#5f4522',
      soft: '#e8ddd0', line: '#ece5de', stripe: '#fcfaf8',
    },
    blue: {
      bg: '#f6f9fc', border: '#bfd2e4', accent: '#175788', link: '#175788',
      soft: '#dce8f3', line: '#dde7f0', stripe: '#f9fbfd',
    },
    // No background and no border, so a card sits directly on the page. Icons
    // and accents use the blue.
    // No fill. Where a component needs an edge or an icon, it gets a dark
    // outline. `hollow` tells the parts to draw outlines in place of fills.
    none: {
      bg: 'transparent', border: '#333333', accent: '#222222', link: '#175788',
      soft: 'transparent', line: '#c9c9c9', stripe: 'transparent', hollow: true,
    },
    plain: {
      bg: 'transparent', border: 'transparent', accent: '#175788', link: '#175788',
      soft: '#dce8f3', line: '#dde7f0', stripe: '#f9fbfd',
    },
    // Used only by the "Important" callout.
    red: {
      bg: '#fcf6f5', border: '#e4c4c0', accent: '#a12622', link: '#a12622',
      soft: '#f3dedb', line: '#f0e2e0', stripe: '#fdf9f8',
    },
  };

  BK.fonts = {
    serif: "Georgia, 'Times New Roman', serif",
    sans: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
  };

  BK.text = {
    heading: '#222222',
    body: '#4e4e4e',
    muted: '#555555',
    cell: '#333333',
    onAccent: '#ffffff',
  };
})(typeof window !== 'undefined' ? window : globalThis);
/*
 * Blake Canvas Components: shared parts.
 * Each function returns an HTML string that uses inline CSS only, because
 * Canvas removes <style> and <script> tags from saved content.
 */
(function (root) {
  const BK = root.BK;
  const F = BK.fonts;
  const C = BK.text;

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // Escapes text and turns line breaks into <br>.
  function lines(value) {
    return esc(value).replace(/\r?\n/g, '<br>');
  }

  // Allows http, https and mailto links plus site-relative paths. Any other
  // scheme (for example javascript:) becomes "#". A bare domain gets https://.
  function safeUrl(url) {
    const u = String(url == null ? '' : url).trim();
    if (!u) return '#';
    if (/^(https?:|mailto:)/i.test(u)) return esc(u);
    if (/^[a-z][a-z0-9+.-]*:/i.test(u)) return '#';
    if (u[0] === '/' || u[0] === '#') return esc(u);
    return esc('https://' + u);
  }

  // Replaces {course} with the address of the course the teacher is editing.
  function resolveUrl(url, ctx) {
    const base = ctx && ctx.courseId ? ctx.origin + '/courses/' + ctx.courseId : '';
    return safeUrl(String(url == null ? '' : url).replace('{course}', base));
  }

  // The class and data attribute that identify a component in saved HTML.
  function mark(id) {
    return ' class="bk-' + id + '" data-bk="' + id + '"';
  }

  // Colored square holding a symbol. `inner` is trusted HTML.
  function iconBadge(inner, theme, opts) {
    const o = opts || {};
    const size = o.size || 26;
    const style =
      'display: inline-flex; align-items: center; justify-content: center; ' +
      'width: ' + size + 'px; height: ' + size + 'px; flex-shrink: 0; ' +
      (theme.hollow
        ? 'background-color: transparent; border: 2px solid ' + theme.accent + '; box-sizing: border-box; color: ' +
          theme.accent + '; '
        : 'background-color: ' + theme.accent + '; color: ' + C.onAccent + '; ') +
      'font-size: ' + (o.fontSize || 14) + 'px;' +
      (o.radius ? ' border-radius: ' + o.radius + 'px;' : '');
    if (o.href) {
      return '<a style="' + style + ' text-decoration: none;" href="' + o.href +
        '" title="' + esc(o.label) + '" aria-label="' + esc(o.label) + '">' + inner + '</a>';
    }
    return '<span style="' + style + '" aria-hidden="true">' + inner + '</span>';
  }

  // Icon square followed by a serif heading.
  function iconHeading(o) {
    return (
      '<div style="display: flex; align-items: center; gap: ' + (o.gap || 10) +
      'px; margin-bottom: ' + (o.marginBottom == null ? 10 : o.marginBottom) + 'px;">' +
      o.badge +
      '<' + o.tag + ' style="margin: 0; font-family: ' + F.serif + '; font-size: ' + o.size +
      'px; line-height: 1.2; color: ' + C.heading + ';">' + esc(o.text) + '</' + o.tag + '>' +
      '</div>'
    );
  }

  // variant: 'solid' or 'soft'. size: 'regular', 'large' or 'small'.
  function button(o) {
    const t = o.theme;
    const solid = o.variant !== 'soft';
    const color = t.hollow
      ? 'background-color: transparent; border: 1px solid ' + t.accent + '; color: ' + t.accent +
        '; text-decoration: none;'
      : 'background-color: ' + (solid ? t.accent : t.soft) + '; color: ' +
        (solid ? C.onAccent : t.link) + '; text-decoration: none;';
    let shape;
    if (o.size === 'large') {
      shape =
        'display: flex; align-items: center; justify-content: center; min-height: 48px; ' +
        'padding: 0 20px; font-size: 15px; border-radius: 10px; margin-top: auto;';
    } else if (o.size === 'small') {
      shape =
        'display: inline-block; padding: 8px 14px; font-size: 13px; line-height: 1.0; ' +
        'border-radius: 6px; text-align: center;';
    } else {
      shape =
        'display: block; padding: 10px 14px; font-size: 14px; line-height: 1.2; ' +
        'border-radius: 6px; text-align: center;';
    }
    return (
      '<a style="' + shape + ' ' + color + (o.style ? ' ' + o.style : '') + '" href="' +
      o.href + '">' + esc(o.text) + '</a>'
    );
  }

  // A row of equal columns that wraps on narrow screens. The row and its
  // columns have no border or background, so students see only the content.
  function columns(children, opts) {
    const o = opts || {};
    const min = o.minWidth || 220;
    const cols = children
      .map(function (child, i) {
        return (
          '<div class="bk-col" data-bk-slot="' + (i + 1) + '" style="flex: ' +
          (o.weights ? o.weights[i] + ' 1 0%' : '1 1 ' + min + 'px') + '; min-width: ' +
          Math.min(min, 240) + 'px; display: flex; flex-direction: column;">' + child + '</div>'
        );
      })
      .join('');
    return (
      '<div class="bk-columns" data-bk-container="columns" style="display: flex; flex-wrap: wrap; gap: ' +
      (o.gap || 12) + 'px; align-items: stretch;' +
      (o.marginBottom ? ' margin-bottom: ' + o.marginBottom + 'px;' : '') + '">' + cols + '</div>'
    );
  }

  BK.parts = {
    esc: esc,
    lines: lines,
    safeUrl: safeUrl,
    resolveUrl: resolveUrl,
    mark: mark,
    iconBadge: iconBadge,
    iconHeading: iconHeading,
    button: button,
    columns: columns,
  };
})(typeof window !== 'undefined' ? window : globalThis);
/*
 * Blake Canvas Components: component definitions.
 *
 * Each definition has:
 *   id, name, group   how the component is listed
 *   fields            the form a teacher fills in
 *   render(v, ctx)    returns inline-CSS HTML built from the field values
 *
 * Field types: text, textarea, url, choice, toggle, list, swatch, icon.
 * A swatch field picks one of the palette colors; an icon field picks a
 * heading symbol, where the empty option means no icon.
 * A list field repeats `itemFields` between `min` and `max` times.
 * In a url field, {course} stands for the address of the current course.
 */
(function (root) {
  const BK = root.BK;
  const P = BK.parts;
  const T = BK.themes;
  const F = BK.fonts;
  const C = BK.text;
  const esc = P.esc;

  const components = {};
  function define(def) {
    components[def.id] = def;
  }

  /* ---------- Layout ---------- */

  define({
    id: 'columns',
    name: 'Columns',
    group: 'Layout',
    description:
      'An invisible row of 1 to 3 columns. Students see only what is placed inside.',
    fields: [
      { key: 'count', label: 'Number of columns', type: 'choice', default: '2',
        options: [['1', '1'], ['2', '2'], ['3', '3']] },
      { key: 'split', label: 'Widths (2 columns only)', type: 'choice', default: 'equal',
        options: [['equal', 'Equal'], ['left', 'Wide left, narrow right'], ['right', 'Narrow left, wide right']] },
      { key: 'minWidth', label: 'Columns stack when narrower than', type: 'choice', default: '240',
        options: [['200', '200px'], ['240', '240px'], ['280', '280px']] },
    ],
    render: function (v, ctx, children) {
      const n = Number(v.count) || 2;
      const kids = [];
      for (let i = 0; i < n; i++) {
        kids.push(
          (children && children[i]) || '<p style="margin: 0;">[Column ' + (i + 1) + ' content]</p>'
        );
      }
      const weights = n === 2 && v.split === 'left' ? [2, 1] : n === 2 && v.split === 'right' ? [1, 2] : null;
      return P.columns(kids, { minWidth: Number(v.minWidth) || 240, weights: weights });
    },
  });

  /* ---------- Basic ---------- */

  define({
    id: 'button',
    name: 'Button',
    group: 'Basic',
    description: 'One button that opens a link. It can go inside a card.',
    fields: [
      { key: 'text', label: 'Button text', type: 'text', default: 'Open the link →' },
      { key: 'url', label: 'Address', type: 'url', default: '' },
      { key: 'theme', label: 'Color', type: 'swatch', default: 'blue', options: ['blue', 'green', 'tan', 'plain'] },
      { key: 'size', label: 'Size', type: 'choice', default: 'large',
        options: [['large', 'Large (assignment cards)'], ['regular', 'Regular (homepage cards)']] },
    ],
    render: function (v, ctx) {
      return (
        '<div' + P.mark('button') + '>' +
        P.button({ theme: themeOf(v, T.blue), size: v.size, text: v.text, href: P.resolveUrl(v.url, ctx) }) +
        '</div>'
      );
    },
  });

  // The course palette. Red is left out: it is reserved for the Important callout.
  const PALETTE = ['blue', 'green', 'tan'];
  const ICON_OPTIONS = ['', '★', '▶', '✎', '✓', '?', '!', '●', '⚑'];
  // Every color picker also offers "no background". Outside the Plain card,
  // that choice uses the `none` theme: no fill, and a dark outline where the
  // component needs an edge.
  const colorField = { key: 'theme', label: 'Color', type: 'swatch', default: 'blue', options: PALETTE.concat('plain') };
  function themeOf(v, fallback) {
    return v.theme === 'plain' ? T.none : T[v.theme] || fallback;
  }
  function iconField(start) {
    return { key: 'icon', label: 'Heading icon', type: 'icon', default: start, options: ICON_OPTIONS };
  }

  // A card heading, with the icon square when an icon is chosen.
  function cardHeading(v, t) {
    if (String(v.icon || '')) {
      return P.iconHeading({ badge: P.iconBadge(esc(v.icon), t), tag: 'h2', size: 18, text: v.heading });
    }
    return '<h2 style="margin: 0 0 10px 0; font-family: ' + F.serif + '; font-size: 18px; line-height: 1.2; color: ' +
      C.heading + ';">' + esc(v.heading) + '</h2>';
  }

  define({
    id: 'card',
    name: 'Plain card',
    group: 'Basic',
    description: 'A tinted box with a heading and text.',
    fields: [
      { key: 'heading', label: 'Heading (blank hides it)', type: 'text', default: '[Card heading]' },
      iconField(''),
      { key: 'theme', label: 'Color', type: 'swatch', default: 'blue', options: PALETTE.concat('plain') },
      { key: 'text', label: 'Text (blank line between paragraphs)', type: 'textarea', default: '[Card text]' },
    ],
    render: function (v) {
      const t = T[v.theme] || T.blue;
      const paras = String(v.text || '').split(/\n\s*\n/).filter(function (p) { return p.trim(); });
      if (!paras.length) paras.push('');
      const last = paras.length - 1;
      return (
        '<section' + P.mark('card') + ' style="flex: 1 1 auto; ' +
        (v.theme === 'plain'
          ? 'padding: 0;'
          : 'background-color: ' + t.bg + '; border: 1px solid ' + t.border + '; border-radius: 4px; padding: 16px;') +
        ' margin: 0 0 16px 0;">' +
        (String(v.heading || '').trim() ? cardHeading(v, t) : '') +
        paras.map(function (p, i) {
          return '<p style="margin: 0 0 ' + (i === last ? 0 : 10) + 'px 0; font-size: 15px; line-height: 1.5; color: ' +
            C.heading + ';">' + P.lines(p.trim()) + '</p>';
        }).join('') +
        '</section>'
      );
    },
  });

  const CALLOUTS = {
    note: { label: 'Note', theme: 'blue', icon: 'i' },
    tip: { label: 'Tip', theme: 'green', icon: '★' },
    reminder: { label: 'Reminder', theme: 'tan', icon: '!' },
    important: { label: 'Important', theme: 'red', icon: '!' },
  };

  define({
    id: 'callout',
    name: 'Callout box',
    group: 'Basic',
    description: 'A tinted box for one message that must stand out.',
    fields: [
      { key: 'kind', label: 'Kind', type: 'choice', default: 'note',
        options: [['note', 'Note (blue)'], ['tip', 'Tip (green)'], ['reminder', 'Reminder (tan)'],
          ['important', 'Important (red)']] },
      { key: 'label', label: 'Label (blank uses the kind)', type: 'text', default: '' },
      { key: 'text', label: 'Message', type: 'textarea', default: '[The message students must not miss]' },
    ],
    render: function (v) {
      const k = CALLOUTS[v.kind] || CALLOUTS.note;
      const t = T[k.theme];
      return (
        '<div' + P.mark('callout') + ' style="background-color: ' + t.bg + '; border: 1px solid ' + t.border +
        '; border-left: 5px solid ' + t.accent + '; border-radius: 4px; padding: 14px 16px; margin: 0 0 16px 0;">' +
        '<p style="margin: 0 0 6px 0; font-family: ' + F.serif + '; font-size: 16px; line-height: 1.3; color: ' +
        t.accent + ';"><strong>' + esc(String(v.label || '').trim() || k.label) + '</strong></p>' +
        '<p style="margin: 0; font-size: 15px; line-height: 1.5; color: ' + C.heading + ';">' +
        P.lines(v.text) + '</p>' +
        '</div>'
      );
    },
  });

  define({
    id: 'section-heading',
    name: 'Section heading',
    group: 'Basic',
    description: 'A heading with a colored icon square, for the sections of a longer page.',
    fields: [
      { key: 'text', label: 'Heading', type: 'text', default: '[Section title]' },
      iconField('▶'),
      colorField,
      { key: 'level', label: 'Size', type: 'choice', default: 'h2',
        options: [['h2', 'Main section'], ['h3', 'Sub-section']] },
    ],
    render: function (v) {
      const t = themeOf(v, T.blue);
      const sub = v.level === 'h3';
      return (
        '<div' + P.mark('section-heading') + ' style="margin: 20px 0 10px 0;">' +
        P.iconHeading({
          badge: String(v.icon || '')
            ? P.iconBadge(esc(v.icon), t, sub ? { size: 22, fontSize: 12 } : { size: 28, fontSize: 15 })
            : '',
          tag: sub ? 'h3' : 'h2', size: sub ? 18 : 22, text: v.text, marginBottom: 0,
        }) +
        '</div>'
      );
    },
  });

  define({
    id: 'learning-targets',
    name: 'Learning targets',
    group: 'Daily',
    description: 'A green card with a star and a list of goals or "I can" statements.',
    fields: [
      { key: 'heading', label: 'Heading', type: 'text', default: 'Learning Targets' },
      { key: 'intro', label: 'Lead-in line (optional)', type: 'text', default: 'By the end of today, I can:' },
      { key: 'items', label: 'Targets', type: 'list', itemLabel: 'Target', min: 1, max: 8,
        itemFields: [{ key: 'text', label: 'Target', type: 'text' }],
        itemDefault: { text: '[Learning target]' },
        default: [{ text: '[Learning target]' }, { text: '[Learning target]' }, { text: '[Learning target]' }] },
      { key: 'numbered', label: 'Number the targets', type: 'toggle', default: true },
    ],
    // Always green with a star, so students recognize it on every page.
    render: function (v) {
      const t = T.green;
      const tag = v.numbered ? 'ol' : 'ul';
      return (
        '<section' + P.mark('learning-targets') + ' style="background-color: ' + t.bg + '; border: 1px solid ' +
        t.border + '; border-radius: 4px; padding: 16px; margin: 0 0 16px 0;">' +
        P.iconHeading({ badge: P.iconBadge('★', t), tag: 'h2', size: 18, text: v.heading }) +
        (String(v.intro || '').trim()
          ? '<p style="margin: 0 0 6px 0; font-size: 15px; line-height: 1.5; color: ' + C.body + ';">' +
            esc(v.intro) + '</p>'
          : '') +
        '<' + tag + ' style="margin: 0; padding-left: 22px; font-size: 15px; line-height: 1.6; color: ' +
        C.heading + ';">' +
        v.items.map(function (i) { return '<li>' + esc(i.text) + '</li>'; }).join('') +
        '</' + tag + '>' +
        '</section>'
      );
    },
  });

  // One activity row: a dark label box on the left and details on a tint
  // beside it. The two touch, and they stack on a narrow screen. Every row
  // after the first has a white line above it.
  function agendaRow(r, t, first) {
    const line = t.hollow ? '1px solid ' + t.border : '3px solid #ffffff';
    return (
      '<div' + P.mark('agenda-row') + ' style="display: flex; flex-wrap: wrap;' +
      (first ? '' : ' border-top: ' + line + ';') + '">' +
      '<div style="flex: 1 1 120px; display: flex; align-items: center; justify-content: center; ' +
      'text-align: center; padding: 12px; background-color: ' + (t.hollow ? 'transparent' : t.accent) + '; color: ' +
      (t.hollow ? C.heading : C.onAccent) +
      '; font-family: ' + F.serif + '; font-size: 16px; line-height: 1.3;"><strong>' + esc(r.label) + '</strong></div>' +
      '<div style="flex: 5 1 320px; min-width: 0; padding: 12px 16px; background-color: ' + t.bg +
      '; font-size: 15px; line-height: 1.5; color: ' + C.heading + ';"><p style="margin: 0;">' +
      P.lines(r.details) + '</p></div>' +
      '</div>'
    );
  }

  define({
    id: 'agenda-section',
    name: 'Agenda section',
    group: 'Daily',
    description: 'A heading and 1 to 8 activities in one rounded block, each with a dark label on the left.',
    fields: [
      { key: 'heading', label: 'Section heading (blank hides it)', type: 'text', default: "Today's Plan" },
      colorField,
      { key: 'rows', label: 'Activities', type: 'list', itemLabel: 'Activity', min: 1, max: 8,
        itemFields: [
          { key: 'label', label: 'Label', type: 'text' },
          { key: 'details', label: 'Details', type: 'textarea' },
        ],
        itemDefault: { label: '[Activity]', details: '[What we will do]' },
        default: [
          { label: '[Activity]', details: '[What we will do. Add links, lists or more paragraphs in the page.]' },
          { label: '[Activity]', details: '[What we will do]' },
        ] },
    ],
    render: function (v) {
      const t = themeOf(v, T.blue);
      return (
        '<section' + P.mark('agenda-section') + ' style="margin: 0 0 22px 0;">' +
        (String(v.heading || '').trim()
          ? '<h2 style="margin: 0 0 8px 0; font-family: ' + F.serif + '; font-size: 22px; line-height: 1.2; color: ' +
            C.heading + ';">' + esc(v.heading) + '</h2>'
          : '') +
        // The rounded corners belong to this box, so they stay on the outside
        // of the section however many rows it holds.
        '<div class="bk-agenda-rows" style="border-radius: 6px; overflow: hidden;' +
        (t.hollow ? ' border: 1px solid ' + t.border + ';' : '') + '">' +
        v.rows.map(function (r, i) { return agendaRow(r, t, i === 0); }).join('') +
        '</div>' +
        '</section>'
      );
    },
  });

  define({
    id: 'agenda-row',
    name: 'Agenda activity',
    group: 'Daily',
    description: 'Adds one activity to the Agenda section the cursor is in, below the activity the cursor is in.',
    fields: [
      { key: 'label', label: 'Label', type: 'text', default: '[Activity]' },
      { key: 'details', label: 'Details', type: 'textarea', default: '[What we will do]' },
    ],
    // The panel recolors the row to match the section it is added to.
    render: function (v) {
      return agendaRow(v, T.blue, false);
    },
  });

  define({
    id: 'table',
    name: 'Simple table',
    group: 'Basic',
    description: 'A table with a colored header row. Type the contents in the page after inserting.',
    fields: [
      { key: 'cols', label: 'Columns', type: 'choice', default: '3',
        options: [['2', '2'], ['3', '3'], ['4', '4'], ['5', '5']] },
      { key: 'rows', label: 'Rows (not counting the header)', type: 'choice', default: '3',
        options: [['1', '1'], ['2', '2'], ['3', '3'], ['4', '4'], ['5', '5'], ['6', '6'], ['8', '8'], ['10', '10']] },
      { key: 'firstCol', label: 'Color the first column as row labels', type: 'toggle', default: false },
      colorField,
    ],
    render: function (v) {
      const t = themeOf(v, T.blue);
      const cols = Number(v.cols) || 3;
      const rows = Number(v.rows) || 3;
      const cell = 'padding: 10px 12px; border: 1px solid ' + t.border + ';';
      let head = '';
      for (let c = 1; c <= cols; c++) head += '<th style="' + cell + '" scope="col">[Heading ' + c + ']</th>';
      let body = '';
      for (let r = 1; r <= rows; r++) {
        body += '<tr' + (r % 2 === 0 ? ' style="background-color: ' + t.stripe + ';"' : '') + '>';
        for (let c = 1; c <= cols; c++) {
          body += c === 1 && v.firstCol
            ? '<th style="' + cell + ' color: ' + t.accent + '; text-align: left; font-weight: normal;" scope="row">[Label]</th>'
            : '<td style="' + cell + '">[Text]</td>';
        }
        body += '</tr>';
      }
      return (
        '<div' + P.mark('table') + ' style="overflow-x: auto; margin: 0 0 16px 0;">' +
        '<table style="width: 100%; border-collapse: collapse; background-color: #ffffff; font-size: 14px; ' +
        'line-height: 1.45; color: ' + C.cell + ';">' +
        '<thead><tr style="background-color: ' + (t.hollow ? 'transparent' : t.accent) + '; color: ' +
        (t.hollow ? C.heading : C.onAccent) + '; text-align: left;">' +
        head + '</tr></thead><tbody>' + body + '</tbody></table>' +
        '</div>'
      );
    },
  });

  define({
    id: 'collapsible',
    name: 'Collapsible section',
    group: 'Basic',
    description: 'A heading students click to show or hide the content under it.',
    fields: [
      { key: 'title', label: 'Heading students click', type: 'text', default: '[Click to show more]' },
      { key: 'text', label: 'Hidden content (blank line between paragraphs)', type: 'textarea',
        default: '[Content shown when the section is opened]' },
      { key: 'open', label: 'Start opened', type: 'toggle', default: false },
      colorField,
    ],
    render: function (v) {
      const t = themeOf(v, T.blue);
      const paras = String(v.text || '').split(/\n\s*\n/).filter(function (p) { return p.trim(); });
      if (!paras.length) paras.push('');
      // <details> opens and closes in the browser without any script.
      return (
        '<details' + P.mark('collapsible') + (v.open ? ' open="open"' : '') + ' style="background-color: ' + t.bg +
        '; border: 1px solid ' + t.border + '; border-radius: 4px; margin: 0 0 10px 0;">' +
        '<summary style="padding: 10px 14px; cursor: pointer; font-family: ' + F.serif +
        '; font-size: 17px; line-height: 1.3; color: ' + t.accent + ';">' + esc(v.title) + '</summary>' +
        '<div style="padding: 4px 14px 12px 14px; border-top: 1px solid ' + t.line + ';">' +
        paras.map(function (p, i) {
          return '<p style="margin: ' + (i ? '10px' : '8px') + ' 0 0 0; font-size: 15px; line-height: 1.5; color: ' +
            C.heading + ';">' + P.lines(p.trim()) + '</p>';
        }).join('') +
        '</div></details>'
      );
    },
  });

  define({
    id: 'image',
    name: 'Image',
    group: 'Basic',
    description: 'A picture on its own, with an optional caption under it.',
    fields: [
      { key: 'imageUrl', label: 'Image address (blank shows a placeholder)', type: 'url', default: '' },
      { key: 'alt', label: 'Image description for screen readers', type: 'text', default: '' },
      { key: 'width', label: 'Image width', type: 'choice', default: '100',
        options: [['25', 'Quarter of the page'], ['33', 'Third of the page'], ['50', 'Half of the page'],
          ['75', 'Three quarters of the page'], ['100', 'Full width']] },
      { key: 'align', label: 'Position', type: 'choice', default: 'center',
        options: [['left', 'Left'], ['center', 'Center'], ['right', 'Right']] },
      { key: 'caption', label: 'Caption (blank hides it)', type: 'text', default: '' },
      { key: 'rounded', label: 'Round the corners', type: 'toggle', default: true },
    ],
    render: function (v) {
      const side = v.align === 'left' ? '0 auto 0 0' : v.align === 'right' ? '0 0 0 auto' : '0 auto';
      const radius = v.rounded ? ' border-radius: 4px;' : '';
      const image = String(v.imageUrl || '').trim()
        ? '<img style="display: block; width: 100%; height: auto;' + radius + '" src="' + P.safeUrl(v.imageUrl) +
          '" alt="' + esc(v.alt) + '">'
        : '<span style="display: flex; align-items: center; justify-content: center; height: 160px; ' +
          'background-color: #d9dee3; color: #616161; font-size: 14px; border: 1px solid #e4e4e4;' + radius +
          '">[ Image ]</span>';
      return (
        '<div' + P.mark('image') + ' style="margin: 0 0 16px 0;">' +
        // The image fills this box, and the box sets the width and position.
        '<div style="width: ' + (Number(v.width) || 100) + '%; margin: ' + side + ';">' + image +
        (String(v.caption || '').trim()
          ? '<p style="margin: 6px 0 0 0; font-size: 13px; line-height: 1.4; color: ' + C.muted +
            '; text-align: center;">' + esc(v.caption) + '</p>'
          : '') +
        '</div></div>'
      );
    },
  });

  define({
    id: 'image-text',
    name: 'Image with wrapped text',
    group: 'Basic',
    description: 'A picture on the left or right with a paragraph that flows around it.',
    fields: [
      { key: 'imageUrl', label: 'Image address (blank shows a placeholder)', type: 'url', default: '' },
      { key: 'alt', label: 'Image description for screen readers', type: 'text', default: '' },
      { key: 'side', label: 'Image side', type: 'choice', default: 'left', options: [['left', 'Left'], ['right', 'Right']] },
      { key: 'width', label: 'Image width', type: 'choice', default: '33',
        options: [['25', 'Quarter of the page'], ['33', 'Third of the page'], ['45', 'Almost half']] },
      { key: 'text', label: 'Text (blank line between paragraphs)', type: 'textarea',
        default: '[Text that wraps around the image. Add more paragraphs in the page after inserting.]' },
    ],
    render: function (v) {
      const right = v.side === 'right';
      const box = 'float: ' + (right ? 'right' : 'left') + '; width: ' + (Number(v.width) || 33) +
        '%; max-width: 360px; margin: 4px ' + (right ? '0 10px 18px' : '18px 10px 0') + '; border-radius: 4px;';
      const image = String(v.imageUrl || '').trim()
        ? '<img style="' + box + ' height: auto;" src="' + P.safeUrl(v.imageUrl) + '" alt="' + esc(v.alt) + '">'
        : '<span style="' + box + ' display: flex; align-items: center; justify-content: center; height: 140px; ' +
          'background-color: #d9dee3; color: #616161; font-size: 14px; border: 1px solid #e4e4e4;">[ Image ]</span>';
      const paras = String(v.text || '').split(/\n\s*\n/).filter(function (p) { return p.trim(); });
      if (!paras.length) paras.push('');
      return (
        // overflow: hidden makes this box grow to hold the floated image.
        '<div' + P.mark('image-text') + ' style="overflow: hidden; margin: 0 0 16px 0;">' + image +
        paras.map(function (p) {
          return '<p style="margin: 0 0 12px 0; line-height: 1.5;">' + P.lines(p.trim()) + '</p>';
        }).join('') +
        // Ends the wrapping, so whatever follows starts below the image. It
        // holds a space because the Canvas editor deletes empty elements.
        '<div style="clear: both; height: 0; font-size: 0; line-height: 0;">&nbsp;</div>' +
        '</div>'
      );
    },
  });

  define({
    id: 'steps',
    name: 'Numbered steps',
    group: 'Basic',
    description: 'Directions as a vertical list of numbered steps.',
    fields: [
      { key: 'steps', label: 'Steps', type: 'list', itemLabel: 'Step', min: 1, max: 8,
        itemFields: [
          { key: 'title', label: 'Step title', type: 'text' },
          { key: 'text', label: 'Details (optional)', type: 'textarea' },
        ],
        itemDefault: { title: '[Step title]', text: '[What to do in this step]' },
        default: [
          { title: '[Step title]', text: '[What to do in this step]' },
          { title: '[Step title]', text: '[What to do in this step]' },
          { title: '[Step title]', text: '[What to do in this step]' },
        ] },
      colorField,
    ],
    render: function (v) {
      const t = themeOf(v, T.blue);
      const last = v.steps.length - 1;
      return (
        '<div' + P.mark('steps') + ' style="margin: 0 0 16px 0;">' +
        v.steps.map(function (st, i) {
          return (
            '<div style="display: flex; align-items: flex-start; gap: 12px; padding: 10px 0;' +
            (i === last ? '' : ' border-bottom: 1px solid ' + t.line + ';') + '">' +
            P.iconBadge(String(i + 1), t, { size: 28, fontSize: 15, radius: 4 }) +
            '<div style="flex: 1 1 0%; min-width: 0;">' +
            '<p style="margin: 3px 0 0 0; font-size: 15px; line-height: 1.5; color: ' + C.heading + ';">' +
            '<strong>' + esc(st.title) + '</strong>' +
            (String(st.text || '').trim() ? '<br>' + P.lines(st.text) : '') + '</p>' +
            '</div></div>'
          );
        }).join('') +
        '</div>'
      );
    },
  });

  define({
    id: 'todo',
    name: 'To-do checklist',
    group: 'Basic',
    description: 'A box listing tasks, each with an empty check box. Students cannot tick the boxes.',
    fields: [
      { key: 'heading', label: 'Heading', type: 'text', default: 'To Do' },
      { key: 'items', label: 'Tasks', type: 'list', itemLabel: 'Task', min: 1, max: 8,
        itemFields: [{ key: 'text', label: 'Task', type: 'text' }],
        itemDefault: { text: '[Task]' },
        default: [{ text: '[Task]' }, { text: '[Task]' }, { text: '[Task]' }] },
      iconField('✓'),
      { key: 'theme', label: 'Color', type: 'swatch', default: 'tan', options: PALETTE.concat('plain') },
    ],
    render: function (v) {
      const t = themeOf(v, T.tan);
      return (
        '<section' + P.mark('todo') + ' style="' +
        (t.hollow
          ? 'padding: 0;'
          : 'background-color: ' + t.bg + '; border: 1px solid ' + t.border + '; border-radius: 4px; padding: 16px;') +
        ' margin: 0 0 16px 0;">' +
        cardHeading(v, t) +
        '<ul style="margin: 0; padding: 0; list-style-type: none; font-size: 15px; line-height: 1.5; color: ' +
        C.heading + ';">' +
        v.items.map(function (i) {
          return (
            '<li style="display: flex; align-items: flex-start; gap: 10px; margin: 0; padding: 4px 0;">' +
            // The Canvas editor deletes empty spans, so the box holds a non-breaking space.
            '<span style="display: inline-block; flex-shrink: 0; width: 14px; height: 14px; margin-top: 3px; ' +
            'border: 2px solid ' + t.accent + '; border-radius: 3px; background-color: #ffffff; font-size: 1px; line-height: 1;" aria-hidden="true">&nbsp;</span>' +
            '<span>' + esc(i.text) + '</span></li>'
          );
        }).join('') +
        '</ul></section>'
      );
    },
  });

  define({
    id: 'credits',
    name: 'Citations & credits',
    group: 'Basic',
    description: 'Small grey text at the bottom of a page for sources, image credits and AI use.',
    fields: [
      { key: 'text', label: 'Text (one credit per line)', type: 'textarea',
        default: '[Sources, image credits and AI use for this page]' },
    ],
    render: function (v) {
      return (
        '<div' + P.mark('credits') + ' style="margin: 28px 0 0 0; padding-top: 10px; border-top: 1px solid #e4e4e4;">' +
        '<p style="margin: 0; font-size: 12px; line-height: 1.5; color: ' + C.muted + ';">' + P.lines(v.text) + '</p>' +
        '</div>'
      );
    },
  });

  /* ---------- Homepage ---------- */

  define({
    id: 'banner',
    name: 'Course banner',
    group: 'Homepage',
    fields: [
      { key: 'imageUrl', label: 'Banner image address (blank shows a placeholder)', type: 'url', default: '' },
      { key: 'alt', label: 'Image description for screen readers', type: 'text', default: '' },
    ],
    render: function (v) {
      const inner = String(v.imageUrl || '').trim()
        ? '<img style="display: block; width: 100%; height: auto;" src="' + P.safeUrl(v.imageUrl) +
          '" alt="' + esc(v.alt) + '">'
        : '<div style="height: 110px; background-color: #d9dee3; display: flex; align-items: center; ' +
          'justify-content: center; color: #616161; font-size: 16px; border: 1px solid #e4e4e4;">' +
          '[ Course Header Graphic / Banner Image ]</div>';
      return '<section' + P.mark('banner') + ' style="margin-bottom: 18px;">' + inner + '</section>';
    },
  });

  define({
    id: 'resources-card',
    name: 'Class Resources',
    group: 'Homepage',
    fields: [
      { key: 'heading', label: 'Heading', type: 'text', default: 'Class Resources' },
      { key: 'links', label: 'Links', type: 'list', itemLabel: 'Link', min: 1, max: 6,
        itemFields: [
          { key: 'text', label: 'Link text', type: 'text' },
          { key: 'url', label: 'Address', type: 'url' },
        ],
        itemDefault: { text: '[Resource name]', url: '' },
        default: [
          { text: 'Course Syllabus', url: '{course}/assignments/syllabus' },
          { text: '[External resource 1]', url: '' },
          { text: '[External resource 2]', url: '' },
        ] },
      { key: 'showButton', label: 'Show the button', type: 'toggle', default: true },
      { key: 'buttonText', label: 'Button text', type: 'text', default: 'Resources and Previous Units →' },
      { key: 'buttonUrl', label: 'Button address', type: 'url', default: '{course}/modules' },
    ],
    render: function (v, ctx) {
      const t = T.green;
      const items = v.links
        .map(function (l) {
          return '<li><a style="color: ' + t.link + '; text-decoration: underline;" href="' +
            P.resolveUrl(l.url, ctx) + '">' + esc(l.text) + '</a></li>';
        })
        .join('');
      return (
        '<section' + P.mark('resources-card') + ' style="flex: 1 1 auto; background-color: ' + t.bg +
        '; padding: 16px; border-radius: 4px; display: flex; flex-direction: column; ' +
        'justify-content: space-between; border: 1px solid ' + t.border + ';">' +
        '<div>' +
        P.iconHeading({ badge: P.iconBadge('★', t), tag: 'h2', size: 18, text: v.heading }) +
        '<ul style="margin: 0 0 14px 0; padding-left: 18px; font-size: 14px; line-height: 1.7; color: ' +
        t.link + ';">' + items + '</ul>' +
        '</div>' +
        (v.showButton
          ? P.button({ theme: t, text: v.buttonText, href: P.resolveUrl(v.buttonUrl, ctx) })
          : '') +
        '</section>'
      );
    },
  });

  function initials(name) {
    const words = String(name || '').replace(/[^A-Za-z\s]/g, ' ').trim().split(/\s+/);
    if (!words[0] || /^\s*\[/.test(name)) return '?';
    return (words[0][0] + (words.length > 1 ? words[words.length - 1][0] : '')).toUpperCase();
  }

  define({
    id: 'contact-card',
    name: 'Contact & Help',
    group: 'Homepage',
    fields: [
      { key: 'heading', label: 'Heading', type: 'text', default: 'Contact & Help' },
      { key: 'teachers', label: 'Teachers', type: 'list', itemLabel: 'Teacher', min: 1, max: 3,
        itemFields: [
          { key: 'name', label: 'Name', type: 'text' },
          { key: 'email', label: 'Email', type: 'text' },
          { key: 'photo', label: 'Photo address (blank shows initials)', type: 'url' },
          { key: 'hours', label: 'Office hours', type: 'text' },
          { key: 'location', label: 'Location', type: 'text' },
        ],
        itemDefault: { name: '[Teacher Name]', email: '[email@blakeschool.org]', photo: '',
          hours: '[Days & Times]', location: '[Location]' },
        default: [
          { name: '[Teacher Name]', email: '[email@blakeschool.org]', photo: '',
            hours: '[Days & Times]', location: '[Location]' },
        ] },
      { key: 'showSupport', label: 'Show the technical support row', type: 'toggle', default: true },
      { key: 'supportLabel', label: 'Support label', type: 'text', default: 'Technical Support' },
      { key: 'supportText', label: 'Support button text', type: 'text', default: 'ISS Support →' },
      { key: 'supportEmail', label: 'Support email', type: 'text', default: 'support@blakeschool.org' },
    ],
    render: function (v) {
      const t = T.tan;
      // Each teacher is a row of two blocks (who, office hours). The blocks sit
      // side by side when there is room and stack when the card is narrow.
      const rows = v.teachers
        .map(function (p) {
          const photoBox =
            'width: 56px; height: 56px; flex-shrink: 0; border-radius: 4px; border: 1px solid ' + t.border + ';';
          const photo = String(p.photo || '').trim()
            ? '<img style="' + photoBox + '" src="' + P.safeUrl(p.photo) + '" alt="Photo of ' +
              esc(p.name) + '" width="56" height="56" loading="lazy">'
            : '<span style="' + photoBox + ' display: inline-flex; align-items: center; ' +
              'justify-content: center; background-color: ' + t.soft + '; color: ' + t.link +
              '; font-family: ' + F.serif + '; font-size: 18px;" aria-hidden="true">' +
              esc(initials(p.name)) + '</span>';
          const mail = /@/.test(p.email) && !/^\s*\[/.test(p.email)
            ? 'mailto:' + esc(String(p.email).trim())
            : '#';
          return (
            '<div style="display: flex; flex-wrap: wrap; align-items: center; gap: 8px 14px; ' +
            'padding: 10px 0; border-top: 1px solid ' + t.line + ';">' +
            '<div style="display: flex; align-items: center; gap: 10px; flex: 1 1 190px; min-width: 0;">' +
            photo +
            '<div style="min-width: 0; word-wrap: break-word; overflow-wrap: anywhere;">' +
            '<strong style="color: ' + C.heading + ';">' + esc(p.name) + '</strong><br>' +
            '<a style="color: ' + t.link + '; text-decoration: underline;" href="' + mail + '">' +
            esc(p.email) + '</a></div></div>' +
            '<div style="flex: 1 1 110px; min-width: 0;"><strong style="color: ' + C.heading +
            ';">Office Hours</strong><br>' + esc(p.hours) + '<br>' + esc(p.location) + '</div>' +
            '</div>'
          );
        })
        .join('');
      const support = v.showSupport
        ? '<div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; ' +
          'gap: 8px 10px; padding-top: 10px; border-top: 1px solid ' + t.line + ';">' +
          '<span style="font-size: 13px; color: ' + C.heading + ';"><strong>' + esc(v.supportLabel) +
          '</strong></span> ' +
          P.button({ theme: t, variant: 'soft', size: 'small', text: v.supportText,
            href: 'mailto:' + esc(String(v.supportEmail).trim()), style: 'white-space: nowrap;' }) +
          '</div>'
        : '';
      return (
        '<section' + P.mark('contact-card') + ' style="flex: 1 1 auto; background-color: ' + t.bg +
        '; padding: 16px; border-radius: 4px; display: flex; flex-direction: column; ' +
        'justify-content: space-between; border: 1px solid ' + t.border + ';">' +
        '<div>' +
        P.iconHeading({ badge: P.iconBadge('?', t), tag: 'h2', size: 18, text: v.heading }) +
        '<div style="font-size: 12.5px; line-height: 1.35; color: ' + C.body + ';">' + rows + '</div>' +
        '</div>' + support +
        '</section>'
      );
    },
  });

  const WEEK_COLUMNS = {
    four: [['Day', 12], ['In Class Topic / Activity', 38], ['Homework Assigned', 25], ['Due Today', 25]],
    three: [['Day', 12], ['In Class Topic / Activity', 53], ['Homework Assigned', 35]],
  };
  const WEEK_PLACEHOLDERS = [
    '[Topic or link to resource/activity]',
    '[Homework assigned/Due date]',
    '[Items due today]',
  ];
  const weekColumnsField = {
    key: 'columns', label: 'Table columns', type: 'choice', default: 'four',
    options: [['four', 'Day, In Class, Homework, Due Today'], ['three', 'Day, In Class, Homework']],
  };
  const daysOptions = [['1', '1 day'], ['2', '2 days'], ['3', '3 days']];

  function weekHtml(w, columnsKey) {
    const t = T.blue;
    const cols = WEEK_COLUMNS[columnsKey] || WEEK_COLUMNS.four;
    const cell = 'padding: 10px 12px; border: 1px solid ' + t.border + ';';
    const head = cols
      .map(function (c) {
        return '<th style="' + cell + ' width: ' + c[1] + '%;" scope="col">' + c[0] + '</th>';
      })
      .join('');
    let body = '';
    const days = Math.min(3, Math.max(1, Number(w.days) || 3));
    for (let d = 1; d <= days; d++) {
      body += '<tr' + (d % 2 === 0 ? ' style="background-color: ' + t.stripe + ';"' : '') + '>' +
        '<td style="' + cell + ' color: ' + t.accent + ';">Day ' + d + '</td>';
      for (let c = 1; c < cols.length; c++) {
        body += '<td style="' + cell + '">' + WEEK_PLACEHOLDERS[c - 1] + '</td>';
      }
      body += '</tr>';
    }
    return (
      '<div' + P.mark('week') + '>' +
      '<h4 style="margin: 0 0 8px 0; font-family: ' + F.serif + '; font-size: 17px; color: ' +
      C.heading + ';">Week ' + esc(w.number) + ': ' + esc(w.dates) + '</h4>' +
      // On a screen narrower than the table can shrink to, this wrapper scrolls
      // sideways so the table does not spill outside the page.
      '<div style="overflow-x: auto; margin-bottom: 14px;">' +
      '<table style="width: 100%; border-collapse: collapse; background-color: #ffffff; ' +
      'font-size: 14px; line-height: 1.45; color: ' + C.cell + ';">' +
      '<thead><tr style="background-color: ' + t.accent + '; color: ' + C.onAccent +
      '; text-align: left;">' + head + '</tr></thead>' +
      '<tbody>' + body + '</tbody></table></div>' +
      '</div>'
    );
  }

  define({
    id: 'week',
    name: 'Week schedule',
    group: 'Homepage',
    description: 'One week heading and table. Insert a new week above the previous one.',
    fields: [
      { key: 'number', label: 'Week number', type: 'text', default: '[#]' },
      { key: 'dates', label: 'Date range', type: 'text', default: '[Date Range]' },
      { key: 'days', label: 'Class days this week', type: 'choice', default: '3', options: daysOptions },
      weekColumnsField,
    ],
    render: function (v) {
      return weekHtml(v, v.columns);
    },
  });

  define({
    id: 'current-unit',
    name: 'Current Unit',
    group: 'Homepage',
    fields: [
      { key: 'heading', label: 'Heading', type: 'text', default: 'Current Unit' },
      { key: 'unitTitle', label: 'Unit title', type: 'text', default: '[Unit Title / Topic Name]' },
      { key: 'overview', label: 'Unit overview', type: 'textarea',
        default: '[Brief unit overview, Essential Question, or unit learning goals.]' },
      weekColumnsField,
      { key: 'weeks', label: 'Weeks (most recent first)', type: 'list', itemLabel: 'Week', min: 1, max: 8,
        itemFields: [
          { key: 'number', label: 'Week number', type: 'text' },
          { key: 'dates', label: 'Date range', type: 'text' },
          { key: 'days', label: 'Class days', type: 'choice', options: daysOptions },
        ],
        itemDefault: { number: '[#]', dates: '[Date Range]', days: '3' },
        default: [{ number: '[#]', dates: '[Date Range]', days: '3' }] },
      { key: 'showButton', label: 'Show the button', type: 'toggle', default: true },
      { key: 'buttonText', label: 'Button text', type: 'text', default: 'Resources and Previous Units →' },
      { key: 'buttonUrl', label: 'Button address', type: 'url', default: '{course}/modules' },
    ],
    render: function (v, ctx) {
      const t = T.blue;
      const href = P.resolveUrl(v.buttonUrl, ctx);
      const weeks = v.weeks
        .map(function (w) {
          return weekHtml(w, v.columns);
        })
        .join('');
      return (
        '<section' + P.mark('current-unit') + ' style="background-color: ' + t.bg +
        '; padding: 20px; border-radius: 4px; border: 1px solid ' + t.border + ';">' +
        P.iconHeading({
          badge: P.iconBadge('▶', t, { size: 30, fontSize: 16 }),
          tag: 'h2', size: 26, text: v.heading, gap: 12, marginBottom: 12,
        }) +
        '<h3 style="margin: 0 0 8px 0; font-family: ' + F.serif + '; font-size: 19px; line-height: 1.4; ' +
        'color: ' + t.accent + ';"><strong>' + esc(v.unitTitle) + '</strong></h3>' +
        '<p style="margin: 0 0 14px 0; font-size: 15px; line-height: 1.5; color: ' + C.body + ';">' +
        P.lines(v.overview) + '</p>' +
        '<div class="bk-weeks" data-bk-container="weeks" style="margin-bottom: 6px;">' + weeks + '</div>' +
        (v.showButton
          ? P.button({ theme: t, text: v.buttonText, href: href,
              style: 'padding: 12px 16px; font-size: 15px;' })
          : '') +
        '</section>'
      );
    },
  });

  /* ---------- Assignment ---------- */

  const ICONS = [
    ['icon-edit', 'Pencil (written work)'],
    ['icon-stats', 'Chart (data)'],
    ['icon-audio', 'Speaker (audio)'],
    ['icon-video', 'Video'],
    ['icon-document', 'Document (reading)'],
    ['icon-discussion', 'Speech bubbles (discussion)'],
    ['icon-quiz', 'Quiz'],
    ['icon-group', 'People (group work)'],
    ['icon-link', 'Link'],
    ['icon-calendar-month', 'Calendar'],
    ['', 'No icon'],
  ];

  define({
    id: 'assignment-header',
    name: 'Assignment header',
    group: 'Assignment',
    fields: [
      { key: 'icon', label: 'Icon', type: 'choice', default: 'icon-edit', options: ICONS },
      { key: 'title', label: 'Title', type: 'text', default: '[TITLE]' },
      { key: 'showDue', label: 'Show the due date line', type: 'toggle', default: true },
      { key: 'due', label: 'Due date line (shown on the right)', type: 'text', default: 'Due: [Month Day, time]' },
    ],
    render: function (v) {
      const t = T.blue;
      const icon = v.icon === '' ? '' : /^icon-[a-z-]+$/.test(v.icon) ? v.icon : 'icon-edit';
      return (
        // The margins are set here so the space under the rule does not depend
        // on the editor's default spacing for <hr>.
        '<div' + P.mark('assignment-header') + ' style="margin: 0 0 16px 0;">' +
        '<div style="display: flex; flex-wrap: wrap; gap: 10px; justify-content: space-between; ' +
        'align-items: center; margin-bottom: 4px;">' +
        P.iconHeading({
          badge: icon
            ? P.iconBadge('<i class="' + icon + '" style="color: #ffffff;"> </i>', t, { size: 30, radius: 4 })
            : '',
          tag: 'h2', size: 22, text: v.title, marginBottom: 0,
        }) +
        (v.showDue !== false && String(v.due || '').trim()
          ? '<p style="margin: 0; font-family: ' + F.serif + '; font-size: 16px; color: ' + t.accent +
            '; white-space: nowrap;">' + esc(v.due) + '</p>'
          : '') +
        '</div><hr style="margin: 8px 0 0 0;">' +
        '</div>'
      );
    },
  });

  define({
    id: 'overview',
    name: 'Overview text',
    group: 'Assignment',
    fields: [
      { key: 'showLabel', label: 'Start with a bold "Overview:" label', type: 'toggle', default: true },
      { key: 'text', label: 'Text (leave a blank line between paragraphs)', type: 'textarea',
        default: "[What's the big picture?]" },
    ],
    render: function (v) {
      const paras = String(v.text || '').split(/\n\s*\n/).filter(function (p) {
        return p.trim();
      });
      if (!paras.length) paras.push('');
      return (
        '<div' + P.mark('overview') + '>' +
        paras
          .map(function (p, i) {
            return '<p style="margin: 6px 0 20px; font-size: 15px; line-height: 1.5; color: ' + C.body +
              ';">' + (i === 0 && v.showLabel ? '<strong>Overview:</strong> ' : '') +
              P.lines(p.trim()) + '</p>';
          })
          .join('') +
        '</div>'
      );
    },
  });

  define({
    id: 'action-cards',
    name: 'Action cards',
    group: 'Assignment',
    description: '1 to 3 cards, each with directions and an optional button.',
    fields: [
      { key: 'style', label: 'Card heading', type: 'choice', default: 'titled',
        options: [['titled', 'Centered title'], ['numbered', 'Numbered step'], ['none', 'No heading']] },
      { key: 'cards', label: 'Cards', type: 'list', itemLabel: 'Card', min: 1, max: 3,
        itemFields: [
          { key: 'title', label: 'Heading', type: 'text' },
          { key: 'directions', label: 'Directions', type: 'textarea' },
          { key: 'buttonText', label: 'Button text (blank hides the button)', type: 'text' },
          { key: 'buttonUrl', label: 'Button address', type: 'url' },
        ],
        itemDefault: { title: '[Card title]', directions: '[Directions for this step or resource]',
          buttonText: 'Open the link →', buttonUrl: '' },
        default: [
          { title: '[Card title]', directions: '[Directions for the link or external assignment, if there are any]',
            buttonText: 'Open the link →', buttonUrl: '' },
        ] },
    ],
    render: function (v, ctx) {
      const t = T.blue;
      const text = 'margin: 0; font-size: 15px; line-height: 1.5; color: ' + C.heading + ';';
      const cards = v.cards.map(function (c, i) {
        let top = '';
        if (v.style === 'numbered') {
          top = '<p style="' + text + '"><strong>' + (i + 1) + '. ' + esc(c.title) + '</strong><br>' +
            P.lines(c.directions) + '</p>';
        } else {
          if (v.style === 'titled') {
            top = '<p style="' + text + ' text-align: center;"><strong>' + esc(c.title) + '</strong></p>';
          }
          top += '<p style="' + text + '">' + P.lines(c.directions) + '</p>';
        }
        return (
          '<div data-bk="action-card" style="flex: 1 1 auto; background-color: ' + t.bg +
          '; border-radius: 12px; padding: 18px; display: flex; flex-direction: column; gap: 10px; ' +
          'border: 1px solid ' + t.border + ';">' + top +
          (String(c.buttonText || '').trim()
            ? P.button({ theme: t, size: 'large', text: c.buttonText, href: P.resolveUrl(c.buttonUrl, ctx) })
            : '') +
          '</div>'
        );
      });
      return '<div' + P.mark('action-cards') + '>' + P.columns(cards, { minWidth: 220 }) + '</div>';
    },
  });

  /* ---------- Page templates ---------- */

  // A template lists the components it uses and how to arrange their HTML.
  const templates = {
    homepage: {
      id: 'homepage',
      name: 'Course homepage',
      parts: ['banner', 'resources-card', 'contact-card', 'current-unit'],
      compose: function (html) {
        return (
          '<div class="bk-page" data-bk-page="homepage" style="max-width: 1100px; margin: 0 auto; padding: 16px 16px 48px 16px;">' +
          html.banner +
          P.columns([html['resources-card'], html['contact-card']], { minWidth: 260, marginBottom: 16 }) +
          html['current-unit'] +
          '</div>'
        );
      },
    },
    assignment: {
      id: 'assignment',
      name: 'Assignment',
      parts: ['assignment-header', 'overview', 'action-cards'],
      compose: function (html) {
        return (
          '<div class="bk-page" data-bk-page="assignment" style="font-family: ' + F.sans + '; color: ' + C.heading + ';">' +
          html['assignment-header'] + html.overview + html['action-cards'] +
          '</div>'
        );
      },
    },
  };

  // A part can also be an object, which lets one template use the same
  // component more than once: { key, component, title, overrides }.
  templates.daily = {
    id: 'daily',
    name: 'Daily overview',
    parts: [
      { key: 'daily-header', component: 'assignment-header', title: 'Lesson header',
        overrides: { icon: '', title: '[Lesson title]', due: '[Day, date]' } },
      'learning-targets',
      { key: 'agenda-start', component: 'agenda-section', title: 'Agenda: Getting Started',
        overrides: { heading: 'Getting Started', theme: 'green' } },
      { key: 'agenda-plan', component: 'agenda-section', title: "Agenda: Today's Plan",
        overrides: { heading: "Today's Plan", theme: 'blue' } },
      { key: 'agenda-close', component: 'agenda-section', title: 'Agenda: Closing / Next Time',
        overrides: { heading: 'Closing / Next Time', theme: 'tan',
          rows: [{ label: '[Homework]', details: '[What is due next class]' }] } },
    ],
    compose: function (html) {
      return (
        '<div class="bk-page" data-bk-page="daily" style="font-family: ' + F.sans + '; color: ' + C.heading + ';">' +
        html['daily-header'] + html['learning-targets'] + html['agenda-start'] + html['agenda-plan'] +
        html['agenda-close'] +
        '</div>'
      );
    },
  };

  /* ---------- Public functions ---------- */

  function clone(x) {
    return JSON.parse(JSON.stringify(x));
  }

  BK.components = components;
  BK.templates = templates;

  // The starting field values for a component.
  BK.defaults = function (id) {
    const out = {};
    components[id].fields.forEach(function (f) {
      out[f.key] = clone(f.default);
    });
    return out;
  };

  // The parts of a template in one shape: { key, component, title, overrides }.
  BK.templateParts = function (id) {
    return templates[id].parts.map(function (p) {
      return typeof p === 'string' ? { key: p, component: p, title: null, overrides: null } : p;
    });
  };

  // Starting values for one part of a template.
  BK.partDefaults = function (part) {
    return Object.assign(BK.defaults(part.component), clone(part.overrides || {}));
  };

  // Starting values for every component, plus every template part that has
  // its own key. The panel and the preview page keep form values in this shape.
  BK.allDefaults = function () {
    const out = {};
    Object.keys(components).forEach(function (id) { out[id] = BK.defaults(id); });
    Object.keys(templates).forEach(function (id) {
      BK.templateParts(id).forEach(function (part) {
        if (part.key !== part.component) out[part.key] = BK.partDefaults(part);
      });
    });
    return out;
  };

  // The form values are stored on the component's outer tag as data-bk-v, so
  // the panel can reopen the form for a component already in the page.
  // Students do not see the attribute. A single agenda activity stores none:
  // its section holds the values for all of its activities.
  BK.render = function (id, values, ctx, children) {
    const v = values || BK.defaults(id);
    const html = components[id].render(v, ctx || BK.defaultContext, children);
    if (id === 'agenda-row') return html;
    return html.replace(/^<([a-z0-9]+)((?:\s[^>]*)?)>/i, function (m, tag, rest) {
      return '<' + tag + rest + (/data-bk="/.test(rest) ? '' : ' data-bk="' + id + '"') +
        ' data-bk-v="' + esc(JSON.stringify(v)) + '">';
    });
  };

  // valuesById maps each component id in the template to its field values.
  BK.renderTemplate = function (id, valuesById, ctx) {
    const tpl = templates[id];
    const html = {};
    BK.templateParts(id).forEach(function (part) {
      html[part.key] = BK.render(part.component,
        (valuesById && valuesById[part.key]) || BK.partDefaults(part), ctx);
    });
    return tpl.compose(html);
  };

  BK.defaultContext = { origin: 'https://blake.instructure.com', courseId: '' };
})(typeof window !== 'undefined' ? window : globalThis);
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
/*
 * Blake Canvas Components: side panel.
 *
 * Runs on a Canvas page. When the page has a rich content editor, this code
 * shows a round icon near the top right. The icon shows or hides a panel
 * where a teacher picks a component, fills in its form and inserts the HTML
 * at the cursor. Undo and Redo call the editor's own undo history, so they
 * also undo and redo the teacher's typing.
 */
(function (root) {
  const BK = root.BK;
  if (!root.document || !BK || !BK.form) return;
  if (root.__bkPanelLoaded) return;
  root.__bkPanelLoaded = true;

  const doc = root.document;
  const el = BK.form.el;
  // Tampermonkey can run this script in a separate JavaScript environment
  // from the page. In that case `unsafeWindow` is the page's own window,
  // which is where Canvas keeps its editor object (tinymce).
  const page = typeof unsafeWindow !== 'undefined' ? unsafeWindow : root;
  if (root.console) root.console.info('Blake Canvas Components ' + BK.version + ' loaded');
  const WIDTH = 340;
  const EASE = '.24s cubic-bezier(.2, .8, .2, 1)';
  const OUTLINE_STYLE_ID = 'bk-outline-style';
  // Added to the editor's document only. Canvas does not save it.
  // It outlines each component and shows its name in a small tag at the top
  // right, so a teacher can tell which component a part of the page belongs to.
  const OUTLINE_CSS = (function () {
    // Agenda activities are left out: a tag on every row would crowd the section.
    const ids = Object.keys(BK.components).filter(function (id) { return id !== 'agenda-row'; });
    const all = ids.map(function (id) { return '.bk-' + id; });
    let css =
      '.bk-columns, .bk-weeks, [data-bk-container] { outline: 1px dashed #8a6d00; outline-offset: 3px; }' +
      '.bk-col, [data-bk-slot] { outline: 1px dotted #9aa0a6; outline-offset: 1px; min-height: 24px; }' +
      all.join(', ') + ' { position: relative; outline: 1px dashed rgba(23, 87, 136, .5); outline-offset: 2px; }' +
      all.map(function (c) { return c + '::before'; }).join(', ') +
      ' { position: absolute; top: -17px; right: 0; z-index: 2; padding: 0 6px; background: #175788; color: #fff; ' +
      'font: 10px/15px -apple-system, BlinkMacSystemFont, sans-serif; letter-spacing: 0; border-radius: 3px; ' +
      'white-space: nowrap; pointer-events: none; }';
    ids.forEach(function (id) {
      css += '.bk-' + id + '::before { content: "' + BK.components[id].name.replace(/"/g, '') + '"; }';
    });
    return css;
  })();

  const PANEL_CSS = [
    ':host { all: initial; }',
    '* { box-sizing: border-box; }',
    '.launch { position: fixed; top: 66px; right: 12px; z-index: 9998; width: 40px; height: 40px; display: flex; ' +
      'align-items: center; justify-content: center; background: #175788; color: #fff; border: 2px solid #fff; ' +
      'border-radius: 50%; box-shadow: 0 1px 5px rgba(0,0,0,.35); cursor: pointer; padding: 0; ' +
      'transition: right ' + EASE + ', background-color .15s, color .15s; }',
    '.launch:hover { transform: scale(1.06); }',
    '.launch.open { right: ' + (WIDTH + 12) + 'px; background: #fff; color: #175788; border-color: #175788; }',
    // The panel slides in from the right edge. While closed it is moved off
    // screen and made invisible, so keyboard focus cannot reach it.
    '.panel { position: fixed; top: 0; right: 0; bottom: 0; width: ' + WIDTH + 'px; z-index: 9999; display: flex; ' +
      'flex-direction: column; overflow: hidden; background: #fafbfc; border-left: 1px solid #b8bec6; color: #222; ' +
      "font: 14px/1.4 -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; box-shadow: -2px 0 8px rgba(0,0,0,.12); " +
      'transform: translateX(105%); visibility: hidden; transition: transform ' + EASE + ', visibility 0s linear .24s; }',
    '.panel.open { transform: none; visibility: visible; transition: transform ' + EASE + '; }',
    // A new view slides in from the right; going back slides in from the left.
    '@keyframes bk-fwd { from { opacity: 0; transform: translateX(28px); } }',
    '@keyframes bk-back { from { opacity: 0; transform: translateX(-28px); } }',
    '.body.slide-fwd { animation: bk-fwd .2s ease-out; }',
    '.body.slide-back { animation: bk-back .2s ease-out; }',
    '@media (prefers-reduced-motion: reduce) { .panel, .panel.open, .launch { transition: none; } ' +
      '.body.slide-fwd, .body.slide-back { animation: none; } }',
    '[hidden] { display: none !important; }',
    '.head { display: flex; align-items: center; padding: 10px 12px; background: #175788; color: #fff; }',
    '.head strong { margin-right: auto; font-size: 15px; }',
    '.head button { background: none; border: 1px solid rgba(255,255,255,.6); border-radius: 4px; color: #fff; ' +
      'font: inherit; font-size: 12px; cursor: pointer; padding: 3px 8px; margin-left: 6px; }',
    '.choice { display: flex; gap: 8px; align-items: flex-start; margin-bottom: 8px; font-size: 13px; }',
    '.choice input { margin-top: 3px; }',
    '.tools { display: flex; align-items: center; gap: 8px; padding: 8px 12px; background: #fff; border-bottom: 1px solid #d5d8dc; }',
    '.tools label { margin-left: auto; display: flex; align-items: center; gap: 5px; font-size: 12px; }',
    '.acts { display: flex; align-items: center; gap: 6px; padding: 6px 12px; background: #fff; border-bottom: 1px solid #d5d8dc; font-size: 12px; color: #444; }',
    '.acts .who { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }',
    '.acts .who strong { color: #222; }',
    '.acts button { width: 28px; height: 26px; padding: 0; display: inline-flex; align-items: center; justify-content: center; font-size: 14px; }',
    '.acts button.danger { color: #a12622; }',
    '.note { margin: 0 0 8px; padding: 8px 10px; background: #eef4fa; border-left: 3px solid #175788; font-size: 12px; line-height: 1.4; color: #222; }',
    '.note.warn { background: #fbf1ef; border-left-color: #a12622; }',
    '.pick { margin-top: 4px; }',
    '.tabs { display: flex; flex-wrap: wrap; gap: 4px; margin-bottom: 8px; }',
    '.tabs button[aria-pressed=true] { background: #175788; border-color: #175788; color: #fff; }',
    '.pick-item { display: flex; align-items: center; gap: 8px; width: 100%; padding: 7px 8px; margin-bottom: 4px; text-align: left; font: inherit; font-size: 13px; background: #fff; border: 1px solid #d5d8dc; border-radius: 5px; color: #222; cursor: pointer; overflow-wrap: anywhere; }',
    '.pick-item:hover, .pick-item:focus-visible { border-color: #175788; background: #f6f9fc; }',
    '.pick-item img { width: 44px; height: 44px; object-fit: cover; flex-shrink: 0; border-radius: 3px; background: #eceef1; }',
    '.pick-item small { display: block; font-size: 11px; color: #7a5b2f; }',
    '.mine { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; }',
    '.status { min-height: 18px; padding: 6px 12px 0; font-size: 12px; color: #2c5c2b; }',
    '.status.warn { color: #a12622; }',
    '.body { flex: 1; overflow-y: auto; padding: 10px 12px 16px; }',
    '.foot { padding: 10px 12px; background: #fff; border-top: 1px solid #d5d8dc; }',
    '.insert { width: 100%; padding: 10px; background: #175788; color: #fff; border: 0; border-radius: 6px; font: inherit; font-weight: 600; cursor: pointer; }',
    '.search { width: 100%; padding: 7px 10px; margin-bottom: 4px; font: inherit; border: 1px solid #b8bec6; ' +
      'border-radius: 6px; background: #fff; color: #222; }',
    '.group { font-size: 11px; text-transform: uppercase; letter-spacing: .05em; color: #6b7280; margin: 14px 0 6px; }',
    '.tiles { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }',
    // A tile has two buttons: the wide one opens the form, the narrow "+"
    // inserts the component straight away with its starting content.
    '.tile { display: flex; min-width: 0; background: #fff; border: 1px solid #cfd4da; border-radius: 6px; overflow: hidden; ' +
      'transition: border-color .12s, box-shadow .12s, transform .12s; }',
    '.tile.wide { grid-column: 1 / -1; }',
    '.tile:hover, .tile:focus-within { border-color: #175788; box-shadow: 0 1px 4px rgba(23,87,136,.25); transform: translateY(-1px); }',
    '.tile-main { flex: 1 1 0%; min-width: 0; display: flex; align-items: center; gap: 8px; min-height: 46px; ' +
      'padding: 6px 4px 6px 8px; text-align: left; background: none; border: 0; font: inherit; font-size: 13px; ' +
      'line-height: 1.2; color: #222; cursor: pointer; }',
    '.tile-quick { flex: 0 0 26px; padding: 0; border: 0; border-left: 1px solid #e3e6ea; background: #f4f6f8; ' +
      'color: #175788; font: inherit; font-size: 17px; font-weight: 600; cursor: pointer; }',
    '.tile-quick:hover, .tile-quick:focus-visible { background: #175788; color: #fff; }',
    '.tile .ico { display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 28px; ' +
      'flex-shrink: 0; border-radius: 4px; color: #fff; font-size: 14px; }',
    '.tile small { display: block; color: #555; font-size: 11.5px; margin-top: 1px; }',
    '.empty { color: #555; font-size: 13px; margin: 14px 0; }',
    '.nav { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 6px 12px; ' +
      'background: #eef3f8; border-bottom: 1px solid #d5d8dc; }',
    '.nav .quick { padding: 5px 12px; background: #175788; color: #fff; border: 0; border-radius: 5px; font: inherit; ' +
      'font-size: 13px; font-weight: 600; cursor: pointer; }',
    '.back { background: none; border: 0; padding: 0; color: #175788; font: inherit; font-weight: 600; cursor: pointer; }',
    'h2 { font-size: 15px; margin: 0 0 4px; }',
    'h3 { font-size: 13px; margin: 18px 0 8px; padding-top: 12px; border-top: 1px solid #d5d8dc; }',
    '.desc { margin: 0 0 12px; color: #555; font-size: 13px; }',
    '.field { margin-bottom: 10px; }',
    '.field > label { display: block; font-size: 12px; color: #444; margin-bottom: 3px; }',
    '.field input[type=text], .field textarea, .field select { width: 100%; padding: 6px 8px; font: inherit; ' +
      'border: 1px solid #b8bec6; border-radius: 4px; background: #fff; color: #222; }',
    '.field textarea { min-height: 70px; resize: vertical; }',
    '.field.toggle label { display: flex; gap: 6px; align-items: center; font-size: 13px; }',
    'fieldset { border: 1px solid #cfd4da; border-radius: 4px; margin: 0 0 8px; padding: 8px 10px 2px; background: #fff; }',
    'legend { font-size: 12px; font-weight: 600; padding: 0 4px; }',
    '.small { font: inherit; font-size: 12px; padding: 4px 10px; border: 1px solid #b8bec6; border-radius: 4px; background: #fff; color: #222; cursor: pointer; }',
    '.small:disabled { opacity: .45; cursor: default; }',
    '.list-head { display: flex; justify-content: space-between; align-items: center; margin: 12px 0 6px; font-size: 12px; font-weight: 600; }',
    '.item-foot { text-align: right; margin-bottom: 8px; }',
    '.swatches, .icons { display: flex; flex-wrap: wrap; gap: 6px; }',
    '.swatch { width: 28px; height: 28px; padding: 0; border: 2px solid #fff; border-radius: 50%; box-shadow: 0 0 0 1px #b8bec6; cursor: pointer; }',
    '.swatch[aria-pressed=true] { box-shadow: 0 0 0 2px #222; }',
    '.icon-opt { min-width: 30px; height: 30px; padding: 0 6px; border: 1px solid #b8bec6; border-radius: 4px; background: #fff; color: #222; font: inherit; font-size: 14px; cursor: pointer; }',
    '.icon-opt[aria-pressed=true] { background: #175788; border-color: #175788; color: #fff; }',
  ].join('\n');

  const values = BK.allDefaults();

  // Saved in this browser, per teacher. `onEditor` decides what the panel
  // does when a page with an editor loads: 'open', 'closed' or 'last'.
  const SETTINGS_KEY = 'bk-settings';
  const OPEN_KEY = 'bk-panel-open';
  const settings = { onEditor: 'last', outlines: true };
  try {
    Object.assign(settings, JSON.parse(root.localStorage.getItem(SETTINGS_KEY) || '{}'));
  } catch (e) { /* storage blocked or unreadable: keep the defaults */ }
  function saveSettings() {
    try { root.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch (e) { /* storage blocked */ }
  }

  // Symbol and color shown on each tile in the component list. The color
  // matches the color of the component on the page.
  const GREY = '#6b7280';
  const TILES = {
    homepage: ['⌂', BK.themes.blue.accent],
    assignment: ['✎', BK.themes.blue.accent],
    banner: ['▭', GREY],
    'resources-card': ['★', BK.themes.green.accent],
    'contact-card': ['?', BK.themes.tan.accent],
    week: ['▦', BK.themes.blue.accent],
    'current-unit': ['▶', BK.themes.blue.accent],
    'assignment-header': ['✎', BK.themes.blue.accent],
    overview: ['¶', BK.themes.blue.accent],
    'action-cards': ['▥', BK.themes.blue.accent],
    button: ['⬭', BK.themes.blue.accent],
    callout: ['!', BK.themes.tan.accent],
    'section-heading': ['H', BK.themes.blue.accent],
    'learning-targets': ['★', BK.themes.green.accent],
    'agenda-section': ['☰', BK.themes.blue.accent],
    'agenda-row': ['+', BK.themes.blue.accent],
    daily: ['▤', BK.themes.blue.accent],
    table: ['▦', BK.themes.blue.accent],
    collapsible: ['▾', BK.themes.blue.accent],
    image: ['▨', GREY],
    'image-text': ['▣', GREY],
    credits: ['©', GREY],
    card: ['▢', BK.themes.blue.accent],
    steps: ['1', BK.themes.blue.accent],
    todo: ['☐', BK.themes.tan.accent],
    columns: ['▯▯', GREY],
  };
  let filter = '';

  let view = { kind: 'home' };
  let open = false;
  let outlines = settings.outlines !== false;
  let ui = null;

  /* ---------- The Canvas editor ---------- */

  // Canvas's rich content editor is TinyMCE. Returns the editor the teacher
  // last used, or null when the page has no editor.
  function editor() {
    const t = page.tinymce;
    if (!t) return null;
    let ed = t.activeEditor;
    if (!ed && typeof t.get === 'function') {
      const all = t.get();
      ed = Array.isArray(all) ? all[0] : null;
    }
    if (!ed && t.editors) ed = t.editors[0];
    return ed && ed.getBody && ed.getBody() ? ed : null;
  }

  function context() {
    const m = root.location.pathname.match(/\/courses\/(\d+)/);
    return { origin: root.location.origin, courseId: m ? m[1] : '' };
  }

  function applyOutlines() {
    const ed = editor();
    if (!ed) return;
    const d = ed.getDoc();
    if (!d || !d.head) return;
    let s = d.getElementById(OUTLINE_STYLE_ID);
    if (outlines && !s) {
      s = d.createElement('style');
      s.id = OUTLINE_STYLE_ID;
      s.textContent = OUTLINE_CSS;
      d.head.appendChild(s);
    } else if (!outlines && s) {
      s.remove();
    }
  }

  function emptyParagraph(ed) {
    const p = ed.getDoc().createElement('p');
    p.innerHTML = '<br data-mce-bogus="1">';
    return p;
  }

  // After rows are added, moved or removed: the first row of an Agenda
  // section has no line above it and every other row has one.
  function tidyAgendaRows(list) {
    if (!list || !list.classList || !list.classList.contains('bk-agenda-rows')) return;
    const rows = list.querySelectorAll('.bk-agenda-row');
    const plain = rows.length && rows[0].children[0] && rows[0].children[0].style.backgroundColor === 'transparent';
    Array.prototype.forEach.call(rows, function (r, i) {
      r.style.borderTop = i === 0 ? '' : plain ? '1px solid #333333' : '3px solid #ffffff';
    });
  }

  // Adds one activity to the Agenda section the cursor is in. The new row
  // goes below the row the cursor is in, or at the end of the section, and
  // takes the section's colors.
  function insertAgendaRow(ed, html, canMove) {
    const body = ed.getBody();
    let section = null;
    let row = null;
    if (canMove) {
      for (let n = ed.selection.getNode(); n && n !== body; n = n.parentElement) {
        if (!n.classList) continue;
        if (!row && n.classList.contains('bk-agenda-row')) row = n;
        if (n.classList.contains('bk-agenda-section')) section = n;
      }
    }
    const list = section && section.querySelector('.bk-agenda-rows');
    if (!list) return say('Click inside an Agenda section first, then insert the activity.', true);
    let added = null;
    ed.undoManager.transact(function () {
      const holder = ed.getDoc().createElement('div');
      holder.innerHTML = html;
      added = holder.firstElementChild;
      const model = list.querySelector('.bk-agenda-row');
      if (model && model.children.length === 2 && added.children.length === 2) {
        added.children[0].setAttribute('style', model.children[0].getAttribute('style') || '');
        added.children[1].setAttribute('style', model.children[1].getAttribute('style') || '');
      }
      list.insertBefore(added, row && row.parentNode === list ? row.nextSibling : null);
      tidyAgendaRows(list);
    });
    const target = added && added.querySelector('p');
    if (target && canMove) {
      ed.selection.setCursorLocation(target, 0);
      if (target.scrollIntoView) target.scrollIntoView({ block: 'nearest' });
    }
    if (ed.nodeChanged) ed.nodeChanged();
    say('Added an activity to this section. Use Undo to take it out.');
    syncButtons();
  }

  function insert(html, name, id) {
    const ed = editor();
    if (!ed) return say('This page has no rich content editor.', true);
    if (ed.isHidden && ed.isHidden()) {
      return say('Switch the editor from HTML view back to rich content view, then insert.', true);
    }
    ed.focus();
    const body = ed.getBody();
    const canMove = ed.selection && ed.selection.getNode && ed.selection.setCursorLocation;

    if (id === 'agenda-row') return insertAgendaRow(ed, html, canMove);

    // A component goes in wherever the cursor is, including inside another
    // component. The one exception is a week: when the cursor is inside
    // Current Unit, find that unit so the week can join its list of weeks.
    let unit = null;
    if (canMove && id === 'week') {
      for (let n = ed.selection.getNode(); n && n !== body; n = n.parentElement) {
        if (n.classList && n.classList.contains('bk-current-unit')) unit = n;
      }
    }
    const weeks = id === 'week' && unit ? unit.querySelector('.bk-weeks') : null;

    // Tag the component's outer element so it can be found after insertion.
    const tagged = html.replace(/^<([a-z0-9]+)/i, '<$1 data-bk-new="1"');
    let added = null;
    let after = null;
    // One transaction, so one click on Undo removes the whole component.
    ed.undoManager.transact(function () {
      if (weeks) {
        // A week inserted from inside Current Unit goes to the top of that
        // unit's list of weeks.
        const spot = emptyParagraph(ed);
        weeks.insertBefore(spot, weeks.firstChild);
        ed.selection.setCursorLocation(spot, 0);
      }
      ed.insertContent(tagged);
      added = body.querySelector('[data-bk-new]');
      if (!added) return;
      added.removeAttribute('data-bk-new');
      if (weeks) return;
      // Make sure an empty paragraph sits directly below the component. An
      // existing empty paragraph is reused so repeated inserts do not stack
      // blank lines.
      const next = added.nextElementSibling;
      if (next && next.nodeName === 'P' && !next.textContent.trim() && !next.querySelector('img')) {
        after = next;
      } else {
        after = emptyParagraph(ed);
        added.parentNode.insertBefore(after, added.nextSibling);
      }
    });
    // Put the cursor in the paragraph below, so typing continues below the
    // component and not inside it. For a week added to Current Unit, put the
    // cursor in the new week's heading.
    const target = after || (weeks && added && added.querySelector('h4'));
    if (target && canMove) {
      ed.selection.setCursorLocation(target, 0);
      if (target.scrollIntoView) target.scrollIntoView({ block: 'nearest' });
    }
    if (ed.nodeChanged) ed.nodeChanged();
    applyOutlines();
    say(weeks
      ? 'Added the week at the top of Current Unit. Use Undo to take it out.'
      : 'Inserted ' + name + '. Use Undo to take it out.');
    syncButtons();
  }

  // Puts an empty line directly above or below the component the cursor is
  // in and moves the cursor there, so a teacher can type or insert between two
  // components that touch. An agenda activity counts as part of its section.
  function addLine(where) {
    const ed = editor();
    if (!ed) return say('Open a page or assignment for editing first.', true);
    if (!ed.selection || !ed.selection.getNode) return say('Click in the page first.', true);
    const body = ed.getBody();
    let comp = null;
    for (let n = ed.selection.getNode(); n && n !== body; n = n.parentElement) {
      if (n.getAttribute && n.getAttribute('data-bk') && n.getAttribute('data-bk') !== 'agenda-row') { comp = n; break; }
    }
    if (!comp) return say('Click inside a component first. The line is added above or below that component.', true);
    const def = BK.components[comp.getAttribute('data-bk')];
    const name = def ? def.name : 'the component';
    let p = null;
    ed.undoManager.transact(function () {
      p = emptyParagraph(ed);
      comp.parentNode.insertBefore(p, where === 'above' ? comp : comp.nextSibling);
    });
    ed.selection.setCursorLocation(p, 0);
    if (p.scrollIntoView) p.scrollIntoView({ block: 'nearest' });
    if (ed.focus) ed.focus();
    if (ed.nodeChanged) ed.nodeChanged();
    say('Added an empty line ' + where + ' ' + name + '. Type there, or insert a component.');
    syncButtons();
  }

  /* ---------- Actions on the component the cursor is in ---------- */

  // The component the cursor is in: the closest one, so inside an Agenda
  // section this is the single activity, and inside a card it is the button.
  function currentComponent() {
    const ed = editor();
    if (!ed || !ed.selection || !ed.selection.getNode) return null;
    const body = ed.getBody();
    for (let n = ed.selection.getNode(); n && n !== body; n = n.parentElement) {
      if (n.getAttribute && n.getAttribute('data-bk')) return n;
    }
    return null;
  }

  function componentName(node) {
    const def = node && BK.components[node.getAttribute('data-bk')];
    return def ? def.name : 'component';
  }

  function isBlank(node) {
    return node.tagName === 'P' && node.textContent.trim() === '' && !node.querySelector('img, iframe');
  }

  function cursorInto(ed, node) {
    if (!node || !node.isConnected) return;
    const spot = node.querySelector('h2, h3, h4, summary, p, li, th, td, a') || node;
    ed.selection.setCursorLocation(spot, 0);
    if (node.scrollIntoView) node.scrollIntoView({ block: 'nearest' });
  }

  function act(what) {
    const ed = editor();
    if (!ed) return say('Open a page or assignment for editing first.', true);
    let node = currentComponent();
    if (!node) return say('Click inside a component first.', true);
    const parent = node.parentNode;
    const isRow = node.getAttribute('data-bk') === 'agenda-row';
    // Removing the only activity removes its whole section.
    if (what === 'delete' && isRow && parent.querySelectorAll('.bk-agenda-row').length === 1) {
      const section = parent.closest('.bk-agenda-section');
      if (section) return actOn(ed, section, section.parentNode, 'delete');
    }
    actOn(ed, node, parent, what);
  }

  function actOn(ed, node, parent, what) {
    const name = componentName(node);
    let message = '';
    let warn = false;
    let focus = node;
    ed.undoManager.transact(function () {
      if (what === 'up' || what === 'down') {
        // Empty lines are skipped, so one click always passes a visible neighbor.
        let other = what === 'up' ? node.previousElementSibling : node.nextElementSibling;
        while (other && isBlank(other)) other = what === 'up' ? other.previousElementSibling : other.nextElementSibling;
        if (!other) {
          message = name + ' is already ' + (what === 'up' ? 'first' : 'last') + ' here.';
          warn = true;
          return;
        }
        parent.insertBefore(node, what === 'up' ? other : other.nextSibling);
        message = 'Moved ' + name + ' ' + what + '.';
      } else if (what === 'duplicate') {
        const copy = node.cloneNode(true);
        parent.insertBefore(copy, node.nextSibling);
        focus = copy;
        message = 'Made a copy of ' + name + ' below it.';
      } else if (what === 'delete') {
        focus = node.nextElementSibling || node.previousElementSibling;
        parent.removeChild(node);
        if (!parent.firstElementChild) {
          focus = emptyParagraph(ed);
          parent.appendChild(focus);
        }
        message = 'Deleted ' + name + '. Use Undo to bring it back.';
      }
      tidyAgendaRows(parent);
    });
    if (!warn && focus) {
      if (focus.tagName === 'P') ed.selection.setCursorLocation(focus, 0);
      else cursorInto(ed, focus);
    }
    if (ed.focus) ed.focus();
    if (ed.nodeChanged) ed.nodeChanged();
    say(message, warn);
    syncButtons();
  }

  /* ---------- A teacher's own starting content ---------- */

  // Saved in this browser only. A component with saved content starts from
  // it in the form, in the + button and inside whole-page templates.
  const MINE_KEY = 'bk-my-defaults';
  let mine = {};
  try { mine = JSON.parse(root.localStorage.getItem(MINE_KEY) || '{}') || {}; } catch (e) { mine = {}; }
  function saveMine() {
    try { root.localStorage.setItem(MINE_KEY, JSON.stringify(mine)); } catch (e) { /* storage blocked */ }
  }
  function startValues(id) {
    return mine[id] ? Object.assign(BK.defaults(id), JSON.parse(JSON.stringify(mine[id]))) : BK.defaults(id);
  }
  function templateStart(id) {
    const out = {};
    BK.templateParts(id).forEach(function (part) {
      if (part.key === part.component && mine[part.component]) out[part.key] = startValues(part.component);
    });
    return out;
  }
  Object.keys(mine).forEach(function (id) {
    if (BK.components[id]) values[id] = startValues(id);
  });

  // Panel tiles that change the page without inserting a component.
  const ACTIONS = [
    { name: 'Empty line above', group: 'Layout', icon: '↑',
      description: 'Adds an empty line above the component the cursor is in, so you can type or insert there.',
      run: function () { addLine('above'); } },
    { name: 'Empty line below', group: 'Layout', icon: '↓',
      description: 'Adds an empty line below the component the cursor is in, so you can type or insert there.',
      run: function () { addLine('below'); } },
  ];

  function undoRedo(which) {
    const ed = editor();
    if (!ed) return;
    ed.undoManager[which]();
    if (ed.nodeChanged) ed.nodeChanged();
    say(which === 'undo' ? 'Undid the last change.' : 'Redid the change.');
    syncButtons();
  }

  /* ---------- The panel ---------- */

  function say(text, warn) {
    ui.status.textContent = text || '';
    ui.status.className = 'status' + (warn ? ' warn' : '');
  }

  function syncButtons() {
    const ed = editor();
    const node = currentComponent();
    ui.who.textContent = '';
    if (node) ui.who.append('Selected: ', el('strong', { textContent: componentName(node) }));
    else ui.who.textContent = 'Click in a component to edit, move, copy or delete it';
    ui.actButtons.forEach(function (b) { b.disabled = !node; });
    ui.undo.disabled = !(ed && ed.undoManager.hasUndo());
    ui.redo.disabled = !(ed && ed.undoManager.hasRedo());
  }

  function go(next) {
    const direction = next.kind === 'home' || view.kind === 'picker' ? 'slide-back' : 'slide-fwd';
    view = next;
    say('');
    renderBody();
    ui.body.scrollTop = 0;
    // Restart the slide animation for the new view.
    ui.body.classList.remove('slide-fwd', 'slide-back');
    void ui.body.offsetWidth;
    ui.body.classList.add(direction);
  }

  // Inserts the component or page whose form is open, using the form's values.
  /* ---------- Editing a component already in the page ---------- */

  function plainText(node) {
    return node.textContent.replace(/\s+/g, ' ').trim();
  }

  // What is inside each column now, so an edited Columns row keeps it.
  function slotContents(node) {
    if (node.getAttribute('data-bk') !== 'columns') return undefined;
    return Array.prototype.filter.call(node.children, function (c) { return c.hasAttribute('data-bk-slot'); })
      .map(function (c) { return c.innerHTML; });
  }

  // Opens the form for the component the cursor is in, filled with the values
  // it was inserted with.
  function startEdit() {
    const ed = editor();
    if (!ed) return say('Open a page or assignment for editing first.', true);
    const inside = currentComponent();
    if (!inside) return say('Click inside a component first.', true);
    const body = ed.getBody();
    let node = inside;
    while (node && node !== body && !(node.getAttribute && node.getAttribute('data-bk-v'))) node = node.parentElement;
    if (!node || node === body) {
      return say('This ' + componentName(inside) + ' was inserted before editing was available, so its form cannot ' +
        'be reopened. Change its text in the page, or insert a new one.', true);
    }
    const id = node.getAttribute('data-bk');
    let stored = null;
    try { stored = JSON.parse(node.getAttribute('data-bk-v')); } catch (e) { stored = null; }
    if (!BK.components[id] || !stored || typeof stored !== 'object') {
      return say('The saved settings for this component could not be read. Change it in the page instead.', true);
    }
    // The form opens with the page's current text, not the text the
    // component was inserted with.
    const vals = BK.edit.readBack(ed.getDoc(), id, stored, node, context());
    const changed = BK.edit.losesContent(ed.getDoc(), id, vals, node, context(), slotContents(node));
    go({ kind: 'component', id: id, editing: node, values: vals, baseline: JSON.parse(JSON.stringify(vals)), changed: changed });
  }

  function updateCurrent() {
    const ed = editor();
    const node = view.editing;
    const name = BK.components[view.id].name;
    if (!ed || !node || !node.isConnected) {
      return say('That ' + name + ' is no longer in the page as it was. Click in it and choose Edit again.', true);
    }
    let fresh = null;
    ed.undoManager.transact(function () {
      fresh = BK.edit.rebuild(ed.getDoc(), view.id, view.values, view.baseline, node, context(), slotContents(node));
      node.parentNode.replaceChild(fresh, node);
      tidyAgendaRows(fresh.querySelector('.bk-agenda-rows'));
    });
    view.editing = fresh;
    view.baseline = JSON.parse(JSON.stringify(view.values));
    if (view.changed) { view.changed = false; renderBody(); }
    cursorInto(ed, fresh);
    if (ed.nodeChanged) ed.nodeChanged();
    say('Updated ' + name + '. Use Undo to go back.');
    syncButtons();
  }

  function insertCurrent() {
    if (view.editing) return updateCurrent();
    if (view.kind === 'template') {
      insert(BK.renderTemplate(view.id, values, context()), 'the ' + BK.templates[view.id].name + ' page');
    } else if (view.kind === 'component') {
      insert(BK.render(view.id, values[view.id], context()), BK.components[view.id].name, view.id);
    }
  }

  function renderHome() {
    const body = ui.body;
    const search = el('input', { type: 'text', className: 'search', placeholder: 'Search components', value: filter });
    search.setAttribute('aria-label', 'Search components');
    const list = el('div');
    body.append(search, list);

    function tile(kind, id, name, description, wide) {
      const look = TILES[id] || ['■', GREY];
      const ico = el('span', { className: 'ico', textContent: look[0] });
      ico.style.backgroundColor = look[1];
      ico.setAttribute('aria-hidden', 'true');
      const label = el('span', { textContent: name });
      if (wide && description) label.append(el('small', { textContent: description }));
      const main = el('button', { type: 'button', className: 'tile-main' }, [ico, label]);
      main.title = (description ? description + ' ' : '') + 'Click to set it up.';
      main.addEventListener('click', function () { go({ kind: kind, id: id }); });
      const quick = el('button', { type: 'button', className: 'tile-quick', textContent: '+' });
      quick.title = 'Insert ' + name + ' now, with its starting content';
      quick.setAttribute('aria-label', quick.title);
      quick.addEventListener('click', function () {
        if (kind === 'template') insert(BK.renderTemplate(id, templateStart(id), context()), 'the ' + name);
        else insert(BK.render(id, startValues(id), context()), name, id);
      });
      return el('div', { className: 'tile' + (wide ? ' wide' : '') }, [main, quick]);
    }

    // A tile that acts on the page at once. It has no form and no + button.
    function actionTile(a) {
      const ico = el('span', { className: 'ico', textContent: a.icon });
      ico.style.backgroundColor = GREY;
      ico.setAttribute('aria-hidden', 'true');
      const main = el('button', { type: 'button', className: 'tile-main' }, [ico, el('span', { textContent: a.name })]);
      main.title = a.description;
      main.addEventListener('click', a.run);
      return el('div', { className: 'tile' }, [main]);
    }

    function drawList() {
      list.textContent = '';
      const q = filter.trim().toLowerCase();
      const match = function (x) {
        return !q || (x.name + ' ' + (x.description || '') + ' ' + (x.group || '')).toLowerCase().indexOf(q) !== -1;
      };
      let shown = 0;
      const pages = Object.values(BK.templates).filter(match);
      if (pages.length) {
        const grid = el('div', { className: 'tiles' });
        pages.forEach(function (t) {
          grid.append(tile('template', t.id, t.name + ' page', 'Every component for this page, in order', true));
        });
        list.append(el('div', { className: 'group', textContent: 'Start a whole page' }), grid);
        shown += pages.length;
      }
      const groups = {};
      Object.values(BK.components).filter(match).concat(ACTIONS.filter(match)).forEach(function (c) {
        (groups[c.group] = groups[c.group] || []).push(c);
      });
      const order = ['Homepage', 'Assignment', 'Daily', 'Basic', 'Layout'];
      Object.keys(groups).sort(function (a, b) {
        return (order.indexOf(a) + 1 || 99) - (order.indexOf(b) + 1 || 99);
      }).forEach(function (g) {
        const grid = el('div', { className: 'tiles' });
        groups[g].forEach(function (c) {
          grid.append(c.run ? actionTile(c) : tile('component', c.id, c.name, c.description, false));
        });
        list.append(el('div', { className: 'group', textContent: g + ' components' }), grid);
        shown += groups[g].length;
      });
      if (!shown) list.append(el('p', { className: 'empty', textContent: 'No components match "' + filter + '".' }));
    }

    search.addEventListener('input', function () { filter = search.value; drawList(); });
    drawList();
  }

  function renderForm() {
    const body = ui.body;
    const opts = { onChange: function () {}, onStructure: function () {
      const top = body.scrollTop;
      renderBody();
      body.scrollTop = top;
    }, pickLink: function (request) {
      go({ kind: 'picker', from: view, scroll: body.scrollTop, image: request.image, label: request.label, set: request.set });
    } };
    if (view.kind === 'template') {
      const tpl = BK.templates[view.id];
      body.append(el('h2', { textContent: tpl.name + ' page' }));
      BK.templateParts(view.id).forEach(function (part) {
        body.append(BK.form.build(part.component, values[part.key], Object.assign({
          headingTag: 'h3', title: part.title, resetTo: function () { return BK.partDefaults(part); },
        }, opts)));
      });
    } else {
      if (view.editing) {
        const what = BK.components[view.id].name;
        body.append(el('p', { className: 'note', textContent:
          'You are editing the ' + what + ' that is already in the page. The form shows its current text. ' +
          'Update keeps formatting and links in any text you do not change here.' }));
        if (view.changed) {
          body.append(el('p', { className: 'note warn', textContent:
            'Something was added or changed inside this component that the form cannot keep exactly. ' +
            'After Update, check the component in the page. Undo reverses the update.' }));
        }
        body.append(BK.form.build(view.id, view.values, opts));
        return;
      }
      body.append(BK.form.build(view.id, values[view.id], opts));
      const id = view.id;
      const name = BK.components[id].name;
      const keep = el('button', { type: 'button', className: 'small', textContent: 'Save as my starting content' });
      keep.title = 'Saved in this browser. ' + name + ' will start with this content every time.';
      keep.addEventListener('click', function () {
        mine[id] = JSON.parse(JSON.stringify(values[id]));
        saveMine();
        renderBody();
        say('Saved. ' + name + ' now starts with this content in this browser.');
      });
      const row = el('div', { className: 'mine' }, [keep]);
      if (mine[id]) {
        const drop = el('button', { type: 'button', className: 'small', textContent: 'Forget my starting content' });
        drop.addEventListener('click', function () {
          delete mine[id];
          saveMine();
          values[id] = BK.defaults(id);
          renderBody();
          say(name + ' is back to its original starting content.');
        });
        row.append(drop);
      }
      body.append(row);
    }
  }

  /* ---------- Choosing a page, assignment, file or image from the course ---------- */

  // Reads a list from the Canvas API as the signed-in teacher. These are
  // read-only requests to the Canvas site the teacher is already on.
  const courseLists = {};
  function courseList(path) {
    if (courseLists[path]) return courseLists[path];
    const ctx = context();
    let request;
    if (typeof page.BK_FAKE_API === 'function') {
      request = Promise.resolve(page.BK_FAKE_API(path));
    } else if (!ctx.courseId) {
      request = Promise.reject(new Error('This page is not inside a course.'));
    } else {
      const all = [];
      const load = function (url, left) {
        return root.fetch(url, { credentials: 'same-origin', headers: { Accept: 'application/json' } })
          .then(function (res) {
            if (!res.ok) throw new Error('Canvas answered with error ' + res.status + '.');
            const next = /<([^>]+)>;\s*rel="next"/.exec(res.headers.get('Link') || '');
            return res.text().then(function (text) {
              Array.prototype.push.apply(all, JSON.parse(text.replace(/^while\(1\);/, '')));
              return next && left > 1 ? load(next[1], left - 1) : all;
            });
          });
      };
      request = load(ctx.origin + '/api/v1/courses/' + ctx.courseId + path, 5);
    }
    courseLists[path] = request;
    request.catch(function () { delete courseLists[path]; });
    return request;
  }

  function pickerTabs(image) {
    const ctx = context();
    const base = ctx.origin + '/courses/' + ctx.courseId;
    const images = { name: 'Images', path: '/files?content_types[]=image&per_page=100&sort=updated_at&order=desc',
      item: function (f) { return { title: f.display_name, thumb: f.thumbnail_url, value: base + '/files/' + f.id + '/preview' }; } };
    if (image) return [images];
    return [
      { name: 'Pages', path: '/pages?per_page=100&sort=title',
        item: function (p) { return { title: p.title, value: p.html_url, note: p.published === false ? 'Not published' : '' }; } },
      { name: 'Assignments', path: '/assignments?per_page=100&order_by=name',
        item: function (a) { return { title: a.name, value: a.html_url, note: a.published === false ? 'Not published' : '' }; } },
      { name: 'Files', path: '/files?per_page=100&sort=updated_at&order=desc',
        item: function (f) { return { title: f.display_name, value: base + '/files/' + f.id + '?wrap=1' }; } },
      { name: 'Course', fixed: [
        { title: 'Course home', value: '{course}' },
        { title: 'Modules', value: '{course}/modules' },
        { title: 'Assignments list', value: '{course}/assignments' },
        { title: 'Grades', value: '{course}/grades' },
        { title: 'Syllabus', value: '{course}/assignments/syllabus' },
        { title: 'Announcements', value: '{course}/announcements' },
      ] },
    ];
  }

  function renderPicker() {
    const body = ui.body;
    const tabs = pickerTabs(view.image);
    let current = tabs[0];
    let query = '';
    body.append(el('h2', { textContent: view.image ? 'Choose a course image' : 'Choose from this course' }),
      el('p', { className: 'desc', textContent: 'For: ' + view.label }));
    const tabRow = el('div', { className: 'tabs' });
    const search = el('input', { type: 'text', className: 'search', placeholder: 'Search by name' });
    search.setAttribute('aria-label', 'Search by name');
    const list = el('div', { className: 'picks' });
    body.append(tabRow, search, list);

    function choose(item) {
      const request = view;
      request.set(item.value);
      go(request.from);
      ui.body.scrollTop = request.scroll || 0;
      say('Filled in the address for "' + item.title + '".');
    }
    function draw(items) {
      list.textContent = '';
      const q = query.trim().toLowerCase();
      const shown = items.filter(function (i) { return !q || String(i.title || '').toLowerCase().indexOf(q) !== -1; });
      if (!shown.length) {
        list.append(el('p', { className: 'empty', textContent: items.length ? 'Nothing matches "' + query + '".' : 'This course has none.' }));
        return;
      }
      shown.forEach(function (i) {
        const kids = [];
        if (i.thumb) {
          const img = el('img', { src: i.thumb, alt: '' });
          img.loading = 'lazy';
          kids.push(img);
        }
        const text = el('span', { textContent: i.title || '(no name)' });
        if (i.note) text.append(el('small', { textContent: i.note }));
        kids.push(text);
        const b = el('button', { type: 'button', className: 'pick-item' }, kids);
        b.addEventListener('click', function () { choose(i); });
        list.append(b);
      });
    }
    function load() {
      Array.prototype.forEach.call(tabRow.children, function (b) {
        b.setAttribute('aria-pressed', String(b.textContent === current.name));
      });
      if (current.fixed) { draw(current.fixed); return; }
      const tab = current;
      list.textContent = '';
      list.append(el('p', { className: 'empty', textContent: 'Loading ' + tab.name.toLowerCase() + '…' }));
      courseList(tab.path).then(function (rows) {
        if (current !== tab || view.kind !== 'picker') return;
        tab.items = rows.map(tab.item);
        draw(tab.items);
      }, function (err) {
        if (current !== tab || view.kind !== 'picker') return;
        list.textContent = '';
        list.append(el('p', { className: 'empty', textContent:
          'The list could not be loaded. ' + (err && err.message ? err.message : '') +
          ' You can still paste an address into the form.' }));
      });
    }
    tabs.forEach(function (t) {
      const b = el('button', { type: 'button', className: 'small', textContent: t.name });
      b.addEventListener('click', function () { current = t; load(); });
      tabRow.append(b);
    });
    tabRow.hidden = tabs.length < 2;
    search.addEventListener('input', function () {
      query = search.value;
      draw(current.fixed || current.items || []);
    });
    load();
  }

  function renderSettings() {
    const body = ui.body;
    body.append(el('h2', { textContent: 'Settings' }),
      el('p', { className: 'desc', textContent: 'When I open a page that has an editor:' }));
    [
      ['open', 'Open this panel automatically'],
      ['closed', 'Keep this panel hidden until I click the icon'],
      ['last', 'Open it only if it was open the last time I used it'],
    ].forEach(function (o) {
      const radio = el('input', { type: 'radio', name: 'onEditor', value: o[0],
        checked: settings.onEditor === o[0] });
      radio.addEventListener('change', function () {
        settings.onEditor = o[0];
        saveSettings();
        say('Setting saved.');
      });
      body.append(el('label', { className: 'choice' }, [radio, o[1]]));
    });
    const box = el('input', { type: 'checkbox', checked: settings.outlines !== false });
    box.addEventListener('change', function () {
      settings.outlines = box.checked;
      saveSettings();
      outlines = box.checked;
      ui.outlineBox.checked = box.checked;
      applyOutlines();
      say('Setting saved.');
    });
    body.append(el('h3', { textContent: 'Layout outlines' }),
      el('label', { className: 'choice' }, [box, 'Show layout outlines when the panel opens']),
      el('p', { className: 'desc',
        textContent: 'These settings are saved in this browser only. The icon at the top right always shows or hides the panel.' }));
  }

  function renderBody() {
    ui.body.textContent = '';
    ui.foot.hidden = view.kind === 'home' || view.kind === 'settings' || view.kind === 'picker';
    ui.back.textContent = view.kind === 'picker' ? '← Back to the form' : '← All components';
    ui.nav.hidden = view.kind === 'home';
    ui.quick.hidden = view.kind === 'settings' || view.kind === 'picker';
    ui.quick.textContent = view.editing ? 'Update' : 'Insert';
    ui.insertBtn.textContent = view.editing ? 'Update in page' : 'Insert into page';
    if (view.kind === 'home') renderHome();
    else if (view.kind === 'settings') renderSettings();
    else if (view.kind === 'picker') renderPicker();
    else renderForm();
  }

  function setOpen(next) {
    open = next;
    ui.panel.classList.toggle('open', open);
    ui.panel.setAttribute('aria-hidden', String(!open));
    const label = open ? 'Hide Blake Components' : 'Show Blake Components';
    ui.launch.classList.toggle('open', open);
    ui.launch.title = label;
    ui.launch.setAttribute('aria-label', label);
    ui.launch.setAttribute('aria-expanded', String(open));
    // Make room so the panel does not cover the page being edited.
    doc.documentElement.style.marginRight = open ? WIDTH + 'px' : '';
    try { root.localStorage.setItem(OPEN_KEY, open ? '1' : ''); } catch (e) { /* storage blocked */ }
    if (open) { applyOutlines(); syncButtons(); }
  }

  function build() {
    const host = el('div', { id: 'bk-panel-host' });
    const shadow = host.attachShadow({ mode: 'open' });
    shadow.append(el('style', { textContent: PANEL_CSS }));

    const launch = el('button', { type: 'button', className: 'launch', hidden: true });
    launch.innerHTML =
      '<svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">' +
      '<rect x="2" y="2" width="7" height="7" rx="1.5"/><rect x="11" y="2" width="7" height="7" rx="1.5"/>' +
      '<rect x="2" y="11" width="7" height="7" rx="1.5"/>' +
      '<path d="M14.5 11v7M11 14.5h7" stroke="currentColor" stroke-width="2" fill="none"/></svg>';
    launch.addEventListener('click', function () { setOpen(!open); });

    const gear = el('button', { type: 'button', textContent: 'Settings' });
    gear.addEventListener('click', function () { go({ kind: 'settings' }); });
    const close = el('button', { type: 'button', textContent: 'Hide' });
    close.addEventListener('click', function () { setOpen(false); });

    const undo = el('button', { type: 'button', className: 'small', textContent: '↶ Undo' });
    const redo = el('button', { type: 'button', className: 'small', textContent: '↷ Redo' });
    undo.addEventListener('click', function () { undoRedo('undo'); });
    redo.addEventListener('click', function () { undoRedo('redo'); });

    const outlineBox = el('input', { type: 'checkbox', checked: outlines });
    outlineBox.addEventListener('change', function () { outlines = outlineBox.checked; applyOutlines(); });

    // Sits above the scrolling area, so it stays visible in a long form.
    const back = el('button', { type: 'button', className: 'back', textContent: '← All components' });
    back.addEventListener('click', function () { go(view.kind === 'picker' ? view.from : { kind: 'home' }); });
    // A second Insert button at the top of a form, so a teacher who wants the
    // component as it is does not have to reach the bottom of the panel.
    const quick = el('button', { type: 'button', className: 'quick', textContent: 'Insert' });
    quick.addEventListener('click', insertCurrent);
    const nav = el('div', { className: 'nav', hidden: true }, [back, quick]);

    const status = el('div', { className: 'status' });
    status.setAttribute('aria-live', 'polite');
    const body = el('div', { className: 'body' });

    const insertBtn = el('button', { type: 'button', className: 'insert', textContent: 'Insert into page' });
    insertBtn.addEventListener('click', insertCurrent);
    const foot = el('div', { className: 'foot', hidden: true }, [insertBtn]);

    // Actions on the component the cursor is in. `who` names that component.
    const who = el('span', { className: 'who', textContent: 'Click in a component' });
    function actButton(what, label, inner) {
      const b = el('button', { type: 'button', className: 'small' + (what === 'delete' ? ' danger' : '') });
      b.innerHTML = inner;
      b.title = label;
      b.setAttribute('aria-label', label);
      b.addEventListener('click', function () { if (what === 'edit') startEdit(); else act(what); });
      return b;
    }
    const TRASH = '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" ' +
      'stroke-linecap="round" aria-hidden="true"><path d="M2.5 4.5h11M6 4.5V3h4v1.5M4 4.5l.7 8.5h6.6l.7-8.5M6.7 7v4M9.3 7v4"/></svg>';
    const COPY = '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" ' +
      'aria-hidden="true"><rect x="5.5" y="5.5" width="8" height="8" rx="1"/><path d="M10.5 3.5v-1h-8v8h1"/></svg>';
    const PENCIL = '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" ' +
      'stroke-linejoin="round" aria-hidden="true"><path d="M2.5 13.5l.6-3L10.6 3l2.4 2.4-7.5 7.5-3 .6zM9.2 4.4l2.4 2.4"/></svg>';
    const actButtons = [
      actButton('edit', 'Edit this component in its form', PENCIL),
      actButton('up', 'Move this component up', '↑'),
      actButton('down', 'Move this component down', '↓'),
      actButton('duplicate', 'Make a copy of this component', COPY),
      actButton('delete', 'Delete this component', TRASH),
    ];
    const acts = el('div', { className: 'acts' }, [who].concat(actButtons));

    const panel = el('div', { className: 'panel' }, [
      el('div', { className: 'head' }, [el('strong', { textContent: 'Blake Components' }), gear, close]),
      el('div', { className: 'tools' }, [undo, redo, el('label', {}, [outlineBox, 'Layout outlines'])]),
      acts,
      nav, status, body, foot,
    ]);
    panel.setAttribute('role', 'complementary');
    panel.setAttribute('aria-label', 'Blake Components');

    shadow.append(launch, panel);
    doc.body.appendChild(host);
    // The page narrows in step with the panel sliding in.
    const still = root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!still) doc.documentElement.style.transition = 'margin-right ' + EASE;
    ui = { quick: quick, nav: nav, launch: launch, outlineBox: outlineBox, panel: panel, undo: undo, redo: redo, status: status, body: body, foot: foot, back: back, insertBtn: insertBtn, who: who, actButtons: actButtons };
    renderBody();
  }

  // The editor loads after the page does, and Canvas can replace it without
  // a page reload, so check for it repeatedly.
  function tick() {
    const ed = editor();
    if (!ui) {
      if (!ed) return;
      build();
      let wasOpen = false;
      try { wasOpen = root.localStorage.getItem(OPEN_KEY) === '1'; } catch (e) { /* storage blocked */ }
      const startOpen = settings.onEditor === 'open' || (settings.onEditor === 'last' && wasOpen);
      // Set the remembered state back afterwards so a 'closed' setting does
      // not erase it.
      setOpen(startOpen);
      try { root.localStorage.setItem(OPEN_KEY, wasOpen || startOpen ? '1' : ''); } catch (e) { /* storage blocked */ }
    }
    // The icon and panel exist only while the page has an editor.
    if (!ed && open) setOpen(false);
    ui.launch.hidden = !ed;
    if (open) { applyOutlines(); syncButtons(); }
  }

  root.setInterval(tick, 700);
  tick();
})(typeof window !== 'undefined' ? window : globalThis);
