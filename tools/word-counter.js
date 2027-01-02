const segmenter=typeof Intl!=="undefined"&&Intl.Segmenter?new Intl.Segmenter(undefined,{granularity:"grapheme"}):null;
const sentenceSegmenter=typeof Intl!=="undefined"&&Intl.Segmenter?new Intl.Segmenter(undefined,{granularity:"sentence"}):null;
export function countText(text){
 const value=String(text??"");
 const words=(value.match(/[\p{L}\p{M}\p{N}]+(?:['’\-][\p{L}\p{M}\p{N}]+)*/gu)||[]).length;
 const characters=segmenter?[...segmenter.segment(value)].length:Array.from(value).length;
 const charactersNoSpaces=segmenter?[...segmenter.segment(value)].filter(x=>!/^\s+$/u.test(x.segment)).length:Array.from(value).filter(x=>!/\s/u.test(x)).length;
 const lines=value.split(/\r\n|\r|\n/u);let paragraphs=0,inParagraph=false;
 for(const line of lines){if(line.trim()){if(!inParagraph)paragraphs++;inParagraph=true}else inParagraph=false;}
 const sentenceText=value.replace(/\b(?:Mr|Mrs|Ms|Dr|Prof|Sr|Jr|St|vs|etc|e\.g|i\.e)\./giu,match=>match.replace(/\./gu,"\uE000")).replace(/(?<=\d)\.(?=\d)/gu,"\uE000");
 const sentences=sentenceSegmenter?[...sentenceSegmenter.segment(sentenceText)].filter(x=>x.segment.trim()&&/[\p{L}\p{M}\p{N}]/u.test(x.segment)).length:(value.match(/[^.!?]+(?:[!?]+|\.(?!\d))|[^.!?]+$/gu)||[]).filter(x=>x.trim()).length;
 return {words,characters,charactersNoSpaces,paragraphs,sentences};
}
export function mountWordCounter(container){
 const wrap=document.createElement("section");wrap.className="word-counter-tool";
 const label=document.createElement("label");label.className="word-counter-label";label.htmlFor="word-counter-input";label.textContent="Paste or type your text";
 const input=document.createElement("textarea");input.id="word-counter-input";input.className="word-counter-input";input.placeholder="Start typing or paste your text here...";input.rows=9;input.spellcheck=true;input.autocomplete="off";input.setAttribute("aria-describedby","word-counter-hint");
 const hint=document.createElement("p");hint.id="word-counter-hint";hint.className="word-counter-hint";hint.textContent="Counts update automatically as you type. Your text stays in this browser.";
 const grid=document.createElement("div");grid.className="word-counter-stats";grid.setAttribute("role","group");grid.setAttribute("aria-label","Live text statistics");
 const entries=[["words","Words"],["characters","Characters"],["charactersNoSpaces","Characters (no spaces)"],["sentences","Sentences"],["paragraphs","Paragraphs"]];
 const values={};
 entries.forEach(([key,title])=>{const card=document.createElement("div");card.className="word-counter-stat";const name=document.createElement("span");name.textContent=title;const value=document.createElement("strong");value.textContent="0";card.append(name,value);grid.append(card);values[key]=value});
 const clear=document.createElement("button");clear.type="button";clear.className="secondary-button";clear.textContent="Clear text";
 clear.addEventListener("click",()=>{input.value="";update();input.focus()});
 function update(){const counts=countText(input.value);for(const [key] of entries)values[key].textContent=counts[key].toLocaleString("en-IN");}
 input.addEventListener("input",update);
 wrap.append(label,input,hint,grid,clear);container.replaceChildren(wrap);update();
}

// Unicode sentence segmentation is used when available; fallback keeps decimal points inside numbers.
