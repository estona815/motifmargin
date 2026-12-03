/* Procedural straight-repeat textile. Vertical position is measured along the roll. */
(function () {
  'use strict';
  const linen = [221, 207, 174], rust = [166, 75, 47], ink = [49, 74, 66];
  const sage = [139, 151, 123], light = [231, 222, 191], ochre = [193, 153, 96];
  function stripe(phase, x) {
    if (phase < .055 || (phase > .92 && phase < .944)) return rust;
    if (phase < .075 || (phase > .12 && phase < .14) || (phase > .87 && phase < .885)) return ochre;
    if (phase > .205 && phase < .235) return ink;
    if (phase > .255 && phase < .275) return sage;
    if (phase > .31 && phase < .55) {
      const along = (x % 42) / 42;
      const diamond = Math.abs(along - .5) * 2 + Math.abs(phase - .43) / .10;
      if (diamond > .75 && diamond < 1.02) return light;
      if (diamond < .26) return ochre;
      return ink;
    }
    if (phase > .565 && phase < .588) return ink;
    if (phase > .615 && phase < .637) return sage;
    if (phase > .69 && phase < .754) return rust;
    if (phase > .766 && phase < .781) return rust;
    return linen;
  }

  function draw(canvas, plan) {
    const bounds = canvas.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const scale = Math.min(window.devicePixelRatio || 1, 1.5);
    const width = Math.round(bounds.width * scale), height = Math.round(bounds.height * scale);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width; canvas.height = height;
    }
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, width, height);
    if (!plan) return;
    const image = ctx.createImageData(width, height);
    const pixels = image.data;
    const side = bounds.width * .057, topEdge = 12, bottomEdge = bounds.height - 12;
    const seam = bounds.width / 2, split = 2.1;
    const innerWidth = seam - split - side;
    const sample = plan.repeat ? Math.min(plan.height, plan.repeat * 1.42) : plan.height;
    const lightAcross = new Float32Array(width), warpX = new Float32Array(width);
    for (let x = 0; x < width; x++) {
      const dx = x / scale;
      const u = (dx < seam ? dx - side : dx - seam - split) / innerWidth;
      const fold = Math.cos(2 * Math.PI * (3 * u + .10 * Math.sin(2 * Math.PI * u)));
      lightAcross[x] = .97 + .068 * fold + .019 * Math.cos(2 * Math.PI * (6 * u + .22));
      warpX[x] = .75 * Math.sin(2 * Math.PI * 3 * u) + .31 * Math.sin(2 * Math.PI * 5 * u);
    }
    let offset = 0;
    for (let y = 0; y < height; y++) {
      const dy = y / scale;
      const fy = Math.floor(dy * 1.05);
      for (let x = 0; x < width; x++) {
        const dx = x / scale;
        const second = dx >= seam;
        const left = second ? seam + split : side;
        const right = second ? bounds.width - side : seam - split;
        const edge = Math.min(dx - left, right - dx);
        const hemEdge = Math.min(dy - topEdge, bottomEdge - dy);
        const fx = Math.floor(dx * 1.08);
        const seed = (Math.imul(fx, 73) ^ Math.imul(fy, 151) ^ Math.imul(fx + fy, 199)) & 31;
        const grain = (seed - 15) * .28;
        let rgb, factor, texture;
        if (edge >= 0 && hemEdge >= 0) {
          const rel = (dy - topEdge + warpX[x]) / (bottomEdge - topEdge);
          const position = plan.top + rel * sample + (second ? plan.phase : 0);
          const phase = plan.repeat ? ((position % plan.repeat) + plan.repeat) % plan.repeat / plan.repeat : 0;
          const fabricX = dx - side - (second ? 2 * split : 0);
          rgb = plan.repeat ? stripe(phase, fabricX) : linen;
          factor = lightAcross[x];
          texture = grain + (fx % 3 === 0 ? -9 : 4) + (fy % 3 === 1 ? -7 : 3);
          if ((fx + fy) % 4 === 0) texture += 5;
          if (edge < 1.5 || hemEdge < 1.4) texture += 10;
          if (edge < 3 && (fy % 3 === 0)) texture -= 17;
        } else {
          const distance = Math.max(-edge, -hemEdge, 0);
          const shadow = Math.max(0, 1 - distance / 6) * 18;
          rgb = [221, 213, 194]; factor = 1;
          texture = grain - shadow + (fx % 4 === 0 ? -2 : 0) + (fy % 4 === 0 ? -2 : 0);
        }
        pixels[offset++] = rgb[0] * factor + texture;
        pixels[offset++] = rgb[1] * factor + texture;
        pixels[offset++] = rgb[2] * factor + texture;
        pixels[offset++] = 255;
      }
    }
    ctx.putImageData(image, 0, 0);
  }
  window.MotifFabric = Object.freeze({draw});
}());
