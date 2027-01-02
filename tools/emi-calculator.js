const MAX_AMOUNT=1e15;
function validNumber(value,label,{min=0,max=MAX_AMOUNT,exclusiveMin=false}={}){
 const n=Number(value);
 if(value===""||value===null||String(value).trim()===""||!Number.isFinite(n)||n>max||(exclusiveMin?n<=min:n<min))throw new Error(label+" is outside the supported range.");
 return n;
}
export function calculateEMI(principalValue,annualRateValue,yearsValue){
 const principal=validNumber(principalValue,"Loan amount",{min:0,exclusiveMin:true});
 const annualRate=validNumber(annualRateValue,"Annual interest rate",{min:0,max:100});
 const years=validNumber(yearsValue,"Loan tenure",{min:0,exclusiveMin:true,max:100});
 const months=Math.round(years*12);
 if(!Number.isSafeInteger(months)||months<1||months>1200)throw new Error("Loan tenure must represent between 1 and 1,200 monthly payments.");
 const monthlyRate=annualRate/1200;
 const growth=monthlyRate===0?0:Math.expm1(months*Math.log1p(monthlyRate));
 const emi=monthlyRate===0?principal/months:principal*monthlyRate*(1+growth)/growth;
 const totalPayment=emi*months;
 const totalInterest=totalPayment-principal;
 if(![emi,totalPayment,totalInterest].every(Number.isFinite))throw new Error("The result is outside the supported range.");
 return {emi,totalPayment,totalInterest,principal,months};
}
export function mountEMICalculator(container){
 const form=document.createElement("form");form.className="emi-tool";form.noValidate=true;
 const makeField=(id,title,placeholder)=>{const label=document.createElement("label");label.className="emi-field";label.htmlFor=id;label.append(document.createTextNode(title));const input=document.createElement("input");input.id=id;input.type="number";input.inputMode="decimal";input.min="0";input.step="0.01";input.placeholder=placeholder;input.required=true;label.append(input);form.append(label);return input};
 const principal=makeField("emi-principal","Loan amount (₹)","e.g. 500000");principal.max=String(MAX_AMOUNT);
 const rate=makeField("emi-rate","Annual interest rate (%)","e.g. 8.5");rate.max="100";
 const years=makeField("emi-years","Loan tenure (years)","e.g. 5");years.max="100";years.step="0.01";
 const submit=document.createElement("button");submit.type="submit";submit.className="primary-button";submit.textContent="Calculate EMI";
 const error=document.createElement("p");error.className="form-error";error.setAttribute("role","alert");
 const result=document.createElement("section");result.className="emi-result";result.setAttribute("aria-live","polite");
 form.addEventListener("input",()=>{error.textContent="";result.replaceChildren()});
 form.addEventListener("submit",e=>{e.preventDefault();error.textContent="";result.replaceChildren();try{const r=calculateEMI(principal.value,rate.value,years.value);const rows=[["Monthly EMI",r.emi],["Principal amount",r.principal],["Total interest",r.totalInterest],["Total payment",r.totalPayment],["Number of monthly payments",r.months]];rows.forEach(([name,value])=>{const row=document.createElement("div");row.className="emi-result-row";const label=document.createElement("span");label.textContent=name;const amount=document.createElement("strong");amount.textContent=name==="Number of monthly payments"?String(value):"₹"+value.toLocaleString("en-IN",{minimumFractionDigits:2,maximumFractionDigits:2});row.append(label,amount);result.append(row)})}catch(err){error.textContent=err.message}});
 const note=document.createElement("p");note.className="emi-calculation-note";note.textContent="Estimate assumes a fixed annual interest rate with monthly repayments. Processing fees, insurance, rate changes and lender-specific rounding are not included.";form.append(submit,error,note);container.replaceChildren(form,result);
}
