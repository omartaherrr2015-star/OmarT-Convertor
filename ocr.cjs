const fs=require('fs'),m=process.argv[2],core=m+'/tesseract.js-core/tesseract-core-lstm',worker=fs.readFileSync(m+'/tesseract.js/dist/worker.min.js','utf8')
let code=fs.readFileSync(core+'.js','utf8')+'\n;const originalCore=TesseractCore;self.TesseractCore=opt=>originalCore({...opt,wasmBinary:Uint8Array.from(atob("'+fs.readFileSync(core+'.wasm').toString('base64')+'"),c=>c.charCodeAt(0))});\n'+worker
fs.writeFileSync('dist/engine.js','const engineText='+JSON.stringify(code)+';')
