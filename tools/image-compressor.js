import {downloadBlob} from "../core/download-manager.js";
import {validateFiles,formatBytes} from "../core/file-manager.js";

const MAX_INPUT_BYTES=40*1024*1024,MAX_INPUT_PIXELS=40_000_000,MAX_OUTPUT_PIXELS=16_000_000,MAX_OUTPUT_BYTES=80*1024*1024;
export function calculateCompressionDimensions(width,height,maxWidth){
 const w=Number(width),h=Number(height),limit=Number(maxWidth);
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w*h>MAX_INPUT_PIXELS)throw new RangeError("Image dimensions exceed the 40-megapixel limit.");
 if(!Number.isInteger(limit)||limit<1||limit>10000)throw new RangeError("Maximum width must be a whole number from 1 to 10,000 pixels.");
 const scale=Math.min(1,limit/w,10000/w,10000/h,Math.sqrt(MAX_OUTPUT_PIXELS/(w*h)));
 const outWidth=Math.max(1,Math.floor(w*scale)),outHeight=Math.max(1,Math.floor(h*scale));
 return {width:outWidth,height:outHeight};
}
export function validateCompressionOptions({quality,width,format}){
 const q=Number(quality),w=Number(width);
 if(!Number.isFinite(q)||q<10||q>95)throw new RangeError("Quality must be between 10% and 95%.");
 if(!Number.isInteger(w)||w<1||w>10000)throw new RangeError("Maximum width must be a whole number from 1 to 10,000 pixels.");
 if(!["image/jpeg","image/png","image/webp"].includes(format))throw new TypeError("Choose JPG, PNG or WebP.");
 return {quality:q/100,maxWidth:w,format};
}
export async function compressImage(file,options){
 if(!(file instanceof Blob))throw new TypeError("Choose an image file first.");
 const inputType=String(file.type||"").toLowerCase();if(inputType&&!["image/jpeg","image/png","image/webp"].includes(inputType))throw new TypeError("Choose a valid JPG, PNG or WebP image.");
 if(!Number.isFinite(file.size)||file.size<1)throw new RangeError("The selected image is empty or invalid.");
 if(file.size>MAX_INPUT_BYTES)throw new RangeError("Image must be 40 MB or smaller.");
 const settings=validateCompressionOptions(options);
 let bitmap;
 try{bitmap=await createImageBitmap(file,{imageOrientation:"from-image"})}catch{throw new Error("This image could not be opened. Try another JPG, PNG or WebP file.")}
 let canvas;
 try{
  const dimensions=calculateCompressionDimensions(bitmap.width,bitmap.height,settings.maxWidth);
  const {width,height}=dimensions;
  canvas=document.createElement("canvas");canvas.width=width;canvas.height=height;
  const ctx=canvas.getContext("2d",{alpha:settings.format==="image/png"});
  if(!ctx)throw new Error("Canvas is not available in this browser.");
  if(settings.format!=="image/png"){ctx.fillStyle="#fff";ctx.fillRect(0,0,width,height)}
  ctx.drawImage(bitmap,0,0,width,height);
  const blob=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error("Your browser could not create this image format.")),settings.format,settings.quality));
  if(blob.type!==settings.format)throw new Error("Your browser did not support the selected output format. Choose another format and try again.");
  if(!Number.isFinite(blob.size)||blob.size<1)throw new Error("The browser created an empty image. Try another format or smaller dimensions.");
  if(blob.size>MAX_OUTPUT_BYTES)throw new RangeError("Compressed output is larger than 80 MB. Reduce the maximum width and try again.");
  return {blob,width,height,format:settings.format,originalBytes:file.size,savedBytes:Math.max(0,file.size-blob.size)};
 }finally{if(canvas){canvas.width=1;canvas.height=1}bitmap.close?.()}
}
export function mountImageCompressor(container){
 const root=document.createElement("section");root.className="image-compressor";
 const upload=document.createElement("label");upload.className="image-compressor-upload";upload.textContent="Choose an image";
 const picker=document.createElement("input");picker.type="file";picker.accept="image/jpeg,image/png,image/webp";upload.append(picker);
 const note=document.createElement("p");note.className="image-compressor-note";note.textContent="JPG, PNG or WebP · Up to 40 MB and 40 megapixels · Files stay on your device.";
 const preview=document.createElement("div");preview.className="image-compressor-preview";preview.textContent="Image preview";
 const controls=document.createElement("div");controls.className="image-compressor-controls";
 const qualityLabel=document.createElement("label");qualityLabel.className="image-compressor-field";qualityLabel.append(document.createTextNode("Quality"));
 const quality=document.createElement("input");quality.type="range";quality.min="10";quality.max="95";quality.step="1";quality.value="75";
 const qualityValue=document.createElement("output");qualityValue.textContent="75%";qualityLabel.append(quality,qualityValue);
 const qualityHint=document.createElement("small");qualityHint.className="image-compressor-quality-hint";qualityHint.textContent="Lower quality usually creates a smaller file.";qualityLabel.append(qualityHint);
 quality.addEventListener("input",()=>qualityValue.textContent=quality.value+"%");
 const widthLabel=document.createElement("label");widthLabel.className="image-compressor-field";widthLabel.append(document.createTextNode("Maximum width (px)"));
 const width=document.createElement("input");width.type="number";width.min="1";width.max="10000";width.step="1";width.value="2000";widthLabel.append(width);
 const formatLabel=document.createElement("label");formatLabel.className="image-compressor-field";formatLabel.append(document.createTextNode("Output format"));
 const format=document.createElement("select");[["image/jpeg","JPG"],["image/png","PNG"],["image/webp","WebP"]].forEach(([v,t])=>{const o=document.createElement("option");o.value=v;o.textContent=t;format.append(o)});formatLabel.append(format);
 format.addEventListener("change",()=>{const png=format.value==="image/png";quality.disabled=png;qualityLabel.classList.toggle("is-disabled",png);qualityHint.textContent=png?"PNG is lossless; quality control does not apply.":"Lower quality usually creates a smaller file."});
 controls.append(qualityLabel,widthLabel,formatLabel);
 const run=document.createElement("button");run.type="button";run.className="primary-button";run.textContent="Compress image";run.disabled=true;
 const download=document.createElement("button");download.type="button";download.className="secondary-button";download.textContent="Download compressed image";download.disabled=true;
 const status=document.createElement("p");status.className="image-compressor-status";status.setAttribute("role","status");
 const error=document.createElement("p");error.className="image-compressor-error";error.setAttribute("role","alert");
 let source=null,result=null,previewURL=null,operationId=0,processing=false;
 function invalidateResult(){
  operationId++;result=null;download.disabled=true;run.disabled=processing||!source;error.textContent="";
  if(source)status.textContent="Settings changed. Compress the image again to apply them.";
 }
 quality.addEventListener("input",invalidateResult);
 width.addEventListener("input",invalidateResult);
 format.addEventListener("change",invalidateResult);
 picker.addEventListener("change",()=>{
  operationId++;run.disabled=processing;
  source=null;result=null;run.disabled=true;download.disabled=true;status.textContent="";error.textContent="";
  if(previewURL){URL.revokeObjectURL(previewURL);previewURL=null}
  try{source=validateFiles(picker.files,{accept:["image/jpeg","image/png","image/webp"],maxCount:1,maxBytes:MAX_INPUT_BYTES})[0];picker.value="";previewURL=URL.createObjectURL(source);const img=document.createElement("img");img.src=previewURL;img.alt="Selected image preview";preview.replaceChildren(img);status.textContent=source.name+" · "+formatBytes(source.size);run.disabled=processing}
  catch(e){error.textContent=e.message;preview.textContent="Image preview"}
 });
 run.addEventListener("click",async()=>{
  if(!source||processing)return;processing=true;const current=++operationId;const selectedSource=source;let settings;try{settings={quality:quality.value,width:width.value,format:format.value};validateCompressionOptions(settings)}catch(e){processing=false;run.disabled=false;error.textContent=e.message;return}run.disabled=true;download.disabled=true;error.textContent="";status.textContent="Compressing…";
  try{const output=await compressImage(selectedSource,settings);if(current!==operationId)return;result=output;status.textContent=formatBytes(result.originalBytes)+" → "+formatBytes(result.blob.size)+" · "+(result.savedBytes?formatBytes(result.savedBytes)+" smaller":"No size reduction");download.disabled=result.blob.size>=source.size}
  catch(e){if(current===operationId){error.textContent=e.message;status.textContent=""}}finally{processing=false;run.disabled=!source}
 });
 download.addEventListener("click",()=>{if(!result||!source||result.blob.size>=source.size)return;const ext={"image/jpeg":"jpg","image/png":"png","image/webp":"webp"}[result.format];downloadBlob(result.blob,"examgati-compressed-image."+ext)});
 root.append(upload,note,preview,controls,run,download,status,error);container.replaceChildren(root);
 return ()=>{operationId++;if(previewURL)URL.revokeObjectURL(previewURL);previewURL=null;source=null;result=null;processing=false};
}
