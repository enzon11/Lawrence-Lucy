import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';

const configured = SUPABASE_URL.startsWith('https://') && SUPABASE_ANON_KEY.length > 20 && !SUPABASE_URL.includes('YOUR_');
const $ = id => document.getElementById(id);
const money = n => 'KSh ' + Number(n || 0).toLocaleString('en-KE');
let supabase;
if (configured) supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

function showStatus(message, error=false){ $('status').textContent=message; $('status').style.color=error?'#b42318':''; }
function renderStats(s){
  const pledged=Number(s.total_pledged||0), paid=Number(s.total_paid||0), target=Number(s.target_amount||350000);
  const outstanding=Math.max(0,pledged-paid), gap=Math.max(0,target-pledged), pct=target?Math.min(100,paid/target*100):0;
  $('redeemed').textContent=money(paid); $('redeemed-small').textContent=money(paid); $('pledged').textContent=money(pledged);
  $('outstanding').textContent=money(outstanding); $('gap').textContent=money(gap); $('target-label').textContent='Out of '+money(target)+' target';
  $('progress-percent').textContent=pct.toFixed(1)+'% achieved'; $('to-go').textContent=money(Math.max(0,target-paid))+' to go'; $('progress-fill').style.width=pct+'%';
}
async function loadPublic(){
  if(!configured){showStatus('Setup required: add your Supabase project URL and public anon key in config.js.');return;}
  const {data,error}=await supabase.rpc('public_fundraiser_totals');
  if(error){showStatus('Could not load published totals. Check the database setup.',true);return;}
  const totals=Array.isArray(data)?data[0]:data; if(totals)renderStats(totals);
}
async function loadAdmin(){
  const {data:{user}}=await supabase.auth.getUser();
  $('signed-out').hidden=!!user; $('signed-in').hidden=!user;
  if(!user)return;
  $('admin-email').textContent=user.email||'Administrator';
  await refreshRecords();
}
async function refreshRecords(){
  const {data:pledges,error}=await supabase.from('pledges').select('id,contributor_name,pledged_amount,payments(amount)').order('created_at',{ascending:false});
  if(error){showStatus('Unable to load private records. Check administrator permissions.',true);return;}
  $('records').innerHTML=''; $('payment-pledge').innerHTML='<option value="">Choose a pledge</option>';
  for(const p of (pledges||[])){
    const paid=(p.payments||[]).reduce((a,x)=>a+Number(x.amount),0), balance=Number(p.pledged_amount)-paid;
    const tr=document.createElement('tr');
    for(const value of [p.contributor_name,money(p.pledged_amount),money(paid),money(balance)]){const td=document.createElement('td');td.textContent=value;tr.appendChild(td)}
    $('records').appendChild(tr);
    const option=document.createElement('option');option.value=p.id;option.textContent=`${p.contributor_name} — ${money(balance)} balance`;option.disabled=balance<=0;$('payment-pledge').appendChild(option);
  }
  if(!pledges?.length)$('records').innerHTML='<tr><td colspan="4">No pledges recorded yet.</td></tr>';
  await loadPublic();
}
$('login-btn').addEventListener('click',async()=>{
  if(!configured)return showStatus('Supabase setup is not complete yet.',true);
  const {error}=await supabase.auth.signInWithPassword({email:$('email').value.trim(),password:$('password').value});
  if(error)return showStatus(error.message,true);$('password').value='';await loadAdmin();showStatus('Signed in successfully.');
});
$('logout-btn').addEventListener('click',async()=>{await supabase.auth.signOut();await loadAdmin();});
$('pledge-form').addEventListener('submit',async e=>{
  e.preventDefault();const amount=Number($('pledge-amount').value);if(!amount||amount<=0)return;
  const {error}=await supabase.from('pledges').insert({contributor_name:$('contributor').value.trim(),pledged_amount:amount});
  if(error)return showStatus(error.message,true);e.target.reset();await refreshRecords();showStatus('Pledge saved.');
});
$('payment-form').addEventListener('submit',async e=>{
  e.preventDefault();const amount=Number($('payment-amount').value),pledgeId=$('payment-pledge').value;if(!amount||amount<=0||!pledgeId)return;
  const {error}=await supabase.from('payments').insert({pledge_id:pledgeId,amount,note:$('payment-note').value.trim()||null});
  if(error)return showStatus(error.message,true);e.target.reset();await refreshRecords();showStatus('Payment recorded.');
});
if(configured){supabase.auth.onAuthStateChange(()=>loadAdmin());}
loadPublic();loadAdmin();
