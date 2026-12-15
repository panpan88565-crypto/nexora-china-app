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
    "access-control-allow-headers": "content-type,authorization", "access-control-allow-methods": "GET,POST,OPTIONS" } });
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
    city: str(a.city, 40), ipRegion: str(a.ipRegion, 40),
    privacy: a.privacy && typeof a.privacy === "object" ? a.privacy : {},
    following: arr(a.following), collects: arr(a.collects), blocked: arr(a.blocked),
    likes: arr(a.likes), points: Math.max(0, Number(a.points) || 0),
    ownPosts: Array.isArray(a.ownPosts) ? a.ownPosts.slice(-50) : [],
    at: Number(a.at) || Date.now(), version: str(a.version, 20) }; };
/* 保护优先合并:空/默认资料绝不覆盖服务器已有真实资料 */
const mergeArchive = (oldA, newA) => { if (!oldA) return newA; const o = { ...oldA };
  for (const k of ["name","username","publicId","bio","avatar","cover","city","ipRegion"])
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
    "CREATE TABLE IF NOT EXISTS sports_posts(id TEXT PRIMARY KEY,source TEXT,title TEXT,text TEXT,images TEXT,at INTEGER)",
    "CREATE TABLE IF NOT EXISTS flow_library(id TEXT PRIMARY KEY,title TEXT,video_url TEXT,cover TEXT,topic TEXT,author_id TEXT,review_status TEXT,banned INTEGER DEFAULT 0,age_gate INTEGER DEFAULT 0,source TEXT,at INTEGER)",
    "CREATE TABLE IF NOT EXISTS flow_batches(id TEXT PRIMARY KEY,batch_no INTEGER,ids TEXT,created_at INTEGER)"];
    for(const q of stmts)await env.DB.prepare(q).run();
    for(const [t,c,d] of [["users","auth_version","INTEGER DEFAULT 1"],["users","edition","TEXT DEFAULT 'cn'"],
      ["sessions","edition","TEXT DEFAULT 'cn'"],["sessions","mfa_verified_at","INTEGER"],
      ["posts","edition","TEXT DEFAULT 'cn'"],["posts","official_account_id","TEXT"],
      ["posts","created_by_operator_id","TEXT"],["posts","updated_by_operator_id","TEXT"],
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
    moderator:["review.write","reports.write"],analyst:["analytics.read","audit.read"]};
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

export default {
  async fetch(req, env) {
    const url = new URL(req.url), p = url.pathname;
    if (req.method === "OPTIONS") return json({});
    const body = req.method === "POST" ? await req.json().catch(() => ({})) : {};
    const auth = async () => {
      const t = (req.headers.get("authorization") || "").replace(/^Bearer /, "");
      if (!t) return null;
      return env.DB.prepare(
        "SELECT u.* FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>?")
        .bind(await sha256(t), Date.now()).first();
    };
    const newSession = async uid => {
      const token = hex(crypto.getRandomValues(new Uint8Array(32)));
      await env.DB.prepare("INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)")
        .bind(await sha256(token), uid, Date.now() + 30 * 864e5).run();
      return token;
    };

    const editionOf=(bodyEdition)=>normEdition(bodyEdition||url.searchParams.get("edition")||"cn");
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
        const data={active:!!body.active,mode:["temporary","long","full"].includes(body.mode)?body.mode:"temporary",
          id:String(body.id||("maint-"+Date.now())),title:String(body.title||"官方维护").slice(0,60),
          reason:String(body.reason||"").slice(0,300),edition};
        await env.DB.prepare("INSERT INTO kv(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v")
          .bind("maintenance:"+edition,JSON.stringify(data)).run();
        await audit(env,actor,edition,"founder.emergency.maintenance","maintenance",edition,{active:data.active,mode:data.mode});
        return json({ok:true,maintenance:data});
      }
      return json({error:"应急会话仅支持恢复类动作"},400);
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
      return json({ ok: true, app: "nexora-free-server", users: c.u, posts: c.v });
    }
    if (p === "/api/register" && req.method === "POST") {
      const email = String(body.email || "").trim().toLowerCase();
      const pw = String(body.password || "");
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || pw.length < 6)
        return json({ error: "邮箱格式不对或密码少于6位" }, 400);
      if (await env.DB.prepare("SELECT id FROM users WHERE email=?").bind(email).first())
        return json({ error: "该邮箱已注册，请直接登录" }, 409);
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
      const u = await env.DB.prepare("SELECT * FROM users WHERE id=?").bind(id).first();
      return json({ token: await newSession(id), user: pub(u) });
    }
    if (p === "/api/login" && req.method === "POST") {
      const email = String(body.email || "").trim().toLowerCase();
      const u = await env.DB.prepare("SELECT * FROM users WHERE email=?").bind(email).first();
      if (!u || (await hashPw(String(body.password || ""), u.pw_salt)) !== u.pw_hash)
        return json({ error: "邮箱或密码不对" }, 401);
      if (u.banned) return json({ error: "账号已被限制" }, 403);
      return json({ token: await newSession(u.id), user: pub(u) });
    }

    if (p === "/api/account/login-sync" && req.method === "POST") {
      const email = String(body.email || "").trim().toLowerCase();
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
      let archive = await loadArchive(env, u.id);
      if (body.archive) archive = await saveArchive(env, u.id, cleanArchive(body.archive, email));
      if (!archive) archive = cleanArchive({ name: u.name, username: u.username,
        publicId: u.public_id, avatar: u.avatar, bio: u.bio, points: u.points }, email);
      return json({ token: await newSession(u.id), user: pub(u), archive });
    }
    if (p === "/api/account/archive" && req.method === "POST") {
      const me = await auth(); if (!me) return json({ error: "未登录" }, 401);
      const archive = await saveArchive(env, me.id, cleanArchive(body.archive, me.email));
      return json({ ok: true, archive, at: archive.at });
    }
    if (p === "/api/account/archive" && req.method === "GET") {
      const me = await auth(); if (!me) return json({ error: "未登录" }, 401);
      return json({ ok: true, archive: await loadArchive(env, me.id) });
    }
    if (p === "/api/account/logout" && req.method === "POST") {
      const t = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
      if (t) await env.DB.prepare("DELETE FROM sessions WHERE token_hash=?").bind(await sha256(t)).run();
      return json({ ok: true }); /* 只删会话,账号与归档永久保留 */
    }
    if (p === "/api/me") {
      const me = await auth();
      return me ? json({ user: pub(me) }) : json({ error: "未登录" }, 401);
    }
    // Rotation manifest: only approved, non-banned videos (违规禁止发)
    if (p === "/api/rotation") {
      let results;
      try { ({ results } = await env.DB.prepare(
        "SELECT * FROM posts WHERE review_status='approved' AND banned=0 ORDER BY created_at DESC LIMIT 500").all()); }
      catch (e) { ({ results } = await env.DB.prepare(
        "SELECT id,title,video_url,cover,author_id,topic,review_status,created_at FROM posts WHERE review_status='approved' AND banned=0 ORDER BY created_at DESC LIMIT 500").all()); }
      await settleTraffic(env, results);
      return json({ items: results.map(x => ({ id: x.id, title: x.title, videoUrl: x.video_url,
        cover: x.cover, authorId: x.author_id, topic: x.topic, reviewStatus: x.review_status,
        views: x.views || 0, likes: x.likes || 0, collects: x.collects || 0,
        comments: x.comments_count || 0, followsGained: x.follows_gained || 0, realAuthor: true })) });
    }
    if (p === "/api/posts" && req.method === "POST") {
      const me = await auth();
      if (!me) return json({ error: "未登录" }, 401);
      if (me.banned) return json({ error: "账号已被限制，不能发布" }, 403);
      const videoUrl = String(body.videoUrl || "");
      if (!/^https:\/\//.test(videoUrl)) return json({ error: "视频地址必须是 https" }, 400);
      const id = "p-" + hex(crypto.getRandomValues(new Uint8Array(6)));
      const edition=editionOf(body.edition);
      const status = (await hasPerm(env,me,edition,"content.publish")) ? "approved" : "pending";
      const now = Date.now(), t = trafficPlan(now);
      try { await env.DB.prepare(
        "INSERT INTO posts(id,author_id,title,video_url,cover,topic,review_status,created_at,views,target_views,target_likes,target_collects,target_comments,target_follows,traffic_started_at,traffic_tau_h) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)")
        .bind(id, me.id, String(body.title || "").slice(0, 60), videoUrl,
          String(body.cover || ""), String(body.topic || "").slice(0, 30), status, now,
          3 + Math.floor(Math.random() * 18), t.target_views, t.target_likes, t.target_collects,
          t.target_comments, t.target_follows, now, t.traffic_tau_h).run(); }
      catch (e) { await env.DB.prepare(
        "INSERT INTO posts(id,author_id,title,video_url,cover,topic,review_status,created_at) VALUES(?,?,?,?,?,?,?,?)")
        .bind(id, me.id, String(body.title || "").slice(0, 60), videoUrl,
          String(body.cover || ""), String(body.topic || "").slice(0, 30), status, now).run(); }
      return json({ ok: true, id, reviewStatus: status, traffic: "真实用户推流已开启" });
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
        let row = await env.DB.prepare("SELECT v FROM kv WHERE k=?").bind("maintenance:"+edition).first();
        if(!row&&edition==="cn")row=await env.DB.prepare("SELECT v FROM kv WHERE k='maintenance'").first();
        return json(row ? JSON.parse(row.v) : { active: false, mode: "temporary", id: "none", edition });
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
        const data = { active: !!body.active, mode: ["temporary","long","full"].includes(body.mode) ? body.mode : "temporary",
          id: String(body.id || ("maint-" + Date.now())), title: String(body.title || "官方维护").slice(0,60),
          reason: String(body.reason || "").slice(0,300), startsAt: body.startsAt || "",
          endsAt: body.endsAt || "", etaText: String(body.etaText || "").slice(0,120),
          resourceVersion: String(body.resourceVersion || ""), edition };
        await env.DB.prepare("INSERT INTO kv(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v")
          .bind("maintenance:"+edition,JSON.stringify(data)).run();
        await audit(env,me,edition,"maintenance.write","maintenance",edition,{active:data.active,mode:data.mode});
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
        const edition=editionOf(body.edition);
        const status = (await hasPerm(env,me,edition,"content.publish")) ? "approved" : "pending"; /* 过审才进流动批 */
        await env.DB.prepare("INSERT INTO flow_library(id,title,video_url,cover,topic,author_id,review_status,age_gate,source,at) VALUES(?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET title=excluded.title,video_url=excluded.video_url,cover=excluded.cover,topic=excluded.topic")
          .bind(id, String(body.title || "").slice(0, 60), videoUrl,
            String(body.cover || "").slice(0, 500), String(body.topic || "日常").slice(0, 30),
            me.id, status, body.ageGate ? 1 : 0, "upload", Date.now()).run();
        return json({ ok: true, id, reviewStatus: status, warehouse: true });
      }
      if (p === "/api/library/ingest" && req.method === "POST") {
        const me = await auth(); if(!me)return json({error:"未登录"},401);
        if(!(await hasPerm(env,me,editionOf(body.edition),"library.ingest")))return json({error:"无该区域入库权限"},403);
        let n = 0;
        for (const it of (body.items || []).slice(0, 500)) {
          if (!it || !it.id || !/^https:\/\//.test(it.videoUrl || "")) continue;
          await env.DB.prepare("INSERT INTO flow_library(id,title,video_url,cover,topic,author_id,review_status,banned,age_gate,source,at) VALUES(?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET title=excluded.title,video_url=excluded.video_url,review_status=excluded.review_status,banned=excluded.banned,age_gate=excluded.age_gate")
            .bind(String(it.id).slice(0, 80), String(it.title || "").slice(0, 60), it.videoUrl,
              String(it.coverUrl || it.cover || "").slice(0, 500),
              String(it.topic || "日常").slice(0, 30), String(it.authorId || ""),
              it.reviewStatus === "approved" ? "approved" : "pending",
              it.banned ? 1 : 0, (it.ageGate || it.searchOnly) ? 1 : 0,
              "ingest", Date.now()).run();
          n++;
        }
        return json({ ok: true, ingested: n });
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
