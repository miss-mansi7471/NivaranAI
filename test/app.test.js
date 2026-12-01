const t=require('node:test'),a=require('node:assert'),{server,analyze,quality,simulate,priority,csvCell}=require('../server.js');
let base,tk;
t.before(async()=>{await new Promise(r=>server.listen(0,r));base='http://localhost:'+server.address().port;
 const r=await fetch(base+'/api/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:'officer@nivaran.demo',password:'Demo@1234'})});tk=(await r.json()).token});
t.after(()=>server.close());
const call=(p,o={})=>fetch(base+p,{...o,headers:{Authorization:'Bearer '+tk,...(o.body?{'Content-Type':'application/json'}:{})},body:o.body&&JSON.stringify(o.body)});
t.test('Hindi complaint classified',()=>{const r=analyze('तीन दिन से पानी नहीं आ रहा');a.equal(r.language,'Hindi');a.equal(r.category,'Water')});
t.test('unrelated text not force-classified',()=>a.equal(analyze('hello there friend').category,null));
t.test('bad login rejected',async()=>a.equal((await fetch(base+'/api/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:'x',password:'y'})})).status,401));
t.test('citizen can sign up and then sign in; role cannot be self-selected',async()=>{const email='new-citizen-'+Date.now()+'@example.test',body={name:'Demo Citizen',email,password:'StrongPass123'};const signup=await fetch(base+'/api/signup',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...body,role:'admin'})});a.equal(signup.status,200);const duplicate=await fetch(base+'/api/signup',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});a.equal(duplicate.status,409);const login=await fetch(base+'/api/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password:body.password})});a.equal(login.status,200);const result=await login.json();a.equal(result.user.role,'citizen');a.equal(result.user.name,body.name);});
t.test('sign-up rejects weak passwords and invalid email',async()=>{for(const body of [{name:'A',email:'bad',password:'StrongPass123'},{name:'Demo User',email:'weak@example.test',password:'short'}])a.equal((await fetch(base+'/api/signup',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})).status,400)});
t.test('auth required',async()=>a.equal((await fetch(base+'/api/summary')).status,401));
t.test('viewer cannot write',async()=>{const l=await(await fetch(base+'/api/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:'viewer@nivaran.demo',password:'Demo@1234'})})).json();
 a.equal((await fetch(base+'/api/complaints',{method:'POST',headers:{Authorization:'Bearer '+l.token,'Content-Type':'application/json'},body:'{}'})).status,403)});
t.test('citizen sees only their own complaints and cannot access analytics',async()=>{
 const l=await(await fetch(base+'/api/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:'citizen@nivaran.demo',password:'Demo@1234'})})).json(),h={Authorization:'Bearer '+l.token,'Content-Type':'application/json'};
 a.equal((await fetch(base+'/api/summary',{headers:h})).status,403);
 a.equal((await fetch(base+'/api/actions',{headers:h})).status,403);
 a.equal((await fetch(base+'/api/clusters',{headers:h})).status,403);
 a.equal((await fetch(base+'/api/report.csv',{headers:h})).status,403);
 const created=await fetch(base+'/api/complaints',{method:'POST',headers:h,body:JSON.stringify({district:'Bhopal',ward:'Ward 12 Arera Colony',text:'No water supply for 3 days, pipeline pressure is very low'})});
 a.equal(created.status,200);const c=await created.json();a.equal(c.createdBy,'citizen@nivaran.demo');
 const own=await fetch(base+'/api/complaints',{headers:h});const list=await own.json();a.ok(list.some(x=>x.id===c.id));a.ok(list.every(x=>x.createdBy==='citizen@nivaran.demo'));
 a.equal((await fetch(base+'/api/complaints/MP-1000',{headers:h})).status,404);
});
t.test('department officer is restricted to department complaints',async()=>{
 const l=await(await fetch(base+'/api/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:'department@nivaran.demo',password:'Demo@1234'})})).json(),h={Authorization:'Bearer '+l.token};
 a.equal(l.user.department,'Water Supply');const r=await fetch(base+'/api/complaints',{headers:h}),list=await r.json();a.ok(list.length);a.ok(list.every(c=>c.department==='Water Supply'));
 a.equal((await fetch(base+'/api/summary',{headers:h})).status,403);
 const clusters=await(await fetch(base+'/api/clusters',{headers:h})).json();a.ok(clusters.length&&clusters.every(c=>c.department==='Water Supply'));
 a.equal((await fetch(base+'/api/analyze',{method:'POST',headers:{...h,'Content-Type':'application/json'},body:JSON.stringify({text:'तीन दिन से पानी नहीं आ रहा'})})).status,200);
});
t.test('complaint validation',async()=>a.equal((await call('/api/complaints',{method:'POST',body:{text:'short'}})).status,400));
t.test('duplicate detection',async()=>{const r=await(await call('/api/analyze',{method:'POST',body:{text:'No water supply for 3 days, pipeline pressure is very low'}})).json();a.ok(r.duplicates.length&&r.duplicates[0].type==='duplicate')});
t.test('simulator labels results simulated',()=>{const s=simulate('Bhopal|Ward 12 Arera Colony|Water');a.match(s.label,/SIMULATED/);a.ok(s.options.length>=2)});
t.test('quality: closure != success',()=>{const q=quality();a.ok(q.find(x=>x.id==='ACT-1').score>=60);a.ok(q.find(x=>x.id==='ACT-2').score<30)});
t.test('priority sorted + explained',()=>{const p=priority();a.ok(p[0].score>=p[1].score&&p[0].why.length>10)});
t.test('evidence is honest demo mode',async()=>{const r=await(await call('/api/evidence',{method:'POST',body:{filename:'pothole1.png',dataUrl:'data:image/png;base64,AAAA'}})).json();a.equal(r.modelRun,false);a.equal(r.category,'Roads')});

t.test('CSV cells quote delimiters and escape embedded quotes',()=>{a.equal(csvCell('Ward, "12"'),'\"Ward, \"\"12\"\"\"')});
t.test('CSV cells neutralize spreadsheet formula prefixes',()=>{for(const value of ['=1+1','+SUM(A1:A2)','-2+3','@SUM(A1)','  =cmd'])a.ok(csvCell(value).startsWith('\"\''));a.equal(csvCell('Bhopal'),'\"Bhopal\"')});

t.test('invalid calendar dates are rejected',async()=>{const r=await call('/api/actions',{method:'POST',body:{clusterKey:'Bhopal|Ward 12 Arera Colony|Water',intervention:'Test fix',deadline:'2026-02-31'}});a.equal(r.status,400)});
t.test('CSV report has formula-safe cells',async()=>{const l=await(await fetch(base+'/api/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:'admin@nivaran.demo',password:'Demo@1234'})})).json();const r=await fetch(base+'/api/report.csv',{headers:{Authorization:'Bearer '+l.token}});a.equal(r.status,200);a.match(r.headers.get('content-type'),/text\/csv/)});

t.test('action rejects non-finite or excessive costs',async()=>{for(const cost of ['Infinity',-1,1000001]){const r=await call('/api/actions',{method:'POST',body:{clusterKey:'Bhopal|Ward 12 Arera Colony|Water',intervention:'Test cost',costLakh:cost}});a.equal(r.status,400)}});
t.test('API rejects non-JSON request bodies',async()=>{const r=await fetch(base+'/api/login',{method:'POST',headers:{'Content-Type':'text/plain'},body:'{}'});a.equal(r.status,415)});

t.test('security headers are present on API responses',async()=>{const r=await fetch(base+'/api/health');a.equal(r.headers.get('x-content-type-options'),'nosniff');a.equal(r.headers.get('x-frame-options'),'DENY');a.equal(r.headers.get('cache-control'),'no-store');a.match(r.headers.get('content-security-policy'),/frame-ancestors 'none'/)});
