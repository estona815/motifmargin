/* Shared by the offline UI and the dependency-free Node tests. */
(function () {
  'use strict';
  const fields = [
    ['repeat', 'Vertical pattern repeat', 0],
    ['height', 'Finished panel height', 1],
    ['top', 'Top allowance', 0],
    ['bottom', 'Bottom allowance', 0]
  ];

  function parseLength(raw, label, minimum) {
    const text = String(raw ?? '').trim();
    if (!/^(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/.test(text)) {
      throw new Error(label + ' must be a number with up to two decimal places.');
    }
    const [whole, fraction = ''] = text.split('.');
    const units = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
    if (!Number.isSafeInteger(units) || units < minimum || units > 100000) {
      throw new Error(label + ' must be between ' + (minimum / 100) + ' and 1000 cm.');
    }
    return units;
  }

  function calculate(raw, mode = 'matched') {
    const values = {};
    for (const [field, label, minimum] of fields) {
      try {
        values[field] = parseLength(raw[field], label, minimum);
      } catch (error) {
        error.field = field;
        throw error;
      }
    }
    if (mode !== 'matched' && mode !== 'plain') throw new Error('Unknown arrangement.');
    const {repeat, height, top, bottom} = values;
    const length = height + top + bottom;
    const gap = mode === 'matched' && repeat > 0 ? (repeat - length % repeat) % repeat : 0;
    const startB = length + gap;
    const phase = repeat > 0 ? startB % repeat : 0;
    return {repeat, height, top, bottom, length, gap, startB, phase, total: startB + length, mode};
  }

  function format(units) {
    return new Intl.NumberFormat('en', {maximumFractionDigits: 2}).format(units / 100);
  }

  // All lengths in hundredths of a cm. Cover a uniform repeat anywhere
  // in the CLOSED range, including values between input ticks.
  function rollBound(length, low, high) {
    if (![length,low,high].every(Number.isSafeInteger) ||
        length<1 || length>300000 || low<1 || high>100000 || low>high)
      throw new RangeError('Invalid cut length or repeat interval');
    const n = Math.ceil(length / high);
    // With n repeats the furthest possible start is n * high.
    // Below length/n, n+1 repeats can approach (n+1)*length/n.
    // Later jumps are smaller. Equality at low excludes that left limit.
    const endpoint = length + n * high;
    return n * low < length ?
      Math.max(endpoint, 2 * length + Math.ceil(length / n)) : endpoint;
  }
  const api = Object.freeze({calculate, format, rollBound});
  if (typeof module === 'object' && module.exports) module.exports = api;
  else window.CutMath = api;
}());
