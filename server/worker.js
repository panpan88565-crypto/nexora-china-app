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
      // Super-admin posts go live immediately; everyone else waits for review.
      const status = me.role === "admin" ? "approved" : "pending";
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
      const me = await auth();
      if (!me || me.role !== "admin") return json({ error: "需要超级管理员" }, 403);
      const status = body.approve ? "approved" : "rejected";
      await env.DB.prepare("UPDATE posts SET review_status=?,banned=? WHERE id=?")
        .bind(status, body.approve ? 0 : 1, String(body.id || "")).run();
      return json({ ok: true, reviewStatus: status });
    }

    /* 维护公告/长维护踢人 + 奈索拉体育信息源(A10-06):运营(管理员)经服务器发布,
       客户端30秒轮询 /api/maintenance;temporary=不停机只公告,long/full=全员踢出拦截。
       体育条目由运营抓取懂球帝/雷速/直播吧/虎扑后入库,客户端10分钟拉取。 */
    if (p === "/api/maintenance" || p === "/api/sports") {
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS kv(k TEXT PRIMARY KEY,v TEXT)").run();
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS sports_posts(id TEXT PRIMARY KEY,source TEXT,title TEXT,text TEXT,images TEXT,at INTEGER)").run();
      if (req.method === "GET" && p === "/api/maintenance") {
        const row = await env.DB.prepare("SELECT v FROM kv WHERE k='maintenance'").first();
        return json(row ? JSON.parse(row.v) : { active: false, mode: "temporary", id: "none" });
      }
      if (req.method === "GET" && p === "/api/sports") {
        const { results } = await env.DB.prepare("SELECT * FROM sports_posts ORDER BY at DESC LIMIT 50").all();
        return json({ items: results.map(x => ({ id: x.id, source: x.source, title: x.title,
          text: x.text, images: JSON.parse(x.images || "[]"), at: x.at })) });
      }
      const me = await auth();
      if (!me || me.role !== "admin") return json({ error: "需要超级管理员" }, 403);
      if (p === "/api/maintenance") {
        const data = { active: !!body.active, mode: ["temporary","long","full"].includes(body.mode) ? body.mode : "temporary",
          id: String(body.id || ("maint-" + Date.now())), title: String(body.title || "官方维护").slice(0,60),
          reason: String(body.reason || "").slice(0,300), startsAt: body.startsAt || "",
          endsAt: body.endsAt || "", etaText: String(body.etaText || "").slice(0,120),
          resourceVersion: String(body.resourceVersion || "") };
        await env.DB.prepare("INSERT INTO kv(k,v) VALUES('maintenance',?) ON CONFLICT(k) DO UPDATE SET v=excluded.v")
          .bind(JSON.stringify(data)).run();
        return json({ ok: true, maintenance: data });
      }
      const id = String(body.id || ("s" + Date.now()));
      await env.DB.prepare("INSERT INTO sports_posts(id,source,title,text,images,at) VALUES(?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET source=excluded.source,title=excluded.title,text=excluded.text,images=excluded.images,at=excluded.at")
        .bind(id, String(body.source || "").slice(0,20), String(body.title || "").slice(0,60),
          String(body.text || "").slice(0,1000), JSON.stringify((body.images || []).slice(0,2)),
          Number(body.at) || Date.now()).run();
      return json({ ok: true, id });
    }
    return json({ error: "not found" }, 404);
  }
};
