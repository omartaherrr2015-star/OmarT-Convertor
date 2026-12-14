data.push(['OCR PDF & Image','Read Arabic and English scans. Save searchable PDFs or editable text.','PIC','FileText','#7044ef'],['Replace PDF Text','Change existing text and preview the updated page.','P','Type','#8055ed'],['Fill PDF Forms','Complete interactive fields and checkboxes.','P','FilePenLine','#3284e9'],['PDF to Word · Layout','Keep page designs as high-resolution images in Word.','PDC','W','#3174e8'])
accept.push(pdf+','+img,pdf,pdf,pdf)
const oldDraw=draw
draw=()=>{oldDraw();if(!category&&!el('query').value){let cards=el('cards'),all=[...cards.children];cards.insertBefore(all[24],all[4]);cards.insertBefore(all[25],all[24]);cards.insertBefore(all[26],all[4])}}
draw()
async function model(code){
let local=[...el('models').files].find(f=>f.name.startsWith(code+'.traineddata'))
if(local)return local
let key='https://cdn.jsdelivr.net/npm/@tesseract.js-data/'+code+'@1.0.0/4.0.0_best_int/'+code+'.traineddata.gz'
let cache=await window.caches?.open('omart-ocr-v1').catch(()=>null),hit=await cache?.match(key)
if(hit)return hit.blob()
for(let url of [key,key.replace('@1.0.0',''),'https://raw.githubusercontent.com/tesseract-ocr/tessdata_fast/main/'+code+'.traineddata']){
try{let res=await fetch(url,{credentials:'omit',signal:AbortSignal.timeout(25000)});if(!res.ok)continue
let b=await res.blob();if(b.size<100000)continue
await cache?.put(key,new Response(b)).catch(()=>{});return b}catch{}
}throw Error('Language download failed. Connect to the internet or select '+code+'.traineddata under Language files.')
}
async function ocr(f){
let pdfDoc=ext(f)==='.pdf'?await render(f):null,total=pdfDoc?.numPages||1,runId=session
body.innerHTML=bar(opts('langs',['Arabic + English','English','Arabic'])+' Pages <input id="range" value="1-'+total+'">'+btn('go','Recognize text',true))+'<p>First use downloads language data. Your document stays on this device.</p><details><summary>Language files for offline use</summary><p>Select eng.traineddata or ara.traineddata from Tesseract. Compressed .gz files also work.</p><input id="models" type="file" multiple></details><p id="progress" role="status"></p><div id="review"></div>'
el('go').onclick=safe(async()=>{
let ids=range(el('range').value,total),langs=['ara+eng','eng','ara'][el('langs').value],languages={},worker,src,out=await make(),text=[],progress=el('progress')
el('review').innerHTML=''
try{
for(let code of langs.split('+')){progress.textContent='Preparing '+code+' language data…';const data=await model(code)
languages[code]=await new Promise((resolve,reject)=>{
 const reader=new FileReader()
 reader.onload=()=>resolve(reader.result)
 reader.onerror=()=>reject(reader.error)
 reader.readAsDataURL(data)
})}
if(runId!==session)return
// Use self-contained language URLs even when a file:// worker cannot fetch a sibling blob.
const loader='const maps='+JSON.stringify(languages)+',net=self.fetch.bind(self);self.fetch=(path,opts)=>{let m=String(path).match(/(ara|eng)[.]traineddata/);return net(m?maps[m[1]]:path,opts)};'
src=URL.createObjectURL(new Blob([loader,engineText],{type:'text/javascript'}))
let current=0
worker=await Tesseract.createWorker(langs,1,{workerPath:src,workerBlobURL:false,cacheMethod:'none',errorHandler:()=>{},logger:m=>{progress.textContent=(current?'Page '+current+' / '+ids.length+' · ':'')+m.status+' '+Math.round((m.progress||0)*100)+'%'}})
for(let j of ids){
if(session!==runId)return
current++;let c
if(pdfDoc){let p=await pdfDoc.getPage(j+1),vp=p.getViewport({scale:1});c=await pageCanvas(pdfDoc,j+1,Math.min(3.25,3200/Math.max(vp.width,vp.height)))}else c=await bitmap(f)
let g=context(c);g.globalCompositeOperation='destination-over';g.fillStyle='white';g.fillRect(0,0,c.width,c.height)
let {data:r}=await worker.recognize(c,{},{text:true,blocks:true})
text.push(r.text.trim())
await scanPage(out,c,r,pdfDoc?(await pdfDoc.getPage(j+1)).getViewport({scale:1}):null)
}
if(session!==runId)return
progress.textContent='Review recognized text. Edits apply to TXT and Word. Searchable PDF keeps the scan and automatic recognition.'
el('review').innerHTML='<textarea dir="auto"></textarea>'+bar(btn('searchable','Searchable PDF',true)+btn('txt','Text file')+btn('word','Word document'))
$('textarea').value=text.join('\n\n')
el('searchable').onclick=safe(async()=>save(await out.save(),'pdf','searchable'))
el('txt').onclick=()=>save($('textarea').value,'txt','ocr')
el('word').onclick=safe(async()=>save(await word($('textarea').value),'docx','ocr'))
}catch(e){progress.textContent='Recognition stopped.';throw Error(e.message||String(e))}
finally{await worker?.terminate();if(src)URL.revokeObjectURL(src)}
})
}
async function forms(f){
let d=await read(f),form=d.getForm(),fields=form.getFields().filter(x=>x instanceof PDFLib.PDFTextField||x instanceof PDFLib.PDFCheckBox||x instanceof PDFLib.PDFDropdown||x instanceof PDFLib.PDFRadioGroup).filter(x=>!x.isReadOnly())
if(!fields.length){body.innerHTML='<p>No supported editable fields. Use Edit PDF to write directly on the page.</p>'+btn('edit','Edit PDF',true);el('edit').onclick=safe(()=>editor(0,f));return}
body.innerHTML='<p>Interactive form fields · Latin text only. For Arabic, use Edit PDF.</p>'+fields.map((x,i)=>'<label class="field">'+esc(x.getName())+(x instanceof PDFLib.PDFCheckBox?'<input type="checkbox" id="f'+i+'" '+(x.isChecked()?'checked':'')+'>':x instanceof PDFLib.PDFTextField?'<input id="f'+i+'" value="'+esc(x.getText()||'')+'">':opts('f'+i,['',...x.getOptions()]))+'</label>').join('')+bar('<label><input type="checkbox" id="flat"> Flatten fields</label>'+btn('go','Save PDF',true))
fields.forEach((x,i)=>{if(x.getOptions){let v=x.getSelected();el('f'+i).value=1+x.getOptions().indexOf(Array.isArray(v)?v[0]:v)}})
el('go').onclick=safe(async()=>{let doc=await read(f),fm=doc.getForm();fields.forEach((item,i)=>{let x=fm.getField(item.getName()),a=el('f'+i)
if(a.type==='checkbox')a.checked?x.check():x.uncheck()
else if(x.getOptions)+a.value?x.select(x.getOptions()[+a.value-1]):x.clear()
else if(a.value!==(x.getText()||''))x.setText(a.value)})
if(el('flat').checked)fm.flatten();save(await doc.save(),'pdf','filled')})
}
function searchable(d,p,items){
let ctx=d.context,ref=o=>ctx.register(ctx.obj(o)),hex=n=>n.toString(16).padStart(4,'0'),map=new Map(),ops=['BT','3 Tr']
for(let {text,x,y,w,h} of items){
if(!text.trim()||!w||!h)continue
let glyphs=Array.from(text.replace(/[\u200e\u200f\u202a-\u202e]/g,''))
if(/[\u0600-\u06ff]/.test(text))glyphs.reverse()
let value=glyphs.map(ch=>{if(!map.has(ch))map.set(ch,map.size+1);return hex(map.get(ch))}).join('')
if(value)ops.push('/OmarSearch 1 Tf',[(2*w/glyphs.length).toFixed(4),0,0,h.toFixed(3),x.toFixed(3),y.toFixed(3),'Tm <'+value+'> Tj'].join(' '))
}
if(!map.size)return
let pairs=Array.from(map,([ch,i])=>'<'+hex(i)+'> <'+ch.split('').map(u=>hex(u.charCodeAt(0))).join('')+'>'),cm='/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n/CMapName /OmarUnicode def\n/CMapType 2 def\n1 begincodespacerange\n<0000> <FFFF>\nendcodespacerange\n'
while(pairs.length){let b=pairs.splice(0,90);cm+=b.length+' beginbfchar\n'+b.join('\n')+'\nendbfchar\n'}
cm+='endcmap\nCMapName currentdict /CMap defineresource pop\nend end'
let fd=ref({Type:'FontDescriptor',FontName:'OmarSearch',Flags:4,FontBBox:[0,-200,1000,800],ItalicAngle:0,Ascent:800,Descent:-200,CapHeight:700,StemV:80})
let cid=ref({Type:'Font',Subtype:'CIDFontType2',BaseFont:'OmarSearch',CIDSystemInfo:{Registry:PDFLib.PDFString.of('Adobe'),Ordering:PDFLib.PDFString.of('Identity'),Supplement:0},FontDescriptor:fd,DW:500,CIDToGIDMap:'Identity'})
let font=ref({Type:'Font',Subtype:'Type0',BaseFont:'OmarSearch',Encoding:'Identity-H',DescendantFonts:[cid],ToUnicode:ctx.register(ctx.flateStream(cm))})
p.node.setFontDictionary(PDFLib.PDFName.of('OmarSearch'),font)
p.node.addContentStream(ctx.register(ctx.flateStream([...ops,'ET'].join('\n'))))
}
async function scanPage(d,c,r,vp){
let w=vp?.width||c.width*.5,h=vp?.height||c.height*.5
await addImage(d,c,.96,[w,h])
let lines=(r.blocks||[]).flatMap(b=>b.paragraphs.flatMap(p=>p.lines))
let items=lines.flatMap(l=>l.words.map(({text,bbox:b})=>({text,x:b.x0*w/c.width,y:h-b.y1*h/c.height,w:(b.x1-b.x0)*w/c.width,h:(b.y1-b.y0)*h/c.height})))
searchable(d,d.getPages().at(-1),items)
}
async function layoutWord(f){
let reader=await render(f),total=reader.numPages
body.innerHTML='<p>Page layout is preserved as images. For editable text use PDF to Word or OCR.</p>'+bar('Pages <input id="range" value="1-'+total+'">'+opts('res',['High quality','Compact'])+btn('go','Create Word file',true))
el('go').onclick=safe(async()=>{
let ids=range(el('range').value,total),z=await JSZip.loadAsync(await word('')),doc=await z.file('word/document.xml').async('string'),rels='',content=''
z.file('[Content_Types].xml',(await z.file('[Content_Types].xml').async('string')).replace('</Types>','<Default Extension="jpg" ContentType="image/jpeg"/></Types>'))
for(let [k,j] of ids.entries()){
let page=await reader.getPage(j+1),vp=page.getViewport({scale:1}),c=await pageCanvas(reader,j+1,+el('res').value?1.3:2.6),id=k+1,w=Math.round(vp.width*20),h=Math.round(vp.height*20),size='cx="'+(w*635)+'" cy="'+(h*635)+'"'
z.file('word/media/page'+id+'.jpg',await blob(c,'jpeg',+el('res').value?.79:.96))
rels+='<Relationship Id="rId'+id+'" Type="'+rel+'image" Target="media/page'+id+'.jpg"/>'
let sect='<w:sectPr><w:pgSz w:w="'+w+'" w:h="'+h+'"/><w:pgMar w:top="0" w:right="0" w:bottom="0" w:left="0" w:header="0" w:footer="0" w:gutter="0"/></w:sectPr>'
content+='<w:p><w:pPr><w:spacing w:after="0" w:before="0" w:line="1" w:lineRule="exact"/>'+(id<ids.length?sect:'')+'</w:pPr><w:r><w:drawing xmlns:wp="'+ns+'drawingml/2006/wordprocessingDrawing" xmlns:a="'+ns+'drawingml/2006/main" xmlns:pic="'+ns+'drawingml/2006/picture" xmlns:r="'+rel.slice(0,-1)+'"><wp:anchor distT="0" distB="0" distL="0" distR="0" simplePos="0" relativeHeight="0" behindDoc="1" locked="0" layoutInCell="1" allowOverlap="1"><wp:simplePos x="0" y="0"/><wp:positionH relativeFrom="page"><wp:posOffset>0</wp:posOffset></wp:positionH><wp:positionV relativeFrom="page"><wp:posOffset>0</wp:posOffset></wp:positionV><wp:extent '+size+'/><wp:wrapNone/><wp:docPr id="'+id+'" name="Page '+id+'"/><a:graphic><a:graphicData uri="'+ns+'drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="'+id+'" name="Page"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rId'+id+'"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext '+size+'/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:anchor></w:drawing></w:r></w:p>'+(id===ids.length?sect:'')
}
z.file('word/document.xml',doc.replace(/<w:body>.*<\/w:body>/,'<w:body>'+content+'</w:body>'))
z.file('word/_rels/document.xml.rels','<Relationships xmlns="'+ns+'package/2006/relationships">'+rels+'</Relationships>')
save(await zipOut(z),'docx','layout')
})
}
function nativeRuns(d,page){
let {PDFName:N,PDFArray,PDFRawStream,PDFHexString,PDFString,decodePDFRawStream}=PDFLib,p=page.node,contents=p.Contents(),streams=contents instanceof PDFArray?contents.asArray():[contents],runs=[],fonts=p.Resources()?.lookup(N.of('Font'))
for(let [index,ref] of streams.entries()){
try{
let stream=d.context.lookup(ref);if(!(stream instanceof PDFRawStream))continue
let bytes=decodePDFRawStream(stream).decode(),s=''
for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.slice(i,i+8192))
if(/\bBI\s/.test(s))continue
let font=null,pattern=/\/([^\s/]+)\s+[+-]?[.\d]+\s+Tf\b|(<[\da-fA-F\s]+>|\((?:\\[\s\S]|[^()\\])*\))\s*Tj\b/g
for(let m of s.matchAll(pattern)){
if(m[1]){let f=fonts?.lookup(N.of(m[1])),base=f?.get(N.of('BaseFont'))?.toString().slice(1),enc=f?.get(N.of('Encoding'))?.toString()
font=base&&/^(Helvetica|Times|Courier)(-|$)/.test(base)&&(!enc||enc==='/WinAnsiEncoding')&&!f.has(N.of('ToUnicode'))?base:null;continue}
if(!font)continue
let raw=m[2],str=raw[0]==='<'?PDFHexString.of(raw.slice(1,-1)):PDFString.of(raw.slice(1,-1)),value=String.fromCharCode(...str.asBytes())
if(!/^[ -~]+$/.test(value))continue
runs.push({index,s,from:m.index,to:m.index+raw.length,value,font})
}
}catch{}
}
return runs
}
async function patchRuns(d,p,updates){
let {PDFArray,PDFName,PDFHexString}=PDFLib,raw=p.node.Contents(),refs=raw instanceof PDFArray?[...raw.asArray()]:[raw]
for(let id of new Set(updates.map(a=>a.run.index))){
let group=updates.filter(a=>a.run.index===id).sort((a,b)=>b.run.from-a.run.from),s=group[0].run.s
for(let {run,value} of group)s=s.slice(0,run.from)+PDFHexString.of(Array.from(value,ch=>ch.charCodeAt(0).toString(16).padStart(2,'0')).join('')).toString()+s.slice(run.to)
refs[id]=d.context.register(d.context.flateStream(Uint8Array.from(s,ch=>ch.charCodeAt(0))))
}
p.node.set(PDFName.of('Contents'),d.context.obj(refs))
}
async function replaceTool(f){
let reader=await render(f),original=await read(f),states=new Map(),n=1,state,selected,canvasEl,undo=[]
body.innerHTML=bar(btn('prev',ic('ChevronLeft'))+'<strong id="num"></strong>'+btn('next',ic('ChevronRight'))+'<input id="findText" placeholder="Find on this page">'+btn('undo','Undo'))+'<div class="workspace"><div id="preview"></div><aside class="inspector"><b>Page text</b><div id="runs"></div><label>Replacement<textarea dir="auto" id="value"></textarea></label><p id="method"></p>'+btn('apply','Apply change',true)+'</aside></div><p id="note"></p>'+bar(btn('go','Save PDF',true)+btn('annotate','Continue to markup'))
async function openPage(k){
let page=await reader.getPage(k),vp=page.getViewport({scale:1}),scale=Math.min(2.6,2800/Math.max(vp.width,vp.height)),c=await pageCanvas(reader,k,scale),native=nativeRuns(original,original.getPage(k-1)),tc=await page.getTextContent(),items=[]
for(let item of tc.items){
if(!item.str?.trim())continue
let [a,b,,,tx,ty]=item.transform,[x,y]=vp.convertToViewportPoint(tx,ty),h=Math.hypot(a,b),w=item.width
if(h<.1||w<=0)continue
let matches=native.filter(r=>r.value===item.str)
items.push({text:item.str,value:item.str,x,y,h,w,rtl:item.dir==='rtl',font:tc.styles[item.fontName]?.fontFamily||'sans-serif',run:matches.length===1&&tc.items.filter(t=>t.str===item.str).length===1?matches[0]:null,rotated:vp.rotation!==0||Math.abs(b)>.01||a<0})
}
return {items,c,scale,vp}
}
function nativeOK(a){return a.run&&/^[ -~]*$/.test(a.value)}
function flattened(st){return st.items.some(a=>a.value!==a.text&&!nativeOK(a))}
function paintPage(st,c){
let g=context(c);g.drawImage(st.c,0,0)
g.save();g.scale(st.scale,st.scale)
for(let a of st.items){if(a.value===a.text)continue
g.fillStyle='#fff';g.fillRect(a.x-1,a.y-a.h*.87-1,a.w+2,a.h*1.13+2)
g.fillStyle='#17171c';g.font=a.h+'px '+a.font;g.textAlign=a.rtl?'right':'left';g.direction=a.rtl?'rtl':'ltr';g.fillText(a.value,a.x+(a.rtl?a.w:0),a.y,a.w)}
g.restore()
}
async function build(only){
let d=await read(f)
for(let [k,st] of states){
if(only&&k!==only)continue
let mods=st.items.filter(a=>a.value!==a.text);if(!mods.length)continue
if(!flattened(st)){await patchRuns(d,d.getPage(k-1),mods);continue}
let c=canvas(st.c.width,st.c.height);paintPage(st,c)
let {width:w,height:h}=st.vp,p=d.getPage(k-1)
p.node.set(PDFLib.PDFName.of('Contents'),d.context.obj([]));p.node.delete(PDFLib.PDFName.of('Annots'));p.node.set(PDFLib.PDFName.of('Resources'),d.context.obj({}));p.setRotation(PDFLib.degrees(0));p.setMediaBox(0,0,w,h);p.setCropBox(0,0,w,h)
p.drawImage(await d.embedPng(await (await blob(c)).arrayBuffer()),{width:w,height:h})
searchable(d,p,st.items.map(a=>({...a,text:a.value,y:h-a.y})))
}
return d.save()
}
function info(){
let a=selected
el('value').disabled=!a||a.rotated;el('apply').disabled=!a||a.rotated
el('method').textContent=!a?'Select a line in the list or on the page.':a.rotated?'Rotated text is view-only.':nativeOK({...a,value:el('value').value})&&!state.items.some(x=>x!==a&&x.value!==x.text&&!nativeOK(x))?'Direct edit · Keeps the original PDF font. Check longer text for overlap.':'Rebuilt page · White background, fitted text and a searchable image. Links and form fields on this page are removed.'
}
function select(a){
selected=a;el('value').value=a?.value||'';info()
document.querySelectorAll('[data-run]').forEach(b=>b.classList.toggle('on',state.items[+b.dataset.run]===a))
}
function listRuns(){
let q=el('findText').value.toLowerCase()
el('runs').innerHTML=state.items.map((a,j)=>a.value.toLowerCase().includes(q)?'<button dir="auto" data-run="'+j+'">'+esc(a.value||'(deleted)')+'</button>':'').join('')||'<p>No matching text</p>'
el('runs').querySelectorAll('button').forEach(b=>b.onclick=()=>select(state.items[+b.dataset.run]))
}
async function redraw(){
if(flattened(state)||!state.items.some(a=>a.value!==a.text))paintPage(state,canvasEl)
else{let result=await render(new Blob([await build(n)]));context(canvasEl).drawImage(await pageCanvas(result,n,state.scale),0,0);await result.destroy()}
listRuns();select(selected)
let pages=[...states].filter(([k,s])=>flattened(s)).map(([k])=>k)
el('note').textContent=(pages.length?'Rebuilt pages: '+pages.join(', ')+'. Other pages retain their original layout. ':'')+'Review the preview before saving. This tool does not securely redact information.'
el('undo').disabled=!undo.length
}
async function show(k){
if(!states.has(k))states.set(k,await openPage(k));n=k;state=states.get(k);selected=null
el('num').textContent=n+' / '+reader.numPages;el('prev').disabled=n===1;el('next').disabled=n===reader.numPages;el('findText').value=''
canvasEl=canvas(state.c.width,state.c.height);el('preview').replaceChildren(canvasEl)
canvasEl.onclick=e=>{let r=canvasEl.getBoundingClientRect(),x=(e.clientX-r.left)*state.vp.width/r.width,y=(e.clientY-r.top)*state.vp.height/r.height
let a=state.items.find(a=>x>=a.x-2&&x<=a.x+a.w+2&&y>=a.y-a.h&&y<=a.y+.25*a.h)
if(a){el('findText').value='';listRuns();select(a);$('#runs .on')?.scrollIntoView({block:'nearest'});el('value').focus()}}
if(!state.items.length){el('preview').insertAdjacentHTML('afterbegin','<p>No selectable text on this page. '+btn('scan','Run OCR')+'</p>');el('scan').onclick=safe(()=>ocr(f))}
await redraw()
}
async function navigate(delta){
 el('prev').disabled=el('next').disabled=true
 try{await show(n+delta)}finally{el('prev').disabled=n===1;el('next').disabled=n===reader.numPages}
}
el('findText').oninput=listRuns;el('value').oninput=info
el('prev').onclick=safe(()=>navigate(-1));el('next').onclick=safe(()=>navigate(1))
el('apply').onclick=safe(async()=>{if(!selected)return;undo.push([n,selected,selected.value]);selected.value=el('value').value.replace(/[\n\r]+/g,' ');await redraw()})
el('undo').onclick=safe(async()=>{if(!undo.length)return;let [k,a,v]=undo.pop();a.value=v;await show(k);select(a)})
el('go').onclick=safe(async()=>save(await build(),'pdf'))
el('annotate').onclick=safe(async()=>{let next=new File([await build()],f.name);$('h2').textContent='Edit PDF';await editor(0,next)})
await show(1)
}
