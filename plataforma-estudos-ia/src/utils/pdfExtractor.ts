import * as pdfjsLib from "pdfjs-dist";
import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export interface ExtractedDocumentResult {
  text: string;
  pageCount: number;
  warnings: string[];
}

export async function extractTextFromFile(
  file: File
): Promise<ExtractedDocumentResult> {
  const warnings: string[] = [];
  const lowerName = file.name.toLowerCase();

  if (lowerName.endsWith(".txt") || lowerName.endsWith(".md")) {
    const text = await file.text();
    return {
      text,
      pageCount: 1,
      warnings: text.trim().length < 20 ? ["O arquivo de texto parece muito curto."] : [],
    };
  }

  if (!lowerName.endsWith(".pdf")) {
    throw new Error("Formato não suportado. Envie um arquivo .pdf, .txt ou .md.");
  }

  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
  const pdf = await loadingTask.promise;

  const pagesText: string[] = [];

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();
    const strings = content.items
      .map((item) => ("str" in item ? item.str : ""))
      .filter(Boolean);

    const pageText = strings.join(" ").replace(/\s+/g, " ").trim();
    if (pageText.length === 0) {
      warnings.push(
        `A página ${pageNum} não possui texto selecionável (pode ser uma imagem escaneada).`
      );
    } else {
      pagesText.push(`--- Página ${pageNum} ---\n${pageText}`);
    }
  }

  const fullText = pagesText.join("\n\n");
  if (fullText.trim().length < 30) {
    warnings.push(
      "Pouco ou nenhum texto foi extraído deste PDF. Se o documento for escaneado, cole o texto manualmente."
    );
  }

  return {
    text: fullText,
    pageCount: pdf.numPages,
    warnings,
  };
}