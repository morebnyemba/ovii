/* Contact form: sends to /api/contact (proxied to the Ovii API) and shows the result in place. */
(function(){
var f=document.getElementById('contact');if(!f||!window.fetch)return;
var st=document.getElementById('contact-status'),btn=f.querySelector('button[type=submit]');
var topics={support:'Support',business:'Business & merchants',merchants:'Business & merchants',agents:'Agents',developers:'Developers',partnerships:'Partnerships',press:'Press'};
var t=topics[(new URLSearchParams(location.search).get('topic')||'').toLowerCase()];if(t)f.topic.value=t;
function say(msg,ok){st.hidden=false;st.textContent=msg;st.style.color=ok?'var(--acc)':''}
f.addEventListener('submit',function(e){e.preventDefault();if(!f.reportValidity())return;
btn.disabled=true;st.hidden=true;
var body={};new FormData(f).forEach(function(v,k){body[k]=v});
fetch(f.action,{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify(body)})
.then(function(r){
if(r.ok){f.reset();say('Thanks. Your message is with the Ovii team and we’ll reply by email.',true);return}
if(r.status===429){say('Too many messages from this connection. Please try again later, or email support@oviira.com.');return}
return r.json().then(function(d){var k=d&&Object.keys(d)[0],v=k&&d[k];say((Array.isArray(v)?v[0]:v)||'That didn’t send. Please try again.')})})
.catch(function(){say('That didn’t send. Check your connection and try again, or email support@oviira.com.')})
.then(function(){btn.disabled=false})})})();
