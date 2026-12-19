import { createWorker } from "tesseract.js";

// Reads text from a picture. Uses tesseract.js (free, runs on this computer).
// The first run downloads the English language file (about 10 MB) once.

export async function createReader() {
  const worker = await createWorker("eng");
  return {
    async readLines(image) {
      const { data } = await worker.recognize(image);
      return data.text
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean);
    },
    close: () => worker.terminate(),
  };
}
