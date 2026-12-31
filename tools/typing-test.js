export const TYPING_TEXT="Success comes from consistent effort and focused practice. Build your skills one step at a time, learn from mistakes, and keep improving every day. A calm mind and steady progress can help you achieve your goals.";
export function calculateTypingStats(target,typed,elapsedSeconds){
 const source=String(target),input=String(typed);
 let correct=0;
 for(let i=0;i<input.length;i++)if(source.length&&source[i%source.length]===input[i])correct++;
 const minutes=Math.max(1,Number(elapsedSeconds)||1)/60;
 const accuracy=input.length?Math.round(correct/input.length*100):0;
 const wpm=Math.round((correct/5)/minutes);
 return {correctCharacters:correct,typedCharacters:input.length,accuracy,wpm};
}
export function mountTypingTest(container){
 let duration=120,startedAt=0,remaining=duration,interval=null,finished=false;
 const wrap=document.createElement("div");wrap.className="typing-tool";
 const controls=document.createElement("div");controls.className="typing-controls";
 const durationLabel=document.createElement("label");durationLabel.htmlFor="typing-duration";durationLabel.textContent="Test duration";
 const select=document.createElement("select");select.id="typing-duration";
 [[120,"2 minutes"],[300,"5 minutes"],[600,"10 minutes"]].forEach(([value,label])=>{const option=document.createElement("option");option.value=String(value);option.textContent=label;select.append(option)});
 const clock=document.createElement("div");clock.className="typing-clock";clock.setAttribute("aria-live","off");clock.textContent="02:00";
 controls.append(durationLabel,select,clock);
 const prompt=document.createElement("p");prompt.className="typing-prompt";prompt.textContent=TYPING_TEXT+" (When you reach the end, continue again from the beginning.)";
 const input=document.createElement("textarea");input.className="typing-input";input.rows=5;input.placeholder="Start typing the passage. When you reach the end, continue again from the beginning. The timer starts with your first character.";input.setAttribute("aria-label","Type the text shown above");input.autocomplete="off";input.spellcheck=false;
 const status=document.createElement("p");status.className="typing-status";status.setAttribute("aria-live","polite");status.textContent="Ready when you are.";
 const actions=document.createElement("div");actions.className="typing-actions";
 const reset=document.createElement("button");reset.type="button";reset.className="secondary-button";reset.textContent="Restart test";
 const results=document.createElement("div");results.className="typing-results";results.setAttribute("aria-live","polite");
 actions.append(reset);wrap.append(controls,prompt,input,status,actions,results);container.replaceChildren(wrap);
 const format=seconds=>String(Math.floor(seconds/60)).padStart(2,"0")+":"+String(seconds%60).padStart(2,"0");
 function stop(){if(interval!==null){clearInterval(interval);interval=null}}
 function finish(){
  stop();finished=true;input.disabled=true;select.disabled=false;
  const elapsed=Math.max(1,Math.round((Date.now()-startedAt)/1000));
  const stats=calculateTypingStats(TYPING_TEXT,input.value,elapsed);
  results.replaceChildren();
  [["Speed",stats.wpm+" WPM"],["Accuracy",stats.accuracy+"%"],["Correct characters",String(stats.correctCharacters)]].forEach(([name,value])=>{const item=document.createElement("div");item.className="typing-stat";const label=document.createElement("span");label.textContent=name;const strong=document.createElement("strong");strong.textContent=value;item.append(label,strong);results.append(item)});
  status.textContent="Test completed.";
 }
 function tick(){remaining=Math.max(0,duration-Math.floor((Date.now()-startedAt)/1000));clock.textContent=format(remaining);if(remaining===0)finish()}
 function resetTest(){
  stop();duration=Number(select.value);remaining=duration;startedAt=0;finished=false;input.disabled=false;input.value="";select.disabled=false;clock.textContent=format(duration);status.textContent="Ready when you are.";results.replaceChildren();
 }
 select.addEventListener("change",resetTest);
 input.addEventListener("input",()=>{
  if(finished)return;
  if(!startedAt&&input.value.length){startedAt=Date.now();select.disabled=true;status.textContent="Test in progress…";interval=setInterval(tick,250)}
  if(startedAt){const typed=input.value.length;status.textContent=typed+" characters typed · keep going";}
 });
 reset.addEventListener("click",resetTest);
 return ()=>{stop();input.disabled=true};
}