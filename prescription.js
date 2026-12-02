/* 핏로그 종목별 권장 처방.
   세트 수 범위(종목당 2~4세트)는 논문이 종목마다 정한 값이 아니라,
   주간 볼륨 근거(Schoenfeld et al. 2017 J Sports Sci)를 종목 단위로 나눈 실전 코칭 범위예요. */
(function (w) {
  const COMPOUND = ['bench', 'chestpress', 'cablepress', 'dips', 'pushup', 'pike', 'hinge', 'pulldown', 'pullup', 'row', 'ohp', 'squat', 'hack', 'legpress', 'lunge', 'thrust'];
  const HEAVY_MACHINE = ['hack', 'legpress']; // 핵·레그프레스는 대근육 복합처럼 3~4세트·긴 휴식
  const PRIMARY_PULL = ['pulldown', 'pullup'];
  const EXCEPT = {
    // id or base → kind
  };

  const PRESETS = {
    compound: { kind: 'compound', label: '대근육 복합', setLo: 3, setHi: 4, rest: '2~3분', rir: '1~2', rirText: '마지막 1~2개 여유' },
    machine:  { kind: 'machine',  label: '머신·보조 복합', setLo: 3, setHi: 3, rest: '90초~2분', rir: '1~2', rirText: '마지막 1~2개 여유' },
    iso:      { kind: 'iso',      label: '고립', setLo: 2, setHi: 3, rest: '60~90초', rir: '0~2', rirText: '마지막 0~2개 여유' },
    core:     { kind: 'core',     label: '코어', setLo: 2, setHi: 3, rest: '60초', rir: '0~2', rirText: '자세가 무너지기 직전' },
    cardio:   { kind: 'cardio',   label: '유산소', setLo: 1, setHi: 1, rest: '—', rir: '', rirText: '' }
  };

  function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function patOf(ex) {
    if (!ex || !w.FORMS || !w.FORMS.MAP) return null;
    const m = w.FORMS.MAP[ex.id] || (ex.base && w.FORMS.MAP[ex.base]);
    return m ? m[0] : null;
  }
  function kind(ex) {
    if (!ex) return 'iso';
    if (ex.type === 'cardio') return 'cardio';
    const id = ex.base || ex.id;
    if (EXCEPT[id] || EXCEPT[ex.id]) return EXCEPT[id] || EXCEPT[ex.id];
    if (ex.group === '복근' || ex.type === 'time') return 'core';
    const p = patOf(ex);
    if (p === 'lunge') return 'machine';
    if (p && COMPOUND.includes(p)) {
      if (HEAVY_MACHINE.includes(p) || PRIMARY_PULL.includes(p)) return 'compound';
      if (['machine', 'plate', 'cable'].includes(ex.load)) return 'machine';
      return 'compound';
    }
    if (ex.group === '복근') return 'core';
    return 'iso';
  }
  function repsOf(ex) {
    if (!ex) return '';
    if (ex.type === 'cardio') {
      const hi = (ex.range && ex.range[1]) || 40;
      const lo = (ex.range && ex.range[0]) || 20;
      return `${lo}~${hi}분`;
    }
    if (ex.type === 'time') {
      const r = ex.range || [30, 60];
      return `${r[0]}~${r[1]}초`;
    }
    if (typeof w.__fitlog?.progRange === 'function') {
      const [lo, hi] = w.__fitlog.progRange(ex);
      return `${lo}~${hi}회`;
    }
    if (ex.range && ex.range.length === 2) {
      const k = kind(ex);
      if (k === 'iso' && ex.range[0] >= 12) return `${ex.range[0]}~${ex.range[1]}회`;
      if (k === 'iso') return '10~15회';
      if (k === 'machine') return '8~12회';
      if (k === 'compound') return (['machine', 'plate', 'cable'].includes(ex.load) ? '8~12회' : '6~10회');
      return `${ex.range[0]}~${ex.range[1]}회`;
    }
    return (ex.rec && ex.rec.reps) || '8~12회';
  }
  function ptGroup(ex) {
    const P = w.PT_COACH;
    if (!P || !ex) return null;
    return typeof P.groupOf === 'function' ? P.groupOf(ex) : null;
  }
  // 달력 주(월요일~date). 한계는 PT 코치 weekBounds(프로필 반영)와 같은 값.
  function weekInfo(ex, date) {
    const P = w.PT_COACH, g = ptGroup(ex);
    if (!P || !g || !date || typeof P.countWeek !== 'function') return null;
    const week = P.countWeek(date);
    const t = week[g.name] ? week[g.name].t : 0;
    const st = P.weekStatus(g, t);
    const [lo, hi] = P.weekBounds(g);
    const span = typeof P.weekSpan === 'function' ? P.weekSpan(date).label : '';
    return { group: g, t, st, lo, hi, span };
  }
  function forEx(ex, opts) {
    const o = opts || {};
    const k = kind(ex);
    const pre = PRESETS[k] || PRESETS.iso;
    const wk = o.date ? weekInfo(ex, o.date) : null;
    let setTarget = pre.setLo === pre.setHi ? pre.setLo : (pre.setLo + 1 <= pre.setHi ? pre.setLo : pre.setHi);
    // 기본: 범위 가운데(복합 3, 고립 3에 가깝게 3 — 3~4면 부족 시 4)
    if (pre.setLo !== pre.setHi) setTarget = pre.setLo;
    let hint = '';
    if (wk) {
      if (wk.st.k === 'high' || wk.t >= wk.hi - 1) {
        setTarget = pre.setLo;
        hint = `이번 주${wk.span ? `(${wk.span})` : ''} ${wk.group.name} ${wk.t}세트로 코칭 상한(${wk.hi})에 가까워, 오늘은 ${setTarget}세트로 줄여 권장해요.`;
      } else if (wk.st.k === 'low') {
        setTarget = pre.setHi;
        hint = `이번 주${wk.span ? `(${wk.span})` : ''} ${wk.group.name} ${wk.t}세트라 오늘은 ${setTarget}세트 권장해요.`;
      } else {
        setTarget = pre.setLo === pre.setHi ? pre.setLo : Math.min(pre.setHi, pre.setLo + 0);
        // mid: compound 3 (lower of 3-4 is already 3). iso mid use 3 (setHi) if volume ok? use setLo+1 if possible mid
        setTarget = pre.kind === 'compound' ? 3 : (pre.setHi >= 3 && pre.kind !== 'cardio' ? 3 : pre.setLo);
        hint = `이번 주${wk.span ? `(${wk.span})` : ''} ${wk.group.name} ${wk.t}세트예요. 오늘은 ${setTarget}세트가 무난해요.`;
      }
    } else if (pre.kind === 'compound') setTarget = 3;
    else if (pre.kind === 'iso' || pre.kind === 'core') setTarget = 3;
    const today = o.todaySets != null ? o.todaySets : 0;
    const setsLabel = pre.setLo === pre.setHi ? `${pre.setLo}세트` : `${pre.setLo}~${pre.setHi}세트`;
    const reps = repsOf(ex);
    const rec = {
      kind: pre.kind,
      label: pre.label,
      setLo: pre.setLo,
      setHi: pre.setHi,
      setTarget,
      sets: setsLabel,
      reps,
      rest: pre.rest,
      rir: pre.rir,
      rirText: pre.rirText,
      hint,
      today,
      progress: pre.kind === 'cardio' ? '' : `${today}/${setTarget}세트`,
      line: pre.kind === 'cardio'
        ? `권장: ${reps} · 대화가 조금 힘든 중강도`
        : `권장: ${setTarget}세트 · ${reps} · 휴식 ${pre.rest}${pre.rirText ? ` · ${pre.rirText}` : ''}`
    };
    if (w.TRAIN && typeof w.TRAIN.adjustRx === 'function' && w.TRAIN.isActive()) w.TRAIN.adjustRx(rec, ex);
    return rec;
  }
  function line(ex, opts) { return forEx(ex, opts).line; }
  function evLink() {
    return `<a class="rx-ev" href="#/evidence">근거</a>`;
  }
  function cardHtml(ex, opts) {
    const rx = forEx(ex, opts);
    const prog = rx.progress
      ? `<span class="rx-prog${rx.today >= rx.setTarget ? ' ok' : ''}">오늘 ${esc(rx.progress)}</span>`
      : '';
    const hint = rx.hint ? `<p class="muted small rx-hint">${esc(rx.hint)}</p>` : '';
    const prof = rx.profileLabel ? `<div class="tr-badge"><span class="tr-tag">${esc(rx.profileLabel)}</span> <span class="muted small">${esc(rx.profileWhy || '')}</span></div>` : '';
    const dp = rx.kind === 'cardio'
      ? ''
      : `<p class="muted small" style="margin:4px 0 0">모든 세트에서 횟수 상단을 채우면 다음에 무게를 한 단계만 올리세요. 유지도 정상이에요. ${evLink()}</p>`;
    return `<div class="rx-box" id="${oId(opts)}">
      <div class="rx-line"><b>${esc(rx.line)}</b>${prog}</div>
      ${prof}${hint}${dp}
    </div>`;
  }
  function oId(opts) { return (opts && opts.id) || 'rxCard'; }
  function guideBlock(ex, opts) {
    const rx = forEx(ex, opts);
    const timeLbl = (ex && (ex.type === 'time' || ex.type === 'cardio')) ? '시간' : '횟수';
    const rirCell = rx.rir
      ? `<div><span class="muted small">RIR</span><b>${esc(rx.rir)}</b></div>`
      : '';
    const hint = rx.hint ? `<p class="small" style="margin:8px 0 0">${esc(rx.hint)}</p>` : '';
    return `<div class="card" id="rxGuide"><h3 style="margin-top:0">📋 권장 세트/횟수</h3>
      <div class="rec">
        <div><span class="muted small">세트</span><b>${esc(String(rx.setTarget))}세트</b></div>
        <div><span class="muted small">${timeLbl}</span><b>${esc(rx.reps)}</b></div>
        <div><span class="muted small">휴식</span><b>${esc(rx.rest)}</b></div>
        ${rirCell}
      </div>
      <p class="muted small" style="margin:8px 0 0">${esc(rx.line)}</p>
      ${rx.profileLabel ? `<div class="tr-badge"><span class="tr-tag">${esc(rx.profileLabel)}</span> <span class="muted small">${esc(rx.profileWhy || '')}</span></div>` : ''}
      ${hint}
      ${(opts && opts.incHtml) ? `<p class="muted small" style="margin:8px 0 0">${opts.incHtml}</p>` : ''}
      <p class="muted small" style="margin:8px 0 0">종목당 2~4세트는 논문이 정한 값이 아니라, 주간 볼륨을 종목 단위로 나눈 실전 코칭 범위예요. ${evLink()}</p>
    </div>`;
  }
  function allFor(list) {
    return (list || []).map(ex => ({ id: ex.id, ...forEx(ex) }));
  }

  w.RX = { kind, forEx, line, cardHtml, guideBlock, repsOf, patOf, PRESETS, COMPOUND, evLink, allFor, ptGroup, weekInfo };
})(window);
