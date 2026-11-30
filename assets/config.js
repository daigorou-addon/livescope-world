// LiveScope WORLD の接続設定
// Supabase プロジェクトの URL と anon キーを、ここに入れてください。
// （この2つは公開しても問題ない値です。読み取りは RLS の SELECT 専用
//   ポリシーで守られています。service_role キーは絶対に書かないこと）
// 場所: Supabase ダッシュボード → Settings → API
//   - Project URL  → SUPABASE_URL
//   - anon public  → SUPABASE_ANON_KEY
window.WORLD_CONFIG = {
  SUPABASE_URL: "https://issxkdcsernzwlvwgzug.supabase.co",
  SUPABASE_ANON_KEY: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imlzc3hrZGNzZXJuendsdndnenVnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYwMDgxODAsImV4cCI6MjExMTU4NDE4MH0.qkcqnc_kfU7eCkfUZaLAzlJ4zUTd3aJ4lBMXMegAu1k",
  name: "LiveScope WORLD",
  pollSec: 120,
};
// app.js / streamer.js は SITE_CONFIG の名前で参照する
window.SITE_CONFIG = window.WORLD_CONFIG;
