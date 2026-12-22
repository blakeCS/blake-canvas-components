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
