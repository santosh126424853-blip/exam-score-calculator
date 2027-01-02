const DAY_MS=86400000;
function utcDate(year,month,day){const date=new Date(0);date.setUTCHours(0,0,0,0);date.setUTCFullYear(year,month-1,day);return date}
function isValidDate(year,month,day){
 const d=utcDate(year,month,day);
 return d.getUTCFullYear()===year&&d.getUTCMonth()===month-1&&d.getUTCDate()===day;
}
export function parseDDMMYYYY(value){
 const match=/^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(value).trim());
 if(!match)throw new Error("Enter date in DD/MM/YYYY format.");
 const day=Number(match[1]),month=Number(match[2]),year=Number(match[3]);
 if(year<1||year>9999||!isValidDate(year,month,day))throw new Error("Enter a valid calendar date.");
 return utcDate(year,month,day);
}
function addYearsClamped(date,years){return addMonthsClamped(date,years*12)}
function addMonthsClamped(date,months){
 const first=utcDate(date.getUTCFullYear(),date.getUTCMonth()+months+1,1);
 const lastDay=utcDate(first.getUTCFullYear(),first.getUTCMonth()+2,0).getUTCDate();
 return utcDate(first.getUTCFullYear(),first.getUTCMonth()+1,Math.min(date.getUTCDate(),lastDay));
}
function normalizeDateInput(value){
 if(!(value instanceof Date))return parseDDMMYYYY(value);
 if(!Number.isFinite(value.getTime()))throw new Error("Enter valid dates.");
 const year=value.getFullYear(),month=value.getMonth()+1,day=value.getDate();
 if(year<1||year>9999||!isValidDate(year,month,day))throw new Error("Enter valid dates.");
 return utcDate(year,month,day);
}
export function calculateAge(dateOfBirth,asOf=new Date()){
 const birth=normalizeDateInput(dateOfBirth);
 const today=normalizeDateInput(asOf);
 if(!Number.isFinite(birth.getTime())||!Number.isFinite(today.getTime()))throw new Error("Enter valid dates.");
 if(today<birth)throw new Error("Date of birth cannot be in the future.");
 let years=today.getUTCFullYear()-birth.getUTCFullYear();
 let anchor=addYearsClamped(birth,years);
 if(anchor>today){years--;anchor=addYearsClamped(birth,years)}
 let months=(today.getUTCFullYear()-anchor.getUTCFullYear())*12+(today.getUTCMonth()-anchor.getUTCMonth());
 let monthAnchor=addMonthsClamped(anchor,months);
 if(monthAnchor>today){months--;monthAnchor=addMonthsClamped(anchor,months)}
 const days=Math.floor((today-monthAnchor)/DAY_MS);
 const totalDays=Math.floor((today-birth)/DAY_MS);
 return {years,months,days,totalDays,nextBirthdayDays:daysUntilNextBirthday(birth,today)};
}
function daysUntilNextBirthday(birth,today){
 let year=today.getUTCFullYear();
 let month=birth.getUTCMonth()+1;
 let day=birth.getUTCDate();
 if(month===2&&day===29&&!isValidDate(year,month,day))day=28;
 let next=utcDate(year,month,day);
 if(next<=today){year++;day=birth.getUTCDate();if(month===2&&day===29&&!isValidDate(year,month,day))day=28;next=utcDate(year,month,day)}
 return Math.round((next-today)/DAY_MS);
}
export function mountAgeCalculator(container){
 const form=document.createElement("form");form.className="age-form";form.noValidate=true;
 const label=document.createElement("label");label.htmlFor="age-dob";label.textContent="Date of birth";
 const input=document.createElement("input");input.id="age-dob";input.name="dob";input.type="text";input.inputMode="numeric";input.placeholder="DD/MM/YYYY";input.autocomplete="bday";input.maxLength=10;input.required=true;input.setAttribute("aria-describedby","age-dob-hint");input.autocapitalize="off";input.spellcheck=false;
 const hint=document.createElement("small");hint.id="age-dob-hint";hint.className="field-hint";hint.textContent="Use day/month/year, for example 09/08/2001.";
 const submit=document.createElement("button");submit.className="primary-button";submit.type="submit";submit.textContent="Calculate age";
 const error=document.createElement("p");error.className="form-error";error.setAttribute("role","alert");
 const result=document.createElement("div");result.className="age-result";result.setAttribute("aria-live","polite");
 form.append(label,input,hint,submit,error);container.replaceChildren(form,result);
 input.addEventListener("input",()=>{const digits=input.value.replace(/\D/g,"").slice(0,8);input.value=digits.length>4?digits.slice(0,2)+"/"+digits.slice(2,4)+"/"+digits.slice(4):digits.length>2?digits.slice(0,2)+"/"+digits.slice(2):digits;error.textContent="";result.replaceChildren()});
 form.addEventListener("submit",event=>{
  event.preventDefault();error.textContent="";result.replaceChildren();
  try{
   const age=calculateAge(input.value);
   const heading=document.createElement("h2");heading.textContent="Your age";
   const primary=document.createElement("p");primary.className="age-primary";primary.textContent=age.years+" years, "+age.months+" months, "+age.days+" days";
   const detail=document.createElement("p");detail.className="age-detail";detail.textContent="Next birthday in "+age.nextBirthdayDays+" days";
   const total=document.createElement("p");total.className="age-detail";total.textContent="Total days lived: "+age.totalDays.toLocaleString();
   result.append(heading,primary,detail,total);
  }catch(err){error.textContent=err.message}
 });
}