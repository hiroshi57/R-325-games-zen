// Zen流入計測（2026-12-16導入／2026-12-21クリック計測追加／2026-12-27帰属保持改修）
// Cookieなし・個人を特定しない集計のみ。ページパス・UTM・参照元ホストだけを
// 既存ダッシュボードの /api/page-view へ送る。IP・生UAは保存されない。
// クリックはPVと混ざらないよう別パスで送る:
//   p=/click/buy        購入ボタン（buy.stripe.com へのリンク）
//   p=/click/sample-dl  無料サンプルDL（free-sample.md へのリンク）
//   p=/click/sample-next 無料サンプル「次の一手」リンク（data-track="sample-next"）
//   その他 data-track="xxx" は /click/xxx
//
// 帰属（exp/src/cat/lang）の保持:
//   ダッシュボードが保存するのは p/utm_*/ref/lang が中心のため、exp/src/cat は
//   (1) 明示パラメータ exp/src/cat として送り、(2) utm_content にも
//   "__exp-<値>__src-<値>__cat-<値>" を追記して、どちらか一方しか保存されなくても
//   落ちないようにする。元の utm_content（商品スラッグ・sample-demo等）は先頭に残す。
//   PVでもクリックでも同じ規則。クリックはリンク側の値を優先し、無ければ
//   到達時のページURLの値を引き継ぐ。同一サイト内の通常リンクには、欠けている
//   exp/src/cat/lang だけを遷移先URLへ補って、次のPVでも帰属が切れないようにする。
//   r/*.html 経由（utm_campaign=short）は src が utm_medium、cat が
//   utm_content の "-<cat>" 部分に入っているため、そこからも復元する。
// lang:
//   ?lang= → 保存済み言語設定（zen_lang）→ URLパス自体が示す言語
//   （guide/en/ や en.html 等）の順。どれも無ければ空（不明）のまま送り、
//   ja で埋めない。日本語ページへの到達＝日本語話者とは限らないため。
// verify（自己確認の除外）:
//   URLに ?verify（値は何でも可。?verify=1 等）または utm_source=verify が
//   付いた到達は、PVもクリックも送らない。同じタブ内では sessionStorage に
//   記録して以降の遷移・クリックも除外し、内部リンクへ verify=1 を補って
//   新しいタブでも除外が続くようにする。解除は ?verify=0（または off）。
//   注意: r/*.html は現状 verify を遷移先へ引き継がないため、短縮URLで
//   自己確認する場合は遷移先URLに直接 ?verify=1 を付けること。
(function () {
  try {
    if (navigator.doNotTrack === "1") return;
    var ENDPOINT = "https://dashboard-five-xi-89.vercel.app/api/page-view";
    var q = new URLSearchParams(location.search);
    var LANGS = ["ja", "en", "zh", "ko", "hi", "pt", "id", "es", "vi", "th"];
    var ref = "";
    try { ref = document.referrer ? new URL(document.referrer).host : ""; } catch (e) {}

    // --- verify除外 ---
    var verifyMode = false;
    try {
      var v = q.get("verify");
      if (v !== null) {
        if (v === "0" || v === "off" || v === "false") {
          sessionStorage.removeItem("zen_verify");
        } else {
          sessionStorage.setItem("zen_verify", "1");
        }
      }
      verifyMode = sessionStorage.getItem("zen_verify") === "1" ||
        q.get("utm_source") === "verify";
    } catch (e) {
      verifyMode = q.has("verify") || q.get("utm_source") === "verify";
    }

    function clean(val) {
      // 実験名・流入元・分類コードだけを通す（個人を特定する値を送らない）
      return val && /^[A-Za-z0-9_-]{1,32}$/.test(val) ? val : "";
    }
    function cleanLang(val) {
      return val && LANGS.indexOf(val) >= 0 ? val : "";
    }
    function pathLang() {
      // URL自体が言語を示す場合だけ（guide/en/、en.html 等）。通常ページは不明のまま
      var m = location.pathname.match(/\/(?:guide\/)?(ja|en|zh|ko|hi|pt|id|es|vi|th)(?:\/|\.html$)/);
      return m ? m[1] : "";
    }
    function storedLang() {
      try { return cleanLang(localStorage.getItem("zen_lang")); } catch (e) { return ""; }
    }
    // 1つのクエリ（ページURL or リンクURL）から帰属を取り出す
    function attribution(params) {
      var content = params.get("utm_content") || "";
      var isShort = params.get("utm_campaign") === "short";
      var cat = clean(params.get("cat"));
      if (!cat && isShort && content.indexOf("-") > 0) {
        // r/*.html: utm_content=sample-demo / shop-game / work-compare 等
        cat = clean(content.slice(content.indexOf("-") + 1));
      }
      var src = clean(params.get("src"));
      if (!src && isShort) src = clean(params.get("utm_medium")); // r/*.html: utm_medium=<src>
      return {
        exp: clean(params.get("exp")),
        src: src,
        cat: cat,
        lang: cleanLang(params.get("lang"))
      };
    }
    var pageAttr = attribution(q);
    if (!pageAttr.lang) pageAttr.lang = storedLang() || pathLang();

    // utm_content 複合化: 元の値を先頭に残し、欠けている帰属トークンだけ追記
    function compositeContent(base, attr) {
      var out = base || "";
      var tokens = [["exp", attr.exp], ["src", attr.src], ["cat", attr.cat]];
      for (var i = 0; i < tokens.length; i++) {
        var key = tokens[i][0], val = tokens[i][1];
        if (!val) continue;
        var token = key + "-" + val;
        if (out === token || out.indexOf("__" + token) >= 0) continue;
        // r/*.html由来で cat が既に元の値へ "sample-<cat>" として入っている場合は重ねない
        if (key === "cat" && base && base.slice(-(val.length + 1)) === "-" + val) continue;
        out = out ? out + "__" + token : token;
      }
      return out;
    }
    function send(params) {
      if (verifyMode) return;
      var url = ENDPOINT + "?" + params.toString();
      try {
        // 同一タブ遷移でも落ちないよう keepalive 付き fetch を優先
        if (window.fetch) {
          fetch(url, { method: "GET", mode: "no-cors", keepalive: true }).catch(function () {});
          return;
        }
      } catch (e) {}
      try { var img = new Image(); img.src = url; } catch (e) {}
    }
    function payload(path, sourceParams, attr, baseContent) {
      return new URLSearchParams({
        p: path,
        utm_source: sourceParams.get("utm_source") || "",
        utm_medium: sourceParams.get("utm_medium") || "",
        utm_campaign: sourceParams.get("utm_campaign") || "",
        utm_content: compositeContent(baseContent, attr),
        exp: attr.exp,
        src: attr.src,
        cat: attr.cat,
        ref: ref,
        lang: attr.lang
      });
    }

    // --- ページビュー ---
    send(payload(location.pathname, q, pageAttr, q.get("utm_content") || ""));

    // --- クリック計測＋内部リンクへの帰属引き継ぎ ---
    document.addEventListener("click", function (e) {
      try {
        var a = e.target && e.target.closest ? e.target.closest("a[href]") : null;
        if (!a) return;
        var href = a.getAttribute("href") || "";
        var linkUrl = null, lq = new URLSearchParams();
        try { linkUrl = new URL(a.href, location.href); lq = linkUrl.searchParams; } catch (err) {}

        // 遷移先が verify 指定、または自己確認モードなら計測しない
        var linkVerify = lq.has("verify") &&
          ["0", "off", "false"].indexOf(lq.get("verify")) < 0;

        // 同一サイト内の通常ページへのリンクには、欠けている帰属だけ補う
        // （外部・決済・ダウンロード・ページ内アンカーは触らない）
        var isInternalPage = href.charAt(0) !== "#" && linkUrl && linkUrl.origin === location.origin &&
          (/\.html?$/.test(linkUrl.pathname) || /\/$/.test(linkUrl.pathname));
        if (isInternalPage) {
          var changed = false;
          var keys = ["exp", "src", "cat", "lang"];
          for (var i = 0; i < keys.length; i++) {
            if (pageAttr[keys[i]] && !linkUrl.searchParams.has(keys[i])) {
              linkUrl.searchParams.set(keys[i], pageAttr[keys[i]]);
              changed = true;
            }
          }
          if (verifyMode && !linkUrl.searchParams.has("verify")) {
            linkUrl.searchParams.set("verify", "1");
            changed = true;
          }
          if (changed) { a.href = linkUrl.toString(); lq = linkUrl.searchParams; }
        }
        if (verifyMode || linkVerify) return;

        var path = null;
        var dt = a.getAttribute("data-track");
        if (dt && /^[a-z0-9-]{1,32}$/.test(dt)) {
          path = "/click/" + dt;
        } else if (href.indexOf("exp-sample-next") >= 0) {
          path = "/click/sample-next";
        } else if (href.indexOf("buy.stripe.com") >= 0) {
          path = "/click/buy";
        } else if (href.indexOf("free-sample.md") >= 0) {
          path = "/click/sample-dl";
        }
        if (!path) return;

        // リンク側の帰属を優先し、欠けている分は到達時の帰属で埋める
        var linkAttr = attribution(lq);
        var attr = {
          exp: linkAttr.exp || pageAttr.exp,
          src: linkAttr.src || pageAttr.src,
          cat: linkAttr.cat || pageAttr.cat,
          lang: linkAttr.lang || pageAttr.lang
        };
        // UTMもリンク優先・ページで補完（内部リンクのutm_*が無い場合に流入元を失わない）
        var merged = new URLSearchParams();
        ["utm_source", "utm_medium", "utm_campaign"].forEach(function (k) {
          merged.set(k, lq.get(k) || q.get(k) || "");
        });
        // 元の utm_content はリンク側のものだけ（到達ページの値をクリック先の
        // 内容として誤記しない）。無ければ帰属トークンだけで構成される
        var base = lq.get("utm_content") || lq.get("client_reference_id") || "";
        send(payload(path, merged, attr, base));
      } catch (err) {}
    }, true);
  } catch (e) {}
})();
