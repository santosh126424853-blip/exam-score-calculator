import {downloadBlob} from "../core/download-manager.js";
import {validateFiles,formatBytes} from "../core/file-manager.js";
import {loadPdfDocument} from "../core/pdf-loader.js";

export const PDF_MERGER_LIMITS=Object.freeze({maxFiles:30,maxBytes:100*1024*1024,maxPages:500,previewPages:100,previewWorkers:3});
export function validatePdfSelection(fileList){
 const files=validateFiles(fileList,{accept:["application/pdf"],maxCount:PDF_MERGER_LIMITS.maxFiles,maxBytes:PDF_MERGER_LIMITS.maxBytes});
 if(files.reduce((total,file)=>total+file.size,0)>PDF_MERGER_LIMITS.maxBytes)throw new RangeError("The combined input size must be 100 MB or less.");
 return files;
}
export function createSerialTaskQueue(){
 let pending=Promise.resolve();
 return {
  run(task){const next=pending.then(task,task);pending=next.catch(()=>{});return next},
  drain(){return pending}
 };
}
export function sortPdfFiles(files){return Array.from(files||[]).sort((a,b)=>String(a?.name||"").localeCompare(String(b?.name||""),undefined,{numeric:true,sensitivity:"base"}))}
export function removePdfFile(files,index){const list=Array.from(files||[]);if(!Number.isInteger(index)||index<0||index>=list.length)throw new RangeError("Invalid file position.");return list.filter((_,i)=>i!==index)}
export function reorderItems(items,fromIndex,toIndex){
 const list=Array.from(items||[]);
 if(!Number.isInteger(fromIndex)||!Number.isInteger(toIndex)||fromIndex<0||toIndex<0||fromIndex>=list.length||toIndex>=list.length)throw new RangeError("Invalid reorder position.");
 const [item]=list.splice(fromIndex,1);list.splice(toIndex,0,item);return list;
}
export function sortPageReferences(pageReferences,pageOrder=[]){
 const result=Array.from(pageReferences).sort((a,b)=>a.fileIndex-b.fileIndex||a.page-b.page);
 const byKey=new Map(result.map((item,index)=>[item.key,{item,index}]));
 const seen=new Set();
 const selected=Array.from(pageOrder,key=>{if(seen.has(key))return null;seen.add(key);return byKey.get(key)}).filter(Boolean);
 const positions=selected.map(entry=>entry.index).sort((a,b)=>a-b);
 selected.forEach((entry,index)=>{result[positions[index]]=entry.item});
 return result;
}
export function shouldInsertAfterPage(sourceRect,targetRect,clientX,clientY){
 const sourceTop=sourceRect.top,sourceBottom=sourceRect.bottom;
 const sameRow=sourceBottom>targetRect.top&&sourceTop<targetRect.bottom;
 return sameRow
  ? clientX>targetRect.left+targetRect.width/2
  : clientY>targetRect.top+targetRect.height/2;
}
function checkAbort(signal){if(signal?.aborted)throw new DOMException("The operation was cancelled.","AbortError")}
export async function mergePdfFiles(files,{signal,pageOrder=[]}={}){
 const selected=validatePdfSelection(files);
 if(selected.some(file=>typeof file.arrayBuffer!=="function"))throw new TypeError("One or more selected files cannot be read by this browser.");
 const {PDFDocument}=await import("../vendor/pdf-lib.esm.min.js");
 const output=await PDFDocument.create(),sources=[];let pageCount=0;
 try{
  for(let fileIndex=0;fileIndex<selected.length;fileIndex++){
   checkAbort(signal);const file=selected[fileIndex];let source;
   try{source=await PDFDocument.load(await file.arrayBuffer(),{ignoreEncryption:false,updateMetadata:false})}
   catch(error){if(error?.name==="AbortError")throw error;if(error?.name==="PasswordException"||/password|encrypted/i.test(error?.message||""))throw new Error(file.name+" is password-protected. Remove its password and try again.");throw new Error(file.name+" could not be read. It may be damaged or unsupported.")}
   checkAbort(signal);
   pageCount+=source.getPageCount();if(pageCount>PDF_MERGER_LIMITS.maxPages)throw new RangeError("The combined PDF must contain no more than 500 pages.");sources.push(source);
  }
  const all=[];sources.forEach((source,fileIndex)=>{for(let page=1;page<=source.getPageCount();page++)all.push({key:fileIndex+":"+page,fileIndex,page})});
  const orderedPages=sortPageReferences(all,pageOrder);
  for(const item of orderedPages){checkAbort(signal);const copied=await output.copyPages(sources[item.fileIndex],[item.page-1]);checkAbort(signal);output.addPage(copied[0])}
  checkAbort(signal);const bytes=await output.save({useObjectStreams:true});checkAbort(signal);return new Blob([bytes],{type:"application/pdf"});
 }finally{sources.length=0}
}
function enablePointerPageReorder(handle,tile,host,onPageOrder){
 let active=false,pointerId=null;
 const finish=event=>{
  if(!active||event.pointerId!==pointerId)return;
  active=false;pointerId=null;tile.classList.remove("is-dragging");
  if(handle.hasPointerCapture?.(event.pointerId))handle.releasePointerCapture(event.pointerId);
  syncPdfPageMoveControls(host);
  onPageOrder?.(Array.from(host.children).map(el=>el.dataset.pageKey));
 };
 handle.addEventListener("pointerdown",event=>{
  if(event.pointerType==="mouse"&&event.button!==0)return;
  active=true;pointerId=event.pointerId;tile.classList.add("is-dragging");
  handle.setPointerCapture?.(pointerId);event.preventDefault();
 });
 handle.addEventListener("pointermove",event=>{
  if(!active||event.pointerId!==pointerId)return;
  const target=document.elementFromPoint(event.clientX,event.clientY)?.closest(".pdf-merge-page");
  if(!target||target===tile||target.parentElement!==host)return;
  const rect=target.getBoundingClientRect(),sourceRect=tile.getBoundingClientRect();
  const after=shouldInsertAfterPage(sourceRect,rect,event.clientX,event.clientY);
  host.insertBefore(tile,after?target.nextSibling:target);
 });
 handle.addEventListener("pointerup",finish);
 handle.addEventListener("pointercancel",finish);
 handle.addEventListener("lostpointercapture",event=>{if(active)finish(event)});
}
function syncPdfPageMoveControls(host){
 const tiles=Array.from(host.children);
 tiles.forEach((el,index)=>{
  const buttons=el.querySelectorAll(".pdf-merge-page-controls button");
  if(buttons.length===2){buttons[0].disabled=index===0;buttons[1].disabled=index===tiles.length-1}
 });
}
async function renderPdfPreviews(files,host,signal,onPageOrder){
 const {getDocument,GlobalWorkerOptions}=await import("../vendor/pdf.mjs");
 GlobalWorkerOptions.workerSrc=new URL("../vendor/pdf.worker.mjs",import.meta.url).href;
 const documents=[];
 const queue=[];
 const tiles=[];
 const renderTasks=new Set();
 const cancelRenders=()=>{for(const task of renderTasks)task.cancel?.()};
 signal.addEventListener("abort",cancelRenders);
 try{
  for(let fileIndex=0;fileIndex<files.length;fileIndex++){
   const file=files[fileIndex];checkAbort(signal);
   const doc=await loadPdfDocument(file,getDocument,signal,"This PDF preview could not be opened. It may be damaged or password-protected.");
   documents.push(doc);
   for(let page=1;page<=doc.numPages&&queue.length<PDF_MERGER_LIMITS.previewPages;page++)queue.push({doc,page,fileName:file.name,file,fileIndex});
   if(queue.length>=PDF_MERGER_LIMITS.previewPages)break;
  }
  let cursor=0;
  async function worker(){
   while(cursor<queue.length&&!signal.aborted){
    const itemIndex=cursor++;const item=queue[itemIndex];let page,renderTask;
    try{
     page=await item.doc.getPage(item.page);
     checkAbort(signal);
     const viewport=page.getViewport({scale:0.22});
     const canvas=document.createElement("canvas");canvas.width=Math.max(1,Math.ceil(viewport.width));canvas.height=Math.max(1,Math.ceil(viewport.height));
     const context=canvas.getContext("2d",{alpha:false});if(!context)continue;
     renderTask=page.render({canvasContext:context,viewport});
     renderTasks.add(renderTask);
     try{await renderTask.promise}finally{renderTasks.delete(renderTask)}
     if(signal.aborted)break;
     const tile=document.createElement("div");tile.className="pdf-merge-page";tile.dataset.pageKey=item.fileIndex+":"+item.page;
     const open=document.createElement("button");open.type="button";open.className="pdf-merge-open";open.setAttribute("aria-label","Open "+item.fileName+" page "+item.page+" zoomed");
     open.append(canvas);
     const label=document.createElement("span");label.textContent=item.fileName+" · Page "+item.page;open.append(label);
     open.addEventListener("click",()=>openMergePageZoom(item.file,item.page).catch(()=>{onPageOrder?.(null,"Could not open the zoomed page preview.")}));
     const controls=document.createElement("div");controls.className="pdf-merge-page-controls";
     const drag=document.createElement("button");drag.type="button";drag.className="pdf-merge-drag-handle";drag.textContent="↕ Drag";drag.setAttribute("aria-label","Drag to reorder "+item.fileName+" page "+item.page);drag.title="Drag to reorder page";
     enablePointerPageReorder(drag,tile,host,onPageOrder);

     const up=document.createElement("button");up.type="button";up.textContent="← Move";up.setAttribute("aria-label","Move "+item.fileName+" page "+item.page+" earlier");
     const down=document.createElement("button");down.type="button";down.textContent="Move →";down.setAttribute("aria-label","Move "+item.fileName+" page "+item.page+" later");
     const move=step=>{const siblings=Array.from(host.children),from=siblings.indexOf(tile),to=Math.max(0,Math.min(siblings.length-1,from+step));if(to===from)return;if(step<0)host.insertBefore(tile,siblings[to]);else host.insertBefore(tile,siblings[to]?.nextSibling||null);syncPdfPageMoveControls(host);onPageOrder?.(Array.from(host.children).map(el=>el.dataset.pageKey))};
     up.addEventListener("click",()=>move(-1));down.addEventListener("click",()=>move(1));controls.append(drag,up,down);tile.append(open,controls);tile.draggable=true;
     tile.addEventListener("dragstart",event=>{event.dataTransfer.effectAllowed="move";event.dataTransfer.setData("text/plain",tile.dataset.pageKey);tile.classList.add("is-dragging")});
     tile.addEventListener("dragend",()=>tile.classList.remove("is-dragging"));
     tile.addEventListener("dragover",event=>event.preventDefault());
     tile.addEventListener("drop",event=>{event.preventDefault();const from=event.dataTransfer.getData("text/plain"),to=tile.dataset.pageKey;if(!from||from===to)return;const source=Array.from(host.children).find(el=>el.dataset.pageKey===from);if(source){const rect=tile.getBoundingClientRect(),sourceRect=source.getBoundingClientRect();host.insertBefore(source,shouldInsertAfterPage(sourceRect,rect,event.clientX,event.clientY)?tile.nextSibling:tile);syncPdfPageMoveControls(host);onPageOrder?.(Array.from(host.children).map(el=>el.dataset.pageKey))}});
     tiles[itemIndex]=tile;
    }finally{page?.cleanup?.()}
   }
  }
  const workerResults=await Promise.allSettled(Array.from({length:Math.min(PDF_MERGER_LIMITS.previewWorkers,queue.length)},worker));
  const failedWorker=workerResults.find(result=>result.status==="rejected");
  if(failedWorker)throw failedWorker.reason;
  checkAbort(signal);
  for(const tile of tiles)if(tile)host.append(tile);
  syncPdfPageMoveControls(host);
  return queue.length;
 }finally{
  signal.removeEventListener("abort",cancelRenders);
  cancelRenders();
  await Promise.allSettled(documents.map(doc=>doc.destroy()));
 }
}
let activeMergeZoom=null;
async function openMergePageZoom(file,pageNumber){
 await activeMergeZoom?.();
 const {getDocument,GlobalWorkerOptions}=await import("../vendor/pdf.mjs");
 GlobalWorkerOptions.workerSrc=new URL("../vendor/pdf.worker.mjs",import.meta.url).href;
 const loadingTask=getDocument({data:await file.arrayBuffer()});
 let doc;
 try{doc=await loadingTask.promise}catch(error){try{await loadingTask.destroy()}catch{}throw new Error("This PDF page could not be opened for zoom preview.")}
 let zoom=1.35,renderTask=null,closed=false,disposePromise=null;
 const redrawQueue=createSerialTaskQueue();
 const returnFocus=document.activeElement;
 const overlay=document.createElement("div");overlay.className="split-pdf-zoom-overlay";overlay.setAttribute("role","dialog");overlay.setAttribute("aria-modal","true");overlay.setAttribute("aria-label","Zoomed PDF page "+pageNumber);
 const panel=document.createElement("div");panel.className="split-pdf-zoom-panel";
 const heading=document.createElement("strong");heading.textContent=file.name+" · Page "+pageNumber;
 const controls=document.createElement("div");controls.className="split-pdf-zoom-controls";
 const minus=document.createElement("button");minus.type="button";minus.textContent="−";minus.setAttribute("aria-label","Zoom out");
 const plus=document.createElement("button");plus.type="button";plus.textContent="+";plus.setAttribute("aria-label","Zoom in");
 const close=document.createElement("button");close.type="button";close.textContent="Close";close.setAttribute("aria-label","Close zoom view");
 const stage=document.createElement("div");stage.className="split-pdf-zoom-stage";
 const canvas=document.createElement("canvas");stage.append(canvas);
 controls.append(minus,plus,close);panel.append(heading,controls,stage);overlay.append(panel);document.body.append(overlay);
 function dispose(){
  if(disposePromise)return disposePromise;
  closed=true;
  const previous=renderTask;previous?.cancel?.();
  disposePromise=(async()=>{
   if(previous){try{await previous.promise}catch{}}
   await redrawQueue.drain();
   overlay.remove();returnFocus?.focus?.();if(activeMergeZoom===dispose)activeMergeZoom=null;
   await doc.destroy();
  })();
  return disposePromise;
 }
 activeMergeZoom=dispose;close.addEventListener("click",dispose);overlay.addEventListener("click",event=>{if(event.target===overlay)dispose()});
 function redraw(){
  return redrawQueue.run(async()=>{
   if(closed)return;
   let page=null,task=null;
   try{
    page=await doc.getPage(pageNumber);if(closed)return;
    const viewport=page.getViewport({scale:zoom});canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);
    const context=canvas.getContext("2d",{alpha:false});task=page.render({canvasContext:context,viewport});renderTask=task;
    await task.promise;
   }catch(error){if(error?.name!=="RenderingCancelledException"&&!closed)heading.textContent="Unable to display this page."}
   finally{page?.cleanup?.();if(renderTask===task)renderTask=null}
  });
 }
 minus.addEventListener("click",()=>{zoom=Math.max(.5,zoom-.25);redraw()});
 plus.addEventListener("click",()=>{zoom=Math.min(4,zoom+.25);redraw()});
 overlay.addEventListener("keydown",event=>{if(event.key==="Escape"){event.preventDefault();dispose();return}if(event.key==="Tab"){const focusable=[minus,plus,close],first=focusable[0],last=focusable.at(-1);if(event.shiftKey&&(document.activeElement===first||!overlay.contains(document.activeElement))){event.preventDefault();last.focus()}else if(!event.shiftKey&&(document.activeElement===last||!overlay.contains(document.activeElement))){event.preventDefault();first.focus()}}});
 await redraw();close.focus();
}
export function mountPdfMerger(container){
 const root=document.createElement("section");root.className="pdf-merger";
 const drop=document.createElement("label");drop.className="pdf-merge-drop";drop.tabIndex=0;
 const dropTitle=document.createElement("strong");dropTitle.textContent="Choose PDF files or drop them here";
 const dropHint=document.createElement("span");dropHint.textContent="Up to 30 files · 100 MB combined · 500 pages";
 const picker=document.createElement("input");picker.type="file";picker.accept="application/pdf,.pdf";picker.multiple=true;
 drop.append(dropTitle,dropHint,picker);
 const list=document.createElement("ol");list.className="pdf-merge-list";list.setAttribute("aria-label","PDF file order");
 const previewTitle=document.createElement("h2");previewTitle.className="pdf-merge-preview-title";previewTitle.textContent="Page preview · Drag pages to reorder · Click to zoom";
 const fileActions=document.createElement("div");fileActions.className="pdf-merge-file-actions";
 const sortFiles=document.createElement("button");sortFiles.type="button";sortFiles.className="secondary-button";sortFiles.textContent="Sort files A–Z";
 const clearFiles=document.createElement("button");clearFiles.type="button";clearFiles.className="secondary-button";clearFiles.textContent="Clear all";fileActions.append(sortFiles,clearFiles);
 const previews=document.createElement("div");previews.className="pdf-merge-previews";
 const actions=document.createElement("div");actions.className="pdf-merge-actions";
 const merge=document.createElement("button");merge.type="button";merge.className="primary-button";merge.textContent="Merge PDFs";merge.disabled=true;
 const download=document.createElement("button");download.type="button";download.className="secondary-button";download.textContent="Download merged PDF";download.disabled=true;
 const cancel=document.createElement("button");cancel.type="button";cancel.className="secondary-button";cancel.textContent="Cancel merge";cancel.hidden=true;
 const status=document.createElement("p");status.className="pdf-merge-status";status.setAttribute("role","status");
 const error=document.createElement("p");error.className="pdf-merge-error";error.setAttribute("role","alert");
 actions.append(merge,cancel,download);root.append(drop,fileActions,list,previewTitle,previews,actions,status,error);container.replaceChildren(root);
 let files=[],result=null,dragIndex=-1,controller=null,previewController=null,revision=0,pageOrder=[],processing=false,mergeTask=null;const previewTasks=new Set();
 function clearResult(){result=null;download.disabled=true}
 function drawList(){
  list.replaceChildren();
  files.forEach((file,index)=>{
   const item=document.createElement("li");item.className="pdf-merge-item";item.draggable=true;item.dataset.index=String(index);
   const grip=document.createElement("span");grip.className="pdf-merge-grip";grip.textContent="⠿";grip.setAttribute("aria-hidden","true");
   const name=document.createElement("strong");name.textContent=file.name;
   const size=document.createElement("small");size.textContent=formatBytes(file.size);
   const move=document.createElement("div");move.className="pdf-merge-move";
   const up=document.createElement("button");up.type="button";up.textContent="↑";up.disabled=index===0;up.setAttribute("aria-label","Move "+file.name+" up");
   const down=document.createElement("button");down.type="button";down.textContent="↓";down.disabled=index===files.length-1;down.setAttribute("aria-label","Move "+file.name+" down");
   const remove=document.createElement("button");remove.type="button";remove.textContent="Remove";remove.className="pdf-merge-remove";remove.setAttribute("aria-label","Remove "+file.name);
   up.addEventListener("click",()=>moveFile(index,index-1));down.addEventListener("click",()=>moveFile(index,index+1));remove.addEventListener("click",()=>removeFile(index));
   move.append(up,down,remove);item.append(grip,name,size,move);
   item.addEventListener("dragstart",event=>{dragIndex=index;event.dataTransfer.effectAllowed="move";event.dataTransfer.setData("text/plain",String(index));item.classList.add("is-dragging")});
   item.addEventListener("dragend",()=>{dragIndex=-1;item.classList.remove("is-dragging");list.querySelectorAll(".is-over").forEach(el=>el.classList.remove("is-over"))});
   item.addEventListener("dragover",event=>{event.preventDefault();item.classList.add("is-over")});
   item.addEventListener("dragleave",()=>item.classList.remove("is-over"));
   item.addEventListener("drop",event=>{event.preventDefault();const from=dragIndex>=0?dragIndex:Number(event.dataTransfer.getData("text/plain"));item.classList.remove("is-over");if(Number.isInteger(from))moveFile(from,index)});
   list.append(item);
  });
  merge.disabled=processing||files.length<2;
 }
 function moveFile(from,to){if(to<0||to>=files.length||from===to)return;controller?.abort();controller=null;cancel.hidden=true;files=reorderItems(files,from,to);pageOrder=[];clearResult();drawList();renderPreviews()}
 function renderPreviews(){
  const current=++revision;previewController?.abort();previewController=new AbortController();previews.replaceChildren();if(!files.length)return;
  status.textContent="Preparing page previews…";
  const task=renderPdfPreviews(files,previews,previewController.signal,(order,message)=>{if(message){status.textContent=message;return}revision++;controller?.abort();cancel.hidden=true;pageOrder=order;clearResult();merge.disabled=processing||files.length<2;status.textContent="Page order updated. Merge again to apply it."}).then(count=>{if(current===revision)status.textContent=count+" page preview"+(count===1?"":"s")+" ready"+(count===PDF_MERGER_LIMITS.previewPages?" · Preview capped at 100 pages; all pages will still be merged":"")}).catch(e=>{if(current===revision&&!previewController.signal.aborted){previews.replaceChildren();status.textContent="Page previews unavailable for one or more files. You can still merge them."}}).finally(()=>previewTasks.delete(task));previewTasks.add(task);return task;
 }
 async function acceptSelection(input){
  controller?.abort();previewController?.abort();const selection=++revision;pageOrder=[];clearResult();error.textContent="";status.textContent="Updating PDF selection…";
  await activeMergeZoom?.();
  if(selection!==revision)return;
  try{files=validatePdfSelection(input);picker.value="";drawList();renderPreviews();status.textContent=files.length+" PDF files selected."}
  catch(e){files=[];drawList();previews.replaceChildren();status.textContent="";error.textContent=e.message}
 }
 picker.addEventListener("change",()=>acceptSelection(picker.files));
 for(const type of ["dragenter","dragover"]){drop.addEventListener(type,event=>{event.preventDefault();drop.classList.add("is-over")})}
 for(const type of ["dragleave","drop"]){drop.addEventListener(type,event=>{event.preventDefault();drop.classList.remove("is-over")})}
 drop.addEventListener("drop",event=>acceptSelection(event.dataTransfer.files));
 drop.addEventListener("keydown",event=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();picker.click()}});
 cancel.addEventListener("click",()=>{revision++;controller?.abort();controller=null;cancel.hidden=true;merge.disabled=processing||files.length<2;status.textContent="Merge cancelled."});
 merge.addEventListener("click",()=>{
  if(processing||files.length<2)return;
  processing=true;controller?.abort();controller=new AbortController();const operation=revision;const selectedFiles=files.slice();const selectedOrder=pageOrder.slice();clearResult();merge.disabled=true;cancel.hidden=false;error.textContent="";status.textContent="Merging PDFs…";
  const task=(async()=>{
   try{const merged=await mergePdfFiles(selectedFiles,{signal:controller.signal,pageOrder:selectedOrder});if(operation!==revision)return;result=merged;status.textContent="Merged successfully · "+formatBytes(result.size);download.disabled=false}
   catch(e){if(operation===revision){if(e.name!=="AbortError")error.textContent=e.message;status.textContent=""}}
   finally{processing=false;if(operation===revision)cancel.hidden=true;merge.disabled=files.length<2}
  })();
  mergeTask=task;
  task.finally(()=>{if(mergeTask===task)mergeTask=null});
 });
 download.addEventListener("click",()=>{if(result)downloadBlob(result,"examgati-merged.pdf")});
 const cleanup=async()=>{revision++;controller?.abort();previewController?.abort();await activeMergeZoom?.();await Promise.allSettled([...previewTasks]);await mergeTask?.catch(()=>{});clearResult();files=[];pageOrder=[];previews.replaceChildren();list.replaceChildren()};
 return cleanup;
}
