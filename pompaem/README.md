# ป๋อมแป๋ม

เกม 2.5D ลายเส้นการ์ตูน สัตว์ตีกันบนเรือโคลงเคลง ใครตกน้ำแพ้ เล่นกับบอทหรือสร้างห้องแข่งกับเพื่อน 2–4 คน

เปิดไฟล์นิ่งได้เลย ไม่ต้อง build: `python3 -m http.server 8123` แล้วเข้า `http://localhost:8123`

| ไฟล์ | หน้าที่ |
|---|---|
| `js/sim.js` | แกนเกม ฟิสิกส์ อาวุธ กติกา (ไม่พึ่งกราฟิก ทดสอบใน Node ได้) |
| `js/bot.js` | บอท |
| `js/toon.js` `js/cast.js` `js/stage.js` `js/fx.js` | เส้นหมึก ตัวละคร ฉาก เอฟเฟกต์ |
| `js/view.js` | กล้องและการวาด |
| `js/net.js` `worker/` | ห้องออนไลน์ (WebRTC ต่อตรง สำรองด้วย Cloudflare Worker + Durable Object) |
| `js/main.js` | เมนู ปุ่มกด วงรอบเกม |

- ทดสอบแกนเกม: `npm test`
- ทดสอบห้องในเครื่อง: `cd worker && npx wrangler dev --port 8787` แล้วเปิดเกมจาก localhost
- ขึ้นเว็บ: โฟลเดอร์นี้ (ยกเว้น `worker/` `tests/` `README.md` `package.json`) คือโปรเจกต์ Pages ชื่อ `pompaem` ส่วน `worker/` คือ Worker ชื่อ `pompaem-rooms`
- เครื่องของเจ้าของห้องเป็นคนเดินเกม จึงต้องเปิดหน้าเกมค้างไว้ระหว่างเล่น

ไลบรารี: three.js (MIT) ฟอนต์ Pattaya และ Mitr (SIL OFL)
