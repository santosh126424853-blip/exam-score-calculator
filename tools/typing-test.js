const PASSAGES=Object.freeze({
 easy:[
  "Good habits make learning simple and help us improve a little every day. A regular routine gives us enough time to read, practise, and review our work. We should begin each task with a clear mind and focus on one thing at a time. Small steps may seem slow, but they build confidence and bring steady progress.",
  "A healthy routine helps us stay active and focused throughout the day. We should wake up on time, eat balanced meals, drink enough water, and take short breaks between tasks. Good planning makes difficult work easier because we know what needs attention first. Every day gives us another chance to learn something new.",
  "Success often begins with simple actions repeated every day. Set a clear goal, make a practical plan, and give your best effort to each task. Mistakes are a natural part of learning and can show us what to improve next. Stay calm, remain patient, and keep moving forward with confidence."
 ],
 medium:[
  "Consistency and discipline are the true keys to performing well in any competitive examination. A realistic timetable helps candidates divide their time between learning new topics, revising important concepts, and solving practice questions. Regular revision improves memory and makes it easier to recall facts during an examination. Candidates should analyse their mistakes instead of simply checking the final score.",
  "Successful preparation requires a clear timetable, reliable study material, and regular revision. Candidates should understand the basic concepts before moving to advanced questions because strong fundamentals make problem solving easier. Practising previous examination papers gives a better idea of question patterns and helps improve time management. After every practice session, review incorrect answers and note the topics that need more attention.",
  "Time management is an important skill during examinations. Read each question carefully, understand what is being asked, and avoid unnecessary delays. Begin with questions that you can solve confidently, then return to lengthy or difficult questions if time permits. Accuracy matters because careless mistakes can reduce an otherwise good score. A balanced approach to speed and accuracy helps candidates complete the paper with greater confidence."
 ],
 hard:[
  "A well-structured preparation strategy combines conceptual clarity, analytical reasoning, disciplined revision, and consistent evaluation of performance. Candidates should develop a thorough understanding of fundamental principles before attempting complex problems, as memorising isolated facts rarely supports flexible thinking. A carefully maintained record of errors can reveal recurring weaknesses and guide future study sessions. Sustainable progress depends on regular assessment, thoughtful correction, and a willingness to refine the preparation strategy.",
  "Competitive examinations reward accuracy as much as speed; therefore, candidates should strengthen fundamentals, interpret instructions precisely, and practise under realistic conditions. A useful study plan allocates time according to topic difficulty, personal performance, and the importance of each subject. Reviewing the reasoning behind an incorrect answer is more valuable than memorising the correct option alone. These habits support consistent and reliable performance.",
  "Effective problem solving depends on logical reasoning, careful observation, and the ability to distinguish relevant information from unnecessary details. Before choosing an approach, read the complete question and identify the conditions that must be satisfied. Break complicated tasks into manageable steps, verify intermediate results, and check whether the final answer is reasonable. A disciplined review process can gradually improve both confidence and accuracy."
 ]
});
export const TYPING_TEXT=PASSAGES.medium[0];
export const TYPING_DURATIONS=Object.freeze([60,120,300,600]);
export function getTypingPassage(level="medium",index=0){
 const list=PASSAGES[level]||PASSAGES.medium;
 return list[((Math.trunc(index)%list.length)+list.length)%list.length];
}
export function scoreTypingPassage(target,typed){
 const expected=String(target),actual=String(typed);
 let correctCharacters=0,wrongCharacters=0;
 for(let i=0;i<actual.length;i++){
  if(i<expected.length&&actual[i]===expected[i])correctCharacters++;
  else wrongCharacters++;
 }
 const typedWords=actual.trim()?actual.trim().split(/\s+/):[];
 const targetWords=expected.trim()?expected.trim().split(/\s+/):[];
 let correctWords=0,wrongWords=0;
 typedWords.forEach((word,i)=>{if(i<targetWords.length){if(word===targetWords[i])correctWords++;else wrongWords++;}});
 return {correctCharacters,wrongCharacters,typedCharacters:actual.length,correctWords,wrongWords,missedWords:Math.max(0,targetWords.length-typedWords.length),totalWords:targetWords.length};
}
export function calculateTypingSessionStats(correctCharacters,typedCharacters,elapsedSeconds){
 const elapsed=Math.max(0,Number(elapsedSeconds)||0);
 const correct=Math.max(0,Number(correctCharacters)||0);
 const typed=Math.max(0,Number(typedCharacters)||0);
 return {wpm:elapsed?Math.round(correct/5/(elapsed/60)):0,accuracy:typed?Math.round(correct/typed*100):100,correctCharacters:correct,wrongCharacters:Math.max(0,typed-correct)};
}
// Kept as a stable helper for existing integrations.
export function calculateTypingStats(target,typed,elapsedSeconds){
 const score=scoreTypingPassage(target,typed);
 const minutes=Math.max(1,Number(elapsedSeconds)||1)/60;
 return {correctCharacters:score.correctCharacters,typedCharacters:score.typedCharacters,accuracy:score.typedCharacters?Math.round(score.correctCharacters/score.typedCharacters*100):0,wpm:Math.round((score.correctCharacters/5)/minutes)};
}
export function mountTypingTest(container){
 let duration=120,level="medium",passageIndex=0,passage="",words=[],startedAt=0,timer=null,finished=false;
 let completedCorrectChars=0,completedTypedChars=0,completedCorrectWords=0,completedWrongWords=0,completedMissedWords=0;
 const el=(tag,cls,text)=>{const node=document.createElement(tag);if(cls)node.className=cls;if(text!==undefined)node.textContent=text;return node};
 const wrap=el("section","typing-tool");
 const controls=el("div","typing-controls");
 const durationLabel=el("label","","Test duration");
 const durationSelect=el("select");durationSelect.setAttribute("aria-label","Test duration");
 [[60,"1 minute"],[120,"2 minutes"],[300,"5 minutes"],[600,"10 minutes"]].forEach(([value,label])=>{const o=el("option","",label);o.value=String(value);durationSelect.append(o)});
 durationSelect.value=String(duration);
 const levelLabel=el("label","","Difficulty");
 const levelSelect=el("select");levelSelect.setAttribute("aria-label","Passage difficulty");
 [["easy","Easy"],["medium","Medium"],["hard","Hard"]].forEach(([value,label])=>{const o=el("option","",label);o.value=value;levelSelect.append(o)});
 levelSelect.value=level;
 durationLabel.append(durationSelect);levelLabel.append(levelSelect);
 const clock=el("div","typing-clock","02:00");clock.setAttribute("role","timer");clock.setAttribute("aria-label","Time remaining");
 controls.append(durationLabel,levelLabel,clock);
 const metrics=el("div","typing-metrics");
 const metric=(label,value)=>{const card=el("div","typing-metric");card.append(el("span","",label),el("strong","",value));metrics.append(card);return card.querySelector("strong")};
 const timeValue=metric("Time","02:00"),wpmValue=metric("WPM","0"),accuracyValue=metric("Accuracy","100%"),correctValue=metric("Correct words","0"),wrongValue=metric("Wrong words","0");
 const prompt=el("div","typing-prompt");prompt.setAttribute("aria-label","Typing passage");prompt.setAttribute("aria-live","off");
 const input=el("textarea","typing-input");input.rows=4;input.placeholder="Type the highlighted passage here. Press Space after each word.";input.setAttribute("aria-label","Type the passage shown above");input.autocomplete="off";input.spellcheck=false;
 const status=el("p","typing-status","Start typing to begin the timer. Finish each passage to continue.");
 const actions=el("div","typing-actions");
 const restart=el("button","secondary-button","Restart test");restart.type="button";
 const results=el("div","typing-results");results.setAttribute("aria-live","polite");
 actions.append(restart);wrap.append(controls,metrics,prompt,input,status,actions,results);container.replaceChildren(wrap);
 const fmt=n=>String(Math.floor(n/60)).padStart(2,"0")+":"+String(n%60).padStart(2,"0");
 const elapsed=()=>startedAt?Math.min(duration,(Date.now()-startedAt)/1000):0;
 function currentScore(){return scoreTypingPassage(passage,input.value)}
 function totals(){const s=currentScore();return {correctChars:completedCorrectChars+s.correctCharacters,typedChars:completedTypedChars+s.typedCharacters,correctWords:completedCorrectWords+s.correctWords,wrongWords:completedWrongWords+s.wrongWords,missedWords:completedMissedWords+s.missedWords}}
 function renderPassage(){
  prompt.replaceChildren();
  const typed=input.value;
  for(let i=0;i<passage.length;i++){
   const ch=passage[i],span=el("span","typing-char",ch===" "?" ":ch);
   if(i<typed.length)span.classList.add(typed[i]===ch?"is-correct":"is-wrong");
   else if(i===typed.length&&!finished)span.classList.add("is-current");
   prompt.append(span);
  }
  const current=prompt.querySelector(".is-current");
  if(current&&typeof current.scrollIntoView==="function")current.scrollIntoView({block:"nearest",inline:"nearest"});
 }
 function updateStats(){
  const t=totals(),stats=calculateTypingSessionStats(t.correctChars,t.typedChars,elapsed());
  const remaining=Math.max(0,duration-Math.floor(elapsed()));
  clock.textContent=fmt(remaining);timeValue.textContent=fmt(remaining);
  wpmValue.textContent=String(stats.wpm);accuracyValue.textContent=stats.accuracy+"%";
  correctValue.textContent=String(t.correctWords);wrongValue.textContent=String(t.wrongWords);
 }
 function stop(message){
  if(timer!==null){clearInterval(timer);timer=null}
  finished=true;input.disabled=true;durationSelect.disabled=false;levelSelect.disabled=false;
  status.textContent=message;renderPassage();updateStats();
  const t=totals(),stats=calculateTypingSessionStats(t.correctChars,t.typedChars,elapsed());
  results.replaceChildren();
  [["Net speed",stats.wpm+" WPM"],["Accuracy",stats.accuracy+"%"],["Correct words",t.correctWords],["Wrong words",t.wrongWords],["Missed words",t.missedWords],["Correct characters",t.correctChars],["Wrong characters",stats.wrongCharacters],["Duration",fmt(Math.round(elapsed()))]].forEach(([label,value])=>{
   const card=el("div","typing-stat");card.append(el("span","",label),el("strong","",String(value)));results.append(card);
  });
 }
 function tick(){updateStats();if(elapsed()>=duration)stop("Time is up. Review your result below.")}
 function nextPassage(){
  passageIndex++;passage=getTypingPassage(level,passageIndex);words=passage.split(/\s+/);
  input.value="";renderPassage();
 }
 function reset(){
  if(timer!==null)clearInterval(timer);timer=null;duration=Number(durationSelect.value);level=levelSelect.value;
  if(!TYPING_DURATIONS.includes(duration))duration=120;
  passageIndex=Math.floor(Math.random()*3);passage=getTypingPassage(level,passageIndex);words=passage.split(/\s+/);
  startedAt=0;finished=false;completedCorrectChars=0;completedTypedChars=0;completedCorrectWords=0;completedWrongWords=0;completedMissedWords=0;
  input.disabled=false;input.value="";durationSelect.disabled=false;levelSelect.disabled=false;
  clock.textContent=fmt(duration);timeValue.textContent=fmt(duration);wpmValue.textContent="0";accuracyValue.textContent="100%";correctValue.textContent="0";wrongValue.textContent="0";
  status.textContent="Start typing to begin the timer. Finish each passage to continue.";results.replaceChildren();renderPassage();
 }
 function onInput(){
  if(finished)return;
  const cleaned=input.value.replace(/[\r\n]+/g," ").replace(/ {2,}/g," ");
  if(cleaned!==input.value){const pos=input.selectionStart;input.value=cleaned;input.setSelectionRange(Math.min(pos,cleaned.length),Math.min(pos,cleaned.length))}
  if(input.value.length>passage.length+1)input.value=input.value.slice(0,passage.length+1);
  if(input.value.length&&!startedAt){startedAt=Date.now();durationSelect.disabled=true;levelSelect.disabled=true;timer=setInterval(tick,200)}
  const s=currentScore();renderPassage();updateStats();
  if(input.value.endsWith(" ")&&input.value.trim().split(/\s+/).length>=words.length){
   completedCorrectChars+=s.correctCharacters;completedTypedChars+=s.typedCharacters;
   completedCorrectWords+=s.correctWords;completedWrongWords+=s.wrongWords;
   nextPassage();updateStats();status.textContent="Passage completed. Continue with the next one.";
  }else if(startedAt)status.textContent="Keep going — your speed and accuracy update live.";
 }
 input.addEventListener("input",onInput);
 input.addEventListener("keydown",event=>{if(event.key==="Backspace"&&input.value.endsWith(" ")&&input.selectionStart===input.value.length&&input.selectionEnd===input.value.length)event.preventDefault()});
 restart.addEventListener("click",reset);
 durationSelect.addEventListener("change",reset);levelSelect.addEventListener("change",reset);
 reset();
 return ()=>{if(timer!==null)clearInterval(timer);timer=null;input.disabled=true};
}
