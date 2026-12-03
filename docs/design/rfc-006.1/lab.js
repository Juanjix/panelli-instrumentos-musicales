/* RFC-006.1 design lab helpers. Prototype-only; mirrors the app's formatting rules. */
(function () {
  const D = window.PANELLI;
  const ars = (n) => "$ " + Math.round(n).toLocaleString("es-AR");
  const stock = (n) =>
    n <= 0 ? { text: "Sin stock", level: "out" }
    : n === 1 ? { text: "Última unidad", level: "low" }
    : n <= 3 ? { text: `Últimas ${n} unidades`, level: "low" }
    : { text: "En stock", level: "ok" };
  const product = (slug) => D.products.find((p) => p.slug === slug);
  // Strip the app's Tailwind classes; the prototype frames the SVG itself.
  const art = (slug, cls = "art") =>
    (product(slug)?.art || "").replace(/class="[^"]*"/, `class="${cls}"`).replace(/aria-hidden="true"/, 'role="img"');
  const category = (slug) => D.categories.find((c) => c.slug === slug);

  /** Fills every [data-fill] element from a template function by name. */
  function fill(templates) {
    document.querySelectorAll("[data-fill]").forEach((el) => {
      const [name, ...args] = el.dataset.fill.split(":");
      if (templates[name]) el.innerHTML = templates[name](...args);
    });
  }
  // Authored icons, one stroke weight (1.75) on a 24 grid; currentColor.
  const svg = (d) => `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="square" aria-hidden="true">${d}</svg>`;
  const ICON = {
    search: svg('<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/>'),
    cart: svg('<path d="M3 4h2.5l2.2 11h10.8L21 7H6.4"/><circle cx="9.5" cy="19.5" r="1.3"/><circle cx="17" cy="19.5" r="1.3"/>'),
    menu: svg('<path d="M3 7h18M3 12h18M3 17h18"/>'),
    arrow: svg('<path d="M4 12h15M13 6l6 6-6 6"/>'),
  };
  document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll("[data-icon]").forEach((el) => { el.insertAdjacentHTML("afterbegin", ICON[el.dataset.icon] || ""); });
  });
  window.LAB = { D, ars, stock, product, art, category, fill, ICON };
})();
