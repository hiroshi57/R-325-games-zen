// Zen流入計測（2026-12-16導入／2026-12-21クリック計測追加）
// Cookieなし・個人を特定しない集計のみ。ページパス・UTM・参照元ホストだけを
// 既存ダッシュボードの /api/page-view へ送る。IP・生UAは保存されない。
// クリックはPVと混ざらないよう別パスで送る:
//   p=/click/buy        購入ボタン（buy.stripe.com へのリンク）
//   p=/click/sample-dl  無料サンプルDL（free-sample.md へのリンク）
//   p=/click/sample-next 無料サンプル「次の一手」リンク（data-track="sample-next"）
// utm_content には商品スラッグ（client_reference_id）や実験パラメータ
// （exp-sample-next-*）が入る。個人を特定する値は送らない。
(function () {
  try {
    if (navigator.doNotTrack === "1") return;
    var ENDPOINT = "https://dashboard-five-xi-89.vercel.app/api/page-view";
    var q = new URLSearchParams(location.search);
    var ref = "";
    try { ref = document.referrer ? new URL(document.referrer).host : ""; } catch (e) {}
    function lang() {
      try { return q.get("lang") || localStorage.getItem("zen_lang") || "ja"; }
      catch (e) { return q.get("lang") || "ja"; }
    }
    function send(params) {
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
    // --- ページビュー（従来どおり） ---
    send(new URLSearchParams({
      p: location.pathname,
      utm_source: q.get("utm_source") || "",
      utm_medium: q.get("utm_medium") || "",
      utm_campaign: q.get("utm_campaign") || "",
      utm_content: q.get("utm_content") || (q.get("exp") ? "exp-" + q.get("exp") : "") || (q.get("src") ? "src-" + q.get("src") : ""),
      ref: ref,
      lang: lang()
    }));
    // --- クリック計測 ---
    document.addEventListener("click", function (e) {
      try {
        var a = e.target && e.target.closest ? e.target.closest("a[href]") : null;
        if (!a) return;
        var href = a.getAttribute("href") || "";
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
        var lq = new URLSearchParams();
        try { lq = new URL(a.href, location.href).searchParams; } catch (err) {}
        send(new URLSearchParams({
          p: path,
          utm_source: lq.get("utm_source") || q.get("utm_source") || "",
          utm_medium: lq.get("utm_medium") || q.get("utm_medium") || "",
          utm_campaign: lq.get("utm_campaign") || q.get("utm_campaign") || "",
          utm_content: lq.get("utm_content") || lq.get("client_reference_id") || q.get("utm_content") || "",
          ref: ref,
          lang: lang()
        }));
      } catch (err) {}
    }, true);
  } catch (e) {}
})();
