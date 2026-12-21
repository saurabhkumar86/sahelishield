const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const toast = message => { const t=$("#toast"); t.textContent=message; t.classList.add("show"); clearTimeout(window.toastTimer); window.toastTimer=setTimeout(()=>t.classList.remove("show"),3000); };
const safeParse = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
let contacts = safeParse("saheli_contacts", []);
let locationUrl = "";
let journeyData = null;

function navigate(page){
  $$(".page").forEach(p=>p.classList.toggle("active",p.id===`page-${page}`));
  $$(".nav-link[data-page]").forEach(b=>b.classList.toggle("active",b.dataset.page===page));
  $("#pageName").textContent=({dashboard:"Overview",emergency:"Emergency SOS",journey:"Safe Journey",cyber:"Cyber Safety",learn:"Learn & Empower",contacts:"Trusted Circle",help:"Help & Support",about:"About this project"})[page]||"Overview";
  $("#sidebar").classList.remove("open"); window.scrollTo({top:0,behavior:"smooth"});
  if(page==="contacts") renderContacts();
  if(page==="journey") populateJourneyContacts();
}
$$("[data-page]").forEach(b=>b.addEventListener("click",()=>navigate(b.dataset.page)));
$$("[data-go]").forEach(b=>b.addEventListener("click",()=>navigate(b.dataset.go)));
$("#menuBtn").addEventListener("click",()=>$("#sidebar").classList.toggle("open"));

const CHECK_KEY="saheli_checks";
let checks=safeParse(CHECK_KEY,[]);
function renderChecks(){
  $$("[data-check]").forEach(c=>c.checked=checks.includes(c.dataset.check));
  const n=checks.length; $("#checkCount").textContent=`${n}/5`; $("#checkProgress").style.width=`${n*20}%`;
}
$$("[data-check]").forEach(c=>c.addEventListener("change",()=>{
  checks=c.checked?[...new Set([...checks,c.dataset.check])]:checks.filter(x=>x!==c.dataset.check);
  localStorage.setItem(CHECK_KEY,JSON.stringify(checks));renderChecks();
}));
renderChecks();

$("#prepareSOS").addEventListener("click",()=>{
  const name=$("#sosName").value.trim(); const situation=$("#sosSituation").value;
  const msg=`${name?name+": ":""}${situation} If I don't respond, please contact emergency services.`;
  $("#sosMessage").textContent=msg; $("#sosPreview").classList.remove("hidden");
});
$("#copySOS").addEventListener("click",async()=>{try{await navigator.clipboard.writeText($("#sosMessage").textContent);toast("Emergency message copied.");}catch{toast("Please select and copy the message manually.");}});
$("#getLocation").addEventListener("click",()=>{
  if(!navigator.geolocation){toast("Location is not supported by this browser.");return;}
  $("#locationStatus").textContent="Requesting permission…";
  navigator.geolocation.getCurrentPosition(pos=>{
    const {latitude,longitude}=pos.coords; locationUrl=`https://www.google.com/maps?q=${latitude},${longitude}`;
    $("#locationStatus").textContent="Location link is ready";$("#locationDetail").textContent=`Coordinates: ${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;
    $("#copyLocation").classList.remove("hidden");toast("Location retrieved on this device.");
  },err=>{$("#locationStatus").textContent="Location not available";$("#locationDetail").textContent=err.code===1?"Permission was denied. You can enable it in browser settings.":"Could not retrieve location. Try again outdoors.";toast("Location permission or signal unavailable.");},{enableHighAccuracy:true,timeout:12000});
});
$("#copyLocation").addEventListener("click",async()=>{try{await navigator.clipboard.writeText(locationUrl);toast("Map link copied. Share it only with someone you trust.");}catch{toast(locationUrl);}});

function populateJourneyContacts(){
 const sel=$("#journeyContact");const old=sel.value;sel.innerHTML='<option value="">Choose a saved contact</option>';
 contacts.forEach((c,i)=>{const o=document.createElement("option");o.value=String(i);o.textContent=`${c.name} (${c.phone})`;sel.append(o);});
 if(old)sel.value=old;
}
$("#planJourney").addEventListener("click",()=>{
 const from=$("#fromPlace").value.trim(),to=$("#toPlace").value.trim();
 if(!from||!to){toast("Please enter both starting point and destination.");return;}
 const mode=$("#travelMode").value,arrival=$("#arrivalTime").value,idx=$("#journeyContact").value;
 const contact=idx!==""?contacts[Number(idx)]:null;
 journeyData={from,to,mode,arrival,contact};
 $("#journeySummary").textContent=`From: ${from}\nTo: ${to}\nTravel mode: ${mode}\nExpected arrival: ${arrival||"Not specified"}\n${contact?`Share with: ${contact.name} (${contact.phone})`:"No contact selected"}`;
 $("#journeyResult").classList.remove("hidden");
});
$("#openMaps").addEventListener("click",()=>{
 if(!journeyData)return;
 const url=`https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(journeyData.from)}&destination=${encodeURIComponent(journeyData.to)}&travelmode=${journeyData.mode}`;
 window.open(url,"_blank","noopener");
});
$("#shareJourney").addEventListener("click",async()=>{
 if(!journeyData)return;
 const text=`My journey plan (shared by choice):\nFrom: ${journeyData.from}\nTo: ${journeyData.to}\nMode: ${journeyData.mode}\nExpected arrival: ${journeyData.arrival||"Not specified"}\nPlease check in with me.`;
 if(navigator.share){try{await navigator.share({title:"My Saheli Shield journey plan",text});}catch(e){if(e.name!=="AbortError")toast("Could not open share options.");}}
 else {try{await navigator.clipboard.writeText(text);toast("Journey details copied. Paste them into a message.");}catch{toast("Sharing is not supported on this browser.");}}
});
$("#arrivedBtn").addEventListener("click",()=>toast("Arrival marked on this device. Remember to message your trusted person."));

function renderContacts(){
 const list=$("#contactList");list.innerHTML="";
 if(!contacts.length){list.innerHTML='<div class="empty-state">♡<b>Your circle starts here</b><small>Add a trusted person using the form.</small></div>';return;}
 contacts.forEach((c,i)=>{
  const item=document.createElement("div");item.className="contact-item";
  const av=document.createElement("div");av.className="contact-avatar";av.textContent=(c.name[0]||"?").toUpperCase();
  const meta=document.createElement("div");meta.className="contact-meta";
  const name=document.createElement("b");name.textContent=c.name;
  const detail=document.createElement("small");detail.textContent=`${c.relation} • ${c.phone}`;meta.append(name,detail);
  const call=document.createElement("a");call.href=`tel:${c.phone.replace(/[^+0-9]/g,"")}`;call.textContent="Call";
  const del=document.createElement("button");del.className="delete-contact";del.textContent="×";del.title="Delete contact";del.addEventListener("click",()=>{if(confirm(`Remove ${c.name} from your trusted circle?`)){contacts.splice(i,1);localStorage.setItem("saheli_contacts",JSON.stringify(contacts));renderContacts();populateJourneyContacts();toast("Contact removed.");}});
  item.append(av,meta,call,del);list.append(item);
 });
}
$("#contactForm").addEventListener("submit",e=>{
 e.preventDefault();const name=$("#contactName").value.trim(),phone=$("#contactPhone").value.trim(),relation=$("#contactRelation").value;
 if(!name||!phone){toast("Please complete the contact details.");return;}
 contacts.push({name,phone,relation});localStorage.setItem("saheli_contacts",JSON.stringify(contacts));e.target.reset();renderContacts();populateJourneyContacts();toast("Trusted contact added on this device.");
});
renderContacts();

const lessons={
 consent:{title:"Boundaries & consent",body:`<p>Consent means a clear, freely given and informed agreement. It can be changed or withdrawn at any time. Silence, pressure, fear or being unable to make a choice is not consent.</p><ul><li>You have the right to set personal boundaries.</li><li>You can say no to unwanted touch, messages or requests.</li><li>If someone ignores your boundaries, seek help from a trusted adult or support service.</li><li>If a child is at risk, Child Helpline 1098 is an official support option.</li></ul><p><b>Remember:</b> Responsibility for harassment or abuse always lies with the person who chooses to cause harm.</p>`},
 rights:{title:"Where to seek help in India",body:`<p>There are official support channels for different situations. In an immediate emergency, call <b>112</b>. Women seeking assistance or information can contact <b>181</b>. Children needing care and protection can contact <b>1098</b>. For cybercrime, visit <b>cybercrime.gov.in</b> or call <b>1930</b>. For legal aid, call <b>15100</b>.</p><ul><li>Choose a trusted adult, teacher or support person to accompany you if you wish.</li><li>Keep relevant messages or records if safe to do so.</li><li>You can ask support services about available options before deciding what to do.</li></ul><p>Helpline routing and availability may vary by location.</p>`},
 digital:{title:"Secure your digital accounts",body:`<p>Good digital habits can reduce the risk of account misuse.</p><ul><li>Use a different, strong password for each important account.</li><li>Turn on two-step verification wherever available.</li><li>Review who can see your posts, stories, location and contact details.</li><li>Do not share OTPs, passwords or recovery codes.</li><li>Be cautious with unknown links, attachments and requests for private images.</li><li>If an account is compromised, use the platform's official recovery process from a trusted device.</li></ul><p>If someone threatens or harasses you online, preserve evidence safely and seek trusted support.</p>`}
};
$$(".lesson-open").forEach(b=>b.addEventListener("click",()=>{const l=lessons[b.dataset.lesson];$("#lessonTitle").textContent=l.title;$("#lessonBody").innerHTML=l.body;$("#lessonModal").classList.remove("hidden");}));
$("#closeLesson").addEventListener("click",()=>$("#lessonModal").classList.add("hidden"));
$("#lessonModal").addEventListener("click",e=>{if(e.target.id==="lessonModal")e.currentTarget.classList.add("hidden");});

const questions=[
 {q:"Which number is India's pan-India emergency response number?",o:["100","112","181","1930"],a:1,e:"112 is the pan-India Emergency Response Support System number."},
 {q:"What should you do if someone shares a threatening fake profile of you?",o:["Argue with the account","Send them your password","Preserve evidence safely and report it","Ignore every support option"],a:2,e:"Preserve relevant evidence safely, report the account and seek trusted support."},
 {q:"Which helpline supports children in need of care and protection?",o:["1098","1930","15100","102"],a:0,e:"1098 is the Child Helpline."},
 {q:"What is a good way to protect an online account?",o:["Reuse one password everywhere","Share OTPs with friends","Disable all privacy settings","Use a unique password and two-step verification"],a:3,e:"Unique passwords and two-step verification improve account security."},
 {q:"What is the safest way to use a journey-sharing tool?",o:["Share details with someone you trust by choice","Post your live location publicly","Assume a map route is guaranteed safe","Share your password with a driver"],a:0,e:"Choose a trusted person and share only the information you are comfortable sharing."}
];
let qIndex=0,score=0,answered=false;
function renderQuestion(){
 const q=questions[qIndex];answered=false;$("#quizProgress").textContent=`QUESTION ${qIndex+1} OF ${questions.length}`;$("#quizScore").textContent=`${score} correct`;$("#quizQuestion").textContent=q.q;$("#quizOptions").innerHTML="";$("#quizFeedback").classList.add("hidden");$("#nextQuestion").disabled=true;$("#nextQuestion").textContent=qIndex===questions.length-1?"See my result":"Next question →";
 q.o.forEach((opt,i)=>{const b=document.createElement("button");b.className="quiz-option";b.textContent=String.fromCharCode(65+i)+". "+opt;b.addEventListener("click",()=>chooseAnswer(i));$("#quizOptions").append(b);});
}
function chooseAnswer(i){
 if(answered)return;answered=true;const q=questions[qIndex],buttons=$$(".quiz-option");
 buttons.forEach((b,j)=>{b.disabled=true;if(j===q.a)b.classList.add("correct");if(j===i&&i!==q.a)b.classList.add("wrong");});
 if(i===q.a)score++;$("#quizScore").textContent=`${score} correct`;$("#quizFeedback").textContent=(i===q.a?"Correct! ":"Not quite. ")+q.e;$("#quizFeedback").classList.remove("hidden");$("#nextQuestion").disabled=false;
}
$("#startQuiz").addEventListener("click",()=>{qIndex=0;score=0;$("#quizBox").classList.remove("hidden");renderQuestion();$("#quizBox").scrollIntoView({behavior:"smooth",block:"start"});});
$("#nextQuestion").addEventListener("click",()=>{if(!answered)return;if(qIndex<questions.length-1){qIndex++;renderQuestion();}else{$("#quizQuestion").textContent=`You scored ${score} out of ${questions.length}!`;$("#quizOptions").innerHTML="";$("#quizFeedback").textContent=score===5?"Excellent work. Keep learning and sharing reliable information.":"Every question is a chance to learn. Review the lessons and try again.";$("#quizFeedback").classList.remove("hidden");$("#nextQuestion").textContent="Try again";$("#nextQuestion").disabled=false;$("#nextQuestion").onclick=()=>{qIndex=0;score=0;renderQuestion();};}});
