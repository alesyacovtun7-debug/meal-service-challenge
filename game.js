const titles=['Choose Your Response','Complete the Dialogue','Meal Service Simulator']
const seats=['3A','3B','4A','4B','5A','5B','6A','6B']
const sir='Can I help you, sir?',madam='Can I help you, madam?',here='Here you are!',enjoy='Enjoy your meal!',thanks='I am pleased to help you!',service='I am at your service.',offer='Would you like a steak?',rec='I highly recommend the salmon.'
const call='The passenger has pressed the call button.', unsure="I don't know what to choose.", beef="I'd like beef, please.",give='Hand the tray to the passenger.',eat='The passenger is ready to eat.',thank='Thank you!'
const choices=[
 [0,call,sir,enjoy,here],
 [1,call,madam,'Would you like salmon?',enjoy],
 [2,unsure,rec,here,enjoy],
 [3,'Offer the passenger a steak.',offer,here,service,'steak'],
 [4,beef,'Unfortunately, we ran out of beef, but I can offer you chicken.',enjoy,'I highly recommend the beef.','chicken'],
 [5,give,here,'Can I help you?',offer,'salmon'],
 [6,eat,enjoy,'Unfortunately, we ran out of salmon.',sir,'chicken'],
 [7,thank,thanks,'Would you like chicken?','Unfortunately, we ran out of beef.'],
 [0,'I need some help, please.',service,enjoy,'I highly recommend the tuna.']
]
const gaps=[
 [0,beef,'Unfortunately, we ran out of |beef|, but I can offer you |chicken|.','chicken'],
 [1,unsure,'I highly |recommend| the |salmon|.','salmon'],
 [2,'What can I have?','Would you |like| a |steak|?','steak'],
 [3,give,'|Here| you |are|!','chicken'],
 [4,eat,'Enjoy your |meal|!','salmon'],
 [6,call,'Can I |help| you, |madam|?'],
 [5,thank,'I am pleased to |help| you!'],
 [7,"I'd like lamb, please.",'Unfortunately, we have run out of |lamb|, but I can offer you |tuna|.','tuna'],
 [3,unsure,'I highly |recommend| the |mussels|.','mussels'],
 [0,'What else do you have?','Would you |like| some |sausages|?','sausages']
]
const phrases={sir,madam,here,enjoy,thanks,rec:'I highly recommend the …',offer:'Would you like …?',out:'Unfortunately, we ran out of …, but I can offer you …'}
const starters={sir:'Can I …',madam:'Can I …',here:'Here …',enjoy:'Enjoy …',thanks:'I am …',rec:'I highly …',offer:'Would you …',out:'Unfortunately, we …'}
const instructions={sir:'Offer to help. Address him politely.',madam:'Offer to help. Address her politely.',here:'Select the requested meal and hand it over.',enjoy:'Wish him a good meal.',thanks:'Reply to her thanks.',rec:'Recommend a meal.',offer:'Offer one or two meals.',out:'Explain what has run out and offer another meal.'}
const initial={chicken:3,beef:1,salmon:2,steak:2,shrimps:2,tuna:1,lamb:0}
const shuffle=a=>{a=[...a];for(let i=a.length-1;i;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const norm=v=>v.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'’]/g,'').replace(/[.,!?;:“”"…]/g,' ').replace(/\s+/g,' ').trim()
const dish=f=>f==='steak'?'a steak':f
const key='cof.meals.v1'
function fresh(l,repeat=false){
 const order=Array.from({length:[9,10,7][l]},(_,i)=>i)
 return {l,order:repeat&&l<2?shuffle(order):order,i:0,permutation:shuffle([0,1,2]),stock:{...initial},errors:[],hits:0,tries:0,help:0,draft:[],step:'',done:false}
}
let data={levels:[fresh(0),fresh(1),fresh(2)],page:-1}
try{data=JSON.parse(localStorage.getItem(key))||data}catch{}
let s
function save(){try{localStorage.setItem(key,JSON.stringify(data))}catch{}}
function enter(l){
 data.page=l;s=data.levels[l]
 if(l===2&&!s.step)setup()
 render();window.scrollTo(0,0)
}
function setup(){
 s.person=s.i
 s.step=['sir','out','rec','offer','here','out','madam'][s.i]
 s.food=['chicken','lamb','','','steak','',''][s.i]
 s.accepted=false;s.zoom=false;s.delivered=false;s.notice=''
 if(s.i===4&&!s.stock.steak)s.step='out'
 if(s.i===5){
  // If the learner has spread orders evenly, another crew member finishes a portion.
  if(!s.last){
   s.last=['tuna','beef'].find(f=>s.stock[f]===1)
   s.stock[s.last]--
   s.notice='Another crew member has just served the last portion of '+s.last+'.'
  }
  s.food=s.last
 }
 if(s.i===6)s.food=shuffle(Object.keys(initial).filter(f=>s.stock[f]))[0]
}
function promptFor(){
 return ({sir:call,madam:call,out:"I'd like "+dish(s.food)+", please.",rec:unsure,offer:'What do you have today?',here:(s.accepted?'Yes, '+dish(s.food):"I'd like "+dish(s.food))+", please.",enjoy:"That looks good!",thanks:thank})[s.step]
}
function check(raw){
 const t=norm(raw).replace(/^(?:of course|certainly|yes) /,'').replace(/ (?:please|sir|madam)$/,(m)=>['sir','madam'].includes(s.step)?m:'')
 const fixed={sir:/^(can|may|could) i (help|assist) you sir$/,madam:/^(can|may|could) i (help|assist) you madam$/,here:/^here you (are|go)$/,enjoy:/^(enjoy your meal|bon appetit|i hope you enjoy your meal)$/,thanks:/^(i am|im) (at your service|(very )?(pleased|happy|glad) to help( you)?)$|^you(re| are) welcome$/}
 if(fixed[s.step]){
  if(!fixed[s.step].test(t))return 'Check the wording and spelling.'
  if(s.step==='here'&&s.selected!==s.food)return 'Select '+s.food+' on the trolley first.'
  return ''
 }
 let foods
 if(s.step==='out'){
  const m=t.match(/^(?:unfortunately |(?:im |i am )?sorry )?(?:we ran|we have run|weve run|we are|were) out of (?:the )?(\w+) (?:but )?(?:i can offer you|we can offer you|would you like|may i offer you|can i offer you) (.+?)(?: instead)?$/)
  if(!m)return 'Explain the shortage, then offer a different meal.'
  if(foodName(m[1])!==s.food)return 'Check which meal the passenger asked for.'
  foods=[m[2]]
 }else{
  const match=s.step==='rec'?t.match(/^(?:i (?:highly |really |would )?recommend|id recommend|may i recommend) (.+)$/):t.match(/^(?:would you like(?: to have)?|may i offer you|can i offer you) (.+)$/)
  if(!match)return s.step==='rec'?'Check the verb for a recommendation.':'Ask a polite question.'
  foods=match[1].split(' or ')
 }
 const names=foods.map(foodName)
 if(names.length>2||new Set(names).size!==names.length)return 'Offer one meal or two different meals.'
 for(const f of names){
  if(!Object.hasOwn(initial,f))return 'Check the meal name and spelling.'
  if(!s.stock[f])return '“Isn’t '+f+' sold out? Please offer something else.”'
 }
 s.food=names[Math.floor(Math.random()*names.length)]
 return ''
}
function foodName(str){return str.replace(/^(?:the |some |a (?=steak$))/,'').replace(/^shrimp$/,'shrimps')}
function hint(){
 s.hint=true;render()
}
function respond(value){
 if(s.done||s.success)return
 let error=''
 if(s.l===0){s.chosen=value;if(value!==0)error='Try again! Think about the situation.'}
 if(s.l===1){
  const words=gaps[s.order[s.i]][2].split('|').filter((_,i)=>i%2)
  s.bad=words.map((w,i)=>norm(s.draft[i]||'')!==norm(w))
  if(s.bad.some(Boolean))error='Try again! Check the underlined words.'
 }
 if(s.l===2)error=check(s.draft[0]||'')
 if(s.l===2)s.zoom=true; s.tries++
 if(error){
  if(!s.fail){
   const {errors,order,review,...snapshot}=s
   s.errors.push({...snapshot,id:order[s.i],label:phrase()})
  }
  s.fail=(s.fail||0)+1;s.error=error
  if(s.fail>=2)s.hint=true
 }else{
  if(s.hint)s.help++
  s.hits++;s.error='';s.fail=0;s.hint=false;s.draft=[]
  s.success=true
  if(s.l===2&&!s.review){
   let next={sir:'here',madam:'here',rec:'here',out:'here',offer:'here'}[s.step]
   if(s.step==='here'){
    if(--s.stock[s.food]===0)s.last=s.food
    s.delivered=true
    next=s.i===4?'enjoy':s.i===6?'thanks':null
   }
   if(next){s.accepted=['out','rec','offer'].includes(s.step);s.step=next;s.success=false;s.selected='';s.notice=''}
  }
 }
 render()
}
function phrase(){
 const id=s.order[s.i]
 return s.l===2?phrases[s.step]:s.l===0?choices[id][2]:gaps[id][2].replaceAll('|','')
}
function resetItem(){
 Object.assign(s,{success:false,hint:false,selected:'',draft:[],bad:[],chosen:null,error:'',fail:0,permutation:shuffle([0,1,2])})
 if(s.review){
  const {step,person,food,stock,delivered,accepted}=s.review[s.i]
  Object.assign(s,{step,person,food,stock,delivered,accepted,zoom:true})
 }else if(s.l===2)setup()
}
function next(){
 if(++s.i===s.order.length)s.done=true
 else resetItem()
 render();window.scrollTo(0,0)
}
function practise(){
 const r=fresh(s.l)
 r.review=s.errors;r.order=s.errors.map(e=>e.id)
 data.levels[s.l]=s=r;resetItem();render()
}
function restart(l){data.levels[l]=fresh(l,true);enter(l)}

const main=document.querySelector('main')
const percent=()=>Math.round((s.i+Number(!!s.success&&!s.done))*100/s.order.length)
const served=()=>s.i+Number(!s.done&&!!s.success)
const satisfaction=()=>s.tries?Math.round(100*(s.hits-s.help*.15)/s.tries)+'%':'—'
const pic=(f,alt='')=>'<img src="assets/'+f+'.webp" alt="'+alt+'">'
const action=(text,fn,cls='')=>'<button type="button" class="'+cls+'" onclick="'+fn+'">'+text+'</button>'
function home(){
 return `<section class="hero"><div><small>Cabin Crew:</small><h1>Meal Service<br>Challenge</h1><p>Serve your passengers and make them happy!</p>
 ${action('Start Challenge &nbsp; →',data.levels[0].done?'restart(0)':'enter(0)','primary')}</div></section>
 <section class="routes">${titles.map((title,i)=>{
 const level=data.levels[i]
 return action('<b>0'+(i+1)+'</b><span><small>'+(level.done?'Completed':level.tries?'Resume · '+level.i+' / '+level.order.length:'Level '+(i+1))+'</small>'+title+'</span><strong>↗</strong>','enter('+i+')')
 }).join('')}</section>`
}
function stats(){
 return `<div class="stats"><div><small>Current Level</small>${s.l+1} / 3</div><div><small>${s.review?'Reviewed':'Passengers Served'}</small>${served()} / ${s.order.length}</div><div><small>Progress</small>${percent()}% <progress value="${percent()}" max="100"></progress></div><div><small>Passenger Satisfaction</small>${satisfaction()}</div></div>`
}
function results(){
 return `<section class="results"><small>${s.review?'Practice':'Level '+(s.l+1)}</small><h1>${s.review?'Practice Complete!':s.l===2?'Meal Service Complete!':'Level Complete!'}</h1>
 ${stats()}<h3>Correct Responses &nbsp; ${s.hits} / ${s.tries}</h3>
 <p>${s.hits-s.help} without hints</p><h3>Phrases to Practise</h3>
 ${[...new Set(s.errors.map(e=>e.label))].map(x=>'<p>'+x+'</p>').join('')||'<p>All clear. Excellent work!</p>'}
 <div class="actions">${s.l<2?action('Next Level →','enter('+(s.l+1)+')','primary'):''}
 ${action('Play Again','restart('+s.l+')',s.l===2?'primary':'')}
 ${s.errors.length?action('Practise Mistakes','practise()'):'<button disabled>Practise Mistakes</button>'}
 ${action('Back to Menu','enter(-1)')}</div></section>`
}
function portrait(p,msg,meal){
 const happy=s.success||s.delivered||s.accepted&&!s.error
 return `<div class="portrait ${s.zoom?'zoom':''}">${pic((happy?'s':'p')+p,'Passenger in seat '+seats[p])}
 <b class="seat">Seat ${seats[p]}${s.success?' · Served':''}</b>
 ${msg===call&&!happy?'<b class="call">Call</b>':''}
 ${meal?'<div class="tray">'+pic(meal,meal)+'</div>':''}</div>`
}
function feedback(){
 let tip=s.l===2?starters[s.step]:s.l===1?gaps[s.order[s.i]][2].split('|').filter((_,i)=>i%2).map(w=>w[0]+'…').join(' / '):phrase().split(' ')[0]+' …'
 return `<div role="status">${s.error?'<p class="error">'+s.error+'</p>':''}${s.hint?'<p class="tip">Start with &nbsp; '+tip+'</p>':''}</div>`
}
function proceed(){
 return `<div class="actions"><strong>${['Correct!','Well done!','Excellent choice!'][s.i%3]}</strong>${action(s.i+1===s.order.length?'View Results':'Next →','next()','primary')}</div>`
}
function input(i){
 return '<input required autocomplete="off" spellcheck="false" maxlength="160" aria-label="Response '+(i+1)+'" oninput="s.draft['+i+']=this.value;save()" '+(s.bad?.[i]?'aria-invalid="true"':'')+(s.l===2?' placeholder="Type your response…"':'')+'>'
}
function practice(){
 const id=s.order[s.i],item=(s.l?gaps:choices)[id], [p,msg]=item,meal=s.l?item[3]:item[5]
 const shortage=msg===beef||msg.includes('lamb')
 let body
 if(s.l===0)body=s.permutation.map((n,j)=>action('<b>'+'ABC'[j]+'</b>'+item[n+2],'respond('+n+')',s.chosen===n?'wrong':'')).join('')
 else body='<div class="fill">'+item[2].split('|').map((w,i)=>i%2?input((i-1)/2):w).join('')+'</div>'
 return `<section class="practice">${portrait(p,msg,meal)}<article><small>Seat ${seats[p]} &nbsp; / &nbsp; ${s.i+1} of ${s.order.length}</small>
 <h2>${msg}</h2>${shortage?'<p>'+ (msg===beef?'Beef':'Lamb')+' sold out · '+(s.l?'Offer the meal shown.':'Chicken available.')+'</p>':''}
 <small>Cabin crew</small>
 ${s.success?'<h2 class="good">'+phrase()+'</h2>'+proceed():`<form onsubmit="respond();return false">${body}${feedback()}<div class="actions">${s.l?'<button class="primary">Check Answer</button>':''}${action('Need a hint?','hint()','link')}</div></form>`}
 </article></section>`
}
function selectMeal(f){
 s.selected=f;save()
 document.querySelectorAll('aside button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.food===f)))
}
function sim(){
 const p=s.person,msg=promptFor()
 const trolley=Object.entries(s.stock).map(([f,n])=>`<button data-food="${f}" aria-pressed="${s.selected===f}" onclick="selectMeal('${f}')" ${!n||s.success||s.delivered?'disabled':''}>${pic(f)}<span>${f}</span><b>${n||'Sold out'}</b></button>`).join('')
 const row=seats.slice(0,7).map((seat,i)=>`<button ${i!==p?'disabled':''} onclick="s.zoom=true;render(true)">${pic((i<p&&!s.review||i===p&&s.success?'s':'p')+i)}${seat}${!s.review&&i<p||i===p&&s.success?' ✓':''}</button>`).join('')
 return `<section class="sim"><div class="cabin"><div class="row">${row}</div>
 ${s.zoom?portrait(p,msg,s.delivered||s.success&&s.step==='here'?s.food:null):action('Select seat '+seats[p]+' →','s.zoom=true;render(true)','select')}
 </div><aside><h3>Meal Trolley</h3>${trolley}</aside>
 <article>${s.success?'<h2>'+(s.review?'Well done!':p===6?'Have a lovely day!':'Thank you!')+'</h2>'+proceed():`
 ${s.notice?'<div>'+s.notice+'</div>':''}
 <h2>“${msg===call?'Excuse me!':msg}”</h2>
 <p>${instructions[s.step]}</p>
 <form onsubmit="respond();return false"><div class="send">${input(0)}<button class="primary">Send Response</button></div>${feedback()}${action('Need a hint?','hint()','link')}</form>`}</article></section>`
}
function render(animate=false){
 save()
 document.body.className=s?'inside':'home'
 document.querySelector('nav').innerHTML=titles.map((t,i)=>action('Level '+(i+1)+'<span> &nbsp; '+t+'</span>','enter('+i+')',data.page===i?'active':'')).join('')
 document.querySelector('#menu').hidden=!s
 main.innerHTML=!s?home():s.done?results():stats()+'<div class="heading"><h2>'+(s.review?'Practise Mistakes':titles[s.l])+'</h2>'+action('Restart level','if(confirm(&quot;Restart this level and clear its progress?&quot;))restart('+s.l+')','link')+'</div>'+(s.l===2?sim():practice())
 main.querySelectorAll('input').forEach((el,i)=>el.value=s.draft[i]||'')
 if(animate)main.querySelector('.zoom')?.classList.add('approach')
 if(s?.error)main.querySelector('[aria-invalid],input')?.focus({preventScroll:true})
}
enter(data.page)


