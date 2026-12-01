// Measure 20 ms windows. Trim leading and trailing silence before reporting pauses.
export function recordingHint(samples, rate) {
  const step = Math.max(1, Math.round(rate * 0.02));
  const energy = [];
  let peak = 0;
  for (let i = 0; i < samples.length; i += step) {
    const end = Math.min(i + step, samples.length);
    let sum = 0;
    for (let j = i; j < end; j++) sum += samples[j] * samples[j];
    const rms = Math.sqrt(sum / (end - i));
    energy.push(rms);
    peak = Math.max(peak, rms);
  }
  if (peak < 0.009) return 'Volume rekaman sangat kecil. Coba dekatkan mikrofon.';
  const threshold = Math.max(0.006, peak * 0.07);
  let last = -1, longest = 0;
  for (let i = 0; i < energy.length; i++) {
    if (energy[i] < threshold) continue;
    if (last !== -1) longest = Math.max(longest, i - last - 1);
    last = i;
  }
  if (longest * 0.02 >= 1.2) {
    const seconds = (longest * 0.02).toLocaleString('id-ID', {maximumFractionDigits: 1});
    return 'Terdapat jeda sekitar '+seconds+' detik di tengah rekaman. Dengarkan letak jeda pada contoh, lalu bandingkan.';
  }
  return '';
}
