(function () {
  'use strict';
  const find = id => document.getElementById(id);
  const fields = ['repeat','height','top','bottom'];
  const modeControls = Array.from(document.querySelectorAll('[name="mode"]'));
  const canvas = find('fabric'), caption = find('swatch-note'), errorText = find('input-error');
  const cm = value => CutMath.format(value) + ' cm';
  let current = null, pendingFrame = 0;
  function scheduleFabric() {
    cancelAnimationFrame(pendingFrame);
    pendingFrame = requestAnimationFrame(() => MotifFabric.draw(canvas, current));
  }
  function setMetric(id, units) {
    const el = find(id);
    if (units == null) { el.textContent = '—'; return; }
    const label = document.createElement('small');
    label.textContent = 'cm';
    el.replaceChildren(CutMath.format(units) + ' ', label);
  }
  function setRuler(total) {
    const rule = find('ruler');
    rule.replaceChildren();
    const tickCount = rule.clientWidth < 460 ? 3 : 6;
    const desired = total / tickCount;
    const power = 10 ** Math.floor(Math.log10(desired));
    const step = Math.max(1, [1, 2, 5, 10].find(unit => unit * power >= desired) * power);
    const positions = [0];
    for (let i = step; i < total - step * .52; i += step) positions.push(Math.round(i));
    positions.push(total);
    for (const value of positions) {
      const tick = document.createElement('span');
      tick.style.left = value / total * 100 + '%';
      tick.textContent = CutMath.format(value) + (value === total ? ' cm' : '');
      rule.append(tick);
    }
    // Keep the exact total and origin. Skip only interior labels that collide.
    const labels = Array.from(rule.children);
    const rects = labels.map(label => label.getBoundingClientRect());
    let limit = rects[rects.length - 1].left - 6;
    for (let i = labels.length - 2; i > 0; i--) {
      if (rects[i].right > limit || rects[i].left < rects[0].right + 6) {
        labels[i].remove();
      } else {
        limit = rects[i].left - 6;
      }
    }
  }
  const stock = document.createElement('details');
  stock.className = 'method';
  stock.id = 'stock';
  stock.innerHTML = '<summary>What fits on my roll?<span aria-hidden="true">+</span></summary>' +
    '<div><label for="available">Usable fabric left on the roll (cm)</label>' +
    '<div class="field" style="max-width:220px"><input id="available" type="number" min="0" max="6000" step="0.01" value="340" inputmode="decimal"><span>cm</span></div>' +
    '<div role="status"><p id="fits"></p><p id="keep-height" style="border-left:3px solid var(--green);padding-left:12px"></p><p id="ceiling" style="color:var(--green);font-weight:700"></p><p id="next-size"></p></div>' +
    '<button type="button" class="reset" style="min-height:44px" id="use-size">Use this height</button>' +
    '<p>Both panels keep the same allowances. The maximum uses the current arrangement and the planner’s 1,000 cm height limit. Reserve any extra fabric for trimming before entering the usable length.</p></div>';
  find('method').before(stock);

  const mark = find('first-cut');
  const group = document.createElement('div');
  group.style.minWidth = '0';
  mark.before(group);
  const rollCheck = document.createElement('button');
  rollCheck.type = 'button';
  rollCheck.id = 'check-roll';
  rollCheck.setAttribute('aria-controls','stock');
  rollCheck.style.cssText = 'display:flex;gap:10px;align-items:center;justify-content:space-between;width:100%;min-height:44px;margin-top:5px;padding:9px 14px;border:0;border-radius:4px;text-align:left;font:600 14px/1.4 var(--sans);cursor:pointer';
  const balance = document.createElement('span');
  balance.setAttribute('role','status');
  const edit = document.createElement('span');
  edit.style.cssText = 'text-decoration:underline;white-space:nowrap';
  edit.textContent = 'Edit roll';
  rollCheck.append(balance,edit);
  group.append(mark,rollCheck);
  rollCheck.onclick = () => {
    stock.open = true;
    find('available').focus();
    find('available').scrollIntoView({block:'center'});
  };
  let exampleRoll = true;
  function showRoll(message,warning){
    balance.textContent = message;
    rollCheck.style.background = warning ? '#f8dfcc' : '#e0eadf';
    rollCheck.style.color = warning ? '#752e14' : '#224438';
  }

  // Compare nearby measurements without changing the selected cut positions.
  const nearby = document.createElement('p');
  nearby.id = 'repeat-check';
  nearby.setAttribute('role','status');
  nearby.style.cssText = 'margin:8px 0 0;font:500 13px/1.45 var(--sans);overflow-wrap:anywhere;white-space:pre-line';
  group.append(nearby);
  function repeatCheck(plan, available) {
    if (!plan.repeat || plan.mode !== 'matched') return '';
    const low = Math.max(1, plan.repeat - 10), high = Math.min(100000, plan.repeat + 10);
    let worst = plan.total, at = plan.repeat;
    for (let r = low; r <= high; r++) {
      const used = Math.ceil(plan.length / r) * r + plan.length;
      if (used > worst) { worst = used; at = r; }
    }
    const prefix = 'Repeat check · '+cm(low)+' to '+cm(high)+' in 0.01 cm steps. ';
    const result = worst > available ? 'Short by '+cm(worst-available)+' at most.' :
      'All sampled values fit.';
    const bound = CutMath.rollBound(plan.length, low, high);
    const gap = bound - available;
    const continuous = 'For any uniform repeat in this range, including between steps, allow '+
      cm(bound)+' (rounded up). '+(gap>0 ? 'Short by '+cm(gap)+' for full coverage.' : 'Range covered.');
    const fit = largest(plan, available, [low, high]);
    const limit = fit.height
      ? 'Maximum finished height across the range: '+cm(fit.height)+' per panel.'+
        (fit.next===null ? ' Planner limit reached.' :
          ' At '+cm(fit.height+1)+', allow '+cm(fit.next)+'.')
      : 'No positive height covers this range. Even 0.01 cm needs '+cm(fit.next)+'.';
    return prefix+'Sample peak: '+cm(worst)+' at '+cm(at)+'. '+result+'\n'+continuous+
      '\n'+limit+' Recheck the repeat before marking panel B.';
  }

  const printButton = document.createElement('button');
  printButton.type = 'button';
  printButton.id = 'print-plan';
  printButton.className = 'reset';
  printButton.textContent = 'Print cut sheet';
  printButton.addEventListener('click', () => window.print());
  stock.before(printButton);
  const paper = document.createElement('section');
  paper.id = 'cut-sheet';
  document.body.append(paper);
  function prepareSheet() {
    render();
    paper.replaceChildren();
    function line(tag, text) {
      const el = document.createElement(tag);
      el.textContent = text;
      paper.append(el);
    }
    line('h1','MotifMargin / Cut sheet');
    if (!current || find('available').getAttribute('aria-invalid') === 'true') {
      line('h2','Do not cut');
      line('p', current ? 'Correct the usable roll length before printing.' : errorText.textContent);
      return;
    }
    const p = current;
    const stockLength = Math.round(Number(find('available').value)*100);
    const delta = stockLength - p.total;
    line('h2', delta < 0 ? 'Short by '+cm(-delta)+' / Do not cut' : cm(delta)+' left after both panels');
    line('p',exampleRoll
      ? 'Example roll: '+cm(stockLength)+'. Enter your usable length before cutting.'
      : 'Entered roll: '+cm(stockLength)+'. Check against your fabric before cutting.');
    line('p','Required: '+cm(p.total)+' / '+find('arrangement').textContent);
    line('h3','Panel B starts at '+cm(p.startB));
    line('p','Measure from the beginning of the usable roll, with both panels facing the same direction.');
    const table = document.querySelector('.plan table').cloneNode(true);
    table.querySelectorAll('i, caption').forEach(el=>el.remove());
    table.querySelectorAll('[id]').forEach(el=>el.removeAttribute('id'));
    paper.append(table);
    line('p','Between panels: '+cm(p.gap)+' offcut. Cut length per panel: '+cm(p.length)+'.');
    if (nearby.textContent) line('p', nearby.textContent);
    line('h3','Measurements used');
    line('p','Finished height: '+cm(p.height)+' / Top: '+cm(p.top)+' / Bottom: '+cm(p.bottom));
    line('p','Vertical repeat: '+cm(p.repeat)+'. '+caption.textContent);
    line('p','Check the repeat before cutting. Allow separately for shrinkage, damaged ends and squaring. Straight repeats only. This sheet is not to scale.');
  }
  window.addEventListener('beforeprint',prepareSheet);
  function largest(plan, available, interval = null) {
    const hems = plan.top + plan.bottom;
    const step = plan.mode === 'matched' ? plan.repeat : 0;
    function cost(height) {
      const length = height + hems;
      // Every fixed repeat costs at least as much for a longer panel.
      // Their upper bound is nondecreasing too.
      if (interval) return CutMath.rollBound(length, interval[0], interval[1]);
      return length + (step ? Math.ceil(length / step) * step : length);
    }
    // Cost is nondecreasing even where the next whole repeat adds a step.
    let low = 0, high = 100001;
    while (low + 1 < high) {
      const mid = Math.floor((low + high) / 2);
      if (cost(mid) <= available) low = mid;
      else high = mid;
    }
    return {height:low, used:low ? cost(low) : 0, next:low===100000 ? null : cost(low+1)};
  }
  function refreshStock() {
    const field = find('available'), button = find('use-size');
    const raw = field.value;
    const valid = /^(?:[0-9]+(?:[.][0-9]{0,2})?|[.][0-9]{1,2})$/.test(raw) && Number(raw) <= 6000;
    field.setAttribute('aria-invalid',String(!valid));
    nearby.hidden = true;
    nearby.textContent = '';
    button.hidden = true;
    button.style.display = 'none';
    button.onclick = null;
    find('keep-height').textContent = find('ceiling').textContent = find('next-size').textContent = '';
    find('keep-height').hidden = true;
    if (!current || !valid) {
      showRoll(!valid ? 'Check roll length before cutting.' : 'Roll fit unknown. Check measurements.',true);
      find('fits').textContent = !valid ? 'Enter 0 to 6,000 cm with up to two decimal places.' : 'Correct the measurements first.';
      return;
    }
    const available = Math.round(Number(raw)*100);
    nearby.textContent = repeatCheck(current, available);
    nearby.hidden = !nearby.textContent;
    nearby.style.color = nearby.textContent.includes('Short by') ? '#8a361c' : '#224438';
    const mode = current.mode === 'matched' ? 'Matched' : 'End to end';
    const delta = available-current.total, best = largest(current,available);
    const label = (exampleRoll ? 'Example roll' : 'Roll')+' · '+cm(available);
    showRoll(label+' · '+(delta<0 ? 'Short by '+cm(-delta)+' / Do not cut' :
      delta===0 ? 'Exact fit, no spare fabric' : cm(delta)+' left'),delta<0);
    find('fits').textContent = mode+' · Current plan '+(delta<0?'needs '+cm(-delta)+' more.':'fits with '+cm(delta)+' left.');
    // Compare only the requested height. The maximum below is a separate choice.
    const phase = current.repeat ? current.length % current.repeat : 0;
    const plain = current.length * 2;
    const matched = plain + (phase ? current.repeat - phase : 0);
    const comparison = find('keep-height');
    const keep = 'Keep '+cm(current.height)+' per panel? ';
    comparison.hidden = false;
    if (available < plain) {
      comparison.textContent = keep+'Neither arrangement fits. Even end to end needs '+cm(plain-available)+' more.';
    } else if (!phase) {
      comparison.textContent = keep+'Both use '+cm(plain)+'. '+(current.repeat?'The raw cut spans whole repeats, so the motifs already align.':'No pattern repeat is set.');
    } else if (available < matched) {
      comparison.textContent = keep+'Only end to end fits. It uses '+cm(plain)+' and leaves '+cm(available-plain)+'. Panel B starts '+cm(phase)+' into the repeat. Matching needs '+cm(matched-available)+' more than you have.';
    } else {
      comparison.textContent = keep+'Both fit. Matching leaves '+cm(available-matched)+'. End to end leaves '+cm(available-plain)+', with panel B starting '+cm(phase)+' into the repeat.';
    }
    if (!best.height) {
      find('ceiling').textContent = 'No positive height fits. Even 0.01 cm panels need '+cm(best.next)+'.';
      return;
    }
    find('ceiling').textContent = 'Maximum finished height per panel'+(current.mode==='matched' && current.repeat?' at the selected repeat':'')+' · '+cm(best.height);
    find('next-size').textContent = 'This pair uses '+cm(best.used)+' and leaves '+cm(available-best.used)+'. '+
      (best.height===100000?'Planner height limit reached.':'At '+cm(best.height+1)+' per panel, the pair needs '+cm(best.next)+'.');
    if (best.height!==current.height) {
      button.hidden = false;
      button.style.display = 'inline-flex';
      button.textContent = 'Use '+cm(best.height)+' per panel';
      button.onclick = () => {
        find('height').value = String(best.height/100);
        remember();
        render();
        find('ceiling').tabIndex = -1;
        find('ceiling').focus();
      };
    }
  }
  find('available').addEventListener('input',() => { exampleRoll = false; refreshStock(); });
  function render() {
    for (const field of fields) {
      find(field).removeAttribute('aria-invalid');
      if (field === 'repeat') find(field).setAttribute('aria-describedby','repeat-tip');
      else find(field).removeAttribute('aria-describedby');
    }
    errorText.hidden = true;
    let mode = modeControls.find(input => input.checked).value;
    try {
      current = CutMath.calculate(Object.fromEntries(fields.map(field => [field,find(field).value])),mode);
    } catch (error) {
      current = null;
      const field = find(error.field);
      if (field) {
        field.setAttribute('aria-invalid','true');
        field.setAttribute('aria-describedby', error.field === 'repeat' ? 'repeat-tip input-error' : 'input-error');
      }
      errorText.textContent = error.message;
      errorText.hidden = false;
    }
    scheduleFabric();
    find('unavailable').hidden = !!current;
    find('roll-group').hidden = !current;
    refreshStock();
    const plan = current;
    setMetric('primary-cut',plan?.startB);
    setMetric('total',plan?.total); setMetric('gap',plan?.gap); setMetric('length',plan?.length);
    for (const [id,value] of Object.entries({'a-start':0,'a-end':plan?.length,'b-start':plan?.startB,'b-end':plan?.total})) {
      find(id).textContent = plan ? cm(value) : '—';
    }
    if (!plan) {
      find('cut-alignment').textContent = 'Awaiting valid measurements';
      find('first-cut').dataset.state = 'invalid';
      caption.textContent = 'Preview paused until the measurements are valid.';
      canvas.setAttribute('aria-label',caption.textContent);
      caption.dataset.state = 'invalid';
      find('arrangement').textContent = 'Awaiting measurements';
      find('result-status').textContent = '';
      return;
    }
    const description = !plan.repeat ? 'Plain fabric has no motif to align.' :
      plan.phase ? 'Panel B starts ' + cm(plan.phase) + ' into the repeat. The seam is offset.' :
      plan.gap ? 'The motifs line up after a ' + cm(plan.gap) + ' offcut between panels.' :
      'The motifs already line up when the panels are cut end to end.';
    const alignment = !plan.repeat ? 'Plain fabric' : plan.phase ? 'Motifs offset' : 'Motifs aligned';
    find('cut-alignment').textContent = alignment;
    find('first-cut').dataset.state = plan.phase ? 'offset' : 'aligned';
    caption.textContent = description; caption.dataset.state = plan.phase ? 'offset' : 'aligned';
    canvas.setAttribute('aria-label','Fabric detail at both finished top edges. ' + description);
    find('arrangement').textContent = mode === 'matched' ? 'Pattern-matched layout' : 'End-to-end layout';
    for (const [id,value] of [['roll-a',plan.length],['roll-b',plan.length],['roll-gap',plan.gap]]) {
      find(id).style.width = value / plan.total * 100 + '%';
    }
    setRuler(plan.total);
    find('result-status').textContent = description + ' Total roll length ' + cm(plan.total) + '. Panel B starts at ' + cm(plan.startB) + '.';
  }
  find('inputs').addEventListener('input',render);
  find('inputs').addEventListener('submit',event => event.preventDefault());
  modeControls.forEach(input => input.addEventListener('change',render));
  find('restore').addEventListener('click',() => {
    exampleRoll = true;
    find('available').value = '340';
    find('inputs').reset();
    modeControls[0].checked = true;
    render();
  });
  // Native history restoration may run after pageshow and skip dynamic inputs.
  // Store only the measurements for this navigation entry, never in the URL.
  const keys = [...fields,'available'];
  function remember() {
    const values = keys.map(id=>find(id).value);
    const mode = modeControls.find(input=>input.checked)?.value;
    try {
      history.replaceState({...history.state,motifPlan:{values,mode,exampleRoll}},'');
    } catch (_) { /* Local viewers may disable history writes. Recompute from the form. */ }
  }
  function restorePlan() {
    const plan = history.state?.motifPlan;
    if (Array.isArray(plan?.values) && plan.values.length === keys.length &&
        plan.values.every(v=>typeof v==='string') && modeControls.some(el=>el.value===plan.mode)) {
      keys.forEach((id,i)=>{if(find(id).value!==plan.values[i])find(id).value=plan.values[i]});
      modeControls.forEach(el=>el.checked=el.value===plan.mode);
      exampleRoll = Boolean(plan.exampleRoll) && find('available').value==='340';
    } else if (find('available').value!=='340') exampleRoll=false;
    render();
  }
  document.addEventListener('input',remember);
  document.addEventListener('change',remember);
  find('restore').addEventListener('click',remember);
  window.addEventListener('pageshow',()=>setTimeout(restorePlan,0));
  window.addEventListener('popstate',()=>setTimeout(restorePlan,0));
  find('measure').open = !window.matchMedia('(max-width:680px)').matches;
  document.querySelector('.method-link').addEventListener('click',() => { find('method').open = true; });
  if (location.hash === '#method') find('method').open = true;
  window.addEventListener('resize',() => {
    scheduleFabric();
    if (current) setRuler(current.total);
  });
  render();
}());
