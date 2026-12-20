// Numerical proxy for tiled processing. No model inference or external data.
const width = 512;
const tile = 64;
const passes = 6;
const seeds = [7, 11, 19, 23, 31];

function field(seed) {
  return Float64Array.from({ length: width ** 2 }, (_, i) => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    const stripe = ((i % width) + Math.floor(i / width)) % 43 < 12;
    return (stripe ? 200 : 0) + 55 * (seed / 2 ** 32);
  });
}

// Crop to the core after six rounds of averaging a 3x3 neighborhood.
function run(input, size, halo) {
  const output = new Float64Array(input.length);
  let cells = 0;
  for (let y = 0; y < width; y += size) {
    for (let x = 0; x < width; x += size) {
      const left = Math.max(0, x - halo);
      const top = Math.max(0, y - halo);
      const w = Math.min(width, x + size + halo) - left;
      const h = Math.min(width, y + size + halo) - top;
      cells += w * h;
      let data = Float64Array.from({ length: w * h }, (_, i) =>
        input[(top + Math.floor(i / w)) * width + left + i % w]
      );
      let temp = new Float64Array(data.length);
      for (let p = 0; p < passes; p++) {
        for (let j = 0; j < h; j++) {
          for (let i = 0; i < w; i++) {
            const l = Math.max(0, i - 1);
            const r = Math.min(w - 1, i + 1);
            let sum = 0;
            for (let d = -1; d <= 1; d++) {
              const row = Math.min(h - 1, Math.max(0, j + d)) * w;
              sum += data[row + l] + data[row + i] + data[row + r];
            }
            temp[j * w + i] = sum / 9;
          }
        }
        [data, temp] = [temp, data];
      }
      for (let j = 0; j < size; j++) {
        const start = (y + j - top) * w + x - left;
        output.set(data.subarray(start, start + size), (y + j) * width + x);
      }
    }
  }
  return { output, cells };
}

const atSeam = (i) => (i > 0 && i % tile === 0) || (i < width - 1 && (i + 1) % tile === 0);
const samples = seeds.map(field).map((input) => ({ input, reference: run(input, width, 0).output }));
const results = [0, 1, 2, 3, 6].map((halo) => {
  let error = 0, count = 0, cells = 0;
  for (const { input, reference } of samples) {
    const result = run(input, tile, halo);
    cells += result.cells;
    result.output.forEach((value, i) => {
      if (!atSeam(i % width) && !atSeam(Math.floor(i / width))) return;
      error += Math.abs(value - reference[i]);
      count++;
    });
  }
  return { halo, count, mae: error / count, extraPct: 100 * (cells / (samples.length * width ** 2) - 1) };
});
console.table(results.map((r) => ({ ...r, errorReductionPct: 100 * (1 - r.mae / results[0].mae) })));
