import {downloadBlob} from "../core/download-manager.js";
import {validateFiles,formatBytes} from "../core/file-manager.js";
import {loadPdfDocument} from "../core/pdf-loader.js";

export const PDF_TO_JPG_LIMITS=Object.freeze({maxBytes:50*1024*1024,maxPages:100,maxPagePixels:16_000_000,maxTotalPixels:80_000_000,maxOutputBytes:120*1024*1024});
export function parsePageSelection(input,totalPages){
 if(!Number.isInteger(totalPages)||totalPages<1||totalPages>PDF_TO_JPG_LIMITS.maxPages)throw new RangeError("PDF page count is outside the supported range.");
 const value=String(input??"").trim();
 if(!value)throw new Error("Enter page numbers or ranges, for example 1-3,5.");
 const selected=new Set();
 for(const token of value.split(",")){
  const part=token.trim();if(!part)throw new Error("Check the page selection format.");
  const match=part.match(/^(\d+)(?:\s*-\s*(\d+))?$/);
  if(!match)throw new Error("Use page numbers and ranges separated by commas, such as 1-3,5.");
  const start=Number(match[1]),end=Number(match[2]||match[1]);
  if(start<1||end<start||end>totalPages)throw new RangeError("Page numbers must be between 1 and "+totalPages+".");
  for(let n=start;n<=end;n++)selected.add(n);
  if(selected.size>totalPages)throw new RangeError("Too many pages selected.");
 }
 return [...selected].sort((a,b)=>a-b);
}
export function calculateJpgScale(width,height,maxPixels=PDF_TO_JPG_LIMITS.maxPagePixels){
 if(!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0||!Number.isFinite(width*height)||!Number.isFinite(maxPixels)||!Number.isSafeInteger(maxPixels)||maxPixels<1)throw new RangeError("Invalid PDF page dimensions or pixel limit.");
 const initial=Math.min(2,Math.sqrt(maxPixels/(width*height)));
 if(Math.ceil(width*initial)*Math.ceil(height*initial)<=maxPixels)return initial;
 let low=0,high=initial;
 for(let i=0;i<60;i++){const mid=(low+high)/2;if(Math.ceil(width*mid)*Math.ceil(height*mid)<=maxPixels)low=mid;else high=mid}
 return low;
}
export function calculateJpgDimensions(width,height,maxPixels=PDF_TO_JPG_LIMITS.maxPagePixels){const scale=calculateJpgScale(width,height,maxPixels),pixelWidth=Math.max(1,Math.ceil(width*scale)),pixelHeight=Math.max(1,Math.ceil(height*scale)),pixels=pixelWidth*pixelHeight;if(!Number.isSafeInteger(pixels)||pixels>maxPixels)throw new RangeError("PDF page exceeds the safe image pixel limit.");return {scale,width:pixelWidth,height:pixelHeight,pixels}}
export function trackJpgOutputBytes(currentBytes,additionalBytes){if(!Number.isSafeInteger(currentBytes)||currentBytes<0||!Number.isSafeInteger(additionalBytes)||additionalBytes<0)throw new RangeError("Invalid JPG output size.");const total=currentBytes+additionalBytes;if(!Number.isSafeInteger(total)||total>PDF_TO_JPG_LIMITS.maxOutputBytes)throw new RangeError("The images exceed the 120 MB output limit. Select fewer pages or lower JPG quality.");return total}
export function crc32(bytes){
 let crc=0xffffffff;
 for(const byte of bytes){crc^=byte;for(let bit=0;bit<8;bit++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}
 return (crc^0xffffffff)>>>0;
}
export function createStoredZip(entries){
 if(!Array.isArray(entries)||entries.length<1||entries.length>0xffff)throw new RangeError("ZIP must contain between 1 and 65,535 files.");
 const encoder=new TextEncoder(),parts=[],central=[];
 let offset=0;
 for(const entry of entries){
  if(!entry||typeof entry.name!=="string"||!entry.name.trim())throw new TypeError("ZIP file names must be non-empty strings.");
  const name=encoder.encode(entry.name),data=entry.data instanceof Uint8Array?entry.data:new Uint8Array(entry.data);
  if(name.length>0xffff||data.byteLength>PDF_TO_JPG_LIMITS.maxOutputBytes)throw new RangeError("ZIP entry exceeds the supported size.");
  const crc=crc32(data),local=new Uint8Array(30+name.length),view=new DataView(local.buffer);
  view.setUint32(0,0x04034b50,true);view.setUint16(4,20,true);view.setUint16(6,0x0800,true);view.setUint16(8,0,true);
  view.setUint32(14,crc,true);view.setUint32(18,data.length,true);view.setUint32(22,data.length,true);view.setUint16(26,name.length,true);local.set(name,30);
  if(offset+local.length+data.length>0xffffffff)throw new RangeError("ZIP archive exceeds the supported ZIP32 size.");
  parts.push(local,data);
  const record=new Uint8Array(46+name.length),cv=new DataView(record.buffer);
  cv.setUint32(0,0x02014b50,true);cv.setUint16(4,20,true);cv.setUint16(6,20,true);cv.setUint16(8,0x0800,true);cv.setUint16(10,0,true);
  cv.setUint32(16,crc,true);cv.setUint32(20,data.length,true);cv.setUint32(24,data.length,true);cv.setUint16(28,name.length,true);cv.setUint32(42,offset,true);record.set(name,46);
  central.push(record);offset+=local.length+data.length;
 }
 const centralSize=central.reduce((sum,item)=>sum+item.length,0);
 const end=new Uint8Array(22),ev=new DataView(end.buffer);
 ev.setUint32(0,0x06054b50,true);ev.setUint16(8,entries.length,true);ev.setUint16(10,entries.length,true);ev.setUint32(12,centralSize,true);ev.setUint32(16,offset,true);
 return new Blob([...parts,...central,end],{type:"application/zip"});
}
export function validatePdfForJpg(files){return validateFiles(files,{accept:["application/pdf"],maxCount:1,maxBytes:PDF_TO_JPG_LIMITS.maxBytes})[0]}
function checkAbort(signal){if(signal?.aborted)throw new DOMException("The operation was cancelled.","AbortError")}
export async function convertPdfToJpg(file,{pages="all",quality=0.9,signal,onProgress}={}){
 validatePdfForJpg([file]);
 if(!Number.isFinite(quality)||quality<0.5||quality>1)throw new RangeError("JPG quality must be between 50% and 100%.");
 const {getDocument,GlobalWorkerOptions}=await import("../vendor/pdf.mjs");
 GlobalWorkerOptions.workerSrc=new URL("../vendor/pdf.worker.mjs",import.meta.url).href;
 checkAbort(signal);
 const doc=await loadPdfDocument(file,getDocument,signal);
 const count=doc.numPages;
 if(!Number.isInteger(count)||count<1){await doc.destroy();throw new Error("This PDF does not contain any readable pages.")}
 if(count>PDF_TO_JPG_LIMITS.maxPages){await doc.destroy();throw new RangeError("This PDF has more than 100 pages.")}
 const entries=[];let totalPixels=0,totalBytes=0;
 try{
  const selected=pages==="all"?Array.from({length:count},(_,i)=>i+1):parsePageSelection(pages,count);
  for(let i=0;i<selected.length;i++){
   checkAbort(signal);
   const page=await doc.getPage(selected[i]);let canvas,renderTask;
   const cancelRender=()=>renderTask?.cancel?.();
   signal?.addEventListener("abort",cancelRender,{once:true});
   try{
    checkAbort(signal);
    const base=page.getViewport({scale:1}),dimensions=calculateJpgDimensions(base.width,base.height),viewport=page.getViewport({scale:dimensions.scale});
    const {width,height,pixels}=dimensions;
    totalPixels+=pixels;if(totalPixels>PDF_TO_JPG_LIMITS.maxTotalPixels)throw new RangeError("Selected pages exceed the 80 megapixel processing limit. Select fewer pages.");
    canvas=document.createElement("canvas");canvas.width=width;canvas.height=height;
    const context=canvas.getContext("2d",{alpha:false});if(!context)throw new Error("Your browser could not create an image canvas.");
    context.fillStyle="#fff";context.fillRect(0,0,width,height);
    renderTask=page.render({canvasContext:context,viewport,background:"rgb(255,255,255)"});await renderTask.promise;checkAbort(signal);
    const blob=await new Promise((resolve,reject)=>canvas.toBlob(value=>value?resolve(value):reject(new Error("Could not encode page "+selected[i]+".")),"image/jpeg",quality));
    checkAbort(signal);
    const data=new Uint8Array(await blob.arrayBuffer());checkAbort(signal);totalBytes=trackJpgOutputBytes(totalBytes,data.byteLength);
    entries.push({name:"page-"+String(selected[i]).padStart(3,"0")+".jpg",data});
    onProgress?.({current:i+1,total:selected.length});
   }finally{signal?.removeEventListener("abort",cancelRender);renderTask?.cancel?.();if(canvas){canvas.width=1;canvas.height=1}page.cleanup()}
  }
  checkAbort(signal);
  const blob=createStoredZip(entries);if(blob.size>PDF_TO_JPG_LIMITS.maxOutputBytes)throw new RangeError("The ZIP archive exceeds the 120 MB output limit.");
  return {blob,count:entries.length,totalBytes};
 }finally{await doc.destroy()}
}
export function mountPdfToJpg(container){
 const root=document.createElement("section");root.className="pdf-to-jpg";
 const upload=document.createElement("label");upload.className="pdf-jpg-upload";
 const title=document.createElement("strong");title.textContent="Choose a PDF file";
 const hint=document.createElement("span");hint.textContent="Maximum 50 MB · Up to 100 pages";
 const picker=document.createElement("input");picker.type="file";picker.accept="application/pdf,.pdf";upload.append(title,hint,picker);
 const pageLabel=document.createElement("label");pageLabel.className="pdf-jpg-field";pageLabel.textContent="Pages to convert";
 const pageInput=document.createElement("input");pageInput.type="text";pageInput.placeholder="All pages, or e.g. 1-3,5";pageInput.value="all";pageLabel.append(pageInput);
 const qualityLabel=document.createElement("label");qualityLabel.className="pdf-jpg-field";qualityLabel.textContent="JPG quality";
 const quality=document.createElement("input");quality.type="range";quality.min="50";quality.max="100";quality.step="5";quality.value="90";
 const qualityValue=document.createElement("output");qualityValue.textContent="90%";qualityLabel.append(quality,qualityValue);
 const note=document.createElement("p");note.className="pdf-jpg-note";note.textContent="Selected pages are exported as JPG images inside one ZIP file. PDF pages are rendered locally in your browser.";
 const run=document.createElement("button");run.type="button";run.className="primary-button";run.textContent="Convert to JPG";run.disabled=true;
 const cancel=document.createElement("button");cancel.type="button";cancel.className="secondary-button";cancel.textContent="Cancel";cancel.hidden=true;
 const download=document.createElement("button");download.type="button";download.className="secondary-button";download.textContent="Download JPG images (ZIP)";download.disabled=true;
 const status=document.createElement("p");status.className="pdf-jpg-status";status.setAttribute("role","status");
 const error=document.createElement("p");error.className="pdf-jpg-error";error.setAttribute("role","alert");
 root.append(upload,pageLabel,qualityLabel,note,run,cancel,download,status,error);container.replaceChildren(root);
 let file=null,result=null,controller=null,revision=0,processing=false;
 const invalidate=()=>{revision++;controller?.abort();controller=null;result=null;download.disabled=true;cancel.hidden=true;run.disabled=processing||!file};
 picker.addEventListener("change",()=>{invalidate();error.textContent="";try{file=picker.files?.length?validatePdfForJpg(picker.files):null;picker.value="";title.textContent=file?file.name:"Choose a PDF file";hint.textContent=file?formatBytes(file.size)+" selected":"Maximum 50 MB · Up to 100 pages";run.disabled=processing||!file;status.textContent=""}catch(e){file=null;run.disabled=true;title.textContent="Choose a PDF file";hint.textContent="Maximum 50 MB · Up to 100 pages";status.textContent="";error.textContent=e.message}});
 quality.addEventListener("input",()=>{qualityValue.textContent=quality.value+"%";invalidate();error.textContent="";status.textContent=file?"Settings changed. Convert the PDF again.":""});
 pageInput.addEventListener("input",()=>{invalidate();error.textContent="";status.textContent=file?"Page selection changed. Convert the PDF again.":""});
 cancel.addEventListener("click",()=>{revision++;controller?.abort();controller=null;cancel.hidden=true;run.disabled=processing||!file;status.textContent="Cancelled."});
 run.addEventListener("click",async()=>{
  if(!file||processing)return;processing=true;controller?.abort();controller=new AbortController();const operation=++revision;const selectedFile=file;const selection=pageInput.value.trim().toLowerCase()==="all"?"all":pageInput.value;const selectedQuality=Number(quality.value)/100;result=null;download.disabled=true;error.textContent="";run.disabled=true;cancel.hidden=false;
  try{const converted=await convertPdfToJpg(selectedFile,{pages:selection,quality:selectedQuality,signal:controller.signal,onProgress:({current,total})=>{if(operation===revision)status.textContent="Converting page "+current+" of "+total+"…"}});if(operation!==revision)return;result=converted;status.textContent=result.count+" page"+(result.count===1?"":"s")+" converted · "+formatBytes(result.blob.size)+" ZIP ready.";download.disabled=false}
  catch(e){if(operation===revision){if(e.name!=="AbortError")error.textContent=e.message;status.textContent=""}}
  finally{processing=false;if(operation===revision)cancel.hidden=true;run.disabled=processing||!file}
 });
 download.addEventListener("click",()=>{if(result)downloadBlob(result.blob,"examgati-jpg-pages.zip")});
 return()=>{revision++;controller?.abort();invalidate();file=null};
}
