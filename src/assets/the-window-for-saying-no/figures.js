/* Progressive enhancement; all figures have an informative static fallback. */
(() => {
  function init() {
    document.querySelectorAll('.log004-figures').forEach(root => {
      const risk = root.querySelector('#log004-fig03');
      if (risk) {
        const input = risk.querySelector('input[type=range]');
        const cumulative = (p, t) => -Math.expm1(t * Math.log1p(-p));
        const percent = n => (100*n).toFixed(1) + '%';
        function updateRisk() {
          const rate = Number(input.value), p = rate / 100;
          risk.querySelector('[data-risk-value]').textContent = rate.toFixed(1) + '%';
          risk.querySelector('[data-risk-legend]').textContent = rate.toFixed(1) + '% annual risk';
          risk.querySelectorAll('[data-risk-years]').forEach(el => {
            el.textContent = percent(cumulative(p, Number(el.dataset.riskYears)));
          });
          risk.querySelectorAll('svg[data-risk-plot]').forEach(svg => {
            const [x,y,w,h] = svg.dataset.riskPlot.split(',').map(Number);
            const point = t => [x+w*t/100, y+h*(1-cumulative(p,t))];
            const d = Array.from({length:201}, (_,i) => point(i/2).map(v=>v.toFixed(2)).join(' ')).join(' L');
            svg.querySelector('[data-risk-curve]').setAttribute('d','M'+d);
            svg.querySelectorAll('[data-risk-point]').forEach(el => {
              const [px,py] = point(Number(el.dataset.riskPoint));
              el.setAttribute('cx',px); el.setAttribute('cy',py);
            });
            svg.querySelectorAll('[data-risk-label]').forEach(el => {
              const t=Number(el.dataset.riskLabel), [px,py]=point(t);
              el.setAttribute('x',px-7); el.setAttribute('y', Math.max(y+12,py-10));
              el.textContent=percent(cumulative(p,t));
            });
          });
        }
        input.addEventListener('input', updateRisk);
        updateRisk();
        risk.querySelector('[data-risk-controls]').hidden=false;
      }
      const windowFig=root.querySelector('#log004-fig05');
      if (windowFig) {
        const buttons=[...windowFig.querySelectorAll('[data-scenario]')];
        function selectScenario(key) {
          buttons.forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.scenario===key)));
          windowFig.querySelectorAll('[data-window-scenario]').forEach(panel=>panel.hidden=panel.dataset.windowScenario!==key);
        }
        buttons.forEach(btn=>btn.addEventListener('click',()=>selectScenario(btn.dataset.scenario)));
        selectScenario('a');
        windowFig.querySelector('[data-scenario-controls]').hidden=false;
      }
    });
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init); else init();
})();