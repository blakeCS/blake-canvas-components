/*
 * Blake Canvas Components: colors, fonts and text colors.
 * Every hex value used by a component is defined in this file.
 */
(function (root) {
  const BK = (root.BK = root.BK || {});

  BK.version = '0.13.0';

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
