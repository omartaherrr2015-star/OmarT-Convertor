const $=s=>document.querySelector(s),el=id=>$('#'+id),ic=(n,w=19)=>'<svg aria-hidden="true" width="'+w+'" height="'+w+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">'+icons[n].map(([t,a])=>'<'+t+' '+Object.entries(a).map(([k,v])=>k+'="'+v+'"').join(' ')+'/>').join('')+'</svg>'
const data=[
['Edit PDF','Add text, images, highlights, and drawings to a PDF.','P','Pencil','#7651f6'],
['Merge PDF','Combine multiple PDFs into one document.','P','Combine','#ff654c'],
['Split PDF','Separate pages or extract a range from a PDF.','P','Scissors','#ff9932'],
['Compress PDF','Reduce PDF file size with adjustable quality.','P','Shrink','#12b68b'],
['PDF to Word','Turn PDF text into an editable Word document.','PDC','W','#337af2'],
['Word to PDF','Convert a Word document into a PDF.','DPC','W','#347af2'],
['PDF to Excel','Extract PDF tables into an Excel spreadsheet.','PSC','X','#10aa71'],
['Excel to PDF','Save spreadsheet data as a printable PDF.','SPC','X','#10aa71'],
['Image to PDF','Combine JPG, PNG, or WebP images in a PDF.','IPC','Image','#f5932b'],
['PDF to Image','Export PDF pages as JPG or PNG images.','PIC','Image','#f5932b'],
['Edit Image','Crop, resize, rotate, and draw on images.','I','Pencil','#e859a4'],
['Edit Spreadsheet','Update cells in XLSX and CSV files.','S','Sheet','#13a774'],
['Edit Document','Edit the text in DOCX and TXT files.','D','FilePenLine','#4384f6'],
['Sign PDF','Draw a signature directly on your PDF.','P','Signature','#8052e6'],
['Organize PDF','Reorder, duplicate, or remove pages.','P','Layers','#ff6953'],
['Rotate PDF','Rotate all pages or a selected range.','P','RotateCw','#3d90ed'],
['Convert Image','Switch between JPG, PNG, and WebP.','IC','RefreshCw','#e65695'],
['Compress Image','Save a smaller copy with custom quality.','I','Shrink','#f09629'],
['PDF to Text','Extract selectable text into a TXT file.','PDC','Type','#8354e9'],
['Text to PDF','Create a PDF from a plain text file.','DPC','Type','#8452f5'],
['Excel to CSV','Export a worksheet as UTF-8 CSV.','SC','Sheet','#0fa674'],
['CSV to Excel','Turn comma-separated data into an XLSX file.','SC','Sheet','#09a080'],
['Add Page Numbers','Number PDF pages in the footer.','P','Hash','#4483ec'],
['Watermark PDF','Stamp a text watermark on every page.','P','Stamp','#9950ef']]
let favorites=[],category='',list=false
try{
 const saved=JSON.parse(localStorage.getItem('favorites'))
 if(Array.isArray(saved)) favorites=saved.filter(Number.isInteger)
}catch{} // Restricted storage must not prevent opening a local file.
const cats=['All tools','PDF','Images','Spreadsheets','Documents','Convert'],codes=['','P','I','S','D','C']
function fileIcon(i){
let [title,,group,n,c]=data[i],letter=n.length===1,back=[1,2,4,5,6,7,8,9].includes(i),rev=[5,7,8].includes(i)
return '<div class="file f'+i+'" style="--c:'+c+'">'+(back?'<div class="back"></div>':'')+'<div class="paper">'+(letter?'<strong>'+n+'</strong>':i===11||i===8||i===9||i===10?ic(i===11?'Sheet':'Image',24):'<em></em>')+'</div>'+(i>=4&&i<=9||i===27?'<small style="'+(rev?'left:-5px;bottom:1px':'')+'">PDF</small>':'<u>'+ic(n,18)+'</u>')+'</div>'
}
el('art').innerHTML=['PDF','Image','Sheet','W'].map((x,i)=>'<div class="float a'+i+'"><b>'+(x.length>3?ic(x,32):x)+'</b></div>').join('')
el('open').innerHTML=ic('Upload')+' Open file'
el('open').onclick=()=>choose(-1)
el('close').innerHTML=ic('X')
el('close').onclick=()=>el('modal').close()
el('fav').innerHTML=ic('Heart')+'<span>Favorites</span>'
el('fav').onclick=()=>filter(category==='F'?'':'F')
$('#searchbox i').innerHTML=ic('Search',22)
el('nav').innerHTML=['PDF tools','Image tools','Office tools','Convert'].map((x,i)=>'<div><button onclick="menu('+i+')">'+x+ic('ChevronDown',15)+'</button><aside hidden></aside></div>').join('')
function menusOff(){document.querySelectorAll('nav aside').forEach(a=>a.hidden=true)}
document.addEventListener('click',e=>{if(!e.target.closest('nav'))menusOff()})
function menu(i){let a=document.querySelectorAll('nav aside')[i],show=a.hidden;menusOff();if(show){a.hidden=false;a.innerHTML=data.map(([t,,g],j)=>[...['P','I','SD','C'][i]].some(k=>g.includes(k))?'<button onclick="menusOff();choose('+j+')">'+t+'</button>':'').join('')}}
function filter(c){category=c;el('query').value='';draw()}
function reset(){filter('');window.scrollTo(0,0)}
function heart(i){favorites=favorites.includes(i)?favorites.filter(x=>x!==i):favorites.concat(i);try{localStorage.setItem('favorites',JSON.stringify(favorites))}catch{}draw()}
function draw(){
el('fav').classList.toggle('on',category==='F')
el('tabs').innerHTML=cats.map((t,i)=>'<button class="'+(category===codes[i]?'active':'')+'" onclick="filter(codes['+i+'])">'+ic(['LayoutGrid','FileText','Image','Sheet','FilePenLine','ArrowLeftRight'][i],17)+t+'</button>').join('')
el('views').innerHTML=['LayoutGrid','List'].map((n,i)=>'<button title="'+(i?'List':'Grid')+' view" class="'+(+list===i?'on':'')+'" onclick="list=!!'+i+';draw()">'+ic(n)+'</button>').join('')
el('cards').className=list?'list':''
let q=el('query').value.trim().toLowerCase()
el('cards').innerHTML=data.map(([t,d,g],i)=>(category==='F'?favorites.includes(i):g.includes(category))&&(t+' '+d).toLowerCase().includes(q)?'<article><button class="card" onclick="choose('+i+')">'+fileIcon(i)+'<div><h3>'+t+'</h3><p>'+d+'</p></div></button><button aria-label="Favorite '+t+'" aria-pressed="'+favorites.includes(i)+'" class="heart" onclick="heart('+i+')">'+ic('Heart',19)+'</button></article>':'').join('')||'<div class="empty">'+(category==='F'&&!favorites.length?'Tap the heart on any tool to save it here.':'No matching tools.')+' <button onclick="reset()">Show all tools</button></div>'
}
el('query').oninput=draw
document.onkeydown=e=>{if(el('modal').open)return;if(e.key==='/'&&document.activeElement!==el('query')){e.preventDefault();el('query').focus()}if(e.key==='Escape'){menusOff();reset()}}
draw()
