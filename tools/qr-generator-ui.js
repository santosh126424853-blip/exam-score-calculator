import QRCode from "../vendor/qrcode.js";
import {buildQRPayload} from "./qr-generator.js";
import {downloadBlob} from "../core/download-manager.js";

const fields={
 website:[["url","Website URL","url","https://example.com"]],
 whatsapp:[["phone","Phone with country code","tel","+919876543210"],["message","Pre-filled message","text","Hello"]],
 upi:[["payeeAddress","UPI ID","text","name@bank"],["payeeName","Payee name","text",""],["amount","Amount (₹)","number",""]],
 wifi:[["ssid","Wi-Fi name","text",""],["password","Password","text",""]],
 contact:[["name","Contact name","text",""],["phone","Phone","tel",""],["email","Email","email",""],["organization","Organization","text",""]],
 email:[["email","Email address","email",""],["subject","Subject","text",""],["body","Message","text",""]]
};
const titles={website:"Website URL",whatsapp:"WhatsApp Chat",upi:"UPI Payment",wifi:"Wi-Fi",contact:"Contact",email:"Email"};
export function mountQRGenerator(container){
 const root=document.createElement("section");root.className="qr-tool";
 const tabs=document.createElement("div");tabs.className="qr-types";tabs.setAttribute("aria-label","QR code type");
 const form=document.createElement("form");form.className="qr-form";form.noValidate=true;
 const fieldsBox=document.createElement("div");fieldsBox.className="qr-fields";
 const error=document.createElement("p");error.className="qr-error";error.setAttribute("role","alert");
 const actions=document.createElement("div");actions.className="qr-actions";
 const generate=document.createElement("button");generate.type="submit";generate.className="primary-button";generate.textContent="Generate QR code";
 const sizeLabel=document.createElement("label");sizeLabel.className="qr-size-label";sizeLabel.textContent="PNG size";
 const size=document.createElement("select");size.innerHTML='<option value="1000">1000 × 1000 px</option><option value="1500">1500 × 1500 px</option>';sizeLabel.append(size);
 actions.append(generate,sizeLabel);form.append(fieldsBox,actions,error);
 const result=document.createElement("section");result.className="qr-result";result.setAttribute("aria-live","polite");
 const preview=document.createElement("div");preview.className="qr-preview";
 const resultTitle=document.createElement("h2");resultTitle.textContent="Your QR code";
 const download=document.createElement("button");download.type="button";download.className="primary-button";download.textContent="Download PNG";download.disabled=true;
 result.append(resultTitle,preview,download);
 let type="website",lastPayload="";
 function invalidateGeneratedQR(){lastPayload="";preview.replaceChildren();result.hidden=true;download.disabled=true;error.textContent=""}
 fieldsBox.addEventListener("input",invalidateGeneratedQR);
 fieldsBox.addEventListener("change",invalidateGeneratedQR);
 size.addEventListener("change",invalidateGeneratedQR);
 function renderFields(){
  fieldsBox.replaceChildren();
  fields[type].forEach(([key,label,typeInput,placeholder])=>{
   const wrap=document.createElement("label");wrap.className="qr-field";wrap.append(document.createTextNode(label));
   const input=document.createElement("input");input.name=key;input.type=typeInput;input.placeholder=placeholder;input.autocomplete="off";if(type==="wifi"&&key==="password"){input.type="password";input.autocomplete="new-password";input.setAttribute("aria-label","Wi-Fi password");}
   if(key==="url"||key==="email")input.required=true;
   if(key==="amount"){input.min="0.01";input.step="0.01"}
   wrap.append(input);fieldsBox.append(wrap);
  });
  if(type==="wifi"){
   const row=document.createElement("label");row.className="qr-field";row.append(document.createTextNode("Security"));
   const select=document.createElement("select");select.name="security";[["WPA","WPA / WPA2"],["WEP","WEP"],["nopass","No password"]].forEach(([v,t])=>{const o=document.createElement("option");o.value=v;o.textContent=t;select.append(o)});row.append(select);fieldsBox.append(row);
   const password=fieldsBox.querySelector('input[name="password"]');
   const passwordRow=password?.closest(".qr-field");
   const visibility=document.createElement("label");visibility.className="qr-check";const showPassword=document.createElement("input");showPassword.type="checkbox";showPassword.name="showPassword";visibility.append(showPassword,document.createTextNode("Show Wi-Fi password"));fieldsBox.append(visibility);
   const syncPassword=()=>{const open=select.value==="nopass";if(password){password.disabled=open;password.required=!open;if(open){password.value="";showPassword.checked=false;}password.type=showPassword.checked?"text":"password";}if(passwordRow)passwordRow.hidden=open;visibility.hidden=open;};
   select.addEventListener("change",syncPassword);showPassword.addEventListener("change",()=>{if(password)password.type=showPassword.checked?"text":"password"});syncPassword();
   const hidden=document.createElement("label");hidden.className="qr-check";const check=document.createElement("input");check.type="checkbox";check.name="hidden";hidden.append(check,document.createTextNode("Hidden network"));fieldsBox.append(hidden);
  }
 }
 Object.entries(titles).forEach(([id,title])=>{const b=document.createElement("button");b.type="button";b.className="qr-type"+(id===type?" is-active":"");b.textContent=title;b.setAttribute("aria-pressed",String(id===type));b.addEventListener("click",()=>{type=id;invalidateGeneratedQR();[...tabs.children].forEach(x=>{x.classList.toggle("is-active",x===b);x.setAttribute("aria-pressed",String(x===b))});renderFields()});tabs.append(b)});
 form.addEventListener("submit",e=>{
  e.preventDefault();error.textContent="";result.hidden=true;download.disabled=true;
  const data=Object.fromEntries(new FormData(form).entries());data.hidden=form.elements.hidden?.checked||false;
  try{
   lastPayload=buildQRPayload(type,data);preview.replaceChildren();
   const sizePx=Number(size.value);
   new QRCode(preview,{text:lastPayload,width:sizePx,height:sizePx,colorDark:"#14213d",colorLight:"#ffffff",correctLevel:QRCode.CorrectLevel.M});
   const canvas=preview.querySelector("canvas");
   if(!canvas)throw new Error("Your browser could not render this QR code. Please try again.");
   canvas.setAttribute("aria-label","Generated QR code");
   result.hidden=false;download.disabled=false;
  }catch(err){error.textContent=err.message||"Could not generate this QR code."}
 });
 download.addEventListener("click",()=>{
  const canvas=preview.querySelector("canvas"),payloadAtRequest=lastPayload,typeAtRequest=type,sizeAtRequest=size.value;
  if(!canvas||!payloadAtRequest)return;
  if(typeof canvas.toBlob!=="function"){error.textContent="PNG download is not supported by this browser. Please use a recent version of Chrome, Edge, Firefox or Safari.";return}
  download.disabled=true;error.textContent="";
  try{
   canvas.toBlob(blob=>{
    if(payloadAtRequest!==lastPayload||!preview.contains(canvas))return;
    download.disabled=false;
    if(!blob){error.textContent="PNG download failed. Please try again.";return}
    try{downloadBlob(blob,"examgati-qr-"+typeAtRequest+"-"+sizeAtRequest+"px.png")}
    catch{error.textContent="Could not save the PNG. Please try again."}
   },"image/png");
  }catch{download.disabled=false;error.textContent="PNG download failed. Please try again."}
 });
 renderFields();result.hidden=true;root.append(tabs,form,result);container.replaceChildren(root);
}
