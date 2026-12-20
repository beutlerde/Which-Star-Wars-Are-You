// Indices are stored in My sabers. Add future entries at the end of each list.
// Crystal colors run from the emitter to the blade tip. Pitch is in Hz.
const crystals = [
  ['Blue',88,'#18aeff'], ['Green',98,'#30f482'], ['Purple',82,'#b670ff'],
  ['Yellow',110,'#ffbf20'], ['Red',73,'#ff3431'], ['White',117,'#e3f6ff'],
  ['Cyan',124,'#00fffc'], ['Orange',92,'#ff6e0b'], ['Lime',132,'#b6ff16'],
  ['Rose',104,'#ff4b9b'], ['Indigo',65,'#483bff'], ['Mint',147,'#84ffd1'],
  ['Magenta',78,'#f91aff'], ['Ice',139,'#91dfff'], ['Coral',116,'#ff7767'],
  ['Cobalt',69,'#1e59ff'], ['Lemon',156,'#fff933'],
  ['Sunset',87,'#ff326b','#ff6611','#ffdb38'],
  ['Aurora',131,'#29ff7a','#00e8ff','#9038ff'],
  ['Ember',74,'#ffed27','#ff3701','#c90028'],
  ['Ocean',93,'#082eff','#00b0ff','#33ffd8'],
  ['Orchid',104,'#fe05bd','#a229ff','#5c60ff'],
  ['Comet',123,'#4677ff','#f1fbff','#84feff'],
  ['Nova',82,'#ff5a17','#fa1774','#7100ff'],
  ['Lagoon',110,'#10ffef','#10e36c','#cbff18'],
  ['Storm',62,'#871dff','#e1caff','#4617ff'],
  ['Wildfire',98,'#ff2718','#ffea00','#65ff00'],
  ['Nebula',70,'#083dff','#a400ff','#ff068c'],
  ['Frostfire',117,'#ff3c10','#ffce69','#66eaff','#0572ff'],
  ['Eclipse',55,'#c4dcff'], // A dark core with a bright halo
  ['Prism',165,'#ff2118','#ff8410','#ffeb21','#22ff56','#0beaff','#334bff','#dc2cff']
];
// Body, inlay, roughness and metalness are independent to support painted,
// polished, matte and ceramic finishes in the same studio lighting.
const finishes = [
  ['Silver',0xc2ccd4,0xd4a96b,.28,.91], ['Gunmetal',0x3f4852,0xd4a96b,.28,.91],
  ['Copper',0xd59362,0xd4a96b,.28,.91], ['Gold',0xd3b260,0xb8c4ce,.28,.91],
  ['Ceramic',0xe4e1d9,0xd4a96b,.28,.35], ['Obsidian',0x202531,0xd4a96b,.28,.91],
  ['Crimson',0xb51220,0x252430,.31,.55], ['Arctic',0xd5f9ff,0x007d9c,.5,.52],
  ['Cobalt',0x164eb3,0xe4efff,.21,.63], ['Bronze',0x85512c,0x87cebb,.44,.83],
  ['Jade',0x037457,0xfbd171,.24,.46], ['Rose gold',0xf1adb0,0x652f40,.22,.88],
  ['Carbon',0x101117,0x505662,.77,.32], ['Solar',0xffaf16,0x2d2d33,.41,.48],
  ['Platinum',0xfcffff,0x778399,.12,.99], ['Royal',0x6f23b8,0xffc35f,.3,.58],
  ['Sand',0xcfad74,0x624429,.65,.24], ['Lagoon',0x11b8c9,0x194356,.24,.5],
  ['Rust',0xa64724,0x302b26,.72,.45], ['Mint',0x82ecc1,0xfbf2cc,.32,.41],
  ['Hot pink',0xea267b,0x3b2137,.24,.48], ['Steel',0x688092,0x28333d,.51,.84],
  ['Lava',0x21191c,0xff3b06,.5,.51], ['Lilac',0xbd97e7,0x603898,.44,.27],
  ['Forest',0x425434,0x987952,.63,.38], ['Pearl',0xffefe4,0xe8717e,.19,.24],
  ['Tangerine',0xfa670c,0x3e291a,.3,.43], ['Midnight',0x111835,0x3aa0ff,.24,.62],
  ['Volt',0x98dc0b,0x283333,.46,.41], ['Merlot',0x671633,0xe8ad86,.25,.64],
  ['Galaxy',0x382068,0x10e7ee,.19,.77]
];
const catalog = {
  crystal: ['Kyber crystal',...crystals.map(row=>row[0])],
  emitter: ['Emitter','Sentinel','Turbine','Spire','Vanguard','Talon','Beacon',
    'Crossbar','Gauntlet','Trident','Halo','Wing',
    'Trumpet','Chalice','Torch','Bell','Funnel',
    'Fang','Crown','Fortress','Falcon','Claw',
    'Dynamo','Coil','Prism','Rocket','Piston',
    'Shroud','Crescent','Drill','Reef','Sunburst'],
  control: ['Switch','Classic','Slider','Dual','Halo','Matrix','Dial',
    'Target','Sun','Compass','Orbit','Vault',
    'Toggle','Throttle','Rocker','Triplet','Circuit',
    'Diamond','Hex','Triangle','Star','Bolt',
    'Beacon','Keypad','Capsule','Equalizer','Scanner',
    'Crown','Core','Wings','Lock','Portal'],
  grip: ['Grip','Ranger','Ridged','Slotted','Leather','Ivory','Circuit',
    'Spiral','Braid','Vortex','Twine','Serpent',
    'Knuckles','Reed','Armor','Spool','Ripple',
    'Cage','Sparks','Glacier','Pillars','Channel',
    'Tiles','Tread','Checkers','Rivet','Scale',
    'Vine','Wrap','Cable','Mesh','Helix'],
  pommel: ['Pommel','Pulse','Vented','Bastion','Flare','Reactor','Ion',
    'Orb','Pear','Acorn','Drop','Marble',
    'Gear','Crusher','Turbine','Clutch','Bolt',
    'Wheel','Ripple','Conduit','Barrel','Bell',
    'Lantern','Basket','Talon','Shuttle','Guard',
    'Spiral','Knotted','Vortex','Dynasty','Star'],
  finish: ['Finish',...finishes.map(row=>row[0])]
};
const categories=Object.keys(catalog);
const palette=crystals.map(row=>row[2]);
const darkCore=index=>crystals[index][0]==='Eclipse';

// Optional local overrides. Unpainted parts inherit the global finish.
const paintZones={emitter:'Emitter',control:'Switch',grip:'Grip',pommel:'Pommel',trim:'Trim'};
const swatches=[
  ['Original',null],['Red','#e42a37'],['Orange','#ff741f'],['Gold','#ffbb27'],
  ['Lime','#a3e632'],['Green','#13ac64'],['Aqua','#13cdda'],
  ['Blue','#2463ed'],['Violet','#8943ea'],['Pink','#f654a1'],
  ['White','#f1f6ff'],['Steel','#8698b2'],['Black','#181d25']
];
function validPaint(paint){
  return Object.fromEntries(Object.keys(paintZones)
    .filter(key=>typeof paint?.[key]==='string' && /^#[0-9a-f]{6}$/i.test(paint[key]))
    .map(key=>[key,paint[key].toLowerCase()]));
}

// The same port orientation drives the physical tubes, 3D beams and side view.
// Positions use the hilt's local coordinates, with the main blade along +X.
const guardLayouts=[
  // Outlets, angle toward the tip, tube length, radius, blade length
  [2,  0,   .91, .205, 2.32], // Crossbar
  [2, -.40, .79, .270, 2.08], // Gauntlet
  [3,  .32, .66, .154, 1.82], // Trident
  [6,  0,   .49, .105, 1.32], // Halo
  [2,  .77,1.07, .163, 2.48]  // Wing
].map(([count,tilt,length,radius,reach])=>Array.from({length:count},(_,i)=>{
  const angle=Math.PI/2+i*2*Math.PI/count;
  const sin=Math.sin(angle),cos=Math.cos(angle);
  const dx=Math.sin(tilt),dy=sin*Math.cos(tilt),dz=cos*Math.cos(tilt);
  const mouth=length+.04;
  return {angle,tilt,length,radius,reach,dx,dy,dz,
    x:3.99+mouth*dx,y:.54*sin+mouth*dy,z:.54*cos+mouth*dz};
}));
const portsFor=emitter=>guardLayouts[emitter-6]||[];
function guardExtension(blade){
  const t=Math.min(1,Math.max(0,(blade-.32)/.56));
  return t*t*(3-2*t);
}
