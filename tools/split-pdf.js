import {downloadBlob} from "../core/download-manager.js";
import {validateFiles,formatBytes} from "../core/file-manager.js";
import {createStoredZip} from "./pdf-to-jpg.js";
import {loadPdfDocument} from "../core/pdf-loader.js";

export const SPLIT_PDF_LIMITS=Object.freeze({maxBytes:80*1024*1024,maxPages:100,maxOutputBytes:120*1024*1024,maxPreviewPixels:20_000_000,maxPreviewPagePixels:350_000});
export function parseSplitRanges(input,totalPages){
 if(!Number.isInteger(totalPages)||totalPages<1||totalPages>SPLIT_PDF_LIMITS.maxPages)throw new RangeError("PDF page count is outside the supported range.");
 const value=String(input??"").trim();
 if(!value)throw new Error("Enter page numbers or ranges, for example 1-3,5.");
 const ranges=[];
 for(const token of value.split(",")){
  const part=token.trim(),match=part.match(/^(\d+)(?:\s*-\s*(\d+))?$/);
  if(!match)throw new Error("Use page numbers and ranges separated by commas, such as 1-3,5.");
  const start=Number(match[1]),end=Number(match[2]||match[1]);
  if(start<1||end<start||end>totalPages)throw new RangeError("Page numbers must be between 1 and "+totalPages+".");
  if(ranges.some(range=>start<=range.end&&end>=range.start))throw new Error("Page ranges must not overlap.");
  ranges.push({start,end});
 }
 return ranges;
}
export function splitGroups(totalPages,mode,rangeText){
 if(mode==="pages")return Array.from({length:totalPages},(_,i)=>({start:i+1,end:i+1}));
 if(mode!=="ranges")throw new Error("Choose a valid split method.");
 return parseSplitRanges(rangeText,totalPages);
}
export function validateSplitPdf(files){return validateFiles(files,{accept:["application/pdf"],maxCount:1,maxBytes:SPLIT_PDF_LIMITS.maxBytes})[0]}
export function trackSplitOutputBytes(currentBytes,additionalBytes){if(!Number.isSafeInteger(currentBytes)||currentBytes<0||!Number.isSafeInteger(additionalBytes)||additionalBytes<0)throw new RangeError("Invalid split output size.");const total=currentBytes+additionalBytes;if(!Number.isSafeInteger(total)||total>SPLIT_PDF_LIMITS.maxOutputBytes)throw new RangeError("Split files exceed the 120 MB output limit.");return total}
export function calculateSplitPreviewDimensions(width,height,maxPixels=SPLIT_PDF_LIMITS.maxPreviewPagePixels){if(!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0||!Number.isSafeInteger(maxPixels)||maxPixels<1)throw new RangeError("Invalid PDF preview dimensions.");const scale=Math.min(.22,Math.sqrt(maxPixels/(width*height)));const pixelWidth=Math.max(1,Math.floor(width*scale)),pixelHeight=Math.max(1,Math.floor(height*scale)),pixels=pixelWidth*pixelHeight;if(!Number.isSafeInteger(pixels)||pixels>maxPixels)throw new RangeError("PDF preview exceeds its pixel limit.");return {scale,width:pixelWidth,height:pixelHeight,pixels}}
function checkAbort(signal){if(signal?.aborted)throw new DOMException("The operation was cancelled.","AbortError")}
export async function splitPdfFile(file,{mode="pages",ranges="",signal,onProgress}={}){
 validateSplitPdf([file]);
 const {PDFDocument}=await import("../vendor/pdf-lib.esm.min.js");
 checkAbort(signal);
 let source;
 try{const bytes=await file.arrayBuffer();checkAbort(signal);source=await PDFDocument.load(bytes,{ignoreEncryption:false,updateMetadata:false})}
 catch(error){if(error?.name==="AbortError")throw error;throw new Error("This PDF could not be opened. It may be damaged or password-protected.")}
 checkAbort(signal);
 const total=source.getPageCount();
 if(total<1||total>SPLIT_PDF_LIMITS.maxPages)throw new RangeError("Split PDF supports 1 to 100 pages.");
 const groups=splitGroups(total,mode,ranges);
 if(groups.length>100)throw new RangeError("The split would create too many files.");
 const entries=[];let outputBytes=0;
 for(let i=0;i<groups.length;i++){
  checkAbort(signal);
  const group=groups[i],doc=await PDFDocument.create();
  const indices=Array.from({length:group.end-group.start+1},(_,j)=>group.start-1+j);
  const pages=await doc.copyPages(source,indices);
  checkAbort(signal);
  pages.forEach(page=>doc.addPage(page));
  const saved=await doc.save({useObjectStreams:true});
  checkAbort(signal);
  outputBytes=trackSplitOutputBytes(outputBytes,saved.byteLength);
  entries.push({name:"pages-"+String(group.start).padStart(3,"0")+"-"+String(group.end).padStart(3,"0")+".pdf",data:saved});
  onProgress?.({current:i+1,total:groups.length});
 }
 checkAbort(signal);
 const blob=createStoredZip(entries);if(blob.size>SPLIT_PDF_LIMITS.maxOutputBytes)throw new RangeError("The ZIP archive exceeds the 120 MB output limit.");
 return {blob,count:entries.length,totalPages:total,outputBytes};
}
function syncSplitPageChecks(host,value,totalPages){
 let selected=new Set();
 try{for(const group of parseSplitRanges(value,totalPages))for(let n=group.start;n<=group.end;n++)selected.add(n)}catch{}
 host.querySelectorAll(".split-pdf-page-pick input").forEach((input,index)=>{input.checked=selected.has(index+1)});
}
async function renderSplitPagePreviews(file,host,signal){
 const {getDocument,GlobalWorkerOptions}=await import("../vendor/pdf.mjs");
 GlobalWorkerOptions.workerSrc=new URL("../vendor/pdf.worker.mjs",import.meta.url).href;
 const doc=await loadPdfDocument(file,getDocument,signal,"This PDF preview could not be opened. It may be damaged or password-protected.");
 let activeRender=null;
 const cancelRender=()=>activeRender?.cancel?.();
 signal.addEventListener("abort",cancelRender);
 try{
  let totalPreviewPixels=0,previewLimited=false;
  for(let number=1;number<=doc.numPages;number++){
   if(signal.aborted)throw new DOMException("Preview cancelled.","AbortError");
   const page=await doc.getPage(number);
   try{
    if(signal.aborted)throw new DOMException("Preview cancelled.","AbortError");
    const base=page.getViewport({scale:1}),dimensions=calculateSplitPreviewDimensions(base.width,base.height);
    const viewport=page.getViewport({scale:dimensions.scale});
    if(totalPreviewPixels+dimensions.pixels>SPLIT_PDF_LIMITS.maxPreviewPixels){previewLimited=true;break}totalPreviewPixels+=dimensions.pixels;
    const canvas=document.createElement("canvas");canvas.width=dimensions.width;canvas.height=dimensions.height;
    const context=canvas.getContext("2d",{alpha:false});
    if(context){
     activeRender=page.render({canvasContext:context,viewport});
     try{await activeRender.promise}finally{activeRender=null}
    }
    if(signal.aborted)throw new DOMException("Preview cancelled.","AbortError");
    const tile=document.createElement("div");tile.className="split-pdf-page";
    const zoom=document.createElement("button");zoom.type="button";zoom.className="split-pdf-page-zoom";zoom.setAttribute("aria-label","Open page "+number+" zoomed");
    const label=document.createElement("span");label.textContent="Page "+number;
    zoom.append(canvas,label);zoom.addEventListener("click",()=>openSplitPageZoom(doc,number).catch(()=>{status.textContent="Could not open the zoomed page preview."}));
    const pickLabel=document.createElement("label");pickLabel.className="split-pdf-page-pick";
    const pick=document.createElement("input");pick.type="checkbox";pick.setAttribute("aria-label","Select page "+number);
    const pickText=document.createElement("span");pickText.textContent="Select";
    pick.addEventListener("change",()=>{const values=new Set();try{for(const group of parseSplitRanges(range.value,doc.numPages))for(let n=group.start;n<=group.end;n++)values.add(n)}catch{}if(pick.checked)values.add(number);else values.delete(number);range.value=Array.from(values).sort((a,b)=>a-b).join(",");range.dispatchEvent(new Event("input",{bubbles:true}));syncSplitPageChecks(host,range.value,doc.numPages)});
    pickLabel.append(pick,pickText);tile.append(zoom,pickLabel);host.append(tile);
   }finally{page.cleanup?.()}
  }
  if(previewLimited){const message=document.createElement("p");message.className="split-pdf-note";message.textContent="Preview limited to protect browser memory. You can still split all pages by entering page ranges.";host.append(message)}
  return doc;
 }catch(error){
  activeRender?.cancel?.();
  await doc.destroy();
  throw error;
 }finally{
  signal.removeEventListener("abort",cancelRender);
 }
}
let activeSplitZoom=null;
async function openSplitPageZoom(doc,pageNumber){
 await activeSplitZoom?.();
 let zoom=1.35,renderTask=null,currentPage=null,closed=false,disposePromise=null;
 let redrawQueue=Promise.resolve();
 const returnFocus=document.activeElement;
 const overlay=document.createElement("div");overlay.className="split-pdf-zoom-overlay";overlay.setAttribute("role","dialog");overlay.setAttribute("aria-modal","true");overlay.setAttribute("aria-label","Zoomed PDF page "+pageNumber);
 const panel=document.createElement("div");panel.className="split-pdf-zoom-panel";
 const heading=document.createElement("strong");heading.textContent="Page "+pageNumber;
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
   try{await redrawQueue}catch{}
   currentPage?.cleanup?.();currentPage=null;renderTask=null;
   overlay.remove();returnFocus?.focus?.();if(activeSplitZoom===dispose)activeSplitZoom=null;
  })();
  return disposePromise;
 }
 activeSplitZoom=dispose;close.addEventListener("click",()=>{dispose()});overlay.addEventListener("click",event=>{if(event.target===overlay)dispose()});
 function redraw(){
  const task=redrawQueue.then(async()=>{
   if(closed)return;
   let page=null,render=null;
   try{
    page=await doc.getPage(pageNumber);
    if(closed)return;
    currentPage=page;const viewport=page.getViewport({scale:zoom});
    canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);
    const context=canvas.getContext("2d",{alpha:false});
    if(!context)throw new Error("Canvas is not available.");
    render=page.render({canvasContext:context,viewport});renderTask=render;
    await render.promise;
   }catch(error){
    if(error?.name!=="RenderingCancelledException"&&!closed)heading.textContent="Unable to display this page.";
   }finally{
    page?.cleanup?.();if(currentPage===page)currentPage=null;if(renderTask===render)renderTask=null;
   }
  });
  redrawQueue=task.catch(()=>{});
  return task;
 }
 minus.addEventListener("click",()=>{zoom=Math.max(.5,zoom-.25);redraw()});
 plus.addEventListener("click",()=>{zoom=Math.min(4,zoom+.25);redraw()});
 overlay.addEventListener("keydown",event=>{if(event.key==="Escape"){event.preventDefault();dispose();return}if(event.key==="Tab"){const focusable=[minus,plus,close],first=focusable[0],last=focusable.at(-1);if(event.shiftKey&&(document.activeElement===first||!overlay.contains(document.activeElement))){event.preventDefault();last.focus()}else if(!event.shiftKey&&(document.activeElement===last||!overlay.contains(document.activeElement))){event.preventDefault();first.focus()}}});
 redraw();close.focus();
}
export function mountSplitPdf(container){
 const root=document.createElement("section");root.className="split-pdf";
 const upload=document.createElement("label");upload.className="split-pdf-upload";
 const title=document.createElement("strong");title.textContent="Choose a PDF file";
 const hint=document.createElement("span");hint.textContent="Maximum 80 MB · Up to 100 pages";
 const picker=document.createElement("input");picker.type="file";picker.accept="application/pdf,.pdf";upload.append(title,hint,picker);
 const modeLabel=document.createElement("label");modeLabel.className="split-pdf-field";modeLabel.textContent="Split method";
 const mode=document.createElement("select");
 for(const [value,labelText] of [["pages","Every page as a separate PDF"],["ranges","Extract selected page ranges"]]){const option=document.createElement("option");option.value=value;option.textContent=labelText;mode.append(option)}
 modeLabel.append(mode);
 const rangeLabel=document.createElement("label");rangeLabel.className="split-pdf-field";rangeLabel.textContent="Page ranges";
 const range=document.createElement("input");range.type="text";range.placeholder="Example: 1-3,5,8-10";range.value="1-3";rangeLabel.append(range);
 const previewTitle=document.createElement("h2");previewTitle.className="split-pdf-preview-title";previewTitle.textContent="Page preview · Tap a page to zoom and read";
 const previews=document.createElement("div");previews.className="split-pdf-previews";
 const note=document.createElement("p");note.className="split-pdf-note";note.textContent="Each output is a separate PDF. All split PDFs are packed into one ZIP file. Files are processed locally in your browser.";
 const run=document.createElement("button");run.type="button";run.className="primary-button";run.textContent="Split PDF";run.disabled=true;
 const cancel=document.createElement("button");cancel.type="button";cancel.className="secondary-button";cancel.textContent="Cancel";cancel.hidden=true;
 const download=document.createElement("button");download.type="button";download.className="secondary-button";download.textContent="Download split PDFs (ZIP)";download.disabled=true;
 const status=document.createElement("p");status.className="split-pdf-status";status.setAttribute("role","status");
 const error=document.createElement("p");error.className="split-pdf-error";error.setAttribute("role","alert");
 root.append(upload,previewTitle,previews,modeLabel,rangeLabel,note,run,cancel,download,status,error);container.replaceChildren(root);
 let file=null,result=null,controller=null,previewController=null,previewDoc=null,selectionVersion=0,operationVersion=0,processing=false;
 const invalidate=()=>{operationVersion++;controller?.abort();controller=null;result=null;download.disabled=true;cancel.hidden=true;run.disabled=processing||!file};
 const updateMode=()=>{
  const rangeMode=mode.value==="ranges";rangeLabel.hidden=!rangeMode;invalidate();
  previews.querySelectorAll(".split-pdf-page-pick").forEach(label=>{label.hidden=!rangeMode});
  if(rangeMode&&previewDoc)syncSplitPageChecks(previews,range.value,previewDoc.numPages);
 };
 mode.addEventListener("change",updateMode);updateMode();
 picker.addEventListener("change",async()=>{
  const selection=++selectionVersion;picker.value="";invalidate();error.textContent="";previewController?.abort();await activeSplitZoom?.();
  if(selection!==selectionVersion)return;
  const oldPreview=previewDoc;previewDoc=null;await oldPreview?.destroy?.();
  if(selection!==selectionVersion)return;
  previews.replaceChildren();file=null;run.disabled=true;
  try{
   const selectedFile=picker.files?.length?validateSplitPdf(picker.files):null;
   if(selection!==selectionVersion)return;
   file=selectedFile;title.textContent=file?file.name:"Choose a PDF file";hint.textContent=file?formatBytes(file.size)+" selected":"Maximum 80 MB · Up to 100 pages";run.disabled=processing||!file;status.textContent="";
   if(file){
    const previewAbort=new AbortController();previewController=previewAbort;status.textContent="Loading page previews…";
    const loadedPreview=await renderSplitPagePreviews(file,previews,previewAbort.signal);
    if(selection!==selectionVersion||previewAbort.signal.aborted){await loadedPreview?.destroy?.();return}
    previewDoc=loadedPreview;updateMode();status.textContent=previewDoc.numPages+" pages ready. Tap a page to zoom and read."
   }
  }catch(e){if(selection===selectionVersion){if(e.name!=="AbortError")error.textContent=e.message;status.textContent="";file=null;title.textContent="Choose a PDF file";hint.textContent="Maximum 80 MB · Up to 100 pages";run.disabled=true}}
 });
 range.addEventListener("input",()=>{invalidate();if(previewDoc)syncSplitPageChecks(previews,range.value,previewDoc.numPages)});
 cancel.addEventListener("click",()=>{operationVersion++;controller?.abort();controller=null;cancel.hidden=true;run.disabled=processing||!file;status.textContent="Cancelled."});
 run.addEventListener("click",async()=>{
  if(!file||processing)return;processing=true;run.disabled=true;controller?.abort();controller=new AbortController();const operation=++operationVersion;const selectedFile=file,selectedMode=mode.value,selectedRanges=range.value;result=null;download.disabled=true;error.textContent="";run.disabled=true;cancel.hidden=false;
  try{const splitResult=await splitPdfFile(selectedFile,{mode:selectedMode,ranges:selectedRanges,signal:controller.signal,onProgress:({current,total})=>{if(operation===operationVersion)status.textContent="Creating PDF "+current+" of "+total+"…"}});if(operation!==operationVersion)return;result=splitResult;status.textContent=result.count+" PDF file"+(result.count===1?"":"s")+" ready · "+formatBytes(result.blob.size)+" ZIP.";download.disabled=false}
  catch(e){if(operation===operationVersion){if(e.name!=="AbortError")error.textContent=e.message;status.textContent=""}}
  finally{processing=false;if(operation===operationVersion)cancel.hidden=true;run.disabled=processing||!file}
 });
 download.addEventListener("click",()=>{if(result)downloadBlob(result.blob,"examgati-split-pdfs.zip")});
 return async()=>{selectionVersion++;operationVersion++;controller?.abort();previewController?.abort();await activeSplitZoom?.();const oldPreview=previewDoc;previewDoc=null;await oldPreview?.destroy?.();invalidate();file=null};
}
