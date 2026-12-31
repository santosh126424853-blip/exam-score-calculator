export function setPageMetadata(title,description="Free online tools from ExamGati."){
 document.title=title;
 let meta=document.querySelector('meta[name="description"]');
 if(!meta){meta=document.createElement("meta");meta.name="description";document.head.append(meta)}
 meta.content=description;
}