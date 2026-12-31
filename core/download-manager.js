export function downloadBlob(blob,filename="download"){
 if(!(blob instanceof Blob))throw new TypeError("Download data must be a Blob.");
 const url=URL.createObjectURL(blob);
 const link=document.createElement("a");
 link.href=url;link.download=String(filename);link.hidden=true;
 document.body.append(link);link.click();link.remove();
 window.setTimeout(()=>URL.revokeObjectURL(url),1500);
}