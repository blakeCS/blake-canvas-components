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
