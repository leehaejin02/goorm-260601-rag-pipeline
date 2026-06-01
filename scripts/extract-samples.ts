import fs from 'fs';
import path from 'path';
import pdf from 'pdf-parse';

const ROOT = process.cwd();
const REF_DIR = path.join(ROOT, 'REF');
const OUT_DIR = path.join(ROOT, 'public', 'samples');

function slugify(name: string): string {
  if (/특허법/.test(name)) return 'patent-law';
  return name
    .replace(/\.pdf$/i, '')
    .replace(/[^\w가-힣]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase()
    .slice(0, 40) || 'sample';
}

async function main() {
  if (!fs.existsSync(REF_DIR)) {
    console.error('REF folder not found:', REF_DIR);
    process.exit(1);
  }

  fs.mkdirSync(OUT_DIR, { recursive: true });

  const pdfFiles = fs.readdirSync(REF_DIR).filter((f) => f.toLowerCase().endsWith('.pdf'));
  if (pdfFiles.length === 0) {
    console.error('No PDF files in REF/');
    process.exit(1);
  }

  const manifest: {
    id: string;
    title: string;
    description: string;
    fileName: string;
    charCount: number;
  }[] = [];

  for (const fileName of pdfFiles) {
    const filePath = path.join(REF_DIR, fileName);
    const buffer = fs.readFileSync(filePath);
    const parsed = await pdf(buffer);
    const text = parsed.text.replace(/\s+\n/g, '\n').trim();
    const id = slugify(fileName);

    const title = /특허법/.test(fileName) ? '특허법 (법률 제21134호)' : fileName.replace(/\.pdf$/i, '');
    const description = /특허법/.test(fileName)
      ? '2025년 11월 11일 시행 · REF 폴더 샘플 법률 문서'
      : `REF 폴더 샘플 문서 · ${fileName}`;

    const doc = { id, title, description, fileName, text, charCount: text.length };
    fs.writeFileSync(path.join(OUT_DIR, `${id}.json`), JSON.stringify(doc, null, 2), 'utf-8');

    manifest.push({ id, title, description, fileName, charCount: text.length });
    console.log(`Extracted ${fileName} → public/samples/${id}.json (${text.length} chars)`);
  }

  fs.writeFileSync(path.join(OUT_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf-8');
  console.log(`Wrote manifest with ${manifest.length} sample(s).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
