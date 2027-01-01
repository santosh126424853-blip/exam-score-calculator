export const DEFAULT_FILE_LIMITS=Object.freeze({image:{count:1,maxBytes:40*1024*1024},pdf:{count:30,maxBytes:100*1024*1024}});
const MIME_EXTENSIONS=Object.freeze({
 "application/pdf":[".pdf"],"image/jpeg":[".jpg",".jpeg"],"image/png":[".png"],
 "image/webp":[".webp"],"image/gif":[".gif"],"text/plain":[".txt"],
 "text/html":[".html",".htm"],"image/svg+xml":[".svg"]
});
function matchesFileType(file,name,type,rule){
 const expected=String(rule).toLowerCase();
 if(expected.startsWith("."))return name.endsWith(expected);
 if(expected.endsWith("/*")){const prefix=expected.slice(0,-1);return type?type.startsWith(prefix):Object.entries(MIME_EXTENSIONS).some(([mime,extensions])=>mime.startsWith(prefix)&&extensions.some(extension=>name.endsWith(extension)))}
 if(expected.endsWith("/"))return type.startsWith(expected);
 if(type)return type===expected;
 return (MIME_EXTENSIONS[expected]||[]).some(extension=>name.endsWith(extension));
}
export function validateFiles(fileList,{accept=[],maxCount=1,maxBytes=40*1024*1024}={}){
 const files=Array.from(fileList||[]);
 if(!Number.isInteger(maxCount)||maxCount<1||!Number.isFinite(maxBytes)||maxBytes<0)throw new RangeError("Invalid file validation limits.");
 if(!files.length)throw new Error("Please choose a file first.");
 if(files.length>maxCount)throw new Error("You can select up to "+maxCount+" files.");
 for(const file of files){
  const name=String(file?.name||"").toLowerCase();
  if(!file||!Number.isFinite(file.size)||file.size<0)throw new Error((file?.name||"Selected file")+" has an invalid file size.");
  const type=String(file.type||"").toLowerCase();
  const allowed=!accept.length||accept.some(rule=>matchesFileType(file,name,type,rule));
  if(!allowed)throw new Error("Unsupported file type: "+(file.name||"selected file"));
  if(file.size>maxBytes)throw new Error((file.name||"File")+" is larger than the allowed file size.");
 }
 return files;
}
export function formatBytes(bytes){if(!Number.isFinite(bytes)||bytes<0)return "0 B";const units=["B","KB","MB","GB"];let n=bytes,i=0;while(n>=1024&&i<units.length-1){n/=1024;i++}return n.toFixed(i?1:0)+" "+units[i]}
