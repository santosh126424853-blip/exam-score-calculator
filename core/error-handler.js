let lastMessage="";
export function showError(error){
 const message=error instanceof Error?error.message:String(error||"Unexpected error");
 if(message===lastMessage)return;
 lastMessage=message;
 const region=document.querySelector("#toast-region");
 if(!region){console.error(error);lastMessage="";return}
 const item=document.createElement("div");
 item.className="toast";
 item.textContent="Something went wrong. Please try again.";
 region.replaceChildren(item);
 window.setTimeout(()=>{if(item.isConnected)item.remove();lastMessage=""},4500);
}