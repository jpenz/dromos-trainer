/* neck-hdr.js - SVG paint definitions shared by the necks.
 *
 * Every colour comes from the theme tokens in css/styles.css (--neck-*,
 * --role-*, --accent), so a theme switch repaints the neck with no redraw.
 * Gradient stops read the tokens through the style attribute, because CSS
 * custom properties do not resolve inside presentation attributes.
 *
 * The old ebony grain canvas is gone: the flat neck hid it with CSS, so it
 * was drawn on every load for nothing. grain() stays as a no-op so older
 * callers keep working.
 */
(function () {
  "use strict";

  function grain() { return ""; }

  const stop = (offset, value) => `<stop offset="${offset}" style="stop-color: ${value}"/>`;

  // Gradient and filter definitions, ids prefixed so two boards can coexist.
  function defs(p) {
    const tint = (name, token) => `<radialGradient id="${p}${name}" cx=".35" cy=".3" r=".75">${stop(0, `color-mix(in oklab, var(${token}), var(--text) 30%)`)}${stop(1, `var(${token})`)}</radialGradient>`;
    return `<defs>
      <linearGradient id="${p}Fret" x1="0" x2="1" y1="0" y2="0">${stop(0, "var(--neck-fret)")}${stop(0.5, "color-mix(in oklab, var(--neck-fret), var(--text) 35%)")}${stop(1, "var(--neck-fret)")}</linearGradient>
      <linearGradient id="${p}Nut" x1="0" x2="1" y1="0" y2="0">${stop(0, "var(--neck-nut)")}${stop(1, "var(--neck-nut)")}</linearGradient>
      <linearGradient id="${p}Str" x1="0" x2="0" y1="0" y2="1">${stop(0, "var(--neck-string)")}${stop(1, "var(--neck-string)")}</linearGradient>
      <radialGradient id="${p}Pearl" cx=".35" cy=".35" r=".8">${stop(0, "var(--neck-inlay)")}${stop(1, "var(--neck-inlay)")}</radialGradient>
      ${tint("Tonic", "--role-root")}
      ${tint("Lower", "--text-3")}
      ${tint("Upper", "--surface-well")}
      ${tint("Third", "--role-third")}
      ${tint("Fifth", "--role-fifth")}
      ${tint("Seventh", "--role-seventh")}
      ${tint("Now", "--accent")}
      <filter id="${p}Glow" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      <filter id="${p}Shadow" x="-5%" y="-200%" width="110%" height="500%"><feGaussianBlur stdDeviation="1.6"/></filter>
      <filter id="${p}DotShadow" x="-40%" y="-40%" width="180%" height="180%"><feDropShadow dx="0" dy="2.5" stdDeviation="2.2" style="flood-color: var(--shadow-color)" flood-opacity=".6"/></filter>
    </defs>`;
  }

  window.NeckHDR = { grain, defs };
})();
