const assert = require('node:assert/strict');
const { readFileSync, statSync } = require('node:fs');
const { resolve } = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const root = resolve(__dirname, '../sw-prototypes/forge');
const code = ['catalog.js', 'journey.js', 'challenges.js', 'ships.js', 'droid-model.js'].map(file => readFileSync(resolve(root, file), 'utf8')).join('\n');
const { journeyWorlds, templeFor, beaconColors, crystals, personality, welcome,
  ringSolution, turnRings, scrambleRings, echoPattern, practiceRules, maxTrainingTier, flightDeck, droidKits, droidMounts } = vm.runInNewContext(
  code + `\n({ journeyWorlds, templeFor, beaconColors, crystals, personality, welcome,
  ringSolution, turnRings, scrambleRings, echoPattern, practiceRules, maxTrainingTier, flightDeck, droidKits, droidMounts })`,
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

test('the four revised landmarks and flight deck have matching artwork', () => {
  const locations = ['Lars Homestead', 'Jedi Temple & Galactic Senate', 'Fortress Vader', 'Nightsister Forest'];
  [0, 2, 5, 10].forEach((id, index) => {
    assert.equal(journeyWorlds[id][4], locations[index]);
    assert.equal(templeFor(id).url, 'art/landmarks.webp');
    assert.equal(templeFor(id).quadrant, index);
  });
  assert.equal(flightDeck.length, 4);
  for (const [, file] of flightDeck) assert.ok(statSync(resolve(root, 'art/ship-' + file + '.webp')).size > 0);
});

test('droid kits have thumbnails, fallback layers and compatible head sockets', () => {
  assert.equal(droidKits.length, 31);
  for (const [body, [head, optic]] of droidKits.entries()) {
    assert.equal(droidMounts[head].length, 3);
    for (const part of ['body-' + body, 'head-' + head, 'optic-' + optic]) {
      for (const prefix of ['bot-', 'bot-flat-']) {
        assert.ok(statSync(resolve(root, 'art', prefix + part + '.webp')).size);
      }
    }
  }
  // B1, K-2SO, B2, Droideka and 2-1B have different head shapes and optics.
  for (const part of [0, 1]) {
    assert.equal(new Set([7, 11, 20, 21, 23].map(index => droidKits[index][part])).size, 5);
  }
});

test('Courage adds a note per round and neighboring cues remain distinct', () => {
  for (let round = 0; round < 3; round++) {
    const cues = echoPattern(round);
    assert.equal(cues.length, 3 + round);
    assert.equal(new Set(cues).size, 3);
    cues.forEach((n, i) => {
      assert.ok([0, 1, 2].includes(n));
      assert.notEqual(n, cues[i - 1]);
    });
  }
});

test('Wisdom hints solve all 64 ring configurations and the starting puzzle needs at least six moves', () => {
  assert.deepEqual(Array.from(turnRings([0, 0, 0], 0)), [1, 1, 0]);
  assert.deepEqual(Array.from(turnRings([0, 0, 0], 1)), [0, 1, 1]);
  for (let i = 0; i < 64; i++) {
    const rings = [i % 4, i >> 2 & 3, i >> 4];
    const solution = ringSolution(rings);
    assert.ok(solution.length <= 9);
    assert.ok(solution.reduce(turnRings, rings).every(value => value % 4 === 0));
    assert.ok(ringSolution(scrambleRings()).length >= 6);
  }
});

test('every new rank and wave tightens timing, and Slow mode always helps', () => {
  for (let rank = 0; rank <= maxTrainingTier; rank++) {
    for (let wave = 0; wave < 3; wave++) {
      const normal = practiceRules(rank, wave, false);
      const easy = practiceRules(rank, wave, true);
      assert.ok(normal.window >= 650 && normal.window < easy.window);
      assert.ok(normal.drift > easy.drift);
      if (wave > 0) {
        const previous = practiceRules(rank, wave - 1, false);
        assert.ok(normal.window < previous.window);
        assert.ok(normal.decoys > previous.decoys);
        assert.ok(normal.blocks > previous.blocks);
      }
      if (rank > 0) assert.ok(normal.window < practiceRules(rank - 1, wave, false).window);
    }
  }
});
