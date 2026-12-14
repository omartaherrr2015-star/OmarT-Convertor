const body=el('body'),modal=el('modal'),pick=el('pick'),pdf='.pdf',img='.jpg,.jpeg,.png,.webp',sheet='.xlsx,.csv',doc='.docx,.txt',all=[pdf,img,sheet,doc].join(','),accept=[pdf,pdf,pdf,pdf,pdf,'.docx',pdf,sheet,img,pdf,img,sheet,doc,pdf,pdf,pdf,img,img,pdf,'.txt','.xlsx','.csv',pdf,pdf]
let mode,files,url,base,session=0
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;'),btn=(id,t,pr=false)=>'<button id="'+id+'" class="'+(pr?'primary':'')+'">'+t+'</button>',bar=t=>'<div class="controls">'+t+'</div>',opts=(id,arr)=>'<select id="'+id+'">'+arr.map((x,i)=>'<option value="'+i+'">'+esc(x)+'</option>').join('')+'</select>'
function clearResult(){el('result').innerHTML=el('error').textContent='';if(url)URL.revokeObjectURL(url);url=null}
modal.onclose=()=>{session++;clearResult();files=[];body.innerHTML='';pick.value=''}
function choose(i){
mode=i;session++;clearResult();$('h2').textContent=data[i]?.[0]||'Open file'
pick.onchange=()=>receive([...pick.files]);pick.accept=accept[i]||all;pick.multiple=[1,8].includes(i);pick.value=''
body.innerHTML='<div class="drop">'+ic('CloudUpload',50)+btn('select','Select file'+(pick.multiple?'s':''),true)+'<p>or drop '+pick.accept.replaceAll(',',', ')+' here</p></div><p>'+ic('ShieldCheck')+' Files are processed on this device.</p>'
$('.drop').onclick=()=>pick.click()
if(!modal.open)modal.showModal()
}
pick.onchange=()=>receive([...pick.files])
document.ondragover=e=>e.preventDefault()
document.ondrop=e=>{e.preventDefault();if(!modal.open)choose(-1);receive([...e.dataTransfer.files])}
function safe(fn){return async e=>{let s=session,b=e?.currentTarget;clearResult();let label=b?.textContent;if(b)b.disabled=true;try{await fn(e)}catch(err){if(s===session)el('error').textContent=err.message||'Could not read this file.'}finally{if(b?.id==='go'&&b.textContent.startsWith('Processing '))b.textContent=label;if(b&&!['prev','next','undo','apply'].includes(b.id))b.disabled=false}}}
function save(bytes,ext,tag='edited'){
clearResult();url=URL.createObjectURL(new Blob([bytes],{type:ext==='pdf'?'application/pdf':'application/octet-stream'}))
let a=document.createElement('a');a.className='primary';a.download=base+'-'+tag+'.'+ext;a.href=url;a.textContent='Download '+ext.toUpperCase()+' · '+(new Blob([bytes]).size<1024?new Blob([bytes]).size+' B':(new Blob([bytes]).size/1024).toFixed(1)+' KB');el('result').append(a);a.scrollIntoView({block:'nearest'})
}
const ext=f=>'.'+f.name.split('.').pop().toLowerCase(),make=()=>PDFLib.PDFDocument.create(),read=async f=>PDFLib.PDFDocument.load(await f.arrayBuffer()),canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h}),context=c=>c.getContext('2d'),blob=(c,type='png',q=.9)=>new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(Error('Image too large')),'image/'+type,q))
async function render(f){
let lib=await import('./pdf.min.mjs');lib.GlobalWorkerOptions.workerSrc='./pdf.worker.min.mjs'
return lib.getDocument({data:await f.arrayBuffer(),isEvalSupported:false,standardFontDataUrl:new URL('standard_fonts/',location.href).href,wasmUrl:new URL('wasm/',location.href).href}).promise
}
async function pageCanvas(d,n,scale=1.6){
let p=await d.getPage(n),viewport=p.getViewport({scale}),c=canvas(Math.ceil(viewport.width),Math.ceil(viewport.height))
await p.render({canvasContext:context(c),viewport}).promise;return c
}
async function addImage(d,c,q=.92,size){
let pic=await d.embedJpg(await (await blob(c,'jpeg',q)).arrayBuffer()),[width,height]=size||[c.width*.75,c.height*.75]
d.addPage([width,height]).drawImage(pic,{width,height})
}
async function bitmap(f){let b=await createImageBitmap(f),c=canvas(b.width,b.height);context(c).drawImage(b,0,0);b.close();return c}
function range(v,n){
let out=[];for(let part of v.split(',')){let m=part.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/),a=+m?.[1],b=+(m?.[2]||a);if(!(a>=1&&b>=a&&b<=n&&out.length+b-a<10000))throw Error('Enter pages from 1 to '+n+', for example 1, 3-5.');for(let j=a;j<=b;j++)out.push(j-1)}return out
}
const receive=safe(async fs=>{
if(!fs.length)return
let i=mode,f=fs[0],x=ext(f)
if(i===-1){i=[0,10,11,12].find(j=>accept[j].split(',').includes(x));if(i===undefined)throw Error('Unsupported format');choose(i)}
if(fs.some(f=>!accept[i].split(',').includes(ext(f)))||fs.length>1&&![1,8].includes(i))throw Error('Select '+accept[i]+' files for this tool.')
files=fs;base=f.name.replace(/\.[^.]+$/,'');$('h2').textContent=data[i][0]+' · '+f.name
body.innerHTML='<p>Reading file…</p>'
if(i>=24)return [ocr,replaceTool,forms,layoutWord][i-24](f)
if([0,13,10,16,17].includes(i))return editor(i,f)
if([11,7,20,21].includes(i))return spreadsheet(i,f)
if([5,12,19].includes(i))return documentTool(i,f)
if(i===1||i===8)return multi(i)
let d=await read(f),n=d.getPageCount()
body.innerHTML='<p>'+n+' pages · '+(f.size/1024).toFixed(1)+' KB</p>'+([2,14,15].includes(i)?bar('Page order or range <input id="range" value="1-'+n+'"> '+(i===15?opts('turn',['90°','180°','270°']):'Example 3, 1-2')):'')+(i===2?bar(opts('split',['One PDF for selection','Separate PDFs in ZIP'])):'')+(i===3?'<p>Compression flattens pages into images. Text selection, forms and links are lost.</p>'+opts('q',['Balanced','Smallest file','Higher quality']):'')+(i===9?opts('format',['JPG','PNG']):'')+(i===23?'<input id="stamp" placeholder="Watermark text">':'')+([4,6,18].includes(i)?'<p>Uses selectable text only. Scans need OCR. Layout and table columns may change.</p>':'')+bar(btn('go',data[i][0],true))
el('go').onclick=safe(async()=>{
let out=await make(),zip=new JSZip()
if([2,14,15].includes(i)){
let ids=range(el('range').value,n)
if(i===15){out=await read(f);for(let j of new Set(ids)){let p=out.getPage(j);p.setRotation(PDFLib.degrees((p.getRotation().angle+90*(1+ +el('turn').value))%360))}}
else if(i===2&&+el('split').value){for(let j of new Set(ids)){let one=await make();one.addPage((await one.copyPages(d,[j]))[0]);zip.file('page-'+(j+1)+'.pdf',await one.save())}return save(await zip.generateAsync({type:'blob'}),'zip','split')}
else for(let j of ids)out.addPage((await out.copyPages(d,[j]))[0])
}else if(i===22||i===23){
out=await read(f);let label=el('stamp')?.value.trim();if(i===23&&!label)throw Error('Enter watermark text.')
for(let p of out.getPages()){let w=p.getWidth(),h=p.getHeight(),c=canvas(w*2,h*2),g=context(c);g.textAlign='center';g.font=i===22?'24px Arial':'bold 110px Arial';g.fillStyle=i===22?'#252537':'#66667755';g.translate(w,i===22?h*2-36:h);if(i===23)g.rotate(-.55);g.fillText(label||String(out.getPages().indexOf(p)+1),0,0,w*1.8);p.drawImage(await out.embedPng(await (await blob(c)).arrayBuffer()),{width:w,height:h})}
}else{
let reader=await render(f),rows=[],fmt=+el('format')?.value?'png':'jpeg'
for(let j=1;j<=n;j++){
el('go').textContent='Processing '+j+' / '+n
if(i===3||i===9){let q=+(el('q')?.value||0),sc=i===9?2:Math.min([1.4,.95,2][q],[1350,900,1950][q]/Math.max(d.getPage(j-1).getWidth(),d.getPage(j-1).getHeight())),c=await pageCanvas(reader,j,sc)
if(i===3)await addImage(out,c,[.68,.46,.83][q],[c.width/sc,c.height/sc])
else{let b=await blob(c,fmt);if(n===1)return save(b,fmt,'page');zip.file('page-'+j+'.'+fmt,b)}}
else{let p=await reader.getPage(j),items=(await p.getTextContent()).items,lines=[]
for(let a of items){if(!a.str.trim())continue;let y=a.transform[5],line=lines.find(l=>Math.abs(l.y-y)<3);if(!line)lines.push(line={y,cells:[]});line.cells.push(a)}
for(let l of lines.sort((a,b)=>b.y-a.y)){let r=[],end=-Infinity;for(let a of l.cells.sort((a,b)=>a.transform[4]-b.transform[4])){let x=a.transform[4];if(x-end>9)r.push(a.str);else r[r.length-1]+=' '+a.str;end=x+a.width}rows.push(r)}rows.push([])}
}
el('go').textContent=data[i][0]
if(i===9)return save(await zip.generateAsync({type:'blob'}),'zip','images')
if(i!==3){let txt=rows.map(r=>r.join('\t')).join('\n');if(!txt.trim()){body.innerHTML='<p>No selectable text found. Run OCR to read this scan.</p>'+btn('scan','Run OCR',true);el('scan').onclick=safe(()=>ocr(f));return};return save(i===6?await workbook(rows):i===4?await word(txt):txt,i===6?'xlsx':i===4?'docx':'txt','converted')}
}
let bytes=await out.save();if(i===3&&bytes.length>=f.size)throw Error('The original is smaller. Try the smallest file setting.')
save(bytes,'pdf',i===3?'compressed':'edited')
})
})
function multi(i){
clearResult()
body.innerHTML=files.map((f,j)=>bar(esc(f.name)+btn('up'+j,ic('MoveUp'))+btn('del'+j,ic('Trash2')))).join('')+bar(btn('add','Add files')+btn('go',data[i][0],true))
files.forEach((f,j)=>{el('up'+j).disabled=!j;el('up'+j).onclick=()=>{files.splice(j-1,0,...files.splice(j,1));multi(i)};el('del'+j).onclick=()=>{files.splice(j,1);multi(i)}})
el('add').onclick=()=>{pick.value='';pick.onchange=()=>{files.push(...pick.files);multi(i)};pick.click()}
el('go').onclick=safe(async()=>{if(files.length<(i===1?2:1))throw Error('Add more files.');let out=await make();for(let f of files){if(i===1){let d=await read(f);for(let p of await out.copyPages(d,d.getPageIndices()))out.addPage(p)}else{let c=await bitmap(f);let g=context(c);g.globalCompositeOperation='destination-over';g.fillStyle='white';g.fillRect(0,0,c.width,c.height);await addImage(out,c)}}save(await out.save(),'pdf','combined')})
}
async function editor(i,f){
let isPdf=i===0||i===13,d=isPdf?await render(f):null,n=1,source=isPdf?await pageCanvas(d,n,2):await bitmap(f),layers={},history=[],tool=i===13?'Draw':'Text',drag,overlay,photo,zoom=100
body.innerHTML=(isPdf?bar(btn('prev',ic('ChevronLeft'))+'<b id="num"></b>'+btn('next',ic('ChevronRight'))+btn('minus','−')+btn('plus','+')+'<small>Edits are overlays. Original text remains underneath.</small>'):'')+bar(['Text','Draw','Highlight','Whiteout','Image',...isPdf?[]:['Crop','Rotate']].map(t=>btn(t,t)).join('')+btn('undo',ic('Undo2')+' Undo'))+bar('<input id="text" dir="auto" placeholder="Text to place"><input aria-label="Color" type="color" id="color" value="#242134"> Size <input type="number" id="size" min="1" max="500" value="'+(i===13?3:18)+'"><input id="photo" type="file" hidden accept="'+img+'">')+'<p id="tip"></p><div class="stage"><canvas id="screen"></canvas></div>'+bar((isPdf?'':'Width <input id="width" type="number" min="1" max="16000" value="'+source.width+'"> px '+opts('format',['PNG','JPEG','WebP'])+' Quality <input id="quality" type="range" min="10" max="100" value="'+(i===17?60:92)+'">')+btn('go',isPdf?'Save PDF':'Save image',true))
let c=el('screen'),g=context(c)
if(isPdf){el('tip').insertAdjacentHTML('beforebegin',btn('replaceText','Replace existing text'));el('replaceText').onclick=safe(async()=>{if(Object.keys(layers).length)throw Error('Download your edits before switching tools.');$('h2').textContent='Replace PDF Text';await replaceTool(f)})}
if(!isPdf&&i===17)el('format').value=1
function init(){
c.width=source.width;c.height=source.height;overlay=layers[n]||canvas(c.width,c.height);history=[]
if(isPdf){el('num').textContent=n+' / '+d.numPages;el('prev').disabled=n===1;el('next').disabled=n===d.numPages}
paint()
}
function paint(){g.clearRect(0,0,c.width,c.height);g.drawImage(source,0,0);g.drawImage(overlay,0,0)}
function copy(a){let b=canvas(a.width,a.height);context(b).drawImage(a,0,0);return b}
function remember(){history.push([source,copy(overlay)]);if(history.length>8)history.shift();layers[n]=overlay;clearResult()}
el('undo').onclick=()=>{if(!history.length)return;[source,overlay]=history.pop();layers[n]=overlay;c.width=source.width;c.height=source.height;if(!isPdf)el('width').value=c.width;paint();clearResult()}
if(isPdf){
for(let [key,delta] of [['prev',-1],['next',1]])el(key).onclick=safe(async()=>{el('prev').disabled=el('next').disabled=true;try{source=await pageCanvas(d,n+delta,2);n+=delta;init()}finally{el('prev').disabled=n===1;el('next').disabled=n===d.numPages}})
for(let [key,delta] of [['minus',-25],['plus',25]])el(key).onclick=()=>{zoom=Math.max(50,Math.min(300,zoom+delta));c.style.maxWidth=zoom+'%'}
}
function change(t){el(tool).classList.remove('on');tool=t;el(t).classList.add('on');el('tip').textContent=t==='Text'?'Enter text, then click where it should appear.':t==='Image'?'Choose an image, then drag a rectangle to place it.':t==='Draw'?'Draw or sign directly on the page.':'Drag a rectangle on the page.'}
for(let t of ['Text','Draw','Highlight','Whiteout','Image','Crop'])if(el(t))el(t).onclick=()=>{change(t);if(t==='Image')el('photo').click();if(t==='Draw')el('size').value=3;if(t==='Text')el('size').value=18}
el('photo').onchange=safe(async()=>{photo=await bitmap(el('photo').files[0])})
function replace(b){source=b;c.width=b.width;c.height=b.height;el('width').value=c.width;overlay=layers[n]=canvas(c.width,c.height);paint()}
if(!isPdf)el('Rotate').onclick=()=>{remember();let b=canvas(c.height,c.width),h=context(b);h.translate(b.width,0);h.rotate(Math.PI/2);h.drawImage(c,0,0);replace(b)}
function pos(e){let r=c.getBoundingClientRect();return [(e.clientX-r.left)*c.width/r.width,(e.clientY-r.top)*c.height/r.height]}
c.onpointerdown=e=>{
let [x,y]=pos(e);if(tool==='Text'&&!el('text').value)return el('text').focus()
if(tool==='Image'&&!photo)return el('photo').click()
remember();if(e.isTrusted)c.setPointerCapture(e.pointerId);drag=[x,y];let h=context(overlay),size=Math.min(500,Math.max(1,+el('size').value))*(isPdf?2:1)
h.fillStyle=h.strokeStyle=el('color').value;h.lineWidth=size;h.lineCap=h.lineJoin='round'
if(tool==='Text'){h.font=size+'px Arial';h.textBaseline='top';h.fillText(el('text').value,x,y);drag=null;paint()}
if(tool==='Draw'){h.beginPath();h.moveTo(x,y)}
}
c.onpointermove=e=>{if(!drag)return;let [x,y]=pos(e),[a,b]=drag,h=context(overlay)
if(tool==='Draw'){h.lineTo(x,y);h.stroke();paint()}else{paint();g.strokeStyle='#6840ff';g.strokeRect(a,b,x-a,y-b)}}
c.onpointerup=e=>{if(!drag)return;let [x,y]=pos(e),[a,b]=drag,h=context(overlay),w=x-a,v=y-b;drag=null;paint()
if(tool==='Highlight'||tool==='Whiteout'){h.fillStyle=tool==='Highlight'?'#ffe20066':'white';h.fillRect(a,b,w,v)}
if(tool==='Image')h.drawImage(photo,a,b,w||photo.width,v||photo.height)
if(tool==='Crop'&&Math.abs(w)>2&&Math.abs(v)>2){let z=canvas(Math.abs(w),Math.abs(v));context(z).drawImage(c,-Math.min(x,a),-Math.min(y,b));replace(z)}paint()}
init();change(tool)
el('go').onclick=safe(async()=>{
if(isPdf){let out=await read(f);for(let k in layers){let p=out.getPage(k-1),{x,y,width:w,height:h}=p.getCropBox(),angle=(p.getRotation().angle%360+360)%360
p.drawImage(await out.embedPng(await (await blob(layers[k])).arrayBuffer()),{x:x+([90,180].includes(angle)?w:0),y:y+([180,270].includes(angle)?h:0),width:angle%180?h:w,height:angle%180?w:h,rotate:PDFLib.degrees(angle)})}save(await out.save(),'pdf')}
else{let width=+el('width').value,fmt=['png','jpeg','webp'][el('format').value];if(width<1||width>16000)throw Error('Invalid width');let b=canvas(width,Math.max(1,Math.round(width*c.height/c.width))),h=context(b);if(fmt==='jpeg'){h.fillStyle='white';h.fillRect(0,0,b.width,b.height)}h.drawImage(c,0,0,b.width,b.height);save(await blob(b,fmt,+el('quality').value/100),fmt)}
})
}
const ns='http://schemas.openxmlformats.org/',rel=ns+'officeDocument/2006/relationships/',xl=ns+'spreadsheetml/2006/main',wn=ns+'wordprocessingml/2006/main',zipOut=z=>z.generateAsync({type:'blob',compression:'DEFLATE'}),nodes=(p,n)=>Array.from(p.getElementsByTagNameNS('*',n)),xml=async(z,path)=>{let f=z.file(path);if(!f)throw Error('Missing '+path);let root=new DOMParser().parseFromString(await f.async('string'),'application/xml');if(nodes(root,'parsererror').length)throw Error('Invalid Office XML');return root},serialize=x=>new XMLSerializer().serializeToString(x)
function office(isWord,content){
let z=new JSZip(),path=isWord?'word/document.xml':'xl/workbook.xml'
z.file('[Content_Types].xml','<Types xmlns="'+ns+'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/'+path+'" ContentType="application/vnd.openxmlformats-officedocument.'+(isWord?'wordprocessingml.document':'spreadsheetml.sheet')+'.main+xml"/>'+(isWord?'':'<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>')+'</Types>')
let relation=(file,type)=>'<Relationships xmlns="'+ns+'package/2006/relationships"><Relationship Id="rId1" Type="'+rel+type+'" Target="'+file+'"/></Relationships>'
z.file('_rels/.rels',relation(path,'officeDocument'))
if(isWord)z.file(path,'<w:document xmlns:w="'+wn+'"><w:body>'+content+'</w:body></w:document>')
else{z.file(path,'<workbook xmlns="'+xl+'" xmlns:r="'+rel.slice(0,-1)+'"><sheets><sheet name="Sheet1" sheetId="1" r:id="rId1"/></sheets></workbook>');z.file('xl/_rels/workbook.xml.rels',relation('worksheets/sheet1.xml','worksheet'));z.file('xl/worksheets/sheet1.xml','<worksheet xmlns="'+xl+'"><sheetData>'+content+'</sheetData></worksheet>')}
return zipOut(z)
}
const word=t=>office(true,t.split('\n').map(s=>'<w:p><w:r><w:t xml:space="preserve">'+esc(s)+'</w:t></w:r></w:p>').join(''))
function col(n){return (n>=26?col(Math.floor(n/26)-1):'')+String.fromCharCode(65+n%26)}
const numeric=v=>/^-?(0|[1-9]\d*)(\.\d+)?$/.test(v)&&v.length<=15
const workbook=rows=>office(false,rows.map((r,j)=>'<row r="'+(j+1)+'">'+r.map((v,k)=>'<c r="'+col(k)+(j+1)+'" '+(numeric(v)?'t="n"><v>'+v+'</v>':'t="inlineStr"><is><t xml:space="preserve">'+esc(v)+'</t></is>')+'</c>').join('')+'</row>').join(''))
function csvRows(t){
t=t.replace(/^\uFEFF/,'')
let rows=[],r=[],s='',quoted=false
for(let j=0;j<t.length;j++){let a=t[j];if(a==='"'){if(quoted&&t[j+1]===a){s+=a;j++}else quoted=!quoted}
else if(!quoted&&a===','){r.push(s);s=''}else if(!quoted&&(a==='\n'||a==='\r')){if(a==='\r'&&t[j+1]==='\n')j++;r.push(s);rows.push(r);r=[];s=''}else if(a!=='\r'||quoted)s+=a}
if(quoted)throw Error('CSV contains an unclosed quoted field.')
if(s||r.length||t.endsWith('"'))rows.push([...r,s]);return rows.length?rows:[['']]
}
async function spreadsheet(i,f){
let z,strings=[],tabs=['Sheet1'],paths=[],idx=0,page,rows,refs,offset=0
if(ext(f)==='.xlsx'){
z=await JSZip.loadAsync(f);let book=await xml(z,'xl/workbook.xml'),links=nodes(await xml(z,'xl/_rels/workbook.xml.rels'),'Relationship'),sheets=nodes(book,'sheet')
tabs=sheets.map(s=>s.getAttribute('name'));paths=sheets.map(s=>{let target=links.find(a=>a.getAttribute('Id')===s.getAttributeNS(rel.slice(0,-1),'id')).getAttribute('Target');return target.startsWith('/')?target.slice(1):'xl/'+target})
if(z.file('xl/sharedStrings.xml'))strings=nodes(await xml(z,'xl/sharedStrings.xml'),'si').map(a=>nodes(a,'t').map(t=>t.textContent).join(''))
}else rows=csvRows(await f.text())
body.innerHTML=bar(opts('tabs2',tabs)+btn('prev','Previous')+'<b id="rows"></b>'+btn('next','Next'))+'<div class="sheet"></div><p>Raw values • Formulas are read-only. Recalculate in Excel after editing. CSV and PDF use the selected sheet. PDF exports a plain table.</p>'+bar(btn('go',i===7?'Create PDF':i===20?'Export CSV':i===21?'Create XLSX':'Save changes',true))
function commit(){if(z&&page)z.file(paths[idx],serialize(page))}
async function loadTab(k){
commit();idx=k;offset=0
if(z){page=await xml(z,paths[k]);rows=[];refs=new Map()
for(let cell of nodes(page,'c')){
let key=cell.getAttribute('r'),m=key?.match(/^([A-Z]+)(\d+)$/);if(!m)continue
let j=+m[2]-1,l=[...m[1]].reduce((v,a)=>v*26+a.charCodeAt(0)-64,0)-1,t=cell.getAttribute('t'),v=nodes(cell,'v')[0]?.textContent||''
if(!v&&!nodes(cell,'t').length&&!nodes(cell,'f').length)continue
if(j>100000||l>=512)throw Error('This sheet exceeds 100,001 rows or 512 columns.')
rows[j]??=[];rows[j][l]=t==='s'?strings[+v]:t==='inlineStr'?nodes(cell,'t').map(x=>x.textContent).join(''):v;refs.set(key,cell)
}}
show()
}
function edit(j,l,v){
rows[j]??=[];rows[j][l]=v;clearResult();if(!z)return
let key=col(l)+(j+1),rowRoot=nodes(page,'sheetData')[0],row=nodes(rowRoot,'row').find(r=>+r.getAttribute('r')===j+1),mk=name=>page.createElementNS(xl,name)
if(!row){row=mk('row');row.setAttribute('r',j+1);rowRoot.insertBefore(row,nodes(rowRoot,'row').find(r=>+r.getAttribute('r')>j+1)||null)}
let cell=refs.get(key)||nodes(row,'c').find(c=>c.getAttribute('r')===key)
if(!cell){cell=mk('c');cell.setAttribute('r',key);row.insertBefore(cell,nodes(row,'c').find(c=>{let s=c.getAttribute('r').replace(/\d/g,'');return s.length>col(l).length||s.length===col(l).length&&s>col(l)})||null);refs.set(key,cell)}
let num=numeric(v)&&!['s','inlineStr','str'].includes(cell.getAttribute('t'));cell.replaceChildren();cell.setAttribute('t',num?'n':'inlineStr');let a=mk(num?'v':'is');cell.append(a);if(!num){let b=mk('t');b.setAttributeNS('http://www.w3.org/XML/1998/namespace','xml:space','preserve');a.append(b);a=b}a.textContent=v
nodes(page,'dimension')[0]?.remove()
}
function show(){
let w=rows.reduce((a,r)=>Math.max(a,r.length),6),end=Math.min(offset+80,Math.max(rows.length+1,8))
el('rows').textContent=(offset+1)+' – '+end;el('prev').disabled=!offset;el('next').disabled=end>rows.length
let html='<table><tr><th></th>'+Array.from({length:w},(_,k)=>'<th>'+col(k)+'</th>').join('')+'</tr>'
for(let j=offset;j<end;j++){html+='<tr><th>'+(j+1)+'</th>';for(let l=0;l<w;l++){let c=refs?.get(col(l)+(j+1)),formula=c&&nodes(c,'f')[0];html+='<td '+(formula?'title="Formula" style="background:#eeebff"':'contenteditable="plaintext-only"')+'>'+esc(rows[j]?.[l]||(formula?'='+formula.textContent:''))+'</td>'}html+='</tr>'}
$('.sheet').innerHTML=html+'</table>';$('.sheet').scrollTop=0
$('.sheet').oninput=e=>{let t=e.target;edit(offset+t.parentNode.rowIndex-1,t.cellIndex-1,t.textContent)}
}
await loadTab(0);el('tabs2').onchange=safe(()=>loadTab(+el('tabs2').value))
el('next').onclick=()=>{offset+=80;show()};el('prev').onclick=()=>{offset-=80;show()}
el('go').onclick=safe(async()=>{commit()
if(i===7)return printData(rows,true)
if(i===20||(!z&&i===11))return save('\ufeff'+rows.map(r=>r.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n'),'csv')
save(z?await zipOut(z):await workbook(rows),'xlsx')})
}
async function documentTool(i,f){
let z,root,paragraphs,txt
if(ext(f)==='.docx'){z=await JSZip.loadAsync(f);root=await xml(z,'word/document.xml');paragraphs=nodes(root,'p').filter(p=>nodes(p,'t').length);txt=paragraphs.map(p=>nodes(p,'t').map(t=>t.textContent).join('')).join('\n')}
else txt=await f.text()
body.innerHTML='<p>'+(i===12?'Edit plain text. Changed paragraphs use the first text style. Adding or deleting lines rebuilds the document as text.':'Text-only PDF. Images, tables and original layout are omitted.')+'</p><textarea dir="auto" spellcheck="false"></textarea>'+bar(btn('go',i===12?'Save changes':'Create PDF',true))
$('textarea').value=txt
el('go').onclick=safe(async()=>{let t=$('textarea').value,lines=t.split('\n')
if(i!==12)return printData(lines,false)
if(!z)return save(t,'txt')
if(lines.length!==paragraphs.length)return save(await word(t),'docx')
paragraphs.forEach((p,j)=>{let a=nodes(p,'t');if(a.map(t=>t.textContent).join('')!==lines[j])a.forEach((node,k)=>node.textContent=k?'':lines[j])})
z.file('word/document.xml',serialize(root));save(await zipOut(z),'docx')})
}
async function printData(rows,grid){
let d=await make(),w=grid?1684:1190,h=grid?1190:1684,c=canvas(w,h),g=context(c),y=70
function fresh(){g.fillStyle='white';g.fillRect(0,0,w,h);g.font='24px Arial';g.fillStyle='#18182b';y=70}
fresh()
async function flush(){await addImage(d,c,.94,[w/2,h/2]);fresh()}
let cols=grid?rows.reduce((n,r)=>Math.max(n,r.length),1):1
for(let k=0;k<cols;k+=7){if(k)await flush()
let cw=(w-100)/Math.min(cols-k,7)
for(let r of rows){
if(grid){if(y>h-70)await flush()
for(let a=0;a<Math.min(cols-k,7);a++){g.strokeStyle='#bbbccc';g.strokeRect(50+a*cw,y-30,cw,46);g.fillText(r?.[a+k]??'',58+a*cw,y,cw-16)}y+=46}
else{let line='';for(let s of r.split(' ')){if(g.measureText(line+s).width>w-120){if(y>h-65)await flush();g.fillText(line,60,y,w-120);y+=36;line=''}line+=s+' '}if(y>h-65)await flush();g.fillText(line,60,y,w-120);y+=36}
}}
await flush();save(await d.save(),'pdf','converted')
}



