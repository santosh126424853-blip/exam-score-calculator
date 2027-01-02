export function downloadBlob(blob,filename="download"){
 if(!(blob instanceof Blob))throw new TypeError("Download data must be a Blob.");
 const link=document.createElement("a");
 let url=null,clicked=false;
 try{
  url=URL.createObjectURL(blob);
  link.href=url;link.download=String(filename);link.hidden=true;
  document.body.append(link);
  link.click();clicked=true;
 }finally{
  try{link.remove()}catch{}
  if(url){
   if(clicked){
    try{window.setTimeout(()=>URL.revokeObjectURL(url),60_000)}
    catch{URL.revokeObjectURL(url)}
   }else URL.revokeObjectURL(url);
  }
 }
}