const fs=require('fs'),path=require('path'),m=process.argv[2],files=[],ids=new Map()
function pack(file){
if(ids.has(file))return ids.get(file)
let i=files.length;ids.set(file,i);files.push('')
let code=fs.readFileSync(file,'utf8')
if(file.endsWith('.json'))code='module.exports='+code
else code=code.replace(/\brequire\((["'])([^"']+)\1\)/g,(_,q,p)=>{
if(p==='readable-stream')return 'null'
if(p==='package.json'||p==='setimmediate')return 'undefined'
let next=require.resolve(p,{paths:[path.dirname(file)]})
return 'R('+pack(next)+')'
})
files[i]='function(module,exports,R){\n'+code+'\n}'
return i
}
let a=pack(require.resolve(m+'/pdf-lib')),b=pack(require.resolve(m+'/jszip'))
fs.writeFileSync('dist/vendor.js','(()=>{const modules=['+files.join(',')+'], cache={};function R(i){if(cache[i])return cache[i].exports;let obj=cache[i]={exports:{}};modules[i](obj,obj.exports,R);return obj.exports}globalThis.PDFLib=R('+a+');globalThis.JSZip=R('+b+')})();')
let icons=require(m+'/lucide'),o={}
for(let n of 'Heart Search ChevronDown LayoutGrid List Upload CloudUpload FileText Image Sheet Grid2X2 ArrowLeftRight PenLine Layers X Plus Minus Trash2 Scissors Combine Shrink Pencil Signature RotateCw Images Crop Type Highlighter Undo2 Redo2 Check Download ShieldCheck Menu FileSpreadsheet FileImage Star FilePenLine FileStack File SlidersHorizontal FileOutput MoveUp MoveDown Rows3 Columns3 Maximize2 Paintbrush Eraser Bookmark FolderOpen ChevronLeft ChevronRight FilePlus2 Hash Stamp RefreshCw Languages Globe LockKeyhole MousePointer2 AlignLeft'.split(' ')){
if(!icons[n])console.log(n)
o[n]=icons[n]}
fs.writeFileSync('dist/icons.js','const icons='+JSON.stringify(o))
