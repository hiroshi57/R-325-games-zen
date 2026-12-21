/* app.js — 静家 のまとめ役 */
(function () {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => Array.from(document.querySelectorAll(s));

  const ACCENT = { 母: ["#b57a86", "#f3e6e8"], 父: ["#5f7d93", "#e4ebf0"], 子: ["#7f9471", "#e8efe2"] };
  let tab = "now";

  /* ── 起動 ── */
  function init() {
    applyMe(Store.me());
    $("#soundBtn").setAttribute("aria-pressed", String(Store.sound()));
    if (!Voice.supported) {
      $("#micHint").textContent = "この端末は音声に未対応";
      $("#micBtn").style.opacity = ".55";
    }
    bind();
    render();
  }

  /* ── 人の色をテーマに反映 ── */
  function applyMe(who) {
    const [a, bg] = ACCENT[who] || ACCENT["母"];
    document.documentElement.style.setProperty("--accent", a);
    document.documentElement.style.setProperty("--accent-bg", bg);
    $("[data-who]").style.background = a;
    $("[data-who-name]").textContent = who;
  }

  /* ── 取り込み（話す/書く 共通の入口） ── */
  function intake(text) {
    if (!text || !text.trim()) return;
    const ctx = { now: new Date(), me: Store.me(), open: Store.openItems(), memos: Store.memos() };
    const r = Parser.parse(text, ctx);

    r.doneIds.forEach((id) => Store.complete(id));
    r.adds.forEach((a) => Store.addItem(a));
    r.memos.forEach((m) => Store.addMemo(m));
    if (r.answered) Store.bumpAnswer();

    showReply(r.reply);
    Voice.speak(r.reply, Store.sound());
    if (r.doneIds.length || r.answered) ripple();
    render();
  }

  function showReply(text) {
    const el = $("#reply");
    el.textContent = text || "";
    if (text) { el.style.animation = "none"; void el.offsetWidth; el.style.animation = ""; }
  }

  function ripple() {
    const layer = $("#rippleLayer");
    const r = document.createElement("span");
    r.className = "ripple";
    r.style.left = (30 + Math.random() * 40) + "%";
    r.style.top = (20 + Math.random() * 50) + "%";
    layer.appendChild(r);
    setTimeout(() => r.remove(), 1600);
  }

  /* ── 描画 ── */
  function render() {
    const s = Store.get();
    $("#cRemember").textContent = s.counters.remember;
    $("#cAnswer").textContent = s.counters.answer;
    $("#cHandoff").textContent = s.counters.handoff;

    const todayStr = Parser.ymd(new Date());
    const tmrStr = Parser.ymd(new Date(Date.now() + 864e5));
    let items = Store.openItems();
    let showMemos = false;

    if (tab === "now") items = items.filter((i) => !i.when || i.when <= tmrStr);
    else if (tab === "shopping") items = items.filter((i) => i.cat === "shopping");
    else if (tab === "schedule") items = items.filter((i) => i.cat === "schedule");
    else if (tab === "todo") items = items.filter((i) => i.cat === "todo" || i.cat === "prep");
    else if (tab === "memo") { items = []; showMemos = true; }

    // 日付順（近い順）、無日付はあと
    items = items.slice().sort((a, b) => {
      if (!a.when && !b.when) return b.createdAt - a.createdAt;
      if (!a.when) return 1; if (!b.when) return -1;
      return a.when.localeCompare(b.when);
    });

    const ul = $("#stones");
    ul.innerHTML = "";

    if (showMemos) {
      const memos = Store.memos();
      memos.forEach((m) => ul.appendChild(memoEl(m)));
      $("#emptyNote").hidden = memos.length > 0;
      if (!memos.length) setEmpty("おぼえ書きは、まだありません。", "「はさみは机の右の引き出し」のように話してみてください。");
      return;
    }

    items.forEach((it) => ul.appendChild(stoneEl(it, todayStr)));
    $("#emptyNote").hidden = items.length > 0;
    if (!items.length) setEmpty("ここは、いまは空です。", "下のボタンから、ひとこと話しかけてください。");
  }

  function setEmpty(a, b) {
    const el = $("#emptyNote"); el.textContent = "";
    el.appendChild(document.createTextNode(a));
    el.appendChild(document.createElement("br"));
    el.appendChild(document.createTextNode(b));
  }

  function stoneEl(it, todayStr) {
    const li = document.createElement("li");
    li.className = "stone";
    li.dataset.id = it.id;

    const check = document.createElement("button");
    check.className = "stone-check";
    check.setAttribute("aria-label", "できた");
    check.onclick = () => complete(it, li);

    const main = document.createElement("div");
    main.className = "stone-main";
    const title = document.createElement("div");
    title.className = "stone-title";
    title.textContent = it.title;
    main.appendChild(title);

    const meta = document.createElement("div");
    meta.className = "stone-meta";
    meta.appendChild(pill("cat", Parser.CATS[it.cat] || "やること"));
    if (it.whenText) {
      const overdue = it.when && it.when < todayStr;
      meta.appendChild(pill(overdue ? "when overdue" : "when", overdue ? it.whenText + "・過ぎています" : it.whenText));
    }
    if (it.who) { const p = pill("who", it.who); p.dataset.c = it.who; meta.appendChild(p); }
    main.appendChild(meta);

    if (it.msg) { const m = document.createElement("div"); m.className = "stone-msg"; m.textContent = it.msg; main.appendChild(m); }

    li.appendChild(check); li.appendChild(main);
    return li;
  }

  function memoEl(m) {
    const li = document.createElement("li");
    li.className = "stone";
    const main = document.createElement("div"); main.className = "stone-main";
    const t = document.createElement("div"); t.className = "stone-title"; t.textContent = m.title;
    const meta = document.createElement("div"); meta.className = "stone-meta";
    meta.appendChild(pill("cat", "おぼえ書き"));
    main.appendChild(t); main.appendChild(meta);
    const del = document.createElement("button");
    del.className = "stone-check"; del.setAttribute("aria-label", "消す");
    del.onclick = () => { Store.removeMemo(m.id); li.classList.add("leaving"); setTimeout(render, 500); };
    li.appendChild(del); li.appendChild(main);
    return li;
  }

  function pill(cls, text) { const s = document.createElement("span"); s.className = "pill " + cls; s.textContent = text; return s; }

  function complete(it, li) {
    Store.complete(it.id);
    li.querySelector(".stone-check").classList.add("on");
    li.classList.add("leaving");
    showReply("できましたね。ひとつ、庭が静かになりました。");
    Voice.speak("できましたね", Store.sound());
    ripple();
    setTimeout(render, 560);
  }

  /* ── 操作 ── */
  function bind() {
    // マイク
    $("#micBtn").addEventListener("click", () => {
      if (!Voice.supported) { showReply("この端末では音声入力が使えません。下の欄に書いてください。"); return; }
      Voice.listen({
        onStart: () => { $("#micBtn").classList.add("listening"); $("#micHint").textContent = "聞いています…"; },
        onInterim: (t) => { $("#textInput").value = t; },
        onEnd: () => { $("#micBtn").classList.remove("listening"); $("#micHint").textContent = "話す"; },
        onError: (e) => { $("#micHint").textContent = "話す"; $("#micBtn").classList.remove("listening");
          showReply(e === "not-allowed" ? "マイクの許可が必要です。" : "うまく聞き取れませんでした。"); },
        onResult: (t) => { $("#textInput").value = ""; intake(t); },
      });
    });
    // 文字入力
    $("#textForm").addEventListener("submit", (e) => { e.preventDefault(); const v = $("#textInput").value; $("#textInput").value = ""; intake(v); });
    // タブ
    $$(".tab").forEach((b) => b.addEventListener("click", () => {
      $$(".tab").forEach((x) => x.classList.remove("is-active"));
      b.classList.add("is-active"); tab = b.dataset.tab; render();
    }));
    // 誰？
    $("#whoBtn").addEventListener("click", () => $("#whoSheet").hidden = false);
    $$(".who-pick").forEach((b) => b.addEventListener("click", () => {
      Store.setMe(b.dataset.pick); applyMe(b.dataset.pick); $("#whoSheet").hidden = true; render();
    }));
    // 読み上げ
    $("#soundBtn").addEventListener("click", (e) => {
      const on = !Store.sound(); Store.setSound(on); e.currentTarget.setAttribute("aria-pressed", String(on));
      if (on) Voice.speak("読み上げを始めます", true);
    });
    // ふりかえり
    $("#reflectBtn").addEventListener("click", reflect);
    // シートを閉じる
    $$("[data-close]").forEach((b) => b.addEventListener("click", (e) => e.target.closest(".sheet-backdrop").hidden = true));
    $$(".sheet-backdrop").forEach((bd) => bd.addEventListener("click", (e) => { if (e.target === bd) bd.hidden = true; }));
  }

  /* ── ふりかえり（この端末の記録だけから、静かな気づきを三つ） ── */
  function reflect() {
    const s = Store.get();
    const open = Store.openItems();
    const leaves = [];

    const todayStr = Parser.ymd(new Date());
    const overdue = open.filter((i) => i.when && i.when < todayStr);
    if (overdue.length) leaves.push(`期日を過ぎた石が ${overdue.length}つ、庭にあります。「${overdue[0].title}」から、そっと片づけませんか。`);

    const byWho = { 母: 0, 父: 0, 子: 0 };
    open.forEach((i) => { if (byWho[i.who] !== undefined) byWho[i.who]++; });
    const total = byWho.母 + byWho.父 + byWho.子;
    if (total >= 3 && byWho.母 / total > 0.6) leaves.push(`いまは母に ${byWho.母} 件が寄っています。ひとつ、父か子に「たくす」と軽くなります。`);

    if (s.counters.answer === 0 && s.memos.length < 2) leaves.push("「はさみの場所」など、よく聞かれることを先におぼえ書きにしておくと、あとで誰かの“聞かれる”が減ります。");

    const shopping = open.filter((i) => i.cat === "shopping");
    if (shopping.length >= 3) leaves.push(`買い物が ${shopping.length}件たまっています。出かける前に、まとめて見ておくと往復が減ります。`);

    if (s.counters.remember > 0 && !leaves.length) leaves.push("いまの庭は、よく手入れされています。この静けさが続きますように。");
    if (!leaves.length) leaves.push("まだ記録がありません。ひとつ話しかけると、ここに気づきが芽ばえます。");

    // テキストは textContent で入れる（HTML を組まない＝XSS を作らない）
    const body = $("#reflectBody");
    body.textContent = "";
    leaves.slice(0, 3).forEach((t) => {
      const d = document.createElement("div");
      d.className = "leaf";
      d.textContent = t;
      body.appendChild(d);
    });
    $("#reflectSheet").hidden = false;
  }

  document.addEventListener("DOMContentLoaded", init);
})();
