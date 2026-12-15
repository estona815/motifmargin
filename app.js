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
    find('inputs').reset();
    modeControls[0].checked = true;
    render();
  });
  find('measure').open = !window.matchMedia('(max-width:680px)').matches;
  document.querySelector('.method-link').addEventListener('click',() => { find('method').open = true; });
  if (location.hash === '#method') find('method').open = true;
  window.addEventListener('resize',() => {
    scheduleFabric();
    if (current) setRuler(current.total);
  });
  render();
}());
