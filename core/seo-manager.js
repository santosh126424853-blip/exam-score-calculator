function setMeta(selector,attribute,value){
 let meta=document.querySelector(selector);
 if(!meta){meta=document.createElement("meta");const [name,key]=attribute;meta.setAttribute(name,key);document.head.append(meta)}
 meta.content=value;
}
export function setPageMetadata(title,description="Free online tools from ExamGati."){
 document.title=title;
 setMeta('meta[name="description"]',["name","description"],description);
 setMeta('meta[property="og:title"]',["property","og:title"],title);
 setMeta('meta[property="og:description"]',["property","og:description"],description);
 setMeta('meta[property="og:type"]',["property","og:type"],"website");
 setMeta('meta[property="og:url"]',["property","og:url"],new URL(window.location.pathname,window.location.origin).href);
 setMeta('meta[name="twitter:card"]',["name","twitter:card"],"summary");
 setMeta('meta[name="twitter:title"]',["name","twitter:title"],title);
 setMeta('meta[name="twitter:description"]',["name","twitter:description"],description);
 let canonical=document.querySelector('link[rel="canonical"]');
 if(!canonical){canonical=document.createElement("link");canonical.rel="canonical";document.head.append(canonical)}
 canonical.href=new URL(window.location.pathname,window.location.origin).href;
}
