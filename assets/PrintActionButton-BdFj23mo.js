import{l as e,n as t,o as n,p as r,r as i,t as a}from"./safetyMarginUtils-DaoYMKtW.js";import{_ as o,a as s,b as c,p as l,t as u,v as d,y as f}from"./index-D6F7b4Wi.js";var p=c(f(),1),m=d(),h={A4:{width:210,height:297},A3:{width:297,height:420}},g=3.7795275591,_=10,v=.27,y=44,b=38,x=34,S=28,C=36,w=[`#2563eb`,`#059669`,`#dc2626`,`#7c3aed`,`#ea580c`,`#0891b2`,`#be185d`,`#65a30d`,`#c026d3`,`#0d9488`,`#eab308`,`#4f46e5`],T=[`#dbeafe`,`#d1fae5`,`#fee2e2`,`#f3e8ff`,`#ffedd5`,`#cffafe`,`#fce7f3`,`#ecfccb`,`#f5e8ff`,`#ccfbf1`,`#fef9c3`,`#e0e7ff`],E=[`#1d4ed8`,`#047857`,`#b91c1c`,`#6d28d9`,`#c2410c`,`#0e7490`,`#9d174d`,`#4d7c0f`,`#a21caf`,`#0f766e`,`#ca8a04`,`#4338ca`];function D(e,t=`main`){let n=t===`pastel`?T:t===`deep`?E:w;return n[e%n.length]}function O(e,t){let n=0;for(let t=0;t<e.id.length;t++)n=(n<<5)-n+e.id.charCodeAt(t),n|=0;return Math.abs(n)}function k(e,t){e=e.replace(`#`,``);let n=parseInt(e.slice(0,2),16),r=parseInt(e.slice(2,4),16),i=parseInt(e.slice(4,6),16),a=e=>Math.max(0,Math.min(255,Math.round(e*(100+t)/100)));return`#${a(n).toString(16).padStart(2,`0`)}${a(r).toString(16).padStart(2,`0`)}${a(i).toString(16).padStart(2,`0`)}`}function A(e,t,n,r,i,a,o,c,l,u,d=[]){let f=Math.max(0,s(e.start,t.start)),p=Math.min(r-1,s(e.end,t.start));if(p<f)return``;let m=f*n+Math.min(1,n*.15),h=Math.max(2,(p-f+1)*n-Math.min(2,n*.3)),g=a===null?null:Math.max(0,Math.min(100,a)),_=o&&g!==null?`<span class="progress-fill" style="width:${g}%; --progress-color: ${c||`#334155`}"></span>`+(h>35&&d.length===0?`<span class="bar-label">${Math.round(g)}%</span>`:``):``,v=d.length>0?`<span class="bar-resource">${V(d.join(`, `))}</span>`:``,y=``,b=``;if(i.includes(`global-bar`))y=[`left:${m}px`,`width:${h}px`,l===void 0?`top:50%;transform:translateY(-50%)`:`top:${l}px`,`height:${u}px`,`--bar-main: linear-gradient(135deg, #0b1220 0%, #141e36 25%, #1e2d47 50%, #2a4266 75%, #1e2d47 100%)`,`--bar-glow: rgba(11, 18, 32, 0.5)`,`--bar-highlight: rgba(255,255,255,0.18)`,`--bar-accent: rgba(59, 130, 246, 0.15)`].join(`;`),b=_+v;else if(i.includes(`project-bar`))y=[`left:${m}px`,`width:${h}px`,l===void 0?`top:50%;transform:translateY(-50%)`:`top:${l}px`,`height:${u}px`,`--bar-main: linear-gradient(135deg, #152a44 0%, #1e3a5f 20%, #2d5a8a 40%, #3b82f6 55%, #2d5a8a 70%, #1e3a5f 85%, #152a44 100%)`,`--bar-glow: rgba(21, 42, 68, 0.4)`,`--bar-highlight: rgba(96, 165, 250, 0.3)`,`--bar-accent: rgba(147, 197, 253, 0.2)`].join(`;`),b=_+v;else if(i.includes(`bar-real`)&&!i.includes(`subtask-bar`)){let e=c||`#2563eb`;y=[`left:${m}px`,`width:${h}px`,l===void 0?`top:50%;transform:translateY(-50%)`:`top:${l}px`,`height:${u}px`,`--bar-main: linear-gradient(135deg, ${k(e,-25)} 0%, ${k(e,-15)} 20%, ${e} 40%, ${k(e,10)} 60%, ${k(e,20)} 80%, ${e} 100%)`,`--bar-glow: ${e}55`,`--bar-highlight: ${k(e,35)}50`,`--bar-accent: ${k(e,45)}30`].join(`;`),b=_+v}else if(i.includes(`bar-theoretical`)){let e=c||`#64748b`;y=[`left:${m}px`,`width:${h}px`,l===void 0?`top:50%;transform:translateY(-50%)`:`top:${l}px`,`height:${u}px`,`--bar-main: ${e}`,`--bar-pastel: ${k(e,70)}`,`--bar-pattern: ${k(e,85)}`].join(`;`),b=``}else if(i.includes(`subtask-bar`)){let e=c||`#64748b`;y=i.includes(`bar-theoretical`)?[`left:${m}px`,`width:${h}px`,l===void 0?`top:50%;transform:translateY(-50%)`:`top:${l}px`,`height:${u}px`,`--bar-main: ${e}`,`--bar-pastel: ${k(e,70)}`,`--bar-pattern: ${k(e,85)}`].join(`;`):[`left:${m}px`,`width:${h}px`,l===void 0?`top:50%;transform:translateY(-50%)`:`top:${l}px`,`height:${u}px`,`--bar-main: linear-gradient(135deg, ${k(e,-20)} 0%, ${k(e,-10)} 30%, ${e} 50%, ${k(e,12)} 70%, ${k(e,18)} 100%)`,`--bar-glow: ${e}40`,`--bar-highlight: ${k(e,30)}40`,`--bar-accent: ${k(e,40)}25`].join(`;`),b=_+v}else y=[`left:${m}px`,`width:${h}px`,l===void 0?`top:50%;transform:translateY(-50%)`:`top:${l}px`,u===void 0?``:`height:${u}px`,c?`background-color:${c}`:``].filter(Boolean).join(`;`),b=_+v;let x=`${H(e.start)} – ${H(e.end)}${g===null?``:` · ${Math.round(g)}%`}${d.length>0?` · ${d.join(`, `)}`:``}`;return`<div class="bar ${i}" style="${y}" title="${V(x)}">${b}</div>`}function j(n,r,o,c,l=!1){let d=h[o.paperSize],[f,p]=o.orientation===`landscape`?[d.height,d.width]:[d.width,d.height],m=(f-20)*g,y=(p-20)*g,b=r.reduce((t,r)=>{let i=e(r.id,n);return i?t?{start:i.start<t.start?i.start:t.start,end:i.end>t.end?i.end:t.end}:i:t},null);if(!b)return W(o,c);let x=a(r,n),S={start:new Date(b.start),end:new Date(b.end)},w=new Map(r.map(e=>[e.id,t(e,n,l)]));if(n.forEach(e=>{r.some(t=>t.id===e.projectId)&&e.layers.forEach(t=>{let r=u(e.id,t.id,n);r.start<S.start&&(S.start=r.start),r.end>S.end&&(S.end=r.end)})}),x){let e=w.get(x.projectId)??0,t=i(x.date,e),n=t[t.length-1];n&&n>S.end&&(S.end=n)}let T=s(S.end,S.start)+1,E=[{type:`global`}];r.forEach(e=>{E.push({type:`project`,project:e}),n.filter(t=>t.projectId===e.id&&!t.parentId).forEach(e=>{E.push({type:`task`,task:e}),n.filter(t=>t.parentId===e.id).forEach(e=>E.push({type:`subtask`,task:e}))})});let D=y-68-C-30,O=[],k=[],A=0;E.forEach(e=>{let t=B(e);k.length&&A+t>D&&(O.push(k),k=[],A=0),k.push(e),A+=t}),k.length&&O.push(k);let j=m*v,P=m-j,F=P/T,I=O.length,L=c||`Diagramme de Gantt`,R=`${H(S.start)} – ${H(S.end)}`,z=O.map((e,t)=>{let i=C,a=e.map(e=>{let t=B(e),a=N(e,n,r,b,S,T,F,j,P,t,o,w,x),s=`<div class="print-row${e.type===`global`?` global-project-row`:``}" style="top:${i}px;height:${t}px">${a}</div>`;return i+=t,s}).join(``),s=M(S.start,T,F,j,P,C);return`
        <section class="print-page">
          <header class="page-heading">
            <div>
              <h1>${V(L)}</h1>
              <p>${R} <span>·</span> ${r.length} projets <span>·</span>
                ${n.filter(e=>!e.parentId).length} tâches
                <span>·</span> ${n.filter(e=>e.parentId).length} sous-tâches
              </p>
            </div>
            <div class="page-number">${t+1} / ${I}</div>
          </header>
          <div class="print-table" style="height:${i}px">
            ${s}
            ${a}
          </div>
          <footer class="legend">
            <span><i class="legend-project"></i> Projet</span>
            <span><i class="legend-real"></i> Réel</span>
            <span><i class="legend-theoretical"></i> Théorique</span>
            <span><i class="legend-progress"></i> Avancement</span>
            ${l?`<span><i class="legend-margin"></i> Marge de sécurité</span>`:``}
          </footer>
        </section>`}).join(``);return`<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${V(L)} - Gantt</title>
  <style>
    @page { size: ${o.paperSize} ${o.orientation}; margin: ${_}mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    html, body { margin: 0; padding: 0; color: #172033; font-family: Inter, "Segoe UI", Arial, sans-serif; }
    body { font-size: 9px; line-height: 1.4; }
    .print-page {
      position: relative; width: ${m}px; min-height: ${y}px;
      overflow: hidden; page-break-after: always; break-after: page;
      background: #fff; padding-top: 2px;
    }
    .print-page:last-child { page-break-after: auto; break-after: auto; }

    /* Elegant page heading with subtle accent */
    .page-heading {
      height: 68px; display: flex; align-items: flex-start; justify-content: space-between;
      padding: 4px 6px 10px;
      border-bottom: 2px solid #1e293b;
      background: linear-gradient(180deg, #f8fafc 0%, #f1f5f9 50%, #fff 100%);
      position: relative;
    }
    .page-heading::before {
      content: '';
      position: absolute;
      bottom: -2px;
      left: 0;
      right: 0;
      height: 2px;
      background: linear-gradient(90deg, #0f172a 0%, #1e3a5f 25%, #3b82f6 50%, #1e3a5f 75%, #0f172a 100%);
    }
    .page-heading h1 {
      margin: 0 0 6px; color: #0f172a; font-size: 20px; font-weight: 800; letter-spacing: -.4px;
      text-shadow: 0 1px 0 rgba(255,255,255,0.5);
    }
    .page-heading p { margin: 0; color: #475569; font-size: 8.5px; font-weight: 500; }
    .page-heading p span { padding: 0 4px; color: #94a3b8; }
    .page-number {
      color: #475569; font-size: 9px; font-weight: 700; padding-top: 4px;
      background: linear-gradient(180deg, #f1f5f9 0%, #e2e8f0 100%); padding: 2px 8px; border-radius: 4px;
      border: 1px solid #cbd5e1;
      box-shadow: 0 1px 2px rgba(15,23,42,.08);
    }

    .print-table { position: relative; width: ${m}px; }

    /* Refined header with subtle gradient */
    .print-header {
      position: absolute; top: 0; left: 0; right: 0; height: ${C}px;
      display: flex; background: linear-gradient(180deg, #f8fafc 0%, #eef3f9 100%);
      border-bottom: 2px solid #dce3ed; z-index: 2;
    }
    .print-header::after {
      content: '';
      position: absolute;
      bottom: -2px;
      left: 0;
      right: 0;
      height: 1px;
      background: linear-gradient(90deg, transparent, #94a3b8, transparent);
    }
    .sidebar-head {
      flex: 0 0 ${j}px; display: flex; align-items: center; padding: 0 10px;
      color: #334155; font-size: 8px; font-weight: 800; text-transform: uppercase; letter-spacing: .8px;
      border-right: 2px solid #dce3ed;
      background: linear-gradient(180deg, #f1f5f9 0%, #eef3f9 100%);
    }
    .timeline-head { position: relative; height: 100%; overflow: hidden; }
    .day-cell {
      position: absolute; inset-block: 0; display: flex; flex-direction: column; justify-content: center;
      align-items: center; border-right: 1px solid #e4e9f0; color: #64748b; font-size: 6px;
      white-space: nowrap; padding: 2px 1px;
    }
    .day-cell .day { color: #334155; font-size: 7px; font-weight: 700; margin-top: 1px; }
    .day-cell.weekend { background: linear-gradient(180deg, #f1f5f9 0%, #e7edf5 100%); color: #94a3b8; }
    .day-cell.weekend::before {
      content: '';
      position: absolute;
      top: 0; bottom: 0; left: 0; right: 0;
      background: repeating-linear-gradient(45deg, rgba(148,163,184,.03) 0, rgba(148,163,184,.03) 1px, transparent 1px, transparent 8px);
      pointer-events: none;
    }
    .day-cell.today {
      background: linear-gradient(180deg, #eff6ff 0%, #dbeafe 100%);
      color: #2563eb; border-right-color: #93c5fd;
    }
    .day-cell.today::before {
      content: '';
      position: absolute;
      top: 0; bottom: 0; left: 0; right: 0;
      background: radial-gradient(ellipse at center, rgba(59,130,246,.15) 0%, transparent 70%);
      pointer-events: none;
    }
    .day-cell.today .day { color: #1d4ed8; }

    /* Rows with alternating subtle background */
    .print-row { position: absolute; left: 0; right: 0; border-bottom: 1px solid #eef1f5; }
    .print-row:nth-child(even) .row-sidebar { background-color: #fafbfd; }
    .print-row:nth-child(even) .row-timeline { background-color: #fafbfd; }
    .row-sidebar {
      position: absolute; inset: 0 auto 0 0; display: flex; align-items: center; overflow: hidden;
      padding: 0 10px; white-space: nowrap; text-overflow: ellipsis; border-right: 1px solid #e5eaf1;
      color: #334155; background: #fff; font-size: 8px;
    }
    .row-timeline {
      position: absolute; inset-block: 0; overflow: hidden;
      background-image: repeating-linear-gradient(to right, transparent 0, transparent ${F-1}px, #edf1f6 ${F-1}px, #edf1f6 ${F}px);
    }
    .print-row:nth-child(even) .row-sidebar, .print-row:nth-child(even) .row-timeline { background-color: #fafbfd; }
    .global-project-row .row-sidebar { color: #fff; background: linear-gradient(135deg, #0b1220 0%, #141e36 50%, #1e2d47 100%); font-size: 10px; font-weight: 750; letter-spacing: .15px; border-right: 2px solid #0b1220; }
    .global-project-row .row-timeline { background-color: #f2f6fb; }
    .project-row .row-sidebar { color: #1e3a5f; background: linear-gradient(180deg, #edf3fa 0%, #e0eaf6 100%); font-weight: 750; text-transform: uppercase; letter-spacing: .3px; font-size: 8px; border-right: 2px solid #2d5a8a; }
    .project-row .row-timeline { background-color: #f7f9fc; }
    .task-name { overflow: hidden; text-overflow: ellipsis; }
    .subtask-row .row-sidebar { color: #64748b; font-size: 7.5px; }
    .task-name::before { content: ""; display: inline-block; width: 7px; height: 1px; margin: 0 6px 2px 0; background: #aab8ca; }
    .subtask-row .task-name { padding-left: 16px; }
    .subtask-row .task-name::before { width: 11px; }
    .bar {
      position: absolute; border-radius: 6px; overflow: visible; isolation: isolate;
      /* Base shadow, will be enhanced by custom properties */
      box-shadow:
        0 1px 3px var(--bar-glow, rgba(15, 23, 42, .20)),
        inset 0 1px var(--bar-highlight, rgba(255,255,255,.35)),
        inset 0 -1px var(--bar-accent, transparent);
      transition: box-shadow 0.2s ease, transform 0.1s ease;
    }
    /* Real bars (tasks) - use custom properties for color */
    .bar-real {
      height: 12px;
      border: 1px solid rgba(15,23,42,.12);
      background: var(--bar-main, linear-gradient(180deg, rgba(255,255,255,.25), rgba(15,23,42,.16)));
      /* Add subtle inner highlight for 3D effect */
      box-shadow:
        0 1px 3px var(--bar-glow, rgba(15, 23, 42, .20)),
        0 2px 6px var(--bar-glow, rgba(15, 23, 42, .15)),
        inset 0 1px var(--bar-highlight, rgba(255,255,255,.4)),
        inset 0 -1px var(--bar-accent, transparent);
    }
    /* Theoretical bars - elegant dashed pattern with pastel fill */
    .bar-theoretical {
      height: 9px;
      border: 1px dashed var(--bar-main, rgba(51,65,85,.6));
      background:
        /* Pattern overlay */
        repeating-linear-gradient(
          135deg,
          var(--bar-pattern, rgba(255,255,255,.4)) 0,
          var(--bar-pattern, rgba(255,255,255,.4)) 2px,
          transparent 2px,
          transparent 5px
        ),
        /* Pastel base */
        var(--bar-pastel, repeating-linear-gradient(135deg, rgba(255,255,255,.6) 0 3px, transparent 3px 6px)) !important;
      box-shadow:
        0 1px 2px var(--bar-glow, rgba(51, 65, 85, .15)),
        inset 0 1px rgba(255,255,255,.3);
      opacity: .95;
    }
    .subtask-bar.bar-real { height: 9px; }
    .subtask-bar.bar-theoretical { height: 7px; }
    /* Global project bar - deep elegant with premium feel */
    .global-bar {
      height: 20px; border-radius: 8px;
      border: 1px solid #0b1220;
      background: var(--bar-main, linear-gradient(135deg, #0b1220 0%, #141e36 25%, #1e2d47 50%, #2a4266 75%, #1e2d47 100%));
      box-shadow:
        0 2px 8px var(--bar-glow, rgba(11, 18, 32, 0.5)),
        0 4px 16px var(--bar-glow, rgba(11, 18, 32, 0.3)),
        inset 0 1px var(--bar-highlight, rgba(255,255,255,0.2)),
        inset 0 -1px var(--bar-accent, rgba(59, 130, 246, 0.15));
    }
    /* Project bar - professional blue with multi-stop gradient */
    .project-bar {
      height: 13px; border-radius: 6px;
      border: 1px solid rgba(21, 42, 68, .3);
      background: var(--bar-main, linear-gradient(135deg, #152a44 0%, #1e3a5f 20%, #2d5a8a 40%, #3b82f6 55%, #2d5a8a 70%, #1e3a5f 85%, #152a44 100%));
      box-shadow:
        0 1px 4px var(--bar-glow, rgba(21, 42, 68, 0.4)),
        0 2px 8px var(--bar-glow, rgba(21, 42, 68, 0.25)),
        inset 0 1px var(--bar-highlight, rgba(96, 165, 250, 0.35)),
        inset 0 -1px var(--bar-accent, rgba(147, 197, 253, 0.2));
    }
    /* Progress fill - uses --progress-color custom property */
    .progress-fill {
      position: absolute; z-index: 0; inset: 0 auto 0 0; border-radius: inherit;
      background: linear-gradient(90deg, var(--progress-color, #334155), var(--progress-color, #334155));
      opacity: 0.55;
      /* Add subtle pattern overlay for depth */
      background-image:
        linear-gradient(90deg, var(--progress-color, #334155), var(--progress-color, #334155)),
        repeating-linear-gradient(
          45deg,
          rgba(255,255,255,.1) 0,
          rgba(255,255,255,.1) 1px,
          transparent 1px,
          transparent 3px
        );
    }
    .bar-label {
      position: absolute; z-index: 1; inset: 0; display: flex; justify-content: center; align-items: center;
      color: #fff; font-size: 7px; font-weight: 750; text-shadow: 0 1px 2px rgba(0,0,0,.6), 0 0 1px rgba(0,0,0,.4);
      white-space: nowrap;
      pointer-events: none;
    }
    .bar-resource {
      position: absolute; z-index: 2; left: 50%; top: 50%; transform: translate(-50%,-50%);
      max-width: ${P}px; overflow: hidden; color: #fff; font-size: 6px; font-weight: 700;
      text-shadow: 0 1px 2px #111, 1px 0 1px #111, -1px 0 1px #111;
      white-space: nowrap; text-overflow: ellipsis;
      pointer-events: none;
    }
    .print-safety-margin {
      position: absolute; z-index: 3; border: 1px solid #ec4899; border-radius: 6px;
      background: linear-gradient(135deg, #f9a8d4 0%, #f472b6 50%, #ec4899 100%);
      box-shadow:
        0 1px 4px rgba(236,72,153,.35),
        0 2px 8px rgba(236,72,153,.2),
        inset 0 1px rgba(255,255,255,.3);
      /* Subtle pattern for safety margin */
      background-image:
        linear-gradient(135deg, #f9a8d4 0%, #f472b6 50%, #ec4899 100%),
        repeating-linear-gradient(
          45deg,
          rgba(255,255,255,.15) 0,
          rgba(255,255,255,.15) 1px,
          transparent 1px,
          transparent 4px
        );
    }
    .global-bar .bar-label { font-size: 8px; }
    .print-marker { position: absolute; z-index: 5; top: 4px; width: 16px; height: 22px; overflow: visible; }

    /* Enhanced row sidebar styles */
    .row-sidebar {
      position: absolute; inset: 0 auto 0 0; display: flex; align-items: center; overflow: hidden;
      padding: 0 10px; white-space: nowrap; text-overflow: ellipsis; border-right: 1px solid #e5eaf1;
      font-size: 8px;
    }
    .global-project-row .row-sidebar {
      color: #fff; background: #172a46; font-size: 10px; font-weight: 750; letter-spacing: .15px;
      border-right: 2px solid #0f172a;
    }
    .global-project-row .row-timeline { background-color: #f2f6fb; }
    .project-row .row-sidebar {
      color: #1e3a5f; background: #edf3fa; font-weight: 750; text-transform: uppercase; letter-spacing: .3px;
      font-size: 8px; border-right: 2px solid #2d5a8a;
    }
    .project-row .row-timeline { background-color: #f7f9fc; }
    .task-name { overflow: hidden; text-overflow: ellipsis; }
    .subtask-row .row-sidebar { color: #64748b; font-size: 7.5px; }
    .task-name::before { content: ""; display: inline-block; width: 7px; height: 1px; margin: 0 6px 2px 0; background: #aab8ca; }
    .subtask-row .task-name { padding-left: 16px; }
    .subtask-row .task-name::before { width: 11px; }
    .print-sidebar-title, .task-name {
      flex: 0 1 auto; min-width: 0; max-width: 66%; overflow: hidden; text-overflow: ellipsis;
    }
    .print-sidebar-count { flex: 0 0 auto; margin-left: 3px; color: #64748b; font-size: 7.5px; }
    .print-progress-circle { display: inline-block; flex: 0 0 auto; margin-left: 4px; overflow: visible; }
    .print-safety-badge {
      flex: 0 0 auto; margin-left: auto; padding: 3px 6px; border: 1px solid #f9a8d4;
      border-radius: 4px; color: #be185d; background: #fdf2f8; font-size: 7px;
      font-weight: 650; letter-spacing: 0; text-transform: none;
    }
    .print-sidebar-flags { display: inline-flex; flex: 0 0 auto; align-items: center; gap: 3px; margin-left: auto; }
    .print-sidebar-flag { width: 12px; height: 16px; overflow: visible; }
    .legend {
      display: flex; flex-wrap: wrap; gap: 16px; align-items: center; height: auto; min-height: 24px;
      margin-top: 8px; padding: 8px 6px; color: #475569; font-size: 7.5px; font-weight: 500;
      background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px;
    }
    .legend span { display: inline-flex; align-items: center; gap: 6px; padding: 0 2px; }
    .legend i { width: 18px; height: 9px; border-radius: 4px; display: inline-block; flex-shrink: 0; }
    .legend-project { background: linear-gradient(135deg, #152a44 0%, #1e3a5f 30%, #2d5a8a 50%, #3b82f6 70%, #2d5a8a 100%); border: 1px solid #dce3ed; box-shadow: inset 0 1px rgba(96, 165, 250, .3); }
    .legend-real {
      background: linear-gradient(135deg, #1d4ed8 0%, #2563eb 30%, #3b82f6 50%, #60a5fa 70%, #93c5fd 100%);
      border: 1px solid #93c5fd; box-shadow: inset 0 1px rgba(255,255,255,.4);
    }
    .legend-theoretical {
      background: repeating-linear-gradient(135deg, #cbd5e1 0 2px, transparent 2px 5px);
      border: 1px dashed #94a3b8;
    }
    .legend-progress { background: linear-gradient(90deg, #334155 0%, #475569 100%); }
    .legend-margin {
      background: linear-gradient(135deg, #f9a8d4 0%, #f472b6 50%, #ec4899 100%);
      border: 1px solid #ec4899; box-shadow: inset 0 1px rgba(255,255,255,.3);
    }
    @media screen {
      body { background: linear-gradient(135deg, #eef2f7 0%, #e2e8f0 100%); padding: 20px; }
      .print-page { margin: 0 auto 24px; box-shadow: 0 20px 50px rgba(15,23,42,.2), 0 8px 20px rgba(15,23,42,.12), 0 2px 6px rgba(15,23,42,.08); border-radius: 8px; overflow: hidden; }
      .print-page:hover { box-shadow: 0 24px 60px rgba(15,23,42,.25), 0 12px 24px rgba(15,23,42,.15), 0 3px 8px rgba(15,23,42,.1); }
    }
    @media print {
      .print-page { padding-top: 2px; }
      .legend { border: none; background: none; box-shadow: none; }
    }
  </style>
</head>
<body>${z}</body>
</html>`.trim()}function M(e,t,n,r,i,a){return`<div class="print-header" style="height:${a}px">
    <div class="sidebar-head" style="width:${r}px">Planning</div>
    <div class="timeline-head" style="width:${i}px">${Array.from({length:t},(t,r)=>{let i=new Date(e);i.setDate(i.getDate()+r);let a=i.getDay()===0||i.getDay()===6,o=U(i,new Date);return`<div class="day-cell${a?` weekend`:``}${o?` today`:``}" style="left:${r*n}px;width:${n}px">
      <span>${i.toLocaleDateString(`fr-FR`,{weekday:`short`}).slice(0,2)}</span>
      <span class="day">${i.getDate()}</span>
    </div>`}).join(``)}</div>
  </div>`}function N(t,a,o,s,c,d,f,p,m,h,g,_,v){let y=`left:${p}px;width:${m}px`;if(t.type===`global`){let e=n(o,a),t=A(s,c,f,d,`global-bar`,e,g.includeProgress),r=P(e,`Progression du Projet Global`,26),i=z(o,a,c,d,f,_,v);return`<div class="row-sidebar" style="width:${p}px">
        <span class="print-sidebar-title">Projet global</span>${r}
      </div>
      <div class="row-timeline global-row" style="${y}">${t}${L(o,a,c,d,f,_,v)}${i}</div>`}if(t.type===`project`&&t.project){let r=e(t.project.id,a),i=n([t.project],a),o=a.filter(e=>e.projectId===t.project?.id&&!e.parentId).length,s=_.get(t.project.id)??0,l=P(i,`Progression du projet ${t.project.name}`,23),u=F(s),m=r?A(r,c,f,d,`project-bar`,i,g.includeProgress):``;return`<div class="row-sidebar" style="width:${p}px">
        <span class="print-sidebar-title">${V(t.project.name)}</span>
        <span class="print-sidebar-count">(${o})</span>
        ${l}${u}
      </div>
      <div class="row-timeline" style="${y}">${m}</div>`}if(!t.task)return``;let b=t.task,x=D(O(b,a),`main`),S=o.find(e=>e.id===b.projectId),C=S?l(S,`finish`):[],w=S?_.get(S.id)??0:0,T=a.filter(e=>e.parentId===b.id).length,E=P(r(b,a),`Progression de ${b.name}`,t.type===`subtask`?18:20),k=I(b,S),j=b.layers.map(e=>{let n=u(b.id,e.id,a),r=b.layers.length>1?e.type===`theoretique`?Math.max(2,(h-20)/2):Math.max(2,(h+2)/2):(h-(e.type===`theoretique`?9:12))/2,o=e.type===`theoretique`?9:12,s=A(n,c,f,d,`${e.type===`theoretique`?`bar-theoretical`:`bar-real`}${t.type===`subtask`?` subtask-bar`:``}`,g.includeProgress?e.progress??null:null,g.includeProgress,x,r,o,e.resources?.map(e=>e.trim()).filter(Boolean)??[]),l=v!==null&&S!==void 0&&v.projectId===S.id&&v.taskId===b.id&&v.layerId===e.id;return`${s}${R(w>0&&C.includes(e.id)&&l?i(n.end,w):[],c,d,f,r,o)}`}).join(``),M=t.type===`subtask`?`subtask-row`:`task-row`;return`<div class="row-sidebar" style="width:${p}px">
      <span class="task-name">${V(b.name)}</span>
      <span class="print-sidebar-count">(${T})</span>
      ${E}${k}
    </div>
    <div class="row-timeline ${M}" style="${y}">${j}</div>`}function P(e,t,n){let r=e===null||!Number.isFinite(e)?0:Math.min(100,Math.max(0,e)),i=Math.round(r),a=2.3,o=n/2,s=(n-a)/2,c=2*Math.PI*s,l=c*(1-r/100),u=V(`${t} : ${i}%`);return`<svg class="print-progress-circle" width="${n}" height="${n}" viewBox="0 0 ${n} ${n}" role="img" aria-label="${u}">
    <title>${u}</title>
    <circle cx="${o}" cy="${o}" r="${s}" fill="none" stroke="#d1d5db" stroke-width="${a}"/>
    <circle cx="${o}" cy="${o}" r="${s}" fill="none" stroke="#14b8a6" stroke-width="${a}" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${l}" transform="rotate(-90 ${o} ${o})"/>
    <text x="${o}" y="${o}" text-anchor="middle" dominant-baseline="central" fill="#0f766e" font-size="${n*.28}" font-weight="700">${i}%</text>
  </svg>`}function F(e){return e<=0?``:`<span class="print-safety-badge" title="Marge de sécurité : ${e} jour${e>1?`s`:``} ouvré${e>1?`s`:``}">🛡️ +${e}j</span>`}function I(e,t){if(!t)return``;let n=new Set(e.layers.map(e=>e.id)),r=l(t,`start`).some(e=>n.has(e)),i=l(t,`finish`).some(e=>n.has(e));return!r&&!i?``:`<span class="print-sidebar-flags">${r?`<svg class="print-sidebar-flag" viewBox="0 0 16 20" role="img" aria-label="Drapeau Début" title="Début">
        <line x1="3" y1="1" x2="3" y2="19" stroke="#15803d" stroke-width="2"/>
        <path d="M4 2h10l-3.5 4L14 10H4z" fill="#22c55e" stroke="#15803d" stroke-width=".7"/>
      </svg>`:``}${i?`<svg class="print-sidebar-flag" viewBox="0 0 16 20" role="img" aria-label="Drapeau Fin" title="Fin">
        <line x1="3" y1="1" x2="3" y2="19" stroke="#374151" stroke-width="2"/>
        <path d="M4 2h10v12H4z" fill="#fff" stroke="#111827" stroke-width=".8"/>
        <path d="M4 2h3v3H4zm6 0h4v3h-4zM7 5h3v3H7zm-3 3h3v3H4zm6 0h4v3h-4z" fill="#111827"/>
      </svg>`:``}</span>`}function L(e,t,n,r,a,o,s){if(!s)return``;let c=e.find(e=>e.id===s.projectId),l=t.find(e=>e.id===s.taskId),d=l?.layers.find(e=>e.id===s.layerId),f=o.get(s.projectId)??0;return!c||!l||!d||f===0?``:R(i(u(l.id,d.id,t).end,f),n,r,a,9,18)}function R(e,t,n,r,i,a){if(e.length===0)return``;let o=Math.max(0,s(e[0],t.start)),c=Math.min(n-1,s(e[e.length-1],t.start));if(c<o)return``;let l=(c-o+1)*r,u=e.length;return`<div class="print-safety-margin" style="left:${o*r}px;top:${i}px;width:${l}px;height:${a}px" title="Marge de sécurité — ${u} jour${u>1?`s`:``}"></div>`}function z(e,t,n,r,a,o,c){let d=e.flatMap(e=>[`start`,`finish`].flatMap(n=>l(e,n).flatMap(r=>{let a=t.find(t=>t.projectId===e.id&&t.layers.some(e=>e.id===r)),s=a?.layers.find(e=>e.id===r);if(!a||!s)return[];let l=u(a.id,s.id,t),d=n===`finish`&&c!==null&&c.projectId===e.id&&c.taskId===a.id&&c.layerId===s.id?o.get(e.id)??0:0,f=n===`finish`&&d>0?i(l.end,d):[];return[{type:n,projectName:e.name,date:n===`start`?l.start:f[f.length-1]??l.end}]}))),f=new Map;return d.map(e=>{let t=s(e.date,n.start);if(t<0||t>=r)return``;let i=e.date.getTime(),o=d.filter(e=>e.date.getTime()===i).length,c=f.get(i)??0;f.set(i,c+1);let l=o>1?(c-(o-1)/2)*10:0,u=(t+.5)*a-8+l,p=e.type===`start`?`Début`:`Fin`,m=e.type===`start`?`<line x1="4" y1="2" x2="4" y2="21" stroke="#15803d" stroke-width="2"/>
         <path d="M5 3h10l-3.5 4L15 11H5z" fill="#22c55e" stroke="#15803d" stroke-width=".7"/>`:`<line x1="4" y1="2" x2="4" y2="21" stroke="#374151" stroke-width="2"/>
         <path d="M5 3h10v12H5z" fill="#fff" stroke="#111827" stroke-width=".8"/>
         <path d="M5 3h3.3v3H5zm6.7 0H15v3h-3.3zM8.3 6H11v3H8.3zM5 9h3.3v3H5zm6.7 0H15v3h-3.3z" fill="#111827"/>`;return`<svg class="print-marker marker-${e.type}" style="left:${u}px" viewBox="0 0 16 22" role="img" aria-label="${p} — ${V(e.projectName)}">
      <title>${p} — ${V(e.projectName)} — ${H(e.date)}</title>${m}</svg>`}).join(``)}function B(e){return e.type===`global`?y:e.type===`project`?b:e.type===`subtask`?S:x}function V(e){return e.replace(/[&<>"']/g,e=>({"&":`&amp;`,"<":`&lt;`,">":`&gt;`,'"':`&quot;`,"'":`&#39;`})[e])}function H(e){return e.toLocaleDateString(`fr-FR`)}function U(e,t){return e.getFullYear()===t.getFullYear()&&e.getMonth()===t.getMonth()&&e.getDate()===t.getDate()}function W(e,t){let n=V(t||`Diagramme de Gantt`);return`<!DOCTYPE html><html lang="fr"><head><meta charset="UTF-8">
    <title>${n} - Gantt</title>
    <style>@page{size:${e.paperSize} ${e.orientation};margin:10mm}
      body{font-family:Arial,sans-serif;color:#172033;text-align:center;padding:40px}
      h1{font-size:22px}p{color:#64748b}</style>
    </head><body><h1>${n}</h1><p>Aucune donnée à imprimer</p></body></html>`}var G=o(),K=({tasks:e,projects:t,defaultTitle:n,safetyMarginEnabled:r,menuItem:i=!1,onOpen:a})=>{let o=typeof window<`u`?localStorage.getItem(`gantt-title`):null,s=n??o??``,[c,l]=(0,p.useState)({paperSize:`A4`,title:s}),[u,d]=(0,p.useState)(!1),f=()=>{let n=j(e,t,{paperSize:c.paperSize,orientation:`landscape`,includeProjectNames:!0,includeProgress:!0},c.title||`Diagramme de Gantt`,r),i=new Blob([n],{type:`text/html`}),a=URL.createObjectURL(i),o=window.open(a,`_blank`,`noopener,noreferrer`);if(o&&!o.closed){o.focus();let e=!1,t=()=>{if(!e){e=!0;try{o.print()}catch{console.warn(`Print window could not be opened for printing`)}setTimeout(()=>URL.revokeObjectURL(a),1e4)}};o.onload=()=>{setTimeout(t,500)},setTimeout(t,2e3)}else{URL.revokeObjectURL(a);let e=document.createElement(`iframe`);e.style.cssText=`
        position: fixed;
        top: 0;
        left: 0;
        width: 100vw;
        height: 100vh;
        border: none;
        z-index: 2147483647;
        background: white;
      `,e.setAttribute(`sandbox`,`allow-scripts allow-same-origin allow-forms allow-modals`);let t=!1,r=()=>{if(!t){t=!0;try{e.contentWindow?.focus(),e.contentWindow?.print()}catch{console.warn(`Iframe could not be opened for printing`)}setTimeout(()=>{document.body.contains(e)&&document.body.removeChild(e)},1e4)}};e.onload=r,e.srcdoc=n,document.body.appendChild(e),setTimeout(r,2e3)}};return(0,G.jsxs)(G.Fragment,{children:[(0,G.jsxs)(`button`,{onClick:()=>{l(e=>({...e,title:s})),d(!0),a?.()},className:i?`flex w-full items-center gap-3 rounded-md px-3 py-2 text-left text-sm text-foreground hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring`:`p-2 text-foreground bg-card border border-border rounded-md hover:bg-accent transition-colors`,title:`Imprimer le Gantt (A4/A3 paysage)`,"aria-label":`Imprimer le Gantt`,children:[(0,G.jsxs)(`svg`,{width:`20`,height:`20`,viewBox:`0 0 24 24`,fill:`none`,stroke:`currentColor`,strokeWidth:`2`,strokeLinecap:`round`,strokeLinejoin:`round`,"aria-hidden":`true`,children:[(0,G.jsx)(`path`,{d:`M6 9V2h12v7`}),(0,G.jsx)(`rect`,{x:`6`,y:`14`,width:`12`,height:`8`,rx:`1`}),(0,G.jsx)(`path`,{d:`M10 14v8M14 14v8`})]}),i&&(0,G.jsx)(`span`,{children:`Imprimer le Gantt`})]}),u&&(0,m.createPortal)((0,G.jsx)(`div`,{className:`fixed inset-0 z-50 flex items-center justify-center bg-black/50`,onClick:()=>d(!1),children:(0,G.jsxs)(`div`,{className:`bg-card rounded-lg p-6 w-full max-w-md shadow-xl`,onClick:e=>e.stopPropagation(),children:[(0,G.jsx)(`h3`,{className:`text-lg font-semibold mb-4`,children:`Imprimer le Gantt`}),(0,G.jsxs)(`div`,{className:`space-y-4`,children:[(0,G.jsxs)(`div`,{children:[(0,G.jsx)(`label`,{className:`block text-sm font-medium mb-2`,children:`Titre du document`}),(0,G.jsx)(`input`,{type:`text`,value:c.title,onChange:e=>l(t=>({...t,title:e.target.value})),placeholder:`Diagramme de Gantt`,className:`w-full px-3 py-2 border border-border rounded-md bg-card text-foreground`})]}),(0,G.jsxs)(`div`,{children:[(0,G.jsx)(`label`,{className:`block text-sm font-medium mb-2`,children:`Format de papier`}),(0,G.jsx)(`div`,{className:`flex gap-3`,children:[`A4`,`A3`].map(e=>(0,G.jsxs)(`button`,{onClick:()=>l(t=>({...t,paperSize:e})),className:`flex-1 py-2 px-3 rounded-md border-2 text-sm font-medium transition-colors ${c.paperSize===e?`border-primary bg-primary/10 text-primary`:`border-border hover:border-primary/50`}`,children:[e,` Paysage`,(0,G.jsx)(`br`,{}),(0,G.jsx)(`span`,{className:`text-xs font-normal opacity-70`,children:e===`A4`?`297 × 210 mm`:`420 × 297 mm`})]},e))})]})]}),(0,G.jsxs)(`div`,{className:`flex justify-end gap-3 mt-6`,children:[(0,G.jsx)(`button`,{onClick:()=>d(!1),className:`px-4 py-2 text-sm font-medium bg-card border border-border rounded-md hover:bg-accent transition-colors`,children:`Annuler`}),(0,G.jsx)(`button`,{onClick:()=>{f(),d(!1)},className:`px-4 py-2 text-sm font-medium bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors`,children:`Imprimer`})]})]})}),document.body)]})};export{K as PrintActionButton};