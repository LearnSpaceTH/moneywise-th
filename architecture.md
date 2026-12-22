# MoneyWise Architecture & Design

## Product
เว็บแอปภาษาไทยสำหรับดูแลรายรับรายจ่าย เปรียบเทียบตัวเลือกทางการเงิน และประเมินความเสี่ยงแบบ local-first ใช้ได้ฟรีโดยไม่ต้องสมัครสมาชิก

## Design Movement
Midnight Ledger: financial command center ที่จริงจังแต่เป็นมิตร ใช้ dark navy เป็นพื้นสนามและ mint เป็นสัญญาณความก้าวหน้า

## Core Principles
- ทุกตัวเลขต้องอ่านง่ายและนำไปสู่การตัดสินใจได้
- สรุปภาพรวมก่อน แล้วค่อยลงรายละเอียด
- local-first: ข้อมูลอยู่ใน browser ของผู้ใช้
- ความเสี่ยงต้องถูกทำให้เห็นชัด ไม่ซ่อนอยู่ในภาษาการเงิน

## Color Philosophy
Navy (#102A43) สื่อถึงความมั่นคงและสมาธิ, mint (#2DD4BF) คือ progress ที่จับต้องได้, amber (#F59E0B) เป็นสัญญาณให้ชะลอและตรวจสอบ, red (#FB7185) ใช้กับความเสี่ยงสูงเท่านั้น

## Layout Paradigm
แผงควบคุมแบบ rail ซ้าย + พื้นที่ทำงานที่ไหลต่อเนื่อง ใช้ summary cards เป็นจุดนำสายตา และใช้เส้นแบ่งบางแทนกล่องซ้อนจำนวนมาก

## Interaction Philosophy
การเพิ่มรายการต้องเร็วและมีค่าเริ่มต้นที่สมเหตุสมผล ทุกการลบและการล้างข้อมูลมี confirmation การกรองและการเปรียบเทียบอัปเดตทันทีโดยไม่เปลี่ยนหน้า ปุ่ม period switch เปลี่ยนเฉพาะมุมมองและไม่เขียนทับข้อมูลถาวร

## Technical Architecture
- Static Vite frontend, no server/database required.
- Browser `localStorage` เป็นแหล่งข้อมูลหลัก; export/import เป็นกลไก backup ที่ผู้ใช้ควบคุมเอง.
- Data model: `transactions {id,type,amount,category,date,note,label}`; `options {id,name,cost,monthlyContribution,returnRate,term,risk,notes}`; `budgets {YYYY-MM: {category: limit}}`; root `savingsGoal` เป็นจำนวนเงินเป้าหมาย; `notifications {reminders,readIds,browserEnabled,browserSentIds}` สำหรับ custom reminders และสถานะ delivery.
- `normalizeState` รองรับข้อมูลเก่าที่ไม่มี `label`, `monthlyContribution` หรือ `savingsGoal` โดยเติมค่าเริ่มต้นและจำกัดขนาด/ชนิดข้อมูลก่อน persist.
- `periodBounds` สร้างขอบเขตวันจันทร์–อาทิตย์สำหรับสัปดาห์ และวันแรก–วันสุดท้ายสำหรับเดือน; `transactionsForPeriod` และ `budgetRowsForPeriod` ใช้กรองข้อมูลแบบ inclusive ตามวันที่.
- `dcaProjection` คำนวณเงินต้นก้อนแรกและเงินเติมปลายเดือนด้วยอัตราผลตอบแทนรายเดือน โดยคืนค่าเงินที่ใส่ทั้งหมด มูลค่าปลายทาง และกำไรจำลอง.
- Budget Planning คำนวณ actual expense ตามช่วงเวลา/หมวดหมู่ แสดงสถานะ 80% near-limit และ 100% over-budget; โหมดสัปดาห์ใช้ budget เดือนปัจจุบันเป็นค่ามาตรฐานอ้างอิง.
- `public/sw.js` เป็น same-origin-only service worker: network-first สำหรับ navigation และ cache-first สำหรับ asset GET จาก origin เดียวกัน; ไม่ cache localStorage หรือ request ข้าม origin.
- `public/manifest.webmanifest` ทำให้เว็บติดตั้งได้และใช้งาน offline-first โดยไม่มีบัญชี analytics หรือ backend.
- Notification center สร้าง budget alerts จาก budget rows ที่ใช้ถึง 80% หรือเกินงบ และสร้าง custom notification จาก reminder ที่ถึงกำหนด; การอ่าน/การส่งซ้ำถูกเก็บใน localStorage.
- Browser/PWA delivery ใช้ `Notification.requestPermission()` และ `ServiceWorkerRegistration.showNotification()` หลังผู้ใช้กดอนุญาตเท่านั้น; ไม่มี push server และไม่มีการรับประกันการปลุกแอปที่ปิดสนิท.

## Security Boundaries
CSP, same-origin service worker, input normalization, output escaping, file-size/count limits, date/month validation และ CSV formula-injection protection ช่วยลด attack surface แต่ localStorage ไม่ได้เข้ารหัส หากอุปกรณ์หรือ browser ถูกบุกรุกข้อมูลอาจถูกอ่านได้ จึงไม่อ้างความปลอดภัย 100%.
