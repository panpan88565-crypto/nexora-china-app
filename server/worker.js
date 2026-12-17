// Nexora free server: Cloudflare Workers (free 100k req/day) + D1 (free 5GB)
// Accounts + posts metadata live in D1; video files live in GitHub Releases
// (media-v*) or R2 — this API only stores URLs, never video bytes.
const enc = new TextEncoder();
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
async function sha256(s) { return hex(await crypto.subtle.digest("SHA-256", enc.encode(s))); }
async function hashPw(pw, salt) {
  const key = await crypto.subtle.importKey("raw", enc.encode(pw), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: enc.encode(salt), iterations: 100000, hash: "SHA-256" }, key, 256);
  return hex(bits);
}
const json = (o, status = 200) => new Response(JSON.stringify(o), {
  status, headers: { "content-type": "application/json", "access-control-allow-origin": "*",
    "access-control-allow-headers": "content-type,authorization,x-nexora-edition,x-founder-emergency,x-selfie-signature", "access-control-allow-methods": "GET,POST,OPTIONS", "x-content-type-options": "nosniff", "x-frame-options": "DENY", "referrer-policy": "no-referrer", "cache-control": "no-store" } });

/* ===== Nexora Firewall (own WAF + rate limit) =====
   In-isolate sliding windows + strike auto-ban. No DB hit on the hot path.
   Kill switch: env FW_DISABLED=1. Allowlist: env FW_ALLOW_IPS="ip1,ip2".
   Limits are generous for real app use, strict on auth/AI abuse surfaces. */
const FW={hits:new Map(),strikes:new Map(),bans:new Map(),lastSweep:0};
const fwIp=req=>req.headers.get("cf-connecting-ip")||
  (req.headers.get("x-forwarded-for")||"").split(",")[0].trim()||"unknown";
function fwSweep(now){ if(now-FW.lastSweep<60000)return; FW.lastSweep=now;
  for(const[k,v]of FW.hits) if(now-v[v.length-1]>600000)FW.hits.delete(k);
  for(const[k,v]of FW.bans) if(v<now)FW.bans.delete(k);
  for(const[k,v]of FW.strikes) if(now-v[v.length-1]>600000)FW.strikes.delete(k); }
function fwHit(key,limit,windowMs,now){
  let a=FW.hits.get(key); if(!a){a=[];FW.hits.set(key,a);}
  while(a.length&&now-a[0]>=windowMs)a.shift();
  a.push(now);
  return a.length<=limit?0:Math.ceil((windowMs-(now-a[0]))/1000);
}
const FW_WAF=[
  /\.\.[\/\\]/,/%00|\x00/,/<\s*script/i,/javascript\s*:/i,
  /\bunion\s+(all\s+)?select\b/i,/\b(drop|truncate)\s+table\b/i,
  /'\s*or\s+'?\d+'?\s*=\s*'?\d+/i,/\bxp_cmdshell\b/i,/\/etc\/passwd/i,
  /(^|\/)\.(env|git|svn|aws|ssh)(\/|\?|$)/i,/\/(wp-admin|wp-login|phpmyadmin|adminer)/i,
  /\.php(\?|$)/i,/\(\)\s*\{.*\};/];
function fwCheck(req,env,url,p){
  if(env&&env.FW_DISABLED==="1")return null;
  const now=Date.now(); fwSweep(now);
  const ip=fwIp(req);
  if(env&&env.FW_ALLOW_IPS&&env.FW_ALLOW_IPS.split(",").map(x=>x.trim()).includes(ip))return null;
  const deny=(status,code,retry)=>({status,code,retry});
  if(!["GET","POST","OPTIONS","HEAD"].includes(req.method))return deny(405,"FW_METHOD");
  if(req.url.length>4096)return deny(414,"FW_URL_TOO_LONG");
  const cl=Number(req.headers.get("content-length")||0);
  if(cl>8*1024*1024)return deny(413,"FW_BODY_TOO_LARGE");
  let probe=p; try{probe=decodeURIComponent((p+"?"+url.searchParams.toString()).replace(/\+/g," "));}catch(e){}
  for(const re of FW_WAF) if(re.test(probe))return deny(403,"FW_WAF_BLOCK");
  const banUntil=FW.bans.get(ip)||0;
  if(banUntil>now)return deny(403,"FW_BANNED",Math.ceil((banUntil-now)/1000));
  if(p==="/api/health")return null;
  const rules=[[600,60000,"all"]];
  if(req.method==="POST")rules.push([180,60000,"write"]);
  if(/^\/(api)\/(login|register|auth\/refresh|account\/login-sync|founder\/)/.test(p))
    rules.push([30,600000,"auth"]);
  if(p==="/api/asr")rules.push([30,60000,"asr"]);
  if(p==="/api/translate")rules.push([120,60000,"translate"]);
  if(p==="/api/handwriting")rules.push([60,60000,"handwriting"]);
  if(p.startsWith("/api/admin/"))rules.push([120,60000,"admin"]);
  for(const[limit,win,name]of rules){
    const retry=fwHit(ip+"|"+name,limit,win,now);
    if(retry){
      let st=FW.strikes.get(ip); if(!st){st=[];FW.strikes.set(ip,st);}
      while(st.length&&now-st[0]>=600000)st.shift();
      st.push(now);
      if(st.length>=5){FW.bans.set(ip,now+30*60000);return deny(403,"FW_BANNED",1800);}
      return deny(429,"FW_RATE_LIMITED",retry);
    }
  }
  return null;
}
const fwResponse=d=>new Response(JSON.stringify({ok:false,error:d.code,
  message:d.status===429?"请求太频繁，请稍后再试":"请求已被奈索拉防火墙拦截"}),
  {status:d.status,headers:{"content-type":"application/json",
   "access-control-allow-origin":"*","x-nexora-firewall":d.code,
   ...(d.retry?{"retry-after":String(d.retry)}:{})}});

const pub = u => u && ({ id: u.id, email: u.email, name: u.name, username: u.username,
  publicId: u.public_id, avatar: u.avatar, bio: u.bio, role: u.role, banned: !!u.banned,
  inviteCode: u.invite_code || u.username, invitedCount: u.invited_count || 0, points: u.points || 0 });

// 真实用户推流(v4.17.7):所有真实邮箱注册用户一视同仁。发布/过审即建随机目标,
// 浏览按时间曲线慢慢涨到目标再停(封顶2万),赞/收藏/评论/关注按比例跟涨(赞封顶2K)。
// 懒计算:rotation/stats 请求时结算,不需定时任务;无赞也涨浏览。
const trafficPlan = now => { const r = Math.random;
  const tv = Math.round(600 + Math.pow(r(), 1.6) * 7400);
  return { target_views: tv, target_likes: Math.min(2000, Math.round(tv * (0.02 + r() * 0.06))),
    target_collects: Math.round(tv * (0.004 + r() * 0.016)),
    target_comments: 3 + Math.floor(r() * 13),
    target_follows: Math.floor(r() * Math.max(2, tv * 0.004)),
    traffic_started_at: now, traffic_tau_h: 3 + r() * 9 }; };
async function settleTraffic(env, rows) {
  const now = Date.now();
  for (const x of rows) {
    if (x.review_status !== "approved" || x.banned) continue;
    if (!x.target_views) { const t = trafficPlan(x.created_at || now);
      try { await env.DB.prepare("UPDATE posts SET target_views=?,target_likes=?,target_collects=?,target_comments=?,target_follows=?,traffic_started_at=?,traffic_tau_h=? WHERE id=?")
        .bind(t.target_views,t.target_likes,t.target_collects,t.target_comments,t.target_follows,t.traffic_started_at,t.traffic_tau_h,x.id).run();
        Object.assign(x, t); } catch (e) { continue; } }
    const elapsedH = Math.max(0, (now - (x.traffic_started_at || x.created_at || now)) / 36e5);
    let prog = 1 - Math.exp(-elapsedH / Math.max(1, x.traffic_tau_h || 6));
    if (elapsedH < 0.02) prog = Math.max(prog, 0.015);
    const views = Math.min(20000, Math.max(x.views || 0, Math.round(x.target_views * prog)));
    const likes = Math.min(2000, Math.max(x.likes || 0, Math.round((x.target_likes || 0) * prog)));
    const collects = Math.max(x.collects || 0, Math.round((x.target_collects || 0) * prog));
    const comments = Math.max(x.comments_count || 0, Math.round((x.target_comments || 0) * prog));
    const follows = Math.max(x.follows_gained || 0, Math.round((x.target_follows || 0) * prog));
    if (views !== x.views || likes !== x.likes) {
      try { await env.DB.prepare("UPDATE posts SET views=?,likes=?,collects=?,comments_count=?,follows_gained=? WHERE id=?")
        .bind(views, likes, collects, comments, follows, x.id).run(); } catch (e) {} }
    Object.assign(x, { views, likes, collects, comments_count: comments, follows_gained: follows });
  }
  return rows;
}

const ensureArchive = async env => { await env.DB.prepare(
  "CREATE TABLE IF NOT EXISTS account_archives(user_id TEXT PRIMARY KEY, archive_json TEXT NOT NULL, updated_at INTEGER NOT NULL)").run(); };
const cleanArchive = (a, email) => { a = a && typeof a === "object" ? a : {};
  const str = (v, n) => String(v || "").slice(0, n);
  const arr = v => Array.isArray(v) ? v.slice(0, 2000).map(x => String(x).slice(0, 80)) : [];
  return { email, name: str(a.name, 60), username: str(a.username, 40),
    publicId: str(a.publicId, 40), bio: str(a.bio, 500),
    avatar: str(a.avatar, 400000), cover: str(a.cover, 600000),
    city: str(a.city, 40), ipRegion: "", /* client-reported region never accepted; server cf only */
    privacy: (()=>{const pr=a.privacy&&typeof a.privacy==="object"?{...a.privacy}:{};
      delete pr.privateAccount;delete pr.isPrivate;delete pr.private_cn;delete pr.private_global;
      delete pr.selfieVerified;delete pr.selfieVerifiedAt;delete pr.identityVerified;return pr;})(),
    following: arr(a.following), collects: arr(a.collects), blocked: arr(a.blocked),
    likes: arr(a.likes), points: Math.max(0, Number(a.points) || 0),
    ownPosts: Array.isArray(a.ownPosts) ? a.ownPosts.slice(-50) : [],
    at: Number(a.at) || Date.now(), version: str(a.version, 20) }; };
/* 保护优先合并:空/默认资料绝不覆盖服务器已有真实资料 */
const mergeArchive = (oldA, newA) => { if (!oldA) return newA; const o = { ...oldA };
  for (const k of ["name","username","publicId","bio","avatar","cover","city"]) /* ipRegion: historical value kept in JSON, never merged/displayed */
    if (newA[k] && newA[k] !== "奈索拉用户") o[k] = newA[k];
  for (const k of ["following","collects","blocked","likes"])
    if (newA[k] && newA[k].length) o[k] = newA[k];
  if (newA.privacy && Object.keys(newA.privacy).length) o.privacy = newA.privacy;
  if (newA.ownPosts && newA.ownPosts.length) o.ownPosts = newA.ownPosts;
  o.points = Math.max(oldA.points || 0, newA.points || 0);
  o.at = Date.now(); o.version = newA.version || oldA.version; return o; };
const saveArchive = async (env, uid, archive) => { await ensureArchive(env);
  const row = await env.DB.prepare("SELECT archive_json FROM account_archives WHERE user_id=?").bind(uid).first();
  const oldA = row ? JSON.parse(row.archive_json) : null;
  const merged = mergeArchive(oldA, archive);
  await env.DB.prepare("INSERT INTO account_archives(user_id,archive_json,updated_at) VALUES(?,?,?) ON CONFLICT(user_id) DO UPDATE SET archive_json=excluded.archive_json,updated_at=excluded.updated_at")
    .bind(uid, JSON.stringify(merged), Date.now()).run();
  await env.DB.prepare("UPDATE users SET name=COALESCE(NULLIF(?,'奈索拉用户'),name),avatar=CASE WHEN ?<>'' THEN ? ELSE avatar END,bio=CASE WHEN ?<>'' THEN ? ELSE bio END WHERE id=?")
    .bind(merged.name || "", merged.avatar || "", merged.avatar || "", merged.bio || "", merged.bio || "", uid).run();
  return merged; };
const loadArchive = async (env, uid) => { await ensureArchive(env);
  const row = await env.DB.prepare("SELECT archive_json FROM account_archives WHERE user_id=?").bind(uid).first();
  return row ? JSON.parse(row.archive_json) : null; };

/* ===== Founder Access (confirmed 2026-12-15) =====
   Founder: QQ identity, China daily ops + cn emergency, Global normal login +
   emergency eligibility only (no global daily ops). Assistant Gmail: highest
   ops controller, but can never delete/overwrite/take over founder identity,
   founder grants, or recovery keys. Separate cn/global recovery keys, hashed.
   Additive tables/columns only; legacy endpoints preserved (default cn). */
const FOUNDER_EMAIL_DEFAULT="2283132244@qq.com";
const OPS_EMAIL_DEFAULT="panpan88565@gmail.com";
const founderEmail=env=>String(env.FOUNDER_EMAIL||FOUNDER_EMAIL_DEFAULT).toLowerCase();
const opsEmail=env=>String(env.OPS_CONTROLLER_EMAIL||OPS_EMAIL_DEFAULT).toLowerCase();
const normEdition=e=>e==="global"?"global":"cn";
const OFFICIAL_SEED=[
 ["nexora-official","cn","奈索拉","nexora","red"],
 ["bot-tiyu","cn","奈索拉体育","nexoraSports","yellow"],
 ["bot-gongyi","cn","奈索拉公益","nexoraCharity","yellow"],
 ["bot-sports","global","NEXORA Sports","nexora_sports","yellow"]];
async function addCol(env,table,col,decl){
  try{const {results}=await env.DB.prepare(`PRAGMA table_info(${table})`).all();
    if(results.length&&!results.some(r=>r.name===col))
      await env.DB.prepare(`ALTER TABLE ${table} ADD COLUMN ${col} ${decl}`).run();
  }catch(e){}
}
let _faReady=null;
async function ensureFounderAccess(env){
  if(_faReady)return _faReady;
  _faReady=(async()=>{
    const stmts=[
    "CREATE TABLE IF NOT EXISTS founder_identity(id TEXT PRIMARY KEY,email TEXT UNIQUE NOT NULL,created_at INTEGER,updated_at INTEGER)",
    "CREATE TABLE IF NOT EXISTS founder_recovery_keys(edition TEXT PRIMARY KEY,salt TEXT NOT NULL,key_hash TEXT NOT NULL,version INTEGER DEFAULT 1,created_at INTEGER,rotated_at INTEGER,revoked_at INTEGER,failed_attempts INTEGER DEFAULT 0,locked_until INTEGER DEFAULT 0,last_used_at INTEGER)",
    "CREATE TABLE IF NOT EXISTS founder_sessions(token_hash TEXT PRIMARY KEY,edition TEXT NOT NULL,user_id TEXT,expires_at INTEGER NOT NULL,created_at INTEGER,revoked_at INTEGER)",
    "CREATE TABLE IF NOT EXISTS operator_roles(id TEXT PRIMARY KEY,user_id TEXT NOT NULL,edition TEXT NOT NULL,role TEXT NOT NULL,granted_by TEXT,granted_at INTEGER,revoked_at INTEGER,UNIQUE(user_id,edition,role))",
    "CREATE TABLE IF NOT EXISTS official_accounts(id TEXT PRIMARY KEY,edition TEXT NOT NULL,name TEXT,username TEXT,badge TEXT,status TEXT DEFAULT 'active',created_at INTEGER,updated_at INTEGER)",
    "CREATE TABLE IF NOT EXISTS official_account_operators(id TEXT PRIMARY KEY,official_account_id TEXT NOT NULL,user_id TEXT NOT NULL,edition TEXT NOT NULL,can_publish INTEGER DEFAULT 1,can_edit INTEGER DEFAULT 1,can_delete INTEGER DEFAULT 1,granted_by TEXT,granted_at INTEGER,revoked_at INTEGER,UNIQUE(official_account_id,user_id))",
    "CREATE TABLE IF NOT EXISTS audit_logs(id TEXT PRIMARY KEY,actor_user_id TEXT,actor_email TEXT,edition TEXT,action TEXT,target_type TEXT,target_id TEXT,detail_json TEXT,prev_hash TEXT,entry_hash TEXT,created_at INTEGER)",
    "CREATE TABLE IF NOT EXISTS reports(id TEXT PRIMARY KEY,edition TEXT NOT NULL,reporter_id TEXT,target_type TEXT,target_id TEXT,reason TEXT,status TEXT DEFAULT 'open',reviewer_id TEXT,resolution TEXT,created_at INTEGER,updated_at INTEGER)",
    "CREATE TABLE IF NOT EXISTS hot_topics(id TEXT PRIMARY KEY,edition TEXT NOT NULL,keyword TEXT,score REAL DEFAULT 0,rank INTEGER,region TEXT DEFAULT '',status TEXT DEFAULT 'active',created_by TEXT,updated_at INTEGER)",
    "CREATE TABLE IF NOT EXISTS regional_rankings(id TEXT PRIMARY KEY,edition TEXT NOT NULL,region TEXT,keyword TEXT,score REAL DEFAULT 0,rank INTEGER,status TEXT DEFAULT 'active',created_by TEXT,updated_at INTEGER)",
    "CREATE TABLE IF NOT EXISTS sports_events(id TEXT PRIMARY KEY,edition TEXT NOT NULL,league TEXT,home_team TEXT,away_team TEXT,home_score INTEGER,away_score INTEGER,status TEXT,starts_at INTEGER,source TEXT,created_by TEXT,updated_at INTEGER)",
    "CREATE TABLE IF NOT EXISTS kv(k TEXT PRIMARY KEY,v TEXT)",
    "CREATE TABLE IF NOT EXISTS refresh_tokens(token_hash TEXT PRIMARY KEY,user_id TEXT NOT NULL,edition TEXT NOT NULL,expires_at INTEGER NOT NULL,created_at INTEGER,last_used_at INTEGER,revoked_at INTEGER)",
    "CREATE TABLE IF NOT EXISTS maintenance_events(id TEXT PRIMARY KEY,edition TEXT NOT NULL,active INTEGER NOT NULL,mode TEXT,actor_user_id TEXT,actor_email TEXT,revoked_sessions INTEGER DEFAULT 0,revoked_refresh_tokens INTEGER DEFAULT 0,created_at INTEGER,detail_json TEXT)",
    "CREATE TABLE IF NOT EXISTS sports_posts(id TEXT PRIMARY KEY,source TEXT,title TEXT,text TEXT,images TEXT,at INTEGER)",
    "CREATE TABLE IF NOT EXISTS flow_library(id TEXT PRIMARY KEY,title TEXT,video_url TEXT,cover TEXT,topic TEXT,author_id TEXT,review_status TEXT,banned INTEGER DEFAULT 0,age_gate INTEGER DEFAULT 0,source TEXT,at INTEGER)",
    "CREATE TABLE IF NOT EXISTS flow_batches(id TEXT PRIMARY KEY,batch_no INTEGER,ids TEXT,created_at INTEGER)",
    "CREATE TABLE IF NOT EXISTS selfie_verifications(id TEXT PRIMARY KEY,user_id TEXT NOT NULL,edition TEXT NOT NULL,status TEXT NOT NULL,provider TEXT,provider_session_id TEXT UNIQUE,idempotency_key TEXT,consent_version TEXT,consent_at INTEGER,method TEXT DEFAULT 'liveness',score_band TEXT,fail_reason_code TEXT,created_at INTEGER,decided_at INTEGER,expires_at INTEGER,revoked_at INTEGER,UNIQUE(user_id,edition,idempotency_key))",
    "CREATE TABLE IF NOT EXISTS selfie_appeals(id TEXT PRIMARY KEY,user_id TEXT NOT NULL,edition TEXT NOT NULL,verification_id TEXT,reason TEXT,status TEXT DEFAULT 'open',reviewer_id TEXT,decided_at INTEGER,created_at INTEGER)"];
    for(const q of stmts)await env.DB.prepare(q).run();
    for(const [t,c,d] of [["users","auth_version","INTEGER DEFAULT 1"],["users","edition","TEXT DEFAULT 'cn'"],
      ["sessions","edition","TEXT DEFAULT 'cn'"],["sessions","mfa_verified_at","INTEGER"],["sessions","revoked_at","INTEGER"],["sessions","created_at","INTEGER"],
      ["posts","edition","TEXT DEFAULT 'cn'"],["posts","official_account_id","TEXT"],
      ["posts","created_by_operator_id","TEXT"],["posts","updated_by_operator_id","TEXT"],
      ["posts","type","TEXT DEFAULT 'video'"],["posts","text","TEXT DEFAULT ''"],["posts","images_json","TEXT DEFAULT '[]'"],
      ["users","private_cn","INTEGER DEFAULT 0"],["users","private_global","INTEGER DEFAULT 0"],["users","recent_ip_region","TEXT"],["users","recent_ip_region_at","INTEGER"],
      ["posts","ip_region_snapshot","TEXT"],["posts","ip_region_at","INTEGER"],
      ["sports_posts","edition","TEXT DEFAULT 'cn'"],["sports_posts","official_account_id","TEXT"],
      ["sports_posts","created_by_operator_id","TEXT"],
      ["flow_library","edition","TEXT DEFAULT 'cn'"],["flow_library","official_account_id","TEXT"],
      ["flow_library","created_by_operator_id","TEXT"],["flow_batches","edition","TEXT DEFAULT 'cn'"]])
      await addCol(env,t,c,d);
    await env.DB.prepare("INSERT INTO founder_identity(id,email,created_at,updated_at) VALUES('founder',?,?,?) ON CONFLICT(id) DO NOTHING")
      .bind(founderEmail(env),Date.now(),Date.now()).run();
    for(const [id,ed,name,un,badge] of OFFICIAL_SEED)
      await env.DB.prepare("INSERT INTO official_accounts(id,edition,name,username,badge,created_at,updated_at) VALUES(?,?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING")
        .bind(id,ed,name,un,badge,Date.now(),Date.now()).run();
  })();
  return _faReady;
}
async function audit(env,actor,edition,action,targetType,targetId,detail){
  try{await ensureFounderAccess(env);
    const prev=await env.DB.prepare("SELECT entry_hash FROM audit_logs ORDER BY created_at DESC,rowid DESC LIMIT 1").first();
    const id="a-"+hex(crypto.getRandomValues(new Uint8Array(8))),now=Date.now();
    const base=[prev?prev.entry_hash:"",actor?actor.id:"",actor?actor.email:"",edition||"",action,targetType||"",targetId||"",JSON.stringify(detail||{}),now].join("|");
    const entry=await sha256(base);
    await env.DB.prepare("INSERT INTO audit_logs(id,actor_user_id,actor_email,edition,action,target_type,target_id,detail_json,prev_hash,entry_hash,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)")
      .bind(id,actor?actor.id:null,actor?actor.email:null,edition||null,action,targetType||null,targetId||null,JSON.stringify(detail||{}),prev?prev.entry_hash:"",entry,now).run();
  }catch(e){}
}
const isFounder=(env,u)=>!!u&&String(u.email||"").toLowerCase()===founderEmail(env);
const isOpsController=(env,u)=>!!u&&String(u.email||"").toLowerCase()===opsEmail(env);
async function grantsFor(env,u){
  if(!u)return[];
  try{await ensureFounderAccess(env);
    const {results}=await env.DB.prepare("SELECT edition,role FROM operator_roles WHERE user_id=? AND revoked_at IS NULL").bind(u.id).all();
    return results||[];
  }catch(e){return[];}
}
/* Permission check. Founder: cn daily all + emergency both, NO global daily.
   Ops controller: highest daily ops both editions, never founder.* .
   Legacy role=admin: cn ops only (compat), never founder/global. */
async function hasPerm(env,u,edition,perm){
  if(!u)return false;
  edition=normEdition(edition);
  if(perm.startsWith("founder."))return isFounder(env,u);
  if(isFounder(env,u)){
    if(edition==="cn")return true;
    return perm.startsWith("emergency.")||perm==="server.status"||perm==="audit.read"||
      perm==="operators.revoke"||perm==="operators.restore"||perm==="accounts.suspend"||perm==="backup.restore";
  }
  if(isOpsController(env,u))return true; /* highest ops controller, founder.* excluded above */
  const grants=await grantsFor(env,u);
  const roles=grants.filter(g=>g.edition===edition).map(g=>g.role);
  if(roles.includes("ops_admin")||roles.includes(edition+"_ops_admin"))return true;
  const map={editor:["official.publish","official.edit","content.edit"],
    sports_editor:["sports.write","official.publish","official.edit"],
    moderator:["review.write","reports.write","moderation.write","appeals.write"],analyst:["analytics.read","audit.read"],maintenance_admin:["maintenance.write","server.status"]};
  for(const r of roles){const key=r.replace(/^(cn|global)_/,"");
    if((map[key]||[]).includes(perm))return true;}
  if(edition==="cn"&&u.role==="admin")return true; /* legacy compat */
  return false;
}
async function officialAllowed(env,u,accountId,action){
  await ensureFounderAccess(env);
  const acct=await env.DB.prepare("SELECT * FROM official_accounts WHERE id=?").bind(accountId).first();
  if(!acct)return{ok:false,status:404,error:"官号不存在"};
  if(isFounder(env,u)&&acct.edition!=="cn")return{ok:false,status:403,error:"创始人国际版无日常官号权限"};
  if(isFounder(env,u)||isOpsController(env,u))return{ok:true,acct};
  if(!(await hasPerm(env,u,acct.edition,"official."+action)))return{ok:false,status:403,error:"无官号权限"};
  const row=await env.DB.prepare("SELECT * FROM official_account_operators WHERE official_account_id=? AND user_id=? AND revoked_at IS NULL").bind(accountId,u.id).first();
  const col=action==="publish"?"can_publish":action==="edit"?"can_edit":"can_delete";
  if(!row||!row[col])return{ok:false,status:403,error:"未被授权代发该官号"};
  return{ok:true,acct};
}
/* MFA hook: set Worker secret FOUNDER_MFA_CODE (or replace with TOTP/passkey
   verifier). Fail-closed when FOUNDER_REQUIRE_MFA=1 and no verifier configured. */
function mfaOk(env,code){
  if(env.FOUNDER_MFA_CODE)return !!code&&String(code)===String(env.FOUNDER_MFA_CODE);
  if(String(env.FOUNDER_REQUIRE_MFA||"")==="1")return false;
  return true; /* hook not configured yet: founder session still required */
}
async function emergencySession(env,req,edition){
  const t=req.headers.get("x-founder-emergency")||"";
  if(!t)return null;
  await ensureFounderAccess(env);
  return env.DB.prepare("SELECT * FROM founder_sessions WHERE token_hash=? AND edition=? AND expires_at>? AND revoked_at IS NULL")
    .bind(await sha256(t),edition,Date.now()).first();
}


/* ===== IP location (China edition only, incremental) =====
   Server cf is the only trusted source; client ip/ipRegion/XFF ignored.
   Global: hard-disabled in code, fields deleted from responses, resolve 403.
   Historical posts snapshot NULL -> unavailable, never backfilled/guessed. */
const CN_REGION_CODE={BJ:"北京",TJ:"天津",HE:"河北",SX:"山西",NM:"内蒙古",LN:"辽宁",JL:"吉林",HL:"黑龙江",SH:"上海",JS:"江苏",ZJ:"浙江",AH:"安徽",FJ:"福建",JX:"江西",SD:"山东",HA:"河南",HB:"湖北",HN:"湖南",GD:"广东",GX:"广西",HI:"海南",CQ:"重庆",SC:"四川",GZ:"贵州",YN:"云南",SN:"陕西",GS:"甘肃",QH:"青海",NX:"宁夏",XJ:"新疆",XZ:"西藏"};
const CN_REGION_NAME={beijing:"北京",tianjin:"天津",hebei:"河北",shanxi:"山西","inner mongolia":"内蒙古",liaoning:"辽宁",jilin:"吉林",heilongjiang:"黑龙江",shanghai:"上海",jiangsu:"江苏",zhejiang:"浙江",anhui:"安徽",fujian:"福建",jiangxi:"江西",shandong:"山东",henan:"河南",hubei:"湖北",hunan:"湖南",guangdong:"广东",guangxi:"广西",hainan:"海南",chongqing:"重庆",sichuan:"四川",guizhou:"贵州",yunnan:"云南",shaanxi:"陕西",gansu:"甘肃",qinghai:"青海",ningxia:"宁夏",xinjiang:"新疆",tibet:"西藏",xizang:"西藏"};
const CN_PROVINCES=new Set(Object.values(CN_REGION_CODE));
function resolveIpRegion(req){
  const cf=req&&req.cf; if(!cf||!cf.country)return null;
  const country=String(cf.country).toUpperCase();
  if(country==="HK")return "中国香港";
  if(country==="MO")return "中国澳门";
  if(country==="TW")return "中国台湾";
  if(country==="CN"){
    const code=String(cf.regionCode||"").toUpperCase();
    if(CN_REGION_CODE[code])return CN_REGION_CODE[code];
    const name=String(cf.region||"").trim();
    if(CN_PROVINCES.has(name))return name;
    const mapped=CN_REGION_NAME[name.toLowerCase()];
    return mapped||null; /* unreliable -> unavailable, never guess */
  }
  try{const n=new Intl.DisplayNames(["zh-Hans"],{type:"region"}).of(country);
    return n&&n!==country?n:null;}catch(e){return null;}
}
async function ipLocationConfig(env){
  const dflt={china_ip_location_enabled:true,global_ip_location_enabled:false,gray_percent:100};
  try{await ensureFounderAccess(env);
    const row=await env.DB.prepare("SELECT v FROM kv WHERE k='config:ip_location'").first();
    if(row){const c=JSON.parse(row.v);
      return {china_ip_location_enabled:c.china_ip_location_enabled!==false,
        global_ip_location_enabled:false, /* hard cap: global always off */
        gray_percent:Math.min(100,Math.max(0,Number(c.gray_percent==null?100:c.gray_percent)))};}
  }catch(e){}
  return dflt;
}
function ipGrayIn(userId,gray){
  if(gray>=100)return true; if(gray<=0)return false;
  let h=0;const s=String(userId||"");
  for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))>>>0;
  return (h%100)<gray;
}
async function ipLocationEnabledFor(env,edition,userId){
  if(normEdition(edition)!=="cn")return false;
  const c=await ipLocationConfig(env);
  return c.china_ip_location_enabled&&ipGrayIn(userId,c.gray_percent);
}
const IP_LOCATION_KEYS=new Set(["ipRegion","ipRegionSnapshot","recentIpRegion","authorIpRegion","regionSnapshot","ip_region_snapshot","recent_ip_region"]);
function stripIpLocation(v){
  if(Array.isArray(v))return v.map(stripIpLocation);
  if(v&&typeof v==="object"){const o={};
    for(const [k,val] of Object.entries(v))if(!IP_LOCATION_KEYS.has(k))o[k]=stripIpLocation(val);
    return o;}
  return v;
}
async function archiveForEdition(env,archive,edition,user){
  if(!archive)return archive;
  const clean=stripIpLocation(JSON.parse(JSON.stringify(archive)));
  if(normEdition(edition)==="cn"&&user&&await ipLocationEnabledFor(env,"cn",user.id))
    clean.ipRegion=user.recent_ip_region||""; /* server recent value only */
  else if(normEdition(edition)==="cn")clean.ipRegion="";
  return clean;
}
async function touchRecentIpRegion(env,req,edition,userId){
  if(normEdition(edition)!=="cn"||!userId)return null;
  if(!await ipLocationEnabledFor(env,"cn",userId))return null;
  const region=resolveIpRegion(req);
  if(region){try{await ensureFounderAccess(env);
    await env.DB.prepare("UPDATE users SET recent_ip_region=?,recent_ip_region_at=? WHERE id=?")
      .bind(region,Date.now(),userId).run();}catch(e){}}
  return region;
}

/* ===== Bidirectional edition access (confirmed 2026-12-15) =====
   Public exit only: cf.country CN -> cn default/eligible, non-CN (incl
   HK/MO/TW) -> global. Registration country, email domain, phone code,
   SIM, GPS, timezone never ban entry. VPN exit change = eligibility
   change. Same account, dual edition sessions, data stays isolated.
   Founder emergency is exempt from IP routing (MFA+recovery+audit in
   founder routes); founder normal login follows normal rules. */
function exitEdition(req){
  const cf=req&&req.cf; if(!cf||!cf.country)return null; /* unknown: no guess */
  return String(cf.country).toUpperCase()==="CN"?"cn":"global";
}
async function editionRoutingConfig(env){
  const dflt={enabled:true,gray_percent:100,strict_publish:false};
  try{await ensureFounderAccess(env);
    const row=await env.DB.prepare("SELECT v FROM kv WHERE k='config:edition_routing'").first();
    if(row){const c=JSON.parse(row.v);
      return {enabled:c.enabled!==false,
        gray_percent:Math.min(100,Math.max(0,Number(c.gray_percent==null?100:c.gray_percent))),
        strict_publish:c.strict_publish===true};}
  }catch(e){}
  return dflt;
}
async function editionRoutingActive(env,key){
  const c=await editionRoutingConfig(env);
  return {cfg:c,active:c.enabled&&ipGrayIn(key||"anon",c.gray_percent)};
}
const editionExitMismatch=(intended,exit)=>json({
  error:intended==="cn"?"当前公网出口不在中国大陆，请切换国际版或使用大陆出口后重试"
    :"Current public exit is in mainland China; switch to China edition or use an overseas exit",
  code:"EDITION_EXIT_MISMATCH",intendedEdition:intended,defaultEdition:exit,
  switchTo:exit,exitClass:exit==="cn"?"mainland":"overseas"},403);

/* ===== Global maintenance mode (per edition, incremental) =====
   mode temporary = announcement only (existing behaviour).
   mode long/full/global or enforce=true = server-side global maintenance:
   normal requests rejected, normal sessions+refresh tokens revoked,
   realtime clients told to disconnect via maintenance poll, founder /
   ops controller / edition maintenance personnel retain entry. */
const _maintCache=new Map();
function normalizeMaintenance(raw,edition){
  const d=raw&&typeof raw==="object"?raw:{};
  const now=Date.now();
  const starts=d.startsAt?Date.parse(d.startsAt):0;
  const ends=d.endsAt?Date.parse(d.endsAt):0;
  const scheduled=!!d.active&&(!starts||now>=starts)&&(!ends||now<ends);
  const mode=["temporary","long","full","global","downtime"].includes(d.mode)?d.mode:"temporary";
  const hardBlock=scheduled&&(d.hardBlock===true||mode==="downtime");
  const enforce=scheduled&&(mode!=="temporary"||d.enforce===true||d.globalMaintenance===true||hardBlock);
  return {...d,active:scheduled,mode,edition,id:String(d.id||"none"),
    title:String(d.title||(edition==="global"?"Scheduled maintenance":"官方维护")),
    reason:String(d.reason||""),etaText:String(d.etaText||""),
    startsAt:d.startsAt||"",endsAt:d.endsAt||"",resourceVersion:String(d.resourceVersion||""),
    enforce,hardBlock,globalMaintenance:enforce,forceLogout:false,/*4.18.65: maintenance NEVER clears login*/closeRealtime:enforce,
    notify:scheduled,realtime:{connected:!enforce,action:enforce?"disconnect":"connect"},
    updatedAt:d.updatedAt||null,effectiveAt:starts||d.updatedAt||null,serverTime:now};
}
async function getMaintenance(env,edition,force=false){
  edition=normEdition(edition);
  /* No read cache: a maintenance switch must reject normal requests
     immediately, including in isolates that did not perform the toggle. */
  await ensureFounderAccess(env);
  let row=await env.DB.prepare("SELECT v FROM kv WHERE k=?").bind("maintenance:"+edition).first();
  if(!row&&edition==="cn")row=await env.DB.prepare("SELECT v FROM kv WHERE k='maintenance'").first();
  let data={active:false,mode:"temporary",id:"none",edition};
  if(row){try{data=JSON.parse(row.v);}catch(e){}}
  _maintCache.set(edition,{at:Date.now(),data});
  /* NX_DOWNTIME_20261217: server-first wall. Client polls /api/maintenance
     before GitHub maintenance.json, so this override is authoritative.
     Until 2026-12-17T08:00+08:00 cn is hard-blocked for everyone;
     login/session preserved (forceLogout=false, no revocation). */
  if(edition==="cn"&&Date.now()<Date.parse("2026-12-17T08:00:00+08:00")){
    return normalizeMaintenance({active:true,mode:"downtime",hardBlock:true,enforce:true,
      id:"downtime-20261217-63",title:"数据保护功能维护",
      reason:"数据保护功能维护：视频慢慢导入新库。维护期间无法进入应用，登录状态不受影响。",
      etaText:"预计12月17日08:00恢复",startsAt:"2026-12-17T00:52:00+08:00",
      endsAt:"2026-12-17T08:00:00+08:00",resourceVersion:"4.18.63",
      updatedAt:Date.parse("2026-12-17T00:52:00+08:00")},edition);
  }
  /* NX_RECOVERY66 (=65 + seek bar): 08:00-次日08:00 cn forced active:false so stale DB
     downtime row cannot keep wall up; login preserved. */
  if(edition==="cn"&&Date.now()>=Date.parse("2026-12-17T08:00:00+08:00")
     &&Date.now()<Date.parse("2026-12-18T08:00:00+08:00")){
    return normalizeMaintenance({active:false,mode:"temporary",id:"none",
      edition:"cn",hardBlock:false,enforce:false,forceLogout:false,
      resourceVersion:"4.18.66",
      updatedAt:Date.parse("2026-12-17T08:00:00+08:00")},edition);
  }
  return normalizeMaintenance(data,edition);
}
async function isMaintenancePrivileged(env,u,edition){
  if(!u)return false;
  edition=normEdition(edition);
  if(isFounder(env,u)||isOpsController(env,u))return true;
  if(edition==="cn"&&u.role==="admin")return true;
  const grants=await grantsFor(env,u);
  return grants.some(g=>g.edition===edition&&
    ["ops_admin",edition+"_ops_admin","maintenance_admin",edition+"_maintenance_admin"].includes(g.role));
}
async function pubWithAccess(env,u,edition){
  const base={...pub(u),edition:normEdition(edition),
    isFounder:isFounder(env,u),isOpsController:isOpsController(env,u),
    maintenanceAccess:await isMaintenancePrivileged(env,u,edition)};
  if(normEdition(edition)==="cn"&&await ipLocationEnabledFor(env,"cn",u&&u.id))
    base.recentIpRegion=(u&&u.recent_ip_region)||null;
  return base;
}
async function revokeNormalAuth(env,edition){
  edition=normEdition(edition);
  await ensureFounderAccess(env);
  let revokedSessions=0,revokedRefreshTokens=0;
  const now=Date.now();
  const {results:sess}=await env.DB.prepare(
    "SELECT s.token_hash,s.edition AS session_edition,u.* FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.expires_at>? AND s.revoked_at IS NULL")
    .bind(now).all();
  for(const row of (sess||[])){
    if(row.session_edition&&normEdition(row.session_edition)!==edition)continue;
    /* legacy sessions with NULL edition: origin unknown, revoke on any
       edition's global maintenance so no pre-edition token stays valid */
    if(await isMaintenancePrivileged(env,row,edition))continue;
    await env.DB.prepare("UPDATE sessions SET revoked_at=? WHERE token_hash=? AND revoked_at IS NULL")
      .bind(now,row.token_hash).run();
    revokedSessions++;
  }
  try{
    const {results:refs}=await env.DB.prepare(
      "SELECT r.token_hash,r.edition AS refresh_edition,u.* FROM refresh_tokens r JOIN users u ON u.id=r.user_id WHERE r.expires_at>? AND r.revoked_at IS NULL")
      .bind(now).all();
    for(const row of (refs||[])){
      if(normEdition(row.refresh_edition||"cn")!==edition)continue;
      if(await isMaintenancePrivileged(env,row,edition))continue;
      await env.DB.prepare("UPDATE refresh_tokens SET revoked_at=? WHERE token_hash=? AND revoked_at IS NULL")
        .bind(now,row.token_hash).run();
      revokedRefreshTokens++;
    }
  }catch(e){}
  return {revokedSessions,revokedRefreshTokens};
}
async function setMaintenance(env,actor,edition,input){
  edition=normEdition(edition);
  await ensureFounderAccess(env);
  const mode=["temporary","long","full","global","downtime"].includes(input.mode)?input.mode:"temporary";
  const data={active:!!input.active,mode,
    id:String(input.id||("maint-"+Date.now())),title:String(input.title||(edition==="global"?"Scheduled maintenance":"官方维护")).slice(0,60),
    reason:String(input.reason||"").slice(0,300),startsAt:input.startsAt||"",
    endsAt:input.endsAt||"",etaText:String(input.etaText||"").slice(0,120),
    resourceVersion:String(input.resourceVersion||""),edition,
    hardBlock:!!input.active&&(input.hardBlock===true||mode==="downtime"),enforce:!!input.active&&(mode!=="temporary"||input.enforce===true||input.globalMaintenance===true||input.hardBlock===true),
    updatedAt:Date.now(),updatedBy:actor?actor.id:null};
  await env.DB.prepare("INSERT INTO kv(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v")
    .bind("maintenance:"+edition,JSON.stringify(data)).run();
  _maintCache.set(edition,{at:Date.now(),data});
  const normalized=normalizeMaintenance(data,edition);
  let revoked={revokedSessions:0,revokedRefreshTokens:0};
  /* 4.18.65: maintenance NEVER revokes sessions/refresh tokens (was: enforce&&!hardBlock revoked all normal auth) */
  try{await env.DB.prepare("INSERT INTO maintenance_events(id,edition,active,mode,actor_user_id,actor_email,revoked_sessions,revoked_refresh_tokens,created_at,detail_json) VALUES(?,?,?,?,?,?,?,?,?,?)")
    .bind("me-"+hex(crypto.getRandomValues(new Uint8Array(8))),edition,data.active?1:0,mode,
      actor?actor.id:null,actor?actor.email:null,revoked.revokedSessions,revoked.revokedRefreshTokens,
      Date.now(),JSON.stringify({id:data.id,enforce:normalized.enforce})).run();}catch(e){}
  await audit(env,actor,edition,"maintenance.write","maintenance",edition,
    {active:data.active,mode,enforce:normalized.enforce,...revoked});
  return {...normalized,...revoked};
}
function maintenanceReject(maint){
  return json({ok:false,error:maint.edition==="global"?"NEXORA is undergoing maintenance":"奈索拉正在官方维护",
    code:"GLOBAL_MAINTENANCE",maintenance:maint,forceLogout:false,/*4.18.65*/closeRealtime:true,
    realtime:{connected:false,action:"disconnect"}},503);
}

/* ===== CN info sources (incremental, China edition only) =====
   Official RSS/API only; no scraping of hot lists/comments/private data.
   External heat and Nexora internal heat are computed/stored separately;
   external repost counts are never presented as Nexora likes/comments.
   Items publish publicly only when source license_status='authorized'
   (or 'rss_public' explicitly approved by ops); otherwise draft. */
const INFO_CATEGORIES=["国内新闻","社会民生","时政政策","财经商业","科技互联网","体育赛事","文娱","教育","生活","地区资讯"];
const INFO_SEED_SOURCES=[
 ["chinanews-import","中国新闻网","rss","https://www.chinanews.com.cn/rss/importnews.xml","国内新闻","pending_verification",15],
 ["chinanews-scroll","中国新闻网滚动","rss","https://www.chinanews.com.cn/rss/scroll-news.xml","国内新闻","pending_verification",10],
 ["xinhua","新华社新闻服务","api","","国内新闻","authorization_required",10],
 ["gov-cn","中国政府网","official_public","","时政政策","authorization_required",30],
 ["people","人民网","rss_api","","国内新闻","authorization_required",15],
 ["cctv","央视网","rss_api","","国内新闻","authorization_required",15],
 ["gmw","光明网","rss_api","","国内新闻","authorization_required",15],
 ["cibst","CIBST全网资讯及舆情数据服务","commercial_api","","国内新闻","unverified_vendor",15],
 ["sport-gov","国家体育总局/授权体育数据API","api","","体育赛事","authorization_required",10],
 ["weather-cn","中国天气网SmartWeatherAPI","api","","生活","authorization_required",30]];
let _infoReady=null;
async function ensureInfoSources(env){
  if(_infoReady)return _infoReady;
  _infoReady=(async()=>{
    for(const q of [
    "CREATE TABLE IF NOT EXISTS info_sources(id TEXT PRIMARY KEY,edition TEXT NOT NULL DEFAULT 'cn',name TEXT NOT NULL,kind TEXT NOT NULL,url TEXT DEFAULT '',category TEXT DEFAULT '国内新闻',license_status TEXT DEFAULT 'pending_verification',license_note TEXT DEFAULT '',enabled INTEGER DEFAULT 0,fetch_interval_min INTEGER DEFAULT 15,last_fetch_at INTEGER,last_ok_at INTEGER,last_error TEXT DEFAULT '',created_at INTEGER,updated_at INTEGER)",
    "CREATE TABLE IF NOT EXISTS info_items(id TEXT PRIMARY KEY,edition TEXT NOT NULL DEFAULT 'cn',event_key TEXT NOT NULL,title TEXT NOT NULL,summary TEXT DEFAULT '',category TEXT DEFAULT '国内新闻',region TEXT DEFAULT '',published_at INTEGER,fetched_at INTEGER,status TEXT DEFAULT 'draft',source_count INTEGER DEFAULT 1,external_score REAL DEFAULT 0,internal_score REAL DEFAULT 0,created_at INTEGER,updated_at INTEGER,UNIQUE(edition,event_key))",
    "CREATE TABLE IF NOT EXISTS info_item_sources(id TEXT PRIMARY KEY,item_id TEXT NOT NULL,source_id TEXT NOT NULL,source_name TEXT,original_url TEXT,guid TEXT,published_at INTEGER,fetched_at INTEGER,license_status TEXT,UNIQUE(source_id,guid))",
    "CREATE TABLE IF NOT EXISTS info_fetch_logs(id TEXT PRIMARY KEY,source_id TEXT,ok INTEGER,http_status INTEGER,item_count INTEGER DEFAULT 0,error TEXT DEFAULT '',started_at INTEGER,finished_at INTEGER)",
    "CREATE TABLE IF NOT EXISTS info_internal_signals(id TEXT PRIMARY KEY,item_id TEXT NOT NULL,user_id TEXT NOT NULL,kind TEXT NOT NULL,created_at INTEGER,UNIQUE(item_id,user_id,kind))",
    "CREATE INDEX IF NOT EXISTS idx_info_items_hot ON info_items(edition,status,published_at)",
    "CREATE INDEX IF NOT EXISTS idx_info_item_sources_item ON info_item_sources(item_id)"])
      await env.DB.prepare(q).run();
    for(const [id,name,kind,url,cat,lic,mins] of INFO_SEED_SOURCES)
      await env.DB.prepare("INSERT INTO info_sources(id,edition,name,kind,url,category,license_status,enabled,fetch_interval_min,created_at,updated_at) VALUES(?,'cn',?,?,?,?,?,0,?,?,?) ON CONFLICT(id) DO NOTHING")
        .bind(id,name,kind,url,cat,lic,mins,Date.now(),Date.now()).run();
  })();
  return _infoReady;
}
const infoDecode=s=>String(s||"").replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,"$1")
  .replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'")
  .replace(/&amp;/g,"&").replace(/<[^>]+>/g," ").replace(/\s+/g," ").trim();
function parseRss(xml){
  const items=[];const blocks=String(xml||"").match(/<item[\s>][\s\S]*?<\/item>/gi)||
    String(xml||"").match(/<entry[\s>][\s\S]*?<\/entry>/gi)||[];
  for(const b of blocks.slice(0,100)){
    const tag=n=>{const m=b.match(new RegExp("<"+n+"[^>]*>([\\s\\S]*?)</"+n+">","i"));return m?infoDecode(m[1]):"";};
    let link=tag("link");
    if(!link){const m=b.match(/<link[^>]+href=["']([^"']+)["']/i);link=m?m[1]:"";}
    const title=tag("title");if(!title||!/^https?:\/\//.test(link))continue;
    const pub=Date.parse(tag("pubDate")||tag("published")||tag("updated")||"");
    items.push({title:title.slice(0,200),link:link.slice(0,600),
      guid:(tag("guid")||tag("id")||link).slice(0,600),
      summary:(tag("description")||tag("summary")).slice(0,300),
      publishedAt:isNaN(pub)?null:pub});
  }
  return items;
}
function infoClassify(title,fallback){
  const t=String(title||"");
  const rules=[["体育赛事",/比赛|联赛|冠军|奥运|足球|篮球|体育|运动员|世界杯/],
    ["财经商业",/经济|股市|企业|市场|投资|消费|金融|银行|贸易|GDP/i],
    ["科技互联网",/科技|人工智能|AI|互联网|芯片|手机|数据|航天|机器人/i],
    ["教育",/教育|学校|高考|学生|大学|教师/],
    ["文娱",/电影|电视剧|音乐|文化|演出|明星|综艺|文物/],
    ["时政政策",/政策|国务院|政府|会议|法规|条例|改革|外交/],
    ["社会民生",/民生|医疗|就业|住房|养老|交通|安全|事故|天气|暴雨|地震/],
    ["生活",/生活|旅游|美食|健康|天气|假期/]];
  for(const [c,re] of rules)if(re.test(t))return c;
  return INFO_CATEGORIES.includes(fallback)?fallback:"国内新闻";
}
const infoEventKey=async title=>sha256(String(title||"").toLowerCase()
  .replace(/[\s\p{P}\p{S}]/gu,"").slice(0,120));
async function fetchInfoSource(env,src,{ingest=false}={}){
  const started=Date.now();let log={ok:0,http:0,count:0,error:""};
  try{
    if(!/^https:\/\//.test(src.url||""))throw new Error("source url not configured/https");
    const ctl=new AbortController();const timer=setTimeout(()=>ctl.abort(),10000);
    let r;try{r=await fetch(src.url,{signal:ctl.signal,headers:{"user-agent":"NexoraInfoBot/1.0 (+official RSS reader)"}});}
    finally{clearTimeout(timer);}
    log.http=r.status;
    if(!r.ok)throw new Error("upstream HTTP "+r.status);
    const xml=await r.text();
    if(!/<(rss|feed|rdf)[\s>]/i.test(xml.slice(0,2000)))throw new Error("not RSS/Atom XML");
    const items=parseRss(xml);log.count=items.length;log.ok=1;
    if(ingest){
      const publishable=["authorized","rss_public"].includes(src.license_status);
      for(const it of items){
        const key=await infoEventKey(it.title),now=Date.now();
        const id="info-"+key.slice(0,24);
        await env.DB.prepare("INSERT INTO info_items(id,edition,event_key,title,summary,category,published_at,fetched_at,status,created_at,updated_at) VALUES(?,'cn',?,?,?,?,?,?,?,?,?) ON CONFLICT(edition,event_key) DO UPDATE SET fetched_at=excluded.fetched_at,updated_at=excluded.updated_at,status=CASE WHEN excluded.status='published' THEN 'published' ELSE info_items.status END")
          .bind(id,key,it.title,it.summary,infoClassify(it.title,src.category),it.publishedAt,now,publishable?"published":"draft",now,now).run();
        await env.DB.prepare("INSERT INTO info_item_sources(id,item_id,source_id,source_name,original_url,guid,published_at,fetched_at,license_status) VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(source_id,guid) DO UPDATE SET fetched_at=excluded.fetched_at")
          .bind("is-"+(await sha256(src.id+"|"+it.guid)).slice(0,24),id,src.id,src.name,it.link,it.guid,it.publishedAt,now,src.license_status).run();
        const c=await env.DB.prepare("SELECT COUNT(DISTINCT source_id) n FROM info_item_sources WHERE item_id=?").bind(id).first();
        await env.DB.prepare("UPDATE info_items SET source_count=? WHERE id=?").bind(c?c.n:1,id).run();
      }
    }
    await env.DB.prepare("UPDATE info_sources SET last_fetch_at=?,last_ok_at=?,last_error='' WHERE id=?")
      .bind(started,Date.now(),src.id).run();
  }catch(e){log.error=String(e&&e.message||e).slice(0,300);
    try{await env.DB.prepare("UPDATE info_sources SET last_fetch_at=?,last_error=? WHERE id=?")
      .bind(started,log.error,src.id).run();}catch(_){}}
  try{await env.DB.prepare("INSERT INTO info_fetch_logs(id,source_id,ok,http_status,item_count,error,started_at,finished_at) VALUES(?,?,?,?,?,?,?,?)")
    .bind("ifl-"+hex(crypto.getRandomValues(new Uint8Array(6))),src.id,log.ok,log.http,log.count,log.error,started,Date.now()).run();}catch(e){}
  return log;
}
function infoScores(item,internalCount,now=Date.now()){
  const ageH=Math.max(0,(now-(item.published_at||item.fetched_at||now))/36e5);
  const recency=Math.exp(-ageH/24);
  const external=Math.round((recency*60+Math.min(30,(item.source_count||1)*10)+
    (ageH<3?10:ageH<12?5:0))*100)/100;
  const internal=Math.round(Math.log1p(internalCount||0)*20*recency*100)/100;
  return{externalScore:external,internalScore:internal,totalScore:Math.round((external+internal)*100)/100};
}

/* ===== Selfie liveness private-account gate (confirmed 2026-12-15) =====
   Server-decided only; provider captures media, Nexora stores NO raw image/
   video/template. Records isolated per (user_id,edition), never互认.
   Provider adapter: stub locally; real provider via secrets + signed
   callback. Gate flags per edition = gray/rollback (off -> password only). */
const SELFIE_RAW_KEYS=new Set(["photo","image","selfie","video","face","faceTemplate","template","embedding","base64","file"]);
const hasRawMedia=v=>Array.isArray(v)?v.some(hasRawMedia)
  :v&&typeof v==="object"?Object.entries(v).some(([k,val])=>SELFIE_RAW_KEYS.has(k)||hasRawMedia(val)):false;
async function selfieConfig(env){
  const d={selfie_gate_cn:true,selfie_gate_global:true,gray_cn:100,gray_global:100,
    validity_days:365,daily_limit:5,consent_version:"2026-12-15-v1"};
  try{await ensureFounderAccess(env);
    const row=await env.DB.prepare("SELECT v FROM kv WHERE k='config:selfie_gate'").first();
    if(row){const c=JSON.parse(row.v);return {...d,
      selfie_gate_cn:c.selfie_gate_cn!==false,selfie_gate_global:c.selfie_gate_global!==false,
      gray_cn:Math.min(100,Math.max(0,Number(c.gray_cn==null?100:c.gray_cn))),
      gray_global:Math.min(100,Math.max(0,Number(c.gray_global==null?100:c.gray_global))),
      validity_days:Math.max(1,Number(c.validity_days)||365),
      daily_limit:Math.max(1,Number(c.daily_limit)||5),
      consent_version:String(c.consent_version||d.consent_version)};}
  }catch(e){}
  return d;
}
const selfieGateOn=async(env,edition,userId)=>{const c=await selfieConfig(env);
  return (edition==="cn"?c.selfie_gate_cn:c.selfie_gate_global)
    &&ipGrayIn(userId,edition==="cn"?c.gray_cn:c.gray_global);};
async function selfieLatest(env,userId,edition){
  await ensureFounderAccess(env);
  let row=await env.DB.prepare(
    "SELECT * FROM selfie_verifications WHERE user_id=? AND edition=? ORDER BY created_at DESC,rowid DESC LIMIT 1")
    .bind(userId,edition).first();
  if(row&&row.status==="passed"&&row.expires_at&&row.expires_at<=Date.now()){
    await env.DB.prepare("UPDATE selfie_verifications SET status='expired' WHERE id=?").bind(row.id).run();
    row={...row,status:"expired"};}
  if(row&&row.status==="pending"&&row.created_at<Date.now()-30*60e3){
    await env.DB.prepare("UPDATE selfie_verifications SET status='failed',fail_reason_code='provider_timeout',decided_at=? WHERE id=?")
      .bind(Date.now(),row.id).run();row={...row,status:"failed",fail_reason_code:"provider_timeout"};}
  return row;
}
async function selfieStatus(env,user,edition){
  const row=await selfieLatest(env,user.id,edition),c=await selfieConfig(env);
  const passed=!!row&&row.status==="passed";
  const priv=edition==="cn"?!!user.private_cn:!!user.private_global;
  return {edition,status:row?row.status:"unverified",passed,
    canEnablePrivate:passed||!(await selfieGateOn(env,edition,user.id)),
    gateEnabled:await selfieGateOn(env,edition,user.id),isPrivate:priv,
    method:row?row.method:null,expiresAt:row?row.expires_at:null,
    failReasonCode:row?row.fail_reason_code:null,consentVersion:c.consent_version};
}
const selfieProvider=(env,edition)=>({
  name:String((edition==="cn"?env.SELFIE_PROVIDER_CN:env.SELFIE_PROVIDER_GLOBAL)||"stub"),
  /* Adapter seam: real provider creates SDK/H5 session here; media goes
     client->provider directly, never through Nexora. Stub = local only. */
  async createSession(id){return {providerSessionId:"stub-"+id,launchUrl:null,mode:"stub"};}
});
async function hmacHex(secret,msg){
  const key=await crypto.subtle.importKey("raw",enc.encode(secret),
    {name:"HMAC",hash:"SHA-256"},false,["sign"]);
  return hex(await crypto.subtle.sign("HMAC",key,enc.encode(msg)));
}
const timingSafeEq=(a,b)=>{a=String(a||"");b=String(b||"");if(a.length!==b.length)return false;
  let d=0;for(let i=0;i<a.length;i++)d|=a.charCodeAt(i)^b.charCodeAt(i);return d===0;};


/* ===== Moderation phase A/B (confirmed 2026-12-15, local) =====
   CN: Bilibili-like graded governance + 2018-Douyin-style comments.
   Global: separate Instagram-like lexicon. Shadow mode default ON:
   record cases, do not block, until ops disable shadow per edition.
   Seeds/demo never counted here; penalties/health are server-side. */
const MODERATION_MODEL="nexora-rules-2026-12-15-v1";
const MOD_CN={
 ban:[["黄赌毒交易",["色情交易","色情直播","裸聊","约炮","卖淫","嫖娼","招嫖","成人视频资源","黄片资源","包夜服务","楼凤","援交","看片加微信","赌博网站","网络赌博","赌博代理","博彩代理","赌球网站","六合彩投注","时时彩投注","真钱棋牌","网赌平台","毒品买卖","出售毒品","购买毒品","冰毒出售","海洛因出售","大麻出售","摇头丸出售","贩毒","制毒教程","毒品代购","k粉出售"]]],
 delete:[["严重违规",["颠覆国家政权","分裂国家","煽动颠覆","恐怖袭击教程","制造爆炸物","煽动暴力","枪支买卖","出售枪支","诈骗教程","出售公民个人信息","买卖身份证","代开假发票","出售银行卡","洗钱教程","未成年裸聊","儿童色情","恋童","约未成年"]]],
 limit:[["疑似诈骗/谣言/猎奇",["加微信赚钱","日赚千元","刷单返利","兼职刷单","投资稳赚","保本高收益","私下转账交易","扫码领红包赚钱","政治谣言","未经证实政治爆料","血腥视频资源","猎奇视频","虐待动物视频","自残教程"]]],
 warn:[["营销/不文明",["加我微信","私聊我购买","全网最低价","点击链接购买","代理加盟赚钱","傻逼","操你妈","滚蛋吧你","脑残玩意","砍死你","弄死你","打死你个"]]]};
const MOD_GLOBAL={
 ban:[["sexual/gambling/drugs",["sex chat for sale","escort service","nudes for sale","onlyfans leak","online casino bonus","betting site","gambling app download","buy cocaine","sell drugs","buy weed online","drug dealer"]]],
 delete:[["scam/hate/gore",["crypto giveaway scam","double your money","free iphone claim fee","wire transfer gift card","kill yourself","doxxing address leak","gore video","graphic gore","shock video","animal torture video"]]],
 limit:[["spam/sensitive",["follow for follow spam","buy followers","buy likes cheap","graphic violence warning bypass","self harm tutorial"]]],
 warn:[["spam",["dm me to buy","limited offer click now","make money fast dm"]]]};
const MOD_ALLOWED=["躺平","内卷","打工人","韭菜","资本家","996","摆烂","摸鱼"];
const MOD_POLITICS=["政府","政策","官员","反腐","民生","房价","医保","养老金","就业","物价","城管","拆迁","上访","维权","言论自由","新闻自由"];
const MOD_GAMES=["gta6","gta5","侠盗猎车手","王者荣耀","和平精英","原神","黑神话","cs2","英雄联盟","绝地求生","我的世界","minecraft","塞尔达","赛博朋克2077","使命召唤","鸣潮","堡垒之夜","roblox"];
const modNorm=s=>String(s||"").toLowerCase().replace(/[\u200b-\u200f\ufeff]/g,"")
 .replace(/[\s·・.,，。!！?？:：;；'"“”‘’()（）\[\]{}<>《》\-_=+*\/\\|@#$%^&~`]/g,"");
function scanModeration(text,edition){
 const raw=String(text||""),norm=modNorm(raw),lex=edition==="global"?MOD_GLOBAL:MOD_CN,hits=[];
 for(const lv of ["ban","delete","limit","warn"])for(const [cat,words] of lex[lv]||[])
  for(const w of words)if(norm.includes(modNorm(w)))hits.push({word:w,category:cat,level:lv});
 const game=edition!=="global"&&MOD_GAMES.some(t=>norm.includes(modNorm(t)));
 let kept=hits;
 if(game)kept=hits.filter(h=>!(h.level==="warn"&&/砍死|弄死|打死/.test(h.word)));
 const links=(raw.match(/https?:\/\//g)||[]).length;
 if(links>=3)kept.push({word:"多链接",category:"疑似引流",level:"limit"});
 else if(links===2)kept.push({word:"多链接",category:"营销引流",level:"warn"});
 if(/(.)\1{9,}/.test(raw))kept.push({word:"刷屏重复",category:"刷屏",level:"warn"});
 const has=lv=>kept.some(h=>h.level===lv);
 const verdict=has("ban")?"ban":has("delete")?"delete":has("limit")?"limit":has("warn")?"warn":"allow";
 return {verdict,level:{ban:1,delete:2,limit:3,warn:4,allow:5}[verdict],hits:kept,
  allowedHits:edition==="global"?[]:MOD_ALLOWED.filter(w=>norm.includes(modNorm(w))),
  politicsNotes:edition==="global"?[]:MOD_POLITICS.filter(w=>norm.includes(modNorm(w))),
  gameWhitelist:game,modelVersion:MODERATION_MODEL,edition};
}
let _modReady=null;
async function ensureModeration(env){
 if(_modReady)return _modReady;
 _modReady=(async()=>{await ensureFounderAccess(env);
  for(const q of [
   "CREATE TABLE IF NOT EXISTS moderation_cases(id TEXT PRIMARY KEY,edition TEXT NOT NULL,target_type TEXT,target_id TEXT,author_id TEXT,level INTEGER,verdict TEXT,status TEXT,rule_hits_json TEXT,model_version TEXT,source TEXT,reviewer_id TEXT,created_at INTEGER,updated_at INTEGER)",
   "CREATE TABLE IF NOT EXISTS penalties(id TEXT PRIMARY KEY,user_id TEXT NOT NULL,edition TEXT NOT NULL,type TEXT,reason TEXT,basis TEXT,case_id TEXT,operator_id TEXT,starts_at INTEGER,expires_at INTEGER,revoked_at INTEGER,appeal_status TEXT DEFAULT 'none',created_at INTEGER)",
   "CREATE TABLE IF NOT EXISTS appeals(id TEXT PRIMARY KEY,user_id TEXT NOT NULL,edition TEXT NOT NULL,case_id TEXT,penalty_id TEXT,reason TEXT,status TEXT DEFAULT 'open',reviewer_id TEXT,decided_at INTEGER,created_at INTEGER)",
   "CREATE TABLE IF NOT EXISTS comments(id TEXT PRIMARY KEY,post_id TEXT NOT NULL,parent_id TEXT,author_id TEXT NOT NULL,edition TEXT NOT NULL,text TEXT,review_status TEXT DEFAULT 'approved',folded INTEGER DEFAULT 0,likes INTEGER DEFAULT 0,ip_region_snapshot TEXT,created_at INTEGER,updated_at INTEGER)",
   "CREATE TABLE IF NOT EXISTS comment_likes(comment_id TEXT,user_id TEXT,created_at INTEGER,PRIMARY KEY(comment_id,user_id))",
   "CREATE INDEX IF NOT EXISTS idx_mod_cases ON moderation_cases(edition,status,created_at)",
   "CREATE INDEX IF NOT EXISTS idx_comments_post ON comments(post_id,edition,review_status,created_at)",
   "CREATE INDEX IF NOT EXISTS idx_penalties_user ON penalties(user_id,edition,expires_at)"])
   await env.DB.prepare(q).run();
  for(const [t,c,d] of [["posts","moderation_level","INTEGER DEFAULT 5"],["posts","visibility","TEXT DEFAULT 'public'"],
   ["users","credit_score","INTEGER DEFAULT 100"],["users","comment_banned_until","INTEGER DEFAULT 0"],
   ["users","publish_banned_until","INTEGER DEFAULT 0"],["reports","category","TEXT DEFAULT ''"],
   ["reports","evidence_json","TEXT DEFAULT '{}'"]])await addCol(env,t,c,d);
 })();return _modReady;
}
async function moderationConfig(env){
 const d={cn:{enabled:true,shadow:true,gray:100},global:{enabled:true,shadow:true,gray:100}};
 try{await ensureModeration(env);
  const row=await env.DB.prepare("SELECT v FROM kv WHERE k='config:moderation'").first();
  if(row){const c=JSON.parse(row.v);for(const e of ["cn","global"])if(c[e])d[e]={
   enabled:c[e].enabled!==false,shadow:c[e].shadow!==false,
   gray:Math.min(100,Math.max(0,Number(c[e].gray==null?100:c[e].gray)))};}
 }catch(e){}return d;
}
async function recordModCase(env,edition,targetType,targetId,authorId,scan,status,source){
 await ensureModeration(env);
 const id="mc-"+hex(crypto.getRandomValues(new Uint8Array(8))),now=Date.now();
 await env.DB.prepare("INSERT INTO moderation_cases(id,edition,target_type,target_id,author_id,level,verdict,status,rule_hits_json,model_version,source,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)")
  .bind(id,edition,targetType,targetId||null,authorId||null,scan.level,scan.verdict,status,
   JSON.stringify(scan.hits),scan.modelVersion,source||"machine",now,now).run();
 return id;
}
async function applyModPenalty(env,user,edition,scan,caseId){
 if(!user||scan.verdict==="allow")return null;
 const now=Date.now(),delta={warn:5,limit:10,delete:20,ban:100}[scan.verdict]||0;
 await env.DB.prepare("UPDATE users SET credit_score=MAX(0,COALESCE(credit_score,100)-?) WHERE id=?").bind(delta,user.id).run();
 let type="warning",expires=null;
 if(scan.verdict==="ban"){type="freeze";
  await env.DB.prepare("UPDATE users SET banned=1 WHERE id=?").bind(user.id).run();}
 else if(scan.verdict==="delete"){type="publish_ban";expires=now+864e5;
  await env.DB.prepare("UPDATE users SET publish_banned_until=MAX(COALESCE(publish_banned_until,0),?) WHERE id=?").bind(expires,user.id).run();}
 else if(scan.verdict==="limit")type="limit";
 const pid="pen-"+hex(crypto.getRandomValues(new Uint8Array(8)));
 await env.DB.prepare("INSERT INTO penalties(id,user_id,edition,type,reason,basis,case_id,operator_id,starts_at,expires_at,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)")
  .bind(pid,user.id,edition,type,scan.hits.map(h=>h.category).join(",").slice(0,200),
   JSON.stringify(scan.hits).slice(0,1000),caseId||null,"machine",now,expires,now).run();
 return pid;
}
/* Returns scan + enforcement decision. Shadow/gray-out/disabled: record only. */
async function moderateText(env,user,edition,text,targetType,targetId){
 edition=normEdition(edition);await ensureModeration(env);
 const cfg=(await moderationConfig(env))[edition];
 const scan=scanModeration(text,edition);
 const inGray=ipGrayIn(user?user.id:"anon",cfg.gray);
 const enforce=cfg.enabled&&!cfg.shadow&&inGray;
 let caseId=null;
 if(scan.verdict!=="allow"){
  const status=!enforce?"shadow":scan.verdict==="limit"?"manual_review":
   (scan.verdict==="warn"?"approved":"rejected");
  caseId=await recordModCase(env,edition,targetType,targetId,user?user.id:null,scan,status,"machine");
  if(enforce)await applyModPenalty(env,user,edition,scan,caseId);
 }
 return {scan,caseId,enforce,shadow:cfg.shadow,enabled:cfg.enabled,
  blocked:enforce&&(scan.verdict==="ban"||scan.verdict==="delete"),
  limited:enforce&&scan.verdict==="limit",warned:scan.verdict==="warn"};
}
const modBlockedJson=m=>json({error:"内容未通过审核",code:"MODERATION_BLOCKED",
 verdict:m.scan.verdict,level:m.scan.level,categories:[...new Set(m.scan.hits.map(h=>h.category))],
 caseId:m.caseId,appeal:"/api/appeals"},403);

/* ===== Per-user 100-video batch (confirmed 2026-12-15) =====
   Server index only (bytes in object storage/Release/CDN, never Git).
   Shadow default: builds/records per-user batches, client keeps old flow.
   Rollback = config enabled/shadow/gray; tables/history/cache preserved. */
let _feedReady=null;
async function ensureFeedBatch(env){
  if(_feedReady)return _feedReady;
  _feedReady=(async()=>{
    await ensureFounderAccess(env);
    for(const q of [
    "CREATE TABLE IF NOT EXISTS user_batches(id TEXT PRIMARY KEY,user_id TEXT NOT NULL,edition TEXT NOT NULL,batch_no INTEGER NOT NULL,status TEXT NOT NULL,ids_json TEXT NOT NULL,created_at INTEGER,completed_at INTEGER,UNIQUE(user_id,edition,batch_no))",
    "CREATE TABLE IF NOT EXISTS user_video_state(user_id TEXT NOT NULL,edition TEXT NOT NULL,video_id TEXT NOT NULL,status TEXT NOT NULL,position_in_batch INTEGER,watch_ms INTEGER DEFAULT 0,last_at INTEGER,PRIMARY KEY(user_id,edition,video_id))",
    "CREATE TABLE IF NOT EXISTS user_feed_cursor(user_id TEXT NOT NULL,edition TEXT NOT NULL,current_batch_id TEXT,current_index INTEGER DEFAULT 0,last_video_id TEXT,updated_at INTEGER,PRIMARY KEY(user_id,edition))",
    "CREATE INDEX IF NOT EXISTS idx_user_batches ON user_batches(user_id,edition,status)",
    "CREATE INDEX IF NOT EXISTS idx_user_video_state ON user_video_state(user_id,edition,last_at)"])
      await env.DB.prepare(q).run();
    for(const [c,d] of [["content_hash","TEXT"],["hash_source","TEXT"],["bytes","INTEGER"],
      ["duration_ms","INTEGER"],["width","INTEGER"],["height","INTEGER"],["codec","TEXT"],
      ["container","TEXT"],["probe_status","TEXT DEFAULT 'unknown'"],["probe_at","INTEGER"],
      ["last_ok_at","INTEGER"],["fail_count","INTEGER DEFAULT 0"],["dedup_of","TEXT"],
      ["visibility","TEXT DEFAULT 'feed'"],["takedown_at","INTEGER"],["takedown_reason","TEXT"]])
      await addCol(env,"flow_library",c,d);
  })();
  return _feedReady;
}
async function feedBatchConfig(env){
  const dflt={enabled:true,shadow:true,gray_percent:100,cn:true,global:true,
    batch_size:100,recent_days:14,recent_limit:500,prefetch_at:80,preload_window:5};
  try{await ensureFeedBatch(env);
    const row=await env.DB.prepare("SELECT v FROM kv WHERE k='config:feed_batch'").first();
    if(row)return {...dflt,...JSON.parse(row.v)};
  }catch(e){}
  return dflt;
}
async function feedBatchActive(env,userId,edition){
  const cfg=await feedBatchConfig(env);
  if(!cfg.enabled||cfg[edition]===false)return {cfg,active:false};
  const h=parseInt((await sha256(userId+"|"+edition+"|feed_batch")).slice(0,8),16)%100;
  return {cfg,active:h<Math.max(0,Math.min(100,Number(cfg.gray_percent)||0))};
}
const feedShuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
async function feedSelectIds(env,userId,edition,cfg,excludeIds){
  await ensureFeedBatch(env);
  const {results}=await env.DB.prepare(
   "SELECT * FROM flow_library WHERE COALESCE(edition,'cn')=? AND review_status='approved' AND banned=0 AND age_gate=0 AND takedown_at IS NULL AND COALESCE(visibility,'feed') IN ('feed','public') AND COALESCE(probe_status,'unknown')<>'failed' AND dedup_of IS NULL ORDER BY at ASC")
   .bind(edition).all();
  const seenHash=new Set(),pool=[];
  for(const x of results){const h=x.content_hash||("url:"+x.video_url);
    if(seenHash.has(h))continue;seenHash.add(h);pool.push(x);}
  const exclude=new Set(excludeIds||[]);
  const since=Date.now()-(Number(cfg.recent_days)||14)*864e5;
  const {results:states}=await env.DB.prepare(
   "SELECT video_id,status,last_at FROM user_video_state WHERE user_id=? AND edition=? AND status IN ('played','finished','skipped') ORDER BY last_at DESC LIMIT ?")
   .bind(userId,edition,Number(cfg.recent_limit)||500).all();
  const recent=new Set(states.filter(x=>(x.last_at||0)>=since).map(x=>x.video_id));
  const {results:prevBatches}=await env.DB.prepare(
   "SELECT ids_json FROM user_batches WHERE user_id=? AND edition=? ORDER BY batch_no DESC LIMIT 5")
   .bind(userId,edition).all();
  const prevBatchIds=[];
  for(const b of prevBatches)for(const id of JSON.parse(b.ids_json||"[]")){
    if(prevBatchIds.length<(Number(cfg.recent_limit)||500)&&!prevBatchIds.includes(id))prevBatchIds.push(id);}
  prevBatchIds.forEach(id=>recent.add(id));
  const size=Math.max(1,Math.min(100,Number(cfg.batch_size)||100));
  let ids=feedShuffle(pool.filter(x=>!exclude.has(x.id)&&!recent.has(x.id))).slice(0,size).map(x=>x.id);
  if(ids.length<size){ /* insufficient fresh: oldest watched first, never current/next/takedown/hash dup */
    const byId={};pool.forEach(x=>byId[x.id]=x);
    const old=prevBatchIds.slice().reverse().concat(states.slice().reverse().map(x=>x.video_id))
      .filter((id,i,a)=>byId[id]&&!exclude.has(id)&&!ids.includes(id)&&a.indexOf(id)===i);
    ids=ids.concat(old.slice(0,size-ids.length));
  }
  return {ids,poolSize:pool.length};
}
async function feedCreateBatch(env,userId,edition,cfg,status,excludeIds){
  const {ids,poolSize}=await feedSelectIds(env,userId,edition,cfg,excludeIds);
  const noRow=await env.DB.prepare("SELECT MAX(batch_no) n FROM user_batches WHERE user_id=? AND edition=?")
    .bind(userId,edition).first();
  const batchNo=(noRow&&noRow.n?noRow.n:0)+1,now=Date.now();
  const id="ub-"+edition+"-"+batchNo+"-"+hex(crypto.getRandomValues(new Uint8Array(6)));
  await env.DB.prepare("INSERT INTO user_batches(id,user_id,edition,batch_no,status,ids_json,created_at) VALUES(?,?,?,?,?,?,?)")
    .bind(id,userId,edition,batchNo,status,JSON.stringify(ids),now).run();
  for(let i=0;i<ids.length;i++)
    await env.DB.prepare("INSERT INTO user_video_state(user_id,edition,video_id,status,position_in_batch,watch_ms,last_at) VALUES(?,?,?,'assigned',?,0,?) ON CONFLICT(user_id,edition,video_id) DO UPDATE SET position_in_batch=excluded.position_in_batch")
      .bind(userId,edition,ids[i],i,now).run();
  return {id,user_id:userId,edition,batch_no:batchNo,status,ids_json:JSON.stringify(ids),created_at:now,poolSize};
}
async function feedBatchRow(env,userId,edition,status){
  return env.DB.prepare("SELECT * FROM user_batches WHERE user_id=? AND edition=? AND status=? ORDER BY batch_no DESC LIMIT 1")
    .bind(userId,edition,status).first();
}
async function feedEnsureCurrent(env,userId,edition,cfg){
  let cur=await feedBatchRow(env,userId,edition,"active");
  if(cur)return cur;
  const nxt=await feedBatchRow(env,userId,edition,"next");
  if(nxt){await env.DB.prepare("UPDATE user_batches SET status='active' WHERE id=?").bind(nxt.id).run();
    nxt.status="active";cur=nxt;}
  else cur=await feedCreateBatch(env,userId,edition,cfg,"active",[]);
  await env.DB.prepare("INSERT INTO user_feed_cursor(user_id,edition,current_batch_id,current_index,updated_at) VALUES(?,?,?,0,?) ON CONFLICT(user_id,edition) DO UPDATE SET current_batch_id=excluded.current_batch_id,current_index=0,updated_at=excluded.updated_at")
    .bind(userId,edition,cur.id,Date.now()).run();
  return cur;
}
async function feedEnsureNext(env,userId,edition,cfg,cur){
  let nxt=await feedBatchRow(env,userId,edition,"next");
  if(nxt)return nxt;
  const exclude=cur?JSON.parse(cur.ids_json||"[]"):[];
  return feedCreateBatch(env,userId,edition,cfg,"next",exclude);
}
async function feedBatchPayload(env,batch,cfg){
  const ids=JSON.parse(batch.ids_json||"[]");
  const {results}=await env.DB.prepare(
   "SELECT * FROM flow_library WHERE COALESCE(edition,'cn')=? AND review_status='approved' AND banned=0 AND age_gate=0 AND takedown_at IS NULL AND COALESCE(visibility,'feed') IN ('feed','public') AND COALESCE(probe_status,'unknown')<>'failed'")
   .bind(batch.edition).all();
  const byId={};results.forEach(x=>byId[x.id]=x);
  const items=[],revokedIds=[];
  ids.forEach((id,i)=>{const x=byId[id];
    if(!x){revokedIds.push(id);return;}
    items.push({id:x.id,title:x.title,videoUrl:x.video_url,coverUrl:x.cover||"",
      topic:x.topic||"日常",authorId:x.author_id||"",position:i,edition:batch.edition,
      contentHash:x.content_hash||null,probeStatus:x.probe_status||"unknown"});});
  const cursor=await env.DB.prepare("SELECT * FROM user_feed_cursor WHERE user_id=? AND edition=?")
    .bind(batch.user_id,batch.edition).first();
  return {ok:true,batchId:batch.id,batchNo:batch.batch_no,status:batch.status,
    edition:batch.edition,total:ids.length,available:items.length,items,revokedIds,
    cursor:{index:cursor?cursor.current_index||0:0,lastVideoId:cursor?cursor.last_video_id||null:null},
    shadow:!!cfg.shadow,preloadWindow:Math.max(0,Math.min(5,Number(cfg.preload_window)||5)),
    prefetchAt:Number(cfg.prefetch_at)||80};
}


export default {
  async fetch(req, env) {
    const url = new URL(req.url), p = url.pathname;
    const fwDeny = fwCheck(req, env, url, p);
    if (fwDeny) return fwResponse(fwDeny);
    if (req.method === "OPTIONS") return json({});
    /* NX_WALL63 early firewall: cn hardBlock -> every normal API 503,
       including media/asr/translate/handwriting/feed/video-list routes
       defined before the main gate. No founder/privileged exemption.
       Only maintenance poll, health, and secret-guarded media upload
       (assistant import) pass. Login/session never revoked. */
    {
      const _ed=normEdition(url.searchParams.get("edition")||
        req.headers.get("x-nexora-edition")||
        ((p.match(/^\/api\/(?:admin|founder\/emergency)\/(cn|global)(?:\/|$)/)||[])[1])||"cn");
      const _allow=(p==="/api/maintenance"&&req.method==="GET")||
        (p==="/api/health"&&req.method==="GET")||
        (p==="/api/media/upload"&&(req.method==="PUT"||req.method==="POST"));
      if(_ed==="cn"&&!_allow&&p.startsWith("/api/")){
        const _m=await getMaintenance(env,"cn");
        if(_m.active&&_m.hardBlock)return maintenanceReject(_m);
      }
    }
    /* R2 media migration (2026-12-16): protected upload via Worker binding,
       no R2 API keys. Secret set out-of-band: wrangler secret put MEDIA_UPLOAD_SECRET
       (value never in repo/chat). Keys restricted to media prefixes. */
    if (p === "/api/media/health") {
      return json({ ok: true, r2: !!env.MEDIA,
        publicBase: "https://pub-10124ffe502d48efbfe5c6a143c7a1c3.r2.dev" });
    }
    if (p === "/api/media/upload" && (req.method === "PUT" || req.method === "POST")) {
      const secret = env.MEDIA_UPLOAD_SECRET || "";
      const given = req.headers.get("x-media-upload-secret") || "";
      if (!secret || given.length !== secret.length ||
          ![...given].every((ch, i) => ch === secret[i]))
        return json({ error: "unauthorized" }, 401);
      if (!env.MEDIA) return json({ error: "r2_not_bound" }, 503);
      const key = String(new URL(req.url).searchParams.get("key") || "");
      if (!/^(media-v\d+|media-low-v\d+|covers-v\d+|hls-v\d+)\/[A-Za-z0-9._\/-]+$/.test(key) ||
          key.includes(".."))
        return json({ error: "bad_key" }, 400);
      const ct = req.headers.get("content-type") || "application/octet-stream";
      const obj = await env.MEDIA.put(key, req.body, {
        httpMetadata: { contentType: ct,
          cacheControl: "public, max-age=2592000, immutable" } });
      return json({ ok: true, key, size: obj && obj.size,
        url: "https://pub-10124ffe502d48efbfe5c6a143c7a1c3.r2.dev/" + key });
    }
    /* Server ASR fallback: device SpeechRecognizer is unavailable on some
       vivo models even with mic permission. Client records audio and uploads
       raw bytes here; Workers AI Whisper transcribes. No audio is stored. */
    if (p === "/api/asr" && req.method === "POST") {
      if (!env.AI) return json({ ok: false, error: "asr_not_configured", code: "ASR_NOT_CONFIGURED" }, 503);
      const buf = await req.arrayBuffer();
      if (!buf.byteLength) return json({ ok: false, error: "empty_audio", code: "ASR_EMPTY" }, 400);
      if (buf.byteLength > 3 * 1024 * 1024) return json({ ok: false, error: "audio_too_large", code: "ASR_TOO_LARGE" }, 413);
      try {
        const out = await env.AI.run("@cf/openai/whisper", { audio: [...new Uint8Array(buf)] });
        const text = String((out && out.text) || "").trim();
        return json({ ok: !!text, text, code: text ? "ASR_OK" : "ASR_NO_SPEECH" });
      } catch (e) {
        return json({ ok: false, error: "asr_failed", code: "ASR_FAILED" }, 502);
      }
    }
    if (p === "/api/translate" && req.method === "POST") {
      if (!env.AI) return json({ ok: false, error: "translate_not_configured" }, 503);
      const b = await req.json().catch(() => ({}));
      const text = String(b.text || "").slice(0, 2000), target = String(b.target || "en").slice(0, 8);
      if (!text) return json({ ok: false, error: "empty_text" }, 400);
      try {
        const out = await env.AI.run("@cf/meta/m2m100-1.2b", { text, source_lang: String(b.source || "en").slice(0,8), target_lang: target });
        const t = String((out && (out.translated_text || out.text)) || "").trim();
        return json({ ok: !!t, text: t, target });
      } catch (e) { return json({ ok: false, error: "translate_failed" }, 502); }
    }
    /* Handwriting recognition proxy: mainland clients cannot reliably
       reach inputtools.google.com direct, so the stroke ink comes here
       (same domain as ASR/translate) and we forward it server-side.
       Body is validated and rebuilt -- never a generic proxy. Upstream
       failure returns the empty-candidate shape so client fallback
       (common chars) runs instead of hanging. No ink is stored. */
    if (p === "/api/handwriting" && req.method === "POST") {
      const empty = ["SUCCESS", [["", [], [], { is_html_escaped: false }]]];
      const raw = await req.text().catch(() => "");
      if (!raw || raw.length > 65536) return json(empty);
      let b; try { b = JSON.parse(raw); } catch (e) { return json(empty); }
      const reqs = Array.isArray(b && b.requests) ? b.requests.slice(0, 2) : [];
      const clean = [];
      for (const r of reqs) {
        const ink = Array.isArray(r && r.ink) ? r.ink : null;
        if (!ink || !ink.length || ink.length > 64) continue;
        const strokes = [];
        let ok = true, points = 0;
        for (const st of ink) {
          if (!Array.isArray(st) || st.length < 2 ||
              !Array.isArray(st[0]) || !Array.isArray(st[1]) ||
              st[0].length !== st[1].length || st[0].length > 2000) { ok = false; break; }
          points += st[0].length;
          const nums = a => a.every(n => typeof n === "number" && isFinite(n));
          if (!nums(st[0]) || !nums(st[1])) { ok = false; break; }
          const ts = Array.isArray(st[2]) && st[2].length === st[0].length && nums(st[2])
            ? st[2] : st[0].map((_, i) => i * 16);
          strokes.push([st[0], st[1], ts]);
        }
        if (!ok || !strokes.length || points > 20000) continue;
        const lang = /^[A-Za-z_-]{2,12}$/.test(String(r.language || ""))
          ? String(r.language) : "zh_CN";
        const guide = (r && r.writing_guide) || {};
        const clamp = (v, d) => Math.max(1, Math.min(4096, Number(v) || d));
        clean.push({ writing_guide: {
            writing_area_width: clamp(guide.writing_area_width, 360),
            writing_area_height: clamp(guide.writing_area_height, 168) },
          ink: strokes, language: lang });
      }
      if (!clean.length) return json(empty);
      const ctrl = new AbortController();
      const timer = setTimeout(() => { try { ctrl.abort(); } catch (e) {} }, 3500);
      try {
        const up = await fetch(
          "https://inputtools.google.com/request?ime=handwriting&app=mobilesearch&dbg=1&cs=1&oe=UTF-8",
          { method: "POST", headers: { "content-type": "application/json" },
            body: JSON.stringify({ options: "enable_pre_space", requests: clean }),
            signal: ctrl.signal });
        const text = await up.text();
        let data = null; try { data = JSON.parse(text); } catch (e) {}
        if (!data) return json(empty);
        return new Response(text, { status: 200, headers: {
          "content-type": "application/json", "access-control-allow-origin": "*",
          "access-control-allow-headers": "content-type,authorization,x-nexora-edition,x-founder-emergency,x-selfie-signature",
          "access-control-allow-methods": "GET,POST,OPTIONS",
          "x-content-type-options": "nosniff", "cache-control": "no-store" } });
      } catch (e) {
        return json(empty);
      } finally { clearTimeout(timer); }
    }
    const body = req.method === "POST" ? await req.json().catch(() => ({})) : {};
    const bearerToken=()=>(req.headers.get("authorization")||"").replace(new RegExp("^Bearer"+String.fromCharCode(92)+"s+","i"),"");
    const auth = async () => {
      const t = bearerToken();
      if (!t) return null;
      await ensureFounderAccess(env);
      return env.DB.prepare(
        "SELECT u.*,s.edition AS session_edition,s.revoked_at AS session_revoked_at FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>? AND s.revoked_at IS NULL")
        .bind(await sha256(t), Date.now()).first();
    };
    const newSession = async (uid,edition="cn") => {
      await ensureFounderAccess(env);
      const token = hex(crypto.getRandomValues(new Uint8Array(32)));
      await env.DB.prepare("INSERT INTO sessions(token_hash,user_id,expires_at,edition,created_at) VALUES(?,?,?,?,?)")
        .bind(await sha256(token), uid, Date.now() + 30 * 864e5, normEdition(edition), Date.now()).run();
      return token;
    };
    const newRefreshToken = async (uid,edition="cn") => {
      await ensureFounderAccess(env);
      const token = hex(crypto.getRandomValues(new Uint8Array(32)));
      await env.DB.prepare("INSERT INTO refresh_tokens(token_hash,user_id,edition,expires_at,created_at) VALUES(?,?,?,?,?)")
        .bind(await sha256(token),uid,normEdition(edition),Date.now()+90*864e5,Date.now()).run();
      return token;
    };
    const issueAuth = async (uid,edition="cn") => ({
      token:await newSession(uid,edition),refreshToken:await newRefreshToken(uid,edition),edition:normEdition(edition)});
    const revokePresentedAuth = async () => {
      const t=bearerToken(); if(!t)return;
      try{await ensureFounderAccess(env);
        await env.DB.prepare("UPDATE sessions SET revoked_at=? WHERE token_hash=? AND revoked_at IS NULL")
          .bind(Date.now(),await sha256(t)).run();}catch(e){}
    };
    const editionOf=(bodyEdition)=>normEdition(bodyEdition||url.searchParams.get("edition")||
      req.headers.get("x-nexora-edition")||
      ((p.match(/^\/api\/(?:admin|founder\/emergency)\/(cn|global)(?:\/|$)/)||[])[1])||"cn");
    const explicitEdition=body.edition||url.searchParams.get("edition")||
      req.headers.get("x-nexora-edition")||
      ((p.match(/^\/api\/(?:admin|founder\/emergency)\/(cn|global)(?:\/|$)/)||[])[1]);
    /* credential edition: client header/body is intent only; exit decides */
    const resolveCredentialEdition=async(email)=>{
      const intended=explicitEdition?normEdition(explicitEdition):null;
      const exit=exitEdition(req);
      const {active}=await editionRoutingActive(env,email||"anon");
      if(active&&exit&&intended&&intended!==exit)
        return {error:editionExitMismatch(intended,exit)};
      return {edition:intended||(active&&exit?exit:"cn"),exit,routingActive:active};
    };
    let requestEdition=normEdition(explicitEdition||"cn");
    let sessUser=null,sessionEditionKnown=false;
    if(!explicitEdition){
      sessUser=await auth();
      if(sessUser&&sessUser.session_edition){requestEdition=normEdition(sessUser.session_edition);sessionEditionKnown=true;}
      else if(bearerToken()){
        try{await ensureFounderAccess(env);
          const hint=await env.DB.prepare("SELECT edition FROM sessions WHERE token_hash=?")
            .bind(await sha256(bearerToken())).first();
          if(hint&&hint.edition){requestEdition=normEdition(hint.edition);sessionEditionKnown=true;}
        }catch(e){}
      }
    }
    let requestMaintenance=await getMaintenance(env,requestEdition);
    if(!explicitEdition&&!sessionEditionKnown&&bearerToken()&&!requestMaintenance.enforce){
      const other=await getMaintenance(env,requestEdition==="cn"?"global":"cn");
      if(other.enforce){requestEdition=other.edition;requestMaintenance=other;}
    }
    if(requestMaintenance.enforce){
      const credentialPath=false; /* NX_WALL63: login/register/refresh also 503, tokens untouched */
      const publicPath=p==="/api/health"||p==="/api/media/upload"||(p==="/api/maintenance"&&req.method==="GET");
      if(!publicPath&&!credentialPath){
        const me=await auth();
        let privileged=requestMaintenance.hardBlock?false:await isMaintenancePrivileged(env,me,requestEdition);
        if(!privileged&&!requestMaintenance.hardBlock&&p.startsWith("/api/founder/")){
          privileged=!!(me&&isFounder(env,me))||!!(await emergencySession(env,req,requestEdition));
        }
        if(!privileged){
          /* 4.18.65: reject only, never revoke presented session */
          return maintenanceReject(requestMaintenance);
        }
      }
    }
    if(p==="/api/auth/refresh"&&req.method==="POST"){
      await ensureFounderAccess(env);
      const raw=String(body.refreshToken||"");
      if(!raw)return json({error:"refresh token required"},401);
      const row=await env.DB.prepare(
        "SELECT r.*,u.email,u.role,u.banned FROM refresh_tokens r JOIN users u ON u.id=r.user_id WHERE r.token_hash=? AND r.expires_at>? AND r.revoked_at IS NULL")
        .bind(await sha256(raw),Date.now()).first();
      if(!row)return json({error:"refresh token revoked or expired",code:"SESSION_REVOKED"},401);
      const edition=normEdition(row.edition);
      const maint=await getMaintenance(env,edition);
      const user=await env.DB.prepare("SELECT * FROM users WHERE id=?").bind(row.user_id).first();
      if(maint.enforce&&(maint.hardBlock||!(await isMaintenancePrivileged(env,user,edition)))){
        /* 4.18.65: reject only, refresh token preserved for after maintenance */
        return maintenanceReject(maint);
      }
      if(!user||user.banned)return json({error:"账号已被限制"},403);
      await env.DB.prepare("UPDATE refresh_tokens SET revoked_at=?,last_used_at=? WHERE token_hash=?")
        .bind(Date.now(),Date.now(),row.token_hash).run();
      return json({ok:true,...(await issueAuth(user.id,edition)),user:await pubWithAccess(env,user,edition)});
    }
    /* ---- Bidirectional edition access ---- */
    if(p==="/api/edition/route"&&req.method==="GET"){
      const me=await auth();
      const exit=exitEdition(req);
      const {cfg,active}=await editionRoutingActive(env,me?me.id:"anon");
      const current=me&&me.session_edition?normEdition(me.session_edition)
        :(explicitEdition?normEdition(explicitEdition):null);
      return json({ok:true,routingEnabled:active,strictPublish:cfg.strict_publish,
        exitKnown:!!exit,exitClass:exit?(exit==="cn"?"mainland":"overseas"):null,
        defaultEdition:active&&exit?exit:current,currentEdition:current,
        eligibleEdition:active&&exit?exit:null,
        canSwitchTo:active&&exit&&current&&exit!==current?exit:null,
        mismatch:!!(active&&exit&&current&&exit!==current),
        note:exit?null:"network exit unavailable; keeping current edition"});
    }
    if(p==="/api/edition/switch"&&req.method==="POST"){
      const me=await auth(); if(!me)return json({error:"未登录"},401);
      if(me.banned)return json({error:"账号已被限制"},403);
      const target=normEdition(body.targetEdition||body.edition||"");
      const from=me.session_edition?normEdition(me.session_edition):null;
      const exit=exitEdition(req);
      const {active}=await editionRoutingActive(env,me.id);
      if(active&&exit&&target!==exit)return editionExitMismatch(target,exit);
      if(active&&!exit)return json({error:"网络出口识别不可用，暂不能切换版本",
        code:"EDITION_EXIT_UNKNOWN"},503);
      const maint=await getMaintenance(env,target);
      if(maint.enforce&&!(await isMaintenancePrivileged(env,me,target)))
        return maintenanceReject(maint);
      /* same account, new target-edition session; old session retained */
      const authz=await issueAuth(me.id,target);
      await audit(env,me,target,"edition.switch","user",me.id,
        {from,to:target,exitClass:exit?(exit==="cn"?"mainland":"overseas"):null,
         routingActive:active,agreementVersion:String(body.agreementVersion||"").slice(0,40)});
      const u=await env.DB.prepare("SELECT * FROM users WHERE id=?").bind(me.id).first();
      return json({ok:true,...authz,fromEdition:from,user:await pubWithAccess(env,u||me,target)});
    }
    if(p==="/api/admin/edition-routing"&&req.method==="POST"){
      const me=await auth(); if(!me)return json({error:"未登录"},401);
      if(!isFounder(env,me)&&!isOpsController(env,me))return json({error:"仅创始人/运营控制者"},403);
      await ensureFounderAccess(env);
      const cfg={enabled:body.enabled!==false,
        gray_percent:Math.min(100,Math.max(0,Number(body.gray_percent==null?100:body.gray_percent))),
        strict_publish:body.strict_publish===true,updated_at:Date.now(),updated_by:me.id};
      await env.DB.prepare("INSERT INTO kv(k,v) VALUES('config:edition_routing',?) ON CONFLICT(k) DO UPDATE SET v=excluded.v")
        .bind(JSON.stringify(cfg)).run();
      await audit(env,me,"cn","edition_routing.config","config","edition_routing",cfg);
      return json({ok:true,config:cfg});
    }
    /* ---- IP location endpoints (cn only) ---- */
    if(p==="/api/ip-region/resolve"&&req.method==="POST"){
      const me=await auth(); if(!me)return json({error:"未登录"},401);
      const edition=normEdition(me.session_edition||explicitEdition||"cn");
      if(edition!=="cn")return json({error:"IP属地功能仅中国版可用",code:"IP_LOCATION_DISABLED"},403);
      if(!await ipLocationEnabledFor(env,"cn",me.id))
        return json({ok:true,edition:"cn",enabled:false,ipRegionSnapshot:null});
      const region=await touchRecentIpRegion(env,req,"cn",me.id);
      return json({ok:true,edition:"cn",enabled:true,ipRegionSnapshot:region});
    }
    if(p==="/api/admin/ip-location"&&req.method==="POST"){
      const me=await auth(); if(!me)return json({error:"未登录"},401);
      if(!isFounder(env,me)&&!isOpsController(env,me))return json({error:"仅创始人/运营控制者"},403);
      await ensureFounderAccess(env);
      const cfg={china_ip_location_enabled:body.china_ip_location_enabled!==false,
        global_ip_location_enabled:false,
        gray_percent:Math.min(100,Math.max(0,Number(body.gray_percent==null?100:body.gray_percent))),
        updated_at:Date.now(),updated_by:me.id};
      await env.DB.prepare("INSERT INTO kv(k,v) VALUES('config:ip_location',?) ON CONFLICT(k) DO UPDATE SET v=excluded.v")
        .bind(JSON.stringify(cfg)).run();
      await audit(env,me,"cn","ip_location.config","config","ip_location",cfg);
      return json({ok:true,config:cfg});
    }

    /* ---- Selfie liveness / private account ---- */
    if(p.startsWith("/api/privacy/")||p==="/api/admin/selfie-gate"||p.startsWith("/api/admin/selfie/")){
      if(hasRawMedia(body))return json({error:"原始自拍影像不接收、不保存",code:"RAW_IMAGE_NOT_ACCEPTED"},400);
      if(p==="/api/privacy/selfie/callback"&&req.method==="POST"){
        await ensureFounderAccess(env);
        const psid=String(body.providerSessionId||""),result=String(body.result||"");
        const ts=Number(body.timestamp)||0;
        if(!psid||!["passed","failed","manual_review"].includes(result))
          return json({error:"bad callback"},400);
        if(Math.abs(Date.now()-ts)>5*60e3)return json({error:"callback timestamp expired"},401);
        const row=await env.DB.prepare("SELECT * FROM selfie_verifications WHERE provider_session_id=?")
          .bind(psid).first();
        if(!row)return json({error:"unknown provider session"},404);
        const secret=String((row.edition==="cn"?env.SELFIE_CALLBACK_SECRET_CN:env.SELFIE_CALLBACK_SECRET_GLOBAL)||"");
        if(!secret)return json({error:"provider callback not configured",code:"PROVIDER_NOT_CONFIGURED"},503);
        const expect=await hmacHex(secret,[psid,result,ts].join("|"));
        if(!timingSafeEq(req.headers.get("x-selfie-signature"),expect))
          return json({error:"bad signature"},401);
        if(row.status!=="pending"){ /* replay: idempotent, never flip decided */
          return json({ok:true,idempotent:true,status:row.status});}
        const c=await selfieConfig(env),now=Date.now();
        await env.DB.prepare("UPDATE selfie_verifications SET status=?,score_band=?,fail_reason_code=?,decided_at=?,expires_at=? WHERE id=?")
          .bind(result,String(body.scoreBand||"").slice(0,20)||null,
            result==="failed"?String(body.failReasonCode||"liveness_failed").slice(0,60):null,
            now,result==="passed"?now+c.validity_days*864e5:null,row.id).run();
        if(result==="passed")await env.DB.prepare("UPDATE users SET selfie_verified_at=? WHERE id=?")
          .bind(now,row.user_id).run();
        await audit(env,null,row.edition,"selfie.callback","selfie_verification",row.id,{result});
        return json({ok:true,status:result});
      }
      const me=await auth(); if(!me)return json({error:"未登录"},401);
      const edition=normEdition(me.session_edition||"cn"); /* session decides, no spoof */
      if(p==="/api/admin/selfie-gate"&&req.method==="POST"){
        if(!isFounder(env,me)&&!isOpsController(env,me))return json({error:"仅创始人/运营控制者"},403);
        const cur=await selfieConfig(env);
        const cfg={...cur,
          selfie_gate_cn:body.selfie_gate_cn==null?cur.selfie_gate_cn:!!body.selfie_gate_cn,
          selfie_gate_global:body.selfie_gate_global==null?cur.selfie_gate_global:!!body.selfie_gate_global,
          gray_cn:body.gray_cn==null?cur.gray_cn:Math.min(100,Math.max(0,Number(body.gray_cn))),
          gray_global:body.gray_global==null?cur.gray_global:Math.min(100,Math.max(0,Number(body.gray_global)))};
        await env.DB.prepare("INSERT INTO kv(k,v) VALUES('config:selfie_gate',?) ON CONFLICT(k) DO UPDATE SET v=excluded.v")
          .bind(JSON.stringify(cfg)).run();
        await audit(env,me,edition,"selfie.gate.config","config","selfie_gate",cfg);
        return json({ok:true,config:cfg});
      }
      const appealDecide=p.match(/^\/api\/admin\/selfie\/appeals\/([\w-]+)\/decide$/);
      if(appealDecide&&req.method==="POST"){
        if(!isFounder(env,me)&&!isOpsController(env,me))return json({error:"仅创始人/运营控制者"},403);
        const ap=await env.DB.prepare("SELECT * FROM selfie_appeals WHERE id=?").bind(appealDecide[1]).first();
        if(!ap||ap.status!=="open")return json({error:"申诉不存在或已处理"},404);
        const approve=!!body.approve,now=Date.now(),c=await selfieConfig(env);
        await env.DB.prepare("UPDATE selfie_appeals SET status=?,reviewer_id=?,decided_at=? WHERE id=?")
          .bind(approve?"approved":"rejected",me.id,now,ap.id).run();
        if(approve){
          const vid="sv-"+hex(crypto.getRandomValues(new Uint8Array(8)));
          await env.DB.prepare("INSERT INTO selfie_verifications(id,user_id,edition,status,provider,method,consent_version,consent_at,created_at,decided_at,expires_at) VALUES(?,?,?,'passed','manual','manual',?,?,?,?,?)")
            .bind(vid,ap.user_id,ap.edition,c.consent_version,now,now,now,now+c.validity_days*864e5).run();
        }else if(ap.verification_id)
          await env.DB.prepare("UPDATE selfie_verifications SET status='failed',fail_reason_code='appeal_rejected',decided_at=? WHERE id=? AND status='manual_review'")
            .bind(now,ap.verification_id).run();
        await audit(env,me,ap.edition,"selfie.appeal.decide","selfie_appeal",ap.id,{approve});
        return json({ok:true,status:approve?"approved":"rejected"});
      }
      if(p==="/api/privacy/selfie/status"&&req.method==="GET")
        return json({ok:true,...(await selfieStatus(env,me,edition))});
      if(p==="/api/privacy/selfie/start"&&req.method==="POST"){
        if(body.consent!==true)return json({error:"须单独同意自拍活体验证",code:"CONSENT_REQUIRED"},400);
        const c=await selfieConfig(env);
        if(String(body.consentVersion||"")!==c.consent_version)
          return json({error:"同意版本已更新，请重新确认",code:"CONSENT_VERSION_STALE",consentVersion:c.consent_version},409);
        const idem=String(body.idempotencyKey||"").slice(0,80);
        if(!idem)return json({error:"idempotencyKey required"},400);
        await ensureFounderAccess(env);
        const dup=await env.DB.prepare(
          "SELECT * FROM selfie_verifications WHERE user_id=? AND edition=? AND idempotency_key=?")
          .bind(me.id,edition,idem).first();
        if(dup)return json({ok:true,idempotent:true,verificationId:dup.id,
          providerSessionId:dup.provider_session_id,status:dup.status,edition});
        const cur=await selfieStatus(env,me,edition);
        if(cur.passed)return json({ok:true,alreadyPassed:true,...cur});
        const cnt=await env.DB.prepare(
          "SELECT COUNT(*) n FROM selfie_verifications WHERE user_id=? AND edition=? AND created_at>?")
          .bind(me.id,edition,Date.now()-864e5).first();
        if(cnt.n>=c.daily_limit)return json({error:"今日验证次数已达上限，可申诉",code:"SELFIE_RATE_LIMITED"},429);
        const id="sv-"+hex(crypto.getRandomValues(new Uint8Array(8))),now=Date.now();
        const prov=selfieProvider(env,edition),sess=await prov.createSession(id);
        await env.DB.prepare("INSERT INTO selfie_verifications(id,user_id,edition,status,provider,provider_session_id,idempotency_key,consent_version,consent_at,method,created_at) VALUES(?,?,?,'pending',?,?,?,?,?,'liveness',?)")
          .bind(id,me.id,edition,prov.name,sess.providerSessionId,idem,c.consent_version,now,now).run();
        await audit(env,me,edition,"selfie.start","selfie_verification",id,{provider:prov.name});
        return json({ok:true,verificationId:id,provider:prov.name,
          providerSessionId:sess.providerSessionId,launchUrl:sess.launchUrl,mode:sess.mode,
          status:"pending",edition});
      }
      if(p==="/api/privacy/private"&&req.method==="POST"){
        if((await hashPw(String(body.password||""),me.pw_salt))!==me.pw_hash)
          return json({error:"密码不对"},401);
        const enable=!!body.enable;
        if(enable&&await selfieGateOn(env,edition,me.id)){
          const st=await selfieStatus(env,me,edition);
          if(!st.passed)return json({error:"开启私密账号须先完成自拍活体验证",
            code:"SELFIE_REQUIRED",status:st.status,edition},403);
        }
        const col=edition==="cn"?"private_cn":"private_global";
        await env.DB.prepare(`UPDATE users SET ${col}=? WHERE id=?`).bind(enable?1:0,me.id).run();
        const u=await env.DB.prepare("SELECT private_cn,private_global FROM users WHERE id=?").bind(me.id).first();
        await env.DB.prepare("UPDATE users SET is_private=? WHERE id=?")
          .bind(u.private_cn||u.private_global?1:0,me.id).run();
        await audit(env,me,edition,enable?"privacy.private.enable":"privacy.private.disable","user",me.id,{});
        return json({ok:true,edition,isPrivate:enable});
      }
      if(p==="/api/privacy/selfie/appeal"&&req.method==="POST"){
        const reason=String(body.reason||"").slice(0,500);
        if(!reason)return json({error:"请填写申诉原因"},400);
        const latest=await selfieLatest(env,me.id,edition),now=Date.now();
        const aid="sa-"+hex(crypto.getRandomValues(new Uint8Array(8)));
        await env.DB.prepare("INSERT INTO selfie_appeals(id,user_id,edition,verification_id,reason,status,created_at) VALUES(?,?,?,?,?,'open',?)")
          .bind(aid,me.id,edition,latest?latest.id:null,reason,now).run();
        if(latest&&["failed","pending"].includes(latest.status))
          await env.DB.prepare("UPDATE selfie_verifications SET status='manual_review' WHERE id=?").bind(latest.id).run();
        await audit(env,me,edition,"selfie.appeal","selfie_appeal",aid,{});
        return json({ok:true,appealId:aid,status:"manual_review",edition});
      }
      if(p==="/api/privacy/selfie/withdraw"&&req.method==="POST"){
        const now=Date.now();
        await env.DB.prepare("UPDATE selfie_verifications SET status='revoked',revoked_at=? WHERE user_id=? AND edition=? AND status IN ('passed','pending','manual_review')")
          .bind(now,me.id,edition).run();
        await audit(env,me,edition,"selfie.withdraw","user",me.id,{});
        return json({ok:true,edition,status:"revoked",
          note:"已撤回同意；原始影像本就未由奈索拉保存，私密状态保持不变，下次开启需重新验证或申诉"});
      }
      return json({error:"not found"},404);
    }
    /* ---- Founder Access endpoints ---- */
    if(p==="/api/authz/me"){
      const me=await auth(); if(!me)return json({error:"未登录"},401);
      await ensureFounderAccess(env);
      const grants=await grantsFor(env,me);
      return json({ok:true,user:pub(me),isFounder:isFounder(env,me),
        isOpsController:isOpsController(env,me),grants,
        founder:{cnDaily:isFounder(env,me),cnEmergency:isFounder(env,me),
          globalDaily:false,globalEmergencyEligible:isFounder(env,me),
          globalNormalAccount:isFounder(env,me)},
        officialAccounts:OFFICIAL_SEED.map(([id,edition,name,username,badge])=>({id,edition,name,username,badge}))});
    }
    if(p==="/api/founder/recovery/setup"&&req.method==="POST"){
      const me=await auth(); if(!me||!isFounder(env,me))return json({error:"仅创始人"},403);
      if(!mfaOk(env,body.mfaCode))return json({error:"MFA未通过/未配置"},403);
      const edition=editionOf(body.edition),key=String(body.recoveryKey||"");
      if(key.length<24)return json({error:"恢复密钥至少24字符，请离线生成保管"},400);
      await ensureFounderAccess(env);
      const salt=hex(crypto.getRandomValues(new Uint8Array(16)));
      const hash=await hashPw(key,salt);
      const old=await env.DB.prepare("SELECT version FROM founder_recovery_keys WHERE edition=?").bind(edition).first();
      await env.DB.prepare("INSERT INTO founder_recovery_keys(edition,salt,key_hash,version,created_at,rotated_at,revoked_at,failed_attempts,locked_until) VALUES(?,?,?,?,?,?,NULL,0,0) ON CONFLICT(edition) DO UPDATE SET salt=excluded.salt,key_hash=excluded.key_hash,version=excluded.version,rotated_at=excluded.rotated_at,revoked_at=NULL,failed_attempts=0,locked_until=0")
        .bind(edition,salt,hash,(old?old.version:0)+1,Date.now(),Date.now()).run();
      await audit(env,me,edition,"founder.recovery.setup","recovery_key",edition,{version:(old?old.version:0)+1});
      return json({ok:true,edition,version:(old?old.version:0)+1}); /* never echo key */
    }
    if(p==="/api/founder/recovery/revoke"&&req.method==="POST"){
      const me=await auth(); if(!me||!isFounder(env,me))return json({error:"仅创始人"},403);
      if(!mfaOk(env,body.mfaCode))return json({error:"MFA未通过/未配置"},403);
      const edition=editionOf(body.edition); await ensureFounderAccess(env);
      await env.DB.prepare("UPDATE founder_recovery_keys SET revoked_at=? WHERE edition=?").bind(Date.now(),edition).run();
      await env.DB.prepare("UPDATE founder_sessions SET revoked_at=? WHERE edition=? AND revoked_at IS NULL").bind(Date.now(),edition).run();
      await audit(env,me,edition,"founder.recovery.revoke","recovery_key",edition,{});
      return json({ok:true,edition});
    }
    if((p==="/api/founder/break-glass"||p==="/api/founder/recovery/verify")&&req.method==="POST"){
      const me=await auth();
      const edition=editionOf(body.edition);
      if(!me||!isFounder(env,me))return json({error:"仅创始人身份可开启应急会话"},403);
      if(!body.reason)return json({error:"应急原因必填"},400);
      if(!mfaOk(env,body.mfaCode))return json({error:"MFA未通过/未配置"},403);
      await ensureFounderAccess(env);
      const row=await env.DB.prepare("SELECT * FROM founder_recovery_keys WHERE edition=? AND revoked_at IS NULL").bind(edition).first();
      if(!row)return json({error:"该区域恢复密钥未设置/已撤销"},403);
      if(row.locked_until&&row.locked_until>Date.now())return json({error:"该区域恢复入口已锁定"},429);
      const ok=(await hashPw(String(body.recoveryKey||""),row.salt))===row.key_hash;
      if(!ok){
        const fails=(row.failed_attempts||0)+1;
        await env.DB.prepare("UPDATE founder_recovery_keys SET failed_attempts=?,locked_until=? WHERE edition=?")
          .bind(fails,fails>=5?Date.now()+3600000:0,edition).run();
        await audit(env,me,edition,"founder.breakglass.failed","recovery_key",edition,{fails});
        return json({error:"恢复密钥不正确"},403);
      }
      await env.DB.prepare("UPDATE founder_recovery_keys SET failed_attempts=0,last_used_at=? WHERE edition=?").bind(Date.now(),edition).run();
      await env.DB.prepare("UPDATE founder_sessions SET revoked_at=? WHERE edition=? AND revoked_at IS NULL").bind(Date.now(),edition).run();
      const token=hex(crypto.getRandomValues(new Uint8Array(32)));
      const expiresAt=Date.now()+30*60000;
      await env.DB.prepare("INSERT INTO founder_sessions(token_hash,edition,user_id,expires_at,created_at) VALUES(?,?,?,?,?)")
        .bind(await sha256(token),edition,me.id,expiresAt,Date.now()).run();
      await audit(env,me,edition,"founder.breakglass.open","founder_session",edition,{reason:String(body.reason).slice(0,200),expiresAt});
      return json({ok:true,edition,emergencyToken:token,expiresAt});
    }
    if(p.startsWith("/api/founder/emergency/")&&req.method==="POST"){
      const edition=normEdition(p.split("/")[4]);
      const me=await auth();
      const sess=await emergencySession(env,req,edition);
      if(!sess&&!(me&&isFounder(env,me)))return json({error:"需要创始人应急会话"},403);
      if(sess&&me&&!isFounder(env,me))return json({error:"应急会话与创始人身份不匹配"},403);
      await ensureFounderAccess(env);
      const action=String(body.action||"");
      const actor=me||{id:sess.user_id,email:founderEmail(env)};
      if(action==="server_status"){
        const c=await env.DB.prepare("SELECT (SELECT COUNT(*) FROM users) u,(SELECT COUNT(*) FROM posts) v").first();
        await audit(env,actor,edition,"founder.emergency.server_status","server",edition,{});
        return json({ok:true,edition,users:c.u,posts:c.v});
      }
      if(action==="audit_query"){
        const {results}=await env.DB.prepare("SELECT id,actor_email,edition,action,target_type,target_id,created_at FROM audit_logs WHERE edition=? ORDER BY created_at DESC LIMIT 100").bind(edition).all();
        return json({ok:true,edition,items:results});
      }
      if(action==="revoke_operator"||action==="restore_admin"){
        const targetId=String(body.userId||"");
        const target=await env.DB.prepare("SELECT * FROM users WHERE id=?").bind(targetId).first();
        if(target&&isFounder(env,target)&&action==="revoke_operator")
          return json({error:"创始人身份不可撤销"},403);
        if(action==="revoke_operator")
          await env.DB.prepare("UPDATE operator_roles SET revoked_at=? WHERE user_id=? AND edition=? AND revoked_at IS NULL").bind(Date.now(),targetId,edition).run();
        else
          await env.DB.prepare("INSERT INTO operator_roles(id,user_id,edition,role,granted_by,granted_at) VALUES(?,?,?,?,?,?) ON CONFLICT(user_id,edition,role) DO UPDATE SET revoked_at=NULL,granted_by=excluded.granted_by,granted_at=excluded.granted_at")
            .bind("g-"+hex(crypto.getRandomValues(new Uint8Array(6))),targetId,edition,"ops_admin",actor.id,Date.now()).run();
        await audit(env,actor,edition,"founder.emergency."+action,"user",targetId,{});
        return json({ok:true,edition,action});
      }
      if(action==="suspend_account"){
        const targetId=String(body.userId||"");
        const target=await env.DB.prepare("SELECT * FROM users WHERE id=?").bind(targetId).first();
        if(target&&isFounder(env,target))return json({error:"创始人账号不可暂停"},403);
        await env.DB.prepare("UPDATE users SET banned=1 WHERE id=?").bind(targetId).run();
        await audit(env,actor,edition,"founder.emergency.suspend_account","user",targetId,{});
        return json({ok:true,edition,action});
      }
      if(action==="maintenance"){
        const data=await setMaintenance(env,actor,edition,body);
        return json({ok:true,maintenance:data});
      }
      return json({error:"应急会话仅支持恢复类动作"},400);
    }

    /* ---- Moderation A/B: comments, reports, appeals, admin queue ---- */
    if(p==="/api/admin/moderation-config"&&req.method==="POST"){
      const me=await auth();if(!me)return json({error:"未登录"},401);
      if(!isFounder(env,me)&&!isOpsController(env,me))return json({error:"仅创始人/运营控制者"},403);
      const cur=await moderationConfig(env);
      for(const e of ["cn","global"])if(body[e])cur[e]={
        enabled:body[e].enabled==null?cur[e].enabled:!!body[e].enabled,
        shadow:body[e].shadow==null?cur[e].shadow:!!body[e].shadow,
        gray:body[e].gray==null?cur[e].gray:Math.min(100,Math.max(0,Number(body[e].gray)))};
      await env.DB.prepare("INSERT INTO kv(k,v) VALUES('config:moderation',?) ON CONFLICT(k) DO UPDATE SET v=excluded.v")
        .bind(JSON.stringify(cur)).run();
      await audit(env,me,normEdition(me.session_edition||"cn"),"moderation.config","config","moderation",cur);
      return json({ok:true,config:cur});
    }
    if(p==="/api/moderation/me"&&req.method==="GET"){
      const me=await auth();if(!me)return json({error:"未登录"},401);
      await ensureModeration(env);const edition=normEdition(me.session_edition||"cn");
      const u=await env.DB.prepare("SELECT credit_score,comment_banned_until,publish_banned_until,banned FROM users WHERE id=?").bind(me.id).first();
      const {results:pens}=await env.DB.prepare("SELECT * FROM penalties WHERE user_id=? AND edition=? ORDER BY created_at DESC LIMIT 50").bind(me.id,edition).all();
      const {results:cases}=await env.DB.prepare("SELECT id,target_type,target_id,level,verdict,status,created_at FROM moderation_cases WHERE author_id=? AND edition=? ORDER BY created_at DESC LIMIT 50").bind(me.id,edition).all();
      return json({ok:true,edition,creditScore:u&&u.credit_score!=null?u.credit_score:100,
        commentBannedUntil:(u&&u.comment_banned_until)||0,publishBannedUntil:(u&&u.publish_banned_until)||0,
        banned:!!(u&&u.banned),penalties:pens,cases});
    }
    if(p==="/api/comments"&&req.method==="POST"){
      const me=await auth();if(!me)return json({error:"未登录"},401);
      if(me.banned)return json({error:"账号已被限制"},403);
      await ensureModeration(env);const edition=normEdition(me.session_edition||"cn");
      const u=await env.DB.prepare("SELECT comment_banned_until FROM users WHERE id=?").bind(me.id).first();
      if(u&&u.comment_banned_until>Date.now())return json({error:"评论功能暂时受限",code:"COMMENT_BANNED",until:u.comment_banned_until},403);
      const postId=String(body.postId||""),text=String(body.text||"").trim().slice(0,1000);
      if(!postId||!text)return json({error:"评论不能为空"},400);
      const post=await env.DB.prepare("SELECT id,edition FROM posts WHERE id=?").bind(postId).first();
      if(!post)return json({error:"作品不存在"},404);
      if(normEdition(post.edition||"cn")!==edition)return json({error:"版本不匹配",code:"EDITION_MISMATCH"},403);
      const now=Date.now();
      const id="c-"+hex(crypto.getRandomValues(new Uint8Array(8)));
      const m=await moderateText(env,me,edition,text,"comment",id);
      if(m.blocked)return modBlockedJson(m);
      const recent=await env.DB.prepare("SELECT COUNT(*) n FROM comments WHERE author_id=? AND edition=? AND created_at>?")
        .bind(me.id,edition,now-60e3).first();
      if(recent&&recent.n>=5)return json({error:"评论太频繁，请稍后再试",code:"RATE_LIMIT"},429);
      const dup=await env.DB.prepare("SELECT COUNT(*) n FROM comments WHERE author_id=? AND edition=? AND created_at>? AND lower(replace(text,' ',''))=?")
        .bind(me.id,edition,now-600e3,text.toLowerCase().replace(/ /g,"")).first();
      let status=m.limited?"pending":"approved";
      let folded=(dup&&dup.n>=2)||(m.enforce&&m.scan.verdict==="warn"&&m.scan.hits.some(h=>/引流|刷屏/.test(h.category)))?1:0;
      if(folded&&status==="approved")status="folded";
      const loc=edition==="cn"&&await ipLocationEnabledFor(env,"cn",me.id)?resolveIpRegion(req):null;
      await env.DB.prepare("INSERT INTO comments(id,post_id,parent_id,author_id,edition,text,review_status,folded,ip_region_snapshot,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)")
        .bind(id,postId,String(body.parentId||"")||null,me.id,edition,text,status,folded,loc,now,now).run();
      if(status==="approved")try{await env.DB.prepare("UPDATE posts SET comments_count=COALESCE(comments_count,0)+1 WHERE id=?").bind(postId).run();}catch(e){}
      return json({ok:true,id,edition,reviewStatus:status,folded:!!folded,caseId:m.caseId,
        moderation:{verdict:m.scan.verdict,level:m.scan.level,shadow:m.shadow},
        ...(edition==="cn"?{ipRegionSnapshot:loc}:{})});
    }
    if(p==="/api/comments"&&req.method==="GET"){
      await ensureModeration(env);const me=await auth();
      const edition=me&&me.session_edition?normEdition(me.session_edition):normEdition(explicitEdition||"cn");
      const postId=url.searchParams.get("postId")||"";
      const {results}=await env.DB.prepare(
        "SELECT * FROM comments WHERE post_id=? AND edition=? AND (review_status IN ('approved','folded') OR author_id=?) ORDER BY created_at ASC LIMIT 500")
        .bind(postId,edition,me?me.id:"").all();
      const showLoc=edition==="cn";
      return json({ok:true,edition,items:results.map(x=>({id:x.id,postId:x.post_id,parentId:x.parent_id,
        authorId:x.author_id,text:x.text,reviewStatus:x.review_status,folded:!!x.folded,likes:x.likes||0,
        createdAt:x.created_at,...(showLoc?{ipRegionSnapshot:x.ip_region_snapshot||null}:{})}))});
    }
    const commentDel=p.match(/^\/api\/comments\/([\w-]+)$/);
    if(commentDel&&req.method==="POST"&&body.action==="delete"){
      const me=await auth();if(!me)return json({error:"未登录"},401);
      await ensureModeration(env);
      const c=await env.DB.prepare("SELECT * FROM comments WHERE id=?").bind(commentDel[1]).first();
      if(!c)return json({error:"评论不存在"},404);
      if(c.author_id!==me.id&&!(await hasPerm(env,me,c.edition,"moderation.write")))
        return json({error:"无权删除"},403);
      await env.DB.prepare("UPDATE comments SET review_status='deleted',updated_at=? WHERE id=?").bind(Date.now(),c.id).run();
      await audit(env,me,c.edition,"comment.delete","comment",c.id,{});
      return json({ok:true,id:c.id});
    }
    const commentLike=p.match(/^\/api\/comments\/([\w-]+)\/like$/);
    if(commentLike&&req.method==="POST"){
      const me=await auth();if(!me)return json({error:"未登录"},401);
      await ensureModeration(env);
      const c=await env.DB.prepare("SELECT * FROM comments WHERE id=? AND review_status IN ('approved','folded')").bind(commentLike[1]).first();
      if(!c)return json({error:"评论不存在"},404);
      if(normEdition(c.edition)!==normEdition(me.session_edition||"cn"))return json({error:"版本不匹配"},403);
      const ex=await env.DB.prepare("SELECT * FROM comment_likes WHERE comment_id=? AND user_id=?").bind(c.id,me.id).first();
      if(ex){await env.DB.prepare("DELETE FROM comment_likes WHERE comment_id=? AND user_id=?").bind(c.id,me.id).run();
        await env.DB.prepare("UPDATE comments SET likes=MAX(0,COALESCE(likes,0)-1) WHERE id=?").bind(c.id).run();}
      else{await env.DB.prepare("INSERT INTO comment_likes(comment_id,user_id,created_at) VALUES(?,?,?)").bind(c.id,me.id,Date.now()).run();
        await env.DB.prepare("UPDATE comments SET likes=COALESCE(likes,0)+1 WHERE id=?").bind(c.id).run();}
      const row=await env.DB.prepare("SELECT likes FROM comments WHERE id=?").bind(c.id).first();
      return json({ok:true,id:c.id,liked:!ex,likes:row.likes||0});
    }
    if(p==="/api/reports"&&req.method==="POST"){
      const me=await auth();if(!me)return json({error:"未登录"},401);
      await ensureModeration(env);const edition=normEdition(me.session_edition||"cn");
      const targetType=String(body.targetType||"").slice(0,30),targetId=String(body.targetId||"").slice(0,100);
      if(!targetType||!targetId)return json({error:"举报对象不能为空"},400);
      const dup=await env.DB.prepare("SELECT id FROM reports WHERE edition=? AND reporter_id=? AND target_type=? AND target_id=? AND status='open'")
        .bind(edition,me.id,targetType,targetId).first();
      if(dup)return json({ok:true,id:dup.id,idempotent:true,status:"open"});
      const id="r-"+hex(crypto.getRandomValues(new Uint8Array(8))),now=Date.now();
      await env.DB.prepare("INSERT INTO reports(id,edition,reporter_id,target_type,target_id,reason,status,category,evidence_json,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)")
        .bind(id,edition,me.id,targetType,targetId,String(body.reason||"").slice(0,500),"open",
         String(body.category||"").slice(0,40),JSON.stringify(body.evidence||{}).slice(0,2000),now,now).run();
      const scan={verdict:"limit",level:3,hits:[{word:"user_report",category:String(body.category||"举报"),level:"limit"}],modelVersion:MODERATION_MODEL};
      const caseId=await recordModCase(env,edition,targetType,targetId,null,scan,"manual_review","report");
      return json({ok:true,id,caseId,status:"open",edition});
    }
    if(p==="/api/reports"&&req.method==="GET"){
      const me=await auth();if(!me)return json({error:"未登录"},401);
      await ensureModeration(env);const edition=normEdition(me.session_edition||"cn");
      const {results}=await env.DB.prepare("SELECT id,target_type,target_id,category,reason,status,resolution,created_at FROM reports WHERE reporter_id=? AND edition=? ORDER BY created_at DESC LIMIT 100")
        .bind(me.id,edition).all();
      return json({ok:true,edition,items:results});
    }
    if(p==="/api/appeals"&&req.method==="POST"){
      const me=await auth();if(!me)return json({error:"未登录"},401);
      await ensureModeration(env);const edition=normEdition(me.session_edition||"cn");
      const caseId=String(body.caseId||"")||null,penaltyId=String(body.penaltyId||"")||null;
      if(!caseId&&!penaltyId)return json({error:"申诉对象不能为空"},400);
      if(caseId){const c=await env.DB.prepare("SELECT * FROM moderation_cases WHERE id=? AND edition=?").bind(caseId,edition).first();
        if(!c||c.author_id!==me.id)return json({error:"案件不存在或无权申诉"},403);}
      if(penaltyId){const pen=await env.DB.prepare("SELECT * FROM penalties WHERE id=? AND edition=?").bind(penaltyId,edition).first();
        if(!pen||pen.user_id!==me.id)return json({error:"处罚不存在或无权申诉"},403);}
      const id="ap-"+hex(crypto.getRandomValues(new Uint8Array(8))),now=Date.now();
      await env.DB.prepare("INSERT INTO appeals(id,user_id,edition,case_id,penalty_id,reason,status,created_at) VALUES(?,?,?,?,?,?,?,?)")
        .bind(id,me.id,edition,caseId,penaltyId,String(body.reason||"").slice(0,1000),"open",now).run();
      if(caseId)await env.DB.prepare("UPDATE moderation_cases SET status='appeal',updated_at=? WHERE id=?").bind(now,caseId).run();
      if(penaltyId)await env.DB.prepare("UPDATE penalties SET appeal_status='open' WHERE id=?").bind(penaltyId).run();
      return json({ok:true,id,status:"open",edition});
    }
    if(p==="/api/appeals"&&req.method==="GET"){
      const me=await auth();if(!me)return json({error:"未登录"},401);
      await ensureModeration(env);const edition=normEdition(me.session_edition||"cn");
      const {results}=await env.DB.prepare("SELECT * FROM appeals WHERE user_id=? AND edition=? ORDER BY created_at DESC LIMIT 100").bind(me.id,edition).all();
      return json({ok:true,edition,items:results});
    }
    const modQueue=p.match(/^\/api\/admin\/(cn|global)\/moderation\/queue$/);
    if(modQueue&&req.method==="GET"){
      const me=await auth();if(!me)return json({error:"未登录"},401);
      const edition=modQueue[1];
      if(!(await hasPerm(env,me,edition,"moderation.write")))return json({error:"无该区域审核权限"},403);
      await ensureModeration(env);
      const status=url.searchParams.get("status")||"";
      const cases=status?(await env.DB.prepare("SELECT * FROM moderation_cases WHERE edition=? AND status=? ORDER BY created_at DESC LIMIT 200").bind(edition,status).all()).results
        :(await env.DB.prepare("SELECT * FROM moderation_cases WHERE edition=? AND status IN ('manual_review','appeal','shadow') ORDER BY created_at DESC LIMIT 200").bind(edition).all()).results;
      const {results:reports}=await env.DB.prepare("SELECT * FROM reports WHERE edition=? AND status='open' ORDER BY created_at DESC LIMIT 200").bind(edition).all();
      const {results:appeals}=await env.DB.prepare("SELECT * FROM appeals WHERE edition=? AND status='open' ORDER BY created_at DESC LIMIT 200").bind(edition).all();
      const {results:pendingPosts}=await env.DB.prepare("SELECT id,author_id,title,text,topic,review_status,visibility,moderation_level,created_at FROM posts WHERE COALESCE(edition,'cn')=? AND review_status='pending' ORDER BY created_at DESC LIMIT 200").bind(edition).all();
      const {results:pendingComments}=await env.DB.prepare("SELECT * FROM comments WHERE edition=? AND review_status='pending' ORDER BY created_at DESC LIMIT 200").bind(edition).all();
      return json({ok:true,edition,cases,reports,appeals,pendingPosts,pendingComments});
    }
    const modCase=p.match(/^\/api\/admin\/(cn|global)\/moderation\/case$/);
    if(modCase&&req.method==="POST"){
      const me=await auth();if(!me)return json({error:"未登录"},401);
      const edition=modCase[1];
      if(!(await hasPerm(env,me,edition,"moderation.write")))return json({error:"无该区域审核权限"},403);
      await ensureModeration(env);
      const c=await env.DB.prepare("SELECT * FROM moderation_cases WHERE id=? AND edition=?").bind(String(body.id||""),edition).first();
      if(!c)return json({error:"案件不存在"},404);
      const action=["approve","reject","manual","fold","limit","restore"].includes(body.action)?body.action:"manual";
      const status={approve:"approved",reject:"rejected",manual:"manual_review",fold:"folded",limit:"limited",restore:"approved"}[action];
      const now=Date.now();
      await env.DB.prepare("UPDATE moderation_cases SET status=?,reviewer_id=?,updated_at=? WHERE id=?").bind(status,me.id,now,c.id).run();
      if(c.target_type==="post"&&c.target_id){
        if(action==="approve"||action==="restore")
          await env.DB.prepare("UPDATE posts SET review_status='approved',banned=0,visibility='public' WHERE id=? AND COALESCE(edition,'cn')=?").bind(c.target_id,edition).run();
        else if(action==="reject")
          await env.DB.prepare("UPDATE posts SET review_status='rejected',banned=1 WHERE id=? AND COALESCE(edition,'cn')=?").bind(c.target_id,edition).run();
        else if(action==="fold"||action==="limit")
          await env.DB.prepare("UPDATE posts SET visibility=? WHERE id=? AND COALESCE(edition,'cn')=?").bind(action==="fold"?"folded":"limited",c.target_id,edition).run();
      }
      if(c.target_type==="comment"&&c.target_id){
        const cs={approve:"approved",restore:"approved",reject:"rejected",fold:"folded",limit:"pending",manual:"pending"}[action];
        await env.DB.prepare("UPDATE comments SET review_status=?,folded=?,updated_at=? WHERE id=? AND edition=?")
          .bind(cs,action==="fold"?1:0,now,c.target_id,edition).run();
      }
      await audit(env,me,edition,"moderation.case."+action,c.target_type,c.target_id,{caseId:c.id});
      return json({ok:true,id:c.id,edition,action,status});
    }
    const modPenalty=p.match(/^\/api\/admin\/(cn|global)\/moderation\/penalty$/);
    if(modPenalty&&req.method==="POST"){
      const me=await auth();if(!me)return json({error:"未登录"},401);
      const edition=modPenalty[1];
      if(!(await hasPerm(env,me,edition,"moderation.write")))return json({error:"无该区域审核权限"},403);
      await ensureModeration(env);const now=Date.now();
      if(body.revoke&&body.id){
        const pen=await env.DB.prepare("SELECT * FROM penalties WHERE id=? AND edition=?").bind(String(body.id),edition).first();
        if(!pen)return json({error:"处罚不存在"},404);
        await env.DB.prepare("UPDATE penalties SET revoked_at=? WHERE id=?").bind(now,pen.id).run();
        if(pen.type==="comment_ban")await env.DB.prepare("UPDATE users SET comment_banned_until=0 WHERE id=?").bind(pen.user_id).run();
        if(pen.type==="publish_ban")await env.DB.prepare("UPDATE users SET publish_banned_until=0 WHERE id=?").bind(pen.user_id).run();
        if(pen.type==="freeze")await env.DB.prepare("UPDATE users SET banned=0 WHERE id=?").bind(pen.user_id).run();
        await audit(env,me,edition,"moderation.penalty.revoke","penalty",pen.id,{});
        return json({ok:true,id:pen.id,revoked:true});
      }
      const target=await env.DB.prepare("SELECT * FROM users WHERE id=? OR email=?").bind(String(body.userId||""),String(body.email||"").toLowerCase()).first();
      if(!target)return json({error:"用户不存在"},404);
      if(isFounder(env,target))return json({error:"不能处罚创始人身份"},403);
      const type=["warning","fold","comment_ban","publish_ban","feature_limit","freeze"].includes(body.type)?body.type:"warning";
      const hours=Math.min(24*365,Math.max(0,Number(body.durationHours)||0));
      const expires=hours?now+hours*36e5:null;
      const id="pen-"+hex(crypto.getRandomValues(new Uint8Array(8)));
      await env.DB.prepare("INSERT INTO penalties(id,user_id,edition,type,reason,basis,case_id,operator_id,starts_at,expires_at,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)")
        .bind(id,target.id,edition,type,String(body.reason||"").slice(0,500),String(body.basis||"").slice(0,1000),
         String(body.caseId||"")||null,me.id,now,expires,now).run();
      if(type==="comment_ban"&&expires)await env.DB.prepare("UPDATE users SET comment_banned_until=MAX(COALESCE(comment_banned_until,0),?) WHERE id=?").bind(expires,target.id).run();
      if(type==="publish_ban"&&expires)await env.DB.prepare("UPDATE users SET publish_banned_until=MAX(COALESCE(publish_banned_until,0),?) WHERE id=?").bind(expires,target.id).run();
      if(type==="freeze")await env.DB.prepare("UPDATE users SET banned=1 WHERE id=?").bind(target.id).run();
      const delta=Number(body.creditDelta)||0;
      if(delta)await env.DB.prepare("UPDATE users SET credit_score=MAX(0,MIN(100,COALESCE(credit_score,100)+?)) WHERE id=?").bind(delta,target.id).run();
      await audit(env,me,edition,"moderation.penalty."+type,"user",target.id,{penaltyId:id,expires});
      return json({ok:true,id,edition,type,userId:target.id,expiresAt:expires});
    }
    const modAppeal=p.match(/^\/api\/admin\/(cn|global)\/moderation\/appeal$/);
    if(modAppeal&&req.method==="POST"){
      const me=await auth();if(!me)return json({error:"未登录"},401);
      const edition=modAppeal[1];
      if(!(await hasPerm(env,me,edition,"appeals.write")))return json({error:"无该区域申诉权限"},403);
      await ensureModeration(env);
      const ap=await env.DB.prepare("SELECT * FROM appeals WHERE id=? AND edition=?").bind(String(body.id||""),edition).first();
      if(!ap)return json({error:"申诉不存在"},404);
      const approve=!!body.approve,now=Date.now(),status=approve?"approved":"rejected";
      await env.DB.prepare("UPDATE appeals SET status=?,reviewer_id=?,decided_at=? WHERE id=?").bind(status,me.id,now,ap.id).run();
      if(ap.case_id)await env.DB.prepare("UPDATE moderation_cases SET status=?,reviewer_id=?,updated_at=? WHERE id=?")
        .bind(approve?"appeal_approved":"appeal_rejected",me.id,now,ap.case_id).run();
      if(approve&&ap.penalty_id){
        const pen=await env.DB.prepare("SELECT * FROM penalties WHERE id=?").bind(ap.penalty_id).first();
        if(pen){await env.DB.prepare("UPDATE penalties SET revoked_at=?,appeal_status='approved' WHERE id=?").bind(now,pen.id).run();
          if(pen.type==="comment_ban")await env.DB.prepare("UPDATE users SET comment_banned_until=0 WHERE id=?").bind(pen.user_id).run();
          if(pen.type==="publish_ban")await env.DB.prepare("UPDATE users SET publish_banned_until=0 WHERE id=?").bind(pen.user_id).run();
          if(pen.type==="freeze")await env.DB.prepare("UPDATE users SET banned=0 WHERE id=?").bind(pen.user_id).run();
          await env.DB.prepare("UPDATE users SET credit_score=MIN(100,COALESCE(credit_score,100)+20) WHERE id=?").bind(pen.user_id).run();}
      }else if(ap.penalty_id)await env.DB.prepare("UPDATE penalties SET appeal_status='rejected' WHERE id=?").bind(ap.penalty_id).run();
      await audit(env,me,edition,"moderation.appeal."+status,"appeal",ap.id,{});
      return json({ok:true,id:ap.id,edition,status});
    }

    if(p==="/api/admin/operators"&&req.method==="POST"){
      const me=await auth(); if(!me)return json({error:"未登录"},401);
      const edition=editionOf(body.edition);
      if(!(await hasPerm(env,me,edition,"operators.write")))return json({error:"无运营人员授权权限"},403);
      await ensureFounderAccess(env);
      const target=await env.DB.prepare("SELECT * FROM users WHERE id=? OR email=?").bind(String(body.userId||""),String(body.email||"").toLowerCase()).first();
      if(!target)return json({error:"目标用户不存在"},404);
      if(isFounder(env,target))return json({error:"创始人身份/授权不可被运营管理员修改"},403);
      const role=String(body.role||"editor").slice(0,40);
      if(role.includes("founder"))return json({error:"创始人角色不可授予"},403);
      if(body.revoke){
        await env.DB.prepare("UPDATE operator_roles SET revoked_at=? WHERE user_id=? AND edition=? AND role=? AND revoked_at IS NULL").bind(Date.now(),target.id,edition,role).run();
      }else{
        await env.DB.prepare("INSERT INTO operator_roles(id,user_id,edition,role,granted_by,granted_at) VALUES(?,?,?,?,?,?) ON CONFLICT(user_id,edition,role) DO UPDATE SET revoked_at=NULL,granted_by=excluded.granted_by,granted_at=excluded.granted_at")
          .bind("g-"+hex(crypto.getRandomValues(new Uint8Array(6))),target.id,edition,role,me.id,Date.now()).run();
      }
      await audit(env,me,edition,body.revoke?"operators.revoke":"operators.grant","user",target.id,{role});
      return json({ok:true,edition,role,userId:target.id});
    }
    if(/^\/api\/admin\/(cn|global)\/official\/action$/.test(p)&&req.method==="POST"){
      const me=await auth(); if(!me)return json({error:"未登录"},401);
      const edition=p.split("/")[3];
      const action=["publish","edit","delete"].includes(body.action)?body.action:"publish";
      const chk=await officialAllowed(env,me,String(body.officialAccountId||""),action);
      if(!chk.ok)return json({error:chk.error},chk.status);
      if(chk.acct.edition!==edition)return json({error:"官号与区域不匹配"},403);
      if(action==="publish"){
        const videoUrl=String(body.videoUrl||"");
        if(videoUrl&&!/^https:\/\//.test(videoUrl))return json({error:"视频地址必须是 https"},400);
        const id=String(body.id||("p-"+hex(crypto.getRandomValues(new Uint8Array(6))))).slice(0,80);
        try{await env.DB.prepare("INSERT INTO posts(id,author_id,title,video_url,cover,topic,review_status,created_at,edition,official_account_id,created_by_operator_id) VALUES(?,?,?,?,?,?,?,?,?,?,?)")
          .bind(id,chk.acct.id,String(body.title||"").slice(0,60),videoUrl||"https://nexora.invalid/text",String(body.cover||""),String(body.topic||"").slice(0,30),"approved",Date.now(),edition,chk.acct.id,me.id).run();}
        catch(e){await env.DB.prepare("INSERT INTO posts(id,author_id,title,video_url,cover,topic,review_status,created_at) VALUES(?,?,?,?,?,?,?,?)")
          .bind(id,chk.acct.id,String(body.title||"").slice(0,60),videoUrl||"https://nexora.invalid/text",String(body.cover||""),String(body.topic||"").slice(0,30),"approved",Date.now()).run();}
        await audit(env,me,edition,"official.publish","post",id,{officialAccountId:chk.acct.id});
        return json({ok:true,id,edition,officialAccountId:chk.acct.id});
      }
      const postId=String(body.postId||"");
      if(action==="edit")
        await env.DB.prepare("UPDATE posts SET title=?,updated_by_operator_id=? WHERE id=? AND official_account_id=?")
          .bind(String(body.title||"").slice(0,60),me.id,postId,chk.acct.id).run();
      else
        await env.DB.prepare("UPDATE posts SET banned=1,review_status='deleted',updated_by_operator_id=? WHERE id=? AND official_account_id=?")
          .bind(me.id,postId,chk.acct.id).run();
      await audit(env,me,edition,"official."+action,"post",postId,{officialAccountId:chk.acct.id});
      return json({ok:true,edition,action,postId});
    }
    if(/^\/api\/admin\/(cn|global)\/(hot|reports|sports-events)$/.test(p)&&req.method==="POST"){
      const me=await auth(); if(!me)return json({error:"未登录"},401);
      const edition=p.split("/")[3],kind=p.split("/")[4];
      const perm=kind==="hot"?"hot.write":kind==="reports"?"reports.write":"sports.write";
      if(!(await hasPerm(env,me,edition,perm)))return json({error:"无该区域权限"},403);
      await ensureFounderAccess(env);
      const id=String(body.id||(kind+"-"+hex(crypto.getRandomValues(new Uint8Array(6))))).slice(0,80);
      if(kind==="hot")
        await env.DB.prepare("INSERT INTO hot_topics(id,edition,keyword,score,rank,region,status,created_by,updated_at) VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET keyword=excluded.keyword,score=excluded.score,rank=excluded.rank,region=excluded.region,updated_at=excluded.updated_at")
          .bind(id,edition,String(body.keyword||"").slice(0,60),Number(body.score)||0,Number(body.rank)||0,String(body.region||"").slice(0,40),"active",me.id,Date.now()).run();
      else if(kind==="reports")
        await env.DB.prepare("UPDATE reports SET status=?,reviewer_id=?,resolution=?,updated_at=? WHERE id=? AND edition=?")
          .bind(String(body.status||"resolved").slice(0,20),me.id,String(body.resolution||"").slice(0,300),Date.now(),id,edition).run();
      else
        await env.DB.prepare("INSERT INTO sports_events(id,edition,league,home_team,away_team,home_score,away_score,status,starts_at,source,created_by,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET home_score=excluded.home_score,away_score=excluded.away_score,status=excluded.status,updated_at=excluded.updated_at")
          .bind(id,edition,String(body.league||"").slice(0,40),String(body.homeTeam||"").slice(0,40),String(body.awayTeam||"").slice(0,40),
            body.homeScore==null?null:Number(body.homeScore),body.awayScore==null?null:Number(body.awayScore),
            String(body.status||"scheduled").slice(0,20),Number(body.startsAt)||0,String(body.source||"").slice(0,40),me.id,Date.now()).run();
      await audit(env,me,edition,"admin."+kind,kind,id,{});
      return json({ok:true,edition,kind,id});
    }



    /* ---- CN info sources: China edition only, existing hot list untouched ---- */
    if(p.startsWith("/api/cn/info")||p.startsWith("/api/admin/cn/info-sources")){
      await ensureInfoSources(env);
      if(p==="/api/cn/info"&&req.method==="GET"){
        const cat=url.searchParams.get("category")||"";
        const {results}=await env.DB.prepare(
          "SELECT i.*,COUNT(s.id) AS source_rows FROM info_items i LEFT JOIN info_item_sources s ON s.item_id=i.id WHERE i.edition='cn' AND i.status='published'"+(cat?" AND i.category=?":"")+" GROUP BY i.id ORDER BY COALESCE(i.published_at,i.fetched_at) DESC LIMIT 50")
          .bind(...(cat?[cat]:[])).all();
        const items=[];
        for(const i of results||[]){
          const {results:srcs}=await env.DB.prepare("SELECT source_name,original_url,published_at,fetched_at,license_status FROM info_item_sources WHERE item_id=?").bind(i.id).all();
          items.push({id:i.id,title:i.title,summary:i.summary,category:i.category,region:i.region,
            publishedAt:i.published_at,fetchedAt:i.fetched_at,sourceCount:i.source_count,sources:srcs});
        }
        return json({ok:true,edition:"cn",categories:INFO_CATEGORIES,items});
      }
      if(p==="/api/cn/info/hot"&&req.method==="GET"){
        const {results}=await env.DB.prepare("SELECT * FROM info_items WHERE edition='cn' AND status='published' AND COALESCE(published_at,fetched_at)>? ORDER BY fetched_at DESC LIMIT 200")
          .bind(Date.now()-7*864e5).all();
        const scored=[];
        for(const i of results||[]){
          const c=await env.DB.prepare("SELECT COUNT(*) n FROM info_internal_signals WHERE item_id=?").bind(i.id).first();
          scored.push({id:i.id,title:i.title,category:i.category,publishedAt:i.published_at,
            sourceCount:i.source_count,...infoScores(i,c?c.n:0),
            note:"externalScore=外部来源热度;internalScore=奈索拉真实互动,分开统计"});
        }
        scored.sort((a,b)=>b.totalScore-a.totalScore);
        return json({ok:true,edition:"cn",items:scored.slice(0,50),
          externalHot:[...scored].sort((a,b)=>b.externalScore-a.externalScore).slice(0,20),
          internalHot:[...scored].sort((a,b)=>b.internalScore-a.internalScore).slice(0,20)});
      }
      const interact=p.match(/^\/api\/cn\/info\/([\w-]+)\/interact$/);
      if(interact&&req.method==="POST"){
        const me=await auth();if(!me)return json({error:"未登录"},401);
        const kind=["view","like","comment","share","collect"].includes(body.kind)?body.kind:"view";
        await env.DB.prepare("INSERT INTO info_internal_signals(id,item_id,user_id,kind,created_at) VALUES(?,?,?,?,?) ON CONFLICT(item_id,user_id,kind) DO NOTHING")
          .bind("iis-"+hex(crypto.getRandomValues(new Uint8Array(6))),interact[1],me.id,kind,Date.now()).run();
        return json({ok:true,kind});
      }
      /* admin */
      const me=await auth();if(!me)return json({error:"未登录"},401);
      if(!(await hasPerm(env,me,"cn","info.write")))return json({error:"无中国版信息源权限"},403);
      if(p==="/api/admin/cn/info-sources"&&req.method==="GET"){
        const {results}=await env.DB.prepare("SELECT * FROM info_sources WHERE edition='cn' ORDER BY name").all();
        const {results:logs}=await env.DB.prepare("SELECT * FROM info_fetch_logs ORDER BY started_at DESC LIMIT 50").all();
        return json({ok:true,sources:results,logs,categories:INFO_CATEGORIES});
      }
      if(p==="/api/admin/cn/info-sources"&&req.method==="POST"){
        const id=String(body.id||("src-"+hex(crypto.getRandomValues(new Uint8Array(4))))).slice(0,60);
        const urlv=String(body.url||"").slice(0,600);
        if(urlv&&!/^https:\/\//.test(urlv))return json({error:"信息源地址必须是 https 官方 RSS/API"},400);
        await env.DB.prepare("INSERT INTO info_sources(id,edition,name,kind,url,category,license_status,license_note,enabled,fetch_interval_min,created_at,updated_at) VALUES(?,'cn',?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,kind=excluded.kind,url=excluded.url,category=excluded.category,license_status=excluded.license_status,license_note=excluded.license_note,enabled=excluded.enabled,fetch_interval_min=excluded.fetch_interval_min,updated_at=excluded.updated_at")
          .bind(id,String(body.name||id).slice(0,80),String(body.kind||"rss").slice(0,30),urlv,
            INFO_CATEGORIES.includes(body.category)?body.category:"国内新闻",
            String(body.licenseStatus||"pending_verification").slice(0,40),
            String(body.licenseNote||"").slice(0,300),body.enabled?1:0,
            Math.min(1440,Math.max(5,Number(body.fetchIntervalMin)||15)),Date.now(),Date.now()).run();
        await audit(env,me,"cn","info_source.write","info_source",id,{enabled:!!body.enabled,licenseStatus:body.licenseStatus});
        return json({ok:true,id});
      }
      const act=p.match(/^\/api\/admin\/cn\/info-sources\/([\w-]+)\/(test|fetch)$/);
      if(act&&req.method==="POST"){
        const src=await env.DB.prepare("SELECT * FROM info_sources WHERE id=? AND edition='cn'").bind(act[1]).first();
        if(!src)return json({error:"信息源不存在"},404);
        if(act[2]==="fetch"&&!src.enabled)return json({error:"信息源未启用"},409);
        const log=await fetchInfoSource(env,src,{ingest:act[2]==="fetch"});
        await audit(env,me,"cn","info_source."+act[2],"info_source",src.id,log);
        return json({ok:!!log.ok,sourceId:src.id,...log,
          publishable:["authorized","rss_public"].includes(src.license_status)},log.ok?200:502);
      }
      return json({error:"not found"},404);
    }

    if (p.startsWith("/media/")) {
      /* A10-07 媒体代理:大陆直连GitHub/gh镜像不稳,经自有服务器流式转发
         只允许本仓release资产,透传Range支持拖动/分段缓冲,边缘缓存 */
      const tail = p.slice(7);
      if (!/^(media-v\d+|v[\w.-]+)\/[\w.-]+$/.test(tail))
        return json({ error: "bad media path" }, 400);
      const direct = "https://github.com/panpan88565-crypto/nexora-china-app/releases/download/" + tail;
      const headers = { "accept-encoding": "identity" };
      const range = req.headers.get("range");
      if (range) headers.range = range;
      /* A10-11:旧代理复制content-length且cacheEverything缓存Range分片,
         实测清单/视频均IncompleteRead截断=黑屏。改:gh-proxy上游优先,
         Range请求不进边缘缓存,响应头白名单(不透传length/encoding)。 */
      let r = null;
      for (const up of ["https://gh-proxy.org/" + direct, direct]) {
        try { r = await fetch(up, { headers, redirect: "follow",
          cf: range ? { cacheTtl: 0 } : { cacheEverything: true, cacheTtl: 86400 } });
          if (r.ok || r.status === 206) break; } catch (e) { r = null; }
      }
      if (!r) return json({ error: "upstream unavailable" }, 502);
      const h = new Headers();
      h.set("access-control-allow-origin", "*");
      h.set("access-control-expose-headers", "content-length,content-range,accept-ranges");
      h.set("accept-ranges", "bytes");
      h.set("cache-control", range ? "no-store" : "public, max-age=86400");
      for (const k of ["content-length", "content-range", "etag", "last-modified"])
        if (r.headers.get(k)) h.set(k, r.headers.get(k));
      h.set("content-type", tail.endsWith(".mp4") ? "video/mp4"
        : tail.endsWith(".json") ? "application/json"
        : tail.endsWith(".jpg") ? "image/jpeg" : "application/octet-stream");
      return new Response(req.method === "HEAD" ? null : r.body,
        { status: r.status, headers: h });
    }
    if (p === "/api/health") {
      const c = await env.DB.prepare("SELECT (SELECT COUNT(*) FROM users) u,(SELECT COUNT(*) FROM posts) v").first();
      return json({ ok: true, app: "nexora-free-server", users: c.u, posts: c.v,
        maintenance:{cn:await getMaintenance(env,"cn"),global:await getMaintenance(env,"global")} });
    }
    if (p === "/api/register" && req.method === "POST") {
      const email = String(body.email || "").trim().toLowerCase();
      const cred=await resolveCredentialEdition(email);
      if(cred.error)return cred.error;
      const edition=cred.edition;
      const maint=await getMaintenance(env,edition);
      if(maint.enforce&&email!==founderEmail(env)&&email!==opsEmail(env))return maintenanceReject(maint);
      const pw = String(body.password || "");
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || pw.length < 6)
        return json({ error: "邮箱格式不对或密码少于6位" }, 400);
      if (await env.DB.prepare("SELECT id FROM users WHERE email=?").bind(email).first())
        return json({ error: "该邮箱已注册，请直接登录" }, 409);
      const nameMod=await moderateText(env,null,edition,String(body.name||""),"profile",email);
      if(nameMod.blocked)return modBlockedJson(nameMod);
      const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
      const id = "u-" + hex(crypto.getRandomValues(new Uint8Array(6)));
      const username = "user" + hex(crypto.getRandomValues(new Uint8Array(4)));
      await env.DB.prepare(
        "INSERT INTO users(id,email,name,username,public_id,pw_salt,pw_hash,created_at) VALUES(?,?,?,?,?,?,?,?)")
        .bind(id, email, String(body.name || "奈索拉用户").slice(0, 30), username,
          String(Date.now()).slice(-8), salt, await hashPw(pw, salt), Date.now()).run();
      await env.DB.prepare("UPDATE users SET invite_code=? WHERE id=?").bind(username, id).run();
      // 邀请奖励预留：邀请就送积分100，防自邀（同账号/同设备不发，同一被邀请人只发一次）
      const invCode = String(body.inviteCode || body.inviter || "").trim();
      const devNow = String(body.deviceId || "").slice(0, 80);
      if (invCode) {
        const inviter = await env.DB.prepare(
          "SELECT * FROM users WHERE id<>? AND (invite_code=? OR username=? OR public_id=?)")
          .bind(id, invCode, invCode, invCode).first();
        if (inviter && inviter.email !== email && devNow && inviter.last_device_id !== devNow) {
          const dup = await env.DB.prepare(
            "SELECT id FROM invite_rewards WHERE invitee_id=? OR (inviter_id=? AND device_id=?)")
            .bind(id, inviter.id, devNow).first();
          if (!dup) {
            await env.DB.prepare("UPDATE users SET points=points+100, invited_count=invited_count+1 WHERE id=?").bind(inviter.id).run();
            await env.DB.prepare("UPDATE users SET invited_by=? WHERE id=?").bind(inviter.id, id).run();
            await env.DB.prepare(
              "INSERT INTO invite_rewards(inviter_id,invitee_id,device_id,points,created_at) VALUES(?,?,?,?,?)")
              .bind(inviter.id, id, devNow, 100, Date.now()).run();
          }
        }
      }
      if (devNow) await env.DB.prepare("UPDATE users SET last_device_id=? WHERE id=?").bind(devNow, id).run();
      await touchRecentIpRegion(env,req,edition,id);
      const u = await env.DB.prepare("SELECT * FROM users WHERE id=?").bind(id).first();
      return json({ ...(await issueAuth(id,edition)), user: await pubWithAccess(env,u,edition) });
    }
    if (p === "/api/login" && req.method === "POST") {
      const email = String(body.email || "").trim().toLowerCase();
      const cred=await resolveCredentialEdition(email);
      if(cred.error)return cred.error;
      const edition=cred.edition;
      const u = await env.DB.prepare("SELECT * FROM users WHERE email=?").bind(email).first();
      if (!u || (await hashPw(String(body.password || ""), u.pw_salt)) !== u.pw_hash)
        return json({ error: "邮箱或密码不对" }, 401);
      if (u.banned) return json({ error: "账号已被限制" }, 403);
      const maint=await getMaintenance(env,edition);
      if(maint.enforce&&!(await isMaintenancePrivileged(env,u,edition)))return maintenanceReject(maint);
      await touchRecentIpRegion(env,req,edition,u.id);
      const u2=await env.DB.prepare("SELECT * FROM users WHERE id=?").bind(u.id).first();
      return json({ ...(await issueAuth(u.id,edition)), user: await pubWithAccess(env,u2||u,edition) });
    }

    if (p === "/api/account/login-sync" && req.method === "POST") {
      const email = String(body.email || "").trim().toLowerCase();
      const cred=await resolveCredentialEdition(email);
      if(cred.error)return cred.error;
      const edition=cred.edition;
      const pw = String(body.password || "");
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || pw.length < 6)
        return json({ error: "邮箱格式不对或密码少于6位" }, 400);
      let u = await env.DB.prepare("SELECT * FROM users WHERE email=?").bind(email).first();
      if (!u) { /* 首次登录即在服务器建号,之后卸载/退登都不丢 */
        const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
        const id = "u-" + hex(crypto.getRandomValues(new Uint8Array(6)));
        const username = "user" + hex(crypto.getRandomValues(new Uint8Array(4)));
        await env.DB.prepare("INSERT INTO users(id,email,name,username,public_id,pw_salt,pw_hash,created_at,invite_code) VALUES(?,?,?,?,?,?,?,?,?)")
          .bind(id, email, "奈索拉用户", username, String(Date.now()).slice(-8), salt,
            await hashPw(pw, salt), Date.now(), username).run();
        u = await env.DB.prepare("SELECT * FROM users WHERE id=?").bind(id).first();
      } else if ((await hashPw(pw, u.pw_salt)) !== u.pw_hash)
        return json({ error: "邮箱或密码不对" }, 401);
      const maint=await getMaintenance(env,edition);
      if(maint.enforce&&!(await isMaintenancePrivileged(env,u,edition)))return maintenanceReject(maint);
      await touchRecentIpRegion(env,req,edition,u.id);
      u=await env.DB.prepare("SELECT * FROM users WHERE id=?").bind(u.id).first()||u;
      let archive = await loadArchive(env, u.id);
      if (body.archive) archive = await saveArchive(env, u.id, cleanArchive(body.archive, email));
      if (!archive) archive = cleanArchive({ name: u.name, username: u.username,
        publicId: u.public_id, avatar: u.avatar, bio: u.bio, points: u.points }, email);
      archive=await archiveForEdition(env,archive,edition,u);
      return json({ ...(await issueAuth(u.id,edition)), user: await pubWithAccess(env,u,edition), archive });
    }
    if (p === "/api/account/archive" && req.method === "POST") {
      const me = await auth(); if (!me) return json({ error: "未登录" }, 401);
      const edition=normEdition(me.session_edition||explicitEdition||"cn");
      const archive = await saveArchive(env, me.id, cleanArchive(body.archive, me.email));
      return json({ ok: true, archive: await archiveForEdition(env,archive,edition,me), at: archive.at });
    }
    if (p === "/api/account/archive" && req.method === "GET") {
      const me = await auth(); if (!me) return json({ error: "未登录" }, 401);
      const edition=normEdition(me.session_edition||explicitEdition||"cn");
      return json({ ok: true, archive: await archiveForEdition(env,await loadArchive(env, me.id),edition,me) });
    }
    if (p === "/api/account/logout" && req.method === "POST") {
      await ensureFounderAccess(env);
      const t = bearerToken();
      if (t) await env.DB.prepare("UPDATE sessions SET revoked_at=? WHERE token_hash=? AND revoked_at IS NULL")
        .bind(Date.now(),await sha256(t)).run();
      if (body.refreshToken) await env.DB.prepare("UPDATE refresh_tokens SET revoked_at=? WHERE token_hash=? AND revoked_at IS NULL")
        .bind(Date.now(),await sha256(String(body.refreshToken))).run();
      return json({ ok: true });
    }
    if (p === "/api/me") {
      const me = await auth();
      if(!me)return json({ error: "未登录" }, 401);
      const edition=normEdition(me.session_edition||explicitEdition||"cn");
      return json({ user: await pubWithAccess(env,me,edition) });
    }
    // Rotation manifest: only approved, non-banned videos (违规禁止发)
    if (p === "/api/rotation") {
      let results;
      try { ({ results } = await env.DB.prepare(
        "SELECT * FROM posts WHERE review_status='approved' AND banned=0 AND COALESCE(visibility,'public')='public' ORDER BY created_at DESC LIMIT 500").all()); }
      catch (e) { ({ results } = await env.DB.prepare(
        "SELECT id,title,video_url,cover,author_id,topic,review_status,created_at FROM posts WHERE review_status='approved' AND banned=0 ORDER BY created_at DESC LIMIT 500").all()); }
      await settleTraffic(env, results);
      const rotMe=await auth();
      const rotEdition=rotMe&&rotMe.session_edition?normEdition(rotMe.session_edition)
        :(explicitEdition?normEdition(explicitEdition):null);
      const rotShowLoc=rotEdition==="cn"&&await ipLocationEnabledFor(env,"cn",rotMe?rotMe.id:null);
      return json({ items: results.map(x => ({ id: x.id, type: x.type || "video", title: x.title,
        text: x.text || "", images: JSON.parse(x.images_json || "[]"), videoUrl: x.video_url,
        cover: x.cover, authorId: x.author_id, topic: x.topic, reviewStatus: x.review_status,
        views: x.views || 0, likes: x.likes || 0, collects: x.collects || 0,
        comments: x.comments_count || 0, followsGained: x.follows_gained || 0, realAuthor: true,
        ...(rotShowLoc?{ipRegionSnapshot:x.ip_region_snapshot||null}:{}) })) });
    }
    if (p === "/api/posts" && req.method === "GET") {
      await ensureFounderAccess(env);
      const me=await auth();
      const edition = me&&me.session_edition?normEdition(me.session_edition)
        :(explicitEdition?normEdition(explicitEdition):"cn");
      const showLoc=edition==="cn"&&(!!(me&&me.session_edition)||!!explicitEdition)
        &&await ipLocationEnabledFor(env,"cn",me?me.id:null);
      let results;
      try { ({ results } = await env.DB.prepare(
        "SELECT * FROM posts WHERE review_status='approved' AND banned=0 AND COALESCE(visibility,'public')='public' AND COALESCE(edition,'cn')=? ORDER BY created_at DESC LIMIT 200")
        .bind(edition).all()); }
      catch (e) { ({ results } = await env.DB.prepare(
        "SELECT * FROM posts WHERE review_status='approved' AND banned=0 ORDER BY created_at DESC LIMIT 200").all()); }
      return json({ items: results.map(x => ({ id: x.id, type: x.type || "video",
        title: x.title, text: x.text || "", videoUrl: x.video_url, cover: x.cover,
        images: JSON.parse(x.images_json || "[]"), authorId: x.author_id,
        topic: x.topic, reviewStatus: x.review_status, edition: x.edition || "cn",
        views: x.views || 0, likes: x.likes || 0, createdAt: x.created_at,
        ...(showLoc?{ipRegionSnapshot:x.ip_region_snapshot||null}:{}) })) });
    }
    if (p === "/api/posts" && req.method === "POST") {
      const me = await auth();
      if (!me) return json({ error: "未登录" }, 401);
      if (me.banned) return json({ error: "账号已被限制，不能发布" }, 403);
      await ensureModeration(env);
      const pubBan=await env.DB.prepare("SELECT publish_banned_until FROM users WHERE id=?").bind(me.id).first();
      if(pubBan&&pubBan.publish_banned_until>Date.now())
        return json({error:"发布功能暂时受限",code:"PUBLISH_BANNED",until:pubBan.publish_banned_until},403);
      const videoUrl = String(body.videoUrl || "");
      const type = ["text","image","video","article"].includes(body.type) ? body.type
        : (videoUrl ? "video" : "image");
      const images = (Array.isArray(body.images) ? body.images : [])
        .map(x => String(x || "")).filter(x => /^https:\/\//.test(x)).slice(0, 9);
      const text = String(body.text || "").slice(0, 5000);
      if (type === "video" && !/^https:\/\//.test(videoUrl))
        return json({ error: "视频地址必须是 https" }, 400);
      if (type === "image" && !images.length && !text)
        return json({ error: "图文需要 https 图片地址或文字" }, 400);
      if (type !== "video" && type !== "image" && !text && !body.title)
        return json({ error: "内容不能为空" }, 400);
      const id = "p-" + hex(crypto.getRandomValues(new Uint8Array(6)));
      const edition=normEdition(me.session_edition||body.edition||explicitEdition||"cn");
      {const {cfg,active}=await editionRoutingActive(env,me.id);
       const exit=exitEdition(req);
       if(active&&cfg.strict_publish&&exit&&exit!==edition)
         return editionExitMismatch(edition,exit);}
      const locEnabled=await ipLocationEnabledFor(env,edition,me.id);
      const ipSnapshot=locEnabled?resolveIpRegion(req):null;
      const mod=await moderateText(env,me,edition,[body.title,text,body.topic].join(" "),"post",id);
      if(mod.blocked)return modBlockedJson(mod);
      const status = mod.limited ? "pending" :
        ((await hasPerm(env,me,edition,"content.publish")) ? "approved" : "pending");
      const visibility=mod.limited?"limited":"public";
      const now = Date.now(), t = trafficPlan(now);
      await ensureFounderAccess(env); /* 幂等补 type/text/images_json/edition 列 */
      const cover = String(body.cover || images[0] || "");
      try { await env.DB.prepare(
        "INSERT INTO posts(id,author_id,title,video_url,cover,topic,review_status,created_at,views,target_views,target_likes,target_collects,target_comments,target_follows,traffic_started_at,traffic_tau_h,type,text,images_json,edition,ip_region_snapshot,ip_region_at,moderation_level,visibility) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)")
        .bind(id, me.id, String(body.title || "").slice(0, 60), videoUrl,
          cover, String(body.topic || "").slice(0, 30), status, now,
          3 + Math.floor(Math.random() * 18), t.target_views, t.target_likes, t.target_collects,
          t.target_comments, t.target_follows, now, t.traffic_tau_h,
          type, text, JSON.stringify(images), edition, ipSnapshot, ipSnapshot?now:null, mod.scan.level, visibility).run();
        if(ipSnapshot)await touchRecentIpRegion(env,req,edition,me.id); }
      catch (e) { await env.DB.prepare(
        "INSERT INTO posts(id,author_id,title,video_url,cover,topic,review_status,created_at) VALUES(?,?,?,?,?,?,?,?)")
        .bind(id, me.id, String(body.title || "").slice(0, 60), videoUrl,
          cover, String(body.topic || "").slice(0, 30), status, now).run(); }
      return json({ ok: true, id, type, reviewStatus: status, visibility,
        moderation:{verdict:mod.scan.verdict,level:mod.scan.level,shadow:mod.shadow,caseId:mod.caseId},
        traffic: "真实用户推流已开启",
        ...(edition==="cn"&&locEnabled?{ipRegionSnapshot:ipSnapshot}:{}) });
    }
    if (p === "/api/posts/stats") {
      const id = url.searchParams.get("id") || "";
      const row = await env.DB.prepare("SELECT * FROM posts WHERE id=?").bind(id).first();
      if (!row) return json({ error: "作品不存在" }, 404);
      await settleTraffic(env, [row]);
      return json({ id: row.id, views: row.views || 0, likes: row.likes || 0,
        collects: row.collects || 0, comments: row.comments_count || 0,
        followsGained: row.follows_gained || 0, reviewStatus: row.review_status }); }
    if (p === "/api/admin/review" && req.method === "POST") {
      const me = await auth(); if(!me)return json({error:"未登录"},401);
      await ensureFounderAccess(env);
      const post=await env.DB.prepare("SELECT * FROM posts WHERE id=?").bind(String(body.id||"")).first();
      const edition=normEdition(body.edition||(post&&post.edition)||"cn");
      if(!(await hasPerm(env,me,edition,"review.write")))return json({error:"无该区域审核权限"},403);
      const status = body.approve ? "approved" : "rejected";
      await env.DB.prepare("UPDATE posts SET review_status=?,banned=? WHERE id=?")
        .bind(status, body.approve ? 0 : 1, String(body.id || "")).run();
      await audit(env,me,edition,"review."+status,"post",String(body.id||""),{});
      return json({ ok: true, reviewStatus: status, edition });
    }

    /* 维护公告/长维护踢人 + 奈索拉体育信息源(A10-06):运营(管理员)经服务器发布,
       客户端30秒轮询 /api/maintenance;temporary=不停机只公告,long/full=全员踢出拦截。
       体育条目由运营抓取懂球帝/雷速/直播吧/虎扑后入库,客户端10分钟拉取。 */
    if (p === "/api/maintenance" || p === "/api/sports") {
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS kv(k TEXT PRIMARY KEY,v TEXT)").run();
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS sports_posts(id TEXT PRIMARY KEY,source TEXT,title TEXT,text TEXT,images TEXT,at INTEGER)").run();
      await ensureFounderAccess(env);
      const edition=editionOf(body.edition);
      if (req.method === "GET" && p === "/api/maintenance") {
        return json(await getMaintenance(env,edition,true));
      }
      if (req.method === "GET" && p === "/api/sports") {
        let results;
        try{({results}=await env.DB.prepare("SELECT * FROM sports_posts WHERE COALESCE(edition,'cn')=? ORDER BY at DESC LIMIT 50").bind(edition).all());}
        catch(e){({results}=await env.DB.prepare("SELECT * FROM sports_posts ORDER BY at DESC LIMIT 50").all());}
        return json({ edition, items: results.map(x => ({ id: x.id, source: x.source, title: x.title,
          text: x.text, images: JSON.parse(x.images || "[]"), at: x.at })) });
      }
      const me = await auth(); if(!me)return json({error:"未登录"},401);
      const needPerm=p==="/api/maintenance"?"maintenance.write":"sports.write";
      if(!(await hasPerm(env,me,edition,needPerm)))return json({error:"无该区域权限"},403);
      if (p === "/api/maintenance") {
        const data=await setMaintenance(env,me,edition,body);
        return json({ ok: true, maintenance: data });
      }
      const id = String(body.id || ("s" + Date.now()));
      try{await env.DB.prepare("INSERT INTO sports_posts(id,source,title,text,images,at,edition,official_account_id,created_by_operator_id) VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET source=excluded.source,title=excluded.title,text=excluded.text,images=excluded.images,at=excluded.at,edition=excluded.edition")
        .bind(id, String(body.source || "").slice(0,20), String(body.title || "").slice(0,60),
          String(body.text || "").slice(0,1000), JSON.stringify((body.images || []).slice(0,2)),
          Number(body.at) || Date.now(),edition,edition==="cn"?"bot-tiyu":"bot-sports",me.id).run();}
      catch(e){await env.DB.prepare("INSERT INTO sports_posts(id,source,title,text,images,at) VALUES(?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET source=excluded.source,title=excluded.title,text=excluded.text,images=excluded.images,at=excluded.at")
        .bind(id, String(body.source || "").slice(0,20), String(body.title || "").slice(0,60),
          String(body.text || "").slice(0,1000), JSON.stringify((body.images || []).slice(0,2)),
          Number(body.at) || Date.now()).run();}
      await audit(env,me,edition,"sports.write","sports_post",id,{});
      return json({ ok: true, id, edition });
    }


    /* Per-user 100 batch: session edition only, cn/global isolated. */
    if(p.startsWith("/api/feed/")||p==="/api/admin/feed-batch-config"){
      await ensureFeedBatch(env);
      const me=await auth();if(!me)return json({error:"未登录"},401);
      const edition=normEdition(me.session_edition||explicitEdition||"cn");
      if(p==="/api/admin/feed-batch-config"&&req.method==="POST"){
        if(!(await hasPerm(env,me,"cn","content.publish"))&&!isOpsController(env,me))
          return json({error:"无配置权限"},403);
        const cur=await feedBatchConfig(env);
        const next={...cur,...(body.config||body)};
        await env.DB.prepare("INSERT INTO kv(k,v) VALUES('config:feed_batch',?) ON CONFLICT(k) DO UPDATE SET v=excluded.v")
          .bind(JSON.stringify(next)).run();
        await audit(env,me,edition,"feed_batch.config","config","feed_batch",next);
        return json({ok:true,config:next});
      }
      const {cfg,active}=await feedBatchActive(env,me.id,edition);
      if(!active)return json({error:"feed batch disabled",code:"FEED_BATCH_DISABLED",shadow:!!cfg.shadow},409);
      if(p==="/api/feed/batch"&&req.method==="GET"){
        const cur=await feedEnsureCurrent(env,me.id,edition,cfg);
        return json(await feedBatchPayload(env,cur,cfg));
      }
      if(p==="/api/feed/batch/next"&&req.method==="GET"){
        const cur=await feedEnsureCurrent(env,me.id,edition,cfg);
        const cursor=await env.DB.prepare("SELECT current_index FROM user_feed_cursor WHERE user_id=? AND edition=?")
          .bind(me.id,edition).first();
        const idx=cursor?cursor.current_index||0:0;
        if(idx<(Number(cfg.prefetch_at)||80))
          return json({ok:true,ready:false,index:idx,prefetchAt:Number(cfg.prefetch_at)||80,shadow:!!cfg.shadow});
        const nxt=await feedEnsureNext(env,me.id,edition,cfg,cur);
        return json({...(await feedBatchPayload(env,nxt,cfg)),ready:true});
      }
      if(p==="/api/feed/batch/advance"&&req.method==="POST"){
        const cur=await feedEnsureCurrent(env,me.id,edition,cfg);
        let nxt=await feedBatchRow(env,me.id,edition,"next");
        await env.DB.prepare("UPDATE user_batches SET status='done',completed_at=? WHERE id=?")
          .bind(Date.now(),cur.id).run();
        if(!nxt)nxt=await feedCreateBatch(env,me.id,edition,cfg,"next",JSON.parse(cur.ids_json||"[]"));
        await env.DB.prepare("UPDATE user_batches SET status='active' WHERE id=?").bind(nxt.id).run();
        nxt.status="active";
        await env.DB.prepare("INSERT INTO user_feed_cursor(user_id,edition,current_batch_id,current_index,last_video_id,updated_at) VALUES(?,?,?,0,NULL,?) ON CONFLICT(user_id,edition) DO UPDATE SET current_batch_id=excluded.current_batch_id,current_index=0,last_video_id=NULL,updated_at=excluded.updated_at")
          .bind(me.id,edition,nxt.id,Date.now()).run();
        return json(await feedBatchPayload(env,nxt,cfg));
      }
      if(p==="/api/feed/progress"&&req.method==="POST"){
        const cur=await feedEnsureCurrent(env,me.id,edition,cfg);
        const ids=JSON.parse(cur.ids_json||"[]");
        const events=Array.isArray(body.events)?body.events:[body];
        const rank={assigned:0,loaded:1,played:2,skipped:2,finished:3};
        let maxIndex=null,lastVideoId=null;
        for(const ev of events.slice(0,200)){
          const vid=String(ev.videoId||ev.id||"");if(!vid)continue;
          const st=["loaded","played","finished","skipped"].includes(ev.status)?ev.status:null;
          if(!st)continue;
          const pos=Number.isInteger(ev.position)?ev.position:ids.indexOf(vid);
          const old=await env.DB.prepare("SELECT status,watch_ms FROM user_video_state WHERE user_id=? AND edition=? AND video_id=?")
            .bind(me.id,edition,vid).first();
          const keep=old&&(rank[old.status]||0)>(rank[st]||0)?old.status:st;
          await env.DB.prepare("INSERT INTO user_video_state(user_id,edition,video_id,status,position_in_batch,watch_ms,last_at) VALUES(?,?,?,?,?,?,?) ON CONFLICT(user_id,edition,video_id) DO UPDATE SET status=excluded.status,position_in_batch=excluded.position_in_batch,watch_ms=MAX(COALESCE(user_video_state.watch_ms,0),excluded.watch_ms),last_at=excluded.last_at")
            .bind(me.id,edition,vid,keep,pos>=0?pos:null,Math.max(0,Number(ev.watchMs)||0),Date.now()).run();
          if(pos>=0&&(maxIndex===null||pos>maxIndex)){maxIndex=pos;lastVideoId=vid;}
        }
        const idx=Number.isInteger(body.index)?body.index:maxIndex;
        if(idx!==null&&idx!==undefined)
          await env.DB.prepare("INSERT INTO user_feed_cursor(user_id,edition,current_batch_id,current_index,last_video_id,updated_at) VALUES(?,?,?,?,?,?) ON CONFLICT(user_id,edition) DO UPDATE SET current_batch_id=excluded.current_batch_id,current_index=excluded.current_index,last_video_id=COALESCE(excluded.last_video_id,user_feed_cursor.last_video_id),updated_at=excluded.updated_at")
            .bind(me.id,edition,cur.id,Math.max(0,idx),lastVideoId,Date.now()).run();
        let nextReady=false;
        if(idx!==null&&idx!==undefined&&idx>=(Number(cfg.prefetch_at)||80)){
          await feedEnsureNext(env,me.id,edition,cfg,cur);nextReady=true;}
        const payload=await feedBatchPayload(env,cur,cfg);
        return json({ok:true,index:idx,nextReady,revokedIds:payload.revokedIds,shadow:!!cfg.shadow});
      }
      return json({error:"not found"},404);
    }

    /* A10-12 流动视频仓:上传先入库(library)->随机迁移100条一批(flow_batches)
       ->刷完删旧批库存记录->下一批100。删的只是批次库存,library源视频永不删。
       视频字节仍在对象存储/GitHub仓,服务器只存地址(免费层无大文件存储)。 */
    if (p.startsWith("/api/library/") || p.startsWith("/api/flow/")) {
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS flow_library(id TEXT PRIMARY KEY,title TEXT,video_url TEXT,cover TEXT,topic TEXT,author_id TEXT,review_status TEXT,banned INTEGER DEFAULT 0,age_gate INTEGER DEFAULT 0,source TEXT,at INTEGER)").run();
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS flow_batches(id TEXT PRIMARY KEY,batch_no INTEGER,ids TEXT,created_at INTEGER)").run();
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS kv(k TEXT PRIMARY KEY,v TEXT)").run();
      const libItem = x => ({ id: x.id, title: x.title, videoUrl: x.video_url,
        coverUrl: x.cover || "", topic: x.topic || "日常", authorId: x.author_id || "",
        reviewStatus: x.review_status, ageGate: !!x.age_gate, searchOnly: !!x.age_gate });
      if (p === "/api/library/upload" && req.method === "POST") {
        const me = await auth();
        if (!me) return json({ error: "未登录" }, 401);
        if (me.banned) return json({ error: "账号已被限制" }, 403);
        const videoUrl = String(body.videoUrl || "");
        if (!/^https:\/\//.test(videoUrl))
          return json({ error: "视频需先上传服务器(https地址)再入库" }, 400);
        const id = String(body.id || ("lib-" + hex(crypto.getRandomValues(new Uint8Array(6))))).slice(0, 80);
        const edition=normEdition(me.session_edition||body.edition||"cn");
        const libMod=await moderateText(env,me,edition,[body.title,body.topic].join(" "),"flow_library",id);
        if(libMod.blocked)return modBlockedJson(libMod);
        const status = libMod.limited ? "pending" :
          ((await hasPerm(env,me,edition,"content.publish")) ? "approved" : "pending"); /* 过审才进流动批 */
        await ensureFeedBatch(env);
        const contentHash=String(body.contentHash||await sha256(videoUrl)).slice(0,128);
        const dup=await env.DB.prepare("SELECT id FROM flow_library WHERE COALESCE(edition,'cn')=? AND content_hash=? AND id<>? ORDER BY at ASC LIMIT 1")
          .bind(edition,contentHash,id).first();
        await env.DB.prepare("INSERT INTO flow_library(id,title,video_url,cover,topic,author_id,review_status,age_gate,source,at,edition,content_hash,hash_source,bytes,duration_ms,width,height,codec,container,probe_status,probe_at,last_ok_at,dedup_of,visibility) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET title=excluded.title,video_url=excluded.video_url,cover=excluded.cover,topic=excluded.topic,edition=excluded.edition,content_hash=excluded.content_hash,probe_status=excluded.probe_status,dedup_of=excluded.dedup_of,visibility=excluded.visibility")
          .bind(id, String(body.title || "").slice(0, 60), videoUrl,
            String(body.cover || "").slice(0, 500), String(body.topic || "日常").slice(0, 30),
            me.id, dup?"pending":status, body.ageGate ? 1 : 0, "upload", Date.now(),edition,contentHash,
            body.contentHash?"provided":"url",Number(body.bytes)||null,Number(body.durationMs)||null,
            Number(body.width)||null,Number(body.height)||null,String(body.codec||"").slice(0,30)||null,
            String(body.container||"").slice(0,30)||null,
            ["ok","failed","unknown"].includes(body.probeStatus)?body.probeStatus:"unknown",
            Date.now(),body.probeStatus==="ok"?Date.now():null,dup?dup.id:null,
            body.ageGate?"search_only":"feed").run();
        return json({ ok: true, id, reviewStatus: dup?"pending":status, warehouse: true,
          contentHash, dedupOf:dup?dup.id:null, edition });
      }
      if (p === "/api/library/ingest" && req.method === "POST") {
        const me = await auth(); if(!me)return json({error:"未登录"},401);
        if(!(await hasPerm(env,me,editionOf(body.edition),"library.ingest")))return json({error:"无该区域入库权限"},403);
        let n = 0;
        for (const it of (body.items || []).slice(0, 500)) {
          if (!it || !it.id || !/^https:\/\//.test(it.videoUrl || "")) continue;
          await ensureFeedBatch(env);
          const ed=normEdition(it.edition||body.edition||"cn");
          const hash=String(it.contentHash||await sha256(it.videoUrl)).slice(0,128);
          const dup=await env.DB.prepare("SELECT id FROM flow_library WHERE COALESCE(edition,'cn')=? AND content_hash=? AND id<>? ORDER BY at ASC LIMIT 1")
            .bind(ed,hash,String(it.id).slice(0,80)).first();
          await env.DB.prepare("INSERT INTO flow_library(id,title,video_url,cover,topic,author_id,review_status,banned,age_gate,source,at,edition,content_hash,hash_source,bytes,duration_ms,width,height,codec,container,probe_status,probe_at,last_ok_at,dedup_of,visibility) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET title=excluded.title,video_url=excluded.video_url,review_status=excluded.review_status,banned=excluded.banned,age_gate=excluded.age_gate,edition=excluded.edition,content_hash=excluded.content_hash,probe_status=excluded.probe_status,dedup_of=excluded.dedup_of,visibility=excluded.visibility")
            .bind(String(it.id).slice(0, 80), String(it.title || "").slice(0, 60), it.videoUrl,
              String(it.coverUrl || it.cover || "").slice(0, 500),
              String(it.topic || "日常").slice(0, 30), String(it.authorId || ""),
              dup?"pending":(it.reviewStatus === "approved" ? "approved" : "pending"),
              it.banned ? 1 : 0, (it.ageGate || it.searchOnly) ? 1 : 0,
              "ingest", Date.now(),ed,hash,it.contentHash?"provided":"url",
              Number(it.bytes)||null,Number(it.durationMs)||null,Number(it.width)||null,Number(it.height)||null,
              String(it.codec||"").slice(0,30)||null,String(it.container||"").slice(0,30)||null,
              ["ok","failed","unknown"].includes(it.probeStatus)?it.probeStatus:"unknown",
              Date.now(),it.probeStatus==="ok"?Date.now():null,dup?dup.id:null,
              (it.ageGate||it.searchOnly)?"search_only":"feed").run();
          n++;
        }
        return json({ ok: true, ingested: n });
      }
      if (p === "/api/library/takedown" && req.method === "POST") {
        const me = await auth(); if(!me)return json({error:"未登录"},401);
        await ensureFeedBatch(env);
        const item=await env.DB.prepare("SELECT * FROM flow_library WHERE id=?").bind(String(body.id||"")).first();
        if(!item)return json({error:"视频不存在"},404);
        const ed=normEdition(item.edition||"cn");
        if(!(await hasPerm(env,me,ed,"review.write")))return json({error:"无该区域审核权限"},403);
        await env.DB.prepare("UPDATE flow_library SET takedown_at=?,takedown_reason=?,visibility='hidden' WHERE id=?")
          .bind(Date.now(),String(body.reason||"").slice(0,200),item.id).run();
        await audit(env,me,ed,"library.takedown","flow_library",item.id,{reason:String(body.reason||"").slice(0,200)});
        return json({ok:true,id:item.id,edition:ed,takedown:true});
      }
      const makeBatch = async (prevIds) => {
        const { results } = await env.DB.prepare(
          "SELECT * FROM flow_library WHERE review_status='approved' AND banned=0 AND age_gate=0").all();
        const pool = results.map(x => x.id);
        const kvRow = await env.DB.prepare("SELECT v FROM kv WHERE k='flowCycle'").first();
        let cycleSeen = kvRow ? JSON.parse(kvRow.v) : [];
        cycleSeen = cycleSeen.filter(id => pool.includes(id));
        const shuffle = a => { a = a.slice();
          for (let i = a.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
          return a; };
        let ids;
        const remaining = pool.filter(id => !cycleSeen.includes(id));
        if (pool.length <= 100) { ids = shuffle(pool); cycleSeen = ids.slice(); }
        else if (remaining.length >= 100) {
          ids = shuffle(remaining).slice(0, 100); cycleSeen = cycleSeen.concat(ids);
        } else {
          const rest = shuffle(pool.filter(id => !remaining.includes(id)));
          ids = shuffle(remaining).concat(rest.slice(0, 100 - remaining.length));
          cycleSeen = ids.slice();
        }
        const noRow = await env.DB.prepare("SELECT v FROM kv WHERE k='flowBatchNo'").first();
        const batchNo = (noRow ? Number(noRow.v) : 0) + 1;
        const batchId = "batch-" + batchNo + "-" + Date.now().toString(36);
        await env.DB.prepare("DELETE FROM flow_batches").run(); /* 删旧批库存 */
        await env.DB.prepare("INSERT INTO flow_batches(id,batch_no,ids,created_at) VALUES(?,?,?,?)")
          .bind(batchId, batchNo, JSON.stringify(ids), Date.now()).run();
        await env.DB.prepare("INSERT INTO kv(k,v) VALUES('flowCycle',?) ON CONFLICT(k) DO UPDATE SET v=excluded.v")
          .bind(JSON.stringify(cycleSeen)).run();
        await env.DB.prepare("INSERT INTO kv(k,v) VALUES('flowBatchNo',?) ON CONFLICT(k) DO UPDATE SET v=excluded.v")
          .bind(String(batchNo)).run();
        const byId = {}; results.forEach(x => byId[x.id] = x);
        return { batchId, batchNo, poolSize: pool.length,
          items: ids.map(id => libItem(byId[id])).filter(Boolean) };
      };
      if (p === "/api/flow/current" && req.method === "GET") {
        const cur = await env.DB.prepare(
          "SELECT * FROM flow_batches ORDER BY batch_no DESC LIMIT 1").first();
        if (cur) {
          const ids = JSON.parse(cur.ids || "[]");
          const { results } = await env.DB.prepare(
            "SELECT * FROM flow_library WHERE review_status='approved' AND banned=0 AND age_gate=0").all();
          const byId = {}; results.forEach(x => byId[x.id] = x);
          const items = ids.map(id => byId[id] && libItem(byId[id])).filter(Boolean);
          if (items.length) return json({ ok: true, batchId: cur.id,
            batchNo: cur.batch_no, poolSize: results.length, items });
        }
        return json({ ok: true, ...(await makeBatch([])) });
      }
      if (p === "/api/flow/complete" && req.method === "POST") {
        /* 100条刷完:删旧批库存记录,迁移下一批100(源视频保留在仓) */
        return json({ ok: true, ...(await makeBatch([])) });
      }
      if (p === "/api/flow/stats" && req.method === "GET") {
        const c = await env.DB.prepare(
          "SELECT (SELECT COUNT(*) FROM flow_library) lib,(SELECT COUNT(*) FROM flow_library WHERE review_status='approved' AND age_gate=0) pool,(SELECT COUNT(*) FROM flow_batches) batches").first();
        return json({ ok: true, library: c.lib, pool: c.pool, batches: c.batches, batchSize: 100 });
      }
      return json({ error: "not found" }, 404);
    }
    return json({ error: "not found" }, 404);
  }
};
