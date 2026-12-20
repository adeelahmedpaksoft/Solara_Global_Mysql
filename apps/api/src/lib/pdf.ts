import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

/** pdf-lib's built-in fonts only support Latin-1, so anything else is replaced. */
const safe = (s: string) => s.replace(/[^\x20-\x7E -ÿ]/g, '?');

export interface PdfSection {
  heading?: string;
  lines: string[];
}

export async function simplePdf(title: string, sections: PdfSection[]) {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const W = 595;
  const H = 842;
  const M = 56;
  let page = pdf.addPage([W, H]);
  let y = H - M;

  const newPage = () => {
    page = pdf.addPage([W, H]);
    y = H - M;
  };
  const wrap = (text: string, size: number, f = font) => {
    const words = safe(text).split(/\s+/);
    const out: string[] = [];
    let line = '';
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (f.widthOfTextAtSize(test, size) > W - M * 2 && line) {
        out.push(line);
        line = w;
      } else line = test;
    }
    if (line) out.push(line);
    return out;
  };
  const draw = (text: string, size: number, f = font, color = rgb(0.1, 0.14, 0.25), gap = 4) => {
    for (const l of wrap(text, size, f)) {
      if (y < M + 20) newPage();
      page.drawText(l, { x: M, y, size, font: f, color });
      y -= size + gap;
    }
  };

  page.drawRectangle({ x: 0, y: H - 70, width: W, height: 70, color: rgb(0.06, 0.13, 0.31) });
  page.drawText('SOLARA GLOBAL', { x: M, y: H - 44, size: 20, font: bold, color: rgb(0.85, 0.71, 0.36) });
  y = H - 110;
  draw(title, 18, bold, rgb(0.06, 0.13, 0.31), 8);
  y -= 8;
  for (const s of sections) {
    if (s.heading) draw(s.heading, 12, bold, rgb(0.72, 0.55, 0.2), 6);
    for (const l of s.lines) draw(l, 10.5);
    y -= 10;
  }
  return pdf.save();
}
