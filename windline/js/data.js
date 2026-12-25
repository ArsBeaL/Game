// Everything that can be bought or collected. Cartridge figures are published
// typical values for each calibre; rifles themselves are fictional designs.
export const AMMO = {
  c556: { name: '5.56×45', gr: 77, bc: .190, mv: 838, cal: .224, len: .98, twist: 7, dmg: .72 },
  c308: { name: '7.62×51', gr: 175, bc: .243, mv: 790, cal: .308, len: 1.24, twist: 11, dmg: 1 },
  c754: { name: '7.62×54R', gr: 151, bc: .206, mv: 825, cal: .311, len: 1.26, twist: 9.5, dmg: .96 },
  c65: { name: '6.5 ครีดมอร์', gr: 140, bc: .315, mv: 826, cal: .264, len: 1.38, twist: 8, dmg: .95 },
  c300: { name: '.300 วินแม็ก', gr: 190, bc: .270, mv: 884, cal: .308, len: 1.35, twist: 10, dmg: 1.2 },
  c338: { name: '.338 ลาปัว', gr: 250, bc: .322, mv: 905, cal: .338, len: 1.58, twist: 10, dmg: 1.6 },
  c408: { name: '.408 เชย์แทค', gr: 419, bc: .470, mv: 875, cal: .408, len: 2.05, twist: 13, dmg: 2 },
  c50: { name: '.50 บีเอ็มจี', gr: 661, bc: .337, mv: 887, cal: .51, len: 2.3, twist: 15, dmg: 3 }
};
// moa = rifle precision; handling 0..1 (sway, raise speed); cycle = seconds between aimed shots
export const RIFLES = [
  { id: 'shrike', name: 'อีเสือ M1', en: 'Shrike', ammo: 'c308', action: 'bolt', mag: 5, moa: .9, cycle: 1.35, reload: 3.0, hand: .78, recoil: 1, noise: 1, price: 0, tier: 1,
    note: 'ลูกเลื่อนโครงไม้คลาสสิก ไว้ใจได้ทุกระยะไม่เกิน 600 เมตร' },
  { id: 'king', name: 'กระเต็น K5', en: 'Kingfisher', ammo: 'c556', action: 'semi', mag: 20, moa: 1.1, cycle: .22, reload: 2.4, hand: .95, recoil: .45, noise: .85, price: 1400, tier: 1,
    note: 'กึ่งอัตโนมัติ เบา ยิงซ้ำเร็ว แต่ลมพัดกระสุนง่าย' },
  { id: 'owl', name: 'เค้าแมว S2', en: 'Scops', ammo: 'c308', action: 'bolt', mag: 7, moa: .8, cycle: 1.2, reload: 2.8, hand: .85, recoil: .7, noise: .25, sup: 1, price: 2800, tier: 2,
    note: 'ลำกล้องเก็บเสียงในตัว ศัตรูจับตำแหน่งได้ยากมาก' },
  { id: 'harrier', name: 'เหยี่ยวทุ่ง D7', en: 'Harrier', ammo: 'c754', action: 'semi', mag: 10, moa: 1.2, cycle: .42, reload: 2.8, hand: .8, recoil: .9, noise: 1, price: 4200, tier: 2,
    note: 'ปืนสนับสนุนหมู่ ยิงต่อเนื่องกดดันได้ดี' },
  { id: 'falcon', name: 'เหยี่ยวเพเรกริน C6', en: 'Peregrine', ammo: 'c65', action: 'bolt', mag: 10, moa: .5, cycle: 1.0, reload: 2.5, hand: .84, recoil: .65, noise: .95, price: 6800, tier: 3,
    note: 'โครงอะลูมิเนียมแม่นยำ กระสุนลู่ลม แรงถีบน้อย' },
  { id: 'seaeagle', name: 'นกออก W3', en: 'Sea Eagle', ammo: 'c300', action: 'bolt', mag: 5, moa: .55, cycle: 1.25, reload: 2.9, hand: .7, recoil: 1.25, noise: 1.1, price: 10500, tier: 3,
    note: 'แม็กนั่มวิถีราบ ถนัดระยะ 600 ถึง 1,000 เมตร' },
  { id: 'eagle', name: 'อินทรีดำ L38', en: 'Black Eagle', ammo: 'c338', action: 'bolt', mag: 5, moa: .45, cycle: 1.4, reload: 3.1, hand: .6, recoil: 1.55, noise: 1.2, price: 17000, tier: 4,
    note: 'พลังทะลุทะลวงสูง ผ่านไม้และแผ่นเหล็กบางได้' },
  { id: 'golden', name: 'อินทรีทอง T4', en: 'Golden Eagle', ammo: 'c408', action: 'bolt', mag: 7, moa: .4, cycle: 1.55, reload: 3.3, hand: .5, recoil: 1.8, noise: 1.25, price: 26000, tier: 5,
    note: 'กระสุนต้านลมดีที่สุดในร้าน สร้างมาเพื่อระยะเกินกิโลเมตร' },
  { id: 'vulture', name: 'พญาแร้ง AM50', en: 'Vulture', ammo: 'c50', action: 'semi', mag: 10, moa: .9, cycle: .75, reload: 3.6, hand: .4, recoil: 2.2, noise: 1.5, price: 34000, tier: 5,
    note: 'ต่อต้านยุทโธปกรณ์ กำบังทั่วไปแทบกันไม่อยู่' }
];
// zoom = [min,max]; ret = reticle style
export const SCOPES = [
  { id: 's8', name: 'สนาม 3-9×', zoom: [3, 9], ret: 'duplex', price: 0, glint: 1, note: 'กล้องล่าสัตว์พื้นฐาน เส้นมิลแบบเรียบ' },
  { id: 's12', name: 'ยุทธวิธี 4-14×', zoom: [4, 14], ret: 'mil', price: 1600, glint: 1, note: 'เรติเคิลมิลครบเส้น อ่านระยะเผื่อได้ละเอียด' },
  { id: 's25', name: 'พิสัยไกล 5-25×', zoom: [5, 25], ret: 'tree', price: 6000, glint: 1, note: 'เรติเคิลต้นคริสต์มาส เผื่อลมกับระยะพร้อมกันได้' },
  { id: 'sh', name: 'รังผึ้งกันสะท้อน 5-20×', zoom: [5, 20], ret: 'tree', price: 9000, glint: .15, note: 'ตะแกรงรังผึ้งลดแสงสะท้อนหน้าเลนส์ ศัตรูเห็นยาก' },
  { id: 'st', name: 'ความร้อน 4-16×', zoom: [4, 16], ret: 'mil', price: 15000, glint: .3, thermal: 1, note: 'สลับโหมดความร้อน มองทะลุหมอกและความมืด' }
];
export const GEAR = [
  { id: 'bipod', name: 'ขาทราย', price: 700, note: 'ลดการแกว่งเมื่อหมอบหรือนั่ง 35%' },
  { id: 'brake', name: 'ปลอกลดแรงถีบ', price: 1100, note: 'แรงถีบลดลง 35% กลับมาเห็นเป้าเร็วขึ้น' },
  { id: 'supp', name: 'ท่อเก็บเสียง', price: 2400, note: 'เสียงและประกายไฟลดลงมาก' },
  { id: 'barrel', name: 'ลำกล้องแมตช์', price: 3200, note: 'กลุ่มกระสุนแคบลง 30%' },
  { id: 'mag', name: 'ซองกระสุนขยาย', price: 1500, note: 'ความจุเพิ่ม 50%' },
  { id: 'trigger', name: 'ชุดไกแข่ง', price: 2000, note: 'กลั้นหายใจได้นานขึ้น 40%' },
  { id: 'anemo', name: 'สถานีลมปลายทาง', price: 2600, note: 'อ่านลมที่ตำแหน่งเป้าหมาย ไม่ใช่แค่ที่ตัวเรา' },
  { id: 'ap', name: 'กระสุนเจาะเกราะ', price: 3800, note: 'ทะลุสิ่งกำบังได้เพิ่ม 60%' },
  { id: 'armor', name: 'เกราะแผ่นเซรามิก', price: 2200, note: 'รับความเสียหายน้อยลง 25%' }
];
// Finishes: c = base, a/b = pattern colours, p = pattern type, s = scale, m = metalness
export const CAMOS = [
  { id: 'none', name: 'เดิมจากโรงงาน', price: 0, r: 0 },
  { id: 'olive', name: 'เขียวขี้ม้า', price: 200, r: 0, p: 0, c: 0x4d5338, a: 0x4d5338, b: 0x4d5338 },
  { id: 'sand', name: 'ฝุ่นทะเลทราย', price: 300, r: 0, p: 1, c: 0xb09a72, a: 0x8c754f, b: 0xcbb88f, s: 1 },
  { id: 'pine', name: 'เงาสน', price: 500, r: 1, p: 1, c: 0x39452f, a: 0x1f2a1e, b: 0x6d7048, s: 1.2 },
  { id: 'snow', name: 'หิมะแรก', price: 500, r: 1, p: 1, c: 0xd9dfe2, a: 0x9aa7ae, b: 0x59646b, s: 1.1 },
  { id: 'digital', name: 'พิกเซลเมือง', price: 900, r: 1, p: 2, c: 0x6d7478, a: 0x3c4246, b: 0xa3aaab, s: 1 },
  { id: 'tiger', name: 'ลายเสือโคร่ง', price: 1500, r: 2, p: 3, c: 0xc9772c, a: 0x1c1712, b: 0xe8c98c, s: 1 },
  { id: 'naga', name: 'เกล็ดนาค', price: 2200, r: 2, p: 4, c: 0x0f5b52, a: 0x0a2b2b, b: 0xc7a44a, s: 1, m: .6 },
  { id: 'kranok', name: 'กนกทอง', price: 4200, r: 3, p: 5, c: 0x16110f, a: 0xd4a13a, b: 0x7c1418, s: 1, m: .8 },
  { id: 'topo', name: 'เส้นชั้นความสูง', price: 1800, r: 2, p: 6, c: 0x20333a, a: 0xe8683a, b: 0x9ec7c0, s: 1 },
  { id: 'steel', name: 'เหล็กดามัสกัส', price: 5200, r: 3, p: 7, c: 0x8d9298, a: 0x3a3f45, b: 0xd6d9db, s: 1, m: 1 },
  { id: 'aurora', name: 'แสงเหนือ', price: 7000, r: 3, p: 8, c: 0x0d1b2e, a: 0x3ad6a4, b: 0x8a5cf0, s: 1, m: .5 }
];
export const RARITY = ['ทั่วไป', 'หายาก', 'พิเศษ', 'ตำนาน'];
export const MEDALS = [
  { id: 'first', name: 'นัดแรก', note: 'ยิงศัตรูล้มครั้งแรก', key: 'kills', n: 1 },
  { id: 'k50', name: 'มือปืนประจำหมู่', note: 'ล้มศัตรูรวม 50 คน', key: 'kills', n: 50 },
  { id: 'k300', name: 'เงาแห่งหุบเขา', note: 'ล้มศัตรูรวม 300 คน', key: 'kills', n: 300 },
  { id: 'h25', name: 'ตาเหยี่ยว', note: 'ยิงโดนศีรษะ 25 ครั้ง', key: 'heads', n: 25 },
  { id: 'd500', name: 'ครึ่งกิโล', note: 'ล้มศัตรูไกล 500 เมตร', key: 'longest', n: 500 },
  { id: 'd800', name: 'แปดร้อยเมตร', note: 'ล้มศัตรูไกล 800 เมตร', key: 'longest', n: 800 },
  { id: 'd1000', name: 'หนึ่งกิโลเมตร', note: 'ล้มศัตรูไกล 1,000 เมตร', key: 'longest', n: 1000 },
  { id: 's10', name: 'นักเดินทาง', note: 'ผ่านด่าน 10', key: 'stage', n: 10 },
  { id: 's50', name: 'ผู้พิชิตเส้นลม', note: 'ผ่านด่าน 50', key: 'stage', n: 50 },
  { id: 'wall', name: 'ทะลุกำแพง', note: 'ยิงทะลุสิ่งกำบังโดนเป้า 5 ครั้ง', key: 'wallbang', n: 5 },
  { id: 'wind', name: 'อ่านลมขาด', note: 'ยิงโดนขณะลมแรงเกิน 6 ม./วิ 10 ครั้ง', key: 'windy', n: 10 },
  { id: 'duel', name: 'ผู้ชนะดวล', note: 'ชนะแมตช์ทีม 5 ครั้ง', key: 'wins', n: 5 }
];
