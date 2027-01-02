import {downloadBlob} from "../core/download-manager.js";
import {validateFiles,formatBytes} from "../core/file-manager.js";

const MAX_INPUT_PIXELS=40_000_000,MAX_OUTPUT_PIXELS=16_000_000,MAX_OUTPUT_BYTES=10*1024*1024;
export function calculateResize(width,height,maxWidth,maxHeight){
 const values=[width,height,maxWidth,maxHeight].map(Number);
 if(values.some(v=>!Number.isFinite(v)||v<=0||v>10000))throw new RangeError("Image dimensions must be between 1 and 10,000 pixels.");
 const [w,h,mw,mh]=values;
 const scale=Math.min(1,mw/w,mh/h,Math.sqrt(MAX_OUTPUT_PIXELS/(w*h)));
 const outWidth=Math.max(1,Math.floor(w*scale)),outHeight=Math.max(1,Math.floor(h*scale));
 if(outWidth>10000||outHeight>10000||outWidth*outHeight>MAX_OUTPUT_PIXELS)throw new RangeError("Output image is too large.");
 return {width:outWidth,height:outHeight,scale};
}
export function validateResizeOptions({width,height,targetKB,format,fitMode="contain"}){
 const w=Number(width),h=Number(height),kb=Number(targetKB);
 if(!Number.isInteger(w)||w<1||w>5000||!Number.isInteger(h)||h<1||h>5000)throw new RangeError("Width and height must be whole numbers from 1 to 5,000.");
 if(!Number.isFinite(kb)||kb<1||kb>10240)throw new RangeError("Target file size must be from 1 to 10,240 KB.");
 if(!["image/jpeg","image/png","image/webp"].includes(format))throw new TypeError("Choose JPG, PNG or WebP.");
 if(!["contain","cover"].includes(fitMode))throw new TypeError("Choose Fit inside or Fill and crop.");
 if(w*h>MAX_OUTPUT_PIXELS)throw new RangeError("Output dimensions exceed the 16-megapixel safety limit.");
 return {width:w,height:h,targetKB:kb,format,fitMode};
}
export function calculateImagePlacement(sourceWidth,sourceHeight,targetWidth,targetHeight,fitMode="contain"){
 const values=[sourceWidth,sourceHeight,targetWidth,targetHeight].map(Number);
 if(values.some(v=>!Number.isInteger(v)||v<1||v>10000))throw new RangeError("Image dimensions must be whole numbers from 1 to 10,000 pixels.");
 if(!["contain","cover"].includes(fitMode))throw new TypeError("Choose Fit inside or Fill and crop.");
 const [sw,sh,tw,th]=values;
 const scale=fitMode==="cover"?Math.max(tw/sw,th/sh):Math.min(tw/sw,th/sh);
 const drawWidth=sw*scale,drawHeight=sh*scale;
 return {canvasWidth:tw,canvasHeight:th,x:(tw-drawWidth)/2,y:(th-drawHeight)/2,width:drawWidth,height:drawHeight};
}
async function encodeCanvas(canvas,format,quality){
 return new Promise((resolve,reject)=>canvas.toBlob(blob=>{
  if(!blob)return reject(new Error("Your browser could not create this image format."));
  if(blob.type!==format)return reject(new Error("Your browser does not support "+format.split("/")[1].toUpperCase()+" output. Choose JPG or PNG instead."));
  resolve(blob);
 },format,quality));
}
export async function resizeImage(file,options){
 if(!(file instanceof Blob))throw new TypeError("Choose an image file first.");
 if(file.size>40*1024*1024)throw new RangeError("Image must be 40 MB or smaller.");
 const settings=validateResizeOptions(options);
 let bitmap,canvas;
 try{bitmap=await createImageBitmap(file,{imageOrientation:"from-image"})}catch{throw new Error("This image could not be opened. Try another JPG, PNG or WebP file.")}
 try{
  if(bitmap.width*bitmap.height>MAX_INPUT_PIXELS)throw new RangeError("Image dimensions exceed the 40-megapixel limit.");
  const placement=calculateImagePlacement(bitmap.width,bitmap.height,settings.width,settings.height,settings.fitMode);
  const size={width:placement.canvasWidth,height:placement.canvasHeight};
  canvas=document.createElement("canvas");canvas.width=size.width;canvas.height=size.height;
  const ctx=canvas.getContext("2d",{alpha:settings.format!=="image/jpeg"});
  if(!ctx)throw new Error("Canvas is not available in this browser.");
  if(settings.format==="image/jpeg"){ctx.fillStyle="#fff";ctx.fillRect(0,0,size.width,size.height)}
  ctx.drawImage(bitmap,placement.x,placement.y,placement.width,placement.height);
  let blob;
  if(settings.format==="image/jpeg"||settings.format==="image/webp"){
   let low=.1,high=.95,best=null;
   for(let i=0;i<7;i++){const q=(low+high)/2;const candidate=await encodeCanvas(canvas,settings.format,q);if(!best||Math.abs(candidate.size-settings.targetKB*1024)<Math.abs(best.size-settings.targetKB*1024))best=candidate;if(candidate.size>settings.targetKB*1024)high=q;else low=q}
   blob=best;
  }else blob=await encodeCanvas(canvas,settings.format);
  if(blob.size>MAX_OUTPUT_BYTES)throw new RangeError("Output is larger than 10 MB. Reduce the dimensions or choose JPG.");
  return {blob,width:size.width,height:size.height,format:settings.format};
 }finally{bitmap.close?.();if(canvas){canvas.width=0;canvas.height=0}}
}
export function mountPhotoResizer(container){
 const root=document.createElement("section");root.className="photo-resizer";
 const pickerLabel=document.createElement("label");pickerLabel.className="photo-upload";pickerLabel.textContent="Choose a photo or signature";
 const picker=document.createElement("input");picker.type="file";picker.accept="image/jpeg,image/png,image/webp";pickerLabel.append(picker);
 const note=document.createElement("p");note.className="photo-note";note.textContent="JPG, PNG or WebP · Up to 40 MB and 40 megapixels · Processed on this device.";
 const preview=document.createElement("div");preview.className="photo-preview";preview.textContent="Your original image preview will appear here.";
 const resultPreview=document.createElement("div");resultPreview.className="photo-result-preview";resultPreview.textContent="Your resized image preview will appear here.";
 const fields=document.createElement("div");fields.className="photo-fields";
 const presetLabel=document.createElement("label");presetLabel.className="photo-field";presetLabel.append(document.createTextNode("Exam preset (check your current notification)"));
 const preset=document.createElement("select");
 [["custom","Custom dimensions"],["ssc-signature","SSC signature · 6 × 2 cm · 10–20 KB"],["rrb-sm-2026","RRB Station Master 2026 signature · 30–49 KB"]].forEach(([v,t])=>{const o=document.createElement("option");o.value=v;o.textContent=t;preset.append(o)});
 presetLabel.append(preset);fields.append(presetLabel);
 const fitLabel=document.createElement("label");fitLabel.className="photo-field";fitLabel.append(document.createTextNode("Image fitting"));
 const fitMode=document.createElement("select");[["contain","Fit inside (keep full image)"],["cover","Fill frame (crop edges)"]].forEach(([v,t])=>{const o=document.createElement("option");o.value=v;o.textContent=t;fitMode.append(o)});fitLabel.append(fitMode);fields.append(fitLabel);
 const make=(id,labelText,value)=>{const label=document.createElement("label");label.className="photo-field";label.append(document.createTextNode(labelText));const input=document.createElement("input");input.id=id;input.type="number";input.min="1";input.max="5000";input.step="1";input.value=value;label.append(input);fields.append(label);return input};
 const width=make("photo-width","Maximum width (px)","600"),height=make("photo-height","Maximum height (px)","600"),target=make("photo-target","Target size (KB)","200");
 const formatLabel=document.createElement("label");formatLabel.className="photo-field";formatLabel.append(document.createTextNode("Output format"));
 const format=document.createElement("select");[["image/jpeg","JPG"],["image/png","PNG"],["image/webp","WebP"]].forEach(([v,t])=>{const o=document.createElement("option");o.value=v;o.textContent=t;format.append(o)});formatLabel.append(format);fields.append(formatLabel);
 const presetHint=document.createElement("small");presetHint.className="photo-target-hint";presetHint.textContent="Presets are starting points only. Always follow the exact requirements shown in your current exam application.";
 fields.append(presetHint);
 const targetHint=document.createElement("small");targetHint.className="photo-target-hint";targetHint.textContent="Target size is approximate and applies to JPG/WebP. PNG is lossless.";fields.append(targetHint);
 function syncTargetControl(){const png=format.value==="image/png";target.disabled=png;targetHint.textContent=png?"PNG is lossless; target file size does not apply.":"Target size is approximate and applies to JPG/WebP."}
 syncTargetControl();
 format.addEventListener("change",syncTargetControl);
 const status=document.createElement("p");status.className="photo-status";status.setAttribute("role","status");
 const error=document.createElement("p");error.className="photo-error";error.setAttribute("role","alert");
 const run=document.createElement("button");run.type="button";run.className="primary-button";run.textContent="Resize image";run.disabled=true;
 const download=document.createElement("button");download.type="button";download.className="secondary-button";download.textContent="Download resized image";download.disabled=true;
 let source=null,result=null,previewURL=null,resultURL=null,operationId=0,processing=false;
 const clearResult=()=>{result=null;download.disabled=true;if(resultURL){URL.revokeObjectURL(resultURL);resultURL=null}resultPreview.textContent="Your resized image preview will appear here."};
 function invalidateSettings(){
  operationId++;clearResult();run.disabled=processing||!source;error.textContent="";
  if(source)status.textContent="Settings changed. Resize the image again to apply them.";else status.textContent="";
 }
 for(const control of [width,height,target,format,fitMode])control.addEventListener("input",invalidateSettings);
 for(const control of [format,fitMode])control.addEventListener("change",invalidateSettings);
 preset.addEventListener("change",()=>{
  const specs={
   "ssc-signature":{width:709,height:236,target:15,format:"image/jpeg"},
   "rrb-sm-2026":{width:140,height:60,target:39,format:"image/jpeg"}
  }[preset.value];
  if(specs){width.value=String(specs.width);height.value=String(specs.height);target.value=String(specs.target);format.value=specs.format;syncTargetControl();}
  invalidateSettings();
 });
 picker.addEventListener("change",()=>{
  operationId++;run.disabled=processing;
  error.textContent="";status.textContent="";clearResult();source=null;
  if(previewURL){URL.revokeObjectURL(previewURL);previewURL=null}
  try{
   const files=validateFiles(picker.files,{accept:["image/jpeg","image/png","image/webp"],maxCount:1,maxBytes:40*1024*1024});
   source=files[0];previewURL=URL.createObjectURL(source);const img=document.createElement("img");img.alt="Selected image preview";img.src=previewURL;preview.replaceChildren(img);
   status.textContent=source.name+" · "+formatBytes(source.size);run.disabled=processing;
  }catch(e){error.textContent=e.message;status.textContent="";run.disabled=true;preview.textContent="Your image preview will appear here."}
 });
 run.addEventListener("click",async()=>{
  if(!source||processing)return;processing=true;const current=++operationId;const selectedSource=source;const settings={width:width.value,height:height.value,targetKB:target.value,format:format.value,fitMode:fitMode.value};const selectedPreset=preset.value;run.disabled=true;download.disabled=true;error.textContent="";status.textContent="Processing image…";
  try{const output=await resizeImage(selectedSource,settings);if(current!==operationId)return;result=output;resultURL=URL.createObjectURL(result.blob);const resultImg=document.createElement("img");resultImg.src=resultURL;resultImg.alt="Resized image preview";resultPreview.replaceChildren(resultImg);status.textContent=result.width+" × "+result.height+" px · "+formatBytes(result.blob.size);const limits=selectedPreset==="ssc-signature"?{min:10,max:20}:selectedPreset==="rrb-sm-2026"?{min:30,max:49}:null;if(limits){const actualKB=result.blob.size/1024;if(actualKB<limits.min||actualKB>limits.max)status.textContent+=" · Outside the preset KB range; adjust dimensions or quality and check the final size.";else status.textContent+=" · Within the preset KB range; confirm the current official notice before upload.";}download.disabled=false}
  catch(e){if(current===operationId){error.textContent=e.message;status.textContent=""}}finally{processing=false;run.disabled=!source}
 });
 download.addEventListener("click",()=>{if(!result)return;const ext={"image/jpeg":"jpg","image/png":"png","image/webp":"webp"}[result.format];downloadBlob(result.blob,"examgati-resized-image."+ext)});
 root.append(pickerLabel,note,preview,fields,run,resultPreview,download,status,error);container.replaceChildren(root);
 return ()=>{operationId++;if(previewURL)URL.revokeObjectURL(previewURL);if(resultURL)URL.revokeObjectURL(resultURL);source=null;result=null};
}
