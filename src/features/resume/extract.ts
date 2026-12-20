export interface ExtractedDocument {
  text: string;
  pageCount: number;
  warnings: string[];
}

const MAX_FILE_BYTES = 8 * 1024 * 1024;
const MAX_PDF_PAGES = 20;

export async function extractResumeText(file: File): Promise<ExtractedDocument> {
  if (file.size > MAX_FILE_BYTES) {
    throw new Error("This file is larger than 8 MB. Please upload a smaller resume PDF or DOCX.");
  }
  const lowerName = file.name.toLowerCase();
  const isPdf = lowerName.endsWith(".pdf") || file.type === "application/pdf";
  const isDocx = lowerName.endsWith(".docx") ||
    file.type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  if (!isPdf && !isDocx) {
    throw new Error("Please choose a PDF or DOCX file. Older .doc files are not supported.");
  }

  const buffer = await file.arrayBuffer();
  if (isDocx) {
    const mammoth = await import("mammoth");
    const result = await mammoth.extractRawText({ arrayBuffer: buffer });
    const warnings = result.messages
      .filter((message) => message.type === "warning")
      .map((message) => message.message);
    return {
      text: result.value.replace(/\n{3,}/g, "\n\n").trim(),
      pageCount: 0,
      warnings,
    };
  }

  const [{ getDocument, GlobalWorkerOptions }, workerModule] = await Promise.all([
    import("pdfjs-dist"),
    import("pdfjs-dist/build/pdf.worker.min.mjs?url"),
  ]);
  GlobalWorkerOptions.workerSrc = workerModule.default;
  const loadingTask = getDocument({ data: new Uint8Array(buffer) });
  const pdf = await loadingTask.promise;
  try {
    if (pdf.numPages > MAX_PDF_PAGES) {
      throw new Error("This PDF has more than 20 pages. Please upload a shorter resume.");
    }
    const pageTexts: string[] = [];
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
      const page = await pdf.getPage(pageNumber);
      const content = await page.getTextContent();
      const pageText = content.items.map((item) => {
        if (!("str" in item) || typeof item.str !== "string") return "";
        const endOfLine = "hasEOL" in item && item.hasEOL;
        return item.str + (endOfLine ? "\\n" : " ");
      }).join("").replace(/[ \\t]+\\n/g, "\\n").trim();
      pageTexts.push(pageText);
      page.cleanup();
    }
    return {
      text: pageTexts.join("\n\n").replace(/[ \t]+\n/g, "\n").trim(),
      pageCount: pdf.numPages,
      warnings: [],
    };
  } finally {
    await loadingTask.destroy();
  }
}
