/* parser.js — 話したひとことを、庭の石にする
   記事の「Gemini が JSON を返す」役を、この端末の中だけで担う小さな理解器。
   返すもの: { reply, adds[], memos[], doneIds[], answered, ask } */
(function (global) {
  "use strict";

  const CATS = { shopping: "買い物", prep: "準備", schedule: "予定", todo: "やること", memo: "おぼえ書き" };

  const WD = ["日", "月", "火", "水", "木", "金", "土"];
  const WD_MAP = { 日: 0, 月: 1, 火: 2, 水: 3, 木: 4, 金: 5, 土: 6, "にち": 0, "げつ": 1, "か": 2, "すい": 3, "もく": 4, "きん": 5, "ど": 6 };

  const pad = (n) => String(n).padStart(2, "0");
  const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const addDays = (base, n) => { const d = new Date(base); d.setDate(d.getDate() + n); return d; };

  /* ── 日付のことば → 実際の日付 ── */
  function parseWhen(text, now) {
    now = now || new Date();
    const t = text;
    const mk = (d, label) => ({ when: ymd(d), whenText: label });

    if (/今日|きょう|本日/.test(t)) return mk(now, "きょう");
    if (/明後日|あさって/.test(t)) return mk(addDays(now, 2), "あさって");
    if (/明日|あした|あす/.test(t)) return mk(addDays(now, 1), "あす");
    if (/今夜|今晩|こんや|こんばん/.test(t)) return mk(now, "今夜");
    if (/今週末|週末/.test(t)) { // 次の土曜
      const diff = (6 - now.getDay() + 7) % 7 || 7;
      return mk(addDays(now, diff === 0 ? 6 : diff), "週末");
    }
    // 来週◯曜 / 今度の◯曜 / 次の◯曜 / ◯曜
    const wd = t.match(/(来週|今度の?|次の?|この)?\s*([日月火水木金土])曜/);
    if (wd) {
      const target = WD_MAP[wd[2]];
      let d;
      if (/来週/.test(wd[1] || "")) {
        // 来週 = 次のカレンダー週（月曜はじまり）の該当曜日
        const thisMon = addDays(now, -((now.getDay() + 6) % 7)); // 今週の月曜
        const nextMon = addDays(thisMon, 7);
        d = addDays(nextMon, (target + 6) % 7);                  // 月=0 … 日=6
      } else {
        let diff = (target - now.getDay() + 7) % 7;
        if (diff === 0) diff = 7;                                // 同じ曜日は次の機会
        d = addDays(now, diff);
      }
      return mk(d, `${WD[target]}曜`);
    }
    if (/来週/.test(t)) return mk(addDays(now, 7), "来週");
    // ◯月◯日 / ◯日
    const md = t.match(/(?:(\d{1,2})月)?\s*(\d{1,2})日/);
    if (md) {
      const d = new Date(now);
      if (md[1]) d.setMonth(parseInt(md[1], 10) - 1);
      d.setDate(parseInt(md[2], 10));
      if (d < now && !md[1]) d.setMonth(d.getMonth() + 1); // 過ぎていたら来月
      return mk(d, md[1] ? `${md[1]}/${md[2]}` : `${md[2]}日`);
    }
    return null;
  }

  /* ── 誰に？ ── */
  function parseWho(text, me) {
    if (/父|お父さん|パパ|旦那|夫/.test(text)) return "父";
    if (/子|息子|娘|子ども|こども/.test(text)) return "子";
    if (/母|お母さん|ママ|私|わたし|自分/.test(text)) return "母";
    return me; // 既定は話した人
  }

  /* ── 分類 ── */
  function parseCat(text, hasWhen) {
    if (/メモ|おぼえ|覚えて|しまって|置いて|の場所|にある|にしまう|保管/.test(text) && !/買|要る|いる/.test(text))
      return "memo";
    if (/買|要る|いる|切れ|なくなっ|補充|足りない|注文/.test(text)) return "shopping";
    if (/\d{1,2}時|予約|面談|参観|試合|集合|出発|行く|受診|健診|検診|締切|提出|持っていく|持参/.test(text) && hasWhen)
      return "schedule";
    if (/準備|用意|支度|そろえ|セット/.test(text)) return "prep";
    return "todo";
  }

  /* ── 本文を短く整える（丁寧語などを落とす） ── */
  function toTitle(text) {
    let s = text.trim();
    s = s.replace(/^(あの|えっと|ねえ|ちょっと|あ、|えーと)[、。\s]*/u, "");
    s = s.replace(/(して|しといて|しておいて|お願い(します)?|頼む|よろしく|ね|よ|わ|から|ので)[。、！!\s]*$/u, "");
    s = s.replace(/です[。、\s]*$|ます[。、\s]*$/u, "");
    s = s.replace(/[。、\s]+$/u, "");
    return s || text.trim();
  }

  /* ── 相手に合わせた、ひとことの言づて ── */
  function messageFor(who, title, me) {
    if (who === me) return "";
    if (who === "父") return `父へ。この一件、任せた —「${title}」。`;
    if (who === "子") return `${hira(title)} を おねがいね。`;
    return `母へ。手があいたら「${title}」をお願いできますか。`;
  }
  // ざっくり漢字→ひらがな風（子ども向けのやさしさ演出。完全変換ではない）
  function hira(s) { return s; }

  /* ── 質問かどうか ── */
  function isQuestion(text) {
    return /？|\?|どこ|いつ|何時|なんじ|何を|なにを|なに|だれ|誰|ある？|あった|どれ|どっち|教えて|ありますか|ある\?|っけ$/.test(text);
  }

  /* ── 質問に、記録だけから答える（推測しない） ── */
  function answer(text, open, memos) {
    const words = keywords(text);

    // 場所系：おぼえ書きから
    if (/どこ|ある|しまって|場所/.test(text)) {
      const hit = bestMatch(words, memos.map((m) => ({ ref: m, hay: m.key + " " + m.title })));
      if (hit) return { answered: true, reply: `${hit.ref.title}`, ask: false };
    }
    // 予定・いつ系：板から
    if (/いつ|何時|なんじ|予定/.test(text)) {
      const hit = bestMatch(words, open.map((i) => ({ ref: i, hay: i.title })));
      if (hit) {
        const w = hit.ref.whenText ? `${hit.ref.whenText}` : "日付はまだ";
        return { answered: true, reply: `${hit.ref.title}（${w}）`, ask: false };
      }
    }
    // 一般：板・メモ横断
    const pool = open.map((i) => ({ ref: i, hay: i.title, kind: "item" }))
      .concat(memos.map((m) => ({ ref: m, hay: m.key + " " + m.title, kind: "memo" })));
    const hit = bestMatch(words, pool);
    if (hit) {
      const r = hit.ref;
      const tail = hit.kind === "item" && r.whenText ? `（${r.whenText}）` : "";
      return { answered: true, reply: `${r.title}${tail}`, ask: false };
    }
    return { answered: false, reply: null, ask: true };
  }

  function keywords(text) {
    return text
      .replace(/[？?、。！!\s]/g, " ")
      .replace(/どこ|いつ|何時|なんじ|なに|何|だれ|誰|教えて|ある|あった|っけ|ですか|ますか|の|は|が|を|に/g, " ")
      .split(/\s+/).filter((w) => w.length >= 1);
  }
  function bestMatch(words, pool) {
    let best = null, score = 0;
    for (const p of pool) {
      let s = 0;
      for (const w of words) if (w && p.hay.includes(w)) s += w.length;
      if (s > score) { score = s; best = p; }
    }
    return score >= 2 ? best : null;
  }

  /* ── 完了のことば（「牛乳 買った」など） ── */
  function parseDone(text, open) {
    if (!/(買った|やった|済んだ|終わった|できた|完了|done|すんだ|持った)/.test(text)) return [];
    const words = keywords(text.replace(/(買った|やった|済んだ|終わった|できた|完了|すんだ|持った)/g, " "));
    const hits = [];
    for (const it of open) {
      for (const w of words) if (w && it.title.includes(w)) { hits.push(it.id); break; }
    }
    return hits;
  }

  /* ── 公開: ひとことを解く ── */
  function parse(text, ctx) {
    const now = ctx.now || new Date();
    const me = ctx.me || "母";
    const open = ctx.open || [];
    const memos = ctx.memos || [];
    const clean = text.trim();
    const res = { reply: "", adds: [], memos: [], doneIds: [], answered: false, ask: false };
    if (!clean) { res.reply = "……（何も聞こえませんでした）"; return res; }

    // 1) 完了？
    const done = parseDone(clean, open);
    if (done.length) {
      res.doneIds = done;
      res.reply = "お疲れさまでした。そっと片づけました。";
      return res;
    }

    // 2) 質問？
    if (isQuestion(clean)) {
      const a = answer(clean, open, memos);
      if (a.answered) { res.answered = true; res.reply = a.reply; return res; }
      // 答えられない → 推測せず、母に「教えて」の一件を立てる
      res.ask = true;
      res.reply = "まだ、聞いていません。母に「教えて」とお願いを置きました。";
      res.adds.push({
        title: toTitle(clean.replace(/[？?]/g, "")) + " を教える",
        cat: "memo", when: null, whenText: "", who: "母",
        msg: "母へ。家族が知りたがっています。手すきのときに教えてください。",
      });
      return res;
    }

    // 3) ふつうの一文 → 石にする
    const w = parseWhen(clean, now);
    const cat = parseCat(clean, !!w);
    const who = parseWho(clean, me);
    const title = toTitle(clean);

    if (cat === "memo") {
      res.memos.push({ key: keywords(clean).join(""), title: title, who });
      res.reply = "おぼえ書きに、しまいました。";
      return res;
    }

    const add = {
      title, cat,
      when: w ? w.when : null,
      whenText: w ? w.whenText : "",
      who,
      msg: messageFor(who, title, me),
    };
    res.adds.push(add);
    const whenPart = w ? `${w.whenText}の` : "";
    const whoPart = who !== me ? `${who}への` : "";
    res.reply = `${whenPart}${whoPart}「${title}」を、覚えました。`;
    return res;
  }

  global.Parser = { parse, parseWhen, CATS, ymd };
})(window);
