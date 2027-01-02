const MAX_VALUE=1e15;
function finiteNumber(value,label){
 const n=Number(value);
 if(value===null||value===undefined||String(value).trim()===""||!Number.isFinite(n)||Math.abs(n)>MAX_VALUE)throw new Error(label+" must be a valid number.");
 return n;
}
export function calculatePercentage(mode,firstValue,secondValue){
 const first=finiteNumber(firstValue,"First value");
 const second=finiteNumber(secondValue,"Second value");
 let value,label;
 if(mode==="of"){value=first/100*second;label=first+"% of "+second;}
 else if(mode==="is-what"){
  if(second===0)throw new Error("The total cannot be zero.");
  value=first/second*100;label=first+" is what percent of "+second;
 }else if(mode==="change"){
  if(first===0)throw new Error("The original value cannot be zero.");
  value=(second-first)/Math.abs(first)*100;label="Percentage change";
 }else throw new Error("Choose a valid calculation.");
 if(!Number.isFinite(value)||Math.abs(value)>MAX_VALUE)throw new Error("The result is outside the supported range.");
 return {value:Object.is(value,-0)?0:value,label};
}
export function mountPercentageCalculator(container){
 const wrap=document.createElement("form");wrap.className="percentage-tool";wrap.noValidate=true;
 const modeLabel=document.createElement("label");modeLabel.className="percentage-field";modeLabel.htmlFor="percentage-mode";modeLabel.textContent="Calculation";
 const mode=document.createElement("select");mode.id="percentage-mode";
 [["of","What is X% of Y?"],["is-what","X is what percent of Y?"],["change","Percentage increase or decrease"]].forEach(([value,label])=>{const o=document.createElement("option");o.value=value;o.textContent=label;mode.append(o)});
 modeLabel.append(mode);
 const fields=document.createElement("div");fields.className="percentage-fields";
 const makeField=(id,labelText)=>{const label=document.createElement("label");label.className="percentage-field";label.htmlFor=id;label.append(document.createTextNode(labelText));const input=document.createElement("input");input.id=id;input.type="number";input.inputMode="decimal";input.step="any";input.min=String(-MAX_VALUE);input.max=String(MAX_VALUE);input.required=true;input.placeholder="Enter a number";label.append(input);fields.append(label);return input};
 const first=makeField("percentage-first","Percentage (X)");const second=makeField("percentage-second","Number (Y)");
 const submit=document.createElement("button");submit.type="submit";submit.className="primary-button";submit.textContent="Calculate";
 const error=document.createElement("p");error.className="form-error";error.setAttribute("role","alert");
 const result=document.createElement("section");result.className="percentage-result";result.setAttribute("aria-live","polite");
 function updateLabels(){const change=mode.value==="change";fields.children[0].firstChild.textContent=change?"Original value":"Percentage (X)";fields.children[1].firstChild.textContent=change?"New value":"Number (Y)";first.placeholder=change?"e.g. 100":"Enter a number";second.placeholder=change?"e.g. 125":"Enter a number";result.replaceChildren();error.textContent=""}
 mode.addEventListener("change",updateLabels);
 [first,second].forEach(input=>input.addEventListener("input",()=>{error.textContent="";result.replaceChildren()}));
 wrap.addEventListener("submit",event=>{event.preventDefault();error.textContent="";result.replaceChildren();try{const answer=calculatePercentage(mode.value,first.value,second.value);if(!Number.isFinite(answer.value))throw new Error("The result is outside the supported range.");const heading=document.createElement("span");heading.textContent=answer.label;const value=document.createElement("strong");value.textContent=Number(answer.value.toFixed(8)).toLocaleString("en-IN",{maximumFractionDigits:8})+(mode.value==="of"?"":"%");result.append(heading,value)}catch(err){error.textContent=err.message}});
 const note=document.createElement("p");note.className="percentage-calculation-note";note.textContent="Percentage change uses the absolute original value as its baseline. Negative inputs are allowed. Results are estimates rounded for display to up to 8 decimal places.";wrap.append(modeLabel,fields,submit,error,note);container.replaceChildren(wrap,result);updateLabels();
}
