import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

export const exportToExcel = (data: any[], fileName: string) => {
  const worksheet = XLSX.utils.json_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Data");
  XLSX.writeFile(workbook, `${fileName}.xlsx`);
};

export const parseExcelFile = (file: File): Promise<any[]> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: "array" });
        const firstSheet = workbook.SheetNames[0]!;
        const worksheet = workbook.Sheets[firstSheet]!;
        const json = XLSX.utils.sheet_to_json(worksheet);

        // Normalize column names (case-insensitive mapping)
        const normalized = json.map((row: any) => {
          const obj: any = {};
          for (const key of Object.keys(row)) {
            const lower = key.toLowerCase().trim();
            if (lower === "name" || lower === "nama") obj.name = String(row[key]).trim();
            else if (lower === "email" || lower === "e-mail") obj.email = String(row[key]).trim();
            else if (lower === "role" || lower === "jabatan" || lower === "posisi") obj.role = String(row[key]).trim();
          }
          return obj;
        });

        // Filter out rows without required fields
        const valid = normalized.filter((r: any) => r.name && r.email && r.role);

        if (valid.length === 0) {
          reject(new Error("Tidak ditemukan data valid. Pastikan kolom: name/nama, email, role/jabatan"));
          return;
        }

        resolve(valid);
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = () => reject(new Error("Gagal membaca file"));
    reader.readAsArrayBuffer(file);
  });
};

// ============ GENERATE PDF ============
export const generatePDF = (employees: any[]) => {
  const doc = new jsPDF();

  // Title
  doc.setFontSize(16);
  doc.setFont("helvetica", "bold");
  doc.text("Daftar Karyawan", 14, 15);

  // Subtitle
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.text(`Tanggal: ${new Date().toLocaleDateString("id-ID")}`, 14, 22);
  doc.text(`Total: ${employees.length} karyawan`, 14, 27);

  autoTable(doc, {
    head: [["No", "Nama", "Email", "Role"]],
    body: employees.map((e, i) => [i + 1, e.name, e.email, e.role]),
    startY: 33,
    styles: { fontSize: 10 },
    headStyles: { fillColor: [79, 70, 229] },
    alternateRowStyles: { fillColor: [248, 250, 252] },
  });

  doc.save("laporan-karyawan.pdf");
};
