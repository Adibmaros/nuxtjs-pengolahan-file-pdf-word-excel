<script setup lang="ts">
/**
 * Data fetching karyawan dari API
 */
const { data: employees, refresh, pending } = await useFetch("/api/employees");

// ========== STATE ==========
const pdfText = ref("");
const showForm = ref(false);
const formLoading = ref(false);
const importLoading = ref(false);
const notification = ref({ show: false, message: "", type: "success" as "success" | "error" });
const deleteConfirm = ref<number | null>(null);

// Pagination
const currentPage = ref(1);
const itemsPerPage = ref(10);

const totalPages = computed(() => {
  if (!employees.value) return 1;
  return Math.ceil(employees.value.length / itemsPerPage.value);
});

const paginatedEmployees = computed(() => {
  if (!employees.value) return [];
  const start = (currentPage.value - 1) * itemsPerPage.value;
  const end = start + itemsPerPage.value;
  return employees.value.slice(start, end);
});

const goToPage = (page: number) => {
  if (page >= 1 && page <= totalPages.value) {
    currentPage.value = page;
  }
};

// Form fields
const formName = ref("");
const formEmail = ref("");
const formRole = ref("");

// ========== NOTIFICATION ==========
const notify = (message: string, type: "success" | "error" = "success") => {
  notification.value = { show: true, message, type };
  setTimeout(() => {
    notification.value.show = false;
  }, 3500);
};

// ========== EXPORT EXCEL ==========
const handleExcel = () => {
  if (import.meta.client && employees.value && employees.value.length > 0) {
    exportToExcel(employees.value, "Data_Karyawan");
    notify("File Excel berhasil di-download");
  }
};

// ========== GENERATE PDF ==========
const handlePdfTable = () => {
  if (import.meta.client && employees.value && employees.value.length > 0) {
    generatePDF(employees.value);
    notify("File PDF berhasil di-generate");
  }
};

// ========== IMPORT EXCEL ==========
const handleImportExcel = async (event: Event) => {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;

  importLoading.value = true;
  try {
    const rows = await parseExcelFile(file);

    const { data, error } = await useFetch("/api/employees", {
      method: "POST",
      body: rows,
    });

    if (error.value) {
      notify(error.value.statusMessage || "Gagal import data", "error");
    } else {
      notify(`Berhasil import ${(data.value as any)?.count || 1} data karyawan`);
      currentPage.value = 1;
      await refresh();
    }
  } catch (err: any) {
    notify(err.message || "Gagal membaca file Excel", "error");
  } finally {
    importLoading.value = false;
    input.value = "";
  }
};

// ========== ADD EMPLOYEE MANUAL ==========
const handleAddEmployee = async () => {
  if (!formName.value.trim() || !formEmail.value.trim() || !formRole.value.trim()) {
    notify("Semua field harus diisi!", "error");
    return;
  }

  formLoading.value = true;
  try {
    const { error } = await useFetch("/api/employees", {
      method: "POST",
      body: { name: formName.value.trim(), email: formEmail.value.trim(), role: formRole.value.trim() },
    });

    if (error.value) {
      notify(error.value.statusMessage || "Gagal menambahkan karyawan", "error");
    } else {
      notify(`Karyawan "${formName.value}" berhasil ditambahkan`);
      formName.value = "";
      formEmail.value = "";
      formRole.value = "";
      showForm.value = false;
      currentPage.value = 1;
      await refresh();
    }
  } catch (err: any) {
    notify("Gagal menambahkan data", "error");
  } finally {
    formLoading.value = false;
  }
};

// ========== DELETE EMPLOYEE ==========
const handleDelete = async (id: number) => {
  try {
    const { error } = await useFetch(`/api/employees?id=${id}`, {
      method: "DELETE",
    });

    if (error.value) {
      notify(error.value.statusMessage || "Gagal menghapus", "error");
    } else {
      notify("Karyawan berhasil dihapus");
      deleteConfirm.value = null;
      // Jika halaman kosong, kembali ke halaman sebelumnya
      if (paginatedEmployees.value.length === 1 && currentPage.value > 1) {
        currentPage.value--;
      }
      await refresh();
    }
  } catch {
    notify("Gagal menghapus data", "error");
  }
};

// ========== PDF READER ==========
const handleParsePdf = async (event: Event) => {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;

  pdfText.value = "Sedang membaca...";
  try {
    const text = await extractTextFromPDF(file);
    pdfText.value = text;
  } catch (err: any) {
    console.error(err);
    pdfText.value = "Gagal membaca PDF: " + err.message;
  }
};
</script>

<template>
  <div class="page-container">
    <!-- ===== NOTIFICATION TOAST ===== -->
    <Transition name="toast">
      <div v-if="notification.show" :class="['toast', notification.type === 'error' ? 'toast-error' : 'toast-success']">
        <span>{{ notification.type === "error" ? "❌" : "✅" }}</span>
        <span>{{ notification.message }}</span>
      </div>
    </Transition>

    <h1 class="page-title">Sistem Dokumen Karyawan</h1>

    <!-- ===== SECTION 1: DATA KARYAWAN ===== -->
    <section class="card">
      <div class="card-header">
        <h2 class="card-title">📋 Data Karyawan</h2>
        <span v-if="employees" class="badge">{{ employees.length }} data</span>
      </div>

      <!-- Toolbar: Tambah, Import, Export -->
      <div class="toolbar">
        <div class="toolbar-left">
          <button @click="showForm = !showForm" class="btn btn-primary">
            {{ showForm ? "✕ Tutup Form" : "＋ Tambah Data" }}
          </button>

          <label class="btn btn-blue" :class="{ 'btn-disabled': importLoading }">
            <span v-if="importLoading" class="btn-spinner"></span>
            📥 Import Excel
            <input type="file" @change="handleImportExcel" accept=".xlsx,.xls" class="sr-only" :disabled="importLoading" />
          </label>
        </div>

        <div class="toolbar-right">
          <button @click="handleExcel" :disabled="pending || !employees?.length" class="btn btn-green">📊 Export Excel</button>
          <button @click="handlePdfTable" :disabled="pending || !employees?.length" class="btn btn-red">📄 Export PDF</button>
          <button @click="() => refresh()" :disabled="pending" class="btn btn-ghost">🔄</button>
        </div>
      </div>

      <!-- Form Tambah Manual -->
      <Transition name="slide">
        <div v-if="showForm" class="form-panel">
          <h3 class="form-title">Tambah Karyawan Baru</h3>
          <div class="form-grid">
            <div class="form-group">
              <label class="form-label">Nama</label>
              <input v-model="formName" type="text" placeholder="Masukkan nama" class="form-input" />
            </div>
            <div class="form-group">
              <label class="form-label">Email</label>
              <input v-model="formEmail" type="email" placeholder="email@contoh.com" class="form-input" />
            </div>
            <div class="form-group">
              <label class="form-label">Role / Jabatan</label>
              <input v-model="formRole" type="text" placeholder="Contoh: Frontend Developer" class="form-input" />
            </div>
          </div>
          <div class="form-actions">
            <button @click="handleAddEmployee" :disabled="formLoading" class="btn btn-primary">
              <span v-if="formLoading" class="btn-spinner"></span>
              {{ formLoading ? "Menyimpan..." : "💾 Simpan" }}
            </button>
            <button @click="showForm = false" class="btn btn-ghost">Batal</button>
          </div>
        </div>
      </Transition>

      <!-- Info Import -->
      <div class="info-box">💡 <strong>Import Excel:</strong> Siapkan file .xlsx dengan kolom <code>name/nama</code>, <code>email</code>, <code>role/jabatan</code></div>

      <!-- Tabel Data -->
      <div v-if="pending" class="loading-indicator">
        <span class="spinner"></span>
        Memuat data...
      </div>

      <div v-else class="table-wrapper">
        <table class="data-table">
          <thead>
            <tr>
              <th class="th-no">No</th>
              <th>Nama</th>
              <th>Email</th>
              <th>Role</th>
              <th class="th-action">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(emp, index) in paginatedEmployees" :key="emp.id">
              <td class="td-no">{{ (currentPage - 1) * itemsPerPage + index + 1 }}</td>
              <td class="td-name">{{ emp.name }}</td>
              <td class="td-email">{{ emp.email }}</td>
              <td>
                <span class="role-badge">{{ emp.role }}</span>
              </td>
              <td class="td-action">
                <button v-if="deleteConfirm !== emp.id" @click="deleteConfirm = emp.id" class="btn-icon btn-icon-danger" title="Hapus">🗑️</button>
                <div v-else class="confirm-delete">
                  <button @click="handleDelete(emp.id)" class="btn-xs btn-xs-danger">Hapus</button>
                  <button @click="deleteConfirm = null" class="btn-xs btn-xs-cancel">Batal</button>
                </div>
              </td>
            </tr>
            <tr v-if="!employees || employees.length === 0">
              <td colspan="5" class="empty-state">
                <div class="empty-icon">📭</div>
                <p>Belum ada data karyawan</p>
                <p class="empty-hint">Tambah manual atau import dari Excel</p>
              </td>
            </tr>
          </tbody>
        </table>

        <!-- Pagination Controls -->
        <div v-if="employees && employees.length > itemsPerPage" class="pagination">
          <button @click="goToPage(1)" :disabled="currentPage === 1" class="pagination-btn" title="Halaman Pertama">⏮️</button>
          <button @click="goToPage(currentPage - 1)" :disabled="currentPage === 1" class="pagination-btn" title="Sebelumnya">◀️</button>

          <template v-for="page in totalPages" :key="page">
            <button v-if="page === 1 || page === totalPages || (page >= currentPage - 1 && page <= currentPage + 1)" @click="goToPage(page)" :class="['pagination-btn', { 'pagination-active': currentPage === page }]">
              {{ page }}
            </button>
            <span v-else-if="page === currentPage - 2 || page === currentPage + 2" class="pagination-dots">...</span>
          </template>

          <button @click="goToPage(currentPage + 1)" :disabled="currentPage === totalPages" class="pagination-btn" title="Selanjutnya">▶️</button>
          <button @click="goToPage(totalPages)" :disabled="currentPage === totalPages" class="pagination-btn" title="Halaman Terakhir">⏭️</button>

          <span class="pagination-info"> Halaman {{ currentPage }} dari {{ totalPages }} ({{ employees.length }} data) </span>
        </div>
      </div>
    </section>

    <!-- ===== SECTION 2: PREVIEW WORD ===== -->
    <section class="card">
      <div class="card-header">
        <h2 class="card-title">📝 Preview Word (.docx)</h2>
      </div>
      <ClientOnly>
        <DocxViewer />
        <template #fallback>
          <div class="loading-indicator">
            <span class="spinner"></span>
            Memuat viewer...
          </div>
        </template>
      </ClientOnly>
    </section>

    <!-- ===== SECTION 3: PDF TEXT EXTRACTOR ===== -->
    <section class="card">
      <div class="card-header">
        <h2 class="card-title">🔍 PDF Text Extractor</h2>
      </div>
      <label class="file-input-label">
        <span class="file-input-text">📂 Pilih file PDF</span>
        <input type="file" @change="handleParsePdf" accept=".pdf" class="sr-only" />
      </label>
      <div class="extract-result">
        <strong class="extract-label">Hasil Extract:</strong>
        <p class="extract-text">{{ pdfText || "Belum ada file yang di-parse" }}</p>
      </div>
    </section>

    <!-- ===== FOOTER ===== -->
    <footer class="page-footer">&copy; 2026 Sistem Dokumen Karyawan &mdash; Nuxt + Prisma + MySQL</footer>
  </div>
</template>

<style scoped>
/* ===== RESET & GLOBALS ===== */
*,
*::before,
*::after {
  box-sizing: border-box;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  border: 0;
}

/* ===== PAGE LAYOUT ===== */
.page-container {
  max-width: 960px;
  margin: 0 auto;
  padding: 32px 20px;
  font-family:
    "Segoe UI",
    -apple-system,
    BlinkMacSystemFont,
    sans-serif;
  color: #1e293b;
  background-color: #f1f5f9;
  min-height: 100vh;
}

.page-title {
  font-size: 26px;
  font-weight: 800;
  margin: 0 0 28px;
  color: #0f172a;
  text-align: center;
  position: relative;
  padding-bottom: 14px;
}

.page-title::after {
  content: "";
  position: absolute;
  bottom: 0;
  left: 50%;
  transform: translateX(-50%);
  width: 50px;
  height: 3px;
  background: linear-gradient(90deg, #4f46e5, #7c3aed);
  border-radius: 4px;
}

/* ===== NOTIFICATION TOAST ===== */
.toast {
  position: fixed;
  top: 20px;
  right: 20px;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 20px;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  z-index: 9999;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.15);
}

.toast-success {
  background: #ecfdf5;
  color: #065f46;
  border: 1px solid #a7f3d0;
}

.toast-error {
  background: #fef2f2;
  color: #991b1b;
  border: 1px solid #fecaca;
}

.toast-enter-active,
.toast-leave-active {
  transition: all 0.3s ease;
}

.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translateX(40px);
}

/* ===== CARD ===== */
.card {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 24px;
  margin-bottom: 20px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
}

.card-header {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 18px;
  padding-bottom: 14px;
  border-bottom: 2px solid #f1f5f9;
}

.card-title {
  font-size: 17px;
  font-weight: 700;
  color: #1e293b;
  margin: 0;
}

.badge {
  display: inline-flex;
  align-items: center;
  padding: 3px 10px;
  font-size: 12px;
  font-weight: 700;
  color: #4f46e5;
  background: #eef2ff;
  border-radius: 20px;
}

/* ===== TOOLBAR ===== */
.toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  margin-bottom: 16px;
  flex-wrap: wrap;
}

.toolbar-left,
.toolbar-right {
  display: flex;
  gap: 8px;
  align-items: center;
  flex-wrap: wrap;
}

/* ===== BUTTONS ===== */
.btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  font-size: 13px;
  font-weight: 600;
  border: none;
  border-radius: 7px;
  cursor: pointer;
  transition: all 0.15s ease;
  white-space: nowrap;
}

.btn:hover:not(:disabled) {
  transform: translateY(-1px);
  box-shadow: 0 3px 8px rgba(0, 0, 0, 0.12);
}

.btn:active:not(:disabled) {
  transform: translateY(0);
}

.btn:disabled,
.btn-disabled {
  opacity: 0.45;
  cursor: not-allowed;
  pointer-events: none;
}

.btn-primary {
  background: linear-gradient(135deg, #4f46e5, #6366f1);
  color: #fff;
}

.btn-blue {
  background: linear-gradient(135deg, #2563eb, #3b82f6);
  color: #fff;
  cursor: pointer;
}

.btn-green {
  background: linear-gradient(135deg, #059669, #10b981);
  color: #fff;
}

.btn-red {
  background: linear-gradient(135deg, #dc2626, #ef4444);
  color: #fff;
}

.btn-ghost {
  background: #f1f5f9;
  color: #475569;
  border: 1px solid #e2e8f0;
}

.btn-ghost:hover:not(:disabled) {
  background: #e2e8f0;
}

.btn-spinner {
  display: inline-block;
  width: 14px;
  height: 14px;
  border: 2px solid rgba(255, 255, 255, 0.4);
  border-top-color: #fff;
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
}

/* ===== FORM PANEL ===== */
.form-panel {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 20px;
  margin-bottom: 16px;
}

.form-title {
  font-size: 15px;
  font-weight: 700;
  color: #334155;
  margin: 0 0 16px;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 14px;
  margin-bottom: 16px;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.form-label {
  font-size: 12px;
  font-weight: 700;
  color: #64748b;
  text-transform: uppercase;
  letter-spacing: 0.3px;
}

.form-input {
  padding: 9px 12px;
  font-size: 14px;
  border: 1.5px solid #cbd5e1;
  border-radius: 7px;
  background: #ffffff;
  color: #1e293b;
  transition: border-color 0.2s;
  outline: none;
}

.form-input:focus {
  border-color: #6366f1;
  box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.1);
}

.form-input::placeholder {
  color: #94a3b8;
}

.form-actions {
  display: flex;
  gap: 8px;
}

.slide-enter-active,
.slide-leave-active {
  transition: all 0.25s ease;
  overflow: hidden;
}

.slide-enter-from,
.slide-leave-to {
  opacity: 0;
  max-height: 0;
  padding-top: 0;
  padding-bottom: 0;
  margin-bottom: 0;
}

.slide-enter-to,
.slide-leave-from {
  opacity: 1;
  max-height: 400px;
}

/* ===== INFO BOX ===== */
.info-box {
  padding: 10px 14px;
  font-size: 12px;
  color: #475569;
  background: #f0f9ff;
  border: 1px solid #bae6fd;
  border-radius: 7px;
  margin-bottom: 16px;
  line-height: 1.5;
}

.info-box code {
  background: #e0f2fe;
  padding: 1px 5px;
  border-radius: 3px;
  font-size: 11px;
  font-weight: 600;
  color: #0369a1;
}

/* ===== TABLE ===== */
.table-wrapper {
  overflow-x: auto;
  border-radius: 8px;
  border: 1px solid #e2e8f0;
}

.data-table {
  width: 100%;
  border-collapse: collapse;
}

.data-table thead tr {
  background: linear-gradient(135deg, #4f46e5, #6366f1);
}

.data-table thead th {
  padding: 11px 14px;
  text-align: left;
  font-size: 12px;
  font-weight: 700;
  color: #fff;
  text-transform: uppercase;
  letter-spacing: 0.4px;
}

.th-no {
  width: 50px;
  text-align: center;
}
.th-action {
  width: 90px;
  text-align: center;
}

.data-table thead th:first-child {
  border-radius: 7px 0 0 0;
}
.data-table thead th:last-child {
  border-radius: 0 7px 0 0;
}

.data-table tbody td {
  padding: 10px 14px;
  font-size: 13px;
  color: #334155;
  border-bottom: 1px solid #f1f5f9;
}

.td-no {
  text-align: center;
  color: #94a3b8;
  font-weight: 600;
}

.td-name {
  font-weight: 600;
}

.td-email {
  color: #64748b;
}

.td-action {
  text-align: center;
}

.data-table tbody tr {
  transition: background-color 0.15s;
}

.data-table tbody tr:hover {
  background-color: #fafbfd;
}

.data-table tbody tr:last-child td {
  border-bottom: none;
}

.role-badge {
  display: inline-block;
  padding: 3px 10px;
  font-size: 11px;
  font-weight: 700;
  color: #4f46e5;
  background: #eef2ff;
  border-radius: 20px;
  text-transform: capitalize;
}

/* Action buttons inside table */
.btn-icon {
  background: none;
  border: none;
  cursor: pointer;
  font-size: 16px;
  padding: 4px 6px;
  border-radius: 6px;
  transition: background 0.15s;
}

.btn-icon-danger:hover {
  background: #fef2f2;
}

.confirm-delete {
  display: flex;
  gap: 4px;
  justify-content: center;
}

.btn-xs {
  padding: 4px 10px;
  font-size: 11px;
  font-weight: 700;
  border: none;
  border-radius: 5px;
  cursor: pointer;
}

.btn-xs-danger {
  background: #ef4444;
  color: #fff;
}

.btn-xs-cancel {
  background: #f1f5f9;
  color: #64748b;
}

/* Empty state */
.empty-state {
  text-align: center;
  padding: 40px 16px !important;
}

.empty-icon {
  font-size: 36px;
  margin-bottom: 8px;
  opacity: 0.7;
}

.empty-state p {
  margin: 4px 0;
  color: #64748b;
  font-size: 14px;
}

.empty-hint {
  font-size: 12px !important;
  color: #94a3b8 !important;
}

/* ===== PAGINATION ===== */
.pagination {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 16px;
  border-top: 1px solid #e2e8f0;
  flex-wrap: wrap;
}

.pagination-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 36px;
  height: 36px;
  padding: 0 10px;
  font-size: 13px;
  font-weight: 600;
  color: #475569;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.15s ease;
}

.pagination-btn:hover:not(:disabled) {
  background: #e2e8f0;
  border-color: #cbd5e1;
}

.pagination-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.pagination-active {
  background: linear-gradient(135deg, #4f46e5, #6366f1);
  color: #fff;
  border-color: #4f46e5;
}

.pagination-active:hover:not(:disabled) {
  background: linear-gradient(135deg, #4338ca, #4f46e5);
}

.pagination-dots {
  padding: 0 4px;
  color: #94a3b8;
}

.pagination-info {
  margin-left: 12px;
  font-size: 12px;
  color: #64748b;
}

/* ===== LOADING ===== */
.loading-indicator {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 28px;
  color: #64748b;
  font-size: 14px;
}

.spinner {
  width: 18px;
  height: 18px;
  border: 3px solid #e2e8f0;
  border-top-color: #4f46e5;
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

/* ===== FILE INPUT ===== */
.file-input-label {
  display: inline-block;
  margin-bottom: 14px;
  cursor: pointer;
}

.file-input-text {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 9px 18px;
  font-size: 13px;
  font-weight: 600;
  color: #4f46e5;
  background: #eef2ff;
  border: 2px dashed #a5b4fc;
  border-radius: 7px;
  transition: all 0.2s;
}

.file-input-text:hover {
  background: #e0e7ff;
  border-color: #818cf8;
}

/* ===== EXTRACT RESULT ===== */
.extract-result {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 18px;
  min-height: 120px;
  max-height: 220px;
  overflow-y: auto;
}

.extract-label {
  font-size: 12px;
  color: #64748b;
  text-transform: uppercase;
  letter-spacing: 0.3px;
}

.extract-text {
  margin-top: 8px;
  font-size: 13px;
  line-height: 1.7;
  color: #334155;
  white-space: pre-wrap;
  word-break: break-word;
}

/* ===== FOOTER ===== */
.page-footer {
  text-align: center;
  padding: 20px 0 4px;
  font-size: 12px;
  color: #94a3b8;
}

/* ===== SCROLLBAR ===== */
.extract-result::-webkit-scrollbar,
.table-wrapper::-webkit-scrollbar {
  width: 5px;
  height: 5px;
}

.extract-result::-webkit-scrollbar-track,
.table-wrapper::-webkit-scrollbar-track {
  background: transparent;
}

.extract-result::-webkit-scrollbar-thumb,
.table-wrapper::-webkit-scrollbar-thumb {
  background-color: #cbd5e1;
  border-radius: 3px;
}

/* ===== RESPONSIVE ===== */
@media (max-width: 768px) {
  .page-container {
    padding: 20px 14px;
  }

  .page-title {
    font-size: 22px;
    margin-bottom: 22px;
  }

  .card {
    padding: 18px;
  }

  .toolbar {
    flex-direction: column;
    align-items: stretch;
  }

  .toolbar-left,
  .toolbar-right {
    justify-content: stretch;
  }

  .toolbar-left .btn,
  .toolbar-right .btn {
    flex: 1;
    justify-content: center;
    font-size: 12px;
    padding: 8px 10px;
  }

  .form-grid {
    grid-template-columns: 1fr;
    gap: 10px;
  }

  .data-table thead th,
  .data-table tbody td {
    padding: 8px 10px;
    font-size: 12px;
  }

  .th-no,
  .td-no {
    display: none;
  }

  .th-action {
    width: 70px;
  }

  .info-box {
    font-size: 11px;
  }

  .pagination {
    gap: 4px;
    padding: 12px;
  }

  .pagination-btn {
    min-width: 32px;
    height: 32px;
    font-size: 12px;
  }

  .pagination-info {
    width: 100%;
    text-align: center;
    margin-top: 8px;
    margin-left: 0;
  }
}

@media (max-width: 480px) {
  .page-container {
    padding: 14px 10px;
  }

  .toolbar-left,
  .toolbar-right {
    flex-direction: column;
  }

  .toolbar-left .btn,
  .toolbar-right .btn {
    width: 100%;
  }

  .card-header {
    flex-wrap: wrap;
  }

  .toast {
    left: 14px;
    right: 14px;
    top: 10px;
  }
}
</style>
