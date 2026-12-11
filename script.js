
const STORAGE_KEY = "floosy_finance_v3";

const emptyData = () => ({
  budget: {
    base: 0,
    charity: 0,
    association: 0,
    saving: 0
  },
  transactions: [],
  periods: [],
  periodName: "",
  periodType: ""
});

let data = loadData();

function loadData() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!saved) return emptyData();

    return {
      ...emptyData(),
      ...saved,
      budget: {
        ...emptyData().budget,
        ...(saved.budget || {})
      },
      transactions: Array.isArray(saved.transactions) ? saved.transactions : [],
      periods: Array.isArray(saved.periods) ? saved.periods : []
    };
  } catch {
    return emptyData();
  }
}

function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

// أرقام لاتينية (0 1 2 ...) مع الحفاظ على النصوص العربية
const DIGITS_LOCALE = "ar-EG-u-nu-latn";

function money(value) {
  return Number(value || 0).toLocaleString(DIGITS_LOCALE, {
    maximumFractionDigits: 2
  });
}

function latinDigits(value) {
  return String(value).replace(/[٠-٩]/g, digit => "٠١٢٣٤٥٦٧٨٩".indexOf(digit));
}

function getNumber(id) {
  return Number(document.getElementById(id).value) || 0;
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function getFixedTotal() {
  const b = data.budget;
  return b.charity + b.association + b.saving;
}

function getAvailable() {
  return Math.max(0, data.budget.base - getFixedTotal());
}

function getIncome() {
  return data.transactions
    .filter(t => t.type === "income")
    .reduce((sum, t) => sum + Number(t.amount), 0);
}

function getExpenses() {
  return data.transactions
    .filter(t => t.type === "expense")
    .reduce((sum, t) => sum + Number(t.amount), 0);
}

function getRemaining() {
  return data.budget.base - getFixedTotal() + getIncome() - getExpenses();
}

function updateBudgetPreview() {
  const base = getNumber("baseBudget");
  const fixed = getNumber("charity") +
    getNumber("association") +
    getNumber("saving");

  const preview = document.getElementById("fixedPreview");
  preview.textContent = `المتاح بعد التقسيمات: ${money(base - fixed)} جنيه`;

  preview.style.color = base - fixed < 0 ? "#ed7777" : "";
}

["baseBudget", "charity", "association", "saving"].forEach(id => {
  document.getElementById(id).addEventListener("input", updateBudgetPreview);
});

// حفظ الميزانية بدون حذف العمليات
document.getElementById("budgetForm").addEventListener("submit", event => {
  event.preventDefault();

  const base = getNumber("baseBudget");
  const charity = getNumber("charity");
  const association = getNumber("association");
  const saving = getNumber("saving");

  if (base <= 0) {
    alert("اكتبي ميزانية أساسية أكبر من صفر.");
    return;
  }

  if ([charity, association, saving].some(value => value < 0)) {
    alert("التقسيمات لا يمكن أن تكون أرقامًا سالبة.");
    return;
  }

  if (charity + association + saving > base) {
    alert("مجموع التقسيمات الثابتة أكبر من الميزانية الأساسية.");
    return;
  }

  data.budget = { base, charity, association, saving };

  if (!data.periodName) {
    data.periodName = "الفترة الحالية";
    data.periodType = "غير محددة";
  }

  saveData();
  renderAll();
  alert("تم حفظ الميزانية بنجاح.");
});

// إضافة عملية جديدة
document.getElementById("transactionForm").addEventListener("submit", event => {
  event.preventDefault();

  const type = document.getElementById("transactionType").value;
  const title = document.getElementById("transactionTitle").value.trim();
  const category = document.getElementById("transactionCategory").value;
  const amount = getNumber("transactionAmount");

  if (!title || amount <= 0) {
    alert("تأكدي من كتابة اسم العملية ومبلغ صحيح.");
    return;
  }

  if (data.budget.base <= 0) {
    alert("احفظي الميزانية الأساسية أولًا.");
    return;
  }

  const now = new Date();

  data.transactions.unshift({
    id: createId(),
    type,
    title,
    category,
    amount,
    date: now.toLocaleDateString(DIGITS_LOCALE),
    time: now.toLocaleTimeString(DIGITS_LOCALE, {
      hour: "2-digit",
      minute: "2-digit"
    }),
    createdAt: now.toISOString()
  });

  saveData();
  event.target.reset();
  renderAll();
});

function createId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

// عرض العمليات
function renderTransactions() {
  const container = document.getElementById("transactionsList");
  const count = document.getElementById("transactionCount");

  count.textContent = `${data.transactions.length} عملية`;

  if (!data.transactions.length) {
    container.innerHTML = '<p class="empty">لا توجد عمليات حتى الآن</p>';
    return;
  }

  container.innerHTML = data.transactions.map(t => `
    <div class="transaction-item">
      <div class="transaction-info">
        <strong>${escapeHTML(t.title)}</strong>
        <small>
          ${escapeHTML(t.category)} • ${escapeHTML(latinDigits(t.date || ""))}
          ${t.time ? " • " + escapeHTML(latinDigits(t.time)) : ""}
        </small>
      </div>

      <span class="transaction-amount ${t.type === "income" ? "income" : "expense"}">
        ${t.type === "income" ? "+" : "-"} ${money(t.amount)} ج
      </span>

      <div class="transaction-actions">
        <button class="action-btn" data-edit="${escapeHTML(t.id)}">تعديل</button>
        <button class="action-btn delete-btn" data-delete="${escapeHTML(t.id)}">حذف</button>
      </div>
    </div>
  `).join("");
}

// التعامل مع أزرار التعديل والحذف
document.getElementById("transactionsList").addEventListener("click", event => {
  const editButton = event.target.closest("[data-edit]");
  const deleteButton = event.target.closest("[data-delete]");

  if (editButton) {
    openEditModal(editButton.dataset.edit);
  }

  if (deleteButton) {
    deleteTransaction(deleteButton.dataset.delete);
  }
});

function deleteTransaction(id) {
  const transaction = data.transactions.find(t => String(t.id) === String(id));
  if (!transaction) return;

  const confirmed = confirm(`هل أنتِ متأكدة من حذف عملية "${transaction.title}"؟`);

  if (!confirmed) return;

  data.transactions = data.transactions.filter(
    t => String(t.id) !== String(id)
  );

  saveData();
  renderAll();
}

// فتح نافذة تعديل العملية
const editModal = document.getElementById("editModal");

function openEditModal(id) {
  const transaction = data.transactions.find(
    t => String(t.id) === String(id)
  );

  if (!transaction) return;

  document.getElementById("editId").value = transaction.id;
  document.getElementById("editType").value = transaction.type;
  document.getElementById("editTitle").value = transaction.title;
  document.getElementById("editCategory").value = transaction.category;
  document.getElementById("editAmount").value = transaction.amount;

  editModal.classList.add("show");
}

function closeEditModal() {
  editModal.classList.remove("show");
}

document.getElementById("closeEditModal").addEventListener("click", closeEditModal);
document.getElementById("cancelEdit").addEventListener("click", closeEditModal);

editModal.addEventListener("click", event => {
  if (event.target === editModal) closeEditModal();
});

// حفظ التعديلات
document.getElementById("editForm").addEventListener("submit", event => {
  event.preventDefault();

  const id = document.getElementById("editId").value;
  const transaction = data.transactions.find(
    t => String(t.id) === String(id)
  );

  if (!transaction) {
    alert("العملية غير موجودة.");
    closeEditModal();
    return;
  }

  const title = document.getElementById("editTitle").value.trim();
  const amount = getNumber("editAmount");

  if (!title || amount <= 0) {
    alert("اكتبي اسم العملية ومبلغًا صحيحًا.");
    return;
  }

  transaction.type = document.getElementById("editType").value;
  transaction.title = title;
  transaction.category = document.getElementById("editCategory").value;
  transaction.amount = amount;

  saveData();
  closeEditModal();
  renderAll();
});

// بدء فترة جديدة
document.getElementById("newPeriodBtn").addEventListener("click", () => {
  const choice = prompt(
    "اختاري نوع الفترة الجديدة:\n1 - شهر جديد\n2 - أسبوع جديد\n\nاكتبي 1 أو 2:"
  );

  if (choice === null) return;

  let type;
  let name;

  if (choice.trim() === "1") {
    type = "شهر";
    name = `شهر جديد - ${new Date().toLocaleDateString(DIGITS_LOCALE, {
      month: "long",
      year: "numeric"
    })}`;
  } else if (choice.trim() === "2") {
    type = "أسبوع";
    name = `أسبوع جديد - ${new Date().toLocaleDateString(DIGITS_LOCALE)}`;
  } else {
    alert("اختيار غير صحيح. اكتبي 1 أو 2.");
    return;
  }

  const hasCurrentData = data.budget.base > 0 ||
    data.transactions.length > 0;

  if (hasCurrentData) {
    const confirmed = confirm(
      "سيتم حفظ الفترة الحالية في الأرشيف وبدء فترة جديدة بميزانية فارغة. هل تريدين المتابعة؟"
    );

    if (!confirmed) return;

    archiveCurrentPeriod();
  }

  data = {
    ...emptyData(),
    periodName: name,
    periodType: type
  };

  saveData();
  renderAll();

  document.getElementById("baseBudget").focus();
  alert("تم إنشاء الفترة الجديدة. أدخلي ميزانيتها.");
});

function archiveCurrentPeriod() {
  const snapshot = {
    id: createId(),
    name: data.periodName || "فترة سابقة",
    type: data.periodType || "غير محددة",
    budget: { ...data.budget },
    transactions: data.transactions.map(t => ({ ...t })),
    savedAt: new Date().toISOString()
  };

  data.periods.unshift(snapshot);
}

// عرض الأرشيف
function renderArchive() {
  const container = document.getElementById("archiveList");
  const count = document.getElementById("archiveCount");

  count.textContent = `${data.periods.length} فترة`;

  if (!data.periods.length) {
    container.innerHTML = '<p class="empty">لا توجد فترات محفوظة</p>';
    return;
  }

  container.innerHTML = data.periods.map(period => {
    const transactions = period.transactions || [];
    const income = transactions
      .filter(t => t.type === "income")
      .reduce((sum, t) => sum + Number(t.amount), 0);

    const expenses = transactions
      .filter(t => t.type === "expense")
      .reduce((sum, t) => sum + Number(t.amount), 0);

    const fixed = Number(period.budget?.charity || 0) +
      Number(period.budget?.association || 0) +
      Number(period.budget?.saving || 0);

    const remaining = Number(period.budget?.base || 0) -
      fixed + income - expenses;

    return `
      <div class="archive-item">
        <div class="archive-info">
          <strong>${escapeHTML(period.name)}</strong>
          <small>
            ${escapeHTML(period.type)} •
            الميزانية: ${money(period.budget?.base)} ج •
            المتبقي: ${money(remaining)} ج
          </small>
        </div>

        <div class="archive-actions">
          <button class="action-btn" data-view-archive="${escapeHTML(period.id)}">
            التفاصيل
          </button>
          <button class="action-btn delete-btn" data-archive-delete="${escapeHTML(period.id)}">
            حذف
          </button>
        </div>
      </div>
    `;
  }).join("");
}

// تفاصيل الفترة المحفوظة
document.getElementById("archiveList").addEventListener("click", event => {
  const deleteButton = event.target.closest("[data-archive-delete]");
  const viewButton = event.target.closest("[data-view-archive]");

  if (deleteButton) {
    deleteArchivePeriod(deleteButton.dataset.archiveDelete);
  }

  if (viewButton) {
    viewArchivePeriod(viewButton.dataset.viewArchive);
  }
});

function deleteArchivePeriod(id) {
  const period = data.periods.find(p => String(p.id) === String(id));
  if (!period) return;

  const confirmed = confirm(
    `هل أنتِ متأكدة من حذف "${period.name}" من الأرشيف نهائيًا؟`
  );

  if (!confirmed) return;

  data.periods = data.periods.filter(
    p => String(p.id) !== String(id)
  );

  saveData();
  renderArchive();
}

function viewArchivePeriod(id) {
  const period = data.periods.find(p => String(p.id) === String(id));
  if (!period) return;

  const transactions = period.transactions || [];

  const details = transactions.length
    ? transactions.map(t =>
        `${t.type === "income" ? "دخل" : "مصروف"}: ${t.title} - ${money(t.amount)} جنيه`
      ).join("\n")
    : "لا توجد عمليات مسجلة.";

  const fixed = Number(period.budget?.charity || 0) +
    Number(period.budget?.association || 0) +
    Number(period.budget?.saving || 0);

  const income = transactions
    .filter(t => t.type === "income")
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const expenses = transactions
    .filter(t => t.type === "expense")
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const remaining = Number(period.budget?.base || 0) -
    fixed + income - expenses;

  alert(
    `${period.name}\n` +
    `الميزانية: ${money(period.budget?.base)} جنيه\n` +
    `الصدقة: ${money(period.budget?.charity)} جنيه\n` +
    `الجمعية: ${money(period.budget?.association)} جنيه\n` +
    `التوفير: ${money(period.budget?.saving)} جنيه\n` +
    `الدخل الإضافي: ${money(income)} جنيه\n` +
    `المصروفات: ${money(expenses)} جنيه\n` +
    `المتبقي: ${money(remaining)} جنيه\n\n` +
    `العمليات:\n${details}`
  );
}

// تحديث الشاشة بالكامل
function renderAll() {
  const budget = data.budget;
  const fixed = getFixedTotal();
  const available = getAvailable();
  const income = getIncome();
  const expenses = getExpenses();
  const remaining = getRemaining();

  document.getElementById("remainingBalance").textContent = money(remaining);
  document.getElementById("totalBudget").textContent = `${money(budget.base)} ج`;
  document.getElementById("totalIncome").textContent = `${money(income)} ج`;
  document.getElementById("totalExpenses").textContent = `${money(expenses)} ج`;
  document.getElementById("totalFixed").textContent = `${money(fixed)} ج`;

  document.getElementById("availableAmount").textContent = `${money(available)} ج`;
  document.getElementById("netMovement").textContent = `${money(income - expenses)} ج`;
  document.getElementById("finalBalance").textContent = `${money(remaining)} ج`;

  const usage = available + income > 0
    ? Math.max(0, expenses / (available + income) * 100)
    : 0;

  const percentage = Math.round(usage);

  document.getElementById("usagePercent").textContent = `${percentage}%`;
  document.getElementById("usageBar").style.width = `${Math.min(100, usage)}%`;

  let message = "ابدئي بإضافة ميزانيتك لمتابعة أموالك.";

  if (budget.base > 0 && remaining > 0) {
    message = "أنتِ ماشية كويس! تابعي مصروفاتك عشان تحافظي على رصيدك.";
  }

  if (remaining < 0) {
    message = "تنبيه: مصروفاتك تجاوزت المبلغ المتاح. راجعي العمليات المسجلة.";
  }

  if (remaining === 0 && budget.base > 0) {
    message = "الرصيد وصل إلى صفر. راجعي ميزانيتك قبل أي مصروف جديد.";
  }

  document.getElementById("summaryMessage").textContent = message;

  document.getElementById("periodName").textContent =
    data.periodName || "لم يتم تحديد ميزانية";

  const periodBadge = document.getElementById("periodType");
  periodBadge.textContent = data.periodType || "";
  periodBadge.hidden = !data.periodType;

  const hasPeriod = Boolean(data.periodName) || budget.base > 0;
  document.getElementById("balanceCard").classList.toggle("is-empty", !hasPeriod);

  document.getElementById("baseBudget").value = budget.base || "";
  document.getElementById("charity").value = budget.charity || 0;
  document.getElementById("association").value = budget.association || 0;
  document.getElementById("saving").value = budget.saving || 0;

  updateBudgetPreview();
  renderTransactions();
  renderArchive();
}

// زر الحالة الفارغة: يروح لفورم الميزانية
document.getElementById("startBudgetBtn").addEventListener("click", () => {
  document.getElementById("budgetForm").scrollIntoView({
    behavior: "smooth",
    block: "center"
  });

  document.getElementById("baseBudget").focus({ preventScroll: true });
});

// تشغيل التطبيق
document.getElementById("currentYear").textContent = new Date().getFullYear();

renderAll();
