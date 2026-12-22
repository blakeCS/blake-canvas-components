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
