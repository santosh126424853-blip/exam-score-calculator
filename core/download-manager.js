export function downloadBlob(blob,filename="download"){
 if(!(blob instanceof Blob))throw new TypeError("Download data must be a Blob.");
 const url=URL.createObjectURL(blob);
 const link=document.createElement("a");
 let clicked=false;
 try{
  link.href=url;link.download=String(filename);link.hidden=true;
  document.body.append(link);link.click();clicked=true;
 }finally{
  link.remove();
  if(clicked)window.setTimeout(()=>URL.revokeObjectURL(url),60_000);
  else URL.revokeObjectURL(url);
 }
}