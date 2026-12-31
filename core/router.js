export function createRouter(onRoute){
 const read=()=>location.pathname.replace(/\\/+$/,"")||"/";
 const navigate=path=>{if(!path||typeof path!=="string")return;if(location.pathname!==path)history.pushState({path},"",path);onRoute(read());window.scrollTo({top:0,behavior:"instant"})};
 const start=()=>{onRoute(read());window.addEventListener("popstate",()=>onRoute(read()))};
 return {navigate,start,current:read};
}