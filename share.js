/* Zen Games シェア＋無料サンプル導線（2026-12-17強化）:
   開始画面／ゲームオーバー・クリア画面に「スコアをシェア」と
   「無料サンプル5点」CTAを追加する。全30本共通。
   設置先: #startBtn の直後 → なければ #overlay 内 → なければ #app 末尾。
   シェアURLには utm_source=share を付け、シェア流入を判別できるようにする。 */
(function () {
  "use strict";

  function slug() {
    return location.pathname.replace(/^.*\//, "").replace(/\.html$/, "") || "games";
  }

  function gameName() {
    return document.title.replace(/｜.*$/, "").trim();
  }

  function resultText() {
    var t = document.getElementById("ovTitle");
    var title = t ? t.textContent.replace(/\s+/g, " ").trim() : "";
    var isResult = /ゲームオーバー|クリア|結果|勝利|敗北|終了/.test(title);
    if (!isResult) return "";
    var el = document.getElementById("ovText");
    var body = el ? el.innerText.replace(/\s+/g, " ").trim() : "";
    // セリフ部分（——以降）は除き、スコア等の先頭部分だけ使う
    body = body.split("——")[0].trim();
    if (body.length > 80) body = body.slice(0, 80) + "…";
    return (title + (body ? "：" + body : ""));
  }

  function shareText() {
    var base = location.origin + location.pathname;
    var url = base + "?utm_source=share&utm_medium=game&utm_campaign=share&utm_content=" + slug();
    var result = resultText();
    var text = "『" + gameName() + "』" +
      (result ? " " + result + "！" : " スマホで遊べる無料ブラウザゲーム！") +
      "\n" + url + "\nAIスキル無料サンプル5点: " + location.origin + location.pathname.replace(/[^/]*$/, "") +
      "free-sample.html?utm_source=share&utm_medium=game&utm_campaign=free_sample&utm_content=" + slug() +
      "\n#ZenGames #無料ブラウザゲーム";
    return { title: gameName(), text: text, url: url };
  }

  function openShare(kind) {
    var s = shareText();
    var u = kind === "line"
      ? "https://social-plugins.line.me/lineit/share?url=" + encodeURIComponent(s.url) +
        "&text=" + encodeURIComponent(s.text)
      : "https://twitter.com/intent/tweet?text=" + encodeURIComponent(s.text);
    window.open(u, "_blank", "noopener");
  }

  function init() {
    if (document.getElementById("zenShareBtn")) return;
    var startBtn = document.getElementById("startBtn");
    var overlay = document.getElementById("overlay");
    var app = document.getElementById("app");
    if (!startBtn && !overlay && !app) return;

    var wrap = document.createElement("div");
    wrap.id = "zenShare";
    wrap.style.cssText = "display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:10px;flex:none;";

    var btn = document.createElement("button");
    btn.id = "zenShareBtn";
    btn.type = "button";
    btn.textContent = "📣 スコアをシェア";
    btn.style.cssText = "border:2px solid rgba(255,209,102,.85);background:rgba(20,16,40,.55);color:#ffd166;" +
      "font-size:15px;font-weight:800;padding:10px 22px;border-radius:999px;cursor:pointer;";

    // ゲーム→無料サンプル（従来はStore pillのみでサンプル導線がなかった）
    var sample = document.createElement("a");
    sample.id = "zenSampleCta";
    sample.href = "free-sample.html?utm_source=game&utm_medium=overlay&utm_campaign=free_sample&utm_content=" + slug();
    sample.textContent = "🎁 AIスキル無料サンプル5点";
    sample.style.cssText = "border:2px solid rgba(255,255,255,.5);background:rgba(20,16,40,.55);color:#fff;" +
      "font-size:15px;font-weight:800;padding:10px 22px;border-radius:999px;text-decoration:none;";

    var menu = document.createElement("div");
    menu.style.cssText = "display:none;gap:8px;justify-content:center;width:100%;";
    menu.style.display = "none";
    [["x", "Xでシェア"], ["line", "LINEでシェア"]].forEach(function (pair) {
      var b = document.createElement("button");
      b.type = "button";
      b.textContent = pair[1];
      b.style.cssText = "border:none;background:#ffd166;color:#3a2a10;font-size:14px;font-weight:800;" +
        "padding:9px 18px;border-radius:999px;cursor:pointer;";
      b.addEventListener("click", function () { openShare(pair[0]); });
      menu.appendChild(b);
    });

    btn.addEventListener("click", function () {
      var s = shareText();
      if (navigator.share) {
        navigator.share({ title: s.title, text: s.text, url: s.url }).catch(function () {});
      } else {
        menu.style.display = menu.style.display === "none" ? "flex" : "none";
      }
    });

    wrap.appendChild(btn);
    wrap.appendChild(sample);
    wrap.appendChild(menu);
    if (startBtn) {
      startBtn.insertAdjacentElement("afterend", wrap);
    } else if (overlay) {
      (overlay.querySelector("#panel") || overlay).appendChild(wrap);
    } else {
      app.appendChild(wrap);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
