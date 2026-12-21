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

## Signature Elements
1. โลโก้เหรียญวงแหวนซ้อนเส้นกราฟ
2. แถบ score meter และ risk meter ที่อ่านได้ในพริบตา
3. ตัวเลขสำคัญมี tabular figures และ accent mint

## Interaction Philosophy
การเพิ่มรายการต้องเร็วและมีค่าเริ่มต้นที่สมเหตุสมผล ทุกการลบมี confirmation การกรองและการเปรียบเทียบอัปเดตทันทีโดยไม่เปลี่ยนหน้า

## Animation
ใช้ fade/slide สั้น 160–220ms เฉพาะตอนสลับมุมมองและเพิ่มรายการ ไม่ใช้ animation ที่ทำให้ตัวเลขอ่านยาก

## Typography System
ใช้ Prompt เป็นหลักสำหรับภาษาไทยและตัวเลข, system sans เป็น fallback หัวข้อหนา 700, body 400, metadata 500

## Brand Essence
กระดานควบคุมที่ช่วยให้คนธรรมดาเห็นเงินของตัวเองชัดขึ้นและตัดสินใจอย่างมีหลักฐาน — ชัดเจน, รอบคอบ, ใช้งานได้จริง

## Brand Voice
พูดตรง กระชับ ไม่ตัดสินผู้ใช้ และไม่สัญญาผลตอบแทนเกินจริง
ตัวอย่าง: “ดูเงินของคุณแบบไม่ต้องเดา” / “ตัวเลือกนี้คุ้มกว่า แต่ความเสี่ยงก็สูงขึ้นตาม”

## Wordmark & Logo
ใช้ monogram MW ในเหรียญวงแหวนคู่ โดยเส้นวงแหวนด้านในยกตัวขึ้นเหมือนกราฟสะสม

## Signature Brand Color
Mint Ledger #2DD4BF

## Technical Architecture
- Static Vite frontend, no server/database required
- Browser localStorage for transactions and options; export/import JSON for backup
- Data model: transactions {id,type,amount,category,date,note}; options {id,name,cost,returnRate,term,risk,notes}; budgets {YYYY-MM: {category: limit}}
- Budget Planning calculates actual expense by month/category in the browser, shows 80% near-limit and 100% over-budget states, and keeps alerts local without push notifications or a server.
- Budget Planning keeps the selected month in transient UI state and derives available months from current data, saved budgets, and transaction dates without changing the persisted data model.
- `public/sw.js` provides a same-origin-only service worker: network-first for navigation and cache-first for same-origin GET assets; it never caches localStorage contents or cross-origin requests.
- `public/manifest.webmanifest` enables installable offline-first behavior without adding accounts, analytics scripts, or a backend.
- `public/manus-routes.json` lists `/`
