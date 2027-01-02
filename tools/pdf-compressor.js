import {downloadBlob} from "../core/download-manager.js";
import {validateFiles,formatBytes} from "../core/file-manager.js";
import {loadPdfDocument} from "../core/pdf-loader.js";

export const PDF_COMPRESSOR_LIMITS=Object.freeze({maxBytes:80*1024*1024,maxPages:100,maxPagePixels:9_000_000,maxTotalPixels:80_000_000,maxOutputBytes:120*1024*1024});
export function validatePdfForCompression(files){return validateFiles(files,{accept:["application/pdf"],maxCount:1,maxBytes:PDF_COMPRESSOR_LIMITS.maxBytes})[0]}
export function getCompressionSummary(originalBytes,compressedBytes){
 if(!Number.isFinite(originalBytes)||originalBytes<=0||!Number.isFinite(compressedBytes)||compressedBytes<0)throw new RangeError("Invalid PDF sizes.");
 const savedBytes=originalBytes-compressedBytes;
 return Object.freeze({originalBytes,compressedBytes,savedBytes,smaller:savedBytes>0,percent:Math.round((savedBytes/originalBytes)*100)});
}
export function calculateRenderScale(width,height,maxPixels=PDF_COMPRESSOR_LIMITS.maxPagePixels){
 if(!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0||!Number.isFinite(maxPixels)||maxPixels<1)throw new RangeError("Invalid PDF page dimensions or pixel limit.");
 const initial=Math.min(2,Math.sqrt(maxPixels/(width*height)));
 if(Math.ceil(width*initial)*Math.ceil(height*initial)<=maxPixels)return initial;
 let low=0,high=initial;
 for(let i=0;i<60;i++){const mid=(low+high)/2;if(Math.ceil(width*mid)*Math.ceil(height*mid)<=maxPixels)low=mid;else high=mid}
 return low;
}
function checkAbort(signal){if(signal?.aborted)throw new DOMException("The operation was cancelled.","AbortError")}
export async function compressPdfFile(file,{quality=0.62,signal,onProgress}={}){
 if(!file||!Number.isFinite(file.size)||file.size>PDF_COMPRESSOR_LIMITS.maxBytes)throw new RangeError("Choose one PDF up to 80 MB.");
 if(!Number.isFinite(quality)||quality<0.25||quality>0.9)throw new RangeError("Choose a compression quality between 25% and 90%.");
 const [{PDFDocument},{getDocument,GlobalWorkerOptions}]=await Promise.all([import("../vendor/pdf-lib.esm.min.js"),import("../vendor/pdf.mjs")]);
 GlobalWorkerOptions.workerSrc=new URL("../vendor/pdf.worker.mjs",import.meta.url).href;
 checkAbort(signal);
 const source=await loadPdfDocument(file,getDocument,signal);
 const pageCount=source.numPages;
 if(!Number.isInteger(pageCount)||pageCount<1){await source.destroy();throw new Error("This PDF does not contain any readable pages.")}
 if(pageCount>PDF_COMPRESSOR_LIMITS.maxPages){await source.destroy();throw new RangeError("This PDF has more than 100 pages.")}
 let output,totalPixels=0,totalEncodedBytes=0;
 try{
  output=await PDFDocument.create();
  for(let index=1;index<=pageCount;index++){
   checkAbort(signal);
   const page=await source.getPage(index);let canvas,renderTask;
   const cancelRender=()=>renderTask?.cancel?.();
   signal?.addEventListener("abort",cancelRender,{once:true});
   try{
    checkAbort(signal);
    const base=page.getViewport({scale:1});
    const scale=calculateRenderScale(base.width,base.height);
    const viewport=page.getViewport({scale});
    const pixels=Math.ceil(viewport.width)*Math.ceil(viewport.height);
    totalPixels+=pixels;
    if(totalPixels>PDF_COMPRESSOR_LIMITS.maxTotalPixels)throw new RangeError("The PDF is too large to process safely in one run. Try a smaller PDF.");
    canvas=document.createElement("canvas");
    canvas.width=Math.max(1,Math.ceil(viewport.width));canvas.height=Math.max(1,Math.ceil(viewport.height));
    const context=canvas.getContext("2d",{alpha:false});
    if(!context)throw new Error("Your browser could not create a PDF page canvas.");
    context.fillStyle="#ffffff";context.fillRect(0,0,canvas.width,canvas.height);
    renderTask=page.render({canvasContext:context,viewport,background:"rgb(255,255,255)"});await renderTask.promise;
    checkAbort(signal);
    const data=await new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error("Could not encode PDF page.")),"image/jpeg",quality));
    checkAbort(signal);
    const bytes=new Uint8Array(await data.arrayBuffer());
    checkAbort(signal);
    totalEncodedBytes+=bytes.byteLength;
    if(totalEncodedBytes>PDF_COMPRESSOR_LIMITS.maxOutputBytes)throw new RangeError("The compressed page images exceeded the 120 MB safety limit. Try lower image quality or a smaller PDF.");
    const image=await output.embedJpg(bytes);
    const size=page.getViewport({scale:1});
    const outPage=output.addPage([size.width,size.height]);
    outPage.drawImage(image,{x:0,y:0,width:size.width,height:size.height});
    onProgress?.({current:index,total:pageCount});
   }finally{
    signal?.removeEventListener("abort",cancelRender);renderTask?.cancel?.();
    if(canvas){canvas.width=1;canvas.height=1}page.cleanup();
   }
  }
  checkAbort(signal);
  const saved=await output.save({useObjectStreams:true});
  checkAbort(signal);
  if(saved.byteLength>PDF_COMPRESSOR_LIMITS.maxOutputBytes)throw new RangeError("The compressed PDF exceeded the 120 MB safety limit.");
  return new Blob([saved],{type:"application/pdf"});
 }finally{await source.destroy()}
}
export function mountPdfCompressor(container){
 const root=document.createElement("section");root.className="pdf-compressor";
 const upload=document.createElement("label");upload.className="pdf-compress-upload";
 const title=document.createElement("strong");title.textContent="Choose a PDF file";
 const hint=document.createElement("span");hint.textContent="Maximum 80 MB · Up to 100 pages";
 const picker=document.createElement("input");picker.type="file";picker.accept="application/pdf,.pdf";
 upload.append(title,hint,picker);
 const controls=document.createElement("div");controls.className="pdf-compress-controls";
 const label=document.createElement("label");label.className="pdf-compress-quality";label.textContent="Image quality";
 const range=document.createElement("input");range.type="range";range.min="25";range.max="90";range.step="5";range.value="60";
 const value=document.createElement("output");value.textContent="60%";
 label.append(range,value);controls.append(label);
 const note=document.createElement("p");note.className="pdf-compress-note";note.textContent="Compression converts pages into images. Text will no longer be selectable or searchable. Results depend on the original PDF.";
 const run=document.createElement("button");run.type="button";run.className="primary-button";run.textContent="Compress PDF";run.disabled=true;
 const cancel=document.createElement("button");cancel.type="button";cancel.className="secondary-button";cancel.textContent="Cancel";cancel.hidden=true;
 const download=document.createElement("button");download.type="button";download.className="secondary-button";download.textContent="Download compressed PDF";download.disabled=true;
 const status=document.createElement("p");status.className="pdf-compress-status";status.setAttribute("role","status");
 const error=document.createElement("p");error.className="pdf-compress-error";error.setAttribute("role","alert");
 root.append(upload,controls,note,run,cancel,download,status,error);container.replaceChildren(root);
 let file=null,result=null,controller=null,revision=0,processing=false;
 function invalidate(){revision++;controller?.abort();controller=null;result=null;download.disabled=true;cancel.hidden=true;run.disabled=processing||!file}
 picker.addEventListener("change",()=>{
  invalidate();error.textContent="";
  try{file=picker.files?.length?validatePdfForCompression(picker.files):null;picker.value="";title.textContent=file?file.name:"Choose a PDF file";hint.textContent=file?formatBytes(file.size)+" selected":"Maximum 80 MB · Up to 100 pages";run.disabled=processing||!file;status.textContent=""}
  catch(e){file=null;run.disabled=true;title.textContent="Choose a PDF file";hint.textContent="Maximum 80 MB · Up to 100 pages";status.textContent="";error.textContent=e.message}
 });
 range.addEventListener("input",()=>{value.textContent=range.value+"%";invalidate();error.textContent="";status.textContent=file?"Settings changed. Compress the PDF again.":""});
 cancel.addEventListener("click",()=>{revision++;controller?.abort();controller=null;cancel.hidden=true;run.disabled=processing||!file;status.textContent="Cancelled."});
 run.addEventListener("click",async()=>{
  if(!file||processing)return;processing=true;controller?.abort();controller=new AbortController();const operation=++revision;const selectedFile=file;const selectedQuality=Number(range.value)/100;result=null;download.disabled=true;error.textContent="";run.disabled=true;cancel.hidden=false;
  try{const compressed=await compressPdfFile(selectedFile,{quality:selectedQuality,signal:controller.signal,onProgress:({current,total})=>{if(operation===revision)status.textContent="Processing page "+current+" of "+total+"…"}});if(operation!==revision)return;result=compressed;const summary=getCompressionSummary(selectedFile.size,result.size);status.textContent=summary.smaller?"Reduced from "+formatBytes(summary.originalBytes)+" to "+formatBytes(summary.compressedBytes)+" ("+summary.percent+"% smaller).":"The result is "+formatBytes(summary.compressedBytes)+", not smaller than the original. Original is recommended.";download.disabled=!summary.smaller;if(!summary.smaller)result=null}
  catch(e){if(operation===revision){if(e.name!=="AbortError")error.textContent=e.message;status.textContent=""}}
  finally{processing=false;cancel.hidden=true;run.disabled=!file}
 });
 download.addEventListener("click",()=>{if(result)downloadBlob(result,"examgati-compressed.pdf")});
 return()=>{revision++;controller?.abort();invalidate();file=null};
}
