const MAX_URL_BYTES = 15 * 1024 * 1024;
const MAX_TEXT_BYTES = 20 * 1024 * 1024;
const MAX_PDF_BYTES = 50 * 1024 * 1024;
const MAX_PDF_PAGES = 200;
let pdfjsPromise;
async function getPdfJs(){
  pdfjsPromise ??= import("../vendor/pdf.mjs").then(module=>{
    module.GlobalWorkerOptions.workerSrc=new URL("../vendor/pdf.worker.mjs",import.meta.url).href;
    return module;
  });
  return pdfjsPromise;
}

export async function extractPdfText(file,getDocument,signal){
  if(!file||!Number.isFinite(file.size)||file.size>MAX_PDF_BYTES)throw new Error("PDF must be 50 MB or smaller.");
  const {loadPdfDocument}=await import("../core/pdf-loader.js");
  const pdf=await loadPdfDocument(file,getDocument,signal);
  try{
    if(!Number.isInteger(pdf.numPages)||pdf.numPages<1)throw new Error("This PDF has no readable pages.");
    if(pdf.numPages>MAX_PDF_PAGES)throw new Error("PDF has more than 200 pages. Split it into smaller files first.");
    const pages=[];
    for(let number=1;number<=pdf.numPages;number++){
      if(signal?.aborted)throw new DOMException("The operation was cancelled.","AbortError");
      const page=await pdf.getPage(number);
      try{
        const content=await page.getTextContent();
        if(signal?.aborted)throw new DOMException("The operation was cancelled.","AbortError");
        pages.push((content.items||[]).map(item=>String(item.str||"")).join(" ").trim().split(/\s+/).join(" "));
      }finally{page.cleanup?.()}
    }
    return pages.join("\n");
  }finally{try{await pdf.destroy?.()}catch{}}
}
const MAX_DETAIL_ROWS = 500;

export function parseAnswerPairs(source) {
  if (typeof source !== "string" || !source.trim()) throw new Error("No readable answer-key content was found.");
  const answers = new Map();
  const conflicts = new Set();
  const put = (rawNumber, rawAnswer) => {
    const number = Number(rawNumber);
    const answer = String(rawAnswer).trim().toUpperCase().replace(/[.)]$/, "");
    if (!Number.isSafeInteger(number) || number < 1 || !/^(?:[A-H]|TRUE|FALSE|[1-8])$/.test(answer)) return;
    const previous = answers.get(number);
    if (previous && previous !== answer) conflicts.add(number);
    else answers.set(number, answer);
  };

  // Split labelled question blocks first so a later question's answer can never leak backward.
  const questionStart = /(?:Question\s*(?:No\.?|Number)?\s*[:#-]?\s*|Q\s*[:#-]?\s*)(\d+)\b/gi;
  const starts = [...source.matchAll(questionStart)];
  for (let i = 0; i < starts.length; i++) {
    const current = starts[i];
    const blockEnd = starts[i + 1]?.index ?? source.length;
    const questionBlock = source.slice(current.index, blockEnd);
    const answerMatch = questionBlock.match(/(?:Correct\s+Answer|Right\s+Answer|Your\s+Answer|Candidate\s+Answer|Marked\s+Answer|Selected\s+Option|Chosen\s+Option|Ans(?:wer)?)\s*[:=-]\s*([A-H]|TRUE|FALSE|[1-8])\b/i);
    if (answerMatch) put(current[1], answerMatch[1]);
  }

  // Plain text lists: 1. A, Q2: B, 3) C, or 4 - D.
  const lines = source.replace(/\r/g, "\n").split("\n");
  for (const line of lines) {
    const clean = line.replace(/<[^>]*>/g, " ").replace(/&nbsp;|&#160;/gi, " ").trim();
    const match = clean.match(/^(?:Q\s*)?(\d{1,4})\s*[.)\-:]\s*(?:Option\s*)?([A-H]|TRUE|FALSE|[1-8])\s*$/i);
    if (match) put(match[1], match[2]);
  }

  for (const number of conflicts) answers.delete(number);
  return { answers, conflicts: [...conflicts].sort((a,b)=>a-b) };
}

export function calculateScore(candidate, official, positive = 1, negative = 0.25) {
  if (!(candidate instanceof Map) || !(official instanceof Map)) throw new TypeError("Candidate and official answers must be maps.");
  if (!Number.isFinite(positive) || positive <= 0 || !Number.isFinite(negative) || negative < 0) throw new Error("Positive marks must be greater than zero and negative marks cannot be below zero.");
  const questionNumbers = [...official.keys()].sort((a,b)=>a-b);
  let correct = 0, wrong = 0, skipped = 0, correctMarks = 0, negativeMarks = 0;
  const details = [];
  for (const number of questionNumbers) {
    const given = candidate.get(number) ?? null;
    const expected = official.get(number);
    let status = "skipped";
    if (given == null) skipped++;
    else if (given === expected) { correct++; correctMarks += positive; status = "correct"; }
    else { wrong++; negativeMarks += negative; status = "wrong"; }
    if (details.length < MAX_DETAIL_ROWS) details.push({ number, given, expected, status });
  }
  const unmatchedCandidate = [...candidate.keys()].filter(number=>!official.has(number)).length;
  return { totalQuestions: questionNumbers.length, correct, wrong, skipped, unmatchedCandidate, correctMarks, negativeMarks, score: correctMarks-negativeMarks, details, detailsTruncated: questionNumbers.length > MAX_DETAIL_ROWS };
}

function decodeHtml(html) {
  const doc = new DOMParser().parseFromString(html, "text/html");
  return (doc.body?.innerText || doc.body?.textContent || html).replace(/\u00a0/g, " ");
}

export function isPdfAnswerFile(file) {
  if (!file) return false;
  const type=String(file.type||"").trim().toLowerCase();
  if (type) return type==="application/pdf";
  return /\\.pdf$/i.test(String(file.name||""));
}

export function isSupportedAnswerFile(file) {
  if (!file) return false;
  const type=String(file.type||"").trim().toLowerCase();
  if (type) return type==="application/pdf"||type==="text/plain"||type==="text/html"||type==="application/xhtml+xml";
  return /\\.(?:pdf|html?|txt)$/i.test(String(file.name||""));
}

async function readTextFile(file,signal) {
  if (!file) throw new Error("Please choose a file.");
  if (!Number.isFinite(file.size)||file.size<0) throw new Error("The selected file has an invalid size.");
  if (!isSupportedAnswerFile(file)) throw new Error("Choose a PDF, HTML or TXT answer file.");
  if (signal?.aborted) throw new DOMException("The operation was cancelled.","AbortError");
  const isPdf = isPdfAnswerFile(file);
  if (isPdf) {
    const pdfjs=await getPdfJs();
    return extractPdfText(file,pdfjs.getDocument,signal);
  }
  if (file.size > MAX_TEXT_BYTES) throw new Error("HTML/TXT file must be 20 MB or smaller.");
  const raw = await file.text();
  if (signal?.aborted) throw new DOMException("The operation was cancelled.","AbortError");
  return /\\.html?$/i.test(file.name) || /text\\/html|application\\/xhtml\\+xml/i.test(file.type) ? decodeHtml(raw) : raw;
}

async function fetchAnswerKey(url, signal) {
  let parsed;
  try { parsed = new URL(url); } catch { throw new Error("Enter a valid answer-key URL."); }
  if (!["http:", "https:"].includes(parsed.protocol)) throw new Error("Only HTTP and HTTPS answer-key links are supported.");
  let response;
  try { response = await fetch(parsed.href, { mode: "cors", credentials: "omit", referrerPolicy: "no-referrer", signal }); }
  catch (error) { if(signal?.aborted||error?.name==="AbortError")throw new DOMException("The operation was cancelled.","AbortError"); throw new Error("This website blocked browser access (CORS/login restriction). Download the answer key and upload its HTML/TXT file instead."); }
  if (!response.ok) throw new Error("Answer-key website returned an error (" + response.status + ").");
  const length = Number(response.headers.get("content-length") || 0);
  if (length > MAX_URL_BYTES) throw new Error("Answer-key page is larger than the 15 MB limit.");
  let raw = "";
  if (response.body?.getReader) {
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let received = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        received += value.byteLength;
        if (received > MAX_URL_BYTES) {
          await reader.cancel();
          throw new Error("Answer-key page is larger than the 15 MB limit.");
        }
        raw += decoder.decode(value, { stream: true });
      }
      raw += decoder.decode();
    } finally {
      reader.releaseLock();
    }
  } else {
    raw = await response.text();
    if (new Blob([raw]).size > MAX_URL_BYTES) throw new Error("Answer-key page is larger than the 15 MB limit.");
  }
  return /<html|<body/i.test(raw) ? decodeHtml(raw) : raw;
}

function field(label, control) {
  const wrap = document.createElement("label"); wrap.className = "score-field";
  const caption = document.createElement("span"); caption.textContent = label; wrap.append(caption, control); return wrap;
}
function input(type, value, min, step) {
  const el = document.createElement("input"); el.type = type; el.value = value;
  if (min != null) el.min = String(min); if (step) el.step = step; return el;
}
function makeFileInput(accept) { const el = input("file", ""); el.value = ""; el.accept = accept; return el; }
function parseOrThrow(text, label) {
  const parsed = parseAnswerPairs(text);
  if (parsed.conflicts.length) throw new Error(label + " has conflicting answers for question(s): " + parsed.conflicts.slice(0,10).join(", ") + ". Please correct the source before scoring.");
  if (!parsed.answers.size) throw new Error("No supported question-answer pairs were detected in " + label + ". Supported examples: “Question No: 12 Correct Answer: C” and “12. C”.");
  return parsed.answers;
}

export function mountScoreCalculator(root) {
  root.replaceChildren();
  const shell = document.createElement("div"); shell.className = "score-calculator";
  const intro = document.createElement("p"); intro.className = "score-help"; intro.textContent = "Choose how to provide the answer key. Your files are processed in this browser; an answer-key link may be blocked by the source website.";
  const modeRow = document.createElement("div"); modeRow.className = "score-mode-row";
  const modes = [
    ["url", "Answer Key URL"],
    ["files", "Upload files"],
    ["compare", "Compare 2 keys"]
  ];
  const panels = new Map();
  for (const [id, label] of modes) {
    const button = document.createElement("button"); button.type = "button"; button.className = "score-mode"; button.textContent = label; button.dataset.mode = id; modeRow.append(button);
  }
  const status = document.createElement("div"); status.className = "score-status"; status.setAttribute("role","status"); status.setAttribute("aria-live","polite");
  const results = document.createElement("div"); results.className = "score-results";
  const makePanel = (id) => { const panel = document.createElement("div"); panel.className = "score-panel"; panel.hidden = true; panel.dataset.panel = id; panels.set(id,panel); return panel; };
  const urlPanel = makePanel("url");
  const url = input("url", ""); url.placeholder = "https://example.com/answer-key"; url.autocomplete = "url";
  urlPanel.append(field("Answer key link",url));
  const urlCandidate = makeFileInput(".html,.htm,.txt,.pdf,application/pdf,text/html,text/plain");
  urlPanel.append(field("Your response / attempted answers (PDF, HTML or TXT)",urlCandidate));
  const filePanel = makePanel("files");
  const officialFile = makeFileInput(".html,.htm,.txt,.pdf,application/pdf,text/html,text/plain");
  const candidateFile = makeFileInput(".html,.htm,.txt,.pdf,application/pdf,text/html,text/plain");
  filePanel.append(field("Official answer key (PDF, HTML or TXT)",officialFile),field("Your response sheet (PDF, HTML or TXT)",candidateFile));
  const comparePanel = makePanel("compare");
  const candidateKeyFile = makeFileInput(".html,.htm,.txt,.pdf,application/pdf,text/html,text/plain");
  const officialKeyFile = makeFileInput(".html,.htm,.txt,.pdf,application/pdf,text/html,text/plain");
  comparePanel.append(field("Candidate answer key (PDF, HTML or TXT)",candidateKeyFile),field("Official answer key (PDF, HTML or TXT)",officialKeyFile));
  const settings = document.createElement("div"); settings.className = "score-settings";
  const positive = input("number","1",0,"0.01"), negative = input("number","0.25",0,"0.01");
  settings.append(field("Marks for each correct answer",positive),field("Penalty for each wrong answer",negative));
  const run = document.createElement("button"); run.type = "button"; run.className = "primary-button"; run.textContent = "Calculate score";
  const output = document.createElement("div"); output.className = "score-output";
  shell.append(intro,modeRow,...panels.values(),settings,run,status,results,output); root.append(shell);
  let activeMode = "url";
  let operation = 0;
  let activeController = null;
  let disposed = false;
  function invalidate() {
    operation++;
    activeController?.abort();
    activeController = null;
    if (!disposed) { run.disabled=false; run.textContent="Calculate score"; }
  }
  function setMode(mode) {
    invalidate();
    activeMode=mode;
    for (const [id,panel] of panels) panel.hidden=id!==mode;
    modeRow.querySelectorAll("button").forEach(b=>{b.setAttribute("aria-pressed",String(b.dataset.mode===mode));b.classList.toggle("is-active",b.dataset.mode===mode)});
    status.textContent=""; status.classList.remove("is-error"); output.replaceChildren();
  }
  modeRow.addEventListener("click",e=>{const button=e.target.closest("button[data-mode]");if(button)setMode(button.dataset.mode)});
  for (const control of [url,positive,negative]) control.addEventListener("input",invalidate);
  for (const control of [urlCandidate,officialFile,candidateFile,candidateKeyFile,officialKeyFile]) control.addEventListener("change",invalidate);
  run.addEventListener("click",async()=>{
    activeController?.abort();
    const controller=new AbortController();
    activeController=controller;
    const currentOperation=++operation;
    const mode=activeMode;
    const answerUrl=url.value.trim();
    const selectedUrlCandidate=urlCandidate.files[0];
    const selectedOfficial=officialFile.files[0];
    const selectedCandidate=candidateFile.files[0];
    const selectedCandidateKey=candidateKeyFile.files[0];
    const selectedOfficialKey=officialKeyFile.files[0];
    run.disabled=true; run.textContent="Calculating…"; status.textContent=""; status.classList.remove("is-error"); output.replaceChildren();
    try {
      const pos=Number(positive.value), neg=Number(negative.value);
      if(!Number.isFinite(pos)||!Number.isFinite(neg)||pos<=0||neg<0) throw new Error("Positive marks must be greater than zero; negative marks cannot be below zero.");
      let candidate, official;
      if(mode==="url") {
        if(!answerUrl) throw new Error("Enter the answer-key URL.");
        if(!selectedUrlCandidate) throw new Error("Upload your response sheet (HTML or TXT).");
        [official,candidate]=await Promise.all([fetchAnswerKey(answerUrl,controller.signal).then(t=>parseOrThrow(t,"answer key")),readTextFile(selectedUrlCandidate,controller.signal).then(t=>parseOrThrow(t,"response sheet"))]);
      } else if(mode==="files") {
        if(!selectedOfficial||!selectedCandidate) throw new Error("Choose both the official answer key and your response sheet.");
        [official,candidate]=await Promise.all([readTextFile(selectedOfficial,controller.signal).then(t=>parseOrThrow(t,"official answer key")),readTextFile(selectedCandidate,controller.signal).then(t=>parseOrThrow(t,"response sheet"))]);
      } else {
        if(!selectedCandidateKey||!selectedOfficialKey) throw new Error("Choose both candidate and official answer-key files.");
        [candidate,official]=await Promise.all([readTextFile(selectedCandidateKey,controller.signal).then(t=>parseOrThrow(t,"candidate key")),readTextFile(selectedOfficialKey,controller.signal).then(t=>parseOrThrow(t,"official key"))]);
      }
      if(disposed||currentOperation!==operation)return;
      const result=calculateScore(candidate,official,pos,neg);
      status.textContent=""; status.classList.remove("is-error"); renderResult(result,output);
    } catch(error) {
      if(!disposed&&currentOperation===operation){status.textContent=error instanceof Error?error.message:"Could not calculate the score."; status.classList.add("is-error");}
    } finally {
      if(!disposed&&currentOperation===operation){activeController=null;run.disabled=false; run.textContent="Calculate score";}
    }
  });
  setMode("url");
  return () => { disposed=true; operation++; activeController?.abort(); activeController=null; root.replaceChildren(); };
}

function renderResult(result, output) {
  const summary=document.createElement("div"); summary.className="score-summary";
  const metrics=[["Final score",result.score.toFixed(2)],["Correct",result.correct],["Wrong",result.wrong],["Unattempted",result.skipped],["Questions in key",result.totalQuestions],["Answers without key",result.unmatchedCandidate]];
  for(const [label,value] of metrics){const card=document.createElement("div");card.className="score-metric";const name=document.createElement("span");name.textContent=label;const val=document.createElement("strong");val.textContent=String(value);card.append(name,val);summary.append(card);}
  const note=document.createElement("p");note.className="score-help";note.textContent="Score = correct answers × positive marks − wrong answers × penalty. Unattempted answers carry 0 marks.";
  const table=document.createElement("table");table.className="score-detail-table";
  const head=document.createElement("thead"),hr=document.createElement("tr");
  for(const label of ["Question","Your answer","Official answer","Result"]){const th=document.createElement("th");th.textContent=label;hr.append(th);}head.append(hr);
  const body=document.createElement("tbody");
  for(const item of result.details){const tr=document.createElement("tr");for(const value of [item.number,item.given||"—",item.expected||"—",item.status]){const td=document.createElement("td");td.textContent=String(value);tr.append(td);}body.append(tr);}
  table.append(head,body);output.replaceChildren(summary,note,table);
  if(result.detailsTruncated){const more=document.createElement("p");more.className="score-help";more.textContent="Showing the first 500 question details. All detected questions are included in the totals.";output.append(more);}
}
