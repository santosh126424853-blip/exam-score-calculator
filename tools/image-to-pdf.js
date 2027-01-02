import {downloadBlob} from "../core/download-manager.js";
import {validateFiles,formatBytes} from "../core/file-manager.js";
export const IMAGE_TO_PDF_LIMITS=Object.freeze({maxFiles:50,maxBytes:80*1024*1024,maxFileBytes:20*1024*1024,maxPixelsPerImage:16_000_000,maxTotalPixels:80_000_000,maxEmbeddedBytes:100*1024*1024,maxOutputBytes:120*1024*1024});
export function validateImageSelection(files){const selected=validateFiles(files,{accept:["image/jpeg","image/png","image/webp"],maxCount:IMAGE_TO_PDF_LIMITS.maxFiles,maxBytes:IMAGE_TO_PDF_LIMITS.maxFileBytes});if(selected.reduce((s,f)=>s+f.size,0)>IMAGE_TO_PDF_LIMITS.maxBytes)throw new RangeError("Combined image size must be 80 MB or less.");return selected}
export function reorderImages(items,from,to){const list=Array.from(items||[]);if(!Number.isInteger(from)||!Number.isInteger(to)||from<0||to<0||from>=list.length||to>=list.length)throw new RangeError("Invalid image position.");const [item]=list.splice(from,1);list.splice(to,0,item);return list}
export function shouldInsertAfterImage(sourceRect,targetRect,clientX,clientY){
 const sameRow=sourceRect.bottom>targetRect.top&&sourceRect.top<targetRect.bottom;
 return sameRow?clientX>targetRect.left+targetRect.width/2:clientY>targetRect.top+targetRect.height/2;
}
export function imagePageDimensions(width,height,mode="a4",rotation=0){if(!Number.isFinite(width)||!Number.isFinite(height)||width<1||height<1||width*height>IMAGE_TO_PDF_LIMITS.maxPixelsPerImage)throw new RangeError("Image exceeds the 16-megapixel limit.");if(!Number.isFinite(rotation)||rotation%90!==0)throw new RangeError("Image rotation must be a multiple of 90 degrees.");const swap=Math.abs(rotation)%180===90,w=swap?height:width,h=swap?width:height;if(mode==="original")return {width:w,height:h};if(mode!=="a4")throw new Error("Choose A4 or original image size.");const a4w=595.28,a4h=841.89,landscape=w>h,pageW=landscape?a4h:a4w,pageH=landscape?a4w:a4h,scale=Math.min(pageW/w,pageH/h);return {width:pageW,height:pageH,imageWidth:w*scale,imageHeight:h*scale}}
export function getImageEmbeddingFormat(file){
 const name=String(file?.name||"").toLowerCase();
 const type=String(file?.type||"").toLowerCase();
 if(type==="image/png"||(!type&&name.endsWith(".png")))return "png";
 if(type==="image/jpeg"||(!type&&/\.jpe?g$/.test(name)))return "jpeg";
 if(type==="image/webp"||(!type&&name.endsWith(".webp")))return "png";
 throw new Error("Use a JPG, PNG or WebP image.");
}
export function trackEmbeddedImageBytes(currentBytes,additionalBytes){if(!Number.isSafeInteger(currentBytes)||currentBytes<0||!Number.isSafeInteger(additionalBytes)||additionalBytes<0)throw new RangeError("Invalid prepared image data size.");const total=currentBytes+additionalBytes;if(!Number.isSafeInteger(total)||total>IMAGE_TO_PDF_LIMITS.maxEmbeddedBytes)throw new RangeError("Prepared image data exceeds 100 MB. Reduce the image count or use smaller images.");return total}
function checkAbort(signal){if(signal?.aborted)throw new DOMException("The operation was cancelled.","AbortError")}
export async function createImagePdf(items,{pageSize="a4",signal,onProgress}={}){
 const list=Array.from(items||[]);
 if(!list.length||list.length>IMAGE_TO_PDF_LIMITS.maxFiles)throw new RangeError("Choose between 1 and 50 images.");
 validateImageSelection(list.map((entry,index)=>{if(!entry||!entry.file)throw new Error("Image "+(index+1)+" is missing its file.");return entry.file}));
 for(const [index,entry] of list.entries()){const rotation=entry.rotation??0;if(!Number.isFinite(rotation)||!Number.isInteger(rotation)||rotation%90!==0)throw new RangeError("Image "+(index+1)+" rotation must be a multiple of 90 degrees.");}
 const {PDFDocument}=await import("../vendor/pdf-lib.esm.min.js");
 const pdf=await PDFDocument.create();let totalPixels=0,embeddedBytes=0;
 for(let i=0;i<list.length;i++){
  checkAbort(signal);
  const {file,rotation=0}=list[i];
  if(file.size>IMAGE_TO_PDF_LIMITS.maxFileBytes)throw new RangeError(file.name+" exceeds 20 MB.");
  const format=getImageEmbeddingFormat(file);
  let bitmap;
  try{bitmap=await createImageBitmap(file,{imageOrientation:"from-image"})}
  catch{throw new Error(file.name+" could not be opened as an image.")}
  try{
   checkAbort(signal);
   const rot=((Number(rotation)||0)%360+360)%360;
   const dims=imagePageDimensions(bitmap.width,bitmap.height,pageSize,rot);
   totalPixels+=bitmap.width*bitmap.height;
   if(totalPixels>IMAGE_TO_PDF_LIMITS.maxTotalPixels)throw new RangeError("Combined image dimensions exceed 80 megapixels.");
   let image;
   if(format==="png"&&rot===0){
    const sourceBytes=await file.arrayBuffer();checkAbort(signal);
    embeddedBytes=trackEmbeddedImageBytes(embeddedBytes,sourceBytes.byteLength);
    image=await pdf.embedPng(new Uint8Array(sourceBytes));
   }else{
    const swap=rot===90||rot===270,canvas=document.createElement("canvas");
    canvas.width=swap?bitmap.height:bitmap.width;canvas.height=swap?bitmap.width:bitmap.height;
    const ctx=canvas.getContext("2d",{alpha:format==="png"});
    if(!ctx)throw new Error("Canvas is not available.");
    if(format==="jpeg"){ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height)}
    ctx.translate(canvas.width/2,canvas.height/2);ctx.rotate(rot*Math.PI/180);
    ctx.drawImage(bitmap,-bitmap.width/2,-bitmap.height/2);
    const mime=format==="png"?"image/png":"image/jpeg";
    let blob;
    try{blob=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error("Could not prepare "+file.name)),mime,format==="jpeg"?.92:undefined));
     const encodedBytes=await blob.arrayBuffer();checkAbort(signal);
     const bytes=new Uint8Array(encodedBytes);
     embeddedBytes=trackEmbeddedImageBytes(embeddedBytes,bytes.byteLength);
     image=format==="png"?await pdf.embedPng(bytes):await pdf.embedJpg(bytes);
    }finally{canvas.width=canvas.height=1}
   }
   checkAbort(signal);
   const page=pdf.addPage([dims.width,dims.height]);
   const iw=dims.imageWidth||dims.width,ih=dims.imageHeight||dims.height;
   page.drawImage(image,{x:(dims.width-iw)/2,y:(dims.height-ih)/2,width:iw,height:ih});
   onProgress?.({current:i+1,total:list.length});
  }finally{bitmap.close?.()}
 }
 if(signal?.aborted)throw new DOMException("The operation was cancelled.","AbortError");
 const bytes=await pdf.save({useObjectStreams:true});
 if(bytes.byteLength>IMAGE_TO_PDF_LIMITS.maxOutputBytes)throw new RangeError("PDF output exceeds 120 MB.");
 return new Blob([bytes],{type:"application/pdf"});
}
function enableImagePointerReorder(handle,item,host,onReorder){
 let active=false,pointerId=null;
 const finish=event=>{
  if(!active||event.pointerId!==pointerId)return;
  active=false;pointerId=null;item.classList.remove("is-dragging");
  if(handle.hasPointerCapture?.(event.pointerId))handle.releasePointerCapture(event.pointerId);
  onReorder?.(Array.from(host.children).map(node=>Number(node.dataset.itemIndex)));
 };
 handle.addEventListener("pointerdown",event=>{
  if(event.pointerType==="mouse"&&event.button!==0)return;
  active=true;pointerId=event.pointerId;item.classList.add("is-dragging");
  handle.setPointerCapture?.(pointerId);event.preventDefault();
 });
 handle.addEventListener("pointermove",event=>{
  if(!active||event.pointerId!==pointerId)return;
  const target=document.elementFromPoint(event.clientX,event.clientY)?.closest(".image-to-pdf-item");
  if(!target||target===item||target.parentElement!==host)return;
  const rect=target.getBoundingClientRect(),sourceRect=item.getBoundingClientRect();
  host.insertBefore(item,shouldInsertAfterImage(sourceRect,rect,event.clientX,event.clientY)?target.nextSibling:target);
 });
 handle.addEventListener("pointerup",finish);
 handle.addEventListener("pointercancel",finish);
 handle.addEventListener("lostpointercapture",event=>{if(active)finish(event)});
}
export function mountImageToPdf(container){const root=document.createElement("section");root.className="image-to-pdf";const upload=document.createElement("label");upload.className="image-to-pdf-upload";const heading=document.createElement("strong");heading.textContent="Choose images or drop them here";const hint=document.createElement("span");hint.textContent="JPG, PNG, WebP · Up to 50 images · 80 MB combined";const picker=document.createElement("input");picker.type="file";picker.accept="image/jpeg,image/png,image/webp";picker.multiple=true;upload.append(heading,hint,picker);const controls=document.createElement("div");controls.className="image-to-pdf-controls";const sizeLabel=document.createElement("label");sizeLabel.className="image-to-pdf-field";sizeLabel.textContent="PDF page size";const size=document.createElement("select");for(const [v,t] of [["a4","A4 page"],["original","Fit to original image size"]]){const o=document.createElement("option");o.value=v;o.textContent=t;size.append(o)}sizeLabel.append(size);controls.append(sizeLabel);const list=document.createElement("ol");list.className="image-to-pdf-list";const actions=document.createElement("div");actions.className="image-to-pdf-actions";const make=document.createElement("button");make.type="button";make.className="primary-button";make.textContent="Create PDF";make.disabled=true;const cancel=document.createElement("button");cancel.type="button";cancel.className="secondary-button";cancel.textContent="Cancel";cancel.hidden=true;const download=document.createElement("button");download.type="button";download.className="secondary-button";download.textContent="Download PDF";download.disabled=true;const status=document.createElement("p");status.className="image-to-pdf-status";status.setAttribute("role","status");const error=document.createElement("p");error.className="image-to-pdf-error";error.setAttribute("role","alert");actions.append(make,cancel,download);root.append(upload,controls,list,actions,status,error);container.replaceChildren(root);let items=[],result=null,controller=null,dragIndex=-1,urls=[],activeZoomDispose=null,operationVersion=0,processing=false;function clear(){urls.forEach(URL.revokeObjectURL);urls=[];items=[];list.replaceChildren();result=null;download.disabled=true;make.disabled=true}function invalidateOperation(){operationVersion++;controller?.abort();controller=null;cancel.hidden=true;make.disabled=processing||!items.length;result=null;download.disabled=true}function render(){list.replaceChildren();items.forEach((item,index)=>{const li=document.createElement("li");li.className="image-to-pdf-item";li.dataset.itemIndex=String(index);li.draggable=true;const img=document.createElement("img");img.src=item.url;img.alt=item.file.name;const meta=document.createElement("div");meta.className="image-to-pdf-meta";const name=document.createElement("strong");name.textContent=item.file.name;const info=document.createElement("span");info.textContent=formatBytes(item.file.size);meta.append(name,info);const zoom=document.createElement("button");zoom.type="button";zoom.className="secondary-button";zoom.textContent="Zoom";zoom.addEventListener("click",()=>openZoom(item));const rotate=document.createElement("button");rotate.type="button";rotate.className="secondary-button";rotate.textContent="Rotate 90°";rotate.addEventListener("click",()=>{invalidateOperation();item.rotation=(item.rotation+90)%360;img.style.transform="rotate("+item.rotation+"deg)";result=null;download.disabled=true;status.textContent="Image rotated. Create the PDF again."});const up=document.createElement("button");up.type="button";up.className="secondary-button";up.textContent="↑";up.disabled=index===0;up.addEventListener("click",()=>move(index,index-1));const down=document.createElement("button");down.type="button";down.className="secondary-button";down.textContent="↓";down.disabled=index===items.length-1;down.addEventListener("click",()=>move(index,index+1));const remove=document.createElement("button");remove.type="button";remove.className="secondary-button image-to-pdf-remove";remove.textContent="Remove";remove.setAttribute("aria-label","Remove "+item.file.name);remove.addEventListener("click",()=>{invalidateOperation();URL.revokeObjectURL(item.url);urls=urls.filter(url=>url!==item.url);items=items.filter(entry=>entry!==item);result=null;download.disabled=true;render();status.textContent=items.length?item.file.name+" removed. "+items.length+" images remaining.":"All images removed."});const drag=document.createElement("button");drag.type="button";drag.className="image-to-pdf-drag-handle";drag.textContent="↕";drag.setAttribute("aria-label","Drag to reorder "+item.file.name);drag.title="Drag to reorder";enableImagePointerReorder(drag,li,list,indices=>{const ordered=indices.map(i=>items[i]).filter(Boolean);if(ordered.length!==items.length)return;invalidateOperation();items=ordered;render();status.textContent="Image order updated. Create the PDF again."});li.append(img,meta,zoom,rotate,drag,up,down,remove);li.addEventListener("dragstart",()=>{dragIndex=index;li.classList.add("is-dragging")});li.addEventListener("dragend",()=>li.classList.remove("is-dragging"));li.addEventListener("dragover",e=>e.preventDefault());li.addEventListener("drop",e=>{e.preventDefault();if(dragIndex>=0)move(dragIndex,index);dragIndex=-1});list.append(li)})}function move(a,b){if(b<0||b>=items.length||a===b)return;invalidateOperation();items=reorderImages(items,a,b);result=null;download.disabled=true;render();status.textContent="Image order updated. Create the PDF again."}function handleSelectedFiles(selected){invalidateOperation();status.textContent="";error.textContent="";activeZoomDispose?.();activeZoomDispose=null;controller?.abort();controller=null;clear();try{const files=validateImageSelection(selected);items=files.map(file=>{const url=URL.createObjectURL(file);urls.push(url);return {file,url,rotation:0}});render();make.disabled=processing||!items.length;status.textContent=items.length+" images · "+formatBytes(files.reduce((s,f)=>s+f.size,0))}catch(e){error.textContent=e.message}finally{picker.value=""}}picker.addEventListener("change",()=>handleSelectedFiles(picker.files));size.addEventListener("change",()=>{invalidateOperation();error.textContent="";status.textContent=items.length?"Page size changed. Create the PDF again.":""});make.addEventListener("click",async()=>{if(processing||!items.length)return;processing=true;const operation=++operationVersion;const selectedItems=items.slice();const selectedPageSize=size.value;controller=new AbortController();make.disabled=true;cancel.hidden=false;download.disabled=true;error.textContent="";try{const output=await createImagePdf(selectedItems,{pageSize:selectedPageSize,signal:controller.signal,onProgress:p=>{if(operation===operationVersion)status.textContent="Processing image "+p.current+" of "+p.total+"…"}});if(operation!==operationVersion)return;result=output;download.disabled=false;status.textContent="PDF ready · "+formatBytes(result.size)}catch(e){if(operation===operationVersion){if(e.name!=="AbortError")error.textContent=e.message;status.textContent=e.name==="AbortError"?"Cancelled.":""}}finally{processing=false;if(operation===operationVersion){controller=null;cancel.hidden=true}make.disabled=processing||!items.length}});cancel.addEventListener("click",()=>{invalidateOperation();status.textContent="Cancelled.";});download.addEventListener("click",()=>{if(result)downloadBlob(result,"examgati-images.pdf")});function openZoom(item){activeZoomDispose?.();const returnFocus=document.activeElement;const overlay=document.createElement("div");overlay.className="split-pdf-zoom-overlay";overlay.setAttribute("role","dialog");overlay.setAttribute("aria-modal","true");overlay.setAttribute("aria-label","Zoomed image preview: "+item.file.name);const panel=document.createElement("div");panel.className="split-pdf-zoom-panel";const bar=document.createElement("div");bar.className="split-pdf-zoom-controls";const minus=document.createElement("button");minus.type="button";minus.textContent="−";minus.setAttribute("aria-label","Zoom out");const plus=document.createElement("button");plus.type="button";plus.textContent="+";plus.setAttribute("aria-label","Zoom in");const close=document.createElement("button");close.type="button";close.textContent="Close";const stage=document.createElement("div");stage.className="split-pdf-zoom-stage";const img=document.createElement("img");img.src=item.url;img.alt=item.file.name;img.style.transform="rotate("+item.rotation+"deg)";let scale=1;function apply(){img.style.width=(scale*100)+"%";img.style.maxWidth="none";img.style.height="auto"}minus.addEventListener("click",()=>{scale=Math.max(.5,scale-.25);apply()});plus.addEventListener("click",()=>{scale=Math.min(4,scale+.25);apply()});function dispose(){overlay.remove();if(activeZoomDispose===dispose)activeZoomDispose=null;returnFocus?.focus?.()}function key(e){if(e.key==="Escape"){e.preventDefault();dispose();return}if(e.key==="Tab"){const focusable=[minus,plus,close],first=focusable[0],last=focusable.at(-1);if(e.shiftKey&&(document.activeElement===first||!overlay.contains(document.activeElement))){e.preventDefault();last.focus()}else if(!e.shiftKey&&(document.activeElement===last||!overlay.contains(document.activeElement))){e.preventDefault();first.focus()}}}close.addEventListener("click",dispose);overlay.addEventListener("click",e=>{if(e.target===overlay)dispose()});overlay.addEventListener("keydown",key);activeZoomDispose=dispose;bar.append(minus,plus,close);stage.append(img);panel.append(bar,stage);overlay.append(panel);document.body.append(overlay);apply();close.focus()}root.addEventListener("dragover",e=>{if(e.dataTransfer?.types.includes("Files"))e.preventDefault()});root.addEventListener("drop",e=>{if(!e.dataTransfer?.files?.length)return;e.preventDefault();handleSelectedFiles(e.dataTransfer.files)});return ()=>{invalidateOperation();activeZoomDispose?.();clear();root.remove()}}
