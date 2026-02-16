# Sistem Dokumen Karyawan

Aplikasi berbasis **Nuxt 4** untuk mengelola data karyawan dengan fitur import/export Excel, generate PDF, preview Word (.docx), dan extract teks dari PDF.

![Nuxt](https://img.shields.io/badge/Nuxt-4.x-00DC82?logo=nuxtdotjs&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-5.x-2D3748?logo=prisma&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-8.x-4479A1?logo=mysql&logoColor=white)

---

## Fitur Utama

- **CRUD Karyawan** — Tambah, lihat, dan hapus data karyawan
- **Import Excel** — Upload file `.xlsx` untuk batch insert data
- **Export Excel** — Download data karyawan sebagai file Excel
- **Export PDF** — Generate laporan PDF dengan tabel otomatis
- **Preview Word** — Upload file `.docx` dan lihat pratinjau HTML-nya
- **PDF Text Extractor** — Extract teks dari file PDF yang di-upload

---

## Tech Stack

| Layer     | Teknologi                        |
| --------- | -------------------------------- |
| Framework | Nuxt 4 (Vue 3 + Nitro)           |
| Database  | MySQL                            |
| ORM       | Prisma                           |
| Styling   | Scoped CSS (custom, no Tailwind) |

---

## Library untuk Pengolahan Data

### 1. **xlsx (SheetJS)**

Library untuk mengolah data JSON menjadi file Excel (`.xlsx`) atau sebaliknya.

```ts
import * as XLSX from "xlsx";

// Export ke Excel
const worksheet = XLSX.utils.json_to_sheet(data);
const workbook = XLSX.utils.book_new();
XLSX.utils.book_append_sheet(workbook, worksheet, "Data");
XLSX.writeFile(workbook, "output.xlsx");

// Import dari Excel
const workbook = XLSX.read(arrayBuffer, { type: "array" });
const json = XLSX.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]]);
```

### 2. **jspdf**

Library utama untuk membuat dokumen PDF secara programatik dari sisi client.

```ts
import jsPDF from "jspdf";

const doc = new jsPDF();
doc.text("Hello World", 10, 10);
doc.save("file.pdf");
```

### 3. **jspdf-autotable**

Plugin tambahan untuk **jspdf** yang memudahkan pembuatan tabel di PDF. Tanpa plugin ini, Anda harus menggambar garis tabel satu per satu secara manual.

```ts
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

const doc = new jsPDF();
autoTable(doc, {
  head: [["No", "Nama", "Email", "Role"]],
  body: employees.map((e, i) => [i + 1, e.name, e.email, e.role]),
  startY: 20,
});
doc.save("laporan.pdf");
```

### 4. **mammoth**

Library untuk membaca file Word (`.docx`) dan mengubahnya menjadi HTML bersih untuk ditampilkan sebagai preview di aplikasi.

```ts
import mammoth from "mammoth";

const result = await mammoth.convertToHtml({ arrayBuffer });
const htmlPreview = result.value; // String HTML
```

### 5. **pdfjs-dist**

Library milik Mozilla untuk membedah file PDF. Digunakan untuk mengekstrak (mengambil) teks dari file PDF yang di-upload.

```ts
const pdfjs = await import("pdfjs-dist");
pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.mjs";

const pdf = await pdfjs.getDocument({ data: arrayBuffer }).promise;
const page = await pdf.getPage(1);
const content = await page.getTextContent();
const text = content.items.map((item) => item.str).join(" ");
```

> **Catatan:** File `pdf.worker.mjs` harus ditempatkan di folder `public/` agar bisa diakses oleh browser.

---

## Struktur Folder

```
├── app/
│   ├── components/
│   │   └── DocxViewer.vue      # Komponen preview Word
│   ├── pages/
│   │   └── index.vue           # Halaman utama
│   └── utils/
│       ├── export-tools.ts     # Fungsi export Excel, PDF, import Excel
│       └── pdf-reader.ts       # Fungsi extract teks dari PDF
├── prisma/
│   ├── schema.prisma           # Schema database
│   └── migrations/             # Migration files
├── public/
│   └── pdf.worker.mjs          # Worker untuk pdfjs-dist
├── server/
│   ├── api/
│   │   ├── employees.get.ts    # GET /api/employees
│   │   ├── employees.post.ts   # POST /api/employees
│   │   └── employees.delete.ts # DELETE /api/employees
│   └── utils/
│       └── prisma.ts           # Prisma client singleton
├── nuxt.config.ts
├── package.json
└── tsconfig.json
```

---

## Setup & Instalasi

### 1. Clone Repository

```bash
git clone <repo-url>
cd nuxtjs-proses-file
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Setup Database

Buat file `.env` di root folder:

```env
DATABASE_URL="mysql://user:password@localhost:3306/nama_database"
```

Jalankan migrasi Prisma:

```bash
npx prisma migrate dev
```

### 4. Jalankan Development Server

```bash
npm run dev
```

Aplikasi berjalan di `http://localhost:3000`

---

## API Endpoints

| Method | Endpoint         | Deskripsi                        |
| ------ | ---------------- | -------------------------------- |
| GET    | `/api/employees` | Ambil semua data karyawan        |
| POST   | `/api/employees` | Tambah karyawan (single / batch) |
| DELETE | `/api/employees` | Hapus karyawan by ID (`?id=123`) |

### Contoh Request POST (Single)

```json
{
  "name": "Budi Santoso",
  "email": "budi@example.com",
  "role": "Frontend Developer"
}
```

### Contoh Request POST (Batch Import)

```json
[
  { "name": "Andi", "email": "andi@mail.com", "role": "Backend" },
  { "name": "Sari", "email": "sari@mail.com", "role": "Designer" }
]
```

---

## Format Import Excel

File Excel (`.xlsx`) harus memiliki kolom berikut (case-insensitive):

| Kolom yang Diterima         | Field di Database |
| --------------------------- | ----------------- |
| `name` atau `nama`          | `name`            |
| `email` atau `e-mail`       | `email`           |
| `role`, `jabatan`, `posisi` | `role`            |

Contoh:

| Nama         | Email            | Jabatan            |
| ------------ | ---------------- | ------------------ |
| Budi Santoso | budi@example.com | Frontend Developer |
| Sari Dewi    | sari@example.com | UI Designer        |

---

## Build untuk Production

```bash
npm run build
npm run preview
```

---

## Lisensi

MIT License © 2026
