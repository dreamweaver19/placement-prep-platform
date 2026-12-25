import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist/build/pdf.mjs';
import worker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

GlobalWorkerOptions.workerSrc = worker;

export async function extractResume(file) {
  if (!/\.pdf$/i.test(file.name)) throw new Error('Choose a PDF file.');
  if (file.size > 5 * 1024 * 1024) throw new Error('Choose a PDF smaller than 5 MB.');
  const task = getDocument({ data: new Uint8Array(await file.arrayBuffer()), stopAtErrors: true });
  let document;
  try {
    document = await task.promise;
    if (document.numPages > 10) throw new Error('Choose a PDF with up to 10 pages.');
    const pages = [];
    for (let i = 1; i <= document.numPages; i++) {
      const page = await document.getPage(i);
      const { items } = await page.getTextContent();
      pages.push(items.filter(item => typeof item.str === 'string')
        .map(item => item.str + (item.hasEOL ? '\n' : ' ')).join('').trim());
      page.cleanup();
    }
    const text = pages.join('\n\n').trim();
    if (!text) throw new Error('No selectable text found. Use a text-based PDF or paste your resume below.');
    if (text.length > 20000) throw new Error('More than 20,000 characters extracted. Paste a shorter version below.');
    return text;
  } catch (error) {
    if (error.name === 'PasswordException') throw new Error('Unlock your PDF before uploading it.');
    if (document && error.name === 'Error') throw error;
    throw new Error('Could not read this PDF. Try another file or paste your text below.');
  } finally {
    await task.destroy();
  }
}
