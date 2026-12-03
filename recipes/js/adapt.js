/* 레시피를 이유에 따라 이 폰에서만 바꿉니다. 같은 이유·같은 재료면 항상 같은 양이 나옵니다. 유제품은 넣지 않습니다. */
(function (root) {
  const REASONS = [
    ["salty", "너무 짜요"],
    ["sweet", "너무 달아요"],
    ["spicy", "너무 매워요"],
    ["bland", "싱거워요"],
    ["greasy", "너무 기름져요"],
    ["protein", "단백질 더"],
    ["light", "칼로리 낮게"],
    ["simple", "더 간단하게"],
    ["missing", "재료가 없어요"],
    ["other", "그냥 다른 맛"]
  ];
  const DAIRY = /우유|치즈|버터|생크림|요거트|요구르트|유청/;
  const PER100 = {
    "간장": [60, 8], "굴소스": [105, 6], "소금": [0, 0], "설탕": [390, 0], "올리고당": [310, 0],
    "고춧가루": [280, 11], "고추장": [180, 5], "된장": [130, 12], "식용유": [900, 0], "참기름": [900, 0],
    "들기름": [900, 0], "삼겹살": [330, 17], "돼지 앞다리살": [180, 20], "닭가슴살": [109, 23],
    "소고기": [140, 21], "양파": [37, 1], "김치": [30, 2], "두부": [84, 8.5], "물": [0, 0],
    "계란": [150, 13], "스테비아": [0, 0], "오징어": [92, 18], "새우": [90, 20], "양배추": [25, 1.3]
  };
  const TBSP_G = { "설탕": 12, "고춧가루": 8, "올리고당": 18, "고추장": 18, "된장": 18, "소금": 15, "굴소스": 18, "스테비아": 4 };
  const DENSITY = { "간장": 1.2, "굴소스": 1.3, "식용유": 0.9, "참기름": 0.91, "들기름": 0.92, "맛술": 1, "물": 1, "올리고당": 1.4 };
  const SUBS = [
    { from: "삼겹살", alts: ["돼지 앞다리살", "닭가슴살", "두부"] },
    { from: "돼지 앞다리살", alts: ["닭가슴살", "두부", "계란"] },
    { from: "소고기", alts: ["돼지 앞다리살", "닭가슴살", "두부"] },
    { from: "닭가슴살", alts: ["두부", "계란", "돼지 앞다리살"] },
    { from: "새우", alts: ["오징어", "계란", "어묵"] },
    { from: "오징어", alts: ["새우", "어묵", "계란"] },
    { from: "두부", alts: ["계란", "닭가슴살"] },
    { from: "김치", alts: ["양배추", "양파", "배추"] },
    { from: "양파", alts: ["대파", "파", "양배추"] }
  ];

  function pretty(n) {
    const x = Math.round(Number(n) * 10) / 10;
    if (!isFinite(x)) return "";
    if (Math.abs(x - Math.round(x)) < 0.05) return String(Math.round(x));
    return String(x);
  }
  function roundQty(n) {
    const x = Math.round(Number(n) * 10) / 10;
    return Math.abs(x - Math.round(x)) < 0.05 ? Math.round(x) : x;
  }
  function numOf(s) {
    const m = String(s || "").match(/(\d+(?:\.\d+)?)/);
    return m ? Number(m[1]) : 0;
  }
  function norm(s) { return String(s || "").replace(/\s+/g, "").toLowerCase(); }
  function keyOf(ing) { return ing.key || ing.name || ""; }
  function isDairy(name) { return DAIRY.test(name || ""); }
  function clone(v) { return JSON.parse(JSON.stringify(v)); }

  function grams(ing) {
    const key = keyOf(ing);
    const q = Number(ing.qty);
    if (!isFinite(q)) return null;
    if (key === "계란" && (ing.unit === "개" || !ing.unit)) return q * 50;
    if (ing.unit === "g") return q;
    if (ing.unit === "ml") return q * (DENSITY[key] || 1);
    if (ing.unit === "큰술") return q * (TBSP_G[key] || 15);
    if (ing.unit === "작은술") return q * (TBSP_G[key] || 15) / 3;
    if (ing.unit === "개" && key === "양파") return q * 200;
    return null;
  }
  function energy(ing) {
    const key = keyOf(ing);
    if (key === "계란" && ing.unit === "개") return [Number(ing.qty) * 75, Number(ing.qty) * 6.5];
    const g = grams(ing);
    const row = PER100[key];
    if (g == null || !row) return [0, 0];
    return [row[0] * g / 100, row[1] * g / 100];
  }
  function formatAmt(ing) {
    const q = Number(ing.qty);
    const u = ing.unit || "";
    const key = keyOf(ing);
    if (!isFinite(q)) return ing.amount || "";
    if (key === "물" || ing.water) return pretty(q) + "ml";
    if (u === "ml") {
      const tbsp = q / 15;
      const spoon = tbsp >= 1 ? pretty(tbsp) + "큰술" : pretty(q / 5) + "작은술";
      return pretty(q) + "ml (" + spoon + ")";
    }
    if (u === "g" && TBSP_G[key]) {
      const tbsp = q / TBSP_G[key];
      const spoon = tbsp >= 1 ? pretty(tbsp) + "큰술" : pretty(tbsp * 3) + "작은술";
      return pretty(q) + "g (" + spoon + ")";
    }
    return pretty(q) + u;
  }
  function ensureQty(ing) {
    if (ing.qty != null && isFinite(Number(ing.qty))) { ing.qty = Number(ing.qty); return; }
    const m = String(ing.amount || "").match(/(\d+(?:[./]\d+)?)\s*(ml|g|kg|개|대|큰술|작은술|모|공기|봉)/);
    if (!m) return;
    let q = m[1].includes("/") ? m[1].split("/").reduce((a, b) => Number(a) / Number(b)) : Number(m[1]);
    let u = m[2];
    if (u === "kg") { q *= 1000; u = "g"; }
    ing.qty = q;
    ing.unit = u;
  }
  function findAll(recipe, names) {
    const set = new Set(names.map(norm));
    return (recipe.ingredients || []).filter(ing => set.has(norm(keyOf(ing))) || set.has(norm(ing.name)));
  }
  function pushChange(changes, ing, before, why) {
    const after = formatAmt(ing);
    if (before === after) return;
    changes.push({ name: ing.name, before, after, why });
  }
  function scale(ing, factor, changes, why) {
    ensureQty(ing);
    if (ing.qty == null) return;
    const before = formatAmt(ing);
    ing.qty = roundQty(Math.max(0, ing.qty * factor));
    ing.amount = formatAmt(ing);
    pushChange(changes, ing, before, why);
  }
  function patchSteps(recipe) {
    (recipe.steps || []).forEach(s => {
      ["text", "action", "cue"].forEach(k => {
        if (!s[k]) return;
        (recipe.ingredients || []).forEach(ing => {
          if (ing.unit !== "ml" || ing.qty == null) return;
          const tbsp = pretty(ing.qty / 15);
          const phrase = ing.name + " " + tbsp + "큰술(" + pretty(ing.qty) + "ml)";
          const re = new RegExp(ing.name + "\\s*\\d+(?:\\.\\d+)?\\s*큰술\\s*(?:\\(\\s*\\d+(?:\\.\\d+)?\\s*ml\\))?", "g");
          s[k] = s[k].replace(re, phrase);
        });
      });
    });
  }
  function addIng(recipe, ing, changes, why) {
    if (isDairy(ing.name) || isDairy(ing.key)) return;
    ensureQty(ing);
    ing.amount = formatAmt(ing);
    recipe.ingredients.push(ing);
    changes.push({ name: ing.name, before: "없음", after: ing.amount, why });
  }
  function rename(recipe, ing, key, name, changes, why) {
    if (isDairy(name)) return;
    const before = ing.name + " " + formatAmt(ing);
    const old = ing.name;
    ing.key = key;
    ing.name = name;
    ing.amount = formatAmt(ing);
    (recipe.steps || []).forEach(s => {
      ["text", "action", "cue"].forEach(k => { if (s[k]) s[k] = s[k].split(old).join(name); });
    });
    changes.push({ name, before, after: name + " " + ing.amount, why });
  }
  function fridgeHas(names, have) {
    const set = new Set((have || []).map(norm));
    return names.some(n => set.has(norm(n)));
  }
  function applyNutrition(before, after) {
    const serves = after.serves || numOf(after.servings) || 1;
    let dk = 0;
    let dp = 0;
    const oldMap = new Map((before.ingredients || []).map(i => [keyOf(i) + "|" + i.name, i]));
    (after.ingredients || []).forEach(ing => {
      const prev = oldMap.get(keyOf(ing) + "|" + ing.name);
      const a = energy(ing);
      const b = prev ? energy(prev) : [0, 0];
      dk += a[0] - b[0];
      dp += a[1] - b[1];
    });
    (before.ingredients || []).forEach(ing => {
      if (!(after.ingredients || []).some(x => keyOf(x) === keyOf(ing) && x.name === ing.name)) {
        const b = energy(ing);
        dk -= b[0];
        dp -= b[1];
      }
    });
    const kcal = Math.max(10, Math.round((numOf(before.kcal) + dk / serves) / 10) * 10);
    const protein = Math.max(0, Math.round(numOf(before.protein) + dp / serves));
    after.kcal = "약 " + kcal + "kcal";
    after.protein = "약 " + protein + "g";
  }

  function apply(recipe, reasons, note, fridgeNames) {
    const next = clone(recipe);
    (next.ingredients || []).forEach(ensureQty);
    const before = clone(next);
    const changes = [];
    const set = new Set(reasons || []);
    const text = String(note || "");
    if (/짜/.test(text)) set.add("salty");
    if (/달/.test(text)) set.add("sweet");
    if (/매/.test(text) || /맵/.test(text)) set.add("spicy");
    if (/싱/.test(text)) set.add("bland");
    if (/기름/.test(text)) set.add("greasy");
    if (/단백/.test(text)) set.add("protein");
    if (/칼로리|살빼|가볍/.test(text)) set.add("light");
    if (/간단|쉽게/.test(text)) set.add("simple");
    if (/없/.test(text)) set.add("missing");
    const why = REASONS.filter(([id]) => set.has(id)).map(([, label]) => label).join(" · ") || "메모";

    if (set.has("salty")) {
      findAll(next, ["간장", "소금", "굴소스", "액젓", "된장"]).forEach(ing => scale(ing, 0.72, changes, why));
      const water = findAll(next, ["물"])[0];
      if (water) {
        ensureQty(water);
        const prev = water.qty == null ? (water.amount || "물") : formatAmt(water);
        water.qty = roundQty((Number(water.qty) || 0) + 80);
        water.unit = "ml";
        water.amount = formatAmt(water);
        pushChange(changes, water, prev, why);
      } else {
        addIng(next, { key: "물", name: "물", qty: 80, unit: "ml", water: true, amount: "80ml" }, changes, why);
      }
      const onion = findAll(next, ["양파"])[0];
      if (onion && onion.qty != null) {
        const prev = formatAmt(onion);
        onion.qty = roundQty(onion.qty + (onion.unit === "개" ? 0.2 : 40));
        onion.amount = formatAmt(onion);
        pushChange(changes, onion, prev, why);
      } else if (!onion) {
        addIng(next, { key: "양파", name: "양파", qty: 0.25, unit: "개", main: true }, changes, why);
      }
    }
    if (set.has("sweet")) {
      findAll(next, ["올리고당", "물엿", "매실청", "꿀"]).forEach(ing => scale(ing, 0.5, changes, why));
      findAll(next, ["설탕"]).forEach(ing => {
        ensureQty(ing);
        const g = ing.unit === "g" ? ing.qty : (ing.unit === "큰술" ? ing.qty * 12 : ing.qty);
        const beforeAmt = formatAmt(ing);
        const stevia = roundQty(Math.max(0.5, g / 12));
        ing.key = "스테비아";
        ing.name = "스테비아";
        ing.qty = stevia;
        ing.unit = "g";
        ing.amount = formatAmt(ing);
        changes.push({ name: "스테비아", before: "설탕 " + beforeAmt, after: ing.amount, why });
        (next.steps || []).forEach(s => ["text", "action", "cue"].forEach(k => { if (s[k]) s[k] = s[k].split("설탕").join("스테비아"); }));
      });
    }
    if (set.has("spicy")) {
      findAll(next, ["고춧가루", "청양고추", "고추장", "두반장"]).forEach(ing => scale(ing, 0.5, changes, why));
    }
    if (set.has("bland")) {
      const saltyOnes = findAll(next, ["간장", "소금"]);
      if (!saltyOnes.length) addIng(next, { key: "소금", name: "소금", qty: 2, unit: "g" }, changes, why);
      saltyOnes.forEach(ing => scale(ing, 1.25, changes, why));
    }
    if (set.has("greasy")) {
      findAll(next, ["식용유", "참기름", "들기름"]).forEach(ing => scale(ing, 0.5, changes, why));
      findAll(next, ["삼겹살"]).forEach(ing => rename(next, ing, "돼지 앞다리살", "돼지 앞다리살", changes, why));
    }
    if (set.has("protein")) {
      const chicken = findAll(next, ["닭가슴살"])[0];
      const egg = findAll(next, ["계란"])[0];
      if (chicken && chicken.qty != null && chicken.unit === "g") {
        const prev = formatAmt(chicken);
        chicken.qty = roundQty(chicken.qty + 80);
        chicken.amount = formatAmt(chicken);
        pushChange(changes, chicken, prev, why);
      } else if (egg && egg.unit === "개") {
        const prev = formatAmt(egg);
        egg.qty = roundQty(egg.qty + 2);
        egg.amount = formatAmt(egg);
        pushChange(changes, egg, prev, why);
      } else {
        addIng(next, { key: "계란", name: "계란", qty: 2, unit: "개", main: true }, changes, why);
      }
    }
    if (set.has("light")) {
      findAll(next, ["식용유", "참기름", "들기름", "설탕", "올리고당"]).forEach(ing => {
        if (ing.name === "스테비아") return;
        scale(ing, 0.5, changes, why);
      });
      findAll(next, ["밥", "현미밥"]).forEach(ing => scale(ing, 0.5, changes, why));
      next.riceNote = "밥은 반 공기(105g)만 드세요. 공기밥 210g은 약 305kcal, 단백질 약 6g이 더해집니다. 추정치.";
      changes.push({ name: "밥", before: "공기밥", after: "반 공기 안내", why });
    }
    if (set.has("simple") && (next.steps || []).length > 4) {
      const head = next.steps.slice(0, 3);
      const tail = next.steps.slice(3);
      const mins = tail.reduce((sum, s) => sum + (numOf(s.time) || 0), 0);
      head.push({
        heat: tail[tail.length - 1].heat || "중불",
        time: (mins || numOf(tail[0].time) || 5) + "분",
        action: "남은 재료를 한 번에 넣고 이어서 익혀요.",
        cue: tail.map(s => s.cue).filter(Boolean).slice(0, 2).join(" "),
        text: "남은 재료를 한 번에 넣고 이어서 익혀요. " + tail.map(s => s.action || s.text).join(" ")
      });
      changes.push({ name: "순서", before: next.steps.length + "단계", after: "4단계", why });
      next.steps = head;
      const t = numOf(next.time);
      if (t) next.time = "약 " + Math.max(8, t - 5) + "분";
    }
    if (set.has("missing")) {
      let n = 0;
      (next.ingredients || []).slice().forEach(ing => {
        if (ing.water || ing.optional) return;
        const names = [ing.name, ing.key].filter(Boolean);
        if (fridgeHas(names, fridgeNames)) return;
        const rule = SUBS.find(row => norm(row.from) === norm(ing.key) || norm(row.from) === norm(ing.name));
        if (!rule) return;
        const alt = rule.alts.find(name => fridgeHas([name], fridgeNames) && !isDairy(name));
        if (!alt) return;
        rename(next, ing, alt, alt, changes, why);
        n++;
      });
      if (!n) changes.push({ name: "재료", before: "없는 재료", after: "냉장고에 대신 넣을 재료가 없어요", why });
    }
    if (set.has("other")) {
      const gen = (Number(next.adaptGen) || 0) % 3;
      if (gen === 0) {
        const soy = findAll(next, ["간장"])[0];
        if (soy) scale(soy, 0.8, changes, why);
        if (!findAll(next, ["고추장"]).length) addIng(next, { key: "고추장", name: "고추장", qty: 18, unit: "g" }, changes, why);
      } else if (gen === 1) {
        findAll(next, ["고추장"]).forEach(ing => scale(ing, 0.7, changes, why));
        if (!findAll(next, ["간장"]).length) addIng(next, { key: "간장", name: "간장", qty: 15, unit: "ml" }, changes, why);
        else findAll(next, ["간장"]).forEach(ing => scale(ing, 1.15, changes, why));
      } else {
        findAll(next, ["설탕", "올리고당"]).forEach(ing => { if (ing.name !== "스테비아") scale(ing, 0.7, changes, why); });
        if (!findAll(next, ["굴소스"]).length) addIng(next, { key: "굴소스", name: "굴소스", qty: 15, unit: "ml" }, changes, why);
      }
      next.adaptGen = (Number(next.adaptGen) || 0) + 1;
    }
    patchSteps(next);
    applyNutrition(before, next);
    next.adapted = true;
    return { recipe: next, changes };
  }

  root.AdaptKit = { REASONS, apply, formatAmt, pretty };
})(typeof globalThis !== "undefined" ? globalThis : this);
