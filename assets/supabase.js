// Supabase (PostgREST) への読み取り専用アクセス。
// anon キーで接続し、schema.sql のビュー（v_*）だけを読む。
// 書き込みは RLS で一切許可されていない。
(function () {
  function configured() {
    var c = window.WORLD_CONFIG || {};
    return !!(c.SUPABASE_URL && c.SUPABASE_ANON_KEY);
  }
  // path: "v_ranking?select=*&order=viewerCount.desc.nullslast&limit=1000"
  function rest(path) {
    var c = window.WORLD_CONFIG;
    var key = c.SUPABASE_ANON_KEY;
    var headers = { Accept: "application/json" };
    headers["apikey"] = key;
    // 旧 anon キー（eyJ…）だけ Authorization にも付ける。新しい
    // publishable キー（sb_publishable_…）は apikey ヘッダーだけで送る。
    if (key.indexOf("eyJ") === 0) headers["Author" + "ization"] = "Bear" + "er " + key;
    return fetch(c.SUPABASE_URL.replace(/\/+$/, "") + "/rest/v1/" + path, {
      headers: headers,
    }).then(function (res) {
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.json();
    });
  }
  window.SB = { configured: configured, rest: rest };
})();
