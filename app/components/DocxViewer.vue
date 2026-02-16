<script setup lang="ts">
import mammoth from "mammoth";

const htmlPreview = ref("");
const fileName = ref("");
const isLoading = ref(false);

const handleFile = async (event: Event) => {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;

  fileName.value = file.name;
  isLoading.value = true;
  htmlPreview.value = "";

  try {
    const arrayBuffer = await file.arrayBuffer();
    const result = await mammoth.convertToHtml({ arrayBuffer });
    htmlPreview.value = result.value;
  } catch (err) {
    htmlPreview.value = `<p style="color: red;">Gagal membaca file: ${(err as Error).message}</p>`;
  } finally {
    isLoading.value = false;
  }
};

const clearPreview = () => {
  htmlPreview.value = "";
  fileName.value = "";
};
</script>

<template>
  <div class="docx-viewer">
    <div class="docx-toolbar">
      <label class="docx-upload-btn">
        <span>📂 Pilih file .docx</span>
        <input type="file" @change="handleFile" accept=".docx" />
      </label>
      <span v-if="fileName" class="docx-filename">{{ fileName }}</span>
      <button v-if="htmlPreview" @click="clearPreview" class="docx-clear-btn">✕ Hapus</button>
    </div>

    <div v-if="isLoading" class="docx-loading">
      <span class="docx-spinner"></span>
      Memproses dokumen...
    </div>

    <div v-else-if="htmlPreview" class="docx-preview-area">
      <div v-html="htmlPreview" class="docx-content"></div>
    </div>

    <div v-else class="docx-empty">
      <div class="docx-empty-icon">📄</div>
      <p>Pratinjau dokumen akan muncul di sini</p>
    </div>
  </div>
</template>

<style scoped>
.docx-viewer {
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  overflow: hidden;
  background: #ffffff;
}

.docx-toolbar {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  background: #f8fafc;
  border-bottom: 1px solid #e2e8f0;
  flex-wrap: wrap;
}

.docx-upload-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  font-size: 13px;
  font-weight: 600;
  color: #2563eb;
  background: #eff6ff;
  border: 1px solid #bfdbfe;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s;
}

.docx-upload-btn:hover {
  background: #dbeafe;
  border-color: #93c5fd;
}

.docx-upload-btn input {
  display: none;
}

.docx-filename {
  font-size: 13px;
  color: #64748b;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 200px;
}

.docx-clear-btn {
  margin-left: auto;
  padding: 6px 12px;
  font-size: 12px;
  font-weight: 600;
  color: #ef4444;
  background: #fef2f2;
  border: 1px solid #fecaca;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s;
}

.docx-clear-btn:hover {
  background: #fee2e2;
}

.docx-loading {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 40px;
  color: #64748b;
  font-size: 14px;
}

.docx-spinner {
  width: 18px;
  height: 18px;
  border: 2px solid #e2e8f0;
  border-top-color: #4f46e5;
  border-radius: 50%;
  animation: docx-spin 0.8s linear infinite;
}

@keyframes docx-spin {
  to {
    transform: rotate(360deg);
  }
}

.docx-preview-area {
  max-height: 350px;
  overflow-y: auto;
  padding: 20px 24px;
}

.docx-preview-area::-webkit-scrollbar {
  width: 6px;
}

.docx-preview-area::-webkit-scrollbar-track {
  background: transparent;
}

.docx-preview-area::-webkit-scrollbar-thumb {
  background-color: #cbd5e1;
  border-radius: 3px;
}

.docx-content {
  font-size: 14px;
  line-height: 1.7;
  color: #334155;
}

.docx-content :deep(h1) {
  font-size: 20px;
  font-weight: 700;
  margin: 12px 0 8px;
}
.docx-content :deep(h2) {
  font-size: 17px;
  font-weight: 700;
  margin: 10px 0 6px;
}
.docx-content :deep(h3) {
  font-size: 15px;
  font-weight: 600;
  margin: 8px 0 4px;
}
.docx-content :deep(p) {
  margin: 6px 0;
}
.docx-content :deep(table) {
  width: 100%;
  border-collapse: collapse;
  margin: 8px 0;
}
.docx-content :deep(td),
.docx-content :deep(th) {
  border: 1px solid #e2e8f0;
  padding: 6px 10px;
  font-size: 13px;
}
.docx-content :deep(img) {
  max-width: 100%;
  height: auto;
}

.docx-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 40px 20px;
  color: #94a3b8;
}

.docx-empty-icon {
  font-size: 32px;
  margin-bottom: 8px;
  opacity: 0.5;
}

.docx-empty p {
  font-size: 14px;
  margin: 0;
}
</style>
