const clean=value=>String(value??"").trim();
const phonePattern=/^\+?[1-9]\d{7,14}$/;
const emailPattern=/^[A-Z0-9.!#$%&*+/=_~-]+@[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?(?:\.[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?)+$/i;
const escapeText=value=>clean(value).replace(/\\/g,"\\\\").replace(/\r\n|\r|\n/g,"\\n").replace(/([,;])/g,"\\$1");
function required(value,label){const v=clean(value);if(!v)throw new TypeError(label+" is required");return v}
function encode(value){return encodeURIComponent(value).replace(/[!'()*]/g,c=>"%"+c.charCodeAt(0).toString(16).toUpperCase())}
export function buildQRPayload(type,data={}){
 let payload="";
 switch(type){
  case "website":{const url=required(data.url,"Website URL");let parsed;try{parsed=new URL(url)}catch{throw new TypeError("Enter a valid website URL")};if(!["http:","https:"].includes(parsed.protocol))throw new TypeError("Only HTTP and HTTPS URLs are supported");if(parsed.username||parsed.password)throw new TypeError("Website URLs must not contain embedded login credentials");payload=parsed.href;break}
  case "whatsapp":{const phone=clean(data.phone).replace(/[\s()-]/g,"");if(!phonePattern.test(phone))throw new TypeError("Enter a valid phone number with country code");payload="https://wa.me/"+phone.replace(/^\+/,"")+(clean(data.message)?"?text="+encode(data.message):"");break}
  case "upi":{const pa=required(data.payeeAddress,"UPI ID");if(!/^[\w.-]{2,256}@[\w.-]{2,64}$/.test(pa))throw new TypeError("Enter a valid UPI ID");const params=new URLSearchParams({pa,pn:clean(data.payeeName)});if(data.amount!==undefined&&clean(data.amount)!==""){const rawAmount=clean(data.amount);const match=/^(\d+)(?:\.(\d{1,2}))?$/.exec(rawAmount);if(!match)throw new TypeError("Amount must be at least ₹0.01 and use no more than 2 decimal places");const cents=BigInt(match[1])*100n+BigInt((match[2]||"").padEnd(2,"0")||"0");if(cents<1n||cents>BigInt(Number.MAX_SAFE_INTEGER))throw new TypeError("Amount must be at least ₹0.01 and within the supported range");params.set("am",(cents/100n).toString()+"."+(cents%100n).toString().padStart(2,"0"))}params.set("cu","INR");payload="upi://pay?"+params.toString();break}
  case "wifi":{const ssid=required(data.ssid,"Wi-Fi name");const security=clean(data.security)||"WPA";if(!["WPA","WEP","nopass"].includes(security))throw new TypeError("Choose a supported Wi-Fi security type");const esc=v=>clean(v).replace(/[\\;,:"]/g,"\\$&").replace(/\r\n|\r|\n/g,"\\n");if(security!=="nopass"&&!clean(data.password))throw new TypeError("Wi-Fi password is required");payload="WIFI:T:"+security+";S:"+esc(ssid)+";P:"+esc(data.password)+";H:"+(data.hidden?"true":"false")+";;";break}
  case "contact":{const name=required(data.name,"Contact name");const phone=clean(data.phone).replace(/[\s()-]/g,"");const email=clean(data.email);if(phone&&!phonePattern.test(phone))throw new TypeError("Enter a valid contact phone number");if(email&&!emailPattern.test(email))throw new TypeError("Enter a valid contact email address");const lines=["BEGIN:VCARD","VERSION:3.0","FN:"+escapeText(name)];if(phone)lines.push("TEL;TYPE=CELL:"+phone);if(email)lines.push("EMAIL:"+email);if(clean(data.organization))lines.push("ORG:"+escapeText(data.organization));lines.push("END:VCARD");payload=lines.join("\r\n");break}
  case "email":{const to=required(data.email,"Email address");if(!emailPattern.test(to))throw new TypeError("Enter a valid email address");const params=new URLSearchParams();if(clean(data.subject))params.set("subject",clean(data.subject));if(clean(data.body))params.set("body",clean(data.body));payload="mailto:"+to+(params.size?"?"+params.toString():"");break}
  default:throw new TypeError("Choose a supported QR type")
 }
 if(new TextEncoder().encode(payload).length>2000)throw new RangeError("QR content is too long (maximum 2,000 UTF-8 bytes)");
 return payload;
}
