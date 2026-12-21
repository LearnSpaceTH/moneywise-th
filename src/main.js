import './style.css';
import { totals, scoreOption, expectedReturn, recommendation, budgetRows as calculateBudgetRows, budgetStatus as calculateBudgetStatus } from './logic.js';

const STORAGE_KEY = 'moneywise-v1';
const defaultState = {
  transactions: [
    { id: 't1', type: 'income', amount: 42000, category: 'เงินเดือน', date: '2026-12-01', note: 'เงินเดือนประจำเดือน' },
    { id: 't2', type: 'expense', amount: 9500, category: 'ที่อยู่อาศัย', date: '2026-12-03', note: 'ค่าเช่าและค่าส่วนกลาง' },
    { id: 't3', type: 'expense', amount: 3200, category: 'อาหาร', date: '2026-12-08', note: 'ซื้อของเข้าบ้าน' },
    { id: 't4', type: 'expense', amount: 1800, category: 'เดินทาง', date: '2026-12-11', note: 'รถไฟฟ้าและน้ำมัน' },
    { id: 't5', type: 'income', amount: 4500, category: 'งานเสริม', date: '2026-12-15', note: 'งานฟรีแลนซ์' },
    { id: 't6', type: 'expense', amount: 1200, category: 'สุขภาพ', date: '2026-12-18', note: 'ค่ายาและวิตามิน' }
  ],
  options: [
    { id: 'o1', name: 'กองทุนตลาดเงิน', cost: 10000, returnRate: 2.1, term: 12, risk: 'low', notes: 'สภาพคล่องสูง เหมาะกับเงินสำรอง' },
    { id: 'o2', name: 'พันธบัตรรัฐบาล', cost: 10000, returnRate: 3.2, term: 24, risk: 'low', notes: 'ความผันผวนต่ำ แต่ต้องถือระยะกลาง' },
    { id: 'o3', name: 'กองทุนหุ้นโลก', cost: 10000, returnRate: 8.5, term: 60, risk: 'high', notes: 'โอกาสเติบโตสูง เหมาะกับเงินเย็น' }
  ],
  budgets: { '2026-12': { 'อาหาร': 5000, 'ที่อยู่อาศัย': 10000, 'เดินทาง': 3000, 'สุขภาพ': 2500, 'ช้อปปิ้ง': 2500, 'อื่น ๆ': 2000 } }
};

let state = loadState();
let activeView = 'overview';
let editingId = null;
let transactionFilter = { q: '', type: 'all', category: 'all' };

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return saved ? { ...structuredClone(defaultState), ...saved, budgets: saved.budgets || structuredClone(defaultState.budgets) } : structuredClone(defaultState);
  }
  catch { return structuredClone(defaultState); }
}
function persist() { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
function money(value) { return new Intl.NumberFormat('th-TH', { style: 'currency', currency: 'THB', maximumFractionDigits: 0 }).format(value || 0); }
function number(value) { return new Intl.NumberFormat('th-TH', { maximumFractionDigits: 1 }).format(value || 0); }
function dateText(value) { return new Intl.DateTimeFormat('th-TH', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(`${value}T00:00:00`)); }
function escapeHtml(value = '') { return String(value).replace(/[&<>'"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[c])); }
function uid(prefix) { return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`; }
function riskLabel(risk) { return ({ low: 'ต่ำ', medium: 'กลาง', high: 'สูง' })[risk] || risk; }
function riskClass(risk) { return `risk-${risk}`; }
function currentMonth() { return new Date().toISOString().slice(0, 7); }
function monthLabel(month) { return new Intl.DateTimeFormat('th-TH', { month: 'long', year: 'numeric' }).format(new Date(`${month}-01T00:00:00`)); }
function budgetForMonth(month = currentMonth()) { return state.budgets?.[month] || {}; }
function budgetRows(month = currentMonth()) { return calculateBudgetRows(state.transactions, budgetForMonth(month), month); }
function budgetAlert(month = currentMonth()) { return budgetRows(month).find(row => row.ratio >= 1); }
function budgetStatus(row) { return calculateBudgetStatus(row); }

function render() {
  const t = totals(state.transactions);
  document.querySelector('#app').innerHTML = `
    <div class="app-shell">
      <aside class="sidebar">
        <div class="brand"><div class="brand-mark"><span>MW</span></div><div><strong>MoneyWise</strong><small>เงินของคุณ ชัดขึ้น</small></div></div>
        <div class="workspace-label">WORKSPACE</div>
        <nav class="main-nav" aria-label="เมนูหลัก">
          ${navItem('overview', 'ภาพรวม', '◒')}
          ${navItem('transactions', 'รายการธุรกรรม', '↕')}
          ${navItem('budget', 'งบประมาณ', '▣')}
          ${navItem('options', 'ตัวเลือกที่คุ้มค่า', '✦')}
        </nav>
        <div class="sidebar-bottom">
          <div class="storage-note"><span class="status-dot"></span><div><b>ข้อมูลอยู่ในอุปกรณ์นี้</b><small>ไม่ต้องสมัครสมาชิก · ฟรี</small></div></div>
          <div class="export-actions"><span class="export-label">สำรองข้อมูล</span><div><button class="text-button" data-export="json">↓ Export JSON</button><button class="text-button" data-export="csv">↓ Export CSV</button></div></div>
          <label class="text-button file-label">↑ Import ข้อมูล<input id="importInput" type="file" accept="application/json" hidden /></label>
        </div>
      </aside>
      <main class="main-content">
        <header class="topbar"><div><span class="eyebrow">MONDAY, 21 DECEMBER 2026</span><h1>${activeView === 'overview' ? 'ดูเงินของคุณแบบไม่ต้องเดา' : activeView === 'transactions' ? 'รายการธุรกรรม' : activeView === 'budget' ? 'วางแผนงบประมาณรายเดือน' : 'เลือกให้คุ้มกับความเสี่ยง'}</h1></div><div class="top-actions"><span class="privacy-pill">⌁ Local-first</span><button class="avatar">GM</button></div></header>
        ${activeView === 'overview' ? overviewView(t) : activeView === 'transactions' ? transactionsView() : activeView === 'budget' ? budgetView() : optionsView()}
        <footer class="disclaimer"><span>ⓘ</span><p>MoneyWise เป็นเครื่องมือช่วยจัดระเบียบข้อมูล ไม่ใช่คำแนะนำการลงทุน และไม่มีการเชื่อมต่อข่าวตลาดแบบเรียลไทม์ ข้อมูลความเสี่ยงเป็นเกณฑ์เบื้องต้นจากข้อมูลที่คุณกรอก</p></footer>
      </main>
    </div>
    <div id="toast" class="toast" role="status"></div>
    <div id="modalRoot"></div>`;
  bindEvents();
}
function navItem(id, label, icon) { return `<button class="nav-item ${activeView === id ? 'active' : ''}" data-view="${id}"><span class="nav-icon">${icon}</span>${label}${id === 'options' ? '<span class="nav-badge">3</span>' : ''}</button>`; }
function overviewView(t) {
  const monthSpend = t.expense;
  const trend = Math.min(100, Math.round((t.expense / Math.max(t.income, 1)) * 100));
  const cats = categoryBreakdown();
  const alert = budgetAlert();
  const savingsTarget = t.income * 0.2;
  return `<section class="content-section fade-in">
    <div class="hero-strip"><div><span class="section-kicker">ภาพรวมเดือนนี้</span><h2>${money(t.balance)} <span>คงเหลือสุทธิ</span></h2><p class="positive">↗ ${t.savings.toFixed(1)}% อัตราการออม <em>เทียบกับรายรับ</em></p></div><button class="primary-button" data-action="add-transaction">+ เพิ่มรายการ</button></div>
    <div class="metric-grid"><article class="metric-card mint"><div class="metric-top"><span>รายรับรวม</span><span class="metric-icon">↗</span></div><strong>${money(t.income)}</strong><small>จาก ${state.transactions.filter(x => x.type === 'income').length} รายการ</small></article><article class="metric-card coral"><div class="metric-top"><span>รายจ่ายรวม</span><span class="metric-icon">↘</span></div><strong>${money(t.expense)}</strong><small>${trend}% ของรายรับทั้งหมด</small></article><article class="metric-card blue"><div class="metric-top"><span>เป้าหมายการออม</span><span class="metric-icon">◎</span></div><strong>${money(savingsTarget)}</strong><small>${t.savings >= 20 ? 'ทำได้แล้ว' : `ออมแล้ว ${t.savings.toFixed(1)}%`} · เป้าหมาย 20%</small></article><article class="metric-card amber"><div class="metric-top"><span>รายการทั้งหมด</span><span class="metric-icon">≋</span></div><strong>${state.transactions.length}</strong><small>อัปเดตล่าสุดวันนี้</small></article></div>
    ${alert ? `<div class="budget-alert over-alert"><span>!</span><div><b>ใช้จ่ายเกินงบ ${escapeHtml(alert.category)}</b><p>ใช้ไป ${money(alert.spent)} จากงบ ${money(alert.limit)} · เกิน ${money(alert.spent - alert.limit)} แล้ว</p></div><button class="link-button" data-view="budget">จัดการงบ →</button></div>` : `<div class="budget-alert ok-alert"><span>✓</span><div><b>งบประมาณเดือนนี้ยังควบคุมได้</b><p>ตั้งงบและติดตามสัดส่วนการใช้จ่าย เพื่อไม่ให้เงินไหลออกโดยไม่รู้ตัว</p></div><button class="link-button" data-view="budget">ดูงบประมาณ →</button></div>`}
    <div class="dashboard-grid"><article class="panel trend-panel"><div class="panel-head"><div><span class="section-kicker">CASH FLOW</span><h3>กระแสเงินสด</h3></div><span class="select-ghost">เดือนนี้⌄</span></div><div class="chart-wrap">${cashflowChart()}</div><div class="legend"><span><i class="legend-dot income-dot"></i>รายรับ</span><span><i class="legend-dot expense-dot"></i>รายจ่าย</span><b>${money(t.balance)} <small>สุทธิ</small></b></div></article><article class="panel category-panel"><div class="panel-head"><div><span class="section-kicker">WHERE IT GOES</span><h3>รายจ่ายตามหมวด</h3></div><button class="icon-button" data-view="transactions">↗</button></div>${categoryBars(cats)}</article></div>
    <div class="dashboard-grid lower"><article class="panel recent-panel"><div class="panel-head"><div><span class="section-kicker">RECENT ACTIVITY</span><h3>รายการล่าสุด</h3></div><button class="link-button" data-view="transactions">ดูทั้งหมด →</button></div><div class="transaction-list">${recentTransactions()}</div></article><article class="panel insight-panel"><div class="insight-label"><span class="spark">✦</span> MONEYWISE INSIGHT</div><h3>${t.savings >= 20 ? 'คุณกำลังคุมเงินได้ดี' : 'ลองดูช่องว่างการออมของคุณ'}</h3><p>${t.savings >= 20 ? 'อัตราการออมเดือนนี้แตะเป้าหมาย 20% แล้ว เงินสำรองกำลังเดินหน้าอย่างมั่นคง' : `ตอนนี้คุณออมได้ ${t.savings.toFixed(1)}% ลองลดรายจ่ายหมวดที่สูงสุดลงอีกนิดเพื่อเข้าใกล้เป้าหมาย`}</p><button class="outline-button" data-view="options">สำรวจตัวเลือก →</button></article></div>
  </section>`;
}
function transactionsView() {
  const cats = [...new Set(state.transactions.map(t => t.category))];
  let rows = state.transactions.filter(t => (transactionFilter.type === 'all' || t.type === transactionFilter.type) && (transactionFilter.category === 'all' || t.category === transactionFilter.category) && `${t.category} ${t.note}`.toLowerCase().includes(transactionFilter.q.toLowerCase())).sort((a, b) => b.date.localeCompare(a.date));
  return `<section class="content-section fade-in"><div class="section-toolbar"><div><p class="muted">${rows.length} รายการที่พบ</p></div><button class="primary-button" data-action="add-transaction">+ เพิ่มรายการ</button></div><div class="filter-bar"><label class="search-field">⌕<input id="searchInput" placeholder="ค้นหาหมวดหมู่หรือหมายเหตุ..." value="${escapeHtml(transactionFilter.q)}" /></label><select id="typeFilter"><option value="all">ทุกประเภท</option><option value="income" ${transactionFilter.type === 'income' ? 'selected' : ''}>รายรับ</option><option value="expense" ${transactionFilter.type === 'expense' ? 'selected' : ''}>รายจ่าย</option></select><select id="categoryFilter"><option value="all">ทุกหมวดหมู่</option>${cats.map(c => `<option value="${escapeHtml(c)}" ${transactionFilter.category === c ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('')}</select></div><div class="transaction-cards">${rows.length ? rows.map(transactionCard).join('') : '<div class="panel empty-state">ไม่พบรายการที่ตรงกับตัวกรอง</div>'}</div><div class="callout"><span>⌁</span><div><b>เก็บข้อมูลในเครื่องของคุณ</b><p>ข้อมูลจะไม่ถูกส่งไปที่เซิร์ฟเวอร์ การล้างข้อมูลเว็บไซต์หรือเปลี่ยนอุปกรณ์อาจทำให้ข้อมูลหาย ควรส่งออกไฟล์สำรองเป็นระยะ</p></div></div></section>`;
}
function budgetView() {
  const month = currentMonth();
  const rows = budgetRows(month);
  const totalBudget = rows.reduce((sum, row) => sum + row.limit, 0);
  const totalSpent = rows.reduce((sum, row) => sum + row.spent, 0);
  const overCount = rows.filter(row => row.ratio >= 1).length;
  return `<section class="content-section fade-in"><div class="budget-hero"><div><p class="muted">MONTHLY BUDGET · ${monthLabel(month)}</p><h2>คุมรายจ่ายให้เงินทำงานกับคุณ</h2><p>ตั้งกรอบใช้จ่ายที่เหมาะกับชีวิตจริง แล้วดูสัญญาณเตือนก่อนงบจะบานปลาย</p></div><button class="primary-button" data-action="add-budget">+ ตั้งงบหมวดใหม่</button></div><div class="budget-summary"><article class="budget-summary-card"><span>งบทั้งหมด</span><strong>${money(totalBudget)}</strong><small>สำหรับ ${rows.length} หมวด</small></article><article class="budget-summary-card"><span>ใช้ไปแล้ว</span><strong class="${totalSpent > totalBudget ? 'danger-text' : 'mint-text'}">${money(totalSpent)}</strong><small>${totalBudget ? Math.round(totalSpent / totalBudget * 100) : 0}% ของงบรวม</small></article><article class="budget-summary-card"><span>เหลือใช้</span><strong>${money(Math.max(0, totalBudget - totalSpent))}</strong><small>${overCount ? `${overCount} หมวดเกินงบ` : 'ยังไม่มีหมวดเกินงบ'}</small></article></div><div class="budget-list panel"><div class="panel-head"><div><span class="section-kicker">SPENDING GUARDRAILS</span><h3>งบประมาณตามหมวด</h3></div><span class="select-ghost">${monthLabel(month)}</span></div>${rows.length ? rows.map(budgetRow).join('') : '<div class="empty-state">ยังไม่มีงบประมาณ กด “ตั้งงบหมวดใหม่” เพื่อเริ่มวางแผน</div>'}</div><div class="budget-tip"><span>✦</span><div><b>กติกาการแจ้งเตือน</b><p>ระบบจะแสดงสถานะ “ใกล้เต็ม” เมื่อใช้ถึง 80% และ “เกินงบ” เมื่อยอดใช้จริงมากกว่างบที่ตั้งไว้ โดยอิงจากรายการรายจ่ายของเดือนนี้</p></div></div></section>`;
}
function budgetRow(row) {
  const status = budgetStatus(row);
  const remaining = row.limit - row.spent;
  const progress = row.limit ? Math.min(100, Math.round(row.ratio * 100)) : row.spent ? 100 : 0;
  return `<div class="budget-row"><div class="budget-row-top"><div class="budget-category"><span class="budget-dot ${status}"></span><div><b>${escapeHtml(row.category)}</b><small>${row.limit === 0 && row.spent > 0 ? 'ยังไม่ได้ตั้งงบ' : status === 'over' ? 'ต้องทบทวนรายจ่าย' : status === 'near' ? 'ใกล้ถึงขีดจำกัด' : 'อยู่ในแผน'}</small></div></div><div class="budget-numbers"><strong class="${status === 'over' ? 'danger-text' : ''}">${money(row.spent)}</strong><span>${row.limit ? `/ ${money(row.limit)}` : '· ยังไม่ตั้งงบ'}</span><button class="mini-button" data-edit-budget="${escapeHtml(row.category)}">ตั้งงบ</button></div></div><div class="budget-track"><i class="${status}" style="width:${progress}%"></i></div><div class="budget-row-foot"><span>${row.limit === 0 ? 'เพิ่มงบเพื่อเริ่มติดตาม' : status === 'over' ? `เกิน ${money(Math.abs(remaining))}` : `เหลือ ${money(remaining)}`}</span><span>${row.limit ? `${Math.round(row.ratio * 100)}%` : '—'}</span></div></div>`;
}
function transactionRow(t) { return `<tr><td><div class="transaction-name"><span class="tx-icon ${t.type}">${t.type === 'income' ? '↗' : '↘'}</span><div><b>${escapeHtml(t.note || t.category)}</b><small>${t.type === 'income' ? 'รายรับ' : 'รายจ่าย'}</small></div></div></td><td>${dateText(t.date)}</td><td><span class="category-chip">${escapeHtml(t.category)}</span></td><td class="align-right amount ${t.type}">${t.type === 'income' ? '+' : '-'}${money(t.amount)}</td><td class="row-actions"><button data-edit="${t.id}" aria-label="แก้ไข">แก้ไข</button><button data-delete="${t.id}" aria-label="ลบ">ลบ</button></td></tr>`; }
function transactionCard(t) { return `<article class="transaction-card"><div class="transaction-card-main"><span class="tx-icon ${t.type}">${t.type === 'income' ? '↗' : '↘'}</span><div class="transaction-card-title"><b>${escapeHtml(t.note || t.category)}</b><small>${dateText(t.date)} · ${t.type === 'income' ? 'รายรับ' : 'รายจ่าย'}</small></div><strong class="amount ${t.type}">${t.type === 'income' ? '+' : '-'}${money(t.amount)}</strong></div><div class="transaction-card-meta"><span class="category-chip">${escapeHtml(t.category)}</span><div><button data-edit="${t.id}" aria-label="แก้ไขรายการ">แก้ไข</button><button data-delete="${t.id}" aria-label="ลบรายการ">ลบ</button></div></div></article>`; }
function optionsView() {
  const best = recommendation(state.options);
  return `<section class="content-section fade-in"><div class="options-intro"><div><p class="muted">วิเคราะห์จากข้อมูลที่คุณกรอก</p><h2>ตัวเลือกไหนเหมาะกับคุณที่สุด?</h2><p>ดูผลตอบแทนควบคู่กับระยะเวลาที่เงินถูกล็อกและความเสี่ยง ไม่ใช่ดูตัวเลขเดียว</p></div><button class="primary-button" data-action="add-option">+ เพิ่มตัวเลือก</button></div><div class="recommendation"><div class="rec-icon">✦</div><div><span class="section-kicker">ตัวเลือกแนะนำ · คะแนนความคุ้มค่า</span><h3>${escapeHtml(best?.name || 'ยังไม่มีตัวเลือก')}</h3><p>${best ? `คะแนนความคุ้มค่า ${scoreOption(best)}/100 · ผลตอบแทนคาดการณ์ ${money(expectedReturn(best))}` : 'เพิ่มตัวเลือกเพื่อเริ่มเปรียบเทียบ'}</p></div><span class="rec-arrow">→</span></div><div class="option-grid">${state.options.map(optionCard).join('')}</div><div class="market-risk panel"><div class="market-icon">◌</div><div><span class="section-kicker">MARKET RISK CONTEXT</span><h3>เช็กความเสี่ยงก่อนตัดสินใจ</h3><p>เมื่อดอกเบี้ย เงินเฟ้อ หรือเศรษฐกิจโลกเปลี่ยนแปลง ราคาสินทรัพย์อาจผันผวนมากขึ้น ควรกระจายความเสี่ยงและใช้เฉพาะเงินที่ไม่จำเป็นต้องใช้ในระยะสั้น</p><div class="risk-tags"><span>ดอกเบี้ย</span><span>เงินเฟ้อ</span><span>ความผันผวน</span></div></div></div></section>`;
}
function optionCard(o) { const score = scoreOption(o); return `<article class="option-card"><div class="option-head"><div><span class="option-symbol">${o.name.slice(0, 1)}</span><div class="option-title"><b>${escapeHtml(o.name)}</b><small>${escapeHtml(o.notes || 'ตัวเลือกที่คุณเพิ่มเอง')}</small></div></div><span class="risk-pill ${riskClass(o.risk)}">เสี่ยง${riskLabel(o.risk)}</span></div><div class="option-metrics"><div><small>ต้นทุนเริ่มต้น</small><b>${money(o.cost)}</b></div><div><small>ผลตอบแทน/ปี</small><b class="mint-text">${number(o.returnRate)}%</b></div><div><small>ระยะเวลา</small><b>${o.term} เดือน</b></div></div><div class="expected-return"><span>ผลตอบแทนที่คาดว่าจะได้รับ (โดยประมาณ)</span><strong>${money(expectedReturn(o))}</strong><small>คำนวณจากเงินต้น × ${number(o.returnRate)}% ต่อปี × ${o.term} เดือน</small></div><div class="score-row"><div><span>คะแนนความคุ้มค่า</span><strong>${score}<small>/100</small></strong></div><div class="meter"><i style="width:${score}%"></i></div></div><div class="option-footer"><span class="risk-note">${o.risk === 'high' ? 'ผันผวนสูง · เงินเย็นเท่านั้น' : o.risk === 'medium' ? 'ควรติดตามสถานการณ์' : 'เน้นรักษาเงินต้น'}</span><div><button class="mini-button" data-edit-option="${o.id}">แก้ไข</button><button class="delete-link" data-delete-option="${o.id}">ลบ</button></div></div></article>`; }
function categoryBreakdown() { const map = {}; state.transactions.filter(t => t.type === 'expense').forEach(t => { map[t.category] = (map[t.category] || 0) + Number(t.amount); }); return Object.entries(map).sort((a, b) => b[1] - a[1]); }
function categoryBars(cats) { const max = cats[0]?.[1] || 1; return cats.slice(0, 5).map(([name, val], i) => `<div class="bar-item"><div><span>${escapeHtml(name)}</span><b>${money(val)}</b></div><div class="bar-track"><i class="bar-${i}" style="width:${Math.round(val / max * 100)}%"></i></div></div>`).join('') || '<div class="empty-state">ยังไม่มีรายจ่าย</div>'; }
function recentTransactions() { return [...state.transactions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4).map(t => `<div class="recent-row"><span class="tx-icon ${t.type}">${t.type === 'income' ? '↗' : '↘'}</span><div><b>${escapeHtml(t.note || t.category)}</b><small>${dateText(t.date)} · ${escapeHtml(t.category)}</small></div><strong class="amount ${t.type}">${t.type === 'income' ? '+' : '-'}${money(t.amount)}</strong></div>`).join(''); }
function cashflowChart() { const data = [0, 38, 30, 53, 44, 68, 61, 86, 76, 92, 83, 100]; const expense = [0, 18, 28, 22, 36, 32, 42, 39, 51, 47, 56, 62]; const points = arr => arr.map((v, i) => `${(i * 9.09).toFixed(2)},${(104 - v).toFixed(2)}`).join(' '); return `<div class="chart-svg"><div class="chart-y"><span>50k</span><span>25k</span><span>0</span></div><div class="chart-area"><div class="grid-line one"></div><div class="grid-line two"></div><div class="grid-line three"></div><svg viewBox="0 0 100 104" preserveAspectRatio="none"><polyline points="${points(data)}" fill="none" stroke="#2DD4BF" stroke-width="2.5" vector-effect="non-scaling-stroke"/><polyline points="${points(expense)}" fill="none" stroke="#F59E0B" stroke-width="2" vector-effect="non-scaling-stroke" stroke-dasharray="4 3"/></svg><div class="chart-x"><span>1 ธ.ค.</span><span>8 ธ.ค.</span><span>15 ธ.ค.</span><span>21 ธ.ค.</span></div></div></div>`; }

function bindEvents() {
  document.querySelectorAll('[data-view]').forEach(el => el.addEventListener('click', () => { activeView = el.dataset.view; render(); }));
  document.querySelectorAll('[data-action="add-transaction"]').forEach(el => el.addEventListener('click', () => openTransactionModal()));
  document.querySelectorAll('[data-action="add-option"]').forEach(el => el.addEventListener('click', () => openOptionModal()));
  document.querySelectorAll('[data-action="add-budget"]').forEach(el => el.addEventListener('click', () => openBudgetModal()));
  document.querySelectorAll('[data-edit]').forEach(el => el.addEventListener('click', () => openTransactionModal(el.dataset.edit)));
  document.querySelectorAll('[data-delete]').forEach(el => el.addEventListener('click', () => deleteTransaction(el.dataset.delete)));
  document.querySelectorAll('[data-edit-option]').forEach(el => el.addEventListener('click', () => openOptionModal(el.dataset.editOption)));
  document.querySelectorAll('[data-delete-option]').forEach(el => el.addEventListener('click', () => deleteOption(el.dataset.deleteOption)));
  document.querySelectorAll('[data-edit-budget]').forEach(el => el.addEventListener('click', () => openBudgetModal(el.dataset.editBudget)));
  document.querySelector('#searchInput')?.addEventListener('input', e => { transactionFilter.q = e.target.value; render(); focusSearch(); });
  document.querySelector('#typeFilter')?.addEventListener('change', e => { transactionFilter.type = e.target.value; render(); });
  document.querySelector('#categoryFilter')?.addEventListener('change', e => { transactionFilter.category = e.target.value; render(); });
  document.querySelectorAll('[data-export]').forEach(el => el.addEventListener('click', () => el.dataset.export === 'csv' ? exportCsv() : exportData()));
  document.querySelector('#importInput')?.addEventListener('change', importData);
}
function focusSearch() { const input = document.querySelector('#searchInput'); if (input) { input.focus(); input.setSelectionRange(input.value.length, input.value.length); } }
function openTransactionModal(id = null) { editingId = id; const t = id ? state.transactions.find(x => x.id === id) : { type: 'expense', amount: '', category: 'อาหาร', date: new Date().toISOString().slice(0, 10), note: '' }; document.querySelector('#modalRoot').innerHTML = `<div class="modal-backdrop"><form class="modal" id="txForm"><button type="button" class="modal-close" data-close>×</button><span class="section-kicker">${id ? 'EDIT TRANSACTION' : 'NEW TRANSACTION'}</span><h2>${id ? 'แก้ไขรายการ' : 'เพิ่มรายการใหม่'}</h2><div class="segmented"><label><input type="radio" name="type" value="expense" ${t.type === 'expense' ? 'checked' : ''}>รายจ่าย</label><label><input type="radio" name="type" value="income" ${t.type === 'income' ? 'checked' : ''}>รายรับ</label></div><label>จำนวนเงิน (บาท)<input name="amount" type="number" min="0" step="0.01" required value="${t.amount}"></label><div class="form-two"><label>หมวดหมู่<select name="category">${['อาหาร','ที่อยู่อาศัย','เดินทาง','สุขภาพ','ช้อปปิ้ง','งานเสริม','เงินเดือน','อื่น ๆ'].map(c => `<option ${t.category === c ? 'selected' : ''}>${c}</option>`).join('')}</select></label><label>วันที่<input name="date" type="date" required value="${t.date}"></label></div><label>หมายเหตุ<input name="note" placeholder="เช่น ค่าเช่าห้อง" value="${escapeHtml(t.note)}"></label><button class="primary-button full" type="submit">บันทึกรายการ</button></form></div>`; document.querySelector('[data-close]').addEventListener('click', closeModal); document.querySelector('#txForm').addEventListener('submit', saveTransaction); }
function saveTransaction(e) { e.preventDefault(); const f = new FormData(e.target); const item = { id: editingId || uid('t'), type: f.get('type'), amount: Number(f.get('amount')), category: f.get('category'), date: f.get('date'), note: f.get('note') }; const wasEditing = Boolean(editingId); if (editingId) state.transactions = state.transactions.map(x => x.id === editingId ? item : x); else state.transactions.push(item); persist(); closeModal(); render(); showToast(wasEditing ? 'แก้ไขรายการแล้ว' : 'เพิ่มรายการแล้ว'); if (item.type === 'expense') { const alert = budgetAlert(item.date.slice(0, 7)); if (alert && alert.category === item.category) setTimeout(() => showToast(`แจ้งเตือน: ${alert.category} เกินงบแล้ว`), 500); } }
function deleteTransaction(id) { if (!confirm('ต้องการลบรายการนี้ใช่ไหม?')) return; state.transactions = state.transactions.filter(t => t.id !== id); persist(); showToast('ลบรายการแล้ว'); render(); }
function openOptionModal(id = null) { editingId = id; const o = id ? state.options.find(x => x.id === id) : { name: '', cost: '', returnRate: '', term: 12, risk: 'medium', notes: '' }; document.querySelector('#modalRoot').innerHTML = `<div class="modal-backdrop"><form class="modal" id="optionForm"><button type="button" class="modal-close" data-close>×</button><span class="section-kicker">${id ? 'EDIT OPTION' : 'NEW OPTION'}</span><h2>${id ? 'แก้ไขตัวเลือก' : 'เพิ่มตัวเลือกทางการเงิน'}</h2><label>ชื่อตัวเลือก<input name="name" required placeholder="เช่น ฝากประจำ 12 เดือน" value="${escapeHtml(o.name)}"></label><div class="form-two"><label>ต้นทุนเริ่มต้น<input name="cost" type="number" min="0" required value="${o.cost}"></label><label>ผลตอบแทนต่อปี (%)<input name="returnRate" type="number" min="0" step="0.1" required value="${o.returnRate}"></label></div><div class="form-two"><label>ระยะเวลา (เดือน)<input name="term" type="number" min="1" required value="${o.term}"></label><label>ระดับความเสี่ยง<select name="risk"><option value="low" ${o.risk === 'low' ? 'selected' : ''}>ต่ำ</option><option value="medium" ${o.risk === 'medium' ? 'selected' : ''}>กลาง</option><option value="high" ${o.risk === 'high' ? 'selected' : ''}>สูง</option></select></label></div><label>เงื่อนไข / หมายเหตุ<textarea name="notes" rows="3" placeholder="สภาพคล่อง, ปัจจัยเสี่ยง...">${escapeHtml(o.notes)}</textarea></label><button class="primary-button full" type="submit">บันทึกตัวเลือก</button></form></div>`; document.querySelector('[data-close]').addEventListener('click', closeModal); document.querySelector('#optionForm').addEventListener('submit', saveOption); }
function saveOption(e) { e.preventDefault(); const f = new FormData(e.target); const item = { id: editingId || uid('o'), name: f.get('name'), cost: Number(f.get('cost')), returnRate: Number(f.get('returnRate')), term: Number(f.get('term')), risk: f.get('risk'), notes: f.get('notes') }; const wasEditing = Boolean(editingId); if (editingId) state.options = state.options.map(x => x.id === editingId ? item : x); else state.options.push(item); persist(); closeModal(); render(); showToast(wasEditing ? 'แก้ไขตัวเลือกแล้ว' : 'เพิ่มตัวเลือกแล้ว'); }
function deleteOption(id) { if (!confirm('ต้องการลบตัวเลือกนี้ใช่ไหม?')) return; state.options = state.options.filter(o => o.id !== id); persist(); showToast('ลบตัวเลือกแล้ว'); render(); }
function openBudgetModal(category = '') { const month = currentMonth(); const existing = budgetForMonth(month)[category] || ''; const categories = ['อาหาร', 'ที่อยู่อาศัย', 'เดินทาง', 'สุขภาพ', 'ช้อปปิ้ง', 'การศึกษา', 'บันเทิง', 'อื่น ๆ']; document.querySelector('#modalRoot').innerHTML = `<div class="modal-backdrop"><form class="modal" id="budgetForm"><button type="button" class="modal-close" data-close>×</button><span class="section-kicker">MONTHLY BUDGET · ${monthLabel(month)}</span><h2>${category ? 'แก้ไขงบประมาณ' : 'ตั้งงบประมาณรายเดือน'}</h2><label>หมวดหมู่<select name="category" ${category ? 'disabled' : ''}>${categories.map(c => `<option ${category === c ? 'selected' : ''}>${c}</option>`).join('')}</select></label><label>วงเงินต่อเดือน (บาท)<input name="amount" type="number" min="0" step="100" required placeholder="เช่น 5000" value="${existing}"></label><p class="form-hint">ยอดใช้จริงจะคำนวณจากรายการรายจ่ายที่อยู่ในเดือน ${monthLabel(month)}</p><button class="primary-button full" type="submit">บันทึกงบประมาณ</button></form></div>`; document.querySelector('[data-close]').addEventListener('click', closeModal); document.querySelector('#budgetForm').addEventListener('submit', e => saveBudget(e, category)); }
function saveBudget(e, editingCategory = '') { e.preventDefault(); const f = new FormData(e.target); const category = editingCategory || f.get('category'); const amount = Number(f.get('amount')); if (!state.budgets) state.budgets = {}; if (!state.budgets[currentMonth()]) state.budgets[currentMonth()] = {}; state.budgets[currentMonth()][category] = amount; persist(); closeModal(); render(); showToast(`บันทึกงบ ${category} แล้ว`); }
function closeModal() { document.querySelector('#modalRoot').innerHTML = ''; editingId = null; }
function showToast(message) { const el = document.querySelector('#toast'); if (!el) return; el.textContent = message; el.classList.add('show'); setTimeout(() => el.classList.remove('show'), 2400); }
function exportData() { const blob = new Blob([JSON.stringify({ ...state, exportedAt: new Date().toISOString() }, null, 2)], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `moneywise-backup-${new Date().toISOString().slice(0, 10)}.json`; a.click(); URL.revokeObjectURL(a.href); showToast('ส่งออกไฟล์สำรองแล้ว'); }
function exportCsv() { const header = ['วันที่', 'ประเภท', 'หมวดหมู่', 'จำนวนเงิน', 'หมายเหตุ']; const lines = state.transactions.map(t => [t.date, t.type === 'income' ? 'รายรับ' : 'รายจ่าย', t.category, t.amount, t.note || ''].map(value => `"${String(value).replaceAll('"', '""')}"`).join(',')); const csv = `\uFEFF${header.join(',')}\n${lines.join('\n')}`; const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `moneywise-transactions-${new Date().toISOString().slice(0, 10)}.csv`; a.click(); URL.revokeObjectURL(a.href); showToast('ส่งออก CSV แล้ว'); }
function importData(e) { const file = e.target.files[0]; if (!file) return; const reader = new FileReader(); reader.onload = () => { try { const incoming = JSON.parse(reader.result); if (!Array.isArray(incoming.transactions) || !Array.isArray(incoming.options)) throw new Error(); state = { transactions: incoming.transactions, options: incoming.options, budgets: incoming.budgets || {} }; persist(); render(); showToast('นำเข้าข้อมูลสำเร็จ'); } catch { showToast('ไฟล์ไม่ถูกต้อง'); } }; reader.readAsText(file); }

render();
