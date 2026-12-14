# OmarT-Convertor

28 browser tools for PDFs, images, spreadsheets and documents. Files are processed locally. OCR downloads language models on first use unless you provide local files.

[Download the standalone HTML](https://raw.githubusercontent.com/omartaherrr2015-star/OmarT-Convertor/main/OmarT-convertor.html) and open it locally in Chrome. Save the link as an HTML file if your browser displays the source.

## Build and run

Use Node.js 24 and npm. Run from the project root.

```sh
npm install
npm run build
```

Open **dist/OmarT-convertor.html** directly in Chrome. For the multi-file version, serve dist over HTTP and open index.html. Edit files under src, then rebuild. The build scripts package PDF.js, pdf-lib, JSZip, Lucide and Tesseract.js and include license notices.

## Verify

```sh
npx playwright install chromium
npm test
```

Set BROWSER_CHANNEL to chrome to use installed Chrome. The smoke suite exercises each tool with generated inputs and checks output types, page counts, ZIP contents, extracted text, form values and image dimensions as applicable. It also checks repeat exports, invalid ranges, page navigation, favorites and bilingual recognition.

For offline testing, set OCR_MODELS to a directory containing [ara.traineddata](https://github.com/tesseract-ocr/tessdata_fast/blob/main/ara.traineddata) and [eng.traineddata](https://github.com/tesseract-ocr/tessdata_fast/blob/main/eng.traineddata). In the app, select both files under **Language files for offline use**. The models are separate from the HTML.

## Output limits

- Editing overlays and whiteout do not securely redact the source.
- PDF compression rasterizes pages. Forms, links and selectable text are lost.
- PDF to Word extracts text. The Layout option stores page images.
- Spreadsheet formulas are read-only. Recalculate edited workbooks in Excel. Verify extracted columns, identifiers and totals before relying on them.
- Test coverage uses representative files in Chromium. Complex layouts, password-protected files, other browsers and recognition accuracy on real scans need separate checks.

