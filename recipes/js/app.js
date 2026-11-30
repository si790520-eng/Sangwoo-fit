(function () {
  const FRIDGE_KEY = "recipes.fridge.v1";
  const CUSTOM_KEY = "recipes.custom.v1";
  const INTRO_KEY = "recipes.intro.v1";
  const MEASURE_KEY = "recipes.measure.v1";
  const UNDO_KEY = "recipes.cookUndo.v1";
  const Kit = globalThis.RecipeKit;
  const CATS = ["한식", "양식", "중식", "일식", "고단백·밀프렙"];
  const FCATS = ["양념", "채소", "고기·단백질", "기타"];
  const SEED = [
    ["간장", "양념"], ["설탕", "양념"], ["스테비아", "양념"], ["올리고당", "양념"],
    ["소금", "양념"], ["후추", "양념"], ["맛술", "양념"], ["다진 마늘", "양념"],
    ["케찹", "양념"], ["칠리소스", "양념"], ["돈까스 소스", "양념"], ["굴소스", "양념"],
    ["고춧가루", "양념"],
    ["양파", "채소"], ["파", "채소"], ["김치", "채소"],
    ["계란", "고기·단백질"], ["닭가슴살", "고기·단백질"], ["삼겹살", "고기·단백질"],
    ["멸치볶음", "기타"], ["황태채볶음", "기타"], ["라면", "기타"]
  ];
  const ALIAS = {
    "다진 마늘": ["마늘다진", "다진마늘"],
    "케찹": ["케첩", "토마토케첩", "토마토케찹"],
    "파": ["대파", "쪽파", "실파"],
    "김치": ["배추김치"],
    "계란": ["달걀"],
    "맛술": ["미림"],
    "밥": ["쌀밥", "찬밥", "흰쌀밥", "즉석밥", "공기밥"],
    "고춧가루": ["고추가루"],
    "돈까스 소스": ["돈가스소스", "돈까스소스"],
    "삼겹살": ["삼겹", "돼지삼겹살"],
    "닭가슴살": ["닭가슴"],
    "후추": ["후춧가루", "검은후추"],
    "설탕": ["백설탕"],
    "식용유": ["포도씨유", "카놀라유", "올리브유"],
    "굴소스": ["굴소스"],
    "칠리소스": ["스위트칠리"],
    "라면": ["봉지라면"],
    "멸치볶음": ["잔멸치볶음"],
    "황태채볶음": ["황태볶음"],
    "참치캔": ["참치", "동원참치"],
    "계란 흰자": ["흰자", "난백", "계란", "달걀"],
    "돼지 앞다리살": ["앞다리", "앞다리살", "제육용"],
    "돼지 다짐육": ["다진돼지", "돼지다짐"],
    "다진 소고기": ["소고기다짐", "다진소고기"],
    "소고기": ["우둔", "설도", "수입우둔", "수입설도"],
    "닭다리살": ["닭다리", "봉", "뼈없는닭다리"],
    "스파게티면": ["파스타", "스파게티"],
    "감자전분": ["감자전분", "전분"],
    "전분": ["감자전분", "옥수수전분"],
    "두부": ["부침두부", "찌개두부"],
    "돼지 안심": ["안심", "돼지고기안심"],
    "새우": ["냉동새우", "생새우", "칵테일새우"],
    "오징어": ["냉동오징어", "오징어채"],
    "동태": ["동태포", "명태", "코다리"],
    "현미밥": ["현미밥"],
    "오트밀": ["귀리", "롤드오트", "압착귀리"],
    "카레가루": ["카레분"],
    "춘장": ["짜장소스"],
    "브로콜리": ["냉동브로콜리"],
    "숙주": ["숙주나물"],
    "시금치": ["시금치나물"],
    "파프리카": ["피망"],
    "당근": ["홍당무"],
    "무": ["무우"],
    "표고버섯": ["표고", "생표고"],
    "팽이버섯": ["팽이"],
    "청양고추": ["청양"],
    "건고추": ["마른고추"],
    "소면": ["소면사리"],
    "우동면": ["우동사리", "생우동", "우동"],
    "김": ["김밥김", "도시락김"],
    "닭안심": ["닭안심살"],
    "현미": ["현미쌀"],
    "마늘": ["통마늘"],
    "식초": ["양조식초", "사과식초"],
    "참기름": ["참기름"],
    "고추장": ["고추장"],
    "된장": ["재래된장"],
    "두반장": ["두반장"]
  };

  if (Kit) Kit.hydrate(globalThis.RECIPES || []);

  const view = document.getElementById("view");
  const titleEl = document.getElementById("title");
  const backBtn = document.getElementById("back");
  const toastEl = document.getElementById("toast");
  let toastT = 0;
  let cat = sessionStorage.getItem("recipes.cat") || "전체";
  if (cat !== "전체" && !CATS.includes(cat)) cat = "전체";
  let sortMode = sessionStorage.getItem("recipes.sort") || "can";
  let q = "";
  let recOffset = Number(sessionStorage.getItem("recipes.rec.offset") || 0) || 0;
  let recHigh = sessionStorage.getItem("recipes.rec.high") === "1";
  let recQuick = sessionStorage.getItem("recipes.rec.quick") === "1";
  let recCat = sessionStorage.getItem("recipes.rec.cat") || "";
  const QUICK = [
    ["계란", "계란", "고기·단백질"],
    ["양파", "양파", "채소"],
    ["대파", "파", "채소"],
    ["김치", "김치", "채소"],
    ["닭가슴살", "닭가슴살", "고기·단백질"],
    ["삼겹살", "삼겹살", "고기·단백질"],
    ["두부", "두부", "채소"],
    ["감자", "감자", "채소"],
    ["밥", "밥", "기타"],
    ["라면", "라면", "기타"]
  ];
  let deferredPrompt = null;
  window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); deferredPrompt = e; });

  const $ = (s, r = document) => r.querySelector(s);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const uid = () => Math.random().toString(36).slice(2, 10);
  const norm = s => String(s || "").trim().toLowerCase().replace(/\s+/g, "");
  const pretty = n => Kit ? Kit.pretty(n) : String(n);

  function parseLegacy(q, u) {
    const unit0 = Kit.normUnit(u);
    if (typeof q === "number" && isFinite(q)) return { qty: q, unit: unit0, legacy: "" };
    const s = String(q ?? "").trim();
    if (!s) return { qty: null, unit: unit0, legacy: "" };
    const m = s.match(/^(-?\d+(?:[.,]\d+)?)\s*(.*)$/);
    if (!m) return { qty: null, unit: unit0, legacy: s };
    const qty = parseFloat(m[1].replace(",", "."));
    const extra = (m[2] || "").trim();
    const extraUnit = Kit.normUnit(extra);
    const unit = unit0 || (extraUnit !== extra ? extraUnit : "");
    const legacy = extra && unit0 ? s : "";
    return { qty, unit, legacy };
  }
  function migrateItem(item) {
    if (!item || typeof item !== "object") return item;
    if (item.v === 2 && (item.track === "amount" || item.track === "toggle")) return item;
    const name = String(item.name || "").trim();
    const parsed = parseLegacy(item.qty, item.unit);
    const pantry = Kit.isPantry(name);
    const noNumber = parsed.qty == null && !String(item.unit || "").trim() && !parsed.legacy;
    const track = pantry && noNumber ? "toggle" : "amount";
    const unit = parsed.unit || Kit.defaultUnit(name);
    return {
      id: item.id || uid(),
      name,
      cat: item.cat || "기타",
      v: 2,
      track,
      qty: track === "toggle" ? null : parsed.qty,
      unit,
      present: true,
      depleted: track === "amount" && parsed.qty === 0,
      legacyQty: parsed.legacy || ""
    };
  }
  function loadFridge() {
    const raw = localStorage.getItem(FRIDGE_KEY);
    if (raw == null) return [];
    let data = [];
    try { const d = JSON.parse(raw); data = Array.isArray(d) ? d : []; }
    catch { data = []; }
    let changed = false;
    const list = data.map(item => {
      const next = migrateItem(item);
      if (next !== item) changed = true;
      return next;
    }).filter(item => item && item.name);
    if (changed) saveFridge(list);
    return list;
  }
  function saveFridge(list) { localStorage.setItem(FRIDGE_KEY, JSON.stringify(list)); }
  function loadCustom() {
    try { const d = JSON.parse(localStorage.getItem(CUSTOM_KEY) || "[]"); return Array.isArray(d) ? d : []; }
    catch { return []; }
  }
  function saveCustom(list) { localStorage.setItem(CUSTOM_KEY, JSON.stringify(list)); }
  function loadUndo() {
    try { return JSON.parse(localStorage.getItem(UNDO_KEY) || "null"); }
    catch { return null; }
  }
  function saveUndo(snap) { localStorage.setItem(UNDO_KEY, JSON.stringify(snap)); }
  function clearUndo() { localStorage.removeItem(UNDO_KEY); }
  function allRecipes() { return [...(globalThis.RECIPES || []), ...loadCustom()]; }
  function findRecipe(id) { return allRecipes().find(r => r.id === id); }
  function measureMode() { return localStorage.getItem(MEASURE_KEY) === "spoon" ? "spoon" : "life"; }

  function namesMatch(fridgeName, key) {
    const a = norm(fridgeName);
    const b = norm(key);
    if (!a || !b) return false;
    if (a === b) return true;
    const aliases = ALIAS[key] || [];
    if (aliases.some(x => norm(x) === a)) return true;
    for (const [canon, list] of Object.entries(ALIAS)) {
      if (norm(canon) === b && list.some(x => norm(x) === a)) return true;
    }
    return false;
  }
  function itemAvailable(item) {
    if (!item || item.depleted) return false;
    if (item.track === "toggle") return item.present !== false;
    if (typeof item.qty === "number" && item.qty <= 0) return false;
    return true;
  }
  function findItem(fridge, ing) {
    const key = ing.key || ing.name;
    return fridge.find(item => namesMatch(item.name, key) || namesMatch(item.name, ing.name)) || null;
  }
  function hasIng(fridge, ing) {
    const item = findItem(fridge, ing);
    return itemAvailable(item);
  }
  function tally(recipe, fridge) {
    const ings = recipe.ingredients || [];
    const mains = ings.filter(i => i.main && !i.water);
    const required = ings.filter(i => !i.water && !i.optional);
    const ownedMain = mains.filter(i => hasIng(fridge, i)).length;
    const missing = required.filter(i => !hasIng(fridge, i));
    const ratio = mains.length ? ownedMain / mains.length : (required.length ? (required.length - missing.length) / required.length : 1);
    return { mains, ownedMain, missing, ratio };
  }
  function ranked() {
    const fridge = loadFridge();
    return allRecipes().map(r => ({ r, ...tally(r, fridge) })).sort((a, b) =>
      a.missing.length - b.missing.length || b.ratio - a.ratio || b.ownedMain - a.ownedMain || a.r.title.localeCompare(b.r.title, "ko")
    );
  }
  function parseProtein(r) {
    const m = String(r.protein || "").match(/(\d+(?:\.\d+)?)/);
    return m ? Number(m[1]) : 0;
  }
  function parseMinutes(r) {
    const m = String(r.time || "").match(/(\d+)/);
    return m ? Number(m[1]) : 9999;
  }
  function isSeasoning(ing) {
    const key = ing.key || ing.name;
    return !!(Kit && (Kit.isPantry(key) || Kit.isPantry(ing.name)));
  }
  function guessCat(name) {
    if (Kit && Kit.isPantry(name)) return "양념";
    if (/닭|돼지|소고기|계란|달걀|참치|새우|오징어|고등|동태|안심|삼겹/.test(name)) return "고기·단백질";
    if (/밥|라면|면|오트|현미|김/.test(name)) return "기타";
    return "채소";
  }
  function hasNamed(fridge, name) {
    return fridge.some(item => itemAvailable(item) && (namesMatch(item.name, name) || norm(item.name) === norm(name)));
  }
  function scoreRecipe(recipe, fridge) {
    const ings = (recipe.ingredients || []).filter(i => !i.water && !i.optional);
    let weight = 0;
    let ownedW = 0;
    let have = 0;
    const missing = [];
    ings.forEach(ing => {
      const w = isSeasoning(ing) ? 1 : 3;
      weight += w;
      if (hasIng(fridge, ing)) { ownedW += w; have += 1; }
      else missing.push(ing);
    });
    return {
      r: recipe,
      missing,
      have,
      pct: weight ? Math.round((100 * ownedW) / weight) : 100,
      protein: parseProtein(recipe),
      minutes: parseMinutes(recipe)
    };
  }
  function recommendPool(fridge) {
    let list = allRecipes().map(r => scoreRecipe(r, fridge));
    if (recHigh) list = list.filter(x => x.protein >= 35);
    if (recQuick) list = list.filter(x => x.minutes <= 15);
    if (recCat) list = list.filter(x => x.r.cat === recCat);
    list.sort((a, b) =>
      Number(b.have > 0) - Number(a.have > 0) ||
      a.missing.length - b.missing.length ||
      b.pct - a.pct ||
      b.protein - a.protein ||
      a.minutes - b.minutes ||
      a.r.title.localeCompare(b.r.title, "ko")
    );
    return list;
  }
  function saveRecState() {
    sessionStorage.setItem("recipes.rec.offset", String(recOffset));
    sessionStorage.setItem("recipes.rec.high", recHigh ? "1" : "0");
    sessionStorage.setItem("recipes.rec.quick", recQuick ? "1" : "0");
    sessionStorage.setItem("recipes.rec.cat", recCat);
  }
  function catalog() {
    const seen = new Map();
    const add = (name) => {
      const key = norm(name);
      if (!key || key === "물") return;
      if (!seen.has(key)) seen.set(key, { name: String(name).trim(), cat: guessCat(name) });
    };
    allRecipes().forEach(r => (r.ingredients || []).forEach(ing => {
      if (ing.water) return;
      add(ing.name);
      if (ing.key) add(ing.key);
    }));
    return [...seen.values()].sort((a, b) => a.name.localeCompare(b.name, "ko"));
  }
  function addPresent(name, cat) {
    const list = loadFridge();
    const found = list.find(i => namesMatch(i.name, name) || norm(i.name) === norm(name));
    if (found) {
      if (!itemAvailable(found)) {
        found.track = found.track === "amount" && found.qty ? "amount" : "toggle";
        if (found.track === "toggle") { found.present = true; found.qty = null; }
        found.depleted = false;
        if (found.qty === 0) found.qty = null;
        saveFridge(list);
      }
      return false;
    }
    list.push({
      id: uid(), name, cat: cat || guessCat(name), v: 2,
      track: "toggle", qty: null, unit: Kit.defaultUnit(name),
      present: true, depleted: false, legacyQty: ""
    });
    saveFridge(list);
    return true;
  }
  function dropQuick(name) {
    const list = loadFridge();
    const found = list.find(i => namesMatch(i.name, name) || norm(i.name) === norm(name));
    if (!found) return;
    if (found.track === "amount" && typeof found.qty === "number" && found.qty > 0) {
      toast("수량이 적혀 있어서 여기서는 빼지 않았어요");
      return;
    }
    saveFridge(list.filter(i => i.id !== found.id));
  }
  function loadExamplePantry() {
    const list = loadFridge();
    let n = 0;
    for (const [name, c] of SEED) {
      if (!list.some(i => norm(i.name) === norm(name) || namesMatch(i.name, name))) {
        list.push(migrateItem({ id: uid(), name, qty: "", unit: "", cat: c }));
        n++;
      }
    }
    saveFridge(list);
    return n;
  }
  function exportPayload() {
    return { app: "jipbap", v: 1, exportedAt: new Date().toISOString(), fridge: loadFridge(), custom: loadCustom() };
  }
  function downloadJson(obj, filename) {
    const blob = new Blob([JSON.stringify(obj, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  }
  function recipeServes(r) {
    const n = Number(r.serves);
    if (n > 0) return n;
    const m = String(r.servings || "").match(/(\d+)/);
    return m ? Number(m[1]) : 1;
  }
  function needQty(ing, selected, serves) {
    if (ing.qty == null || !isFinite(Number(ing.qty))) return null;
    const q = Number(ing.qty);
    return ing.perServing ? q * selected : q * (selected / serves);
  }
  function buildLines(recipe, fridge, selected) {
    const serves = recipeServes(recipe);
    return (recipe.ingredients || []).map((ing, index) => {
      const key = ing.key || ing.name;
      const need = needQty(ing, selected, serves);
      const item = findItem(fridge, ing);
      const base = { index, ing, key, name: ing.name, optional: !!ing.optional, need, needUnit: ing.unit, item };
      if (ing.water) return { ...base, kind: "water" };
      if (need == null) return { ...base, kind: "norecipe" };
      if (!item) return { ...base, kind: "missing" };
      if (item.track === "toggle") return { ...base, kind: item.present === false ? "toggle-missing" : "toggle" };
      if (item.qty == null || item.qty === "") return { ...base, kind: "noqty" };
      const take = Kit.convertQty(key, need, ing.unit, item.unit);
      if (take == null || !isFinite(take)) return { ...base, kind: "unit" };
      let next = Math.round((Number(item.qty) - take) * 100) / 100;
      if ((item.unit === "g" || item.unit === "ml") && next > 0 && next < 0.05 && take >= 1) next = 0;
      if (next < -0.001) return { ...base, kind: "short", take, next: 0, short: Math.round((take - Number(item.qty)) * 100) / 100 };
      return { ...base, kind: "ok", take, next: Math.max(0, next) };
    });
  }
  function lineText(line) {
    const need = line.need == null ? "" : `${pretty(line.need)}${line.needUnit || ""}`;
    const item = line.item;
    if (line.kind === "water") return `${need} · 수돗물 · 냉장고에서 빼지 않아요`;
    if (line.kind === "norecipe") return "레시피에 수량 숫자가 없어 자동으로 빼지 않아요";
    if (line.kind === "missing") return `${need} 필요 · 냉장고에 없음`;
    if (line.kind === "toggle") return "양념 · 있음 · 있음/없음으로 관리해서 수량은 안 줄여요";
    if (line.kind === "toggle-missing") return "양념 · 없음 · 수량은 안 줄여요";
    if (line.kind === "noqty") return `${need} 필요 · 냉장고에 이름은 있는데 수량이 비어 있어요. 이번엔 숫자를 빼지 않아요`;
    if (line.kind === "unit") return `${need} 필요 · 냉장고 단위(${item.unit || "없음"})와 맞춰 환산할 수 없어요`;
    const have = `${pretty(item.qty)}${item.unit}`;
    const take = `${pretty(line.take)}${item.unit}`;
    const left = `${pretty(line.next)}${item.unit}`;
    if (line.kind === "short") return `${need} 필요 · ${take}만큼 빼면 가진 ${have}보다 ${pretty(line.short)}${item.unit} 부족해요. 0으로 맞추고 다 떨어짐으로 남겨요`;
    const same = line.needUnit === item.unit;
    const tail = line.next <= 0 ? " · 다 떨어짐" : "";
    return `${same ? need : need + " → " + take} 차감 · ${have} → ${left}${tail}`;
  }

  function toast(msg, action) {
    toastEl.innerHTML = "";
    const span = document.createElement("span");
    span.textContent = msg;
    toastEl.appendChild(span);
    if (action) {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = action.label;
      b.onclick = () => { toastEl.hidden = true; action.fn(); };
      toastEl.appendChild(b);
    }
    toastEl.hidden = false;
    clearTimeout(toastT);
    toastT = setTimeout(() => { toastEl.hidden = true; }, action ? 8000 : 2200);
  }
  function setTitle(t) { titleEl.textContent = t; }
  function go(hash) { if (location.hash === hash) route(); else location.hash = hash; }
  function tabOn(name) {
    document.querySelectorAll(".nav button").forEach(b => b.classList.toggle("on", b.dataset.tab === name));
  }
  function macroBox(r) {
    return `<div class="macros">
      <div class="macro"><span>칼로리 추정치</span><b>${esc(r.kcal)}</b></div>
      <div class="macro"><span>단백질 추정치</span><b>${esc(r.protein)}</b></div>
    </div>`;
  }
  function card(r, extra) {
    const own = r.own ? `<span class="chip own">평소 메뉴</span>` : "";
    const custom = r.custom ? `<span class="chip info">내가 추가</span>` : "";
    return `<button class="card recipe" type="button" data-id="${esc(r.id)}">
      <div class="kicker"><span class="chip">${esc(r.cat)}</span>${own}${custom}</div>
      <h2>${esc(r.title)}</h2>
      <p class="meta">${esc(r.servings)} · ${esc(r.time)}</p>
      <p class="meta">${esc(r.basis)} · ${esc(r.kcal)} · 단백질 ${esc(r.protein)} <i class="est">추정치</i></p>
      ${extra || ""}
    </button>`;
  }
  function segHtml() {
    const mode = measureMode();
    return `<div class="seg" role="group" aria-label="계량 표시">
      <button type="button" data-mode="spoon" class="${mode === "spoon" ? "on" : ""}">계량스푼·컵</button>
      <button type="button" data-mode="life" class="${mode === "life" ? "on" : ""}">생활 도구</button>
    </div>`;
  }
  function bindSeg(repaint) {
    view.querySelectorAll("[data-mode]").forEach(b => b.onclick = () => {
      localStorage.setItem(MEASURE_KEY, b.dataset.mode);
      repaint();
    });
  }
  function cutsOf(recipe) {
    const names = [];
    (recipe.ingredients || []).forEach(i => { if (i.cut && !names.includes(i.cut)) names.push(i.cut); });
    (recipe.steps || []).forEach(s => (s.cuts || []).forEach(c => { if (!names.includes(c)) names.push(c); }));
    return names;
  }

  const LIST_TABS = [["전체", "전체"], ["한식", "한식"], ["양식", "양식"], ["중식", "중식"], ["일식", "일식"], ["고단백", "고단백·밀프렙"]];
  function filteredRecipes() {
    const ql = norm(q.trim());
    let items = allRecipes().filter(r => cat === "전체" || r.cat === cat);
    if (!ql) return items;
    return items.filter(r => norm([r.title, r.blurb, (r.keywords || []).join(" "), (r.ingredients || []).map(i => i.name + (i.amount || "")).join(" "), (r.steps || []).map(s => s.text).join(" ")].join(" ")).includes(ql));
  }
  function listRows(items, fridge) {
    const scored = items.map(r => ({ r, s: scoreRecipe(r, fridge) }));
    if (sortMode === "protein") scored.sort((a, b) => b.s.protein - a.s.protein || a.r.title.localeCompare(b.r.title, "ko"));
    else if (sortMode === "fast") scored.sort((a, b) => a.s.minutes - b.s.minutes || a.r.title.localeCompare(b.r.title, "ko"));
    else scored.sort((a, b) => Number(b.s.have > 0) - Number(a.s.have > 0) || a.s.missing.length - b.s.missing.length || b.s.pct - a.s.pct || b.s.protein - a.s.protein);
    if (!scored.length) return `<p class="empty">찾는 요리가 없어요.</p>`;
    return scored.map(({ r, s }) => {
      const kcal = (String(r.kcal).match(/\d+/) || ["—"])[0];
      const protein = (String(r.protein).match(/\d+/) || ["—"])[0];
      const time = String(r.time || "").replace(/^약\s*/, "");
      const catLabel = r.cat === "고단백·밀프렙" ? "고단백" : r.cat;
      return `<button class="rowcard" type="button" data-id="${esc(r.id)}">
        <span class="rowtop"><b>${esc(r.title)}</b><em>${s.pct}%</em></span>
        <span class="rowmeta">${esc(catLabel)} · ${esc(time)} · ${kcal}kcal · 단백질 ${protein}g <i class="est">추정치</i></span>
      </button>`;
    }).join("");
  }
  function bindCards(root) {
    (root || view).querySelectorAll("[data-id]").forEach(b => b.onclick = () => go("#/r/" + b.dataset.id));
  }
  function missLine(row) {
    if (!row.missing.length) return "있는 재료 " + row.have + "개 / 부족한 재료 없음";
    const names = row.missing.slice(0, 4).map(i => i.name).join(", ");
    const more = row.missing.length > 4 ? " 외 " + (row.missing.length - 4) : "";
    return "있는 재료 " + row.have + "개 / 부족한 재료: " + names + more;
  }
  function recHero(fridge) {
    const pool = recommendPool(fridge);
    if (recOffset >= pool.length) recOffset = 0;
    const page = pool.slice(recOffset, recOffset + 3);
    const filters = [
      ["high", "고단백"],
      ["quick", "15분 이내"],
      ["한식", "한식"],
      ["양식", "양식"],
      ["중식", "중식"],
      ["일식", "일식"]
    ];
    const chips = filters.map(([id, label]) => {
      const on = id === "high" ? recHigh : id === "quick" ? recQuick : recCat === id;
      return `<button type="button" class="qchip${on ? " on" : ""}" data-filter="${esc(id)}">${esc(label)}</button>`;
    }).join("");
    const cards = page.length ? page.map(row => `<button class="card recipe rec-card" type="button" data-id="${esc(row.r.id)}">
      <div class="kicker"><span class="chip">${esc(row.r.cat)}</span><span class="pct">${row.pct}% 맞음</span></div>
      <h2>${esc(row.r.title)}</h2>
      <p class="match-line">${esc(missLine(row))}</p>
      <p class="meta">${esc(row.r.time)} · ${esc(row.r.kcal)} · 단백질 ${esc(row.r.protein)} <i class="est">추정치</i></p>
    </button>`).join("") : `<div class="empty"><p>이 조건에 맞는 요리가 없어요.</p><p class="note">필터를 끄면 다시 골라요.</p></div>`;
    const more = pool.length > 3 ? `<button class="btn block" type="button" id="reshuffle">다른 추천 보기</button><p class="note" style="text-align:center">${recOffset + 1}–${Math.min(recOffset + 3, pool.length)} / ${pool.length}</p>` : "";
    const just = sessionStorage.getItem("recipes.onboard.just") === "1";
    if (just) sessionStorage.removeItem("recipes.onboard.just");
    return `<section class="rec-hero" aria-label="오늘 뭐 해먹지? 추천 3개">
      <p class="rec-kicker">${just ? "2 / 2 · 이 재료로 고른 추천" : "냉장고에 있는 재료 기준"}</p>
      <h2 class="rec-title">오늘 뭐 해먹지? 추천 3개</h2>
      <p class="note">가진 재료를 쓰는 요리 가운데, 부족한 재료가 없는 것을 먼저 보여요. 개수가 같으면 주요 재료를 양념보다 더 쳐요. 그다음은 단백질이 높고 시간이 짧은 순이에요. 고단백은 단백질 추정치 35g 이상입니다.</p>
      <div class="filter-row">${chips}</div>
      ${cards}
      ${more}
    </section>`;
  }
  function bindRec(fridge) {
    view.querySelectorAll("[data-filter]").forEach(b => b.onclick = () => {
      const id = b.dataset.filter;
      if (id === "high") recHigh = !recHigh;
      else if (id === "quick") recQuick = !recQuick;
      else recCat = recCat === id ? "" : id;
      recOffset = 0;
      saveRecState();
      listView();
    });
    const next = $("#reshuffle");
    if (next) next.onclick = () => {
      const pool = recommendPool(fridge);
      recOffset = recOffset + 3 >= pool.length ? 0 : recOffset + 3;
      saveRecState();
      listView();
    };
  }
  function pickerHtml(selectedNames) {
    const fridge = loadFridge();
    const chips = QUICK.map(([label, name]) => {
      const on = selectedNames ? selectedNames.has(name) : hasNamed(fridge, name);
      return `<button type="button" class="qchip${on ? " on" : ""}" data-quick="${esc(name)}" data-label="${esc(label)}">${esc(label)}</button>`;
    }).join("");
    return `<div class="suggest-wrap">
      <input class="search" id="qIng" placeholder="재료 검색" autocomplete="off" enterkeyhint="search">
      <div id="suggest" class="suggest" hidden></div>
    </div>
    <div class="filter-row" id="quickChips">${chips}</div>`;
  }
  function bindPicker(opts) {
    const draft = opts.draft || null;
    const input = $("#qIng");
    const box = $("#suggest");
    let composing = false;
    const renderSuggest = () => {
      const ql = norm(input.value);
      if (!ql) { box.hidden = true; box.innerHTML = ""; return; }
      const hits = catalog().filter(item => norm(item.name).includes(ql)).slice(0, 8);
      if (!hits.length) { box.hidden = true; box.innerHTML = ""; return; }
      box.hidden = false;
      box.innerHTML = hits.map(item => `<button type="button" data-add="${esc(item.name)}" data-cat="${esc(item.cat)}">${esc(item.name)}</button>`).join("");
      box.querySelectorAll("[data-add]").forEach(b => b.onclick = () => {
        const name = b.dataset.add;
        const cat = b.dataset.cat;
        if (draft) draft.add(name);
        else addPresent(name, cat);
        input.value = "";
        box.hidden = true;
        opts.onChange();
      });
    };
    input.addEventListener("compositionstart", () => { composing = true; });
    input.addEventListener("compositionend", () => { composing = false; renderSuggest(); });
    input.addEventListener("input", () => { if (!composing) renderSuggest(); });
    view.querySelectorAll("[data-quick]").forEach(b => b.onclick = () => {
      const name = b.dataset.quick;
      if (draft) {
        if (draft.has(name)) draft.delete(name); else draft.add(name);
      } else if (hasNamed(loadFridge(), name)) dropQuick(name);
      else addPresent(name, QUICK.find(row => row[1] === name)?.[2] || guessCat(name));
      opts.onChange();
    });
  }
  function onboardView() {
    setTitle("오늘 뭐 해먹지?");
    backBtn.hidden = true;
    tabOn("list");
    const draft = new Set();
    const paint = () => {
      view.innerHTML = `<section class="rec-hero" id="onboard">
        <p class="rec-kicker">1 / 2 · 재료 선택</p>
        <h2 class="rec-title">오늘 뭐 해먹지?</h2>
        <p class="note">있는 재료만 눌러 주세요. 수량은 비워 두어도 되고, 그러면 있음으로 저장해요. 이 폰에만 남습니다.</p>
        ${pickerHtml(draft)}
        <button class="btn primary block" type="button" id="goRec" ${draft.size ? "" : "disabled"}>추천 3개 보기</button>
        <button class="btn block" type="button" id="loadEx" style="margin-top:8px">예시 재료 불러오기</button>
      </section>
      <p class="note" style="text-align:center">우유·버터·치즈가 들어간 레시피는 없어요.</p>`;
      bindPicker({ draft, onChange: paint });
      const goBtn = $("#goRec");
      if (draft.size) goBtn.onclick = () => {
        draft.forEach(name => addPresent(name, QUICK.find(row => row[1] === name)?.[2] || guessCat(name)));
        sessionStorage.setItem("recipes.onboard.just", "1");
        recOffset = 0;
        saveRecState();
        listView();
      };
      $("#loadEx").onclick = () => {
        const n = loadExamplePantry();
        toast(n ? `예시 재료 ${n}개를 넣었어요` : "예시 재료가 이미 있어요");
        sessionStorage.setItem("recipes.onboard.just", "1");
        listView();
      };
    };
    paint();
  }
  function listView() {
    if (!loadFridge().length) return onboardView();
    setTitle("레시피");
    backBtn.hidden = true;
    tabOn("list");
    const fridge = loadFridge();
    const counts = Object.fromEntries(LIST_TABS.map(([, value]) => [value, value === "전체" ? allRecipes().length : allRecipes().filter(r => r.cat === value).length]));
    const sorts = [["can", "만들 수 있는 순"], ["protein", "단백질 높은 순"], ["fast", "빠른 순"]];
    view.innerHTML = `
      ${recHero(fridge)}
      <input class="search" id="q" placeholder="요리 검색" value="${esc(q)}" enterkeyhint="search" autocomplete="off">
      <div class="tabs" role="tablist">${LIST_TABS.map(([label, value]) => `<button class="tab${value === cat ? " on" : ""}" type="button" data-cat="${esc(value)}" role="tab" aria-selected="${value === cat}">${esc(label)}<small>${counts[value]}</small></button>`).join("")}</div>
      <div class="sortrow">${sorts.map(([id, label]) => `<button type="button" class="qchip${sortMode === id ? " on" : ""}" data-sort="${id}">${label}</button>`).join("")}</div>
      <div id="results">${listRows(filteredRecipes(), fridge)}</div>
      <button class="btn block" type="button" id="addBtn" style="margin-top:6px">+ 내 레시피 추가</button>
      <p class="note" style="text-align:center;margin-top:12px">기록은 이 폰에만 저장돼요. 설정에서 옮기거나 지울 수 있어요.</p>`;
    bindRec(fridge);
    const box = $("#q");
    let composing = false;
    const paintRows = () => { $("#results").innerHTML = listRows(filteredRecipes(), loadFridge()); bindCards($("#results")); };
    box.addEventListener("compositionstart", () => { composing = true; });
    box.addEventListener("compositionend", () => { composing = false; q = box.value; paintRows(); });
    box.addEventListener("input", () => { if (composing) return; q = box.value; paintRows(); });
    view.querySelectorAll("[data-sort]").forEach(b => b.onclick = () => { sortMode = b.dataset.sort; sessionStorage.setItem("recipes.sort", sortMode); listView(); });
    view.querySelectorAll("[data-cat]").forEach(b => b.onclick = () => { cat = b.dataset.cat; sessionStorage.setItem("recipes.cat", cat); listView(); });
    bindCards($("#results"));
    $("#addBtn").onclick = () => go("#/new");
    const hide = $("#hideIntro");
    if (hide) hide.onclick = () => { localStorage.setItem(INTRO_KEY, "1"); listView(); };
  }

  function shortHome(ing) {
    if (ing.qty == null || ing.water || !Kit) return "";
    const first = String(Kit.household(ing, measureMode())).split(" · ")[0];
    if (/^\d/.test(first) && first.length < 12 && !/숟|컵|잔|줌/.test(first)) return "";
    return first;
  }
  function heatShort(heat) {
    const p = Kit.parseHeat(heat || "");
    if (p.levels && p.levels.length) return p.levels.join(" → ");
    const text = String(heat || "");
    const temp = text.match(/(\d+)\s*°C/);
    if (/에어프라이어/.test(text)) return temp ? "에어프라이어 " + temp[1] + "°C" : "에어프라이어";
    if (/오븐/.test(text)) return temp ? "오븐 " + temp[1] + "°C" : "오븐";
    if (/전자레인지/.test(text)) return "전자레인지";
    if (/밥솥|취사/.test(text)) return "밥솥";
    if (/불 끄기/.test(text)) return "불 끄기";
    if (/불 없음/.test(text)) return "불 없음";
    if (/냉장/.test(text)) return "냉장";
    return text || "불 없음";
  }
  function stepBits(s) {
    if (s.action) return { action: s.action, cue: s.cue || "" };
    const text = s.text || "";
    const idx = text.indexOf(". ");
    if (idx > 6 && idx < text.length - 2) return { action: text.slice(0, idx + 1), cue: text.slice(idx + 2) };
    return { action: text, cue: "" };
  }
  function bigNum(s) {
    const m = String(s || "").match(/(\d+(?:\.\d+)?)/);
    return m ? m[1] : "—";
  }
  function detailView(id) {
    const r = findRecipe(id);
    if (!r) { go("#/"); return; }
    setTitle(r.title);
    backBtn.hidden = false;
    tabOn("");
    const fridge = loadFridge();
    const ings = r.ingredients || [];
    const row = (i, idx) => {
      const owned = i.water ? true : hasIng(fridge, i);
      const cls = i.water || i.optional ? "" : owned ? "have" : "lack";
      const home = shortHome(i);
      return `<tr>
        <td><label class="ingcheck"><input type="checkbox"><i class="dot ${cls}"></i><span>${esc(i.name)}${i.optional ? " <small>선택</small>" : ""}</span></label></td>
        <td>${esc(i.amount || "—")}${home ? `<span class="hm">${esc(home)}</span>` : ""}</td>
      </tr>`;
    };
    const mains = ings.filter(i => !isSeasoning(i));
    const seas = ings.filter(i => isSeasoning(i));
    const table = rows => `<table class="ingtable"><thead><tr><th>재료</th><th>양</th></tr></thead><tbody>${rows}</tbody></table>`;
    const steps = (r.steps || []).map((s, i) => {
      const bits = stepBits(s);
      const fig = (s.cuts || []).filter(Boolean).map(name => Kit.cutFigure(name)).join("");
      return `<li class="sline">
        <p class="stepact"><b>${i + 1}</b> ${esc(bits.action)}</p>
        <p class="mini"><span>${esc(heatShort(s.heat))}</span><span>${esc(s.time || "")}</span></p>
        ${bits.cue ? `<p class="cue">${esc(bits.cue)}</p>` : ""}
        ${fig ? `<button type="button" class="linkish" data-cut="${i}">썰기 그림</button><div class="cutbox" id="cut${i}" hidden>${fig}</div>` : ""}
      </li>`;
    }).join("");
    const st = r.storage || {};
    const timeLabel = String(r.time || "").replace(/^약\s*/, "");
    view.innerHTML = `
      <section class="summary" aria-label="${esc(r.title)}">
        <div class="sumnums">
          <div><b>${esc(timeLabel)}</b><span>총 시간</span></div>
          <div><b>${bigNum(r.serves || r.servings)}</b><span>인분</span></div>
          <div><b>${bigNum(r.kcal)}</b><span>kcal 추정치</span></div>
          <div><b>${bigNum(r.protein)}g</b><span>단백질 추정치</span></div>
        </div>
      </section>
      <div class="sumtools">
        <button type="button" class="linkish" id="togMeasure">${measureMode() === "life" ? "밥숟가락으로 보는 중" : "계량스푼으로 보는 중"}</button>
      </div>
      <h3 class="section">재료</h3>
      ${table(mains.map((i, n) => row(i, n)).join(""))}
      ${seas.length ? `<h3 class="section">양념</h3>${table(seas.map((i, n) => row(i, n)).join(""))}` : ""}
      <h3 class="section">순서</h3>
      <ol class="steps">${steps}</ol>
      <details class="fold">
        <summary>팁 · 보관</summary>
        ${r.tip ? `<p>${esc(r.tip)}</p>` : ""}
        ${r.riceNote ? `<p>${esc(r.riceNote)}</p>` : ""}
        ${r.budget ? `<p>${esc(r.budget)}</p>` : ""}
        ${r.tools ? `<p>도구 · ${esc(r.tools.join(" · "))}</p>` : ""}
        <p><b>냉장</b> ${esc(st.fridge || "—")}</p>
        <p><b>냉동</b> ${esc(st.freezer || "—")}</p>
        <p><b>데우기</b> ${esc(st.reheat || "—")}</p>
      </details>
      ${r.custom ? `<div class="row" style="margin-top:14px"><button class="btn" type="button" id="edit">수정</button><button class="danger" type="button" id="del">삭제</button></div>` : ""}
      <div class="cooksticky"><button class="btn primary block" type="button" id="cookBtn">요리 완료</button></div>`;
    $("#togMeasure").onclick = () => { localStorage.setItem(MEASURE_KEY, measureMode() === "life" ? "spoon" : "life"); detailView(id); };
    view.querySelectorAll("[data-cut]").forEach(b => b.onclick = () => {
      const box = $("#cut" + b.dataset.cut);
      const open = box.hidden;
      box.hidden = !open;
      b.textContent = open ? "썰기 그림 닫기" : "썰기 그림";
    });
    $("#cookBtn").onclick = () => openCook(r);
    view.classList.add("has-cook");
    if (r.custom) {
      $("#edit").onclick = () => go("#/edit/" + r.id);
      $("#del").onclick = () => {
        if ($("#del").dataset.armed !== "1") {
          $("#del").dataset.armed = "1";
          $("#del").textContent = "한 번 더 누르면 삭제";
          return;
        }
        saveCustom(loadCustom().filter(x => x.id !== r.id));
        toast("지웠어요");
        go("#/");
      };
    }
  }

  function openCook(recipe) {
    const serves = recipeServes(recipe);
    let selected = serves;
    const skip = new Set();
    let ready = false;
    const sheet = document.createElement("div");
    sheet.className = "sheet";
    document.body.appendChild(sheet);
    const close = () => sheet.remove();
    const paint = () => {
      const fridge = loadFridge();
      const lines = buildLines(recipe, fridge, selected);
      if (!ready) {
        lines.forEach(line => {
          if (line.kind === "water" || line.kind === "toggle" || line.kind === "toggle-missing") skip.add(line.index);
          if (line.optional && (line.kind === "missing" || line.kind === "noqty" || line.kind === "norecipe")) skip.add(line.index);
        });
        ready = true;
      }
      sheet.innerHTML = `<div class="panel cook-panel" role="dialog" aria-modal="true" aria-labelledby="cookTitle">
        <h2 id="cookTitle" class="page-h">냉장고에서 빼기</h2>
        <p class="note" style="margin-top:0">${esc(recipe.title)} · 레시피 전체는 ${serves}인분. 만든 인분만큼 재료를 나눠 빼요.</p>
        <div class="stepper">
          <button type="button" id="svMinus" aria-label="인분 줄이기">−</button>
          <b>${selected}인분 만듦</b>
          <button type="button" id="svPlus" aria-label="인분 늘리기">+</button>
        </div>
        <div class="deduct-list" style="margin-top:8px">
          ${lines.map(line => {
            const on = !skip.has(line.index);
            const can = line.kind === "ok" || line.kind === "short";
            return `<label class="deduct"><input type="checkbox" data-i="${line.index}" ${on ? "checked" : ""}><div><div class="nm">${esc(line.name)}${line.optional ? " · 선택" : ""}</div><p class="note">${esc(lineText(line))}</p>${on && !can ? `<p class="note">체크해도 숫자가 줄지 않아요.</p>` : ""}</div></label>`;
          }).join("")}
        </div>
        <div class="sheet-actions">
          <button class="btn primary block" type="button" id="cookYes">이대로 빼기</button>
          <button class="btn block" type="button" id="cookNo">취소</button>
        </div>
      </div>`;
      sheet.onclick = e => { if (e.target === sheet) close(); };
      $("#svMinus", sheet).onclick = () => { selected = Math.max(1, selected - 1); paint(); };
      $("#svPlus", sheet).onclick = () => { selected = Math.min(serves * 2, selected + 1); paint(); };
      sheet.querySelectorAll("[data-i]").forEach(box => box.onchange = () => {
        const i = Number(box.dataset.i);
        if (box.checked) skip.delete(i); else skip.add(i);
        paint();
      });
      $("#cookNo", sheet).onclick = close;
      $("#cookYes", sheet).onclick = () => {
        const fresh = loadFridge();
        const linesNow = buildLines(recipe, fresh, selected);
        const before = JSON.parse(JSON.stringify(fresh));
        let n = 0;
        linesNow.forEach(line => {
          if (skip.has(line.index)) return;
          if (line.kind !== "ok" && line.kind !== "short") return;
          const item = fresh.find(x => x.id === line.item.id);
          if (!item) return;
          item.qty = line.next;
          item.depleted = line.next <= 0;
          if (item.depleted) item.qty = 0;
          n++;
        });
        if (!n) { toast("숫자를 뺀 재료가 없어요. 수량이나 단위를 확인해 주세요"); return; }
        saveFridge(fresh);
        saveUndo({ at: Date.now(), title: recipe.title, servings: selected, fridge: before });
        close();
        toast(`${recipe.title} ${selected}인분만큼 뺐어요`, { label: "실행 취소", fn: undoCook });
        if ((location.hash || "").startsWith("#/r/")) detailView(recipe.id);
      };
    };
    paint();
  }
  function undoCook() {
    const snap = loadUndo();
    if (!snap || !Array.isArray(snap.fridge)) { toast("되돌릴 요리가 없어요"); return; }
    saveFridge(snap.fridge);
    clearUndo();
    toast("냉장고를 요리 전으로 돌려놨어요");
    route();
  }

  function nowView() {
    setTitle("지금 만들기");
    backBtn.hidden = true;
    tabOn("now");
    const rows = ranked();
    const ready = rows.filter(x => x.missing.length === 0).length;
    view.innerHTML = `
      <div class="card"><p style="margin:0"><b>지금 만들 수 있는 요리</b></p>
        <p class="note" style="margin:6px 0 0">수량이 0이거나 다 떨어짐, 양념이 없음이면 없는 재료로 봐요. 수량을 아직 안 적은 재료는 있는 것으로 봐요. 물은 세지 않아요. 바로 가능한 요리가 ${ready}개예요.</p></div>
      ${rows.map(x => {
        const miss = x.missing.length ? `<p class="miss-line">없는 재료 · ${esc(x.missing.map(i => i.name).join(", "))}</p>` : `<p class="miss-line" style="color:var(--good)">없는 재료 없음</p>`;
        const main = `<p class="meta">주요 재료 ${x.ownedMain}/${x.mains.length || 0}</p>`;
        return card(x.r, main + miss);
      }).join("")}`;
    view.querySelectorAll("[data-id]").forEach(b => b.onclick = () => go("#/r/" + b.dataset.id));
  }

  function qtyLabel(item) {
    if (item.track === "toggle") return item.present === false ? "없음" : "있음";
    if (item.depleted || item.qty === 0) return "다 떨어짐";
    if (item.qty == null || item.qty === "") return item.legacyQty ? `이전 기록 ${item.legacyQty}` : "수량 미입력";
    return `${pretty(item.qty)}${item.unit || ""}`;
  }
  function fridgeView() {
    setTitle("내 냉장고");
    backBtn.hidden = true;
    tabOn("fridge");
    const list = loadFridge();
    const undo = loadUndo();
    const groups = FCATS.map(c => {
      const items = list.filter(i => i.cat === c);
      if (!items.length) return "";
      const ordered = items.slice().sort((a, b) => Number(!!a.depleted || a.qty === 0 || a.present === false) - Number(!!b.depleted || b.qty === 0 || b.present === false));
      return `<h3 class="group-h">${esc(c)}</h3>` + ordered.map(i => `<button class="card fr-item${i.depleted || i.qty === 0 ? " depleted" : ""}" type="button" data-fid="${esc(i.id)}"><span><b>${esc(i.name)}</b>${i.track === "toggle" ? `<span class="chip">양념</span>` : ""}</span><span class="qty">${esc(qtyLabel(i))}</span></button>`).join("");
    }).join("");
    const units = Kit.UNITS.map(u => `<option>${esc(u)}</option>`).join("");
    view.innerHTML = `
      ${undo ? `<div class="card"><p style="margin:0 0 8px"><b>마지막 요리 완료</b></p><p class="note" style="margin:0 0 8px">${esc(undo.title)} ${esc(undo.servings)}인분을 빼기 전으로 돌려요. 그 뒤에 고친 수량도 같이 돌아가요.</p><button class="btn block" type="button" id="undoBtn">실행 취소</button></div>` : ""}
      <div class="card"><p style="margin:0 0 8px"><b>빨리 넣기</b></p>
        <p class="note" style="margin:0 0 8px">누르면 있음으로 저장해요. 수량은 아래 칸에서 적어도 됩니다.</p>
        ${pickerHtml(null)}
      </div>
      <div class="card"><p style="margin:0 0 8px"><b>수량까지 적기</b></p>
        <form id="addF">
          <div class="field"><label for="fn">이름</label><input id="fn" name="name" required placeholder="예: 닭가슴살" maxlength="40"></div>
          <div class="row">
            <div class="field"><label for="fq">수량</label><input id="fq" name="qty" inputmode="decimal" placeholder="예: 500"></div>
            <div class="field"><label for="fu">단위</label><select id="fu" name="unit">${units}</select></div>
          </div>
          <label class="check"><input type="checkbox" name="toggle" id="ft"> 양념이라 있음/없음만 기록</label>
          <div class="field"><label for="fc">분류</label><select id="fc" name="cat">${FCATS.map(c => `<option>${esc(c)}</option>`).join("")}</select></div>
          <button class="btn primary block" type="submit">냉장고에 넣기</button>
        </form>
      </div>
      <div class="tip" style="margin-bottom:12px">간장·설탕 같은 양념은 있음/없음만 두거나, g·ml로 적으면 요리 완료 때 빠져요. 수량을 비워 두면 있는 것으로만 보고 숫자는 빼지 않아요. 0이 되면 다 떨어짐으로 남아요.</div>
      ${groups || `<div class="empty">냉장고가 비었어요.</div>`}
      <button class="btn block" type="button" id="clearEmpty" style="margin-top:8px">다 떨어진 항목 치우기</button>
      <button class="btn block" type="button" id="reseed" style="margin-top:8px">예시 재료 불러오기</button>
      <button class="btn block" type="button" id="settingsBtn" style="margin-top:8px">설정 · 데이터 옮기기</button>
      <p class="note" style="text-align:center">예시 재료는 없는 이름만 더해요. 지금 수량은 그대로예요.</p>`;
    bindPicker({ onChange: fridgeView });
    const nameBox = $("#fn");
    nameBox.addEventListener("change", () => { if (Kit.isPantry(nameBox.value.trim())) $("#ft").checked = true; });
    $("#addF").onsubmit = e => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const name = String(fd.get("name") || "").trim();
      if (!name) return;
      const cur = loadFridge();
      if (cur.some(i => norm(i.name) === norm(name))) { toast("이미 있어요"); return; }
      const toggle = fd.get("toggle") === "on" || $("#ft").checked;
      const qtyRaw = String(fd.get("qty") || "").trim();
      const qty = qtyRaw === "" ? null : Number(qtyRaw.replace(",", "."));
      cur.push({
        id: uid(), name, cat: fd.get("cat") || "기타", v: 2,
        track: toggle ? "toggle" : "amount",
        qty: toggle ? null : (Number.isFinite(qty) ? qty : null),
        unit: fd.get("unit") || Kit.defaultUnit(name),
        present: true,
        depleted: !toggle && qty === 0,
        legacyQty: ""
      });
      saveFridge(cur);
      toast("넣었어요");
      fridgeView();
    };
    view.querySelectorAll("[data-fid]").forEach(b => b.onclick = () => openFridgeSheet(b.dataset.fid));
    const undoBtn = $("#undoBtn");
    if (undoBtn) undoBtn.onclick = undoCook;
    $("#clearEmpty").onclick = () => {
      const next = loadFridge().filter(i => !(i.depleted || i.qty === 0));
      const removed = loadFridge().length - next.length;
      saveFridge(next);
      toast(removed ? `${removed}개를 치웠어요` : "다 떨어진 항목이 없어요");
      fridgeView();
    };
    $("#reseed").onclick = () => {
      const n = loadExamplePantry();
      toast(n ? `예시 재료 ${n}개를 넣었어요` : "예시 재료가 이미 있어요");
      fridgeView();
    };
    $("#settingsBtn").onclick = () => go("#/settings");
  }

  function openFridgeSheet(id) {
    const list = loadFridge();
    const item = list.find(i => i.id === id);
    if (!item) return;
    const units = Kit.UNITS.map(u => `<option${u === item.unit ? " selected" : ""}>${esc(u)}</option>`).join("");
    const sheet = document.createElement("div");
    sheet.className = "sheet";
    sheet.innerHTML = `<div class="panel" role="dialog" aria-modal="true">
      <h2 class="page-h">재료 수정</h2>
      <form id="ef">
        <div class="field"><label>이름</label><input name="name" required value="${esc(item.name)}" maxlength="40"></div>
        <label class="check"><input type="checkbox" name="toggle" ${item.track === "toggle" ? "checked" : ""}> 있음/없음만 기록</label>
        <label class="check" id="presentRow"><input type="checkbox" name="present" ${item.present !== false ? "checked" : ""}> 있음</label>
        <div class="row" id="qtyRow">
          <div class="field"><label>수량</label><input name="qty" inputmode="decimal" value="${item.qty == null ? "" : esc(item.qty)}"></div>
          <div class="field"><label>단위</label><select name="unit">${units}</select></div>
        </div>
        ${item.legacyQty ? `<p class="note">예전 기록: ${esc(item.legacyQty)}</p>` : ""}
        <div class="field"><label>분류</label><select name="cat">${FCATS.map(c => `<option${c === item.cat ? " selected" : ""}>${esc(c)}</option>`).join("")}</select></div>
        <button class="btn primary block" type="submit">저장</button>
      </form>
      <button class="danger block" type="button" id="rm" style="margin-top:8px">냉장고에서 빼기</button>
      <button class="btn block" type="button" id="close" style="margin-top:8px">닫기</button>
    </div>`;
    document.body.appendChild(sheet);
    const close = () => sheet.remove();
    const sync = () => {
      const toggle = sheet.querySelector('[name="toggle"]').checked;
      $("#qtyRow", sheet).style.display = toggle ? "none" : "flex";
      $("#presentRow", sheet).style.display = toggle ? "flex" : "none";
    };
    sync();
    sheet.querySelector('[name="toggle"]').onchange = sync;
    sheet.addEventListener("click", e => { if (e.target === sheet) close(); });
    $("#close", sheet).onclick = close;
    $("#ef", sheet).onsubmit = e => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const toggle = fd.get("toggle") === "on";
      const qtyRaw = String(fd.get("qty") || "").trim();
      const qty = qtyRaw === "" ? null : Number(qtyRaw.replace(",", "."));
      item.name = String(fd.get("name") || "").trim() || item.name;
      item.cat = fd.get("cat") || item.cat;
      item.v = 2;
      item.track = toggle ? "toggle" : "amount";
      item.unit = fd.get("unit") || item.unit;
      if (toggle) {
        item.present = fd.get("present") === "on";
        item.depleted = false;
      } else {
        item.qty = Number.isFinite(qty) ? qty : null;
        item.present = true;
        item.depleted = item.qty === 0;
      }
      saveFridge(list);
      close();
      toast("고쳤어요");
      fridgeView();
    };
    $("#rm", sheet).onclick = () => {
      saveFridge(loadFridge().filter(i => i.id !== id));
      close();
      toast("뺐어요");
      fridgeView();
    };
  }

  function guideView() {
    setTitle("가이드");
    backBtn.hidden = true;
    tabOn("guide");
    view.innerHTML = `
      <a class="card guide-link" href="#/cuts"><b>기본기 · 썰기</b><p class="note" style="margin:6px 0 0">채썰기, 깍둑, 다지기, 어슷, 반달, 송송, 편, 나박, 한입. cm와 손가락 기준.</p></a>
      <a class="card guide-link" href="#/heat"><b>불 세기</b><p class="note" style="margin:6px 0 0">약불부터 강불. 인덕션 1–9단, 가스 불꽃이 팬에 닿는 높이.</p></a>
      <a class="card guide-link" href="#/measure"><b>계량</b><p class="note" style="margin:6px 0 0">계량스푼 15ml와 밥숟가락 10–12ml, 종이컵, 소주잔.</p></a>
      <a class="card guide-link" href="#/settings"><b>설정 · 내 데이터</b><p class="note" style="margin:6px 0 0">냉장고를 JSON으로 옮기거나, 이 폰의 기록을 지워요.</p></a>
      <div class="card"><b>하루 먹는 양</b><p class="note">벌크 기준 하루 2,400–2,500kcal, 단백질 140–160g. 유제품은 넣지 않아요. 고단백·밀프렙의 브로콜리 닭 도시락 한 개가 단백질 약 50g대예요.</p></div>
      <div class="card"><b>앱으로 설치</b><p class="note">인터넷이 없어도 한 번 연 화면은 다시 열려요. 스토어 앱으로 가기 전의 설치예요.</p>
        <button class="btn block" type="button" id="installBtn">홈 화면에 추가</button>
        <p class="note" id="installHelp" hidden>아이폰은 사파리 공유 → 홈 화면에 추가. 안드로이드는 크롬 메뉴 → 앱 설치 또는 홈 화면에 추가.</p>
      </div>`;
    $("#installBtn").onclick = async () => {
      if (deferredPrompt) {
        deferredPrompt.prompt();
        deferredPrompt = null;
        return;
      }
      $("#installHelp").hidden = false;
    };
  }
  function cutsView() {
    setTitle("기본기");
    backBtn.hidden = false;
    tabOn("guide");
    view.innerHTML = `<p class="note">레시피의 두께가 여기 표준과 다르면, 레시피에 적힌 cm가 우선이에요. 그림은 이 앱에서 직접 그렸어요.</p>` +
      Kit.CUTS.map(c => `<a class="card guide-link cutcard" href="#/cuts/${encodeURIComponent(c.name)}">${c.svg()}<b>${esc(c.name)}</b><p class="note" style="margin:4px 0 0">${esc(c.size)}</p></a>`).join("");
  }
  function cutDetail(name) {
    const c = Kit.cutByName(name);
    if (!c) { go("#/cuts"); return; }
    setTitle(c.name);
    backBtn.hidden = false;
    tabOn("guide");
    view.innerHTML = `<div class="card cutcard">${c.svg()}
      <p><b>${esc(c.size)}</b></p>
      <p>${esc(c.finger)}</p>
      <p class="note">주로 ${esc(c.use)}</p>
    </div>
    <button class="btn block" type="button" id="allCuts">기본기 전체</button>`;
    $("#allCuts").onclick = () => go("#/cuts");
  }
  function heatView() {
    setTitle("불 세기");
    backBtn.hidden = false;
    tabOn("guide");
    const rows = Kit.HEAT_ORDER.map(name => {
      const h = Kit.HEAT[name];
      return `<div class="card">${Kit.heatBadges(name)}<p class="note" style="margin:8px 0 0">15단 인덕션이면 ${esc(h.ind15)}. ${esc(h.gas)}</p></div>`;
    }).join("");
    view.innerHTML = `
      ${Kit.heatSceneSvg()}
      <p class="note">가정용 인덕션 1–9단 기준이에요. 같은 단수라도 제품 화력(W)은 달라요. 물 200ml가 작은 냄비에서 끓기까지 강불은 대략 2–3분, 중불은 대략 4–6분이에요. 냄비와 물 온도에 따라 달라집니다.</p>
      ${rows}
      <div class="card"><b>다른 기구</b>
        <p>에어프라이어는 예열 없이 적힌 온도와 시간, 한 겹. 오븐은 예열을 단계에 적었어요. 팬이 도는 컨벡션이면 온도를 15°C 낮춰요.</p>
        <p>전자레인지는 700W 기준. 1000W면 시간의 약 70%만 돌려요.</p>
        <p>전기밥솥은 취사 한 번. 카레 가루는 취사가 끝난 뒤에 넣어요.</p>
        <p>닭은 자른 속이 하얗고 육즙이 맑을 때, 중심 74°C. 돼지 덩어리는 속이 회색일 때, 약 70°C. 다진 고기는 분홍이 없어야 해요.</p>
      </div>`;
  }
  function measureView() {
    setTitle("계량");
    backBtn.hidden = false;
    tabOn("guide");
    view.innerHTML = `
      ${segHtml()}
      <div class="card"><b>숟가락 두 종류</b>
        ${spoonSvg()}
        <p>계량스푼 1큰술 = 15ml, 1작은술 = 5ml. 밥숟가락 1개 = 10–12ml라서, 같은 ‘한 술’이 아니에요. 간장 30ml는 계량스푼 2큰술이고, 밥숟가락으로는 2.5–3개예요.</p>
      </div>
      <div class="card"><b>컵과 잔</b>
        ${cupSvg()}
        <p>종이컵 1개 = 180ml. 계량컵 1컵 = 200ml. 소주잔 1개 = 50ml. 물 400ml는 종이컵 2개(360ml)에 소주잔 0.8잔(40ml)을 더해요.</p>
      </div>
      <div class="card"><b>손가락·한 줌</b>
        ${fingerSvg()}
        <p>검지 한 마디 ≈ 2cm. 새끼손가락 굵기 ≈ 1cm. 엄지 한 마디 ≈ 2cm. 고기 한 줌(성인 남자 주먹) ≈ 100g. 콩나물·부추 한 줌 ≈ 50g. 김치 한 줌 ≈ 100g.</p>
        <p class="note">저울이 있으면 g이 우선이에요. 숟가락 환산은 어림이고, 간은 레시피의 g·ml을 따라요.</p>
      </div>
      <div class="card"><b>자주 쓰는 1큰술 무게</b>
        <p>계량스푼 15ml 기준 어림. 설탕 12g, 정제소금 15g(굵은소금은 더 가벼움), 간장 18g, 고춧가루 8g, 다진 마늘 15g, 올리고당 18g, 식용유·참기름 13g, 고추장·된장 18g, 케찹 15g.</p>
        <p>특란 1개 껍질 포함 약 60g, 가식부 약 50g. 중간 양파 1개 약 200g. 대파 1대 약 70g. 공기밥 210g. 두부 1모 약 300g.</p>
      </div>`;
    bindSeg(measureView);
  }
  function spoonSvg() {
    return `<svg class="finger" viewBox="0 0 320 120" role="img" aria-label="계량스푼 15밀리리터와 밥숟가락 10에서 12밀리리터">
      <rect width="320" height="120" rx="12" fill="#fffdfb"/>
      <ellipse cx="70" cy="48" rx="28" ry="16" fill="#f4efe8" stroke="#1c1612" stroke-width="2"/>
      <rect x="96" y="44" width="70" height="8" rx="3" fill="#c4b09a"/>
      <text x="70" y="92" text-anchor="middle" font-size="13" font-weight="700" fill="#1c1612">계량스푼 15ml</text>
      <ellipse cx="210" cy="52" rx="22" ry="12" fill="#f4efe8" stroke="#1c1612" stroke-width="2"/>
      <rect x="230" y="48" width="58" height="8" rx="3" fill="#c4b09a"/>
      <text x="220" y="92" text-anchor="middle" font-size="13" font-weight="700" fill="#1c1612">밥숟가락 10–12ml</text>
    </svg>`;
  }
  function cupSvg() {
    return `<svg class="finger" viewBox="0 0 320 130" role="img" aria-label="종이컵 180밀리리터와 소주잔 50밀리리터">
      <rect width="320" height="130" rx="12" fill="#fffdfb"/>
      <path d="M40 30 h70 l-8 70 h-54 z" fill="#f6ead8" stroke="#1c1612" stroke-width="2"/>
      <text x="75" y="118" text-anchor="middle" font-size="13" font-weight="700">종이컵 180ml</text>
      <path d="M150 36 h56 l-6 64 h-44 z" fill="#fff" stroke="#245c78" stroke-width="2"/>
      <text x="178" y="118" text-anchor="middle" font-size="13" font-weight="700">계량컵 200ml</text>
      <path d="M250 58 h36 l-4 42 h-28 z" fill="#e7f2f8" stroke="#245c78" stroke-width="2"/>
      <text x="268" y="118" text-anchor="middle" font-size="13" font-weight="700">소주잔 50ml</text>
    </svg>`;
  }
  function fingerSvg() {
    return `<svg class="finger" viewBox="0 0 320 110" role="img" aria-label="검지 한 마디 약 2센티미터">
      <rect width="320" height="110" rx="12" fill="#fffdfb"/>
      <rect x="40" y="28" width="36" height="48" rx="16" fill="#f0d2c4" stroke="#1c1612" stroke-width="2"/>
      <line x1="86" y1="28" x2="86" y2="76" stroke="#245c78" stroke-width="1.4"/>
      <line x1="86" y1="28" x2="130" y2="28" stroke="#245c78"/>
      <line x1="86" y1="76" x2="130" y2="76" stroke="#245c78"/>
      <text x="136" y="56" font-size="13" font-weight="700" fill="#245c78">약 2cm</text>
      <text x="40" y="98" font-size="12" fill="#6f655c">검지 한 마디</text>
    </svg>`;
  }

  function emptyDraft() {
    return {
      title: "", cat: "한식", blurb: "", servings: "1끼분", serves: 1, basis: "1인분", time: "약 20분",
      kcal: "약 0kcal", protein: "약 0g", riceNote: "", budget: "", tools: "",
      fridge: "", freezer: "", reheat: "", tip: "",
      ingredients: [{ name: "", amount: "", qty: "", unit: "g", note: "", cut: "", main: true, optional: false }],
      steps: [{ heat: "중불", time: "5분", text: "" }]
    };
  }
  function draftFrom(r) {
    return {
      title: r.title || "", cat: CATS.includes(r.cat) ? r.cat : "한식", blurb: r.blurb || "",
      servings: r.servings || "", serves: recipeServes(r), basis: r.basis || "", time: r.time || "",
      kcal: r.kcal || "", protein: r.protein || "", riceNote: r.riceNote || "",
      budget: r.budget || "", tools: (r.tools || []).join(", "),
      fridge: (r.storage && r.storage.fridge) || "", freezer: (r.storage && r.storage.freezer) || "",
      reheat: (r.storage && r.storage.reheat) || "", tip: r.tip || "",
      ingredients: (r.ingredients || []).map(i => ({ name: i.name, amount: i.amount, qty: i.qty ?? "", unit: i.unit || "g", note: i.note || "", cut: i.cut || "", main: !!i.main, optional: !!i.optional, water: !!i.water })),
      steps: (r.steps || []).map(s => ({ heat: s.heat, time: s.time, text: s.text }))
    };
  }
  function formView(existing) {
    setTitle(existing ? "레시피 수정" : "레시피 추가");
    backBtn.hidden = false;
    tabOn("");
    let draft = existing ? draftFrom(existing) : emptyDraft();
    const cuts = [""].concat(Kit.CUTS.map(c => c.name));
    const units = Kit.UNITS;
    const paint = () => {
      view.innerHTML = `<form id="rf">
        <div class="field"><label>이름</label><input name="title" required value="${esc(draft.title)}" maxlength="40"></div>
        <div class="field"><label>분류</label><select name="cat">${CATS.map(c => `<option${c === draft.cat ? " selected" : ""}>${c}</option>`).join("")}</select></div>
        <div class="field"><label>한 줄 설명</label><input name="blurb" value="${esc(draft.blurb)}" maxlength="80"></div>
        <div class="row">
          <div class="field"><label>인분 표시</label><input name="servings" required value="${esc(draft.servings)}"></div>
          <div class="field"><label>인분 숫자</label><input name="serves" required inputmode="numeric" value="${esc(draft.serves)}"></div>
        </div>
        <div class="field"><label>예상 시간</label><input name="time" required value="${esc(draft.time)}"></div>
        <div class="field"><label>영양 기준</label><input name="basis" required value="${esc(draft.basis)}" placeholder="1인분"></div>
        <div class="row">
          <div class="field"><label>칼로리</label><input name="kcal" required value="${esc(draft.kcal)}" placeholder="약 400kcal"></div>
          <div class="field"><label>단백질</label><input name="protein" required value="${esc(draft.protein)}" placeholder="약 30g"></div>
        </div>
        <p class="note">저장하면 화면에 ‘추정치’가 붙어요. 수량과 단위를 적어야 요리 완료 때 냉장고에서 빠져요.</p>
        <div class="field"><label>밥·곁들임 메모 (선택)</label><input name="riceNote" value="${esc(draft.riceNote)}"></div>
        <h3 class="section">재료</h3>
        ${draft.ingredients.map((ing, i) => `<div class="mini-row" data-i="${i}">
          <div class="field"><label>이름</label><input data-k="name" value="${esc(ing.name)}" placeholder="닭가슴살"></div>
          <div class="field"><label>표시 문구</label><input data-k="amount" value="${esc(ing.amount)}" placeholder="200g"></div>
          <div class="row">
            <div class="field"><label>수량</label><input data-k="qty" inputmode="decimal" value="${esc(ing.qty)}" placeholder="200"></div>
            <div class="field"><label>단위</label><select data-k="unit">${units.map(u => `<option${u === ing.unit ? " selected" : ""}>${u}</option>`).join("")}</select></div>
          </div>
          <div class="field"><label>썰기</label><select data-k="cut">${cuts.map(c => `<option value="${esc(c)}"${c === ing.cut ? " selected" : ""}>${c ? esc(c) : "없음"}</option>`).join("")}</select></div>
          <div class="field"><label>메모</label><input data-k="note" value="${esc(ing.note)}" placeholder="두께 1.5cm"></div>
          <label class="check"><input type="checkbox" data-k="main"${ing.main ? " checked" : ""}> 주요 재료</label>
          <label class="check"><input type="checkbox" data-k="optional"${ing.optional ? " checked" : ""}> 없어도 됨</label>
          <label class="check"><input type="checkbox" data-k="water"${ing.water ? " checked" : ""}> 물 (비교에서 빼기)</label>
          <button class="x" type="button" data-rm="${i}">이 재료 빼기</button>
        </div>`).join("")}
        <button class="btn block" type="button" id="addIng">재료 줄 추가</button>
        <h3 class="section">단계</h3>
        ${draft.steps.map((s, i) => `<div class="mini-row" data-s="${i}">
          <div class="row">
            <div class="field"><label>불</label><input data-k="heat" value="${esc(s.heat)}" placeholder="중불" list="heats"></div>
            <div class="field"><label>시간</label><input data-k="time" value="${esc(s.time)}" placeholder="4분"></div>
          </div>
          <div class="field"><label>하는 일</label><textarea data-k="text">${esc(s.text)}</textarea></div>
          <button class="x" type="button" data-rms="${i}">이 단계 빼기</button>
        </div>`).join("")}
        <datalist id="heats">${Kit.HEAT_ORDER.map(h => `<option value="${h}">`).join("")}<option value="불 없음"><option value="불 끄기"><option value="에어프라이어 180°C"><option value="오븐 200°C"><option value="전자레인지"><option value="전기밥솥 취사"></datalist>
        <button class="btn block" type="button" id="addStep">단계 추가</button>
        <h3 class="section">보관</h3>
        <div class="field"><label>냉장</label><input name="fridge" value="${esc(draft.fridge)}" placeholder="냉장 3일"></div>
        <div class="field"><label>냉동</label><input name="freezer" value="${esc(draft.freezer)}"></div>
        <div class="field"><label>데우기</label><input name="reheat" value="${esc(draft.reheat)}" placeholder="전자레인지 2분"></div>
        <div class="field"><label>메모</label><textarea name="tip">${esc(draft.tip)}</textarea></div>
        <button class="btn primary block" type="submit" style="margin-top:8px">저장</button>
      </form>`;
      const read = () => {
        const fd = new FormData($("#rf"));
        draft = {
          ...draft,
          title: fd.get("title"), cat: fd.get("cat"), blurb: fd.get("blurb"),
          servings: fd.get("servings"), serves: fd.get("serves"), time: fd.get("time"), basis: fd.get("basis"),
          kcal: fd.get("kcal"), protein: fd.get("protein"), riceNote: fd.get("riceNote"),
          fridge: fd.get("fridge"), freezer: fd.get("freezer"), reheat: fd.get("reheat"), tip: fd.get("tip"),
          ingredients: [...view.querySelectorAll("[data-i]")].map(box => ({
            name: box.querySelector('[data-k="name"]').value.trim(),
            amount: box.querySelector('[data-k="amount"]').value.trim(),
            qty: box.querySelector('[data-k="qty"]').value.trim(),
            unit: box.querySelector('[data-k="unit"]').value,
            cut: box.querySelector('[data-k="cut"]').value,
            note: box.querySelector('[data-k="note"]').value.trim(),
            main: box.querySelector('[data-k="main"]').checked,
            optional: box.querySelector('[data-k="optional"]').checked,
            water: box.querySelector('[data-k="water"]').checked
          })),
          steps: [...view.querySelectorAll("[data-s]")].map(box => ({
            heat: box.querySelector('[data-k="heat"]').value.trim(),
            time: box.querySelector('[data-k="time"]').value.trim(),
            text: box.querySelector('[data-k="text"]').value.trim()
          }))
        };
      };
      $("#addIng").onclick = () => { read(); draft.ingredients.push({ name: "", amount: "", qty: "", unit: "g", note: "", cut: "", main: false, optional: false }); paint(); };
      $("#addStep").onclick = () => { read(); draft.steps.push({ heat: "중불", time: "", text: "" }); paint(); };
      view.querySelectorAll("[data-rm]").forEach(b => b.onclick = () => { read(); draft.ingredients.splice(Number(b.dataset.rm), 1); if (!draft.ingredients.length) draft.ingredients.push({ name: "", amount: "", qty: "", unit: "g", note: "", cut: "", main: true }); paint(); });
      view.querySelectorAll("[data-rms]").forEach(b => b.onclick = () => { read(); draft.steps.splice(Number(b.dataset.rms), 1); if (!draft.steps.length) draft.steps.push({ heat: "중불", time: "", text: "" }); paint(); });
      $("#rf").onsubmit = e => {
        e.preventDefault();
        read();
        const ingredients = draft.ingredients.filter(i => i.name && (i.amount || i.qty)).map(i => {
          const qty = i.qty === "" ? null : Number(String(i.qty).replace(",", "."));
          const cut = i.cut && i.cut !== "없음" ? i.cut : "";
          return {
            key: i.name, name: i.name, amount: i.amount || `${i.qty}${i.unit}`,
            qty: Number.isFinite(qty) ? qty : null, unit: i.unit, note: i.note, cut,
            main: i.main && !i.water && !i.optional, optional: i.optional, water: i.water
          };
        });
        const steps = draft.steps.filter(s => s.text).map(s => ({ heat: s.heat || "중불", time: s.time || "—", text: s.text }));
        if (!String(draft.title).trim() || !ingredients.length || !steps.length) { toast("이름, 재료, 단계를 적어 주세요"); return; }
        const serves = Math.max(1, Number(draft.serves) || 1);
        const rec = {
          id: existing ? existing.id : "custom-" + uid(),
          custom: true,
          title: String(draft.title).trim(),
          cat: draft.cat,
          servings: String(draft.servings).trim() || `${serves}끼분`,
          serves,
          basis: String(draft.basis).trim() || "1인분",
          time: String(draft.time).trim() || "시간 미정",
          kcal: String(draft.kcal).trim() || "미입력",
          protein: String(draft.protein).trim() || "미입력",
          riceNote: String(draft.riceNote || "").trim(),
          blurb: String(draft.blurb || "").trim(),
          tools: String(draft.tools || "").split(/,|·/).map(s => s.trim()).filter(Boolean),
          ingredients, steps,
          storage: {
            fridge: String(draft.fridge || "").trim() || "적지 않음",
            freezer: String(draft.freezer || "").trim() || "적지 않음",
            reheat: String(draft.reheat || "").trim() || "적지 않음"
          },
          tip: String(draft.tip || "").trim()
        };
        const list = loadCustom().filter(x => x.id !== rec.id);
        list.push(rec);
        saveCustom(list);
        toast("저장했어요");
        go("#/r/" + rec.id);
      };
    };
    paint();
  }

  function confirmSheet(title, body, yesLabel, onYes) {
    const sheet = document.createElement("div");
    sheet.className = "sheet";
    sheet.innerHTML = `<div class="panel" role="dialog" aria-modal="true">
      <h2 class="page-h">${esc(title)}</h2>
      <p>${body}</p>
      <button class="danger block" type="button" id="yesDo">${esc(yesLabel)}</button>
      <button class="btn block" type="button" id="noDo" style="margin-top:8px">취소</button>
    </div>`;
    document.body.appendChild(sheet);
    const close = () => sheet.remove();
    sheet.addEventListener("click", e => { if (e.target === sheet) close(); });
    $("#noDo", sheet).onclick = close;
    $("#yesDo", sheet).onclick = () => { close(); onYes(); };
  }
  function settingsView() {
    setTitle("설정");
    backBtn.hidden = false;
    tabOn("guide");
    const n = loadFridge().length;
    const c = loadCustom().length;
    view.innerHTML = `
      <div class="card"><p style="margin:0 0 8px"><b>이 폰에만 저장</b></p>
        <p class="note" style="margin:0">계정이나 서버는 없어요. 냉장고 ${n}개, 내가 추가한 레시피 ${c}개입니다.</p>
      </div>
      <div class="card"><p style="margin:0 0 8px"><b>내 데이터 내보내기/가져오기 (JSON)</b></p>
        <p class="note">다른 폰으로 옮길 때 파일을 저장했다가 가져오세요. 가져오기는 이 폰의 냉장고와 내 레시피를 파일 내용으로 바꿉니다.</p>
        <button class="btn primary block" type="button" id="exp">내보내기</button>
        <input id="impFile" type="file" accept="application/json,.json" hidden>
        <button class="btn block" type="button" id="imp" style="margin-top:8px">가져오기</button>
      </div>
      <div class="card"><p style="margin:0 0 8px"><b>초기화</b></p>
        <p class="note">냉장고와 내가 추가한 레시피를 지워요. 기본 레시피 86개는 그대로입니다.</p>
        <button class="danger block" type="button" id="wipe">초기화</button>
      </div>`;
    $("#exp").onclick = () => {
      downloadJson(exportPayload(), "jipbap-backup.json");
      toast("백업 파일을 저장했어요");
    };
    $("#imp").onclick = () => $("#impFile").click();
    $("#impFile").onchange = () => {
      const file = $("#impFile").files && $("#impFile").files[0];
      $("#impFile").value = "";
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        let data;
        try { data = JSON.parse(String(reader.result || "")); }
        catch { toast("JSON 파일이 아니에요"); return; }
        if (!data || !Array.isArray(data.fridge)) { toast("냉장고 목록이 없는 파일이에요"); return; }
        confirmSheet("가져오기", "이 폰의 냉장고와 내가 추가한 레시피를 파일 내용으로 바꿀까요?", "바꾸기", () => {
          const fridge = data.fridge.map(migrateItem).filter(item => item && item.name);
          saveFridge(fridge);
          if (Array.isArray(data.custom)) saveCustom(data.custom.filter(r => r && r.id && r.title && Array.isArray(r.ingredients)));
          clearUndo();
          toast("가져왔어요");
          settingsView();
        });
      };
      reader.readAsText(file);
    };
    $("#wipe").onclick = () => {
      confirmSheet("초기화", "냉장고와 내가 추가한 레시피를 지울까요? 지운 뒤에는 재료를 다시 고르게 됩니다.", "지우기", () => {
        localStorage.removeItem(FRIDGE_KEY);
        saveCustom([]);
        clearUndo();
        toast("비웠어요");
        go("#/");
      });
    };
  }
  function route() {
    view.classList.remove("has-cook");
    window.scrollTo(0, 0);
    const h = location.hash || "#/";
    const parts = h.replace(/^#\/?/, "").split("/").filter(Boolean);
    const head = parts[0] || "";
    if (head === "now") return nowView();
    if (head === "fridge") return fridgeView();
    if (head === "guide") return guideView();
    if (head === "settings") return settingsView();
    if (head === "cuts") return parts[1] ? cutDetail(decodeURIComponent(parts[1])) : cutsView();
    if (head === "heat") return heatView();
    if (head === "measure") return measureView();
    if (head === "new") return formView(null);
    if (head === "edit" && parts[1]) {
      const r = findRecipe(decodeURIComponent(parts[1]));
      if (!r || !r.custom) { toast("수정은 내가 추가한 레시피만 돼요"); return go("#/"); }
      return formView(r);
    }
    if (head === "r" && parts[1]) return detailView(decodeURIComponent(parts[1]));
    return listView();
  }

  backBtn.onclick = () => { if (history.length > 1) history.back(); else go("#/"); };
  document.querySelectorAll(".nav button").forEach(b => b.onclick = () => go(b.dataset.hash));
  window.addEventListener("hashchange", route);
  route();

  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
  }
})();
