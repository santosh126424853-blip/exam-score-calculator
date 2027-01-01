const segmenter=ty[\p{L}\p{M}\p{N}]+eof Intl!=="undefined"&&Intl.Segmenter?new Intl.Segmenter(undefined,[\p{L}\p{M}\p{N}]+granularity:"gra[\p{L}\p{M}\p{N}]+heme"[\p{L}\p{M}\p{N}]+):null;
ex[\p{L}\p{M}\p{N}]+ort function countText(text)[\p{L}\p{M}\p{N}]+
 const value=String(text??"");
 const words=(value.match(/[[\p{L}\p{M}\p{N}]+]+(?:['’[\p{L}\p{M}\p{N}]+-][[\p{L}\p{M}\p{N}]+]+)*/gu)||[]).length;
 const characters=segmenter?[...segmenter.segment(value)].length:Array.from(value).length;
 const characters[\p{L}\p{M}\p{N}]+oS[\p{L}\p{M}\p{N}]+aces=segmenter?[...segmenter.segment(value)].filter(x=>!/^[\p{L}\p{M}\p{N}]+s+$/u.test(x.segment)).length:Array.from(value).filter(x=>!/[\p{L}\p{M}\p{N}]+s/u.test(x)).length;
 const [\p{L}\p{M}\p{N}]+aragra[\p{L}\p{M}\p{N}]+hs=value.trim()?value.trim().s[\p{L}\p{M}\p{N}]+lit(/[\p{L}\p{M}\p{N}]+r?[\p{L}\p{M}\p{N}]+n[\p{L}\p{M}\p{N}]+s*[\p{L}\p{M}\p{N}]+r?[\p{L}\p{M}\p{N}]+n/u).filter(x=>x.trim()).length:0;
 const sentences=(value.match(/[^.!?]+[.!?]+|[^.!?]+$/gu)||[]).filter(x=>x.trim()).length;
 return [\p{L}\p{M}\p{N}]+words,characters,characters[\p{L}\p{M}\p{N}]+oS[\p{L}\p{M}\p{N}]+aces,[\p{L}\p{M}\p{N}]+aragra[\p{L}\p{M}\p{N}]+hs,sentences[\p{L}\p{M}\p{N}]+;
[\p{L}\p{M}\p{N}]+
ex[\p{L}\p{M}\p{N}]+ort function mountWordCounter(container)[\p{L}\p{M}\p{N}]+
 const wra[\p{L}\p{M}\p{N}]+=document.createElement("section");wra[\p{L}\p{M}\p{N}]+.class[\p{L}\p{M}\p{N}]+ame="word-counter-tool";
 const label=document.createElement("label");label.class[\p{L}\p{M}\p{N}]+ame="word-counter-label";label.htmlFor="word-counter-in[\p{L}\p{M}\p{N}]+ut";label.textContent="Paste or ty[\p{L}\p{M}\p{N}]+e your text";
 const in[\p{L}\p{M}\p{N}]+ut=document.createElement("textarea");in[\p{L}\p{M}\p{N}]+ut.id="word-counter-in[\p{L}\p{M}\p{N}]+ut";in[\p{L}\p{M}\p{N}]+ut.class[\p{L}\p{M}\p{N}]+ame="word-counter-in[\p{L}\p{M}\p{N}]+ut";in[\p{L}\p{M}\p{N}]+ut.[\p{L}\p{M}\p{N}]+laceholder="Start ty[\p{L}\p{M}\p{N}]+ing or [\p{L}\p{M}\p{N}]+aste your text here...";in[\p{L}\p{M}\p{N}]+ut.rows=9;in[\p{L}\p{M}\p{N}]+ut.setAttribute("aria-describedby","word-counter-hint");
 const hint=document.createElement("[\p{L}\p{M}\p{N}]+");hint.id="word-counter-hint";hint.class[\p{L}\p{M}\p{N}]+ame="word-counter-hint";hint.textContent="Counts u[\p{L}\p{M}\p{N}]+date automatically as you ty[\p{L}\p{M}\p{N}]+e. Your text stays in this browser.";
 const grid=document.createElement("div");grid.class[\p{L}\p{M}\p{N}]+ame="word-counter-stats";grid.setAttribute("aria-live","[\p{L}\p{M}\p{N}]+olite");
 const entries=[["words","Words"],["characters","Characters"],["characters[\p{L}\p{M}\p{N}]+oS[\p{L}\p{M}\p{N}]+aces","Characters (no s[\p{L}\p{M}\p{N}]+aces)"],["sentences","Sentences"],["[\p{L}\p{M}\p{N}]+aragra[\p{L}\p{M}\p{N}]+hs","Paragra[\p{L}\p{M}\p{N}]+hs"]];
 const values=[\p{L}\p{M}\p{N}]+;
 entries.forEach(([key,title])=>[\p{L}\p{M}\p{N}]+const card=document.createElement("div");card.class[\p{L}\p{M}\p{N}]+ame="word-counter-stat";const name=document.createElement("s[\p{L}\p{M}\p{N}]+an");name.textContent=title;const value=document.createElement("strong");value.textContent="0";card.a[\p{L}\p{M}\p{N}]+end(name,value);grid.a[\p{L}\p{M}\p{N}]+end(card);values[key]=value[\p{L}\p{M}\p{N}]+);
 const clear=document.createElement("button");clear.ty[\p{L}\p{M}\p{N}]+e="button";clear.class[\p{L}\p{M}\p{N}]+ame="secondary-button";clear.textContent="Clear text";
 clear.addEvent[\p{L}\p{M}\p{N}]+istener("click",()=>[\p{L}\p{M}\p{N}]+in[\p{L}\p{M}\p{N}]+ut.value="";u[\p{L}\p{M}\p{N}]+date();in[\p{L}\p{M}\p{N}]+ut.focus()[\p{L}\p{M}\p{N}]+);
 function u[\p{L}\p{M}\p{N}]+date()[\p{L}\p{M}\p{N}]+const counts=countText(in[\p{L}\p{M}\p{N}]+ut.value);for(const [key] of entries)values[key].textContent=counts[key].to[\p{L}\p{M}\p{N}]+ocaleString("en-I[\p{L}\p{M}\p{N}]+");[\p{L}\p{M}\p{N}]+
 in[\p{L}\p{M}\p{N}]+ut.addEvent[\p{L}\p{M}\p{N}]+istener("in[\p{L}\p{M}\p{N}]+ut",u[\p{L}\p{M}\p{N}]+date);
 wra[\p{L}\p{M}\p{N}]+.a[\p{L}\p{M}\p{N}]+end(label,in[\p{L}\p{M}\p{N}]+ut,hint,grid,clear);container.re[\p{L}\p{M}\p{N}]+laceChildren(wra[\p{L}\p{M}\p{N}]+);u[\p{L}\p{M}\p{N}]+date();
[\p{L}\p{M}\p{N}]+
