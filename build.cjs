const fs=require('node:fs'),path=require('node:path')
const modules=path.resolve(process.argv[2]||'node_modules')
process.argv[2]=modules
fs.cpSync('src','dist',{recursive:true})
for(const [from,to] of Object.entries({
 'pdfjs-dist/build/pdf.min.mjs':'pdf.min.mjs',
 'pdfjs-dist/build/pdf.worker.min.mjs':'pdf.worker.min.mjs',
 'pdfjs-dist/standard_fonts':'standard_fonts','pdfjs-dist/wasm':'wasm',
 'tesseract.js/dist/tesseract.min.js':'tesseract.min.js',
 'tesseract.js/dist/tesseract.min.js.LICENSE.txt':'tesseract.min.js.LICENSE.txt',
 'tesseract.js/dist/worker.min.js.LICENSE.txt':'worker.min.js.LICENSE.txt',
 'pdf-lib/LICENSE.md':'pdf-lib-license.txt','jszip/LICENSE.markdown':'jszip-license.txt',
 'pdfjs-dist/LICENSE':'pdfjs-license.txt','lucide/LICENSE':'lucide-license.txt',
 'tesseract.js/LICENSE.md':'tesseract-license.txt','tesseract.js-core/LICENSE':'core-license.txt'
})) fs.cpSync(path.join(modules,from),'dist/'+to,{recursive:true})
require('./bundle.cjs')
require('./ocr.cjs')
require('./offline.cjs')
