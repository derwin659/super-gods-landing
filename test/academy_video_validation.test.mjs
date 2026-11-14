import test from 'node:test';
import assert from 'node:assert/strict';
import { academyVideoValidation } from '../src/utils/academyVideoValidation.js';
const mp4 = { name: 'tutorial.MP4', type: 'video/mp4', size: 35 * 1024 * 1024 };
test('accepts an MP4 at the 35 MB boundary', () => {
  assert.equal(academyVideoValidation(mp4), '');
});
test('explains oversize files with their actual size', () => {
  assert.match(academyVideoValidation({ ...mp4, size: 40 * 1024 * 1024 }), /40.0 MB.*35 MB/);
  assert.notEqual(academyVideoValidation({ ...mp4, size: mp4.size + 1 }), '');
});
test('distinguishes unsupported formats from size failures', () => {
  assert.match(academyVideoValidation({ ...mp4, name: 'tutorial.mov', type: 'video/quicktime' }), /formato MP4/);
  assert.match(academyVideoValidation({ ...mp4, type: '' }), /no se reconoce/);
  assert.match(academyVideoValidation(null), /Selecciona/);
});
