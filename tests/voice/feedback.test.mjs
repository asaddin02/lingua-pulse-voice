import test from 'node:test';
import assert from 'node:assert/strict';
import {differences, coaching} from '../../public/practice/compare.mjs';
import {recordingHint} from '../../public/practice/recording.mjs';

test('word feedback follows spoken order and preserves repeated words', () => {
  assert.deepEqual(differences("I'm very, very happy!", 'im very happy'), [{target:'very', heard:''}]);
  assert.deepEqual(differences('I think so.', 'I sink so'), [{target:'think', heard:'sink'}]);
  assert.match(coaching(differences('I think so.', 'I sink so')[0]), /θ/);
  assert.deepEqual(differences('I agree', 'I really agree'), [{target:'', heard:'really'}]);
  assert.deepEqual(differences('Hello!', 'hello'), []);
});
test('audio feedback distinguishes low volume, internal pauses and trailing silence', () => {
  const silence = new Float32Array(1600);
  const voiced = new Float32Array(400).fill(0.2);
  assert.match(recordingHint(silence, 1000), /kecil/);
  assert.match(recordingHint([...voiced,...silence,...voiced], 1000), /1,6/);
  assert.equal(recordingHint([...silence,...voiced,...silence], 1000), '');
});
