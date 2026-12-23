// Tabs and shared chart styling for the expkit dashboards.
const axis = { gridcolor: '#e8e8e8', zerolinecolor: '#cccccc', linecolor: '#dddddd', automargin: true };
const BASE = {
  font: { family: "'DM Mono', monospace", size: 11, color: '#555555' },
  paper_bgcolor: '#ffffff', plot_bgcolor: '#ffffff',
  margin: { l: 50, r: 16, t: 40, b: 50 },
  legend: { orientation: 'h', x: 0, y: 1.02, yanchor: 'bottom' },
  hoverlabel: { bgcolor: '#000000', bordercolor: '#000000', font: { family: "'DM Mono', monospace", color: '#ffffff' } },
};

function draw(el) {
  const [data, own] = CHARTS[el.id];
  const layout = { ...BASE, ...structuredClone(own) };
  for (const k of ['xaxis', 'yaxis', 'xaxis2', 'yaxis2']) {
    if (own[k] || !k.endsWith('2')) layout[k] = { ...axis, ...own[k] };
  }
  // The two side-by-side charts stack on narrow screens.
  if (el.id === 'f-did' && el.clientWidth < 600) {
    Object.assign(layout.xaxis, { domain: [0, 1] });
    Object.assign(layout.yaxis, { domain: [0.6, 1] });
    Object.assign(layout.xaxis2, { domain: [0, 1] });
    Object.assign(layout.yaxis2, { domain: [0, 0.38] });
    layout.annotations.forEach((a, i) => Object.assign(a, { x: 0, xanchor: 'left', y: i ? 0.39 : 1.01, font: { size: 10 } }));
    layout.legend = { ...BASE.legend, y: 1.08 };
    el.style.height = '620px';
  }
  // Long axis titles wrap on narrow screens.
  if (el.clientWidth < 600 && own.xaxis?.title?.text) {
    layout.xaxis.title = { text: own.xaxis.title.text.replace(' / ', '<br>/ ').replace(' (log', '<br>(log').replace(' P(', '<br>P(') };
  }
  if (el.id === 'f-did') layout.margin = { ...BASE.margin, t: 70 };
  if (el.id === 'f-did' && el.clientWidth >= 600) layout.legend = { ...BASE.legend, y: 1.1 };
  Plotly.newPlot(el, data, layout, { responsive: true, displaylogo: false, displayModeBar: false });
}

const tabs = [...document.querySelectorAll('.dash-tabs [role=tab]')];
const drawn = new Set();

function show(tab) {
  tabs.forEach((t) => {
    const on = t === tab;
    t.setAttribute('aria-selected', on);
    t.tabIndex = on ? 0 : -1;
    document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
  });
  const id = tab.id.slice(4);
  document.querySelectorAll(`#panel-${id} .dash-chart`).forEach((el) => {
    if (drawn.has(el.id)) return Plotly.Plots.resize(el);
    drawn.add(el.id);
    draw(el);
  });
  // Keep the same tab when switching between the two scenarios.
  history.replaceState(null, '', '#' + id);
  document.querySelectorAll('.switch a').forEach((a) => { a.hash = id; });
}

tabs.forEach((t, i) => {
  t.addEventListener('click', () => show(t));
  t.addEventListener('keydown', (e) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    const next = tabs[(i + step + tabs.length) % tabs.length];
    show(next);
    next.focus();
  });
});

// Load the chart font first, so Plotly measures its labels correctly.
Promise.race([document.fonts.load("11px 'DM Mono'"), new Promise((r) => setTimeout(r, 1500))])
  .catch(() => {})
  .then(() => show(document.getElementById('tab-' + location.hash.slice(1)) || tabs[0]));
