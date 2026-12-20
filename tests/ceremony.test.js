const assert = require('node:assert/strict');
const { readFileSync, statSync } = require('node:fs');
const { resolve } = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const root = resolve(__dirname, '../sw-prototypes/forge');
const code = ['catalog.js', 'journey.js'].map(file => readFileSync(resolve(root, file), 'utf8')).join('\n');
const { journeyWorlds, templeFor, beaconColors, crystals, personality, welcome } = vm.runInNewContext(
  code + '\n({ journeyWorlds, templeFor, beaconColors, crystals, personality, welcome })',
  { asset: path => path }
);

test('existing Droid Bay saves retain their homeworld and default crystal', () => {
  const original = ['Tatooine/Blue', 'Naboo/Green', 'Coruscant/Purple', 'Mandalore/White'];
  const names = Array.from(journeyWorlds.slice(0, 4), ([world, gem]) => world + '/' + crystals[gem][0]);
  assert.deepEqual(names, original);
  assert.equal(personality({}), 'Curious');
});

test('each world has a different landing scene, globe, thumbnail and three playable beacons', () => {
  const halls = new Set();
  const names = new Set();
  assert.equal(journeyWorlds.length, 20);
  journeyWorlds.forEach(([name, gem], i) => {
    names.add(name);
    const { url, quadrant } = templeFor(i);
    assert.ok(quadrant >= 0 && quadrant < 4, name);
    halls.add(url + '/' + quadrant);
    for (const file of [url, 'art/orbit-' + i + '.webp', 'art/world-' + i + '.webp']) {
      assert.ok(statSync(resolve(root, file)).size > 0, name + ' needs ' + file);
    }
    const choices = beaconColors(i);
    assert.equal(new Set(choices).size, 3, name);
    assert.equal(choices[1], gem, name);
    assert.ok(choices.every(id => crystals[id]), name);
  });
  assert.equal(halls.size, journeyWorlds.length);
  assert.equal(names.size, journeyWorlds.length);
});

test('personality changes the greeting and a remembered rescue is recalled', () => {
  assert.equal(new Set(['Brave', 'Curious', 'Goofy'].map(trait => welcome({ trait }))).size, 3);
  assert.match(welcome({ memory: { rescued: true } }), /glider/);
});
