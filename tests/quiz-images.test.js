const assert = require('node:assert/strict');
const { readdirSync } = require('node:fs');
const { basename, dirname, resolve } = require('node:path');
const test = require('node:test');
const questions = require('../questions.js');

test('each picture choice names an existing image with the exact filename', () => {
  const root = resolve(__dirname, '..');
  for (const question of questions.filter(q => q.type === 'image-answer')) {
    for (const answer of question.answers) {
      const choice = question.id + ' / ' + answer.caption;
      assert.ok(answer.image, choice + ' needs an image');
      const path = resolve(root, answer.image);
      assert.ok(readdirSync(dirname(path)).includes(basename(path)), choice + ' points to ' + answer.image);
    }
  }
});
