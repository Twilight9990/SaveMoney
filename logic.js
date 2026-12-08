const SUPABASE_URL = "https://lelrbmwabuyhedptriaa.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_iB76sUtc7seB-8TkW8GqoQ_rU1xTDRs";

const supabaseClient =
  window.supabase && !SUPABASE_URL.includes("xxxxxxxxxxxx")
    ? window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY)
    : null;

const TABLE_NAME = "budget_items";

function ensureSupabaseClient() {
  if (!supabaseClient) {
    console.error("ยังไม่ได้ตั้งค่า SUPABASE_URL หรือ SUPABASE_PUBLISHABLE_KEY ให้ถูกต้อง");
    return false;
  }
  return true;
}

// โหลดรายการทั้งหมดจาก Supabase แล้วจัดกลุ่มตาม date_key: { "2026-12-08": [ ... ] }
async function loadAllRecords() {
  if (!ensureSupabaseClient()) return {};

  const { data, error } = await supabaseClient
    .from(TABLE_NAME)
    .select("id, date_key, type, amount, note, created_at")
    .order("created_at", { ascending: true });

  if (error) {
    console.error("โหลดข้อมูลจาก Supabase ไม่สำเร็จ:", error.message);
    return {};
  }

  const grouped = {};
  (data || []).forEach((row) => {
    if (!row.date_key) return;
    if (!Array.isArray(grouped[row.date_key])) {
      grouped[row.date_key] = [];
    }
    grouped[row.date_key].push({
      id: row.id,
      type: row.type === "income" ? "income" : "expense",
      amount: Number(row.amount) || 0,
      note: row.note || ""
    });
  });

  return grouped;
}

// ดึงรายการทั้งหมดของวันที่ระบุ (เช่น "2026-12-08")
async function getDayItems(dateKey) {
  if (!dateKey || !ensureSupabaseClient()) return [];

  const { data, error } = await supabaseClient
    .from(TABLE_NAME)
    .select("id, date_key, type, amount, note, created_at")
    .eq("date_key", dateKey)
    .order("created_at", { ascending: true });

  if (error) {
    console.error("ดึงรายการรายวันไม่สำเร็จ:", error.message);
    return [];
  }

  return (data || []).map((row) => ({
    id: row.id,
    type: row.type === "income" ? "income" : "expense",
    amount: Number(row.amount) || 0,
    note: row.note || ""
  }));
}

// เพิ่มรายการใหม่ลงตาราง budget_items (type = "income" หรือ "expense")
async function addDayItem(dateKey, type, amount, note) {
  const numericAmount = Number(amount);
  if (!dateKey) return { ok: false, message: "กรุณาเลือกวันที่ในปฏิทินก่อน" };
  if (!numericAmount || numericAmount <= 0) {
    return { ok: false, message: "กรุณากรอกจำนวนเงินมากกว่า 0" };
  }
  if (!ensureSupabaseClient()) {
    return { ok: false, message: "ยังไม่ได้เชื่อมต่อฐานข้อมูล Supabase" };
  }

  const payload = {
    date_key: dateKey,
    type: type === "income" ? "income" : "expense",
    amount: numericAmount,
    note: (note || "").trim() || (type === "income" ? "รายรับ" : "รายจ่าย")
  };

  const { error } = await supabaseClient.from(TABLE_NAME).insert([payload]);

  if (error) {
    console.error("บันทึกรายการไม่สำเร็จ:", error.message);
    return { ok: false, message: "บันทึกข้อมูลขึ้นฐานข้อมูลไม่สำเร็จ" };
  }

  return { ok: true };
}

// ลบรายการย่อยตาม id ในตาราง budget_items
async function deleteDayItem(dateKey, itemId) {
  if (!ensureSupabaseClient()) return;

  const { error } = await supabaseClient
    .from(TABLE_NAME)
    .delete()
    .eq("id", itemId);

  if (error) {
    console.error("ลบรายการไม่สำเร็จ:", error.message);
  }
}

// คำนวณยอดเงินคงเหลือทั้งหมด และยอดที่ใช้ได้ต่อวันจากข้อมูลในฐานข้อมูล
async function calculateBudgetSummary(daysLeft) {
  const records = await loadAllRecords();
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
async function renderBudgetSummaryUI(daysLeft) {
  const summary = await calculateBudgetSummary(daysLeft);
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
async function renderRightDayList(dateKey, containerId, onAfterChange) {
  const container = document.getElementById(containerId);
  if (!container) return;

  const items = await getDayItems(dateKey);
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
    delBtn.addEventListener("click", async () => {
      await deleteDayItem(dateKey, item.id);
      await renderRightDayList(dateKey, containerId, onAfterChange);
      if (typeof onAfterChange === "function") {
        await onAfterChange();
      }
    });

    row.appendChild(info);
    row.appendChild(delBtn);
    container.appendChild(row);
  });
}
