const APP_PASSWORD = "27032549";
const AUTH_KEY = "couple_budget_logged_in";

const SUPABASE_URL = "https://xxxxxxxxxxxx.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_หรือ_anon_key_ของคุณ";

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY
);

// ================= ส่วนของหน้า Login (index.html) =================
const passwordInput = document.getElementById("password-input");
const loginBtn = document.getElementById("login-btn");
const loginError = document.getElementById("login-error");

if (loginBtn) {
  loginBtn.addEventListener("click", () => {
    if (passwordInput.value === APP_PASSWORD) {
      loginError.textContent = "";
      passwordInput.value = "";
      sessionStorage.setItem(AUTH_KEY, "true");
      // สั่งเปลี่ยนหน้าไปยัง page2.html ทันที
      window.location.href = "page2.html";
    } else {
      loginError.textContent = "รหัสผ่านไม่ถูกต้อง กรุณาลองใหม่";
    }
  });
}

// ================= ส่วนของหน้าปฏิทิน (page2.html) =================
const calendarGrid = document.getElementById("calendar-grid");
const logoutBtn = document.getElementById("logout-btn");
const dayDetailBox = document.getElementById("day-detail-box");
const selectedDayTitle = document.getElementById("selected-day-title");

let selectedDateKey = null;
let currentDaysLeft = 1;

if (calendarGrid) {
  // ถ้ายังไม่ได้ล็อกอินแล้วเผลอเปิด page2.html ตรงๆ ให้เด้งกลับไปหน้า index.html
  if (sessionStorage.getItem(AUTH_KEY) !== "true") {
    window.location.href = "index.html";
  } else {
    initCalendarPage();
  }
}

function initCalendarPage() {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const today = now.getDate();

  const totalDaysInMonth = new Date(year, month + 1, 0).getDate();
  const daysLeft = totalDaysInMonth - today + 1;

  const monthNames = [
    "มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน",
    "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"
  ];

  document.getElementById("month-title").textContent = `${monthNames[month]} ${year + 543}`;
  document.getElementById("today-text").textContent = `วันที่ ${today}`;
  document.getElementById("days-left-text").textContent = `${daysLeft} วัน`;

  renderCalendar(year, month, today, totalDaysInMonth);
  currentDaysLeft = daysLeft;
  renderBudgetSummaryUI(currentDaysLeft);
}

function renderCalendar(year, month, today, totalDaysInMonth) {
  calendarGrid.innerHTML = "";
  

  const firstDayOfWeek = new Date(year, month, 1).getDay();

  // 1. สร้างช่องว่างต้นเดือน (ก่อนวันที่ 1)
  for (let i = 0; i < firstDayOfWeek; i++) {
    const emptyCell = document.createElement("div");
    emptyCell.className = "day-cell empty";
    calendarGrid.appendChild(emptyCell);
  }

  // 2. สร้างช่องวันที่ 1 ถึงวันสุดท้ายของเดือน
  for (let day = 1; day <= totalDaysInMonth; day++) {
    const cell = document.createElement("div");
    cell.className = "day-cell";
    cell.addEventListener("click", () => {
      document.querySelectorAll(".day-cell").forEach((el) => el.classList.remove("selected"));
      cell.classList.add("selected");

      selectedDateKey = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      selectedDayTitle.textContent = `จัดการข้อมูลวันที่ ${day}/${month + 1}/${year + 543}`;
      dayDetailBox.classList.remove("hidden");

      renderRightDayList(selectedDateKey, "day-items-list", () => {
        renderBudgetSummaryUI(currentDaysLeft);
      });
    });

    // เช็กว่าเป็นวันอาทิตย์ไหม เพื่อเปลี่ยนสีตัวเลข
    const currentDayOfWeek = new Date(year, month, day).getDay();
    if (currentDayOfWeek === 0) {
      cell.classList.add("sun");
    }

    if (day === today) {
      cell.classList.add("today");
    }

    // สร้างวงกลมเลขวันที่
    const dayNumber = document.createElement("span");
    dayNumber.className = "day-number";
    dayNumber.textContent = day;
    cell.appendChild(dayNumber);

    // พื้นที่ว่างด้านล่างของช่อง (เผื่อแสดงสถานะ Complete หรือยอดเงินในขั้นถัดไป)
    const dayStatus = document.createElement("div");
    dayStatus.className = "day-status";
    cell.appendChild(dayStatus);

    cell.addEventListener("click", () => {
      document.querySelectorAll(".day-cell").forEach((el) => el.classList.remove("selected"));
      cell.classList.add("selected");

      selectedDateKey = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      selectedDayTitle.textContent = `จัดการข้อมูลวันที่ ${day}/${month + 1}/${year + 543}`;
      dayDetailBox.classList.remove("hidden");
    });

    calendarGrid.appendChild(cell);
  }

  // 3. เติมช่องว่างท้ายเดือนให้ตารางเต็มแถว 7 ช่องพอดี
  const totalCells = firstDayOfWeek + totalDaysInMonth;
  const remainingCells = (7 - (totalCells % 7)) % 7;
  for (let i = 0; i < remainingCells; i++) {
    const emptyCell = document.createElement("div");
    emptyCell.className = "day-cell empty";
    calendarGrid.appendChild(emptyCell);
  }
}

if (logoutBtn) {
  logoutBtn.addEventListener("click", () => {
    sessionStorage.removeItem(AUTH_KEY);
    window.location.href = "index.html";
  });
}

const completeDayBtn = document.getElementById("complete-day-btn");
const incomeInput = document.getElementById("income-input");
const incomeNote = document.getElementById("income-note");
const expenseInput = document.getElementById("expense-input");
const expenseNote = document.getElementById("expense-note");
const formMessage = document.getElementById("form-message");

function refreshAllBudgetUI() {
  renderBudgetSummaryUI(currentDaysLeft);
  if (selectedDateKey) {
    renderRightDayList(selectedDateKey, "day-items-list", () => {
      renderBudgetSummaryUI(currentDaysLeft);
    });
  }
}

if (completeDayBtn) {
  completeDayBtn.addEventListener("click", () => {
    if (!selectedDateKey) {
      formMessage.textContent = "กรุณาเลือกวันที่ในปฏิทินก่อน";
      return;
    }

    const incomeVal = Number(incomeInput.value);
    const expenseVal = Number(expenseInput.value);
    let addedCount = 0;

    if (incomeVal > 0) {
      const resIncome = addDayItem(selectedDateKey, "income", incomeVal, incomeNote.value);
      if (resIncome.ok) addedCount++;
    }

    if (expenseVal > 0) {
      const resExpense = addDayItem(selectedDateKey, "expense", expenseVal, expenseNote.value);
      if (resExpense.ok) addedCount++;
    }

    if (addedCount === 0) {
      formMessage.textContent = "กรุณากรอกจำนวนเงินเข้า หรือเงินออก อย่างน้อย 1 ช่อง";
      return;
    }

    formMessage.textContent = "";
    incomeInput.value = "";
    incomeNote.value = "";
    expenseInput.value = "";
    expenseNote.value = "";

    refreshAllBudgetUI();
  });
}
