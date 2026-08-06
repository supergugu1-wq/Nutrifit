const STORAGE_KEY = 'nutrifit30_state_v1';
const defaultMeals = [
  { name:'Café da manhã', foods:'Ex.: ovos, pão, fruta e café', calories:0, protein:0 },
  { name:'Lanche da manhã', foods:'Ex.: fruta ou iogurte', calories:0, protein:0 },
  { name:'Almoço', foods:'Ex.: arroz, feijão, proteína e salada', calories:0, protein:0 },
  { name:'Lanche da tarde', foods:'Ex.: sanduíche, iogurte ou vitamina', calories:0, protein:0 },
  { name:'Jantar', foods:'Ex.: refeição semelhante ao almoço', calories:0, protein:0 },
  { name:'Ceia', foods:'Opcional', calories:0, protein:0 }
];
const habits = ['Cumpri a meta de água','Comi proteína nas principais refeições','Incluí fruta ou legumes','Evitei beliscar sem fome','Registrei tudo que consumi','Dormi pelo menos 7 horas'];
const emptyDay = () => ({ meals: JSON.parse(JSON.stringify(defaultMeals)), water:0, weight:null, supplements:[], habits:habits.map(h=>({name:h,done:false})) });
let state = loadState();
let currentDay = state.currentDay || 1;

function loadState(){
  const saved = localStorage.getItem(STORAGE_KEY);
  if(saved) return JSON.parse(saved);
  return {profile:{calories:2000,protein:130,waterMl:2500},currentDay:1,days:Array.from({length:30},emptyDay)};
}
function saveState(){ state.currentDay=currentDay; localStorage.setItem(STORAGE_KEY,JSON.stringify(state)); render(); }
const el=id=>document.getElementById(id);

function calcProfile(e){
  e.preventDefault();
  const sex=el('sex').value, age=+el('age').value, weight=+el('weight').value, height=+el('height').value;
  const activity=+el('activity').value, goal=el('goal').value, targetWeight=+el('targetWeight').value;
  const bmr = sex==='male' ? 10*weight + 6.25*height - 5*age + 5 : 10*weight + 6.25*height - 5*age - 161;
  let calories = bmr*activity;
  if(goal==='lose') calories -= 450;
  if(goal==='gain') calories += 300;
  calories = Math.max(sex==='male'?1500:1200, Math.round(calories/10)*10);
  const proteinFactor = goal==='gain'?1.9:goal==='lose'?1.8:1.6;
  const protein=Math.round(weight*proteinFactor);
  const waterMl=Math.round((weight*35)/100)*100;
  const bmi=weight/((height/100)**2);
  state.profile={name:el('name').value,sex,age,weight,height,targetWeight,activity,goal,calories,protein,waterMl,bmi};
  saveState();
}

function render(){
  const p=state.profile||{}; const day=state.days[currentDay-1];
  el('currentDayLabel').textContent=currentDay;
  el('heroDay').textContent=currentDay;
  el('calorieResult').textContent=p.calories?`${p.calories} kcal`:'—';
  el('proteinResult').textContent=p.protein?`${p.protein} g`:'—';
  el('waterResult').textContent=p.waterMl?`${(p.waterMl/1000).toFixed(1).replace('.',',')} L`:'—';
  el('bmiResult').textContent=p.bmi?`${p.bmi.toFixed(1)} (${bmiLabel(p.bmi)})`:'—';
  el('dailyGoalCalories').textContent=`${p.calories||2000} kcal`;
  el('heroCalories').textContent=`${p.calories||2000} kcal`;
  const consumed=day.meals.reduce((s,m)=>s+(+m.calories||0),0);
  const remaining=(p.calories||2000)-consumed;
  el('consumedCalories').textContent=`${consumed} kcal`;
  el('remainingCalories').textContent=`${remaining} kcal`;
  el('remainingCalories').style.color=remaining<0?'#d84b4b':'';
  const calPct=Math.min(100,Math.round(consumed/(p.calories||2000)*100));
  el('calorieBar').style.width=`${calPct}%`;
  const waterGoal=p.waterMl||2500;
  el('waterLiters').textContent=`${(day.water/1000).toFixed(1).replace('.',',')} L`;
  el('waterGoalLabel').textContent=`${(waterGoal/1000).toFixed(1).replace('.',',')} L`;
  el('waterBar').style.width=`${Math.min(100,day.water/waterGoal*100)}%`;
  el('heroWater').textContent=`${(day.water/1000).toFixed(1).replace('.',',')} / ${(waterGoal/1000).toFixed(1).replace('.',',')} L`;
  el('dailyWeight').value=day.weight??'';
  renderMeals(day);
  renderSupplements(day);
  renderHabits(day);
  const completedMeals=day.meals.filter(m=>(+m.calories||0)>0).length;
  const completedSupps=day.supplements.filter(s=>s.done).length;
  const totalItems=day.meals.length+day.supplements.length+day.habits.length+1;
  const doneItems=completedMeals+completedSupps+day.habits.filter(h=>h.done).length+(day.water>=waterGoal?1:0);
  const progress=Math.round(doneItems/totalItems*100);
  el('heroProgress').textContent=`${progress}%`;
  el('heroMeals').textContent=`${completedMeals} / ${day.meals.length}`;
  el('heroSupps').textContent=`${completedSupps} / ${day.supplements.length}`;
}
function bmiLabel(v){return v<18.5?'baixo peso':v<25?'adequado':v<30?'sobrepeso':'elevado'}
function renderMeals(day){
  el('mealsList').innerHTML=day.meals.map((m,i)=>`<div class="meal-item"><div><h4>${escapeHtml(m.name)}</h4><p>${escapeHtml(m.foods)}</p></div><div class="meal-meta"><span class="pill">${m.calories||0} kcal</span><span class="pill">${m.protein||0} g proteína</span><button class="remove-btn" onclick="removeMeal(${i})">Excluir</button></div></div>`).join('');
}
function renderSupplements(day){
  el('supplementList').innerHTML=day.supplements.length?day.supplements.map((s,i)=>`<div class="supplement-item"><div><h4>${escapeHtml(s.name)}</h4><p>${escapeHtml(s.dose)}${s.time?' • '+s.time:''}</p></div><div class="check-wrap"><label><input type="checkbox" ${s.done?'checked':''} onchange="toggleSupplement(${i})"> tomado</label><button class="remove-btn" onclick="removeSupplement(${i})">Excluir</button></div></div>`).join(''):'<p style="color:#66736c">Nenhum suplemento adicionado.</p>';
}
function renderHabits(day){
  el('habitsList').innerHTML=day.habits.map((h,i)=>`<label class="habit"><input type="checkbox" ${h.done?'checked':''} onchange="toggleHabit(${i})"><span>${h.name}</span></label>`).join('');
}
function escapeHtml(t){return String(t).replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]))}
window.removeMeal=i=>{state.days[currentDay-1].meals.splice(i,1);saveState()};
window.removeSupplement=i=>{state.days[currentDay-1].supplements.splice(i,1);saveState()};
window.toggleSupplement=i=>{const s=state.days[currentDay-1].supplements[i];s.done=!s.done;saveState()};
window.toggleHabit=i=>{const h=state.days[currentDay-1].habits[i];h.done=!h.done;saveState()};

el('profileForm').addEventListener('submit',calcProfile);
el('prevDay').onclick=()=>{if(currentDay>1){currentDay--;saveState()}};
el('nextDay').onclick=()=>{if(currentDay<30){currentDay++;saveState()}};
el('saveWeight').onclick=()=>{state.days[currentDay-1].weight=+el('dailyWeight').value||null;saveState()};
document.querySelectorAll('.water-add').forEach(b=>b.onclick=()=>{state.days[currentDay-1].water+=+b.dataset.ml;saveState()});
el('waterUndo').onclick=()=>{state.days[currentDay-1].water=Math.max(0,state.days[currentDay-1].water-250);saveState()};
el('addMealBtn').onclick=()=>el('mealModal').classList.remove('hidden');
el('addSupplementBtn').onclick=()=>el('supplementModal').classList.remove('hidden');
document.querySelectorAll('.modal-close').forEach(b=>b.onclick=()=>el(b.dataset.close).classList.add('hidden'));
window.addEventListener('click',e=>{if(e.target.classList.contains('modal'))e.target.classList.add('hidden')});
el('mealForm').onsubmit=e=>{e.preventDefault();state.days[currentDay-1].meals.push({name:el('mealName').value,foods:el('mealFoods').value,calories:+el('mealCalories').value||0,protein:+el('mealProtein').value||0});e.target.reset();el('mealModal').classList.add('hidden');saveState()};
el('supplementForm').onsubmit=e=>{e.preventDefault();state.days[currentDay-1].supplements.push({name:el('supplementName').value,dose:el('supplementDose').value,time:el('supplementTime').value,done:false});e.target.reset();el('supplementModal').classList.add('hidden');saveState()};
el('resetBtn').onclick=()=>{if(confirm('Deseja apagar todo o progresso e começar novamente?')){localStorage.removeItem(STORAGE_KEY);state=loadState();currentDay=1;render()}};
render();
