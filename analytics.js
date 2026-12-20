// Zen流入計測（2026-12-16導入）
// Cookieなし・個人を特定しない集計のみ。ページパス・UTM・参照元ホストだけを
// 既存ダッシュボードの /api/page-view へ送る。IP・生UAは保存されない。
(function () {
  try {
    if (navigator.doNotTrack === "1") return;
    var q = new URLSearchParams(location.search);
    var ref = "";
    try { ref = document.referrer ? new URL(document.referrer).host : ""; } catch (e) {}
    var params = new URLSearchParams({
      p: location.pathname,
      utm_source: q.get("utm_source") || "",
      utm_medium: q.get("utm_medium") || "",
      utm_campaign: q.get("utm_campaign") || "",
      utm_content: q.get("utm_content") || "",
      ref: ref,
      lang: q.get("lang") || localStorage.getItem("zen_lang") || "ja"
    });
    var img = new Image();
    img.src = "https://dashboard-five-xi-89.vercel.app/api/page-view?" + params.toString();
  } catch (e) {}
})();
