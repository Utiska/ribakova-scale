const json=(value,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
export function validDate(value){return typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(value))&&new Date(value).toISOString().slice(0,10)===value;}
export function validateProfile(p){
 if(!p||!validDate(p.birth)||p.birth<'1900-01-01'||p.birth>new Date().toISOString().slice(0,10))return 'Enter a valid birthdate.';
 if(!Number.isInteger(p.age)||p.age<1||p.age>120)return 'Lifespan guess must be between 1 and 120 years.';
 if(typeof p.contribute!=='boolean')return 'Choose whether to contribute.';
 if(!Array.isArray(p.forecasts)||p.forecasts.length!==6||!p.forecasts.every(d=>validDate(d)&&d>='2000-01-01'&&d<='2200-12-31'))return 'Provide six valid milestone dates.';
 return null;
}
export async function api(request,env){
 const url=new URL(request.url),path=url.pathname;
 const id=request.headers.get('oai-authenticated-user-id'),email=request.headers.get('oai-authenticated-user-email');
 const user=id&&email?{id,email}:null;
 if(path==='/api/session'&&request.method==='GET'){
  if(!user)return json({signedIn:false,registered:false});
  if(!env.DB)return json({error:'Member storage is not available.'},503);
  const profile=await env.DB.prepare('SELECT birth, age, contribute, updated_at, choices FROM members WHERE user_id = ?').bind(id).first();
  const forecasts=profile?await env.DB.prepare('SELECT milestone, target_date FROM forecasts WHERE user_id = ? ORDER BY milestone').bind(id).all():{results:[]};
  return json({signedIn:true,registered:!!profile,email,profile:profile?{choices:profile.choices?JSON.parse(profile.choices):null,birth:profile.birth,age:profile.age,contribute:!!profile.contribute,updatedAt:profile.updated_at,forecasts:forecasts.results.map(r=>r.target_date)}:null});
 }
 if(path==='/api/comparisons'){
  if(!user)return json({error:'Sign in to compare profiles.'},401);
  if(!env.DB)return json({error:'Storage unavailable.'},503);
  if(request.method!=='GET'){
   if(request.headers.get('origin')!==url.origin||!request.headers.get('content-type')?.startsWith('application/json'))return json({error:'Invalid request.'},403);
   const p=await request.json().catch(()=>null);
   if(request.method==='DELETE'&&Number.isSafeInteger(p?.id)){
    await env.DB.prepare('DELETE FROM comparisons WHERE user_id=? AND id=?').bind(id,p.id).run();
   }else if(request.method==='POST'){
    if(!validDate(p?.birth)||p.birth<'1900-01-01'||p.birth>new Date().toISOString().slice(0,10)||!Number.isInteger(p.age)||p.age<1||p.age>120||![p.nickname,p.relation].every(v=>typeof v==='string'&&v.trim()&&v.length<=35))return json({error:'Check the name, relationship and dates.'},400);
    const added=await env.DB.prepare('INSERT INTO comparisons(user_id,nickname,relation,birth,age) SELECT ?,?,?,?,? WHERE (SELECT COUNT(*) FROM comparisons WHERE user_id=?)<3').bind(id,p.nickname.trim(),p.relation.trim(),p.birth,p.age,id).run();if(!added.meta.changes)return json({error:'Demo limit reached. Remove a comparison to add another.'},409);
   }else return json({error:'Invalid request.'},400);
  }
  const {results}=await env.DB.prepare('SELECT id,nickname,relation,birth,age FROM comparisons WHERE user_id=? ORDER BY id').bind(id).all();
  return json({people:results});
 }
 if(path==='/api/community'&&request.method==='GET'){
  if(!env.DB)return json({error:'Community storage is not available.'},503);
  const {results}=await env.DB.prepare('SELECT f.milestone, AVG(f.target_ms) AS target_ms, AVG(f.created_at) AS baseline_ms, COUNT(*) AS contributors FROM forecasts f JOIN members m ON m.user_id = f.user_id WHERE m.contribute = 1 GROUP BY f.milestone ORDER BY f.milestone').all();
  const count=await env.DB.prepare('SELECT COUNT(*) AS count FROM members WHERE contribute = 1').first();
  return json({contributors:count.count,forecasts:Array.from({length:6},(_,i)=>{const r=results.find(x=>x.milestone===i);return r?{date:new Date(Math.round(r.target_ms/86400000)*86400000).toISOString().slice(0,10),baseline:r.baseline_ms,count:r.contributors}:null;})});
 }
 if((path==='/api/profile'||path==='/api/preferences')&&request.method==='PUT'){
  if(!user)return json({error:'Sign in before saving your profile.'},401);
  if(request.headers.get('origin')!==url.origin)return json({error:'Invalid request origin.'},403);
  if(!request.headers.get('content-type')?.startsWith('application/json'))return json({error:'JSON required.'},415);
  const body=await request.text();if(body.length>6000)return json({error:'Profile too large.'},413);
  let p;try{p=JSON.parse(body);}catch{return json({error:'Invalid profile.'},400);}
  if(path==='/api/preferences'){
   if(!validDate(p?.birth)||p.birth<'1900-01-01'||p.birth>new Date().toISOString().slice(0,10)||!Number.isInteger(p.age)||p.age<1||p.age>120)return json({error:'Check your birthdate and lifespan.'},400);
   const c=p.choices;
   if(c&&(c.delay!==undefined&&(!Number.isInteger(c.delay)||c.delay<0||c.delay>15)||!Array.isArray(c.selected)||!c.selected.length||c.selected.length>3||new Set(c.selected).size!==c.selected.length||!c.selected.every(k=>['personal','community','scientific'].includes(k))||!Array.isArray(c.visible)||c.visible.length>6||!c.visible.every(i=>Number.isInteger(i)&&i>=0&&i<=5)||!Array.isArray(c.weights)||c.weights.length!==5||!c.weights.every(n=>Number.isInteger(n)&&n>=0&&n<=100)||!c.weights.slice(0,3).some(Boolean)||typeof c.only!=='boolean'||typeof c.combine!=='boolean'||typeof c.extensions!=='boolean'))return json({error:'Check the selected forecasts.'},400);
   const stamp=Date.now();
   await env.DB.prepare('INSERT INTO members (user_id,birth,age,contribute,created_at,updated_at,choices) VALUES (?,?,?,0,?,?,?) ON CONFLICT(user_id) DO UPDATE SET birth=excluded.birth,age=excluded.age,updated_at=excluded.updated_at,choices=COALESCE(excluded.choices,members.choices)').bind(id,p.birth,p.age,stamp,stamp,c?JSON.stringify(c):null).run();
   return json({saved:true});
  }
  const error=validateProfile(p);if(error)return json({error},400);
  if(!env.DB)return json({error:'Member storage is not available.'},503);
  const now=Date.now();
  const statements=[env.DB.prepare('INSERT INTO members (user_id,birth,age,contribute,created_at,updated_at) VALUES (?,?,?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET birth=excluded.birth,age=excluded.age,contribute=excluded.contribute,updated_at=excluded.updated_at').bind(id,p.birth,p.age,p.contribute?1:0,now,now)];
  p.forecasts.forEach((date,i)=>statements.push(env.DB.prepare('INSERT INTO forecasts (user_id,milestone,target_date,target_ms,created_at,updated_at) VALUES (?,?,?,?,?,?) ON CONFLICT(user_id,milestone) DO UPDATE SET target_date=excluded.target_date,target_ms=excluded.target_ms,updated_at=excluded.updated_at').bind(id,i,date,Date.parse(date),now,now)));
  statements.push(env.DB.prepare('INSERT INTO forecast_history (user_id,forecasts_json,recorded_at) VALUES (?,?,?)').bind(id,JSON.stringify(p.forecasts),now));
  await env.DB.batch(statements);
  return json({saved:true,registered:true,updatedAt:now});
 }
 return json({error:'Not found.'},404);
}
