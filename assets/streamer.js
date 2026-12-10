var _jw=document.getElementById("jsWarn"); if(_jw) _jw.style.display="none";
document.addEventListener("error",e=>{ const g=e.target; if(!g||g.tagName!=="IMG")return; const fb=g.getAttribute("data-fb"); if(fb&&g.src!==fb){ g.src=fb; g.removeAttribute("data-fb"); return; } const d=document.createElement("div"); d.className="nothumb"; d.textContent="NO IMAGE"; if(g.getAttribute("style")) d.setAttribute("style",g.getAttribute("style")); if(!d.style.height) d.style.height="150px"; g.replaceWith(d); },true);
const SVC={twitch:{label:"Twitch",color:"#9146FF",fg:"#fff"},kick:{label:"Kick",color:"#000000",fg:"#53FC18"}};
const svcName=s=> (SVC[s]&&SVC[s].label)||s;
const $=s=>document.querySelector(s); const T=k=>window.I18N.t(k); const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); const cut=(s,n)=>{ s=String(s||""); return s.length>n? s.slice(0,n)+"…" : s; };
/* favorites live only in this browser, keyed by service + externalId */
const FAVKEY="ls_favs";
const loadFavs=()=>{ try{ return JSON.parse(localStorage.getItem(FAVKEY)||"[]"); }catch{ return []; } };
const saveFavs=f=>{ try{ localStorage.setItem(FAVKEY, JSON.stringify(f)); }catch{} };
function durText(ms){ if(ms==null||isNaN(ms)||ms<0) return "-"; const m=Math.floor(ms/60000); const h=Math.floor(m/60); return h>0? h+T("durH")+(m%60)+T("durM") : m+T("durM"); }
/* FC2 access-restriction badge (login / points / paid); open = none. */
function accBadge(svc, x){ return ""; }
function fmtDT(x){ if(!x) return ""; const d=new Date(x); if(isNaN(d)) return String(x).slice(0,16); return (d.getMonth()+1)+"/"+d.getDate()+" "+String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0"); }
function fmtHM(x){ const d=new Date(x); if(isNaN(d)) return ""; return String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0"); }
function parsePoints(csv){ if(!csv) return []; return String(csv).split(",").map(t=>t===""?null:+t); }
/* Viewer trend chart (inline SVG). points holds one value per step
   minutes from the session start; null means no reading that cycle -
   the line breaks there instead of inventing a value. */
function chartSvg(points, step, startedAt, width){
  const nums=points.filter(p=>p!=null);
  if(!nums.length) return "";
  const W=Math.max(280, Math.min(1600, Math.round(width||640))), H=120, pl=46,pr=10,pt=8,pb=18,pw=W-pl-pr,ph=H-pt-pb;
  const rawMax=Math.max(...nums)||1;
  const pow=Math.pow(10, Math.max(0, String(Math.max(1,Math.floor(rawMax))).length-1));
  let yMax=pow*10; for(const s of [1,2,5,10]){ if(pow*s>=rawMax){ yMax=pow*s; break; } }
  const n=points.length;
  const X=i=> n<=1 ? pl+pw/2 : pl+pw*i/(n-1);
  const Y=v=> pt+ph-(v/yMax)*ph;
  let g="";
  for(const f of [0,0.25,0.5,0.75,1]){ const y=pt+ph*f;
    g+=`<line class="chartGrid" x1="${pl}" y1="${y.toFixed(1)}" x2="${W-pr}" y2="${y.toFixed(1)}"/><text class="chartTxt" x="${pl-4}" y="${(y+3).toFixed(1)}" text-anchor="end">${Math.round(yMax*(1-f)).toLocaleString()}</text>`; }
  let paths="", fills="", dots="", run=[];
  const flush=()=>{ if(run.length>=2){ const line=run.map(p=>p[0].toFixed(1)+" "+p[1].toFixed(1)).join(" L");
      fills+=`<path class="chartFill" d="M${line} L${run[run.length-1][0].toFixed(1)} ${(pt+ph).toFixed(1)} L${run[0][0].toFixed(1)} ${(pt+ph).toFixed(1)} Z"/>`;
      paths+=`<path class="chartLine" d="M${line}"/>`; }
    else if(run.length===1) dots+=`<circle class="chartDot" cx="${run[0][0].toFixed(1)}" cy="${run[0][1].toFixed(1)}" r="3"/>`; run=[]; };
  points.forEach((p,i)=>{ if(p==null){ flush(); return; } run.push([X(i), Y(p)]); });
  flush();
  const t0=new Date(startedAt).getTime(), t1=t0+(n-1)*(step||10)*60000;
  let v=""; const spanMs=(n-1)*(step||10)*60000;
  if(spanMs>0){ for(let t=Math.ceil(t0/3600000)*3600000; t<=t1; t+=3600000){ const x=pl+pw*(t-t0)/spanMs;
    v+=`<line class="chartGridV" x1="${x.toFixed(1)}" y1="${pt}" x2="${x.toFixed(1)}" y2="${pt+ph}"/>`; } }
  // X labels: the two ends, plus clock-aligned intermediate times.
  // The interval comes from a ladder so any span gets a readable
  // set (a full day lands on 3 hours). Intermediates too close to
  // an end label are skipped instead of colliding with it, which
  // also keeps narrow (phone) charts from overcrowding.
  let xl=`<text class="chartTxt" x="${pl}" y="${H-6}">${(t1-t0)>=43200000?fmtDT(t0):fmtHM(t0)}</text><text class="chartTxt" x="${W-pr}" y="${H-6}" text-anchor="end">${fmtHM(t1)}</text>`;
  if(spanMs>0){
    const spanMin=spanMs/60000;
    const ivMin=[10,20,30,60,120,180,360,720].find(m=>spanMin/m<=8)||720;
    const d0=new Date(t0), sinceMid=d0.getHours()*60+d0.getMinutes();
    const first=t0+(Math.ceil(sinceMid/ivMin)*ivMin-sinceMid)*60000;
    for(let t=first; t<=t1; t+=ivMin*60000){ const x=pl+pw*(t-t0)/spanMs;
      if(x<pl+34 || x>W-pr-34) continue;
      xl+=`<text class="chartTxt" x="${x.toFixed(1)}" y="${H-6}" text-anchor="middle">${fmtHM(t)}</text>`; }
  }
  return `<svg viewBox="0 0 ${W} ${H}" role="img">${g}${fills}${v}${paths}${dots}${xl}</svg>`;
}
function schedHtml(hist, color, chartIds, gapMap){ const days=[...Array(7)].map((_,i)=>{ const d=new Date(); d.setHours(0,0,0,0); d.setDate(d.getDate()-i); return d; });
 const head=`<div></div><div class="sbarHead">${[...Array(24)].map((_,h)=>h%3===0?`<span style="left:${(h/24*100).toFixed(2)}%">${h}</span>`:"").join("")}</div>`;
 const rows=days.map(d0=>{ const label=`${d0.getMonth()+1}/${d0.getDate()}`; const d1=d0.getTime()+86400000;
   let segs="";
   for(const s of hist){ if(!s.started_at) continue; const st=new Date(s.started_at).getTime(), en=s.ended_at?new Date(s.ended_at).getTime():Date.now();
     const os=Math.max(st,d0.getTime()), oe=Math.min(en,d1); if(oe<=os) continue;
     const cb=!!(chartIds&&chartIds.has(s.id));
     const ttl=esc(fmtDT(s.started_at)+" 〜 "+(s.ended_at?fmtDT(s.ended_at):T("liveNow")));
     /* A reopened session (closed during a signal drop, then resumed
        under the same id) is cut at the offline window the sync had
        judged it ended, so the band shows the same break the viewer
        chart does instead of painting over it. (2026-12-10.) */
     const gp=gapMap?gapMap.get(s.id):null;
     const spans=gp? [[os,Math.min(oe,gp[0])],[Math.max(os,gp[1]),oe]] : [[os,oe]];
     for(const [a,b] of spans){ if(b<=a) continue; const l=(a-d0.getTime())/86400000*100, w=Math.max(0.35,(b-a)/86400000*100);
       segs+=`<div class="sseg${cb?" segBtn":""}"${cb?` data-sid="${s.id}"`:""} style="left:${l.toFixed(2)}%;width:${w.toFixed(2)}%;background:${color}" title="${ttl}"></div>`; } }
   return `<div class="sl">${label}</div><div class="sbar">${segs}</div>`; }).join("");
 return `<h3>${T("schedH")}</h3>${chartIds&&chartIds.size?`<p class="schedNote">${T("schedNote")}</p>`:""}<div class="sched">${head}${rows}</div>`; }
function weekData(hist){ const days=[...Array(7)].map((_,i)=>{ const d=new Date(); d.setHours(0,0,0,0); d.setDate(d.getDate()-(6-i)); return d; });
 return days.map(d0=>{ const d1=new Date(d0.getTime()+86400000); let m=0;
  for(const h of hist){ if(!h.started_at) continue; const s=new Date(h.started_at), e=h.ended_at?new Date(h.ended_at):new Date();
   const os=Math.max(s.getTime(),d0.getTime()), oe=Math.min(e.getTime(),d1.getTime()); if(oe>os) m+=(oe-os)/60000; }
  return {d:d0, min:Math.round(m)}; }); }
async function main(){
  const id=new URLSearchParams(location.search).get("id");
  if(window.SITE_CONFIG){ const nm=String(window.SITE_CONFIG.name||"LiveScope WORLD"); const i=nm.lastIndexOf(" "); if(i>0) $("#logo").innerHTML=esc(nm.slice(0,i))+" <span>"+esc(nm.slice(i+1))+"</span>"; }
  document.querySelectorAll("[data-i18n]").forEach(e=>{ e.textContent=T(e.dataset.i18n); });
  const sel=$("#langSel"); if(sel){ sel.value=window.I18N.lang; sel.onchange=e=>{ window.I18N.set(e.target.value); location.reload(); }; }
  if(!id){ $("#detailBody").innerHTML="<p>not found</p>"; return; }
  let s=null, hist=[], samples={live:null, past:{}};
  try{
    const srows=await SB.rest("v_streamers?select=*&id=eq."+encodeURIComponent(id));
    s=srows && srows[0];
    if(s){
      const sess=await SB.rest("v_sessions_detail?select=id,title,started_at,ended_at,peak_viewers,thumbnail_url,samples,samples_step&streamer_id=eq."+encodeURIComponent(id)+"&order=started_at.desc&limit=200");
      hist=(sess||[]).map(r=>({id:r.id, title:r.title||"", started_at:r.started_at, ended_at:r.ended_at||null, peak_viewers:r.peak_viewers||0, thumbnail_url:r.thumbnail_url||null}));
      let pastCount=0;
      for(const r of sess||[]){ if(pastCount>=40) break; if(!r.samples) continue; samples.past[r.id]={step:r.samples_step||10, points:parsePoints(r.samples)}; pastCount++; }
      const sl=await SB.rest("v_series_live?select=step,points_csv,lt&streamer_id=eq."+encodeURIComponent(id));
      if(sl && sl[0] && sl[0].points_csv) samples.live={step:sl[0].step||10, points:parsePoints(sl[0].points_csv), lastAt:sl[0].lt?new Date(+sl[0].lt).toISOString():null};
    }
  }catch(e){ s=null; }
  if(!s){ $("#detailBody").innerHTML="<p>not found</p>"; return; }
  const pastMap=samples.past||{};
  /* Chart data for a session: the live series while it is open,
     otherwise the series stored on the session row. A session that
     was closed by mistake and reopened (a weak-signal streamer whose
     stream dropped off the provider list, then came back with the
     same session id) holds BOTH: the stored segment from before the
     drop and the in-flight series since the return. Stitch them on
     one 10-minute grid - segment one from the session start, the
     live segment back from the last check, the offline time between
     left blank - so the charts show the whole broadcast instead of
     only the part after the reconnect. (2026-12-10, same fix as JP.
     Sessions recorded after the 2026-12-10 sync change split into
     two rows instead of reopening, so this serves older rows.) */
  const stitch=(h, pa, live)=>{
    const step=10, startT=new Date(h.started_at).getTime();
    const endT=new Date(s.checkedAt||new Date().toISOString()).getTime();
    if(isNaN(startT)||isNaN(endT)||endT<=startT) return null;
    const n=Math.floor((endT-startT)/600000)+1;
    if(n<2||n>1440) return null;
    const pts=new Array(n).fill(null);
    const put=(arr, stp, fromStart)=>{ const span=Math.max(1, Math.round((stp||10)/10));
      arr.forEach((p,i)=>{ if(p==null) return;
        const t=fromStart? startT+i*(stp||10)*60000 : endT-(arr.length-1-i)*(stp||10)*60000;
        const idx=Math.round((t-startT)/600000);
        for(let k=0;k<span;k++){ const j=fromStart? idx+k : idx-(span-1-k); if(j>=0&&j<n) pts[j]=p; } }); };
    if(pa) put(pa.points, pa.step, true);
    if(live) put(live.points, live.step, false);
    return {step, points:pts, sess:h, endAt:new Date(endT).toISOString(), fromStart:true};
  };
  const chartFor=(h)=>{ if(!h) return null;
    if(!h.ended_at){ const pa=pastMap[h.id];
      if(samples.live){ if(pa && pa.points && pa.points.length){ const st=stitch(h, pa, samples.live); if(st) return st; }
        return {step:samples.live.step, points:samples.live.points, sess:h, endAt:(s.checkedAt||new Date().toISOString())}; }
      return pa ? {step:pa.step, points:pa.points, sess:h, endAt:h.ended_at} : null; }
    const p=pastMap[h.id]; return p ? {step:p.step, points:p.points, sess:h, endAt:h.ended_at} : null; };
  /* Series are anchored from their END: the last point was recorded
     at endAt (last check while live / the close time). Anchoring
     from started_at would misplace every point of a session that
     was already live when recording began (2026-11-29 deploy). */
  const effStart=(c)=>{ if(c.fromStart && c.sess) return c.sess.started_at;
    const ea=new Date(c.endAt).getTime();
    if(isNaN(ea)) return c.sess?c.sess.started_at:c.startedAt;
    return new Date(ea-(c.points.length-1)*(c.step||10)*60000).toISOString(); };
  /* Summary view: every session overlapping TODAY (local 00:00 to
     24:00) on one 10-minute slot grid (144 slots); offline time
     stays blank. A downsampled session (step > 10) fills the slots
     its step spans, so its line stays continuous; genuine gaps
     stay empty. A session crossing midnight contributes only its
     part inside today here; its full shape is one button away. */
  const dayChart=()=>{ const d0=new Date(); d0.setHours(0,0,0,0); const w0=d0.getTime(), slots=new Array(144).fill(null); let any=false;
    for(const h of hist){ const c=chartFor(h); if(!c) continue; const st=new Date(effStart(c)).getTime(); if(isNaN(st)) continue;
      const span=Math.max(1, Math.round((c.step||10)/10));
      c.points.forEach((p,i)=>{ if(p==null) return; const idx=Math.min(143, Math.round((st+i*(c.step||10)*60000-w0)/600000));
        for(let k=0;k<span;k++){ const j=idx+k; if(j>=0 && j<144){ slots[j]=p; any=true; } } }); }
    return any? {combined:true, step:10, points:slots, sess:null, startedAt:new Date(w0).toISOString()} : null; };
  const day=dayChart();
  let curChart=day;
  if(!curChart){ curChart=chartFor(hist.find(h=>!h.ended_at)); }
  if(!curChart){ for(const h of hist){ curChart=chartFor(h); if(curChart) break; } }
  const chartBlock=(c)=>{ if(!c) return ""; const host=document.getElementById("chartZone")||document.getElementById("detailBody");
    const svg=chartSvg(c.points, c.step, c.combined?c.startedAt:effStart(c), (host?host.clientWidth:0)-26); if(!svg) return "";
    const pk=Math.max(...c.points.filter(p=>p!=null));
    const cap=c.combined
      ? `${fmtDT(c.startedAt)} 〜 ${fmtDT(new Date(new Date(c.startedAt).getTime()+86400000))} ・ ${T("statPeak")} ${pk.toLocaleString()}`
      : `${fmtDT(c.sess.started_at)} 〜 ${c.sess.ended_at?fmtDT(c.sess.ended_at):T("liveNow")} ・ ${T("statPeak")} ${pk.toLocaleString()}`;
    const back=(!c.combined && day)?` <button class="btn sm" id="chartBack" type="button">${T("chartBack")}</button>`:"";
    return `<h3>${T(c.combined?"chartHToday":"chartH")}</h3><div class="chartBox"><p class="chartCap">${cap}${back}</p>${svg}</div>`; };
  const peak=Math.max(s.viewerCount||0, ...hist.map(h=>h.peak_viewers||0));
  /* Average viewers over the last 7 days, from the same stored
     series points the charts draw: time-weighted by each series'
     step, gaps excluded. Client-side only - the detail data already
     returns every point, so this costs no extra reads. Mirrors the
     Japanese site (owner decision, 2026-12-01). */
  const cut7=Date.now()-7*86400000;
  const cnt7=hist.filter(h=>h.started_at && new Date(h.started_at).getTime()>=cut7).length;
  const avg7=(()=>{ let sw=0, sv=0;
    const add=(pts,step)=>{ const w=step||10; for(const p of pts||[]){ if(p==null) continue; sv+=p*w; sw+=w; } };
    for(const h of hist){ if(!h.started_at || new Date(h.started_at).getTime()<cut7) continue; const pa=pastMap[h.id]; if(pa) add(pa.points, pa.step); }
    if(samples.live && s.isLive && (!s.startedAt || new Date(s.startedAt).getTime()>=cut7)) add(samples.live.points, samples.live.step);
    return sw? Math.round(sv/sw) : null; })();
  // Per-session average for the history table, from the same points
  // (the live session uses the live series). Display-side only.
  const sessAvg=(h)=>{ const pa=pastMap[h.id]; const lv=!h.ended_at ? samples.live : null; if(!pa && !lv) return null; let sw=0, sv=0; const add=(src)=>{ if(!src) return; const w=src.step||10; for(const p of src.points||[]){ if(p==null) continue; sv+=p*w; sw+=w; } }; add(pa); add(lv); return sw? Math.round(sv/sw) : null; };
  // The history table is labelled "last 7 days" (and the note under
  // it promises about a week), but sessions stay in the DB a day
  // longer as a buffer - so the table applies the same cut7 the
  // stats above use. A still-open session always shows. The chart
  // fallback keeps the unfiltered list (most recent session).
  const hist7=hist.filter(h=>!h.ended_at || (h.started_at && new Date(h.started_at).getTime()>=cut7));
  /* Offline windows of reopened sessions, from their stitched
     charts: the blank run inside the chart is the time the sync had
     judged the stream ended. The schedule band is cut there and the
     history duration excludes it, matching the charts. */
  const gapMap=new Map();
  for(const h of hist){ if(h.ended_at) continue; const c=chartFor(h); if(!c || !c.fromStart) continue;
    const t0=new Date(effStart(c)).getTime(); let run=null;
    c.points.forEach((p,i)=>{ if(p==null){ if(!run) run=[i,i]; else run[1]=i; } else if(run && run[0]>0){ gapMap.set(h.id, [t0+run[0]*(c.step||10)*60000, t0+(run[1]+1)*(c.step||10)*60000]); run=null; } });
    if(run && run[0]>0 && !gapMap.has(h.id)) gapMap.set(h.id, [t0+run[0]*(c.step||10)*60000, t0+(run[1]+1)*(c.step||10)*60000]);
  }
  $("#detailBody").innerHTML=`
  <h2>${esc(s.name)} <span class="badge" style="background:${(SVC[s.service]&&SVC[s.service].color)||"#666"};color:${(SVC[s.service]&&SVC[s.service].fg)||"#fff"}">${esc(svcName(s.service))}</span></h2>
  <div style="display:flex;gap:14px;flex-wrap:wrap;align-items:flex-start;margin-bottom:12px">
  ${(()=>{ let hi=(!s.isLive&&s.service==="twitch"&&s.avatarUrl)?s.avatarUrl:s.thumbnailUrl; const fb=(s.avatarUrl&&hi!==s.avatarUrl)?s.avatarUrl:null; return hi?`<img src="${esc(hi)}"${fb?` data-fb="${esc(fb)}"`:""} style="width:200px;max-width:100%;border-radius:8px;flex:none" alt="">`:`<div class="nothumb" style="width:200px;height:150px;flex:none">NO IMAGE</div>`; })()}
  <div style="flex:1;min-width:220px">
  <p class="${s.isLive?"live":"off"}" style="margin-top:0">${s.isLive?"● "+T("live"):T("offline")}${s.isLive&&s.startedAt?` ・ ${T("elapsed")}: ${durText(Date.now()-new Date(s.startedAt).getTime())}`:""}</p>
  <p>${esc(cut(s.title,60))}${s.isLive?accBadge(s.service, s):""}</p>
  <div class="kv"><span>${T("thViewers")}<br><b>${s.viewerCount!=null?s.viewerCount.toLocaleString():"-"}</b></span>
  <span>${T("statPeak")}<br><b>${peak?peak.toLocaleString():"-"}</b></span>
  <span>${T("statAvg7")}<br><b>${avg7!=null?avg7.toLocaleString():"-"}</b></span>
  <span>${T("statCount")}<br><b>${cnt7}</b></span>
  <span>${T("statLast")}<br><b>${hist[0]?fmtDT(hist[0].started_at):"-"}</b></span></div>
  <p style="display:flex;gap:8px;flex-wrap:wrap"><a class="btn primary" href="${esc(s.profileUrl)}" target="_blank" rel="noopener">${T("watch")}</a><button class="btn" id="favBtn" type="button"></button></p>
  </div></div>
  <div id="chartZone">${chartBlock(curChart)}</div>
  ${schedHtml(hist, "#3fb950", new Set(hist.filter(h=>chartFor(h)).map(h=>h.id)), gapMap)}
  <h3>${T("historyH")}</h3>
  ${hist7.length? `<div class="tblwrap" id="sessWrap"><table class="stable"><thead><tr><th>${T("thStart")}</th><th>${T("thEnd")}</th><th>${T("thDuration")}</th><th>${T("statPeak")}</th><th>${T("thTitle")}</th></tr></thead><tbody>${hist7.map(h=>{ const gp=gapMap.get(h.id); const dur=h.started_at? durText(((h.ended_at?new Date(h.ended_at):new Date())-new Date(h.started_at)-(gp?gp[1]-gp[0]:0))) : ""; const fd=x=>{ if(!x) return ""; const s=fmtDT(x); if(window.innerWidth<=900){ const p=s.split(" "); return p[0]+"<br>"+(p[1]||""); } return s; };
    const av=sessAvg(h); return `<tr><td>${fd(h.started_at)}</td><td>${h.ended_at?fd(h.ended_at):T("liveNow")}</td><td>${dur}</td><td class="vcell">${h.peak_viewers?h.peak_viewers.toLocaleString():"—"}<span class="avgv">${T("avgShort")} ${av!=null?av.toLocaleString():"—"}</span></td><td class="ttitle"><span class="sttl">${esc(cut(h.title,40))}</span>${accBadge(s.service, h)}${chartFor(h)?` <button class="btn sm chartBtn" data-sid="${h.id}" type="button">${T("chartBtn")}</button>`:""}</td></tr>`; }).join("")}</tbody></table></div>` : `<p style="font-size:13px">${T("noHistory")}</p>`}
  <p style="color:var(--muted);font-size:12px;margin-top:8px">${T("retentionNote")}</p>`;
  const fb=$("#favBtn");
  if(fb){ const same=x=>x.service===s.service&&String(x.externalId).toLowerCase()===String(s.externalId).toLowerCase();
    const paint=()=>{ const cur=loadFavs().some(same); fb.textContent=(cur?"★ ":"☆ ")+T(cur?"favAdded":"favAdd"); };
    fb.onclick=()=>{ const f=loadFavs(); saveFavs(f.some(same)? f.filter(x=>!same(x)) : [...f, {service:s.service, externalId:s.externalId, name:s.name}]); paint(); };
    paint(); }
  const cz=$("#chartZone");
  if(cz){ const show=(c)=>{ if(!c) return; curChart=c; cz.innerHTML=chartBlock(c);
      const bk=document.getElementById("chartBack"); if(bk) bk.onclick=()=>show(day);
      document.querySelectorAll(".chartBtn").forEach(b=>b.classList.toggle("on", !!c.sess && +b.dataset.sid===c.sess.id));
      document.querySelectorAll(".segBtn").forEach(b=>b.classList.toggle("on", !!c.sess && +b.dataset.sid===c.sess.id)); };
    const paint=(h)=>{ if(day && curChart && curChart.sess && curChart.sess.id===h.id){ show(day); return; } const c=chartFor(h); if(c) show(c); };
    document.querySelectorAll(".chartBtn").forEach(b=>{ if(curChart && curChart.sess && +b.dataset.sid===curChart.sess.id) b.classList.add("on");
      b.onclick=()=>{ const h=hist.find(x=>x.id===+b.dataset.sid); if(h){ paint(h); cz.scrollIntoView({behavior:"smooth", block:"nearest"}); } }; });
    document.querySelectorAll(".segBtn").forEach(b=>{ if(curChart && curChart.sess && +b.dataset.sid===curChart.sess.id) b.classList.add("on");
      b.onclick=()=>{ const h=hist.find(x=>x.id===+b.dataset.sid); if(h){ paint(h); cz.scrollIntoView({behavior:"smooth", block:"nearest"}); } }; }); }
  document.title = s.name + " | LiveScope WORLD";
}
main();
