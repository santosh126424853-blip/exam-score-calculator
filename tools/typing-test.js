const PASSAGE_BANK=Object.freeze([
 {id:"constitution",topic:"Indian Polity",level:"medium",text:"The Constitution of India came into effect on 26 January 1950. It establishes the framework of government and defines the powers of its institutions. Fundamental Rights protect individual freedoms, while Directive Principles guide the state in making public policy. The Constitution also provides for an independent judiciary, federal features and a parliamentary system."},
 {id:"railways",topic:"Railway Awareness",level:"easy",text:"Indian Railways is one of the largest rail networks in the world. It connects cities, towns and villages and supports the movement of passengers and goods. Railway stations are important centres of local activity. Safety, punctuality, clean platforms and better passenger information remain important goals for railway services."},
 {id:"rbi",topic:"Banking Awareness",level:"medium",text:"The Reserve Bank of India is the country's central bank. It issues currency notes, manages monetary policy and regulates important parts of the banking system. The repo rate is the rate at which the central bank lends short-term funds to eligible banks. Changes in policy rates can influence borrowing costs and economic activity."},
 {id:"isro",topic:"Science and Technology",level:"medium",text:"India's space programme uses satellites for communication, weather forecasting, navigation and disaster management. The Indian Space Research Organisation develops launch vehicles and spacecraft for scientific and practical missions. Space research also encourages innovation in materials, electronics and computing, while international cooperation helps scientists share knowledge and technical experience."},
 {id:"environment",topic:"Environment",level:"easy",text:"Biodiversity refers to the variety of living organisms found on Earth. Forests, wetlands, grasslands and oceans provide habitats for plants and animals. Protecting natural habitats helps maintain ecological balance, supports food chains and safeguards resources used by people. Conservation efforts include restoring forests, reducing pollution and using water responsibly."},
 {id:"economy",topic:"Indian Economy",level:"hard",text:"A government budget presents the estimated receipts and expenditure for a financial year. Revenue receipts generally do not create liabilities, whereas capital receipts may include borrowings. Fiscal deficit indicates the gap between total expenditure and receipts excluding borrowings. Understanding these terms helps candidates interpret economic reports and public finance discussions."},
 {id:"digital",topic:"Current Affairs and News",level:"medium",text:"Digital public services are changing how citizens access information and complete routine tasks. Online platforms can reduce paperwork, improve transparency and make services available beyond office hours. Their success depends on reliable connectivity, clear instructions, data protection and support for people who are less familiar with digital technology."},
 {id:"health",topic:"Current Affairs and News",level:"easy",text:"Public health programmes often focus on prevention, early detection and awareness. Clean drinking water, vaccination, sanitation and balanced nutrition can reduce the risk of many illnesses. Community health workers help connect families with local services. Reliable information and timely medical support are important for healthier communities."},
 {id:"climate",topic:"Environment",level:"hard",text:"Climate resilience means preparing communities and infrastructure for the effects of changing weather patterns. Early warning systems, water conservation, heat action plans and climate-resilient agriculture can reduce risks. Local planning is essential because the effects of droughts, floods and extreme heat vary across regions and population groups."},
 {id:"report",topic:"Current Affairs and News",level:"medium",text:"A recent public discussion on urban transport highlighted the need for safer roads, dependable public buses and better walking facilities. Transport planning affects air quality, travel time and access to jobs or education. Experts often recommend combining infrastructure improvements with reliable data and public participation."},
 {id:"history",topic:"History",level:"easy",text:"The Indian national movement involved people from many regions and backgrounds. Leaders, workers, students, farmers and writers contributed through public meetings, social reform and mass movements. The freedom struggle developed over many decades and included different methods of protest, debate and organisation before independence in 1947."},
 {id:"science",topic:"General Science",level:"medium",text:"Scientific investigation begins with observation and a question that can be tested. Researchers collect evidence, compare results and repeat experiments to check reliability. A useful explanation must agree with available evidence and remain open to revision when new findings emerge. This method is important in physics, chemistry, biology and everyday problem solving."}
]);
export const TYPING_TEXT=PASSAGE_BANK[0].text;
export const TYPING_DURATIONS=Object.freeze([60,120,300,600,900]);
export const TYPING_TOPICS=Object.freeze(["All topics",...new Set(PASSAGE_BANK.map(p=>p.topic))]);
export function getTypingPassage(level="medium",index=0){
 const pool=PASSAGE_BANK.filter(p=>level==="all"||p.level===level);
 const list=pool.length?pool:PASSAGE_BANK;
 return list[((Math.trunc(index)%list.length)+list.length)%list.length].text;
}
export function createTypingPassageQueue(duration=120,topic="All topics",random=Math.random,level="all",previousId=""){
 const count=({60:1,120:2,300:5,600:10,900:12})[duration]||2;
 const topicPool=PASSAGE_BANK.filter(p=>topic==="All topics"||p.topic===topic);
 const base=topicPool.length?topicPool:PASSAGE_BANK;
 const levelPool=level==="all"?base:base.filter(p=>p.level===level);
 const source=levelPool.length?levelPool:base;
 const shuffled=[...source];
 for(let i=shuffled.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]]}
 if(previousId&&shuffled.length>1&&shuffled[0].id===previousId){const swap=shuffled.findIndex((item,index)=>index>0&&item.id!==previousId);if(swap>0)[shuffled[0],shuffled[swap]]=[shuffled[swap],shuffled[0]]}
 return shuffled.slice(0,Math.min(count,shuffled.length));
}
export function scoreTypingPassage(target,typed){
 const expected=String(target),actual=String(typed).replace(/\\s+$/,"");
 let correctCharacters=0,wrongCharacters=0;
 for(let i=0;i<actual.length;i++){if(i<expected.length&&actual[i]===expected[i])correctCharacters++;else wrongCharacters++}
 const typedWords=actual.trim()?actual.trim().split(/\s+/):[],targetWords=expected.trim()?expected.trim().split(/\s+/):[];
 let correctWords=0,wrongWords=0;
 typedWords.forEach((word,i)=>{if(i<targetWords.length){if(word===targetWords[i])correctWords++;else wrongWords++}});
 return {correctCharacters,wrongCharacters,typedCharacters:actual.length,correctWords,wrongWords,missedWords:Math.max(0,targetWords.length-typedWords.length),totalWords:targetWords.length};
}
export function calculateTypingSessionStats(correctCharacters,typedCharacters,elapsedSeconds){
 const finiteNonNegative=value=>{const number=Number(value);return Number.isFinite(number)?Math.max(0,number):0};
 const elapsed=finiteNonNegative(elapsedSeconds),typed=finiteNonNegative(typedCharacters),correct=Math.min(typed,finiteNonNegative(correctCharacters));
 return {wpm:elapsed?Math.round(correct/5/(elapsed/60)):0,accuracy:typed?Math.min(100,Math.round(correct/typed*100)):100,correctCharacters:correct,wrongCharacters:typed-correct};
}
export function calculateTypingStats(target,typed,elapsedSeconds){
 const score=scoreTypingPassage(target,typed),minutes=Math.max(1,Number(elapsedSeconds)||1)/60;
 return {correctCharacters:score.correctCharacters,typedCharacters:score.typedCharacters,accuracy:score.typedCharacters?Math.round(score.correctCharacters/score.typedCharacters*100):0,wpm:Math.round((score.correctCharacters/5)/minutes)};
}
export function mountTypingTest(container){
 let duration=120,topic="All topics",level="all",queue=[],queueIndex=0,passage="",startedAt=0,timer=null,finished=false,lastScrolledWord=-1;
 let completedCorrectChars=0,completedTypedChars=0,completedCorrectWords=0,completedWrongWords=0,completedMissedWords=0;
 const el=(tag,cls,text)=>{const node=document.createElement(tag);if(cls)node.className=cls;if(text!==undefined)node.textContent=text;return node};
 const wrap=el("section","typing-tool"),controls=el("div","typing-controls");
 const durationLabel=el("label","","Test duration"),durationSelect=el("select");durationSelect.setAttribute("aria-label","Test duration");
 [[60,"1 minute"],[120,"2 minutes"],[300,"5 minutes"],[600,"10 minutes"],[900,"15 minutes"]].forEach(([v,l])=>{const o=el("option","",l);o.value=String(v);durationSelect.append(o)});
 const topicLabel=el("label","","Passage topic"),topicSelect=el("select");topicSelect.setAttribute("aria-label","Passage topic");
 TYPING_TOPICS.forEach(t=>{const o=el("option","",t);o.value=t;topicSelect.append(o)});
 const levelLabel=el("label","","Difficulty"),levelSelect=el("select");levelSelect.setAttribute("aria-label","Passage difficulty");
 [["all","All levels"],["easy","Easy"],["medium","Medium"],["hard","Hard"]].forEach(([v,l])=>{const o=el("option","",l);o.value=v;levelSelect.append(o)});
 durationLabel.append(durationSelect);topicLabel.append(topicSelect);levelLabel.append(levelSelect);
 const clock=el("div","typing-clock","02:00");clock.setAttribute("role","timer");clock.setAttribute("aria-label","Time remaining");
 controls.append(durationLabel,topicLabel,levelLabel,clock);
 const metrics=el("div","typing-metrics");
 const metric=(label,value)=>{const card=el("div","typing-metric");card.append(el("span","",label),el("strong","",value));metrics.append(card);return card.querySelector("strong")};
 const timeValue=metric("Time","02:00"),wpmValue=metric("WPM","0"),accuracyValue=metric("Accuracy","100%"),correctValue=metric("Correct words","0"),wrongValue=metric("Wrong words","0");
 const passageHeading=el("div","typing-passage-heading"),topicValue=el("span","typing-topic","Exam practice"),progressValue=el("span","typing-progress","Passage 1");
 passageHeading.append(topicValue,progressValue);
 const prompt=el("div","typing-prompt");prompt.setAttribute("aria-label","Typing passage");prompt.setAttribute("aria-live","off");
 const input=el("textarea","typing-input");input.rows=4;input.placeholder="Type the passage shown above. The timer starts with your first character.";input.setAttribute("aria-label","Type the passage shown above");input.autocomplete="off";input.spellcheck=false;
 const status=el("p","typing-status","A random exam-oriented passage will appear. Start typing to begin.");
 const actions=el("div","typing-actions"),restart=el("button","secondary-button","Restart test");restart.type="button";
 const results=el("div","typing-results");results.setAttribute("aria-live","polite");
 actions.append(restart);wrap.append(controls,metrics,passageHeading,prompt,input,status,actions,results);container.replaceChildren(wrap);
 const fmt=n=>String(Math.floor(n/60)).padStart(2,"0")+":"+String(n%60).padStart(2,"0");
 const elapsed=()=>startedAt?Math.min(duration,(Date.now()-startedAt)/1000):0;
 function currentScore(){return scoreTypingPassage(passage,input.value)}
 function totals(){const s=currentScore();return {correctChars:completedCorrectChars+s.correctCharacters,typedChars:completedTypedChars+s.typedCharacters,correctWords:completedCorrectWords+s.correctWords,wrongWords:completedWrongWords+s.wrongWords,missedWords:completedMissedWords+s.missedWords}}
 function setPassage(item){passage=item.text;topicValue.textContent=item.topic;progressValue.textContent="Passage "+(queueIndex+1);input.value="";lastScrolledWord=-1;renderPassage()}
 function renderPassage(){
  prompt.replaceChildren();
  const typed=input.value;let offset=0,wordIndex=0,currentWord=null;
  const tokens=passage.split(/(\s+)/);
  tokens.forEach(token=>{
   if(!token)return;
   if(/^\s+$/.test(token)){prompt.append(document.createTextNode(token));offset+=token.length;return}
   const word=el("span","typing-word");
   for(let i=0;i<token.length;i++){
    const ch=el("span","typing-char",token[i]);
    const pos=offset+i;
    if(pos<typed.length)ch.classList.add(typed[pos]===passage[pos]?"is-correct":"is-wrong");
    else if(pos===typed.length&&!finished){ch.classList.add("is-current");currentWord=word;word.classList.add("is-active")}
    word.append(ch);
   }
   word.dataset.wordIndex=String(wordIndex++);
   prompt.append(word);offset+=token.length;
  });
  if(currentWord){
   const idx=Number(currentWord.dataset.wordIndex);
   if(idx!==lastScrolledWord){
    const box=prompt.getBoundingClientRect(),item=currentWord.getBoundingClientRect();
    if(item.bottom>box.bottom-18)prompt.scrollTop+=item.bottom-box.bottom+24;
    else if(item.top<box.top+18)prompt.scrollTop-=box.top+18-item.top;
    lastScrolledWord=idx;
   }
  }
 }
 function updateStats(){
  const t=totals(),stats=calculateTypingSessionStats(t.correctChars,t.typedChars,elapsed()),remaining=Math.max(0,duration-Math.floor(elapsed()));
  clock.textContent=fmt(remaining);timeValue.textContent=fmt(remaining);wpmValue.textContent=String(stats.wpm);accuracyValue.textContent=stats.accuracy+"%";correctValue.textContent=String(t.correctWords);wrongValue.textContent=String(t.wrongWords);
 }
 function stop(message){
  if(timer!==null){clearInterval(timer);timer=null}
  finished=true;input.disabled=true;durationSelect.disabled=false;topicSelect.disabled=false;levelSelect.disabled=false;status.textContent=message;renderPassage();updateStats();
  const t=totals(),stats=calculateTypingSessionStats(t.correctChars,t.typedChars,elapsed());results.replaceChildren();
  [["Net speed",stats.wpm+" WPM"],["Accuracy",stats.accuracy+"%"],["Correct words",t.correctWords],["Wrong words",t.wrongWords],["Missed words",t.missedWords],["Correct characters",t.correctChars],["Wrong characters",stats.wrongCharacters],["Duration",fmt(Math.round(elapsed()))]].forEach(([label,value])=>{const card=el("div","typing-stat");card.append(el("span","",label),el("strong","",String(value)));results.append(card)});
 }
 function tick(){updateStats();if(elapsed()>=duration)stop("Time is up. Review your result below.")}
 function nextPassage(){
  const previousId=queue[queueIndex]?.id||"";
  queueIndex++;
  if(queueIndex>=queue.length){queue=createTypingPassageQueue(duration,topic,Math.random,level,previousId);queueIndex=0}
  setPassage(queue[queueIndex]);
 }
 function reset(){
  if(timer!==null)clearInterval(timer);timer=null;duration=Number(durationSelect.value);topic=topicSelect.value;level=levelSelect.value;
  if(!TYPING_DURATIONS.includes(duration))duration=120;
  queue=createTypingPassageQueue(duration,topic,Math.random,level);queueIndex=0;startedAt=0;finished=false;
  completedCorrectChars=0;completedTypedChars=0;completedCorrectWords=0;completedWrongWords=0;completedMissedWords=0;
  input.disabled=false;durationSelect.disabled=false;topicSelect.disabled=false;levelSelect.disabled=false;clock.textContent=fmt(duration);
  timeValue.textContent=fmt(duration);wpmValue.textContent="0";accuracyValue.textContent="100%";correctValue.textContent="0";wrongValue.textContent="0";
  status.textContent="Random exam-oriented passages. Your time starts with the first character.";results.replaceChildren();setPassage(queue[0]);
 }
 function onInput(){
  if(finished)return;
  const cleaned=input.value.replace(/[\r\n]+/g," ").replace(/ {2,}/g," ");
  if(cleaned!==input.value){const pos=input.selectionStart;input.value=cleaned;input.setSelectionRange(Math.min(pos,cleaned.length),Math.min(pos,cleaned.length))}
  if(input.value.length>passage.length+1)input.value=input.value.slice(0,passage.length+1);
  if(input.value.length&&!startedAt){startedAt=Date.now();durationSelect.disabled=true;topicSelect.disabled=true;levelSelect.disabled=true;timer=setInterval(tick,200)}
  const s=currentScore();
  if(input.value.endsWith(" ")&&input.value.trim().split(/\s+/).length>=passage.trim().split(/\s+/).length){
   completedCorrectChars+=s.correctCharacters;completedTypedChars+=s.typedCharacters;completedCorrectWords+=s.correctWords;completedWrongWords+=s.wrongWords;
   completedMissedWords+=Math.max(0,s.totalWords-s.correctWords-s.wrongWords);nextPassage();
  }else renderPassage();
  updateStats();
  if(startedAt)status.textContent="Live speed and accuracy are updating. Keep the current word in view.";
 }
 input.addEventListener("input",onInput);
 restart.addEventListener("click",reset);durationSelect.addEventListener("change",reset);topicSelect.addEventListener("change",reset);levelSelect.addEventListener("change",reset);
 reset();
 return ()=>{if(timer!==null)clearInterval(timer);timer=null;input.disabled=true};
}
