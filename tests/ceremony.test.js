const assert = require('node:assert/strict');
const { readFileSync, statSync } = require('node:fs');
const { resolve } = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const root = resolve(__dirname, '../sw-prototypes/forge');
const code = ['catalog.js', 'rewards.js', 'journey.js', 'challenges.js', 'ships.js', 'droid-model.js'].map(file => readFileSync(resolve(root, file), 'utf8')).join('\n');
const { journeyWorlds, templeFor, beaconColors, crystals, personality, welcome,
  makeJourneyProfile, trialRules, jediLevel, wardrobe, ringSolution, turnRings, scrambleRings, echoPattern, practiceRules, maxTrainingTier, flightDeck, droidKits, droidMounts } = vm.runInNewContext(
  code + `\n({ journeyWorlds, templeFor, beaconColors, crystals, personality, welcome,
  makeJourneyProfile, trialRules, jediLevel, wardrobe, ringSolution, turnRings, scrambleRings, echoPattern, practiceRules, maxTrainingTier, flightDeck, droidKits, droidMounts })`,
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
  assert.match(welcome({ memory: { rescued: true } }), /Tavi/);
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

test('progress and purchases persist and a locked or duplicate choice costs nothing', () => {
  const saves = new Map();
  const store = { getItem: k => saves.get(k), setItem: (k, v) => saves.set(k, v) };
  const jedi = makeJourneyProfile(store);
  assert.equal(jedi.level, 1);
  assert.equal(jedi.profile.look.Hair, 0);
  assert.equal(jedi.award(30, 15), false);
  assert.equal(jedi.award(30, 20), false);
  assert.equal(jedi.equip('Hair', 1, true), false);
  assert.equal(jedi.award(40, 25), true);
  assert.equal(jedi.level, 2);
  assert.equal(jedi.equip('Hair', 1), false);
  assert.equal(jedi.equip('Hair', 1, true), true);
  assert.equal(jedi.equip('Hair', 1, true), true);
  assert.equal(jedi.equip('Crew', 1, true), true);
  assert.equal(jedi.equip('Robes', 3, true), false);
  const next = makeJourneyProfile(store);
  assert.equal(next.profile.credits, 5);
  assert.equal(next.profile.look.Hair, 1);
  assert.equal(next.profile.look.Crew, 1);
  assert.equal(next.profile.xp, 100);
  assert.equal(jediLevel(10000), 20);
});

test('higher levels tighten trials and every larger ring puzzle is solvable', () => {
  for (let level = 1; level <= 20; level++) {
    const r = trialRules(level);
    if (level > 1) {
      const prev = trialRules(level - 1);
      assert.ok(r.beat < prev.beat && r.sway > prev.sway && r.band < prev.band);
      assert.ok(r.hold > prev.hold && r.stops >= prev.stops);
    }
    assert.equal(echoPattern(r.extra + 2).length, 5 + r.extra);
    const start = scrambleRings(r.stops);
    assert.ok(ringSolution(start, r.stops).length >= 2 * r.stops - 2);
  }
  for (let n = 4; n <= 8; n++) {
    for (let i = 0; i < n ** 3; i++) {
      const start = [i % n, Math.floor(i / n) % n, Math.floor(i / n / n)];
      const moves = ringSolution(start, n);
      assert.ok(moves.reduce(turnRings, start).every(x => x % n === 0));
    }
  }
});

test('the three scout rigs and all six hair styles stay in frame with real geometry', () => {
  const { T, createCaveScout, makeJedi } = vm.runInNewContext(
    ['vendor/three.min.js', 'model.js', 'scout.js', 'jedi.js'].map(file => readFileSync(resolve(root, file), 'utf8')).join('\n') +
      '\n;({T:THREE,createCaveScout,makeJedi})',
    { wardrobe, palette: ['#77eeff'], clamp: (v, a, b) => Math.min(b, Math.max(v, a)) }
  );
  const fit = g => {
    const b = new T.Box3().setFromObject(g, true);
    for (const axis of ['x', 'y']) assert.ok(b.min[axis] >= -3 && b.max[axis] <= 3);
  };
  const assetExists = file => assert.ok(statSync(resolve(root, 'art', file)).size > 0);
  for (let i = 0; i < 3; i++) {
    const root = new T.Group(), pose = createCaveScout(T, root, () => new T.Group(), i);
    for (const n of [0, 1, 2, 3]) {
      pose(.1, n, n === 3 ? .62 : Infinity, Infinity, false);
      fit(root);
    }
    for (let j = 0; j < 7; j++) assetExists('scout-' + (7 * i + j) + '.webp');
  }
  for (let i = 0; i < 6; i++) {
    const root = new T.Group();
    const look = { Hair: i, Face: i, Color: i, Pants: i, Robes: i };
    const pose = makeJedi(T, root, () => new T.Group(), { look, crystal: 0, yaw: .25, tilt: 0 });
    pose(1);
    fit(root);
    for (const file of ['hair-' + i + '.webp', 'padawan-' + i + '.webp', 'cloth-' + i + '.png']) assetExists(file);
  }
});
