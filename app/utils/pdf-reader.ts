// JANGAN ada import pdfjs di baris paling atas!

export const extractTextFromPDF = async (file: File) => {
  // 1. Cek lingkungan. Jika di server, langsung berhenti.
  if (import.meta.server || typeof window === "undefined") return "";

  try {
    // 2. Import dilakukan secara dinamis HANYA saat fungsi dijalankan di browser.
    // Ini cara satu-satunya agar server tidak membaca library-nya.
    const pdfjs = await import("pdfjs-dist");

    // 3. Konfigurasi Worker (Pastikan file public/pdf.worker.mjs sudah ada)
    pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.mjs";

    const arrayBuffer = await file.arrayBuffer();

    // 4. Memuat dokumen
    const loadingTask = pdfjs.getDocument({
      data: arrayBuffer,
      useWorkerFetch: true,
      isEvalSupported: false,
    });

    const pdf = await loadingTask.promise;
    let fullText = "";

    // 5. Looping halaman
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      const strings = content.items.map((item: any) => item.str);
      fullText += strings.join(" ") + "\n";
    }

    return fullText;
  } catch (error) {
    console.error("Gagal membaca PDF:", error);
    throw error;
  }
};
