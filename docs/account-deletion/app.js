'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const active = window.STRP_DELETION_ENABLED === true && location.origin === 'https://legal.starcityrp.com';
  const api = '/api/v1/legal/account-deletion';
  let challenge = null, email = null, busy = false, done = false;
  const status = text => { $('status').textContent = text; };
  function state(){
    $('email-fields').disabled = !active || busy || Boolean(challenge) || done;
    $('code-fields').disabled = !active || busy || !challenge || done;
  }
  async function post(action,payload){
    const abort = new AbortController();
    const timer = setTimeout(()=>abort.abort(),15000);
    try {
      const res = await fetch(api + '/' + action,{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify(payload),credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal:abort.signal});
      if(res.status !== 202) return {status:res.status};
      if(!/^application\/json\b/i.test(res.headers.get('content-type')||'')) return {status:0};
      return {status:202,body:await res.json()};
    } catch { return {status:0}; } finally {clearTimeout(timer);}
  }
  const guid = /^[a-f0-9]{32}$/i;
  const ticket = /^(?:[a-f0-9]{32}|[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})$/i;
  $('challenge-form').addEventListener('submit',async e=>{
    e.preventDefault(); if(!active||busy||challenge||done||!$('email').checkValidity())return;
    busy=true; state(); status('Requesting a verification code…');
    const entered=$('email').value.trim();
    const r=await post('challenge',{email:entered});
    if(r.status===202&&typeof r.body?.challenge==='string'&&guid.test(r.body.challenge)){
      challenge=r.body.challenge; email=entered; status('If your account is eligible, a six-digit code has been requested. Check your inbox and Spam or Junk folder for the verification code. No deletion request has been submitted.');
    }else if(r.status===429){status('Too many attempts. Please wait before trying again.');}
    else if(r.status===400){status('Check the email format and try again.');}
    else{status('Verification service unavailable or response not confirmed. No success can be reported. Please try later or contact support.');}
    busy=false; state(); if(challenge)$('code').focus();
  });
  $('confirm-form').addEventListener('submit',async e=>{
    e.preventDefault(); const code=$('code').value;
    if(!active||busy||!challenge||done||!/^\d{6}$/.test(code)||!$('consent').checked)return;
    busy=true; state(); status('Verifying your code…');
    const r=await post('confirm',{email,challenge,code}); $('code').value='';
    if(r.status===202&&r.body?.progress==='Pending'&&typeof r.body?.requestId==='string'&&ticket.test(r.body.requestId)){
      done=true; challenge=null; email=null; $('email').value=''; $('consent').checked=false; $('reference').textContent=r.body.requestId; $('receipt').hidden=false;
      status('Verified request received. Status: Pending staff review. Your account has not been deleted.');
    }else if(r.status===400){status('Code invalid, expired, used or not accepted. No verified receipt returned. Check your code or start again.');}
    else if(r.status===429){status('Too many attempts. Please wait before trying again.');}
    else {status('The result could not be confirmed. Do not assume your request was accepted or rejected; contact support before trying again.'); done=true; challenge=null; email=null; $('email').value='';}
    busy=false; state();
  });
  $('reset').addEventListener('click',()=>{if(!active||busy||done)return; challenge=null;email=null;$('code').value='';$('consent').checked=false;status('No verified receipt. You may request a new code when the server permits it.');state();$('email').focus();});
  if(active)$('availability').textContent='Official secure endpoint enabled. Your email and code are sent only to this same-origin account service.';
  state();
})();
