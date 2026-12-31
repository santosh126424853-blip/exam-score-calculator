import {downloadBlob} from "../core/download-manager.js";
import {validateFiles,formatBytes} from "../core/file-manager.js";
export const IMAGE_TO_PDF_LIMITS=Object.freeze({maxFiles:50,maxBytes:80*1024*1024,maxFileBytes:20*1024*1024,maxPixelsPerImage:16_000_000,maxTotalPixels:80_000_000,maxOutputBytes:120*1024*1024});
export function validateImageSelection(files){const selected=validateFiles(files,{accept:["image/jpeg","image/png","image/webp"],maxCount:IMAGE_TO_PDF_LIMITS.maxFiles,maxBytes:IMAGE_TO_PDF_LIMITS.maxFileBytes});if(selected.reduce((s,f)=>s+f.size,0)>IMAGE_TO_PDF_LIMITS.maxBytes)throw new RangeError("Combined image size must be 80 MB or less.");return selected}
export function reorderImages(items,from,to){const list=Array.from(items||[]);if(!Number.isInteger(from)||!Number.isInteger(to)||from<0||to<0||from>=list.length||to>=list.length)throw new RangeError("Invalid image position.");const [item]=list.splice(from,1);list.splice(to,0,item);return list}
export function imagePageDimensions(width,height,mode="a4",rotation=0){if(!Number.isFinite(width)||!Number.isFinite(height)||width<1||height<1||width*height>IMAGE_TO_PDF_LIMITS.maxPixelsPerImage)throw new RangeError("Image exceeds the 16-megapixel limit.");const swap=Math.abs(rotation)%180===90,w=swap?height:width,h=swap?width:height;if(mode==="original")return {width:w,height:h};if(mode!=="a4")throw new Error("Choose A4 or original image size.");const a4w=595.28,a4h=841.89,landscape=w>h,pageW=landscape?a4h:a4w,pageH=landscape?a4w:a4h,scale=Math.min(pageW/w,pageH/h);return {width:pageW,height:pageH,imageWidth:w*scale,imageHeight:h*scale}}
export function getImageEmbeddingFormat(file){
 const name=String(file?.name||"").toLowerCase();
 const type=file?.type||"";
 if(type==="image/png"||(!type&&name.endsWith(".png")))return "png";
 if(type==="image/jpeg"||(!type&&/\.jpe?g$/.test(name)))return "jpeg";
 if(type==="image/webp"||(!type&&name.endsWith(".webp")))return "png";
 throw new Error("Use a JPG, PNG or WebP image.");
}
export async function createImagePdf(items,{pageSize="a4",signal,onProgress}={}){
 const list=Array.from(items||[]);
 if(!list.length||list.length>IMAGE_TO_PDF_LIMITS.maxFiles)throw new RangeError("Choose between 1 and 50 images.");
 if(list.reduce((s,x)=>s+x.file.size,0)>IMAGE_TO_PDF_LIMITS.maxBytes)throw new RangeError("Combined images must be 80 MB or less.");
 const {PDFDocument}=await import("../vendor/pdf-lib.esm.min.js");
 const pdf=await PDFDocument.create();let totalPixels=0;
 for(let i=0;i<list.length;i++){
  if(signal?.aborted)throw new DOMException("The operation was cancelled.","AbortError");
  const {file,rotation=0}=list[i];
  if(file.size>IMAGE_TO_PDF_LIMITS.maxFileBytes)throw new RangeError(file.name+" exceeds 20 MB.");
  const format=getImageEmbeddingFormat(file);
  let bitmap;
  try{bitmap=await createImageBitmap(file,{imageOrientation:"from-image"})}
  catch{throw new Error(file.name+" could not be opened as an image.")}
  try{
   const rot=((Number(rotation)||0)%360+360)%360;
   const dims=imagePageDimensions(bitmap.width,bitmap.height,pageSize,rot);
   totalPixels+=bitmap.width*bitmap.height;
   if(totalPixels>IMAGE_TO_PDF_LIMITS.maxTotalPixels)throw new RangeError("Combined image dimensions exceed 80 megapixels.");
   let image;
   if(format==="png"&&rot===0){
    image=await pdf.embedPng(new Uint8Array(await file.arrayBuffer()));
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
     const bytes=new Uint8Array(await blob.arrayBuffer());
     image=format==="png"?await pdf.embedPng(bytes):await pdf.embedJpg(bytes);
    }finally{canvas.width=canvas.height=1}
   }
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
export function mountImageToPdf(container){const root=document.createElement("section");root.className="image-to-pdf";const upload=document.createElement("label");upload.className="image-to-pdf-upload";const heading=document.createElement("strong");heading.textContent="Choose images or drop them here";const hint=document.createElement("span");hint.textContent="JPG, PNG, WebP · Up to 50 images · 80 MB combined";const picker=document.createElement("input");picker.type="file";picker.accept="image/jpeg,image/png,image/webp";picker.multiple=true;upload.append(heading,hint,picker);const controls=document.createElement("div");controls.className="image-to-pdf-controls";const sizeLabel=document.createElement("label");sizeLabel.className="image-to-pdf-field";sizeLabel.textContent="PDF page size";const size=document.createElement("select");for(const [v,t] of [["a4","A4 page"],["original","Fit to original image size"]]){const o=document.createElement("option");o.value=v;o.textContent=t;size.append(o)}sizeLabel.append(size);controls.append(sizeLabel);const list=document.createElement("ol");list.className="image-to-pdf-list";const actions=document.createElement("div");actions.className="image-to-pdf-actions";const make=document.createElement("button");make.type="button";make.className="primary-button";make.textContent="Create PDF";make.disabled=true;const cancel=document.createElement("button");cancel.type="button";cancel.className="secondary-button";cancel.textContent="Cancel";cancel.hidden=true;const download=document.createElement("button");download.type="button";download.className="secondary-button";download.textContent="Download PDF";download.disabled=true;const status=document.createElement("p");status.className="image-to-pdf-status";status.setAttribute("role","status");const error=document.createElement("p");error.className="image-to-pdf-error";error.setAttribute("role","alert");actions.append(make,cancel,download);root.append(upload,controls,list,actions,status,error);container.replaceChildren(root);let items=[],result=null,controller=null,dragIndex=-1,urls=[],activeZoomDispose=null;function clear(){urls.forEach(URL.revokeObjectURL);urls=[];items=[];list.replaceChildren();result=null;download.disabled=true;make.disabled=true}function render(){list.replaceChildren();items.forEach((item,index)=>{const li=document.createElement("li");li.className="image-to-pdf-item";li.draggable=true;const img=document.createElement("img");img.src=item.url;img.alt=item.file.name;const meta=document.createElement("div");meta.className="image-to-pdf-meta";const name=document.createElement("strong");name.textContent=item.file.name;const info=document.createElement("span");info.textContent=formatBytes(item.file.size);meta.append(name,info);const zoom=document.createElement("button");zoom.type="button";zoom.className="secondary-button";zoom.textContent="Zoom";zoom.addEventListener("click",()=>openZoom(item));const rotate=document.createElement("button");rotate.type="button";rotate.className="secondary-button";rotate.textContent="Rotate 90°";rotate.addEventListener("click",()=>{item.rotation=(item.rotation+90)%360;img.style.transform="rotate("+item.rotation+"deg)";result=null;download.disabled=true;status.textContent="Image rotated. Create the PDF again."});const up=document.createElement("button");up.type="button";up.className="secondary-button";up.textContent="↑";up.disabled=index===0;up.addEventListener("click",()=>move(index,index-1));const down=document.createElement("button");down.type="button";down.className="secondary-button";down.textContent="↓";down.disabled=index===items.length-1;down.addEventListener("click",()=>move(index,index+1));li.append(img,meta,zoom,rotate,up,down);li.addEventListener("dragstart",()=>{dragIndex=index;li.classList.add("is-dragging")});li.addEventListener("dragend",()=>li.classList.remove("is-dragging"));li.addEventListener("dragover",e=>e.preventDefault());li.addEventListener("drop",e=>{e.preventDefault();if(dragIndex>=0)move(dragIndex,index);dragIndex=-1});list.append(li)})}function move(a,b){if(b<0||b>=items.length||a===b)return;items=reorderImages(items,a,b);result=null;download.disabled=true;render();status.textContent="Image order updated. Create the PDF again."}picker.addEventListener("change",()=>{activeZoomDispose?.();activeZoomDispose=null;controller?.abort();controller=null;clear();error.textContent="";try{const files=validateImageSelection(picker.files);items=files.map(file=>{const url=URL.createObjectURL(file);urls.push(url);return {file,url,rotation:0}});render();make.disabled=false;status.textContent=items.length+" images · "+formatBytes(files.reduce((s,f)=>s+f.size,0))}catch(e){error.textContent=e.message}});size.addEventListener("change",()=>{result=null;download.disabled=true});make.addEventListener("click",async()=>{controller=new AbortController();make.disabled=true;cancel.hidden=false;download.disabled=true;error.textContent="";try{result=await createImagePdf(items,{pageSize:size.value,signal:controller.signal,onProgress:p=>status.textContent="Processing image "+p.current+" of "+p.total+"…"});download.disabled=false;status.textContent="PDF ready · "+formatBytes(result.size)}catch(e){if(e.name!=="AbortError")error.textContent=e.message;status.textContent=e.name==="AbortError"?"Cancelled.":""}finally{controller=null;cancel.hidden=true;make.disabled=!items.length}});cancel.addEventListener("click",()=>controller?.abort());download.addEventListener("click",()=>{if(result)downloadBlob(result,"examgati-images.pdf")});function openZoom(item){const overlay=document.createElement("div");overlay.className="split-pdf-zoom-overlay";overlay.setAttribute("role","dialog");overlay.setAttribute("aria-modal","true");const panel=document.createElement("div");panel.className="split-pdf-zoom-panel";const bar=document.createElement("div");bar.className="split-pdf-zoom-controls";const minus=document.createElement("button");minus.type="button";minus.textContent="−";const plus=document.createElement("button");plus.type="button";plus.textContent="+";const close=document.createElement("button");close.type="button";close.textContent="Close";const stage=document.createElement("div");stage.className="split-pdf-zoom-stage";const img=document.createElement("img");img.src=item.url;img.alt=item.file.name;img.style.transform="rotate("+item.rotation+"deg)";let scale=1;function apply(){img.style.width=(scale*100)+"%";img.style.maxWidth="none";img.style.height="auto"}minus.addEventListener("click",()=>{scale=Math.max(.5,scale-.25);apply()});plus.addEventListener("click",()=>{scale=Math.min(4,scale+.25);apply()});function dispose(){overlay.remove();document.removeEventListener("keydown",key);if(activeZoomDispose===dispose)activeZoomDispose=null}function key(e){if(e.key==="Escape")dispose()}close.addEventListener("click",dispose);overlay.addEventListener("click",e=>{if(e.target===overlay)dispose()});document.addEventListener("keydown",key);activeZoomDispose?.();activeZoomDispose=dispose;bar.append(minus,plus,close);stage.append(img);panel.append(bar,stage);overlay.append(panel);document.body.append(overlay);apply();close.focus()}root.addEventListener("dragover",e=>{if(e.dataTransfer?.types.includes("Files"))e.preventDefault()});root.addEventListener("drop",e=>{if(!e.dataTransfer?.files?.length)return;e.preventDefault();picker.files=e.dataTransfer.files;picker.dispatchEvent(new Event("change"))});return ()=>{controller?.abort();activeZoomDispose?.();clear();root.remove()}}
