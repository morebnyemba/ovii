(function(){var els=document.querySelectorAll('.rv');if(!('IntersectionObserver' in window)){els.forEach(function(e){e.classList.add('on')});return}
var io=new IntersectionObserver(function(es){es.forEach(function(x){if(x.isIntersecting){x.target.classList.add('on');io.unobserve(x.target)}})},{threshold:.12});els.forEach(function(e){io.observe(e)})})();

/* Nav: mark the current page (skipped where the server already did), and let the
   mobile menu close on Escape, an outside tap, or choosing a link. */
(function(){var path=location.pathname.replace(/\/+$/,'')||'/';
if(!document.querySelector('nav [aria-current]'))document.querySelectorAll('.links a:not(.btn),.mnav a').forEach(function(a){if(a.getAttribute('href')===path)a.setAttribute('aria-current','page')});
var m=document.querySelector('details.mnav');if(!m)return;
function close(){m.open=false}
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&m.open){close();m.querySelector('summary').focus()}});
document.addEventListener('click',function(e){if(m.open&&!m.contains(e.target))close()});
m.addEventListener('click',function(e){if(e.target.closest('a'))close()})})();
