const fs=require('fs'),read=n=>fs.readFileSync('dist/'+n,'utf8'),encoded=n=>fs.readFileSync('dist/'+n).toString('base64')
let html=read('index.html').replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+read('style.css')+'</style>').replace(/<script src="(.*?)"><\/script>/g,(_,n)=>{
let js=read(n)
if(n==='tools.js'){
js=js.replace("import('./pdf.min.mjs')","import(pdfURL)").replace("'./pdf.worker.min.mjs'","workerURL").replace(/,standardFontDataUrl:.*?\}\).promise/,',useSystemFonts:true,useWasm:false}).promise')
js="function moduleURL(raw){return URL.createObjectURL(new Blob([Uint8Array.from(atob(raw),c=>c.charCodeAt(0))],{type:'text/javascript'}))}\nconst pdfURL=moduleURL('"+encoded('pdf.min.mjs')+"'),workerURL=moduleURL('"+encoded('pdf.worker.min.mjs')+"');\n"+js
}
return '<script>'+js.replace(/<\/script/gi,'<\\/script')+'</script>'})
html=html.replace('</html>',()=>'<template>'+['pdf-lib','jszip','pdfjs','lucide','tesseract','core'].map(n=>read(n+'-license.txt').replaceAll('<','&lt;')).join('\n')+'</template></html>')
fs.writeFileSync('dist/OmarT-convertor.html',html)
