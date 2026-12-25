// Biomes, times of day, weather and the endless stage generator.
import { Rng, clamp, lerp } from './rng.js';
// ground layers: 0 grass 1 gravel 2 rock 3 sand 4 snow 5 leaf
export const BIOMES = {
  meadow: { name: 'ทุ่งหญ้าทอง', adj: ['ทุ่งสีทอง', 'เนินลมโชย', 'ทุ่งฟางแห้ง'], A: 0, B: 1, ca: [0x7d7a3c, 0x9a8a48], cb: 0x8c7a5c, cr: 0x8d857a, grass: { c: [0x7f8a3e, 0xb9a65a], h: .62, d: 1 }, amp: 16, ridge: 8, base: [14, 30],
    trees: [['broad', 3], ['broadb', 2], ['birch', 1]], tint: { broad: [0x5f7d2c, 0x7d9038], broadb: [0x55752b, 0x75883a], birch: [0x8a9c3e, 0xa9a744], bush: [0x64762f, 0x8a8a40], bushb: [0x5a7030, 0x7d8a3a], reed: [0xb7a05c, 0xcdb878] }, dens: .32, under: [['bush', 3], ['bushb', 2], ['reed', 5]], kit: [['house', 3], ['cabin', 2], ['ruin', 2], ['tower', 2], ['nest', 3], ['hay', 3], ['truck', 1.5], ['rock1', 1], ['crates', 1], ['log', 1]], deco: ['fence', 'hay', 'barrel', 'crates', 'tank'], temp: [14, 27], alt: 250, haze: 1, mat: {} },
  pine: { name: 'ป่าสนภูเขา', adj: ['ป่าสนหมอก', 'สันสนเงียบ', 'หุบสนเขียว'], A: 5, B: 1, ca: [0x5a4a34, 0x4c5230], cb: 0x776a58, cr: 0x85827c, grass: { c: [0x4a5f2e, 0x7a7e42], h: .42, d: .62 }, amp: 26, ridge: 26, base: [22, 46],
    trees: [['pine', 5], ['pineb', 3], ['birch', .6]], tint: { pine: [0x3d5a34, 0x4f6a3a], pineb: [0x44603a, 0x5a7040], birch: [0x8a9c3e, 0xb0a040], bush: [0x4a5f30, 0x66743a], fern: [0x4f7030, 0x6a8a3a] }, dens: 1, under: [['bush', 2], ['fern', 5], ['shrub', 1]], kit: [['cabin', 3], ['tower', 3], ['nest', 3], ['bunker', 1.5], ['rock1', 3], ['rock3', 2], ['log', 3], ['tent', 1.5], ['truck', 1], ['rock0', 2]], deco: ['log', 'crates', 'barrel', 'mast', 'tent'], temp: [4, 16], alt: 1100, haze: 1.7, mat: {} },
  desert: { name: 'หุบผาทราย', adj: ['หุบทรายแดง', 'ผากำมะถัน', 'แคนยอนเดือด'], A: 3, B: 1, ca: [0xc08a5a, 0xcf9d68], cb: 0xa9744a, cr: 0xa8643e, grass: { c: [0xa59058, 0xc4a86a], h: .34, d: .14 }, amp: 12, ridge: 6, mesa: 1, base: [16, 34],
    trees: [['acacia', 3], ['dead', 1.4], ['palm', 1]], tint: { acacia: [0x7a7c3e, 0x8f8a4a], dead: [0xb09a7a, 0xc4ad88], palm: [0x77803a, 0x8f8f48], shrub: [0xb09468, 0xc8ad7c], bush: [0x8a8048, 0xa3935a], reed: [0xc4a866, 0xd8bd7e] }, dens: .13, under: [['shrub', 5], ['bush', 1.4], ['reed', 2]], kit: [['ruin', 3], ['tent', 2], ['container', 2], ['tower', 2], ['nest', 4], ['rock1', 2], ['rock3', 3], ['truck', 2], ['house', 1.5], ['barrier', 1]], deco: ['barrel', 'crates', 'tank', 'tent', 'barrier'], temp: [28, 43], alt: 600, haze: 1.2, mat: { plaster: 0xc39a6c, rock: 0xb07048, concrete: 0xa89478, bag: 0xb0925f, fabric: 0x9a8258 } },
  snow: { name: 'สันเขาหิมะ', adj: ['ช่องเขาน้ำแข็ง', 'สันเขาหิมะ', 'หุบเหมันต์'], A: 4, B: 4, ca: [0xdfe6ee, 0xd3dce7], cb: 0xc4ccd6, cr: 0x6e6f74, snow: 1, grass: { c: [0x8f8466, 0xb5a67e], h: .40, d: .10 }, amp: 30, ridge: 48, base: [26, 56],
    trees: [['pine', 4], ['pineb', 3], ['dead', 1]], tint: { pine: [0x4a5e4c, 0x5a6c54], pineb: [0x4e6250, 0x61735a], dead: [0x8a7a6a, 0xa09080], shrub: [0x7d6f60, 0x9a8a78], bush: [0x6c7058, 0x8a8668] }, dens: .62, under: [['shrub', 4], ['bush', 1]], kit: [['cabin', 3], ['bunker', 2.5], ['tower', 3], ['nest', 3], ['rock1', 2], ['rock3', 3], ['container', 1.5], ['truck', 1], ['log', 1]], deco: ['mast', 'crates', 'barrel', 'log'], temp: [-22, -3], alt: 2200, haze: 1.2, mat: { bag: 0x8f8a7c } },
  autumn: { name: 'หุบใบไม้แดง', adj: ['หุบใบไม้แดง', 'ป่าเพลิงฤดูหนาว', 'เนินใบไม้ร่วง'], A: 5, B: 1, ca: [0x9a5a28, 0x86642e], cb: 0x7c6a50, cr: 0x8a8078, grass: { c: [0x9a7a38, 0xc0964a], h: .46, d: .55 }, amp: 22, ridge: 18, base: [18, 38],
    trees: [['birch', 4], ['broad', 3], ['broadb', 3], ['pine', .8]], tint: { birch: [0xe0a02c, 0xc98a24], broad: [0xc4501c, 0xd98428], broadb: [0xa83a1c, 0xd06a22], pine: [0x3d5634, 0x4a6238], bush: [0xa85a24, 0xc48a34], bushb: [0x9a4a20, 0xb87a2c], fern: [0xa8803a, 0xc09a4c] }, dens: .8, under: [['bush', 3], ['bushb', 2], ['fern', 3]], kit: [['cabin', 3], ['house', 2], ['tower', 2], ['nest', 3], ['ruin', 2], ['log', 3], ['rock1', 2], ['rock0', 2], ['truck', 1]], deco: ['fence', 'log', 'hay', 'crates', 'barrel'], temp: [6, 17], alt: 700, haze: 1.3, mat: {} },
  karst: { name: 'เขาหินปูน', adj: ['เขาตะปู', 'หุบผาหินปูน', 'ทุ่งนาใต้ผา'], A: 0, B: 1, ca: [0x5f7a30, 0x6f8238], cb: 0x8a6a44, cr: 0x9a988e, grass: { c: [0x5c8a2c, 0x8aa53e], h: .55, d: 1 }, amp: 9, ridge: 3, karst: 1, base: [10, 22],
    trees: [['bamboo', 3], ['palm', 3], ['broadb', 3], ['broad', 2]], tint: { bamboo: [0x7d9a3a, 0x95a848], palm: [0x5a7f2e, 0x708c36], broadb: [0x3f6a26, 0x55802e], broad: [0x48752a, 0x608a32], bush: [0x477028, 0x66873a], bushb: [0x3f6a28, 0x5a8232], fern: [0x4c842c, 0x6a9a38], reed: [0x93a04a, 0xb0ac5c] }, dens: .85, under: [['fern', 5], ['bush', 3], ['bushb', 3], ['reed', 3]], kit: [['stilt', 4], ['nest', 3], ['rock1', 3], ['rock3', 3], ['ruin', 1.5], ['tower', 2], ['truck', 1.4], ['log', 1.5], ['crates', 1]], deco: ['fence', 'crates', 'barrel', 'hay'], temp: [24, 35], alt: 120, haze: 1.9, mat: { rock: 0x9a978c, tile: 0x7a3f26 } },
  town: { name: 'ซากเมืองชายแดน', adj: ['เมืองร้าง', 'ด่านชายแดน', 'ถนนเถ้าถ่าน'], A: 1, B: 1, ca: [0x857a66, 0x7a7358], cb: 0x756c5e, cr: 0x7d7a74, grass: { c: [0x7e7c46, 0xa3965c], h: .38, d: .38 }, amp: 7, ridge: 4, base: [6, 14], dense: 1,
    trees: [['dead', 2], ['broad', 2], ['birch', 1]], tint: { dead: [0x8f8270, 0xa39580], broad: [0x66752f, 0x828440], birch: [0x8a9040, 0xa89c48], bush: [0x68703a, 0x8a8248], shrub: [0x9a8a68, 0xb09c78], reed: [0xa09058, 0xb8a76c] }, dens: .26, under: [['bush', 2], ['shrub', 3], ['reed', 4]], kit: [['house', 6], ['ruin', 5], ['container', 3], ['truck', 2], ['barrier', 2], ['nest', 2], ['tower', 1.5], ['crates', 1]], deco: ['barrel', 'barrier', 'truck', 'tank', 'mast', 'container'], temp: [8, 26], alt: 180, haze: 1.5, mat: {} },
  lake: { name: 'ทะเลสาบหมอก', adj: ['ทะเลสาบกระจก', 'อ่าวหมอก', 'ฝั่งน้ำนิ่ง'], A: 0, B: 1, ca: [0x646f38, 0x757840], cb: 0x857a64, cr: 0x84817a, grass: { c: [0x5d7434, 0x96944c], h: .5, d: .85 }, amp: 18, ridge: 22, water: 1, base: [14, 30],
    trees: [['pine', 4], ['birch', 2], ['broad', 1.5], ['pineb', 2]], tint: { pine: [0x3a5836, 0x4c683c], pineb: [0x40603a, 0x567040], birch: [0x88a03e, 0xa8a848], broad: [0x567a2c, 0x6f8a38], bush: [0x4f6a30, 0x70803c], fern: [0x4f7a30, 0x6a8c3c], reed: [0xa8a058, 0xc2b46e] }, dens: .75, under: [['bush', 2], ['fern', 3], ['reed', 5]], kit: [['cabin', 3], ['tower', 2.5], ['nest', 3], ['rock1', 3], ['rock3', 2], ['log', 2], ['bunker', 1.5], ['house', 1], ['container', 1]], deco: ['fence', 'log', 'crates', 'barrel', 'mast'], temp: [8, 22], alt: 420, haze: 1.6, mat: {} }
};
// el = sun elevation, colours are linear-ish display colours
export const TOD = {
  dawn: { name: 'รุ่งสาง', el: 7, sun: 0xffb27a, si: 2.6, zen: 0x4a6a9c, hor: 0xe8b79a, glow: 0xffa060, amb: .62, exp: 1.12, hour: '05:52' },
  morning: { name: 'ช่วงเช้า', el: 27, sun: 0xffe2bd, si: 3.7, zen: 0x3b6fb6, hor: 0xbfd3e2, glow: 0xffe3b8, amb: .72, exp: .98, hour: '08:20' },
  noon: { name: 'กลางวัน', el: 56, sun: 0xfff3e2, si: 4.1, zen: 0x2f66b4, hor: 0xb4cde2, glow: 0xffffff, amb: .78, exp: .9, hour: '12:35' },
  golden: { name: 'แดดเย็น', el: 14, sun: 0xffbf7c, si: 3.6, zen: 0x4672ac, hor: 0xecc79a, glow: 0xffb060, amb: .66, exp: 1.04, hour: '17:18' },
  dusk: { name: 'พลบค่ำ', el: 3.6, sun: 0xff8a52, si: 1.7, zen: 0x35497c, hor: 0xc8866e, glow: 0xff6f3a, amb: .55, exp: 1.3, hour: '18:26' },
  night: { name: 'คืนเดือนหงาย', el: 34, sun: 0xa9c2ff, si: 1.7, zen: 0x142247, hor: 0x3b5076, glow: 0x9fb6e8, amb: .85, exp: 2.5, hour: '23:40', night: 1 }
};
export const WEATHER = {
  clear: { name: 'ฟ้าใส', cloud: .60, shadow: .0, fog: .55, wind: [.6, 3.4] },
  cloudy: { name: 'เมฆบางส่วน', cloud: .50, shadow: .62, fog: .8, wind: [1.2, 5.4] },
  windy: { name: 'ลมแรง', cloud: .48, shadow: .6, fog: .7, wind: [5.2, 9.6] },
  overcast: { name: 'ครึ้ม', cloud: .30, shadow: 0, dim: .45, fog: 1.4, wind: [1.5, 6] },
  mist: { name: 'หมอกลง', cloud: .42, shadow: 0, dim: .6, fog: 3.6, wind: [.3, 2] },
  rain: { name: 'ฝนตก', cloud: .22, shadow: 0, dim: .34, fog: 2.6, wind: [2, 7], wet: 1, rain: 1 },
  snowfall: { name: 'หิมะตก', cloud: .26, shadow: 0, dim: .45, fog: 2.6, wind: [1.2, 6.4], flakes: 1 },
  dust: { name: 'ลมหอบทราย', cloud: .5, shadow: 0, dim: .7, fog: 3.2, wind: [5, 9.4], dust: 1 }
};
const WX = { meadow: ['clear', 'cloudy', 'cloudy', 'windy', 'overcast', 'rain'], pine: ['mist', 'cloudy', 'overcast', 'clear', 'rain', 'windy'], desert: ['clear', 'clear', 'windy', 'dust', 'cloudy'], snow: ['clear', 'snowfall', 'snowfall', 'windy', 'overcast'], autumn: ['clear', 'cloudy', 'cloudy', 'windy', 'mist', 'rain'], karst: ['cloudy', 'mist', 'rain', 'clear', 'overcast'], town: ['overcast', 'cloudy', 'rain', 'mist', 'clear', 'windy'], lake: ['mist', 'clear', 'cloudy', 'rain', 'windy'] };
export const MISSIONS = {
  sweep: { name: 'กวาดล้าง', brief: n => `ล้มศัตรูฝั่งตรงข้ามให้ครบ ${n} คน` },
  duel: { name: 'ดวลสไนเปอร์', brief: n => `มือปืนฝีมือดี ${n} คนกำลังมองหาคุณอยู่ หาให้เจอก่อน` },
  hvt: { name: 'เป้าหมายสำคัญ', brief: () => 'ล้มนายทหารหมวกแดงก่อนเขาหนีขึ้นรถ' },
  defend: { name: 'ต้านการบุก', brief: (n, city) => city ? `ศัตรู ${n} คนจะบุกมาตามถนน อย่าให้ถึงแนวเรา` : `ศัตรู ${n} คนจะเดินข้ามหุบเขามา อย่าให้ถึงแนวเรา` },
  boom: { name: 'ระเบิดคลัง', brief: n => `ยิงถังเชื้อเพลิงให้ครบ ${n} ถัง` }
};
const N1 = ['สายลม', 'เงียบงัน', 'เหยี่ยวดำ', 'รอยกระสุน', 'เงาจันทร์', 'พายุ', 'หมาป่า', 'เถ้าถ่าน', 'น้ำค้าง', 'เส้นขอบฟ้า', 'นกเค้า', 'ฟ้าผ่า', 'ปลายกระบอก', 'ลมหายใจ', 'หินร้าว', 'หมอกขาว'];
/** Every stage number maps to one reproducible, different mission. */
export function makeStage(n, salt = 'windline') {
  const r = new Rng(`${salt}:${n}`), prev = n > 1 ? new Rng(`${salt}:${n - 1}`).pick(Object.keys(BIOMES)) : '';
  let biome = r.pick(Object.keys(BIOMES)); if (biome === prev) { const k = Object.keys(BIOMES); biome = k[(k.indexOf(biome) + r.i(1, 7)) % 8]; }
  if (n === 1) biome = 'meadow'; if (n === 2) biome = 'karst'; if (n === 3) biome = 'desert'; if (n === 4) biome = 'snow';
  const d = 1 - Math.exp(-(n - 1) / 16);                 // 0..1 difficulty
  const tod = n === 1 ? 'golden' : n === 2 ? 'morning' : n === 3 ? 'noon' : r.w([['dawn', 1.4], ['morning', 2], ['noon', 1.6], ['golden', 2], ['dusk', 1], ['night', n > 5 ? 1.1 : 0]]);
  const wx = n === 1 ? 'cloudy' : n === 2 ? 'cloudy' : n === 3 ? 'clear' : r.pick(WX[biome]), W = WEATHER[wx], B = BIOMES[biome];
  const boss = n % 5 === 0;
  let type = n === 1 ? 'sweep' : boss ? 'duel' : r.w([['sweep', 4], ['hvt', n > 2 ? 2 : 0], ['defend', n > 3 ? 1.8 : 0], ['boom', n > 1 ? 1.4 : 0], ['duel', n > 6 ? 1 : 0]]);
  const dist = Math.round(lerp(190, 620, d) * r.r(.85, 1.25) / 10) * 10;
  const speed = n === 1 ? 1.6 : lerp(W.wind[0], W.wind[1], r.f()) * lerp(.55, 1, clamp(n / 6));
  let foes = Math.round(lerp(4, 15, d) + r.r(-1, 2)); if (n === 1) foes = 4;
  if (type === 'duel') foes = clamp(1 + Math.floor(n / 9) + (boss ? 1 : 0), 1, 6); if (type === 'defend') foes = Math.round(foes * 1.3); if (type === 'hvt') foes = Math.max(4, Math.round(foes * .8));
  const skill = type === 'duel' ? clamp(.35 + d * .6) : clamp(.06 + d * .72 + r.r(-.05, .05));
  return { n, seed: `${salt}/${n}/${biome}`, title: `${r.pick(B.adj)} · ${r.pick(N1)}`, biome, tod, wx, type, dist: Math.min(dist, 900), foes, allies: type === 'duel' ? 0 : r.i(1, n < 4 ? 2 : 3), skill, barrels: type === 'boom' ? r.i(3, 5) : r.i(2, 4),
    wind: +speed.toFixed(1), windDir: r.r(0, 360), temp: Math.round(r.r(B.temp[0], B.temp[1]) - (tod === 'night' ? 6 : 0)), alt: Math.round(B.alt * r.r(.7, 1.3)), rh: wx === 'rain' || wx === 'mist' ? .92 : biome === 'desert' ? .15 : .5, az: r.r(0, 360), lat: r.r(8, 60),
    reward: Math.round((220 + n * 26) * (boss ? 1.8 : 1) / 10) * 10, boss };
}
export function customStage(o) { const s = makeStage(o.n || 7, o.salt || 'arena' + Math.floor(Math.random() * 1e9)); return Object.assign(s, o); }
