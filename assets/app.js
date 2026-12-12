var _jw=document.getElementById("jsWarn"); if(_jw) _jw.style.display="none";
const SVC={twitch:{label:"Twitch",color:"#9146FF",fg:"#fff"},kick:{label:"Kick",color:"#000000",fg:"#53FC18"}};
const svcName=s=> (SVC[s]&&SVC[s].label)||s;
const $=s=>document.querySelector(s);
document.addEventListener("error",e=>{ const g=e.target; if(!g||g.tagName!=="IMG")return; const fb=g.getAttribute("data-fb"); if(fb&&g.src!==fb){ g.src=fb; g.removeAttribute("data-fb"); return; } const d=document.createElement("div"); d.className="nothumb"; d.textContent="NO IMAGE"; if(g.classList.contains("rthumb")){ d.style.width="56px"; d.style.height="42px"; d.style.fontSize="8px"; d.style.borderRadius="6px"; } g.replaceWith(d); },true); const T=k=>window.I18N.t(k); const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let allStreams=[], state={service:"",q:"",sort:"viewers",cat:"",minV:0};
function card(s){return `<article class="card">
${s.thumbnailUrl?`<img loading="lazy" src="${esc(s.thumbnailUrl)}" alt="">`:`<div class="nothumb">NO IMAGE</div>`}
<div class="b">
<div class="title">${esc(s.title||s.name)}</div>
<div class="meta"><span class="badge" style="background:${(SVC[s.service]&&SVC[s.service].color)||"#666"};color:${(SVC[s.service]&&SVC[s.service].fg)||"#fff"}">${esc(svcName(s.service))}</span>
${s.title?`<span>${esc(s.name)}</span>`:""}<span class="${s.isLive?"live":"off"}">${s.isLive?"● "+T("live"):T("offline")}</span>
${s.viewerCount!=null?`<span>👁 ${s.viewerCount.toLocaleString()}</span>`:""}
${s.startedAt?`<span>${T("startedAt")} ${fmtDT(s.startedAt)}</span>`:""}</div>
<div class="actions"><a class="btn" href="streamer.html?id=${s.id}">${T("detail")}</a><a class="btn" href="${esc(s.profileUrl)}" target="_blank" rel="noopener">${T("watch")}</a></div></div></article>`}
function fillCats(){ const sel=$("#catFilter"); if(!sel) return; const cats=[...new Set(allStreams.map(s=>s.category).filter(Boolean))].sort();
 const cur=sel.value; sel.innerHTML=`<option value="">${T("catAll")}</option>`+cats.map(c=>`<option value="${esc(c)}">${esc(c)}</option>`).join(""); sel.value=[...sel.options].some(o=>o.value===cur)?cur:""; state.cat=sel.value; }
function render(){ fillCats(); let list=allStreams.filter(s=>(!state.service||s.service===state.service)&&(!state.cat||s.category===state.cat)&&((s.viewerCount==null?0:s.viewerCount)>=state.minV)&&(!state.q||(s.name+s.title).toLowerCase().includes(state.q.toLowerCase())));
 list.sort((a,b)=> state.sort==="newest"? (new Date(b.startedAt||0)-new Date(a.startedAt||0)) : ((b.viewerCount==null?-1:b.viewerCount)-(a.viewerCount==null?-1:a.viewerCount)));
 const gd=$("#grid"); if(gd){ gd.innerHTML=list.map(card).join(""); $("#empty").textContent=list.length?"":T("empty"); } }
let lastStatusAt=0;
let lastUpd=null; function paintUpd(){ const el=$("#updatedAt"); if(el) el.textContent = lastUpd? (T("lastUpdated")+": "+lastUpd+" ("+T("updateCycle")+")") : ""; }
async function load(){try{ const rows=await SB.rest("v_status?select=service,ok,detail,ran_at,ok_at");
  const j={services:{}}; let latest=0;
  for(const r of rows||[]){ j.services[r.service]={ok:!!r.ok, detail:r.detail||"", ranAt:r.ran_at||null, okAt:r.ok_at||null}; const t=r.ran_at?new Date(r.ran_at).getTime():0; if(t>latest) latest=t; }
  if(latest) j.generatedAt=new Date(latest).toISOString();
  allStreams=[];
  if(j.generatedAt){ const d=new Date(j.generatedAt); if(!isNaN(d)) lastUpd=(d.getMonth()+1)+"/"+d.getDate()+" "+String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0"); } paintUpd();
  const st=(Date.now()-lastStatusAt>5*60*1000)? j : null; if(st) lastStatusAt=Date.now();
  if(st){const un=["twitch","kick"].filter(k=>!st.services||!st.services[k]).map(k=>(SVC[k]&&SVC[k].label)||k);
   const stale=Object.entries(st.services||{}).filter(([,v])=>!v.ok||!v.okAt||Date.now()-new Date(v.okAt).getTime()>30*60*1000).map(([k])=>svcName(k));
   $("#statusBar").innerHTML=(un.length?`<div class="notice">${T("apiUnset")}: ${un.join(" / ")} — ${T("apiUnsetNote")}</div>`:"")+(stale.length?`<div class="notice">${esc(T("syncStale").replace("{svc}",stale.join(" / ")))}</div>`:"");}
 }catch(e){$("#statusBar").innerHTML=`<div class="notice">${T("apiFail")}</div>`; allStreams=[];}
 render();}
/* FC2 access-restriction badge (login / points / paid), shared by the
   ranking rows and the history rows. Open streams get no badge. */
function accBadge(x){ return ""; }
let rankPage=0, rankRows=[];
let rankSvc="", rankLang="", rankLangFix=false, rankCat="", rankCatSig="", rankCatFix=false, rankAcc="";
/* The service chips follow (rankSvc, rankLang): the flag chip of a service is lit exactly when
   that service is picked AND the language is ja. The flag chips are the only language control:
   the stream-language select was removed when collection went Japanese-only (owner, 2026-11-30). */
function paintRankChips(){ document.querySelectorAll("[data-ranksvc]").forEach(b=>{ b.classList.toggle("on", b.dataset.ranksvc===rankSvc); }); }
/* Stream-language normalisation for the front (mirrors the fetcher's
   normLang): fold provider language values to a primary code. */
const LANGNAMES={japanese:"ja",english:"en",spanish:"es",portuguese:"pt",korean:"ko",french:"fr",german:"de",russian:"ru",italian:"it",turkish:"tr",arabic:"ar",chinese:"zh",espanol:"es",castellano:"es"};
const LANGDISPLAY={en:"English",es:"Español",pt:"Português",ja:"日本語",ko:"한국어",fr:"Français",de:"Deutsch",ru:"Русский",it:"Italiano",tr:"Türkçe",ar:"العربية",zh:"中文"};
function normLangFront(v){ if(!v) return ""; let s=String(v).trim().toLowerCase().replace(/_/g,"-"); if(LANGNAMES[s]) return LANGNAMES[s]; s=s.split("-")[0]; if(LANGNAMES[s]) return LANGNAMES[s]; return s; }
let rankDataCache=null, rankDataAt=0;
async function rankData(){ if(rankDataCache && Date.now()-rankDataAt<60000) return rankDataCache; try{ const rows=await SB.rest("v_ranking?select=id,service,%22externalId%22,name,%22profileUrl%22,%22avatarUrl%22,%22thumbnailUrl%22,title,%22viewerCount%22,category,language&order=%22viewerCount%22.desc.nullslast&limit=1000"); let prev=null; try{ prev=await SB.rest("v_ranking_prev?select=id,service,%22viewerCount%22,category,language&order=%22viewerCount%22.desc.nullslast&limit=1000"); }catch(e){ prev=null; } if(!Array.isArray(prev)) prev=null; rankDataCache={ranking:rows||[],prev,facets:{languages:[],categories:{}}}; rankDataAt=Date.now(); }catch(e){ if(!rankDataCache) rankDataCache={ranking:[],prev:null,facets:{languages:[]}}; } return rankDataCache; }
async function loadRanking(){ const j=await rankData(); paintRankChips();
 const all=j.ranking||[];
 // Stream-language select: options come from the live data (counts
 // within the current service scope). Default is all languages.
 const scope=all.filter(x=>!rankSvc||x.service===rankSvc);
 const langCounts=new Map(); for(const x of scope){ const lc=normLangFront(x.language); if(lc) langCounts.set(lc,(langCounts.get(lc)||0)+1); }
 const langList=[...langCounts.entries()].map(([code,count])=>({code,count})).sort((a,b)=>b.count-a.count);
 const lsel=$("#rankLang");
 if(lsel){ if(rankLang && !langCounts.has(rankLang)) rankLang="";
  lsel.innerHTML=`<option value="">${T("langAll")}</option>`+langList.map(l=>`<option value="${esc(l.code)}">${esc(LANGDISPLAY[l.code]||l.code)} (${l.count})</option>`).join("");
  lsel.value=rankLang; }
 const filtered=scope.filter(x=>!rankLang||normLangFront(x.language)===rankLang);
 // Category select: only when a single service is chosen (base rule).
 const sel=$("#rankCat");
 if(sel){ if(!rankSvc){ sel.disabled=true; sel.innerHTML=`<option value="">${T("catNeedSvc")}</option>`; sel.value=""; rankCat=""; }
  else { const cc=new Map(); for(const x of filtered){ if(x.category) cc.set(x.category,(cc.get(x.category)||0)+1); }
   const cats=[...cc.entries()].map(([name,count])=>({name,count})).sort((a,b)=>b.count-a.count);
   sel.disabled=false; sel.innerHTML=`<option value="">${T("catAll")}</option>`+cats.map(c=>`<option value="${esc(c.name)}">${esc(c.name)} (${c.count})</option>`).join("");
   if(rankCat && !cc.has(rankCat)) rankCat=""; sel.value=rankCat; } }
 rankRows=filtered.filter(x=>!rankCat||x.category===rankCat).slice(0, 300);
 // Rank movement (2026-12-02): recompute the same filtered ranking
 // from the previous cycle's rows and attach each row's previous rank.
 { if(j.prev){ const pr=j.prev.filter(x=>(!rankSvc||x.service===rankSvc)&&(!rankLang||normLangFront(x.language)===rankLang)&&(!rankCat||x.category===rankCat)).slice().sort((a,b)=>(b.viewerCount||0)-(a.viewerCount||0)).slice(0,300);
   const pm=new Map(); let rnk=0, pv=null; pr.forEach((x,i)=>{ if(pv===null||x.viewerCount!==pv){ rnk=i+1; pv=x.viewerCount; } pm.set(x.id, rnk); });
   for(const x of rankRows) x.prevRank=pm.has(x.id)?pm.get(x.id):null; } }
 const capNote=$("#rankCapNote"); if(capNote){ capNote.textContent=T("rankTop300"); capNote.style.display=""; }
 if(rankPage>0 && rankPage*50>=rankRows.length) rankPage=0;
 renderRankPage();}
/* Rank movement vs the previous check (~10 min ago), beside the rank
   number on the same line so row height never changes (2026-12-02). */
function mvHtml(prevRank, rk){ if(prevRank===undefined) return ""; if(prevRank===null) return `<span class="mv new">NEW</span>`; const d=prevRank-rk; if(d>0) return `<span class="mv up">▲${d}</span>`; if(d<0) return `<span class="mv dn">▼${-d}</span>`; return `<span class="mv sm">―</span>`; }
function renderRankPage(){ const rows=rankRows.slice(rankPage*50, rankPage*50+50); const off=rankPage*50;
 // Shared ranks for tied viewer counts (competition ranking, owner
 // decision 2026-11-30): a row's rank is 1 + the number of rows
 // strictly above it, so tied rows show the same number and the
 // following rank skips ahead. Computed from the top of the list
 // so a tie straddling a page break keeps one rank on both pages.
 const ranks=[]; for(let gi=0; gi<off+rows.length; gi++){ ranks.push(gi>0 && (rankRows[gi].viewerCount||0)===(rankRows[gi-1].viewerCount||0) ? ranks[gi-1] : gi+1); }
 $("#rankBody").innerHTML=rows.map((x,i)=>{ const rk=ranks[off+i]; const alt=i%2?" alt":""; const det=`<a class="btn sm" href="streamer.html?id=${x.id}">${T("detail")}</a>`; const accB=accBadge(x); return `<tr class="pair${alt}"><td><span class="medal ${rk<=3?"m"+rk:""}">${rk}</span>${mvHtml(x.prevRank, rk)}</td><td><a class="sname" href="${esc(x.profileUrl)}" target="_blank" rel="noopener">${x.thumbnailUrl?`<img class="rthumb" loading="lazy" src="${esc(x.thumbnailUrl)}" alt="">`:'<span class="nothumb" style="width:56px;height:42px;font-size:8px;border-radius:6px">NO IMAGE</span>'}<span class="snm">${esc(x.name)}</span></a></td><td><span class="badge" style="background:${(SVC[x.service]&&SVC[x.service].color)||"#666"};color:${(SVC[x.service]&&SVC[x.service].fg)||"#fff"}">${esc(svcName(x.service))}</span></td><td class="ttitle">${esc(x.title||"")}${accB}</td><td class="vcell"><span class="vcount">${x.viewerCount!=null?x.viewerCount.toLocaleString():"—"}</span></td><td>${det}</td></tr><tr class="subrow${alt}"><td class="ttitle" colspan="4">${esc(x.title||"")}</td><td>${det}</td></tr>`; }).join("");
 const pg=$("#rankPager"); if(pg){ const pages=Math.max(1, Math.ceil(rankRows.length/50));
  pg.innerHTML = pages>1 ? `${rankPage>0?`<button class="btn" id="rkPrev">${T("prev")}</button>`:""}<span style="color:var(--muted);font-size:13px">${rankPage+1} / ${pages}</span>${rankPage<pages-1?`<button class="btn" id="rkNext">${T("next")}</button>`:""}` : "";
  const pv=$("#rkPrev"), nx=$("#rkNext"); if(pv) pv.onclick=()=>{ rankPage--; renderRankPage(); }; if(nx) nx.onclick=()=>{ rankPage++; renderRankPage(); }; } }
let histRows=[], histSvc="", histJa=false, histLive="", histPage=0;
let histDataCache=null;
async function loadHistory(){ if(!histDataCache){ try{ const rows=await SB.rest("v_history?select=*&order=started_at.desc&limit=600"); histDataCache=rows||[]; }catch(e){ histDataCache=[]; } }
 histRows=histDataCache.filter(h=>(!histSvc||h.service===histSvc)&&(!histLive||(histLive==="live"?!h.ended_at:!!h.ended_at))); renderHistory();}
function renderHistory(){ const fmt=d=>{ if(!d) return "—"; const dt=new Date(d); if(window.innerWidth<=900) return (dt.getMonth()+1)+"/"+dt.getDate()+" "+String(dt.getHours()).padStart(2,"0")+":"+String(dt.getMinutes()).padStart(2,"0"); return dt.toLocaleDateString()+"<br>"+dt.toLocaleTimeString(); }; const dur=s=>s==null?"—":Math.floor(s/3600)+"h "+Math.floor(s%3600/60)+"m";
 const rows=histRows.slice(histPage*50, histPage*50+50);
 $("#histBody").innerHTML=rows.map((h,hi)=>{ const alt=hi%2?" alt":""; const det=`<a class="btn sm" href="streamer.html?id=${h.streamer_id}">${T("detail")}</a>`; let tu=(h.service==="twitch"&&h.ended_at&&h.avatar_url)?h.avatar_url:h.thumbnail_url; const fbA=(h.avatar_url&&tu!==h.avatar_url)?h.avatar_url:null; const thumb=tu?`<img class="rthumb" loading="lazy" src="${esc(tu)}"${fbA?` data-fb="${esc(fbA)}"`:""} alt="">`:'<span class="nothumb" style="width:56px;height:42px;font-size:8px;border-radius:6px">NO IMAGE</span>'; return `<tr class="pair${alt}"><td><span class="st ${h.ended_at?"st-off":"st-on"}">${h.ended_at?"OFFLINE":"ONLINE"}</span></td><td>${thumb}</td><td><a class="sname" href="${esc(h.profile_url||"#")}" target="_blank" rel="noopener"><span class="snm">${esc(h.display_name)}</span></a></td><td><span class="badge" style="background:${(SVC[h.service]&&SVC[h.service].color)||"#666"};color:${(SVC[h.service]&&SVC[h.service].fg)||"#fff"}">${esc(svcName(h.service))}</span></td><td class="ttitle">${esc(h.title||"")}${accBadge(h)}</td><td class="dtcell">${fmt(h.started_at)}</td><td class="dtcell">${fmt(h.ended_at)}</td><td>${dur(h.durationSec)}</td><td>${det}</td></tr><tr class="subrow${alt}"><td class="ttitle" colspan="7">${esc(h.title||"")}</td><td>${det}</td></tr>`; }).join("");
 const pg=$("#histPager"); if(pg){ const pages=Math.max(1, Math.ceil(histRows.length/50));
  pg.innerHTML = pages>1 ? `${histPage>0?`<button class="btn" id="hsPrev">${T("prev")}</button>`:""}<span style="color:var(--muted);font-size:13px">${histPage+1} / ${pages}</span>${histPage<pages-1?`<button class="btn" id="hsNext">${T("next")}</button>`:""}` : "";
  const pv=$("#hsPrev"), nx=$("#hsNext"); if(pv) pv.onclick=()=>{ histPage--; renderHistory(); }; if(nx) nx.onclick=()=>{ histPage++; renderHistory(); }; } }
document.querySelectorAll("[data-histsvc]").forEach(b=>b.onclick=()=>{ document.querySelectorAll("[data-histsvc]").forEach(x=>x.classList.remove("on")); b.classList.add("on"); histSvc=b.dataset.histsvc; histJa=b.dataset.histja==="1"; histPage=0; loadHistory(); });
document.querySelectorAll("[data-histlive]").forEach(b=>b.onclick=()=>{ document.querySelectorAll("[data-histlive]").forEach(x=>x.classList.remove("on")); b.classList.add("on"); histLive=b.dataset.histlive; histPage=0; loadHistory(); });
function durText(ms){ if(ms==null||isNaN(ms)||ms<0) return "-"; const m=Math.floor(ms/60000); const h=Math.floor(m/60); return h>0? h+T("durH")+(m%60)+T("durM") : m+T("durM"); }
function fmtDT(x){ if(!x) return ""; const d=new Date(x); if(isNaN(d)) return String(x).slice(0,16); return (d.getMonth()+1)+"/"+d.getDate()+" "+String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0"); }
function statsHtml(hist, s){ const peak=Math.max(s.viewerCount||0, ...hist.map(h=>h.peak_viewers||0)); const last=(hist[0]&&hist[0].started_at);
 const cnt7=hist.filter(h=>h.started_at && Date.now()-new Date(h.started_at).getTime()<7*86400000).length;
 return `<p style="font-size:13px">${T("statCount")}: ${cnt7} ・ ${T("statPeak")}: ${peak?peak.toLocaleString():"-"}${last?` ・ ${T("statLast")}: ${fmtDT(last)}`:""}</p>`; }
function histHtml(hist){ if(!hist.length) return `<p style="font-size:13px">${T("noHistory")}</p>`;
 return hist.map(h=>{ const dur=(h.started_at)? durText(((h.ended_at?new Date(h.ended_at):new Date())-new Date(h.started_at))) : "";
  return `<div style="font-size:13px">${fmtDT(h.started_at)} 〜 ${h.ended_at?fmtDT(h.ended_at):T("liveNow")}（${dur}）${h.peak_viewers?` ${T("statPeak")} ${h.peak_viewers.toLocaleString()}`:""} ${esc(h.title||"")}</div>`; }).join(""); }
/* favorites: stored only in this browser (localStorage), keyed by
   service + externalId so a favorite survives the 14-day auto-deletion
   and re-registration of a streamer. Nothing is written to the server. */
const FAVKEY="ls_favs";
const loadFavs=()=>{ try{ return JSON.parse(localStorage.getItem(FAVKEY)||"[]"); }catch{ return []; } };
const saveFavs=f=>{ try{ localStorage.setItem(FAVKEY, JSON.stringify(f)); }catch{} };
/* Favorite tags / memo (2026-12-11): stored on the fav object itself
   (tags: up to 3, memo: one line), browser-only like the favorites.
   Length limits are by display width: East Asian wide/fullwidth = 2,
   everything else = 1. Tag limit 8 (4 fullwidth / 8 halfwidth chars),
   memo limit 40 (20 / 40). */
const FAV_TAG_COLORS=["#f85149","#e8930c","#d4a017","#3fb950","#1fb4e6","#58a6ff","#bc8cff","#f778ba"];
const favTagColor=t=>{ let h=0; for(const c of String(t)) h=(h*31+c.codePointAt(0))>>>0; return FAV_TAG_COLORS[h%FAV_TAG_COLORS.length]; };
const charW=c=>/[\u1100-\u115F\u2E80-\uA4CF\uAC00-\uD7A3\uF900-\uFAFF\uFE30-\uFE4F\uFF00-\uFF60\uFFE0-\uFFE6\u{1F300}-\u{1FAFF}\u{20000}-\u{3FFFD}]/u.test(c)?2:1;
const strW=s=>{ let w=0; for(const c of String(s)) w+=charW(c); return w; };
const truncW=(s,max)=>{ let w=0,out=""; for(const c of String(s)){ const cw=charW(c); if(w+cw>max) break; w+=cw; out+=c; } return out; };
const cleanTags=a=>{ const out=[]; if(Array.isArray(a)) for(const t of a){ if(typeof t!=="string") continue; const v=truncW(t.trim(),8); if(v&&!out.includes(v)) out.push(v); if(out.length>=3) break; } return out; };
const cleanMemo=m=> typeof m==="string" ? truncW(m.replace(/[\r\n]+/g," ").trim(),40) : "";
const favKeyOf=f=>f.service+":"+String(f.externalId);
let favTag="", favEditKey=null, favDraft=[];
function favMetaHtml(f){
  const tags=cleanTags(f.tags), memo=cleanMemo(f.memo);
  const chips=tags.map(t=>`<button type="button" class="tagchip${favTag===t?" on":""}" data-favtag="${esc(t)}" style="color:${favTagColor(t)};border-color:${favTagColor(t)}">${esc(t)}</button>`).join("");
  const memoBtn=memo?`<button type="button" class="favmemo" data-favedit="${esc(favKeyOf(f))}">${esc(memo)}</button>`
    :tags.length?`<button type="button" class="favmemo faint" data-favedit="${esc(favKeyOf(f))}">${T("favMemoAdd")}</button>`
    :`<button type="button" class="favmemo faint" data-favedit="${esc(favKeyOf(f))}">${T("favAddMemoTag")}</button>`;
  return `<span class="favmeta">${chips}${memoBtn}</span>`;
}
function favEditorHtml(f){
  if(favEditKey!==favKeyOf(f)) return "";
  const cands=[1,2,3,4,5,6,7,8].map(i=>T("favTagCand"+i));
  return `<div class="faveditor" data-editor="${esc(favKeyOf(f))}">
<div class="faveditrow" data-curtags></div>
<div class="faveditrow">${cands.map(c=>`<button type="button" class="chip sm" data-cand="${esc(c)}">${esc(c)}</button>`).join("")}</div>
<div class="faveditrow"><input type="text" class="favtaginput" placeholder="${esc(T("favTagPh"))}" autocomplete="off"><button type="button" class="btn sm" data-addtag>${T("favTagAdd")}</button><span class="favremain" data-tagremain></span></div>
<div class="faveditrow"><input type="text" class="favmemoinput" placeholder="${esc(T("favMemoPh"))}" value="${esc(cleanMemo(f.memo))}" autocomplete="off"><span class="favremain" data-memoremain></span></div>
<div class="faveditrow"><button type="button" class="btn sm" data-favsave>${T("favSave")}</button><button type="button" class="btn sm" data-favclose>${T("close")}</button><span class="favremain" data-editmsg></span></div>
</div>`;
}
function paintFavEditor(){
  const ed=document.querySelector("[data-editor]"); if(!ed) return;
  const cur=ed.querySelector("[data-curtags]");
  cur.innerHTML=favDraft.map(t=>`<span class="tagchip" style="color:${favTagColor(t)};border-color:${favTagColor(t)}">${esc(t)}<button type="button" class="tagx" data-deltag="${esc(t)}" aria-label="x">×</button></span>`).join("");
  cur.querySelectorAll("[data-deltag]").forEach(b=>b.onclick=()=>{ favDraft=favDraft.filter(t=>t!==b.dataset.deltag); paintFavEditor(); });
  ed.querySelectorAll("[data-cand]").forEach(b=>{ const on=favDraft.includes(b.dataset.cand); b.classList.toggle("on",on); b.onclick=()=>{ if(on) favDraft=favDraft.filter(t=>t!==b.dataset.cand); else if(favDraft.length>=3){ ed.querySelector("[data-editmsg]").textContent=T("favTagMax"); return; } else favDraft.push(b.dataset.cand); paintFavEditor(); }; });
  const ti=ed.querySelector(".favtaginput"), mi=ed.querySelector(".favmemoinput");
  const upd=()=>{ ed.querySelector("[data-tagremain]").textContent=T("favRemain").replace("{n}",8-strW(ti.value)); ed.querySelector("[data-memoremain]").textContent=T("favRemain").replace("{n}",40-strW(mi.value)); };
  const limit=(inp,max)=>{ let comp=false; inp.addEventListener("compositionstart",()=>comp=true); inp.addEventListener("compositionend",()=>{ comp=false; inp.value=truncW(inp.value,max); upd(); }); inp.addEventListener("input",()=>{ if(!comp) inp.value=truncW(inp.value,max); upd(); }); };
  if(!ti.dataset.bound){ ti.dataset.bound="1"; limit(ti,8); limit(mi,40);
    const addTag=()=>{ const v=truncW(ti.value.trim(),8); if(!v) return; if(favDraft.length>=3){ ed.querySelector("[data-editmsg]").textContent=T("favTagMax"); return; } if(!favDraft.includes(v)) favDraft.push(v); ti.value=""; paintFavEditor(); ti.focus(); };
    ed.querySelector("[data-addtag]").onclick=addTag;
    ti.addEventListener("keydown",e=>{ if(e.key==="Enter"){ e.preventDefault(); addTag(); } });
    ed.querySelector("[data-favclose]").onclick=()=>{ favEditKey=null; favDraft=[]; renderFavs(); };
    ed.querySelector("[data-favsave]").onclick=()=>{ const favs=loadFavs(); const f=favs.find(x=>favKeyOf(x)===favEditKey); if(f){ f.tags=cleanTags(favDraft); f.memo=cleanMemo(mi.value); if(!f.tags.length) delete f.tags; if(!f.memo) delete f.memo; saveFavs(favs); } favEditKey=null; favDraft=[]; renderFavs(); };
  }
  upd();
}
function paintFavTagChips(favs){
  const box=$("#favTagChips"); if(!box) return;
  const used=[...new Set(favs.flatMap(f=>cleanTags(f.tags)))];
  if(favTag&&!used.includes(favTag)) favTag="";
  box.innerHTML=favs.length?`<button type="button" class="chip${favTag?"":" on"}" data-favtagall>${T("favTagAll")}</button>`+used.map(t=>`<button type="button" class="tagchip${favTag===t?" on":""}" data-favtag="${esc(t)}" style="color:${favTagColor(t)};border-color:${favTagColor(t)}">${esc(t)}</button>`).join(""):"";
  box.querySelectorAll("[data-favtagall]").forEach(b=>b.onclick=()=>{ favTag=""; renderFavs(); });
  box.querySelectorAll("[data-favtag]").forEach(b=>b.onclick=()=>{ favTag=favTag===b.dataset.favtag?"":b.dataset.favtag; renderFavs(); });
}

/* name / ID / channel-URL search (read-only endpoint; results can jump to
   the detail page or register a favorite on the spot) */
let searchRows=[], searchTimer=null, searchSeq=0;
let searchIndexCache=null, searchIndexOk=false;
async function searchIndex(){ if(searchIndexCache) return searchIndexCache; try{ const rows=await SB.rest("v_streamers?select=*&order=id.asc&limit=5000"); searchIndexCache=rows||[]; searchIndexOk=true; }catch(e){ searchIndexCache=[]; } return searchIndexCache; }
function parseChannelUrl(q){ const m=String(q).match(/(?:https?:\/\/)?(?:www\.)?(twitch\.tv|kick\.com)\/([A-Za-z0-9_.-]+)/i); if(!m) return null; return { service: m[1].startsWith("twitch")?"twitch":"kick", id: m[2].toLowerCase() }; }
async function runSearch(){
  const inp=$("#searchInput"), box=$("#searchResults"); if(!inp||!box) return;
  const q=inp.value.trim();
  if(!q){ box.innerHTML=""; searchRows=[]; return; }
  const seq=++searchSeq;
  const idx=await searchIndex();
  if(seq!==searchSeq) return;
  const u=parseChannelUrl(q);
  let rows;
  if(u){ rows=idx.filter(s=>s.service===u.service && (String(s.externalId).toLowerCase()===u.id || String(s.handle||"").toLowerCase()===u.id)); }
  else { const ql=q.toLowerCase(); rows=idx.filter(s=>String(s.name||"").toLowerCase().includes(ql)||String(s.externalId||"").toLowerCase().includes(ql)||String(s.handle||"").toLowerCase().includes(ql)); }
  rows.sort((a,b)=> (b.isLive-a.isLive) || ((b.viewerCount||0)-(a.viewerCount||0)));
  searchRows=rows.slice(0,20);
  if(!searchRows.length){ box.innerHTML=`<p style="color:var(--muted);font-size:13px">${T("searchNone")}</p>`; return; }
  renderSearchRows();
}
function renderSearchRows(){
  const box=$("#searchResults"); if(!box) return;
  const rows=searchRows;
  const favs=loadFavs();
  box.innerHTML=rows.map((s,i)=>{
    const badge=`<span class="badge" style="background:${(SVC[s.service]&&SVC[s.service].color)||"#666"};color:${(SVC[s.service]&&SVC[s.service].fg)||"#fff"}">${esc(svcName(s.service))}</span>`;
    const thumb=s.isLive? (s.thumbnailUrl||s.avatarUrl) : (s.avatarUrl||s.thumbnailUrl);
    const stat=s.isLive? `<span class="st st-on">ONLINE</span> <b>${s.viewerCount!=null?s.viewerCount.toLocaleString():""}</b>` : `<span class="st st-off">OFFLINE</span>`;
    const isFav=favs.some(f=>f.service===s.service&&String(f.externalId)===String(s.externalId));
    return `<div class="favrow">${thumb?`<img class="rthumb" loading="lazy" src="${esc(thumb)}" alt="">`:'<span class="nothumb" style="width:56px;height:42px;font-size:8px;border-radius:6px">NO IMAGE</span>'}<a class="sname" href="streamer.html?id=${s.id}"><span class="snm">${esc(s.name)}</span></a>${badge}<span class="favstat">${stat}</span><a class="btn sm" href="streamer.html?id=${s.id}">${T("detail")}</a><button class="btn sm" type="button" data-favsearch="${i}">${isFav?"★ "+T("favAdded"):"☆ "+T("favAdd")}</button></div>`;
  }).join("");
  box.querySelectorAll("[data-favsearch]").forEach(b=>b.onclick=()=>{
    const s=searchRows[+b.dataset.favsearch]; if(!s) return;
    const favs=loadFavs(); const key=f=>f.service===s.service&&String(f.externalId)===String(s.externalId);
    if(favs.some(key)) saveFavs(favs.filter(f=>!key(f)));
    else { favs.push({service:s.service, externalId:String(s.externalId), name:s.name}); saveFavs(favs); }
    runSearchPaint();
  });
}
function runSearchPaint(){
  const box=$("#searchResults"); if(!box) return;
  const favs=loadFavs();
  box.querySelectorAll("[data-favsearch]").forEach(b=>{
    const s=searchRows[+b.dataset.favsearch]; if(!s) return;
    const isFav=favs.some(f=>f.service===s.service&&String(f.externalId)===String(s.externalId));
    b.textContent=(isFav?"★ ":"☆ ")+T(isFav?"favAdded":"favAdd");
  });
}
let favSvc="";
async function renderFavs(){
  const box=$("#favList"); if(!box) return;
  let favs=loadFavs();
  if(!favs.length){ paintFavTagChips(favs); box.innerHTML=`<p style="color:var(--muted);font-size:13px">${T("favEmpty")}</p>`; return; }
  const resolved=new Map(), byHandle=new Map();
  let fetchOk=false;
  // Only an HTTP-ok response that really carries a streamers array counts
  // as a successful lookup. An error body ({error:...} with a 4xx/5xx
  // status, e.g. D1 not bound or over quota) used to parse fine, look like
  // "the site knows none of them", and wipe the whole favorites list.
  try{ const d=await searchIndex();
    if(searchIndexOk && Array.isArray(d) && d.length<5000){
      for(const s of d){ resolved.set(s.service+":"+String(s.externalId).toLowerCase(), s); if(s.handle) byHandle.set(s.service+":"+String(s.handle).toLowerCase(), s); } fetchOk=true; } }catch{}
  // Entries whose streamer the site no longer has (removed after 14
  // days without a stream) leave this list automatically too. Prune
  // only on a successful lookup that covered every entry (the index
  // query was not truncated at its 5000-row cap), so a network hiccup
  // or an over-cap list can never prune living favorites.
  // (Owner decision, 2026-11-27.) Rekey compat (2026-12-02): a
  // favorite stored under a pre-rekey login / slug key counts as
  // alive when the streamer's handle matches it.
  if(fetchOk){
    const alive=f=>resolved.has(f.service+":"+String(f.externalId).toLowerCase())||byHandle.has(f.service+":"+String(f.externalId).toLowerCase());
    const dead=new Set(favs.filter(f=>!alive(f)).map(f=>f.service+":"+String(f.externalId)));
    if(dead.size){ favs=favs.filter(f=>!dead.has(f.service+":"+String(f.externalId))); saveFavs(favs); }
    // One-time key rewrite: a favorite resolved through its old
    // login / slug key is rewritten to the stable numeric id, so a
    // later rename can never break the match.
    let dirty=false;
    for(const f of favs){ if(!resolved.has(f.service+":"+String(f.externalId).toLowerCase())){
      const s=byHandle.get(f.service+":"+String(f.externalId).toLowerCase());
      if(s){ f.externalId=String(s.externalId); dirty=true; } } }
    if(dirty) saveFavs(favs);
  }
  // Live favorites float to the top automatically (owner request,
  // 2026-12-02): live first by viewers, then offline, then entries
  // with no data; registration order is kept inside each group and
  // the stored order itself is not changed.
  paintFavTagChips(favs);
  const shown=favs.filter(f=>(!favSvc||f.service===favSvc)&&(!favTag||cleanTags(f.tags).includes(favTag))).map((f,i)=>({f,i,s:resolved.get(f.service+":"+String(f.externalId).toLowerCase())}));
  shown.sort((a,b)=>{ const ga=!a.s?2:(a.s.isLive?0:1), gb=!b.s?2:(b.s.isLive?0:1); if(ga!==gb) return ga-gb; if(ga===0){ const d=(b.s.viewerCount||0)-(a.s.viewerCount||0); if(d) return d; } return a.i-b.i; });
  box.innerHTML=shown.map(({f,s})=>{
    const badge=`<span class="badge" style="background:${(SVC[f.service]&&SVC[f.service].color)||"#666"};color:${(SVC[f.service]&&SVC[f.service].fg)||"#fff"}">${esc(svcName(f.service))}</span>`;
    const rm=`<button class="btn sm" type="button" data-unfav="${esc(f.service)}" data-unfav-ext="${esc(f.externalId)}">${T("favRemove")}</button>`;
    if(!s) return `<div class="favrow favoff"><span class="sname"><span class="snm">${esc(f.name||f.externalId)}</span></span>${badge}${favMetaHtml(f)}<span class="favstat">${T("favNoData")}</span>${rm}${favEditorHtml(f)}</div>`;
    const thumb=s.isLive? (s.thumbnailUrl||s.avatarUrl) : (s.avatarUrl||s.thumbnailUrl);
    const stat=s.isLive? `<span class="st st-on">ONLINE</span> <b>${s.viewerCount!=null?s.viewerCount.toLocaleString():""}</b>` : `<span class="st st-off">OFFLINE</span>`;
    return `<div class="favrow">${thumb?`<img class="rthumb" loading="lazy" src="${esc(thumb)}" alt="">`:'<span class="nothumb" style="width:56px;height:42px;font-size:8px;border-radius:6px">NO IMAGE</span>'}<a class="sname" href="${esc(s.profileUrl)}" target="_blank" rel="noopener"><span class="snm">${esc(s.name)}</span></a>${badge}${favMetaHtml(f)}<span class="favstat">${stat}</span><a class="btn sm" href="streamer.html?id=${s.id}">${T("detail")}</a>${rm}${favEditorHtml(f)}</div>`;
  }).join("");
  if(!box.innerHTML) box.innerHTML=`<p style="color:var(--muted);font-size:13px">${T("favEmpty")}</p>`;
  box.querySelectorAll("[data-unfav]").forEach(b=>b.onclick=()=>{ const svc=b.dataset.unfav, ext=b.dataset.unfavExt; saveFavs(loadFavs().filter(f=>!(f.service===svc&&f.externalId===ext))); renderFavs(); });
  box.querySelectorAll("[data-favtag]").forEach(b=>b.onclick=()=>{ favTag=favTag===b.dataset.favtag?"":b.dataset.favtag; renderFavs(); });
  box.querySelectorAll("[data-favedit]").forEach(b=>b.onclick=()=>{ const f=loadFavs().find(x=>favKeyOf(x)===b.dataset.favedit); favEditKey=b.dataset.favedit; favDraft=f?cleanTags(f.tags):[]; renderFavs(); });
  paintFavEditor();
}
let favMoveOpen=false;
const favMoveToggle=(open)=>{
  const box=$("#favMoveBox"), ta=$("#favMoveText"), msg=$("#favMoveMsg");
  if(!box||!ta) return;
  favMoveOpen = open!==undefined ? open : !favMoveOpen;
  box.hidden = !favMoveOpen;
  if(favMoveOpen){ ta.value=""; if(msg) msg.textContent=""; const fi=$("#favMoveFile"); if(fi) fi.value=""; ta.focus(); }
};
document.querySelectorAll("#tabs button").forEach(b=>b.onclick=()=>{document.querySelectorAll("#tabs button").forEach(x=>x.classList.remove("on")); b.classList.add("on");
 document.querySelectorAll("main section").forEach(x=>{ x.hidden=true; x.style.display="none"; });
 const el=document.getElementById("view-"+b.dataset.view); if(el){ el.hidden=false; el.style.display=""; }
 if(b.dataset.view==="home")loadRanking(); if(b.dataset.view==="history")loadHistory(); if(b.dataset.view==="favs")renderFavs();
 try{ history.replaceState(null,"", b.dataset.view==="home" ? location.pathname : location.pathname+"?view="+b.dataset.view); }catch(_e){} });
document.querySelectorAll("[data-service]").forEach(b=>b.onclick=()=>{document.querySelectorAll("[data-service]").forEach(x=>x.classList.remove("on")); b.classList.add("on"); state.service=b.dataset.service; render();});
const cf=$("#catFilter"); if(cf) cf.onchange=e=>{state.cat=e.target.value; render()}; const mv=$("#minViewers"); if(mv) mv.onchange=e=>{state.minV=+e.target.value; render()};
const qEl=$("#q"); if(qEl) qEl.oninput=e=>{state.q=e.target.value; render()}; const soEl=$("#sort"); if(soEl) soEl.onchange=e=>{state.sort=e.target.value; render()};
const rl=$("#reload"); if(rl) rl.onclick=load; const siEl=$("#searchInput"); if(siEl) siEl.addEventListener("input",()=>{ clearTimeout(searchTimer); searchTimer=setTimeout(runSearch,300); });
const feB=$("#favExportBtn"); if(feB) feB.onclick=()=>{ // export downloads a JSON file
  const blob=new Blob([JSON.stringify(loadFavs())],{type:"application/json"});
  const a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download="livescope-world-favorites.json";
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href),4000); };
const fiB=$("#favImportBtn"); if(fiB) fiB.onclick=()=>favMoveToggle();
const fclB=$("#favMoveCloseBtn"); if(fclB) fclB.onclick=()=>favMoveToggle(false);
document.querySelectorAll("[data-favsvc]").forEach(b=>b.onclick=()=>{ document.querySelectorAll("[data-favsvc]").forEach(x=>x.classList.remove("on")); b.classList.add("on"); favSvc=b.dataset.favsvc; renderFavs(); });
const ffEl=$("#favMoveFile"); if(ffEl) ffEl.onchange=()=>{ const f=ffEl.files&&ffEl.files[0]; if(!f) return;
  f.text().then(t=>{ const ta=$("#favMoveText"); if(ta) ta.value=t; }).catch(()=>{}); };
const faB=$("#favApplyBtn"); if(faB) faB.onclick=()=>{ const ta=$("#favMoveText"), msg=$("#favMoveMsg"); let add=[]; try{ add=JSON.parse(ta.value||"[]"); }catch{} if(!Array.isArray(add)) add=[];
  const favs=loadFavs(); const byKey=new Map(favs.map(f=>[f.service+":"+String(f.externalId),f]));
  for(const e of add){ if(!e||!e.service||e.externalId==null) continue; const k=e.service+":"+String(e.externalId); const tags=cleanTags(e.tags), memo=cleanMemo(e.memo);
    const ex=byKey.get(k);
    if(ex){ if("tags" in e){ if(tags.length) ex.tags=tags; else delete ex.tags; } if("memo" in e){ if(memo) ex.memo=memo; else delete ex.memo; } continue; }
    const nf={service:String(e.service), externalId:String(e.externalId), name:String(e.name||e.externalId)}; if(tags.length) nf.tags=tags; if(memo) nf.memo=memo; byKey.set(k,nf); favs.push(nf); }
  saveFavs(favs); renderFavs(); if(msg) msg.textContent=T("favApplied"); favMoveToggle(false); }; document.querySelectorAll("[data-ranksvc]").forEach(b=>b.onclick=()=>{ rankSvc=b.dataset.ranksvc; if(!rankSvc) rankCat=""; rankPage=0; paintRankChips(); loadRanking(); });
const rlSel=$("#rankLang"); if(rlSel) rlSel.onchange=()=>{ rankLang=rlSel.value; rankPage=0; loadRanking(); };
const rcB=$("#rankCat"); if(rcB) rcB.onchange=()=>{ rankCat=rcB.value; rankPage=0; loadRanking(); };
if(window.SITE_CONFIG){ const nm=String(window.SITE_CONFIG.name||"LIVE HUB"); const i=nm.lastIndexOf(" ");
  if(i>0) $("#logo").innerHTML = esc(nm.slice(0,i))+" <span>"+esc(nm.slice(i+1))+"</span>";
  else { const m2 = nm.match(/^([A-Z][a-z]+)([A-Z].*)$/); $("#logo").innerHTML = m2 ? esc(m2[1])+"<span>"+esc(m2[2])+"</span>" : esc(nm); } }
function applyI18n(){ document.documentElement.lang = window.I18N.lang;
  document.querySelectorAll("[data-i18n]").forEach(e=>{ e.textContent = T(e.dataset.i18n); });
  document.querySelectorAll("[data-i18n-ph]").forEach(e=>{ e.placeholder = T(e.dataset.i18nPh); });
  const sel=$("#langSel"); if(sel) sel.value = window.I18N.lang; document.querySelectorAll("[data-svc-label]").forEach(el=>{ el.textContent = svcName(el.dataset.svcLabel); }); }
const langSel=$("#langSel"); if(langSel) langSel.onchange=e=>{ window.I18N.set(e.target.value); applyI18n(); render(); renderRankPage(); loadRanking(); loadHistory(); renderFavs(); paintUpd(); };
applyI18n();
if(new URLSearchParams(location.search).get("view")==="history"){ const hb=document.querySelector('[data-view="history"]'); if(hb) hb.click(); }
if(new URLSearchParams(location.search).get("view")==="favs"){ const fb=document.querySelector('[data-view="favs"]'); if(fb) fb.click(); }
load(); loadRanking();
// Idle backoff (2026-12-03): the data itself changes at most every
// 10 minutes (the sync cadence), so a tab nobody has touched for an
// hour gains nothing from the normal refresh rate - and a forgotten
// FOREGROUND tab is the one case that can eat the free daily
// request quota on its own (~1,700 requests/day at the normal
// rate). After 1 hour without any interaction the interval
// stretches to 10 minutes (~500 requests/day for a tab left open
// around the clock); any pointer, key, wheel or touch input
// restores the normal rate.
let lastTouch = Date.now();
const pollBaseMs = ((window.SITE_CONFIG && window.SITE_CONFIG.pollSec) || 60) * 1000;
const pollDelay = () => (Date.now() - lastTouch > 3600000) ? 600000 : pollBaseMs;
let pollTimer = 0;
function schedulePoll(){ clearTimeout(pollTimer); pollTimer = setTimeout(()=>{ if(!document.hidden){ load(); loadRanking(); } schedulePoll(); }, pollDelay()); }
for(const ev of ["pointerdown","keydown","wheel","touchstart"]) addEventListener(ev, ()=>{
  const wasIdle = Date.now() - lastTouch > 3600000;
  lastTouch = Date.now();
  // First touch after an idle stretch: refresh right away and
  // re-arm the timer at the normal rate, instead of letting the
  // already-scheduled 10-minute tick run first (external review,
  // 2026-12-03).
  if(wasIdle){ if(!document.hidden){ load(); loadRanking(); } schedulePoll(); }
}, { passive: true });
schedulePoll();
document.addEventListener("visibilitychange",()=>{ if(!document.hidden){ load(); loadRanking(); } });
// Returning to the tab refreshes immediately instead of waiting for the next poll tick.
document.addEventListener("visibilitychange", ()=>{ if(!document.hidden) load(); });
