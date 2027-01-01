export function createAbortError(){return new DOMException("The operation was cancelled.","AbortError")}
export async function loadPdfDocument(file,getDocument,signal,errorMessage="This PDF could not be opened. It may be damaged or password-protected."){
 if(signal?.aborted)throw createAbortError();
 const data=await file.arrayBuffer();
 if(signal?.aborted)throw createAbortError();
 const task=getDocument({data});let destroyPromise=null;
 const destroy=()=>destroyPromise??=(async()=>{await task.destroy()})();
 const cancelLoading=()=>{void destroy().catch(()=>{})};
 signal?.addEventListener("abort",cancelLoading,{once:true});
 try{
  const doc=await task.promise;
  if(signal?.aborted){await destroy().catch(()=>{});throw createAbortError()}
  return doc;
 }catch(error){
  try{await destroy()}catch{}
  if(signal?.aborted)throw createAbortError();
  throw new Error(errorMessage);
 }finally{signal?.removeEventListener("abort",cancelLoading)}
}
