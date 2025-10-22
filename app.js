// app.js - Correlation Study App for 4 species

const speciesDefs = {
  red:    { color: 'red',    mu: [50, 300], sd: [10, 40], r_true: 0.8 },
  orange: { color: 'orange', mu: [40, 260], sd: [12, 35], r_true: 0.4 },
  green:  { color: 'green',  mu: [30, 240], sd: [14, 30], r_true: 0.0 },
  blue:   { color: 'blue',   mu: [60, 220], sd: [18, 50], r_true:-0.6 }
};

const samples = { red: [], orange: [], green: [], blue: [] };

function randn_bm() {
  let u = 0, v = 0;
  while(u === 0) u = Math.random();
  while(v === 0) v = Math.random();
  return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
}

function sampleBivariate(mu, sd, r) {
  const s1 = sd[0], s2 = sd[1];
  const cov = r*s1*s2;
  const a11 = s1, a21 = cov/s1, a22 = Math.sqrt(s2*s2 - a21*a21);
  const z1 = randn_bm(), z2 = randn_bm();
  const x = mu[0] + a11*z1;
  const y = mu[1] + a21*z1 + a22*z2;
  return [x, y];
}

function makeTraces() {
  return Object.keys(speciesDefs).map(k => ({
    name: k.charAt(0).toUpperCase() + k.slice(1),
    x: samples[k].map(p => p[0]),
    y: samples[k].map(p => p[1]),
    mode: 'markers',
    marker: { color: speciesDefs[k].color, size:8, opacity:0.85 },
    type: 'scatter'
  }));
}

function redraw() {
  const layout = {
    title: 'Body weight vs Daily energy requirements (all species)',
    xaxis: { title: 'Body weight (units)' },
    yaxis: { title: 'Daily energy requirement (units)' },
    legend: { orientation: 'h' },
    margin: { t:40 }
  };
  Plotly.react('plot', makeTraces(), layout, {responsive:true});
}

function pearsonR(xs, ys) {
  const n = xs.length;
  if (n<2) return NaN;
  const meanX = xs.reduce((a,b)=>a+b,0)/n;
  const meanY = ys.reduce((a,b)=>a+b,0)/n;
  let num=0, sx=0, sy=0;
  for(let i=0;i<n;i++){
    const dx = xs[i]-meanX, dy = ys[i]-meanY;
    num += dx*dy; sx += dx*dx; sy += dy*dy;
  }
  return num/Math.sqrt(sx*sy);
}

function testCorrelation(xs, ys) {
  const n = xs.length;
  if(n<3) return { r:NaN, p:NaN, t:NaN, df:n-2 };
  const r = pearsonR(xs, ys);
  const df = n-2;
  const t = r*Math.sqrt(df/(1-r*r));
  const cdf = jStat.studentt.cdf(Math.abs(t), df);
  const p = 2*(1-cdf);
  return { r, p, t, df };
}

window.onload = function(){
  const speciesSelect = document.getElementById('speciesSelect');
  const collectBtn = document.getElementById('collectBtn');
  const collect10Btn = document.getElementById('collect10Btn');
  const testBtn = document.getElementById('testBtn');
  const resetSpeciesBtn = document.getElementById('resetSpeciesBtn');
  const resetAllBtn = document.getElementById('resetAllBtn');
  const statsOutput = document.getElementById('statsOutput');

  collectBtn.onclick = ()=>{
    const s = speciesSelect.value;
    const def = speciesDefs[s];
    samples[s].push(sampleBivariate(def.mu, def.sd, def.r_true));
    redraw();
  };

  collect10Btn.onclick = ()=>{
    const s = speciesSelect.value;
    const def = speciesDefs[s];
    for(let i=0;i<10;i++) samples[s].push(sampleBivariate(def.mu, def.sd, def.r_true));
    redraw();
  };

  resetSpeciesBtn.onclick = ()=>{
    const s = speciesSelect.value;
    samples[s] = [];
    statsOutput.innerHTML = `Reset data for <b>${s}</b>.`;
    redraw();
  };

  resetAllBtn.onclick = ()=>{
    Object.keys(samples).forEach(k=>samples[k]=[]);
    statsOutput.innerHTML = 'Reset ALL data.';
    redraw();
  };

  testBtn.onclick = ()=>{
    const s = speciesSelect.value;
    const pts = samples[s];
    const n = pts.length;
    if(n<3){ statsOutput.innerHTML=`Need at least 3 points for <b>${s}</b>. Currently ${n}.`; return;}
    const xs = pts.map(p=>p[0]), ys=pts.map(p=>p[1]);
    const res = testCorrelation(xs, ys);
    statsOutput.innerHTML=`<b>Species:</b> ${s.toUpperCase()} | <b>n</b>=${n} | <b>r</b>=${res.r.toFixed(3)} | <b>t</b>=${res.t.toFixed(2)} (df=${res.df}) | <b>p</b>=${res.p.toExponential(2)}<br><em>True correlation:</em> r=<b>${speciesDefs[s].r_true.toFixed(2)}</b>`;
  };

  redraw();
};