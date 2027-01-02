export const GST_RATES=[0,0.1,0.25,3,5,18,40];
export const GST_MAX_AMOUNT=90_000_000_000_000;
const toPaise=value=>Math.round(value*100);
const fromPaise=value=>value/100;
export function calculateGST(amountValue,rateValue,priceMode="exclusive",supplyType="intra"){
 const amount=Number(amountValue),rate=Number(rateValue);
 if(amountValue===null||amountValue===undefined||String(amountValue).trim()===""||!Number.isFinite(amount)||amount<0||amount>GST_MAX_AMOUNT)throw new Error("Enter a valid amount between ₹0 and ₹90,000,000,000,000.");
 if(rateValue===null||rateValue===undefined||String(rateValue).trim()===""||!Number.isFinite(rate)||!GST_RATES.includes(rate))throw new Error("Choose a valid GST rate.");
 if(!["exclusive","inclusive"].includes(priceMode))throw new Error("Choose whether GST is included in the amount.");
 if(!["intra","inter"].includes(supplyType))throw new Error("Choose a valid supply type.");
 const amountPaise=toPaise(amount);
 if(!Number.isSafeInteger(amountPaise))throw new Error("Amount is too large to calculate safely in paise.");
 const taxablePaise=priceMode==="inclusive"?Math.round(amountPaise/(1+rate/100)):amountPaise;
 const totalTaxPaise=priceMode==="inclusive"?amountPaise-taxablePaise:Math.round(taxablePaise*rate/100);
 const cgstPaise=supplyType==="intra"?Math.ceil(totalTaxPaise/2):0;
 const sgstPaise=supplyType==="intra"?totalTaxPaise-cgstPaise:0;
 const igstPaise=supplyType==="inter"?totalTaxPaise:0;
 const totalPaise=priceMode==="inclusive"?amountPaise:taxablePaise+totalTaxPaise;
 return {taxable:fromPaise(taxablePaise),totalTax:fromPaise(totalTaxPaise),cgst:fromPaise(cgstPaise),sgst:fromPaise(sgstPaise),igst:fromPaise(igstPaise),total:fromPaise(totalPaise)};
}
export function mountGSTCalculator(container){
 const form=document.createElement("form");form.className="gst-tool";form.noValidate=true;
 const field=(id,title,control)=>{const label=document.createElement("label");label.className="gst-field";label.htmlFor=id;label.append(document.createTextNode(title));control.id=id;label.append(control);return label};
 const amount=document.createElement("input");amount.type="number";amount.inputMode="decimal";amount.min="0";amount.max=String(GST_MAX_AMOUNT);amount.step="0.01";amount.placeholder="Enter amount";amount.required=true;
 const rate=document.createElement("select");GST_RATES.forEach(n=>{const option=document.createElement("option");option.value=String(n);option.textContent=n+"%";rate.append(option)});
 const mode=document.createElement("select");[["exclusive","GST is extra (exclusive)"],["inclusive","GST is included (inclusive)"]].forEach(([v,l])=>{const o=document.createElement("option");o.value=v;o.textContent=l;mode.append(o)});
 const supply=document.createElement("select");[["intra","Within state (CGST + SGST)"],["inter","Other state (IGST)"]].forEach(([v,l])=>{const o=document.createElement("option");o.value=v;o.textContent=l;supply.append(o)});
 const error=document.createElement("p");error.className="form-error";error.setAttribute("role","alert");
 const result=document.createElement("section");result.className="gst-result";result.setAttribute("aria-live","polite");
 const submit=document.createElement("button");submit.type="submit";submit.className="primary-button";submit.textContent="Calculate GST";
 const clearStaleResult=()=>{error.textContent="";result.replaceChildren()};
 [amount,rate,mode,supply].forEach(control=>control.addEventListener(control===amount?"input":"change",clearStaleResult));
 form.addEventListener("submit",e=>{e.preventDefault();error.textContent="";result.replaceChildren();try{const r=calculateGST(amount.value,rate.value,mode.value,supply.value);const rows=[["Taxable amount",r.taxable],["CGST",r.cgst],["SGST",r.sgst],["IGST",r.igst],["Total GST",r.totalTax],["Total amount",r.total]];rows.forEach(([name,value])=>{const row=document.createElement("div");row.className="gst-result-row";const label=document.createElement("span");label.textContent=name;const val=document.createElement("strong");val.textContent="₹"+value.toLocaleString("en-IN",{minimumFractionDigits:2,maximumFractionDigits:2});row.append(label,val);result.append(row)});const note=document.createElement("p");note.className="gst-calculation-note";note.textContent="Indicative calculation only. Actual invoice rounding and applicable GST treatment may differ; verify the rate and place of supply for your transaction.";result.append(note)}catch(err){error.textContent=err.message}});
 form.append(field("gst-amount","Amount (₹)",amount),field("gst-rate","GST rate",rate),field("gst-mode","Amount type",mode),field("gst-supply","Place of supply",supply),submit,error);
 container.replaceChildren(form,result);
}
