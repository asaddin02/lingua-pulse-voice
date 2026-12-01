// Align in speaking order so a missing word does not shift every following word.
function words(text) {
  return text.toLowerCase().replace(/[’']/g, '').match(/[a-z0-9]+/g) || [];
}
export function differences(expected, transcript) {
  const target = words(expected);
  const heard = words(transcript).slice(0, 256);
  const rows = Array.from({length: target.length + 1}, () => Array(heard.length + 1));
  rows[0] = heard.map((_, j) => j).concat(heard.length);
  for (let i = 1; i <= target.length; i++) {
    rows[i][0] = i;
    for (let j = 1; j <= heard.length; j++) {
      rows[i][j] = Math.min(rows[i-1][j]+1, rows[i][j-1]+1,
        rows[i-1][j-1]+Number(target[i-1] !== heard[j-1]));
    }
  }
  const edits = [];
  let i = target.length, j = heard.length;
  while (i || j) {
    if (i && j && rows[i][j] === rows[i-1][j-1]+Number(target[i-1] !== heard[j-1])) {
      if (target[i-1] !== heard[j-1]) edits.push({target:target[i-1], heard:heard[j-1]});
      i--; j--;
    } else if (i && rows[i][j] === rows[i-1][j]+1) {
      edits.push({target:target[--i], heard:''});
    } else {
      edits.push({target:'', heard:heard[--j]});
    }
  }
  return edits.reverse();
}
export function coaching(edit) {
  if (!edit) return 'Semua kata cocok dengan transkrip. Putar rekamanmu dan bandingkan tekanan kata dengan contoh.';
  if (!edit.target) return 'Ada kata tambahan “'+edit.heard+'” di transkrip. Dengarkan kembali kalimat contoh.';
  const observation = edit.heard ? 'Untuk “'+edit.target+'”, yang terdengar “'+edit.heard+'”. ' :
    'Kata “'+edit.target+'” belum terdengar. ';
  if (/^(think|three|thank|thin|through|thought)/.test(edit.target)) {
    return observation+'Untuk bunyi /θ/, letakkan ujung lidah sedikit di antara gigi dan alirkan udara perlahan.';
  }
  if (/^v/.test(edit.target)) return observation+'Untuk bunyi /v/, sentuhkan gigi atas ke bibir bawah dan getarkan suara.';
  return observation+'Dengarkan kata ini, lalu ulangi kalimatnya.';
}
