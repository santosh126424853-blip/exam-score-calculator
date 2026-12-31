import {downloadBlob} from "../core/download-manager.js";
import {validateFiles,formatBytes} from "../core/file-manager.js";
import {createStoredZip} from "./pdf-to-jpg.js";

export const SPLIT_PDF_LIMITS=Object.freeze({maxBytes:80*1024*1024,maxPages:100,maxOutputBytes:120*1024*1024});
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
export function validateSplitPdf(files){return validateFiles(files,{accept:["application/pdf",".pdf"],maxCount:1,maxBytes:SPLIT_PDF_LIMITS.maxBytes})[0]}
function checkAbort(signal){if(signal?.aborted)throw new DOMException("The operation was cancelled.","AbortError")}
export async function splitPdfFile(file,{mode="pages",ranges="",signal,onProgress}={}){
 if(!file||!Number.isFinite(file.size)||file.size>SPLIT_PDF_LIMITS.maxBytes)throw new RangeError("Choose one PDF up to 80 MB.");
 const {PDFDocument}=await import("../vendor/pdf-lib.esm.min.js");
 checkAbort(signal);
 let source;
 try{source=await PDFDocument.load(await file.arrayBuffer(),{ignoreEncryption:false,updateMetadata:false})}
 catch{throw new Error("This PDF could not be opened. It may be damaged or password-protected.")}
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
  pages.forEach(page=>doc.addPage(page));
  const saved=await doc.save({useObjectStreams:true});
  outputBytes+=saved.byteLength;
  if(outputBytes>SPLIT_PDF_LIMITS.maxOutputBytes)throw new RangeError("Split files exceed the 120 MB output limit.");
  entries.push({name:"pages-"+String(group.start).padStart(3,"0")+"-"+String(group.end).padStart(3,"0")+".pdf",data:saved});
  onProgress?.({current:i+1,total:groups.length});
 }
 checkAbort(signal);
 return {blob:createStoredZip(entries),count:entries.length,totalPages:total,outputBytes};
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
 const note=document.createElement("p");note.className="split-pdf-note";note.textContent="Each output is a separate PDF. All split PDFs are packed into one ZIP file. Files are processed locally in your browser.";
 const run=document.createElement("button");run.type="button";run.className="primary-button";run.textContent="Split PDF";run.disabled=true;
 const cancel=document.createElement("button");cancel.type="button";cancel.className="secondary-button";cancel.textContent="Cancel";cancel.hidden=true;
 const download=document.createElement("button");download.type="button";download.className="secondary-button";download.textContent="Download split PDFs (ZIP)";download.disabled=true;
 const status=document.createElement("p");status.className="split-pdf-status";status.setAttribute("role","status");
 const error=document.createElement("p");error.className="split-pdf-error";error.setAttribute("role","alert");
 root.append(upload,modeLabel,rangeLabel,note,run,cancel,download,status,error);container.replaceChildren(root);
 let file=null,result=null,controller=null;
 const invalidate=()=>{result=null;download.disabled=true};
 const updateMode=()=>{rangeLabel.hidden=mode.value!=="ranges";invalidate()};
 mode.addEventListener("change",updateMode);updateMode();
 picker.addEventListener("change",()=>{invalidate();error.textContent="";try{file=picker.files?.length?validateSplitPdf(picker.files):null;title.textContent=file?file.name:"Choose a PDF file";hint.textContent=file?formatBytes(file.size)+" selected":"Maximum 80 MB · Up to 100 pages";run.disabled=!file;status.textContent=""}catch(e){file=null;run.disabled=true;title.textContent="Choose a PDF file";error.textContent=e.message}});
 range.addEventListener("input",invalidate);
 cancel.addEventListener("click",()=>{controller?.abort();cancel.hidden=true;status.textContent="Cancelling…"});
 run.addEventListener("click",async()=>{
  if(!file)return;controller?.abort();controller=new AbortController();invalidate();error.textContent="";run.disabled=true;cancel.hidden=false;
  try{result=await splitPdfFile(file,{mode:mode.value,ranges:range.value,signal:controller.signal,onProgress:({current,total})=>{status.textContent="Creating PDF "+current+" of "+total+"…"}});status.textContent=result.count+" PDF file"+(result.count===1?"":"s")+" ready · "+formatBytes(result.blob.size)+" ZIP.";download.disabled=false}
  catch(e){if(e.name!=="AbortError")error.textContent=e.message;status.textContent=""}
  finally{cancel.hidden=true;run.disabled=!file}
 });
 download.addEventListener("click",()=>{if(result)downloadBlob(result.blob,"examgati-split-pdfs.zip")});
 return()=>{controller?.abort();invalidate();file=null};
}
