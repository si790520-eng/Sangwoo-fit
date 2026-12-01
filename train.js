/* 핏로그 운동 프로필 · 대체 운동.
   프로필이 없으면 기존(중급·근비대) 권장값을 그대로 써요.
   대체 순서는 같은 주동근 → 같은 움직임 패턴 → 비슷한 저항(머신/케이블/프리) → 내 헬스장 기구 우선. */
(function (w) {
  const DEFAULTS = {
    level: 'intermediate',
    goal: 'hypertrophy',
    days: 4,
    minutes: 60,
    recovery: 'ok',
    avoid: []
  };
  const LEVELS = {
    beginner: { id: 'beginner', lbl: '입문 (1년 미만)', weekL: [8, 12], weekS: [6, 10], session: [3, 8] },
    intermediate: { id: 'intermediate', lbl: '중급 (1~3년)', weekL: [10, 18], weekS: [8, 14], session: [4, 10] },
    advanced: { id: 'advanced', lbl: '숙련 (3년+)', weekL: [12, 20], weekS: [10, 16], session: [4, 10] }
  };
  const GOALS = {
    hypertrophy: { id: 'hypertrophy', lbl: '근비대·벌크업' },
    strength: { id: 'strength', lbl: '근력' },
    cut: { id: 'cut', lbl: '감량 중 근유지' }
  };
  const RECOVERY = {
    good: { id: 'good', lbl: '좋음 (잠·스트레스 여유)' },
    ok: { id: 'ok', lbl: '보통' },
    tired: { id: 'tired', lbl: '회복이 부족함' }
  };
  const AVOID = [
    { id: 'back', lbl: '허리' },
    { id: 'shoulder', lbl: '어깨' },
    { id: 'knee', lbl: '무릎' },
    { id: 'elbow', lbl: '팔꿈치' },
    { id: 'wrist', lbl: '손목' }
  ];
  const AVOID_NOTE = '통증이 있으면 이 앱이 진단하지 않아요. 운동을 강행하지 말고 전문가와 상담하세요.';

  // 부담이 큰 종목(패턴·id). 진단이 아니라 흔한 코칭 구분이에요.
  const AVOID_PAT = {
    back: ['squat', 'hinge', 'goodm', 'row'],
    shoulder: ['ohp', 'dips', 'behind'],
    knee: ['squat', 'hack', 'lunge'],
    elbow: ['dips', 'skull'],
    wrist: []
  };
  const AVOID_ID = {
    back: ['squat', 'front_squat', 'box_squat', 'good_morning', 'barbell_row', 'pendlay_row', 'rdl', 'sldl', 'sumo_dl', 'deadlift'],
    shoulder: ['ohp', 'smith_ohp', 'dips', 'assisted_dips', 'upright_row'],
    knee: ['squat', 'front_squat', 'walking_lunge', 'lunge', 'bulgarian_split', 'hack_squat', 'sissy_squat', 'bw_squat'],
    elbow: ['dips', 'assisted_dips', 'skullcrusher', 'close_grip_bench'],
    wrist: ['upright_row', 'front_raise']
  };

  let api = {};
  function attach(a) { api = a || {}; }
  function dbOf() {
    if (api.db) return api.db;
    return (w.__fitlog && w.__fitlog.db) || { profile: {} };
  }
  function exById(id) {
    if (api.exById) return api.exById(id);
    return (w.__fitlog && w.__fitlog.exById && w.__fitlog.exById(id)) || { id, name: id, group: '', type: 'weight' };
  }
  function allEx() {
    if (api.allEx) return api.allEx();
    return (w.EXERCISES || []).concat(w.BRAND_EX || []);
  }
  function brands() {
    const p = dbOf().profile || {};
    return Array.isArray(p.gymBrands) ? p.gymBrands : [];
  }

  function isActive() {
    const t = (dbOf().profile || {}).train;
    return !!(t && typeof t === 'object' && (t.level || t.goal || t.days));
  }
  function get() {
    const t = (dbOf().profile || {}).train || {};
    const avoid = Array.isArray(t.avoid) ? t.avoid.filter(id => AVOID.some(a => a.id === id)) : [];
    const days = Math.max(2, Math.min(6, Math.round(+t.days) || DEFAULTS.days));
    const minutes = Math.max(20, Math.min(180, Math.round(+t.minutes) || DEFAULTS.minutes));
    const level = LEVELS[t.level] ? t.level : DEFAULTS.level;
    const goal = GOALS[t.goal] ? t.goal : DEFAULTS.goal;
    const recovery = RECOVERY[t.recovery] ? t.recovery : DEFAULTS.recovery;
    return { level, goal, days, minutes, recovery, avoid, active: isActive() };
  }
  function save(partial) {
    const cur = get();
    const next = { ...cur, ...partial };
    if (Array.isArray(partial && partial.avoid)) next.avoid = partial.avoid;
    delete next.active;
    const p = dbOf().profile || (dbOf().profile = {});
    p.train = next;
    if (typeof api.save === 'function') api.save();
    return next;
  }

  function weekRange(size) {
    const p = get();
    const L = LEVELS[p.level] || LEVELS.intermediate;
    let [lo, hi] = size === 'small' ? L.weekS : L.weekL;
    if (p.active && p.goal === 'cut') {
      // 감량 중에는 상한까지 밀지 않고 유지 수준으로 (코칭)
      hi = Math.round((lo + hi) / 2);
    }
    if (p.active && p.recovery === 'tired') hi = Math.max(lo, hi - 2);
    return [lo, hi];
  }
  function sessionRange() {
    const p = get();
    const L = LEVELS[p.level] || LEVELS.intermediate;
    let [lo, hi] = L.session;
    if (p.active && p.minutes <= 45) { lo = Math.min(lo, 3); hi = Math.min(hi, 7); }
    if (p.active && p.recovery === 'tired') hi = Math.min(hi, 8);
    return [lo, hi];
  }
  function splitFor(days) {
    const d = days || get().days;
    if (d <= 3) return { id: 'full3', lbl: '주 2~3일 전신', note: d === 2 ? '주 2일이면 전신 A·B만 돌아가며 하면 큰 부위를 주 2번에 가깝게 맞춰요.' : '주 3일 전신으로 큰 부위를 주 2번 넣어요.' };
    if (d === 4) return { id: 'ul4', lbl: '주 4일 상체/하체', note: '상·하체를 주 2번씩 나눠요.' };
    return { id: 'ppl5', lbl: '주 5~6일 밀기/당기기/하체', note: d >= 6 ? '주 6일이면 밀당하를 두 바퀴 도는 식으로 쓰면 돼요.' : '밀기·당기기·하체로 나눠 볼륨을 나눠 담아요.' };
  }

  function patOf(ex) {
    if (!ex || !w.FORMS || !w.FORMS.MAP) return null;
    const m = w.FORMS.MAP[ex.id] || (ex.base && w.FORMS.MAP[ex.base]);
    return m ? m[0] : null;
  }
  const PAT_FAM = { bench: 'press', chestpress: 'press', squat: 'sq', hack: 'sq', abd: 'abd', abdCable: 'abd', fly: 'rear', rearFlyCable: 'rear', facepull: 'rear' };
  function famOf(ex) {
    const p = patOf(ex);
    return p ? (PAT_FAM[p] || p) : null;
  }
  function mus(ex) {
    const m = (w.FORMS && w.FORMS.musclesFor && ex) ? w.FORMS.musclesFor(ex) : null;
    return { p: (m && m.p) || [], s: (m && m.s) || [] };
  }
  function loadBand(ex) {
    if (!ex) return 'other';
    if (ex.load) return ex.load === 'plate' ? 'machine' : ex.load;
    const eq = String(ex.equip || '');
    if (/케이블/.test(eq)) return 'cable';
    if (/스미스/.test(eq)) return 'smith';
    if (/머신|기구/.test(eq)) return 'machine';
    if (/덤벨/.test(eq)) return 'dumbbell';
    if (/바벨/.test(eq)) return 'barbell';
    if (/맨몸/.test(eq)) return 'body';
    return 'other';
  }
  function inGym(ex) {
    const b = brands();
    if (!ex) return false;
    if (!b.length) return !ex.brand;
    if (ex.brand && b.includes(ex.brand)) return true;
    if (!ex.brand && /덤벨|바벨|케이블|맨몸|스미스/.test(String(ex.equip || ''))) return true;
    return false;
  }
  function avoidHits(ex, avoid) {
    const list = avoid || get().avoid;
    if (!ex || !list.length) return [];
    const p = patOf(ex);
    const ids = [ex.id, ex.base].filter(Boolean);
    const hits = [];
    for (const a of list) {
      const pats = AVOID_PAT[a] || [];
      const bids = AVOID_ID[a] || [];
      if (p && pats.includes(p)) hits.push(a);
      else if (ids.some(id => bids.includes(id))) hits.push(a);
    }
    return hits;
  }
  function avoidLabel(ids) {
    return ids.map(id => (AVOID.find(a => a.id === id) || { lbl: id }).lbl).join('·');
  }

  function reasonFor(src, alt, why) {
    return why;
  }
  function altsFor(id, opts) {
    const o = opts || {};
    const ex = typeof id === 'string' ? exById(id) : id;
    if (!ex || !ex.id) return [];
    const srcMus = mus(ex);
    const srcFam = famOf(ex);
    const srcBand = loadBand(ex);
    const srcKind = w.RX && w.RX.kind ? w.RX.kind(ex) : null;
    const avoid = o.avoid || get().avoid;
    const pool = allEx().filter(e => e && e.id !== ex.id && e.type === ex.type && e.group === ex.group);
    const scored = [];
    for (const e of pool) {
      const m = mus(e);
      const sameP = srcMus.p.length && srcMus.p.some(k => m.p.includes(k));
      const sameFam = srcFam && famOf(e) === srcFam;
      if (!sameP && !sameFam && e.group !== ex.group) continue;
      if (!sameP && !sameFam) continue;
      let sc = 0;
      const bits = [];
      if (sameP) { sc += 100; bits.push('같은 주동근'); }
      if (sameFam) { sc += 80; bits.push('같은 움직임 패턴'); }
      if (loadBand(e) === srcBand) { sc += 30; bits.push('비슷한 저항'); }
      else sc -= 8;
      if (srcKind && w.RX && w.RX.kind(e) === srcKind) sc += 15;
      const gym = inGym(e);
      if (gym) { sc += 40; bits.push('내 헬스장 기구'); }
      else if (e.brand && brands().length && !brands().includes(e.brand)) sc -= 25;
      const hits = avoidHits(e, avoid);
      if (hits.length) { sc -= 60; }
      const srcHits = avoidHits(ex, avoid);
      if (srcHits.length && !hits.length) { sc += 20; bits.push(avoidLabel(srcHits) + ' 부담을 줄이는 선택'); }
      if (sc < 80) continue;
      const why = bits.length
        ? bits[0] + (bits[1] ? ' · ' + bits[1] : '') + (bits[2] ? ' · ' + bits[2] : '') + '이에요.'
        : '같은 부위 운동으로 바꿔 쓸 수 있어요.';
      scored.push({ id: e.id, ex: e, name: e.name, score: sc, gym, reason: why, avoid: hits });
    }
    scored.sort((a, b) => b.score - a.score || (a.name || '').localeCompare(b.name, 'ko'));
    const out = [];
    const seen = new Set();
    for (const s of scored) {
      const key = s.ex.base || s.id;
      if (seen.has(key) && out.length >= 1) continue;
      seen.add(key);
      out.push({ id: s.id, name: s.name, reason: s.reason, gym: s.gym, score: s.score, avoid: s.avoid });
      if (out.length >= 3) break;
    }
    return out;
  }

  function safeAlt(id) {
    const hits = avoidHits(exById(id));
    const list = altsFor(id);
    if (!hits.length) return list[0] || null;
    return list.find(a => !(a.avoid && a.avoid.length)) || list[0] || null;
  }

  function applyAvoidToDays(days) {
    const p = get();
    if (!p.active || !p.avoid.length) return { days, changed: [] };
    const changed = [];
    const next = days.map(d => ({
      name: d.name,
      items: d.items.map(it => {
        const hits = avoidHits(exById(it.exId), p.avoid);
        if (!hits.length) return it;
        const alt = safeAlt(it.exId);
        if (!alt || alt.id === it.exId) return it;
        changed.push({ from: it.exId, to: alt.id, reason: alt.reason, avoid: hits });
        return { ...it, exId: alt.id, swappedFrom: it.exId, swapReason: alt.reason };
      })
    }));
    return { days: next, changed };
  }


  function repRange(ex) {
    const base = api.progRange ? api.progRange(ex) : [8, 12];
    const p = get();
    if (!p.active || p.goal !== 'strength' || !ex) return base;
    if (ex.type === 'cardio' || ex.type === 'time') return base;
    const rec = w.RX && w.RX.forEx ? w.RX.forEx(ex, { todaySets: 0 }) : null;
    if (rec && rec.reps) {
      const m = String(rec.reps).match(/(\d+)\s*[~～-]\s*(\d+)/);
      if (m) return [+m[1], +m[2]];
    }
    return base;
  }

  function adjustRx(rec, ex) {
    const p = get();
    if (!p.active || !rec) return rec;
    const why = [];
    const L = LEVELS[p.level];
    if (p.level === 'beginner') {
      rec.setTarget = rec.setLo;
      why.push('입문자라 주간 볼륨을 낮게 잡았어요.');
    } else if (p.level === 'advanced' && rec.setHi > rec.setLo) {
      rec.setTarget = Math.max(rec.setTarget, rec.setLo + (rec.kind === 'compound' ? 1 : 0));
      if (rec.setTarget > rec.setLo) why.push('숙련자라 회복만 되면 범위 위쪽 세트를 쓸 수 있어요. 이건 코칭 범위예요.');
    }
    if (p.goal === 'cut') {
      rec.setTarget = rec.setLo;
      why.push('감량 중이라 볼륨은 유지 수준으로 두었어요.');
    }
    if (p.goal === 'strength' && rec.kind !== 'cardio' && rec.kind !== 'core') {
      if (rec.kind === 'compound') rec.reps = /machine|cable|plate/.test(String((ex && ex.load) || '')) ? '5~8회' : '4~6회';
      else if (rec.kind === 'machine') rec.reps = '5~8회';
      else rec.reps = '6~10회';
      rec.rir = '1~3';
      rec.rirText = '마지막 1~3개 여유';
      why.push('근력 목표라 반복을 낮고 무겁게 잡았어요.');
    }
    if (p.recovery === 'tired') {
      rec.setTarget = rec.setLo;
      why.push('회복이 부족해 보여 오늘은 세트 하한으로 두었어요.');
    }
    if (p.minutes <= 45 && rec.setTarget > rec.setLo) {
      rec.setTarget = rec.setLo;
      why.push('한 번 운동 시간이 짧아 세트를 하한으로 맞췄어요.');
    }
    rec.setTarget = Math.max(rec.setLo, Math.min(rec.setHi, rec.setTarget));
    rec.sets = rec.setLo === rec.setHi ? `${rec.setLo}세트` : `${rec.setLo}~${rec.setHi}세트`;
    rec.progress = rec.kind === 'cardio' ? '' : `${rec.today || 0}/${rec.setTarget}세트`;
    rec.line = rec.kind === 'cardio'
      ? `권장: ${rec.reps} · 대화가 조금 힘든 중강도`
      : `권장: ${rec.setTarget}세트 · ${rec.reps} · 휴식 ${rec.rest}${rec.rirText ? ` · ${rec.rirText}` : ''}`;
    rec.profileLabel = '내 프로필 기준';
    rec.profileWhy = why.length ? why.join(' ') : '중급·근비대 기본값으로 권장해요.';
    if (why.length) rec.hint = (rec.hint ? rec.hint + ' ' : '') + why.join(' ');
    return rec;
  }

  function profileBadge(why) {
    const p = get();
    if (!p.active) return '';
    const t = why || '중급·근비대 기본값으로 권장해요.';
    return `<div class="tr-badge"><span class="tr-tag">내 프로필 기준</span> <span class="muted small">${esc(t)}</span></div>`;
  }
  function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function evidenceHtml() {
    return `<div class="card rt-why" id="rtEv">
      <h3 style="margin:0 0 8px">🧭 이 루틴의 근거</h3>
      <p class="small" style="margin:0 0 8px">모든 사람에게 같은 루틴이 맞지는 않아요. 설정 → <b>내 운동 프로필</b>에서 경력·목표·가능한 날을 바꾸면 권장 세트와 분할이 달라져요.</p>
      <p class="small" style="margin:0 0 4px"><b>연구로 뒷받침되는 부분</b></p>
      <ul class="small ev-list">
        <li>부위마다 <b>주 10~20세트</b> 정도: 주당 세트가 많을수록 근육이 더 늘어나는 경향이 있고, 10세트 이상이 그보다 적은 것보다 효과가 컸어요. (Schoenfeld et al., 2017) <a href="#/evidence">doi:10.1080/02640414.2016.1210197</a></li>
        <li>부위마다 <b>주 2번</b>: 같은 양이면 주 1번보다 2번이 근비대에 유리했어요. 주 3번이 2번보다 나은지는 그 연구에서 아직 결론이 나지 않았어요. (Schoenfeld et al., 2016 Sports Med) <a href="#/evidence">doi:10.1007/s40279-016-0543-8</a></li>
        <li>세트마다 여유를 남기는 RIR·실패 근처 노력, 반복 범위·휴식은 근거 화면에 따로 적었어요.</li>
      </ul>
      <p class="small" style="margin:10px 0 4px"><b>코칭 관행</b> (논문이 이 분할·종목·순서를 정해 준 것은 아니에요)</p>
      <ul class="small ev-list">
        <li>주 3회 전신, 주 4회 상·하체, 주 5회 밀기/당기기/하체로 나누는 방식</li>
        <li>하루에 넣는 종목 선택과 운동 순서</li>
        <li>종목당 2~4세트는 주간 볼륨을 종목 단위로 나눈 실전 범위예요.</li>
      </ul>
      <p class="muted small" style="margin:8px 0 0"><a href="#/evidence">근거 화면에서 자세히 보기</a></p>
    </div>`;
  }

  w.TRAIN = {
    DEFAULTS, LEVELS, GOALS, RECOVERY, AVOID, AVOID_NOTE,
    attach, isActive, get, save, repRange,
    weekRange, sessionRange, splitFor,
    altsFor, safeAlt, avoidHits, avoidLabel, applyAvoidToDays, inGym,
    adjustRx, profileBadge, evidenceHtml, patOf, famOf, loadBand
  };
})(window);
