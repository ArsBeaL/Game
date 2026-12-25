# Windline สไนเปอร์สองฝั่ง

เกมสไนเปอร์ 3 มิติ มุมมองบุคคลที่ 1 เล่นในเบราว์เซอร์ ทั้งมือถือและคอม เล่นกับบอทหรือกับเพื่อนได้ห้องละ 8 คน

- เปิดเล่น: https://arsbeal.github.io/Game/windline/
- เล่นกับเพื่อน: เมนู "ออนไลน์" > สร้างห้องใหม่ > ส่งลิงก์ชวนเพื่อน
- ความคืบหน้าเก็บไว้ในเบราว์เซอร์ของแต่ละเครื่อง

## โครงไฟล์

- `index.html`, `style.css` หน้าเกม
- `js/` โค้ดเกม (ES modules ไม่ต้อง build) เริ่มที่ `main.js`
- `js/rtc.js` ห้องออนไลน์ เบราว์เซอร์ต่อหากันตรงผ่าน WebRTC จับคู่ด้วย PeerJS Cloud
- `assets/` โมเดล พื้นผิว และผังเมือง

ลองในเครื่อง: `python3 -m http.server` แล้วเปิด `http://localhost:8000`

## เครดิต

- ผังอาคารจริง © OpenStreetMap contributors (ODbL), Lands Department HKSAR และ vis.gl (นิวยอร์ก)
- three.js, PeerJS และ fflate (MIT)
