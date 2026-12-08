const STORAGE_KEY = "couple_budget_records_v1";

// โครงสร้างข้อมูล: { "2026-12-08": [ { id, type: "income" | "expense", amount, note } ] }
function loadAllRecords() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch (e) {
    return {};
  }
}

function saveAllRecords(records) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
}

// ดึงรายการทั้งหมดของวันที่ระบุ (เช่น "2026-12-08")
function getDayItems(dateKey) {
  const records = loadAllRecords();
  return Array.isArray(records[dateKey]) ? records[dateKey] : [];
}

// เพิ่มรายการใหม่ (type = "income" หรือ "expense")
function addDayItem(dateKey, type, amount, note) {
  const numericAmount = Number(amount);
  if (!dateKey) return { ok: false, message: "กรุณาเลือกวันที่ในปฏิทินก่อน" };
  if (!numericAmount || numericAmount <= 0) {
    return { ok: false, message: "กรุณากรอกจำนวนเงินมากกว่า 0" };
  }

  const records = loadAllRecords();
  if (!Array.isArray(records[dateKey])) {
    records[dateKey] = [];
  }

  records[dateKey].push({
    id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    type: type === "income" ? "income" : "expense",
    amount: numericAmount,
    note: (note || "").trim() || (type === "income" ? "รายรับ" : "รายจ่าย")
  });

  saveAllRecords(records);
  return { ok: true };
}

// ลบรายการย่อยตาม itemId ในวันที่ระบุ (ใช้สำหรับลบเพื่อแก้ไขหรือยกเลิกรายการ)
function deleteDayItem(dateKey, itemId) {
  const records = loadAllRecords();
  if (!Array.isArray(records[dateKey])) return;

  records[dateKey] = records[dateKey].filter((item) => item.id !== itemId);
  if (records[dateKey].length === 0) {
    delete records[dateKey];
  }
  saveAllRecords(records);
}

// คำนวณยอดเงินคงเหลือทั้งหมด (รวมทุกวันในข้อมูลที่บันทึก) และยอดที่ใช้ได้ต่อวัน
function calculateBudgetSummary(daysLeft) {
  const records = loadAllRecords();
  let totalIncome = 0;
  let totalExpense = 0;

  Object.values(records).forEach((dayList) => {
    if (!Array.isArray(dayList)) return;
    dayList.forEach((item) => {
      if (item.type === "income") {
        totalIncome += Number(item.amount) || 0;
      } else if (item.type === "expense") {
        totalExpense += Number(item.amount) || 0;
      }
    });
  });

  const remainingBalance = totalIncome - totalExpense;
  const safeDaysLeft = Math.max(1, Number(daysLeft) || 1);
  const dailyBudget = remainingBalance / safeDaysLeft;

  return {
    totalIncome,
    totalExpense,
    remainingBalance,
    dailyBudget
  };
}

// อัปเดตตัวเลขสรุปด้านบนหน้าเว็บ
function renderBudgetSummaryUI(daysLeft) {
  const summary = calculateBudgetSummary(daysLeft);
  const balanceEl = document.getElementById("balance-text");
  const dailyEl = document.getElementById("daily-budget-text");

  if (balanceEl) {
    balanceEl.textContent = `${summary.remainingBalance.toLocaleString("th-TH")} บาท`;
  }
  if (dailyEl) {
    const roundedDaily = Math.floor(summary.dailyBudget);
    dailyEl.textContent = `${roundedDaily.toLocaleString("th-TH")} บาท/วัน`;
  }
}

// แสดงลิสต์เงินเข้า/เงินออกของวันที่เลือกในกล่องด้านขวา พร้อมปุ่มลบแต่ละรายการ
function renderRightDayList(dateKey, containerId, onAfterChange) {
  const container = document.getElementById(containerId);
  if (!container) return;

  const items = getDayItems(dateKey);
  container.innerHTML = "";

  if (items.length === 0) {
    container.innerHTML = `<p class="empty-list-text">ยังไม่มีรายการในวันนี้</p>`;
    return;
  }

  items.forEach((item) => {
    const row = document.createElement("div");
    row.className = `tx-item ${item.type}`;

    const sign = item.type === "income" ? "+" : "-";
    const labelType = item.type === "income" ? "เงินเข้า" : "เงินออก";

    const info = document.createElement("div");
    info.className = "tx-info";
    info.innerHTML = `
      <span class="tx-badge">${labelType}</span>
      <strong>${sign}${item.amount.toLocaleString("th-TH")} บาท</strong>
      <small>${item.note}</small>
    `;

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "delete-item-btn";
    delBtn.textContent = "ลบ";
    delBtn.addEventListener("click", () => {
      deleteDayItem(dateKey, item.id);
      renderRightDayList(dateKey, containerId, onAfterChange);
      if (typeof onAfterChange === "function") {
        onAfterChange();
      }
    });

    row.appendChild(info);
    row.appendChild(delBtn);
    container.appendChild(row);
  });
}