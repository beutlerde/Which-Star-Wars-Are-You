const assert = require('node:assert/strict');
const { readFileSync, statSync } = require('node:fs');
const { resolve } = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const root = resolve(__dirname, '../sw-prototypes/forge');
const code = ['catalog.js', 'rewards.js', 'journey.js', 'challenges.js', 'ships.js', 'droid-model.js', 'model.js', 'starcraft.js', 'flight.js', 'hangar.js'].map(file => readFileSync(resolve(root, file), 'utf8')).join('\n');
const { journeyWorlds, templeFor, beaconColors, crystals, personality, welcome,
  flightPanels, cabinTile, rareParts, earnedPart, compatiblePart, buyPart, flightPayout, partList, hullCatalog, shipParts, shipColors, shipPart, readStarship, newStarship, assembleStarship, loadHangar, flightRules, flightLessons,
  droidDesign, droidEdits, factoryDesign, pendingLesson, forceLift, dadCode, readDadCode, makeJourneyProfile, trialRules, jediLevel, wardrobe, ringSolution, turnRings, scrambleRings, echoPattern, practiceRules, maxTrainingTier, flightDeck, droidKits, droidMounts } = vm.runInNewContext(
  code + `\n({ journeyWorlds, templeFor, beaconColors, crystals, personality, welcome,
  flightPanels, cabinTile, rareParts, earnedPart, compatiblePart, buyPart, flightPayout, partList, hullCatalog, shipParts, shipColors, shipPart, readStarship, newStarship, assembleStarship, loadHangar, flightRules, flightLessons,
  droidDesign, droidEdits, factoryDesign, pendingLesson, forceLift, dadCode, readDadCode, makeJourneyProfile, trialRules, jediLevel, wardrobe, ringSolution, turnRings, scrambleRings, echoPattern, practiceRules, maxTrainingTier, flightDeck, droidKits, droidMounts })`,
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

test('scouts, companion models, Jedi hair styles and handstand poses stay in frame', () => {
  const { T, createCaveScout, makeJedi, forceFriend, helmetFriend } = vm.runInNewContext(
    ['vendor/three.min.js', 'model.js', 'scout.js', 'sculpture.js', 'companions.js', 'jedi.js'].map(file => readFileSync(resolve(root, file), 'utf8')).join('\n') +
      '\n;({T:THREE,createCaveScout,makeJedi,forceFriend,helmetFriend})',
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
  for (let i = 1; i < 7; i++) {
    const root = new T.Group(), rig = new T.Group();
    root.add(rig);
    rig.position.y = i === 1 ? -1.55 : -2.24;
    rig.scale.setScalar(i === 1 ? 1.18 : i === 6 ? 1.398 : 1);
    const pose = i === 1 || i === 6 ? forceFriend(T, rig, i === 1) : helmetFriend(T, rig, i);
    for (const t of [0, 2.3]) { pose(t); fit(root); }
    assetExists('crew-' + i + '.webp');
  }
  const pupil = new T.Group();
  const state = { handstand: true, look: { Hair: 0, Face: 0, Color: 0, Pants: 1, Robes: 1 }, crystal: 0 };
  const balance = makeJedi(T, pupil, () => new T.Group(), state);
  for (const lean of [-.384, 0, .384]) {
    state.lean = lean;
    balance(1);
    fit(pupil);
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

test('a Force lift loosens, hovers at full size, then clears before the next turn', () => {
  for (let rock = 0; rock < 3; rock++) {
    assert.equal(forceLift(0, rock).y, 0);
    assert.ok(Math.abs(forceLift(457, rock).y) < .04);
    const hover = forceLift(2350, rock);
    assert.ok(hover.y > 1.1 && hover.y < 1.42 && hover.glow === 1);
    assert.equal(hover.alpha, 1);
    assert.equal(forceLift(3500, rock).done, false);
    assert.ok(Math.abs(forceLift(4380, rock).x) > 5);
    assert.equal(forceLift(4380, rock).done, true);
    assert.equal(forceLift(500, rock, true).x, 0);
    assert.equal(forceLift(500, rock, true).y, 0);
    assert.equal(forceLift(850, rock, true).done, true);
  }
});

test('all phone notes fit the keepsake, including leading zeroes and typo detection', () => {
  const notes = new Set();
  assert.equal(readDadCode('0253'), 'I’m proud of you. You chose kindness. I’m with you, even far away.');
  for (let n = 0; n < 1000; n++) {
    const code = dadCode(...String(n).padStart(3, '0').split('').map(Number));
    const msg = readDadCode(code);
    assert.ok(msg.length && msg.length <= 92);
    notes.add(msg);
    for (let j = 0; j < 4; j++) {
      const invalid = code.slice(0, j) + ((Number(code[j]) + 1) % 10) + code.slice(j + 1);
      assert.equal(readDadCode(invalid), '');
    }
  }
  assert.equal(notes.size, 1000);
  for (const invalid of ['012', 'a234', '12345']) assert.equal(readDadCode(invalid), '');
});

test('a full kit swap or restore is one undo step and keeps the pilot and memories', () => {
  const bot = { ...factoryDesign(0, '#008aff'), shell: '#ba7734', shellSet: true,
    name: 'Buddy', pilot: 'Scout', trait: 'Brave', memory: { level: 4 } };
  const history = droidEdits(bot);
  const apply = design => {
    const before = droidDesign(bot);
    Object.assign(bot, design);
    history.record(before, bot);
  };
  const kit = factoryDesign(6, '#11eebb');
  apply(kit);
  apply(kit);
  bot.memory.lesson = 'handstand';
  Object.assign(bot, history.undo(bot));
  assert.equal(history.canUndo, false);
  assert.equal(bot.shell, '#ba7734');
  assert.equal(bot.shellSet, true);
  assert.equal(bot.body, 0);
  assert.equal(history.canRedo, true);
  Object.assign(bot, history.redo(bot));
  assert.deepEqual(droidDesign(bot), kit);
  apply(history.original);
  Object.assign(bot, history.undo(bot));
  assert.deepEqual(droidDesign(bot), kit);
  apply({ voice: 4 });
  assert.equal(history.canRedo, false);
  assert.equal(history.redo(bot), undefined);
  assert.deepEqual([bot.name, bot.pilot, bot.trait, bot.memory.lesson], ['Buddy', 'Scout', 'Brave', 'handstand']);
  for (const key of ['id', 'name', 'pilot', 'world', 'memory', 'trait']) assert.ok(!(key in history.original));
});

test('all 31 factory restores use their own chassis parts, colors and a fresh paint state', () => {
  droidKits.forEach((kit, body) => {
    const stock = factoryDesign(body, '#42aaff');
    assert.equal(stock.body, body);
    assert.deepEqual([stock.head, stock.optic, stock.gear, stock.finish, stock.shell, stock.stripe], Array.from(kit.slice(0, 6)));
    assert.equal(stock.light, '#42aaff');
    assert.equal(stock.voice, 0);
    assert.ok(!stock.shellSet && !stock.trimSet);
  });
});

test('training only resumes at a known lesson and accepts older saved adventures', () => {
  for (const lesson of ['balance', 'handstand', 'oath']) assert.equal(pendingLesson({ lesson }), lesson);
  for (const save of [undefined, { trained: true }, { lesson: 'dad' }, { lesson: null }, { lesson: ['oath'] }]) {
    assert.equal(pendingLesson(save), null);
  }
});

test('the hangar carries the homeworld fleet and a preview for every selectable part', () => {
  assert.equal(hullCatalog.length, 13);
  assert.equal(new Set(shipParts.hull).size, hullCatalog.length);
  flightDeck.forEach(([name], index) => assert.equal(hullCatalog[index][0], name));
  for (const [key, choices] of Object.entries(shipParts)) {
    choices.forEach((label, i) => {
      if (key !== 'paint') assert.ok(statSync(resolve(root, 'art/yard-' + key + i + '.webp')).size, label);
      const fitted = shipPart(newStarship(), key, i);
      assert.equal(readStarship(fitted)[key], i, label);
      assert.ok(shipColors(fitted).every(color => /^#[0-9a-f]{6}$/i.test(color)));
    });
  }
});

test('ship customization preserves undo history and filters broken local saves', () => {
  const basic = newStarship();
  const royal = shipPart(basic, 'hull', 7);
  assert.equal(basic.hull, 0);
  assert.equal(royal.paint, hullCatalog[7][2]);
  const colors = ['#000000', '#112233', '#445566', '#abcdef'];
  const painted = { ...royal, colors, seat: 1, ornament: 2 };
  const tuned = shipPart(painted, 'engine', 3);
  assert.deepEqual(Array.from(shipColors(tuned).slice(0, 3)), colors.slice(0, 3));
  assert.notEqual(shipColors(tuned)[3], colors[3]);
  assert.equal(shipPart(tuned, 'paint', 0).colors, null);
  assert.equal(readStarship({ ...tuned, colors: ['red'] }).colors, null);
  for (const value of [-1, 0.5, 17, '2', NaN]) assert.equal(readStarship({ ...basic, hull: value }), null);
  const data = loadHangar({ getItem: () => JSON.stringify({
    craft: tuned, records: [999, -4, '3'], assigned: true,
    fleet: [null, { name: 'Comet', craft: painted, image: 'https://example.com' }, { name: '  ', craft: basic }]
  }) });
  assert.equal(data.craft.ornament, 2);
  assert.equal(data.craft.seat, 1);
  assert.equal(data.fleet.length, 1);
  assert.equal(data.fleet[0].image, null);
  assert.equal(data.fleet[0].craft.colors[3], colors[3]);
  assert.deepEqual(Array.from(data.records), [99, 0, 0, 0, 0, 0]);
  assert.deepEqual(loadHangar({ getItem() { throw Error('blocked'); } }).craft, basic);
});

test('all 13 hangar hulls assemble into finite 3D models with movable parts and live engine mounts', () => {
  const T = vm.runInNewContext(readFileSync(resolve(root, 'vendor/three.min.js'), 'utf8') + '\n;THREE');
  hullCatalog.forEach(([name], hull) => {
    for (const i of [0, (hull % 5) + 1]) {
      const craft = { ...newStarship(hull), wings: i, engine: i, guns: i, cockpit: i };
      const model = assembleStarship(T, craft, null, true);
      assert.ok(model.motors.length > 0, name);
      assert.ok(model.seats.length > 0 && model.muzzles.length > 0, name);
      for (const fold of [0, 1]) {
        model.animate(0.5, 'wings', 0.25, 0.9, fold);
        const bounds = new T.Box3().setFromObject(model.ship, true);
        assert.ok(!bounds.isEmpty(), name);
        assert.ok(bounds.getSize(new T.Vector3()).toArray().every(n => n > 0 && Number.isFinite(n)), name);
      }
    }
  });
});

test('each of six flight lessons gets harder to rank 12 with optional assistance and shields', () => {
  assert.equal(flightLessons.length, 6);
  flightLessons.forEach(([name], i) => {
    for (let wins = 0; wins < 11; wins++) {
      const a = flightRules(i, wins);
      const b = flightRules(i, wins + 1);
      assert.equal(a.rank, wins + 1);
      assert.ok(b.interval < a.interval && b.aim < a.aim && b.hold > a.hold && b.count >= a.count, name);
      const assisted = flightRules(i, wins, true, true);
      assert.ok(assisted.interval > a.interval && assisted.aim > a.aim);
      assert.equal(assisted.shields, a.shields + 1);
    }
    assert.deepEqual(flightRules(i, 11), flightRules(i, 100));
  });
});

test('each hangar part has six different shapes even without paint or lighting', () => {
  const T = vm.runInNewContext(readFileSync(resolve(root, 'vendor/three.min.js'), 'utf8') + '\n;THREE');
  const keys = ['wings', 'engine', 'cockpit', 'guns'];
  const shapes = Object.fromEntries(keys.map(k => [k, new Set()]));
  for (let i = 0; i < 6; i++) {
    const model = assembleStarship(T, { ...newStarship(), wings:i, engine:i, cockpit:i, guns:i }, null, true);
    for (const key of keys) {
      const section = model.sections.find(item => item.type === key);
      const positions = section.g.children.flatMap(m => Array.from(m.geometry.attributes.position.array));
      assert.ok(positions.length && positions.every(Number.isFinite));
      shapes[key].add(positions.join(','));
    }
    const barrels = [1, 2, 1, 4, 6, 1][i];
    assert.equal(model.muzzles.length, barrels * 4);
    assert.equal(model.motors.length, 4 * [1, 1, 1, 2, 3, 1][i]);
    for (const [barrel, x, y, z] of model.muzzles) {
      assert.ok(model.sections.some(section => section.g === barrel && section.type === 'guns'));
      const at = () => barrel.localToWorld(new T.Vector3(x, y, z));
      const before = at();
      model.animate(.5, '', 0, 0, 1);
      assert.ok(Number.isFinite(at().length()));
      assert.ok(before.distanceTo(at()) > .1);
      model.animate(.5, '', 0, 0, 0);
    }
  }
  keys.forEach(key => assert.equal(shapes[key].size, 6, key));
});

test('rare purchases charge once, survive reload and roll back on storage failure', () => {
  let data;
  const store = { getItem: () => data, setItem: (_, json) => { data = json; } };
  const account = makeJourneyProfile(store);
  assert.equal(buyPart(account, 5), false);
  account.award(100, 120);
  assert.equal(buyPart(account, 4), false);
  assert.equal(buyPart(account, 5), true);
  const restored = makeJourneyProfile(store);
  assert.equal(earnedPart(restored.profile, [], 5), true);
  assert.equal(buyPart(restored, 5), false);
  assert.equal(restored.profile.credits, 75);
  store.setItem = () => { throw Error('quota'); };
  assert.equal(buyPart(restored, 6), false);
  assert.equal(restored.profile.credits, 75);
  assert.deepEqual(Array.from(restored.profile.shipParts), [5]);
});

test('every mission has a first-win part and its bonus respects ship compatibility', () => {
  const account = makeJourneyProfile(null);
  const records = flightLessons.map(() => 0);
  flightLessons.forEach((_, i) => {
    const id = rareParts.findIndex(item => item?.mission === i);
    assert.ok(id > 0);
    assert.equal(earnedPart(account.profile, records, id), false);
    records[i] = 1;
    assert.equal(earnedPart(account.profile, records, id), true);
  });
  assert.equal(compatiblePart(4, 1), true);
  assert.equal(shipPart({...newStarship(1), special: 4}, 'hull', 3).special, 0);
  assert.equal(readStarship({...newStarship(2), special: 5}).special, 0);
  assert.equal(shipPart({...newStarship(1), special: 14}, 'hull', 3).special, 14);
  assert.deepEqual({...flightPayout(1, 0)}, {xp:25, credits:15, extra:0});
  assert.deepEqual({...flightPayout(1, 5)}, {xp:35, credits:15, extra:0});
  assert.deepEqual({...flightPayout(1, 6)}, {xp:25, credits:20, extra:0});
  assert.deepEqual({...flightPayout(1, 10)}, {xp:25, credits:15, extra:1});
});

test('each fleet choice has artwork and all 14 rare fittings render', () => {
  const T = vm.runInNewContext(readFileSync(resolve(root, 'vendor/three.min.js'), 'utf8') + '\n;THREE');
  for (const hull of hullCatalog.keys()) {
    for (const key of ['wings','engine','cockpit']) {
      const list = partList(newStarship(hull), key);
      assert.equal(new Set(list).size, 6);
      list.forEach((_, i) => assert.ok(statSync(resolve(root, 'art/kit'+hull+'-'+key+i+'.webp')).size > 0));
    }
  }
  assert.equal(rareParts.length - 1, 14);
  rareParts.forEach((item, special) => {
    if (!item) return;
    assert.ok(statSync(resolve(root, 'art/special'+special+'.webp')).size > 0);
    assert.ok(statSync(resolve(root, 'art/close-special'+special+'.webp')).size > 0);
    const model = assembleStarship(T, {...newStarship(Math.max(0, item.hull)), special}, null, true);
    model.animate(1, 'special', .52, 0, 0);
    const bounds = new T.Box3().setFromObject(model.ship, true);
    assert.ok(bounds.getSize(new T.Vector3()).toArray().every(n => n > 0 && Number.isFinite(n)), item.name);
  });
});

test('each hull has its own dashboard artwork, live instrument and boarding view', () => {
  const panels = new Set(), cabins = new Set(), instruments = new Set();
  assert.equal(flightPanels.length, hullCatalog.length);
  hullCatalog.forEach(([name], hull) => {
    const {sheet, row:[start,end], radar, screen, dial} = flightPanels[hull];
    const tile = cabinTile(hull);
    for (const file of [sheet, tile.sheet]) {
      assert.ok(statSync(resolve(root, 'art/' + file + '.webp')).size > 0, name);
    }
    assert.ok(start >= 0 && end > start && end <= (sheet === 'bridge' ? 887 : 1536), name);
    assert.ok(tile.col >= 0 && tile.col < tile.n && tile.row >= 0 && tile.row < tile.n, name);
    for (const [x,y,r] of [radar,screen]) {
      assert.ok(r > 0 && x >= r && y >= r && x + r <= 1024 && y + r <= 512, name);
    }
    panels.add(sheet + '/' + start);
    cabins.add(tile.sheet + '/' + tile.row + '/' + tile.col);
    instruments.add(dial);
  });
  for (const set of [panels, cabins, instruments]) assert.equal(set.size, hullCatalog.length);
});

test('fleet silhouettes retain their defining proportions and working mounts', () => {
  const T = vm.runInNewContext(readFileSync(resolve(root, 'vendor/three.min.js'), 'utf8') + '\n;THREE');
  for (const hull of [0,4,5,6,7,8,9,10,11,12]) {
    const ship = assembleStarship(T,newStarship(hull),null,true);
    const name = hullCatalog[hull][0];
    const {x,y,z} = ship.bounds.getSize(new T.Vector3());
    const count = key => ship.sections.filter(p => p.type === key).length;
    if (hull === 0) assert.equal(count('engine'),4);
    if (hull === 8) {
      assert.equal(count('wings'),6);
      assert.equal(ship.seats.length,3);
      assert.ok(z > x);
    }
    if (hull === 10) assert.ok(y > x && count('wings') === 3, name);
    if (hull === 11) assert.equal(ship.seats.length,2);
    if (hull === 12) assert.ok(y > x && y > z, name);
    const ends = () => [...ship.motors, ...ship.muzzles].map(([g,x,y,z]) =>
      g.localToWorld(new T.Vector3(x,y,z)));
    const before = ends();
    ship.animate(1,'',0,0,1);
    assert.ok(ends().every(p => Number.isFinite(p.length())),name);
    ship.animate(2,'',0,0,0);
    assert.ok(ends().every((p,i) => p.distanceTo(before[i]) < .0001),name);
  }
});
