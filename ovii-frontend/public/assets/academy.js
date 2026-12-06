(function(){
var T=[['basics','Money Basics','The habits everything else stands on.'],['scam','Scam-Proof','Spot it. Stop it. Don’t share it.'],['hustle','Hustle &amp; Business','Get paid, keep records, know your margin.'],['old','Old Wisdom, New Tools','What our grandparents knew, with today’s tools.']];
var IC={basics:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v10M9.5 9.8c0-1 1-1.6 2.5-1.6s2.5.7 2.5 1.7-1 1.4-2.5 1.7-2.5.6-2.5 1.7 1 1.7 2.5 1.7 2.5-.6 2.5-1.6"/></svg>',scam:'<svg viewBox="0 0 24 24"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/></svg>',hustle:'<svg viewBox="0 0 24 24"><path d="M4 9l2-5h12l2 5M5 9v11h14V9M9 20v-6h6v6M4 9a3 3 0 0 0 5 0 3 3 0 0 0 6 0 3 3 0 0 0 5 0"/></svg>',old:'<svg viewBox="0 0 24 24"><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5M8 7h7"/></svg>'};
var Q=[
['basics','Pay yourself first','Set aside a small, fixed amount for savings as soon as money arrives, before you spend. Small and regular beats big and rare.','What does “pay yourself first” mean?',['Save before you spend','Spend on yourself first','Borrow to invest'],0,'Saving first turns a good intention into a habit.'],
['basics','The emergency cushion','A small cushion for surprises, like a repair or a medical bill, stops one bad week turning into debt. Start with a week of essentials and grow from there.','Why build an emergency fund?',['To avoid borrowing when surprises hit','To show off savings','To pay for luxuries'],0,'The point is to stay in control when life happens.'],
['basics','What inflation does','When prices rise over time, the same money buys less. Money that just sits idle slowly loses buying power, so it’s worth thinking about how you hold value.','What does inflation do to money that sits idle?',['It buys less over time','It buys more over time','Nothing at all'],0,'Rising prices shrink what each unit of money can buy.'],
['scam','Nobody needs your PIN','Real providers never need your PIN or one-time code. Anyone asking for them, however friendly or official they sound, is trying to take your money.','A caller says they’re from your wallet and asks for the code just sent to you. What now?',['Hang up and don’t share it','Read it out quickly','Send it by SMS instead'],0,'A one-time code is a key. Giving it away hands over the door.'],
['scam','Too good to be true','“Send $10, get $100 back” and other doubling schemes pay early joiners with later joiners’ money, then collapse. Fast, huge returns are the bait.','What do “doubling” schemes usually run on?',['Money from newer victims','Secret investments','Government support'],0,'If the return sounds impossible, the product is you.'],
['scam','Urgency is a weapon','Scammers rush you: “Act now or lose your account.” Pressure is designed to stop you thinking. Pause, then check using the official channel you already trust.','What’s the best response to “do this right now or else”?',['Pause and verify through an official channel','Do it fast to be safe','Ask them to prove it by SMS'],0,'Slowing down breaks the scam.'],
['hustle','Separate the money','Keep business money and personal money apart, even if it’s the same person. It shows you what the business really earns and makes records simple.','Why separate business and personal money?',['To see what the business really earns','To pay more tax','To impress customers'],0,'Clear lines make clear numbers.'],
['hustle','Know your margin','Profit is the selling price minus every cost: stock, transport and packaging. Count them all, or you’ll think you’re winning while you’re standing still.','You buy an item for 8, spend 1 on transport and sell it for 10. What’s your profit?',['1','2','10'],0,'10 − 8 − 1 = 1. Hidden costs eat margin.'],
['hustle','Write it down','Record every sale and every expense, even small ones. Records show what works, catch leaks, and make partners and lenders take you seriously.','What’s the biggest benefit of keeping records?',['You can see what works and what leaks','You never pay anything','Customers pay faster'],0,'You can’t grow what you can’t see.'],
['old','Rotating savings clubs','For generations communities have pooled money in rotating savings clubs: mukando in Zimbabwe, stokvels in South Africa. Everyone contributes regularly and members take turns receiving the pot.','What makes a rotating savings club work?',['Regular contributions, trust and clear rules','Secrecy','Guaranteed profit'],0,'Discipline and trust do the heavy lifting.'],
['old','Compounding','Earnings on earnings. Over long periods, small steady amounts grow because growth builds on earlier growth. Starting early matters more than starting big.','What matters most for compounding?',['Time, and starting early','Luck','Spending more'],0,'Time is the ingredient you can’t buy back.'],
['old','Ubuntu economics','Ubuntu says “I am because we are.” Strong communities lend, share and vouch for each other. Modern tools let that trust travel further, as long as it’s guarded.','What is the idea at the heart of ubuntu?',['I am because we are','Every person for themselves','Money fixes everything'],0,'Shared trust is an asset. Protect it.']
];
var K='ovii_academy_v1',S=null;
try{S=JSON.parse(localStorage.getItem(K))}catch(e){}
S=S&&typeof S==='object'?S:{};
/* Saved progress goes into innerHTML later: coerce it to the expected shapes so
   corrupted or hand-edited storage can neither break the page nor inject markup. */
S={xp:Math.max(0,parseInt(S.xp,10)||0),streak:Math.max(0,parseInt(S.streak,10)||0),
last:/^[\d-]{0,10}$/.test(S.last)?S.last:'',daily:/^[\d-]{0,10}$/.test(S.daily)?S.daily:'',
done:S.done&&typeof S.done==='object'?S.done:{},b:S.b&&typeof S.b==='object'?S.b:{}};
function sv(){try{localStorage.setItem(K,JSON.stringify(S))}catch(e){}}
function $(i){return document.getElementById(i)}
function ds(t){var d=new Date(t);return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()}
function today(){return ds(Date.now())}
function touch(){var t=today();if(S.last===t)return;S.streak=(S.last===ds(Date.now()-864e5))?S.streak+1:1;S.last=t}
var RK=[[0,'Newcomer'],[30,'Mover'],[70,'Rebel'],[120,'Architect'],[200,'Legend']];
var BD={first:'First Move',basics:'Foundations',scam:'Scam-Proof',hustle:'Hustler',old:'Old Soul',fire:'On Fire',grad:'Graduate'};
function count(t){var n=0,d=0;Q.forEach(function(q,i){if(q[0]===t){n++;if(S.done[i])d++}});return[d,n]}
function badges(){if(Object.keys(S.done).length)S.b.first=1;T.forEach(function(t){var c=count(t[0]);if(c[0]===c[1])S.b[t[0]]=1});if(S.streak>=3)S.b.fire=1;if(Object.keys(S.done).length===Q.length)S.b.grad=1}
function rank(){var i=0;RK.forEach(function(r,k){if(S.xp>=r[0])i=k});return i}
function render(){
var r=rank(),lo=RK[r][0],nx=RK[r+1],p=nx?Math.round((S.xp-lo)/(nx[0]-lo)*100):100;
$('dash').innerHTML='<div class="panel"><small class="eyebrow" style="margin:0 0 10px">Your rank</small><div class="xp">'+RK[r][1]+'</div><div class="bar"><i style="width:'+p+'%"></i></div><small style="color:var(--mut)">'+S.xp+' XP'+(nx?' · '+(nx[0]-S.xp)+' XP to '+nx[1]:' · top rank')+'</small></div><div class="panel"><small class="eyebrow" style="margin:0 0 10px">Streak and badges</small><div class="xp">'+S.streak+'<span style="font-size:18px;letter-spacing:0;color:var(--mut)"> day'+(S.streak===1?'':'s')+'</span></div><div class="bdg" style="margin-top:16px">'+Object.keys(BD).map(function(k){return'<span class="'+(S.b[k]?'on':'')+'">'+BD[k]+'</span>'}).join('')+'</div></div>';
$('trk').innerHTML=T.map(function(t){var c=count(t[0]);return'<div class="card"><div class="ico">'+IC[t[0]]+'</div><h3>'+t[1]+'</h3><p>'+t[2]+'</p><p style="margin-top:10px;color:var(--acc)">'+c[0]+' of '+c[1]+' done</p><button class="btn o" data-t="'+t[0]+'">'+(c[0]===c[1]?'Replay':'Start')+' →</button></div>'}).join('');
$('daily').textContent=S.daily===today()?'Challenge done today ✓':'Play today’s challenge →'}
var qs=[],qi=0,mode='',got=0,xp0=0;
function play(ids,m){qs=ids;qi=0;mode=m;got=0;xp0=S.xp;$('player').hidden=false;show();$('player').scrollIntoView()}
function show(){var q=Q[qs[qi]],t=T.filter(function(x){return x[0]===q[0]})[0];
$('player').innerHTML='<small class="eyebrow" style="margin:0 0 12px">'+t[1]+' · '+(qi+1)+' of '+qs.length+'</small><h3 style="font-size:28px;letter-spacing:-1px;margin:0 0 10px">'+q[1]+'</h3><p style="color:var(--mut);font-size:18px">'+q[2]+'</p><p style="font-weight:700;margin:22px 0 6px">'+q[3]+'</p><div id="opts">'+shuf(q[4].map(function(o,i){return[o,i]})).map(function(o){return'<button class="opt" data-i="'+o[1]+'">'+o[0]+'</button>'}).join('')+'</div><div id="fb"></div>'}
function shuf(a){return a.sort(function(){return Math.random()-.5})}
function answer(i){var id=qs[qi],q=Q[id],ok=i===q[5];
[].forEach.call(document.querySelectorAll('#opts .opt'),function(b){b.disabled=true;b.classList.add(+b.dataset.i===q[5]?'ok':'no')});
if(ok){got++;if(!S.done[id]){S.done[id]=1;S.xp+=10}}
touch();badges();sv();
$('fb').innerHTML='<p style="margin:16px 0"><b style="color:var(--acc)">'+(ok?'Right. ':'Not quite. ')+'</b>'+q[6]+'</p><button class="btn" id="nx">'+(qi+1<qs.length?'Next →':'Finish')+'</button>'}
function next(){if(qi+1<qs.length){qi++;show();return}
var bonus=0;if(mode==='daily'&&S.daily!==today()){S.daily=today();S.xp+=15;bonus=15}
touch();badges();sv();render();
$('player').innerHTML='<h3 style="font-size:28px;letter-spacing:-1px;margin:0 0 8px">Done. '+got+' of '+qs.length+' right.</h3><p style="color:var(--mut)">You earned '+(S.xp-xp0)+' XP'+(bonus?', including the daily bonus':'')+'. Keep the streak alive.</p><div class="cta"><button class="btn" id="bk">Back to tracks</button><a class="btn o" href="/register">Open an Ovii account →</a></div>'}
document.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;
if(b.dataset.t){var ids=[];Q.forEach(function(q,i){if(q[0]===b.dataset.t)ids.push(i)});play(ids,'track')}
else if(b.classList.contains('opt')){answer(+b.dataset.i)}
else if(b.id==='nx'){next()}
else if(b.id==='bk'){$('player').hidden=true;$('trk').scrollIntoView()}
else if(b.id==='daily'){play(shuf(Q.map(function(_,i){return i})).slice(0,3),'daily')}});
badges();render()})();
