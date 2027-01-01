'use strict'
const $ = selector => document.querySelector(selector)
const view = $('main'), strip = $('#pages')
const disponivel = capituloUm.paginas.length > 1
const primeiro = disponivel && new URLSearchParams(location.search).get('capitulo')==='1'
const progressKey = primeiro ? 'capitulo-1-v1' : 'prologo-v1'
const folder = primeiro ? capituloUm.pasta : 'HQ_01_Prologo'
const files = primeiro ? capituloUm.paginas : ['00_Capa.png','01_Os_primeiros_sinais.png','02_A_divergencia.png','03_O_medo_da_evolucao.png','04_A_decisao_do_Conselho.png','05_Tarde_demais.png']
if(primeiro){
  document.title=capituloUm.titulo+' · A Guerra da Evolução'
  $('h1 small').textContent='Capítulo 1'
  $('h1').lastChild.textContent=capituloUm.titulo
}
const images = files.map((name,i)=>{
  const img = new Image(1024,1536)
  img.alt = i ? 'Página '+i+' — '+(primeiro?capituloUm.titulo:name.slice(3,-4).replaceAll('_',' ')) : 'Capa'
  if(i>2)img.loading='lazy'
  img.src = folder+'/'+encodeURIComponent(name)
  img.draggable = false
  strip.append(img)
  return img
})
const last = images.length-1
$('progress').max=last
let page=1, vertical=false, zoom=1
let preferredZoom=1
const minimumZoom=()=>vertical ? 0.5 : 1
try{
  const saved=JSON.parse(localStorage.getItem(progressKey))
  if(images[saved?.page] && Number.isInteger(saved.page)) page=saved.page
  vertical=saved?.vertical===true
}catch{}

function controls(){
  $('#prev').disabled=page===0
  $('#prev span').textContent=page<=1?'Capa':'Anterior'
  $('#next span').textContent=page===last?(disponivel&&!primeiro?'Cap. 1':'Início'):'Próxima'
  $('#count').textContent=page?page+' de '+last:'Capa'
  $('progress').value=page
  $('#vertical').ariaPressed=String(vertical)
  $('#single').ariaPressed=String(!vertical)
  $('#percent').textContent=Math.round(zoom*100)+'%'
  $('#minus').disabled=zoom<=minimumZoom()
  $('#plus').disabled=zoom>=4
  view.style.cursor=zoom>1?'grab':'pointer'
  try{localStorage.setItem(progressKey,JSON.stringify({page,vertical}))}catch{}
}

// Keep the same point on the artwork beneath the tap as its size changes.
function anchor(x=view.clientWidth/2,y=view.clientHeight/2){
  const img=images.find(im=>!im.hidden && im.offsetTop+im.offsetHeight>view.scrollTop+y) || images[page]
  return {img,x,y,u:(view.scrollLeft+x-strip.offsetLeft)/img.offsetWidth,
    v:(view.scrollTop+y-img.offsetTop)/img.offsetHeight}
}
function layout(point){
  images.forEach((img,i)=>img.hidden=!vertical && i!==page)
  const width=Math.min(view.clientWidth*(document.body.classList.contains('clean')?1:.96),
    vertical?1024:view.clientHeight*2/3)
  strip.style.width=width*zoom+'px'
  // Leave enough space to center the first and last pages at low zoom.
  const inset=vertical ? Math.max(0,(view.clientHeight-width*zoom*1.5)/2) : 0
  strip.style.paddingBlock=inset+'px'
  if(point && !point.img.hidden){
    view.scrollLeft=strip.offsetLeft+point.u*point.img.offsetWidth-point.x
    view.scrollTop=point.img.offsetTop+point.v*point.img.offsetHeight-point.y
  }else{
    view.scrollLeft=(view.scrollWidth-view.clientWidth)/2
    view.scrollTop=images[page].offsetTop-inset
  }
  controls()
}
function go(i){
  if(i<0 || i>last)return
  page=i
  layout()
}
function mode(on){
  if(vertical===on)return
  const point=anchor()
  vertical=on
  zoom=Math.max(minimumZoom(),preferredZoom)
  layout(point)
}
function magnify(value,point=anchor()){
  zoom=Math.max(minimumZoom(),Math.min(4,value))
  preferredZoom=zoom
  layout(point)
}
function hideControls(){
  const point=anchor()
  document.body.classList.toggle('clean')
  layout(point)
}
$('#prev').onclick=()=>go(page-1)
$('#next').onclick=()=>page===last?location.assign(disponivel&&!primeiro?'leitor.html?capitulo=1':'index.html'):go(page+1)
$('#vertical').onclick=()=>mode(true)
$('#single').onclick=()=>mode(false)
$('#plus').onclick=()=>magnify(zoom+.25)
$('#minus').onclick=()=>magnify(zoom-.25)
$('#percent').onclick=()=>magnify(1)
$('#full').onclick=async()=>{
  try{
    if(document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  }catch{hideControls()}
}
document.addEventListener('fullscreenchange',()=>{
  const label=document.fullscreenElement?'Sair da tela cheia':'Tela cheia'
  $('#full').title=label
  $('#full').setAttribute('aria-label',label)
})
view.addEventListener('scroll',()=>{
  if(!vertical)return
  const current=images.indexOf(anchor().img)
  if(current!==page){page=current;controls()}
},{passive:true})

let tap, start
view.addEventListener('pointerdown',e=>{
  if(!e.isPrimary || e.button!==0){start=null;return}
  start={x:e.clientX,y:e.clientY,left:view.scrollLeft,top:view.scrollTop}
  if(e.pointerType==='mouse' && zoom>1){
    view.setPointerCapture(e.pointerId)
    view.style.cursor='grabbing'
  }
})
view.addEventListener('pointermove',e=>{
  if(start && view.hasPointerCapture(e.pointerId) && e.pointerType==='mouse'){
    view.scrollLeft=start.left+start.x-e.clientX
    view.scrollTop=start.top+start.y-e.clientY
  }
})
view.addEventListener('pointercancel',()=>start=null)
view.addEventListener('pointerup',e=>{
  view.style.cursor=zoom>1?'grab':'pointer'
  if(!start)return
  const dx=e.clientX-start.x, dy=e.clientY-start.y
  start=null
  if(!vertical && zoom===1 && Math.abs(dx)>50 && Math.abs(dx)>Math.abs(dy)*2){
    go(page-Math.sign(dx))
    return
  }
  if(Math.hypot(dx,dy)>10)return
  if(tap){
    clearTimeout(tap)
    tap=null
    const rect=view.getBoundingClientRect()
    magnify(zoom>1?1:2,anchor(e.clientX-rect.left,e.clientY-rect.top))
  }else tap=setTimeout(()=>{tap=null;hideControls()},290)
})
document.addEventListener('keydown',e=>{
  if(e.ctrlKey || e.metaKey || e.altKey)return
  if(e.key==='ArrowRight' && zoom===1)go(page+1)
  else if(e.key==='ArrowLeft' && zoom===1)go(page-1)
  else if(e.key==='Escape' && document.body.classList.contains('clean'))hideControls()
  else if(e.key==='+' || e.key==='=')magnify(zoom+.25)
  else if(e.key==='-')magnify(zoom-.25)
  else if(e.key==='0')magnify(1)
  else return
  e.preventDefault()
})
window.addEventListener('resize',()=>layout(anchor()))
layout()
