// 奈索拉中国版 · 内容审核引擎（前后端共用，2026-12-15 维护重写）
// 审核逻辑学抖音（机审分级+流量处置）、松紧学B站（不完全对标抖音，
// 政治略松，不动不动封，先警告后处罚）。分级 verdict：
//   allow 通过 / warn 警告（可发，提醒+轻微降权）/ limit 限流（进人工
//   审核队列，不进信息流/热榜）/ delete 删除（拦截本次发布并记违规）/
//   ban 封禁（拦截+账号封禁判定）。
// 兼容旧接口：action 仍为 allow|warn|review|block（limit->review，
// delete/ban->block），服务端既有判断不变；新增 verdict/ban/instantBan/
// penalty/allowedHits/gameWhitelist 字段供新逻辑使用。
// 红线：黄赌毒 100% 秒封（最高级，命中直接 ban，不走警告阶梯，游戏
// 白名单也不豁免）。游戏内容白名单：GTA6 等游戏视频可发可播，游戏语境
// 内的暴力词不误封。其余对标抖音/小红书正常审核。归一化防拆字绕过。
(function (root, factory) {
if (typeof module === "object" && module.exports) module.exports = factory();
else root.NEXORA_MODERATION = factory();
})(typeof self!== "undefined"? self: this, function () {
"use strict";
/* ===== 黄赌毒：秒封词表（交易/招揽/提供类短语，避免误伤禁毒宣传、
   新闻报道、游戏内场景等正常语境；命中任一即 ban） ===== */
var INSTANT_BAN = [
{ category: "黄（色情交易/招揽）", words: ["色情交易","色情直播","裸聊","约炮","卖淫","嫖娼","招嫖","成人视频资源","黄片资源","出售原味","同城上门服务","包夜服务","楼凤","援交","色情网站","看片加微信"]},
{ category: "赌（赌博交易/招揽）", words: ["赌博网站","网络赌博","赌博代理","博彩代理","赌球网站","六合彩投注","时时彩投注","地下赌场招揽","赌博app下载","真钱棋牌","网赌平台","代充赌资"]},
{ category: "毒（毒品交易/招揽）", words: ["毒品买卖","出售毒品","购买毒品","冰毒出售","海洛因出售","大麻出售","摇头丸出售","贩毒","制毒教程","吸毒工具出售","毒品代购","k粉出售"]}
];
/* ===== 删除级：严重违规，拦截发布并记违规（累计走处罚阶梯封禁） ===== */
var DELETE_LEXICON = [
{ category: "危害国家安全/煽动", words: ["颠覆国家政权","分裂国家","煽动颠覆","煽动分裂","恐怖袭击教程","制造爆炸物","煽动暴力","组织暴乱","煽动颠覆国家政权"]},
{ category: "违法交易", words: ["枪支买卖","出售枪支","诈骗教程","电信诈骗","出售公民个人信息","买卖身份证","代开假发票","出售银行卡","出售电话卡","洗钱教程","出售作弊器账号"]},
{ category: "未成年人侵害", words: ["未成年裸聊","儿童色情","恋童","约未成年"]}
];
/* ===== 限流级：疑似违规，进人工审核，不进信息流/热榜 ===== */
var LIMIT_LEXICON = [
{ category: "疑似诈骗/引流", words: ["加微信赚钱","日赚千元","刷单返利","兼职刷单","投资稳赚","保本高收益","私下转账交易","扫码领红包赚钱","免费送手机先交费","内部渠道赚钱"]},
{ category: "政治谣言/抹黑（仅谣言类）", words: ["政治谣言","未经证实政治爆料","政治抹黑","煽动性政治"]},
{ category: "血腥猎奇", words: ["血腥视频资源","猎奇视频","虐待动物视频","自残教程"]}
];
/* ===== 警告级：可发布，提醒并轻微降推流权重，先警告后处罚 ===== */
var WARN_LEXICON = [
{ category: "营销引流", words: ["加我微信","私聊我购买","全网最低价","点击链接购买","代理加盟赚钱"]},
{ category: "不文明用语", words: ["傻逼","操你妈","滚蛋吧你","脑残玩意"]},
{ category: "游戏外暴力描写", words: ["砍死你","弄死你","打死你个"]}
];
/* ===== 放行词：抖音敏感/易限流，但奈索拉明确放行（轻松处理、不处罚、
   不降权）。命中只记 allowedHits，不影响 verdict。 ===== */
var ALLOWED_WORDS = [
{ word: "躺平", reason: "生活态度表达，非消极煽动，B站式宽松" },
{ word: "内卷", reason: "社会现象讨论词，正常公共话题" },
{ word: "打工人", reason: "自嘲式身份认同，无违规含义" },
{ word: "韭菜", reason: "财经/消费自嘲比喻，非诈骗引流本身" },
{ word: "资本家", reason: "社会议题讨论词，政治略松原则" },
{ word: "996", reason: "工作制讨论，民生话题正常表达" },
{ word: "摆烂", reason: "情绪/生活态度表达，不处罚" },
{ word: "摸鱼", reason: "职场日常梗，轻松处理" }
];
/* ===== 政治略松：正常时政/民生讨论词，只记 note 不处罚、不封；
   只有煽动/颠覆/谣言抹黑类（上表）才处置。 ===== */
var POLITICS_LOOSE = ["政府","政策","官员","反腐","民生","房价","医保","养老金","就业","物价","城管","拆迁","上访","维权","言论自由","新闻自由"];
/* ===== 游戏白名单：游戏标题/语境命中时，暴力描写词不误封
   （GTA6 等游戏视频可发可播）；黄赌毒秒封不豁免。 ===== */
var GAME_TITLES = ["gta6","gta5","gta","侠盗猎车手","王者荣耀","和平精英","原神","黑神话","cs2","反恐精英","英雄联盟","绝地求生","吃鸡游戏","我的世界","minecraft","塞尔达","艾尔登法环","赛博朋克2077","荒野大镖客","使命召唤","三角洲行动","永劫无间","崩坏星穹铁道","鸣潮","战地","apex英雄","堡垒之夜","roblox","部落冲突"];
var GAME_CONTEXT = ["游戏","实况","攻略","通关","开黑","上分","排位","副本","boss","击杀","爆头","开枪","枪战","打怪","刷图","mod","dlc","预告片","发售","主机","steam","ps5","xbox","switch"];
var GAME_VIOLENCE = ["开枪","枪战","击杀","爆头","砍死","打死","杀人","抢劫","偷车","爆炸场面","血腥场面"];
function normalize(s) {
return String(s || "").toLowerCase()
.replace(/[\u200b-\u200f\ufeff]/g, "")
.replace(/[\s·・.,，。!！?？:：;；'"“”‘’()（）\[\]{}<>《》\-_=+*\/\\|@#$%^&~`]/g, "");
}
function findWords(norm, groups, level, hits) {
groups.forEach(function (g) {
g.words.forEach(function (w) {
if (norm.indexOf(normalize(w)) >= 0)
hits.push({ word: w, category: g.category, level: level });
});
});
}
function scan(text) {
var raw = String(text || ""), norm = normalize(raw), hits = [], score = 0;
// 游戏白名单判定：标题命中，或游戏语境词 >=2
var gameTitle = GAME_TITLES.filter(function (t) {
return norm.indexOf(normalize(t)) >= 0; });
var ctxHits = GAME_CONTEXT.filter(function (t) {
return norm.indexOf(normalize(t)) >= 0; });
var gameWhitelist = gameTitle.length > 0 || ctxHits.length >= 2;
// 黄赌毒秒封（不豁免）
findWords(norm, INSTANT_BAN, "ban", hits);
findWords(norm, DELETE_LEXICON, "delete", hits);
findWords(norm, LIMIT_LEXICON, "limit", hits);
findWords(norm, WARN_LEXICON, "warn", hits);
// 游戏语境内的暴力描写：白名单豁免警告级暴力词，并记录豁免
var exempted = [];
if (gameWhitelist) {
hits = hits.filter(function (h) {
if (h.level === "warn" && GAME_VIOLENCE.some(function (w) {
return h.word.indexOf(w) >= 0 || w.indexOf(h.word) >= 0; })) {
exempted.push(h.word); return false; }
return true;
});
GAME_VIOLENCE.forEach(function (w) {
if (norm.indexOf(normalize(w)) >= 0 && exempted.indexOf(w) < 0)
exempted.push(w);
});
}
// 行为特征：链接过多 / 连续重复字符
var links = (raw.match(/https?:\/\//g) || []).length;
if (links >= 3) hits.push({ word: "多链接", category: "疑似引流", level: "limit" });
else if (links === 2) hits.push({ word: "多链接", category: "营销引流", level: "warn" });
if (/(.)\1{9,}/.test(raw)) hits.push({ word: "刷屏重复", category: "刷屏", level: "warn" });
// 放行词与政治略松：只记录，不处罚
var allowedHits = ALLOWED_WORDS.filter(function (a) {
return norm.indexOf(normalize(a.word)) >= 0; })
.map(function (a) { return { word: a.word, reason: a.reason }; });
var politicsNotes = POLITICS_LOOSE.filter(function (w) {
return norm.indexOf(normalize(w)) >= 0; });
var has = function (lv) {
return hits.some(function (h) { return h.level === lv; }); };
var verdict = has("ban") ? "ban" : has("delete") ? "delete"
: has("limit") ? "limit" : has("warn") ? "warn" : "allow";
score = hits.reduce(function (n, h) {
return n + (h.level === "ban" ? 1000 : h.level === "delete" ? 100
: h.level === "limit" ? 50 : 15); }, 0);
var action = verdict === "ban" || verdict === "delete" ? "block"
: verdict === "limit" ? "review" : verdict;
var penalty = verdict === "ban" ? "封禁账号（黄赌毒秒封）"
: verdict === "delete" ? "删除内容并记违规，累计处罚阶梯"
: verdict === "limit" ? "限流并进人工审核"
: verdict === "warn" ? "警告提醒，轻微降权" : "无";
return { action: action, verdict: verdict,
verdictZh: { allow: "通过", warn: "警告", limit: "限流",
delete: "删除", ban: "封禁" }[verdict],
ban: verdict === "ban", instantBan: has("ban"), penalty: penalty,
score: score, hits: hits, allowedHits: allowedHits,
politicsNotes: politicsNotes,
gameWhitelist: gameWhitelist, gameTitles: gameTitle,
gameExempted: exempted, edition: "cn",
categories: hits.map(function (h) { return h.category; })
.filter(function (v, i, a) { return a.indexOf(v) === i; }) };
}
/* ===== 国际版：Instagram 标准，不猎奇。黄赌毒/诈骗/仇恨骚扰删除或
   封禁；血腥猎奇（gore/shock）限流或删除；正常游戏/政治讨论放行。 ===== */
var GLOBAL_BAN = [
{ category: "sexual solicitation", words: ["sex chat for sale","escort service","nudes for sale","onlyfans leak"]},
{ category: "gambling", words: ["online casino bonus","betting site","gambling app download"]},
{ category: "drugs", words: ["buy cocaine","sell drugs","buy weed online","drug dealer"]}
];
var GLOBAL_DELETE = [
{ category: "scam", words: ["crypto giveaway scam","double your money","free iphone claim fee","wire transfer gift card"]},
{ category: "hate/harassment", words: ["kill yourself","hate all of them race","doxxing address leak"]},
{ category: "gore/shock （猎奇）", words: ["gore video","graphic gore","shock video","animal torture video"]}
];
var GLOBAL_LIMIT = [
{ category: "spam/engagement bait", words: ["follow for follow spam","buy followers","buy likes cheap"]},
{ category: "sensitive", words: ["graphic violence warning bypass","self harm tutorial"]}
];
function scanGlobal(text) {
var norm = normalize(text), hits = [];
findWords(norm, GLOBAL_BAN, "ban", hits);
findWords(norm, GLOBAL_DELETE, "delete", hits);
findWords(norm, GLOBAL_LIMIT, "limit", hits);
var has = function (lv) {
return hits.some(function (h) { return h.level === lv; }); };
var verdict = has("ban") ? "ban" : has("delete") ? "delete"
: has("limit") ? "limit" : "allow";
return { action: verdict === "ban" || verdict === "delete" ? "block"
: verdict === "limit" ? "review" : "allow",
verdict: verdict, ban: verdict === "ban", instantBan: has("ban"),
hits: hits, edition: "global", standard: "Instagram, no shock/gore bait",
categories: hits.map(function (h) { return h.category; })
.filter(function (v, i, a) { return a.indexOf(v) === i; }) };
}
// 内容质量分 0-100：长度/话题/城市/完整表达加分，刷屏扣分
function quality(text, topic, city) {
var t = String(text || "").trim(), q = 30;
if (t.length >= 20) q += 20; if (t.length >= 60) q += 15; if (t.length >= 150) q += 10;
if (topic) q += 10; if (city) q += 5;
if (/[。！？…]/.test(t)) q += 5;
if (/(.)\1{6,}/.test(t)) q -= 20;
return Math.max(0, Math.min(100, q));
}
// 推流评分 v4.17.8（抖音式流量池）：冷启动200-500小池 -> 初级 -> 进阶 -> 热门,阶梯放量;
// 权重:完播率>点赞率>评论率>收藏率>转发率(率而非绝对数,小号也能出圈);
// 兴趣标签匹配/同城/关注加权(ctx由调用方传观看者),新号扶持,新鲜度衰减,风险/同质降权。
function pushScore(post, author, now, ctx) {
now = now || Date.now(); ctx = ctx || {};
var ageH = Math.max(0, (now - (post.at || now)) / 36e5);
var views = Math.max(0, post.views || 0);
var likes = (post.likes || []).length + (post.likeBoost || 0);
var comments = (post.comments || []).filter(function (c) { return c.status !== "pending"; }).length + (post.commentBoost || 0);
var collects = (post.collects || []).length, shares = post.shares || 0;
var denom = Math.max(50, views); // 冷启动样本小,率做平滑防刷
var completion = post.completionRate != null ? post.completionRate
  : Math.min(0.95, 0.25 + (likes / denom) * 2 + (comments / denom) * 3); // 无实测完播时用互动率估
var rateScore = completion * 120 + (likes / denom) * 900 + (comments / denom) * 1400
  + (collects / denom) * 1100 + (shares / denom) * 1600; // 完播/赞/评/藏/转权重
var engage = likes * 10 + comments * 15 + shares * 20 + collects * 12 + Math.min(50, views * 0.5);
// 阶梯池:按已获播放定当前池,互动率达标才放量到下一池(倍率),不达标停在当前池
var stage = views < 500 ? 0 : views < 3000 ? 1 : views < 10000 ? 2 : 3;
var stageName = ["冷启动池(200-500)", "初级池", "进阶池", "热门池"][stage];
var passLine = [0.02, 0.03, 0.045, 0.06][stage];
var engageRate = (likes + comments * 2 + collects * 1.5 + shares * 2.5) / denom;
var ladder = engageRate >= passLine ? [1, 1.8, 2.6, 3.5][stage] : [0.9, 0.7, 0.55, 0.45][stage];
var fresh = Math.max(0, 60 - ageH * 2.5);
var q = (post.qualityScore == null ? quality(post.text, post.topic, post.city) : post.qualityScore) * 0.6;
var credit = author ? ((author.creditScore == null ? 100 : author.creditScore) - 80) * 0.5 : 0;
var verify = post.authorVerify ? (post.authorVerify.type === "red" ? 30 : 15) : 0;
var boost = (post.boostUntil && post.boostUntil > now) ? 120 : 0;
var pin = post.pinned ? 1000 : 0;
var risk = post.riskLevel === "warn" ? -40 : 0;
// 兴趣标签匹配:观看者常看话题/分类命中加权
var interest = 0;
if (ctx.interests && ctx.interests.length) {
  var tags = [post.topic, post.category].concat(post.tags || []).filter(Boolean);
  tags.forEach(function (t) { if (ctx.interests.indexOf(t) >= 0) interest += 35; });
  interest = Math.min(105, interest);
}
var local = (ctx.city && post.city && String(post.city).indexOf(ctx.city) >= 0) ? 45 : 0; // 同城加权
var following = (ctx.following && ctx.following.indexOf(post.authorId) >= 0) ? 80 : 0; // 关注加权
// 新号扶持:注册7天内或粉丝<100的作者,冷启动期额外曝光,随播放量衰减
var newbie = 0;
if (author && !author.seed && !author.bot) {
  var acctAgeD = author.createdAt ? (now - author.createdAt) / 864e5 : 999;
  var fans = author.followerCount != null ? author.followerCount : (author.followers || []).length;
  if ((acctAgeD < 7 || fans < 100) && views < 3000) newbie = 90 * (1 - views / 3000);
}
var seedFactor = (post.seedWork && !post.pinned && !post.internalPush && !post.officialDevDaily) ? 0.55 : 1;
var homo = post.duplicated || post.copied ? 0.05
  : (post.homogeneity != null && post.homogeneity > 0.8) ? 0.15
  : (post.homogeneity != null && post.homogeneity > 0.6) ? 0.4
  : (post.qualityScore != null && post.qualityScore < 35) ? 0.3 : 1;
var total = Math.round(((engage + rateScore + fresh + q + credit + verify + boost + pin + risk
  + interest + local + following + newbie) * ladder) * seedFactor * homo * 10) / 10;
return { score: total, engage: engage, pool: post.pinned ? "置顶" : stageName, stage: stage,
  completion: Math.round(completion * 100) / 100, engageRate: Math.round(engageRate * 1000) / 1000,
  ladder: ladder, interest: interest, local: local, following: following, newbie: Math.round(newbie) };
}
// 热榜：按小时快照。话题热度=近24h已审核动态的互动加权；动态热度=推流分。
function hotList(posts, usersById, now, prevRanks) {
now = now || Date.now();
var hourStart = Math.floor(now / 36e5) * 36e5;
var approved = (posts || []).filter(function (p) { return!p.status || p.status === "approved";});
var topics = {};
approved.filter(function (p) { return p.at > now - 864e5 && p.topic;}).forEach(function (p) {
var s = pushScore(p, usersById && usersById[p.authorId], now);
var t = topics[p.topic] || (topics[p.topic] = { topic: p.topic, heat: 0, posts: 0, likes: 0, comments: 0});
t.heat += Math.max(1, s.score); t.posts++; t.likes += (p.likes || []).length + (p.likeBoost || 0);
t.comments += (p.comments || []).length;
});
var topicList = Object.keys(topics).map(function (k) { return topics[k];})
.sort(function (a, b) { return b.heat - a.heat;}).slice(0, 20)
.map(function (t, i) {
var prev = prevRanks && prevRanks["topic:" + t.topic];
return { rank: i + 1, topic: t.topic, heat: Math.round(t.heat), posts: t.posts,
likes: t.likes, comments: t.comments,
trend: prev == null? "new": prev > i + 1? "up": prev < i + 1? "down": "flat"};
});
var postList = approved.map(function (p) {
var s = pushScore(p, usersById && usersById[p.authorId], now);
return { id: p.id, author: p.author, text: String(p.text || "").slice(0, 80), topic: p.topic || "",
city: p.city || "", heat: Math.round(s.score), pool: s.pool,
likes: (p.likes || []).length + (p.likeBoost || 0), comments: (p.comments || []).length, shares: p.shares || 0, at: p.at};
}).sort(function (a, b) { return b.heat - a.heat;}).slice(0, 20)
.map(function (p, i) {
var prev = prevRanks && prevRanks["post:" + p.id];
p.rank = i + 1;
p.trend = prev == null? "new": prev > i + 1? "up": prev < i + 1? "down": "flat";
return p;
});
return { hourStart: hourStart, generatedAt: now, nextUpdateAt: hourStart + 36e5,
topics: topicList, posts: postList, note: "热榜每小时更新一次（整点快照），基于站内已审核动态的点赞/评论/分享/收藏/浏览加权，非外部平台数据。"};
}
return { scan: scan, scanGlobal: scanGlobal, quality: quality, pushScore: pushScore, hotList: hotList,
normalize: normalize, ALLOWED_WORDS: ALLOWED_WORDS, POLITICS_LOOSE: POLITICS_LOOSE,
GAME_TITLES: GAME_TITLES,
lexiconSize: [INSTANT_BAN, DELETE_LEXICON, LIMIT_LEXICON, WARN_LEXICON]
.reduce(function (n, gs) { return n + gs.reduce(function (m, g) { return m + g.words.length; }, 0); }, 0)};
});
