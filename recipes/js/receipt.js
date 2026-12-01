/* 영수증·주문 캡처에서 식재료만 고릅니다. 글자 인식은 이 폰 안에서만 하고, 사진은 나가지 않습니다. */
(function (root) {
  const CDN = "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js";
  const WORKER = "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/worker.min.js";
  const CORE = "https://cdn.jsdelivr.net/npm/tesseract.js-core@5.1.1";
  const LANG = "https://tessdata.projectnaptha.com/4.0.0_fast";

  const ALIASES = {
    "밥": ["햇반", "즉석밥", "흰쌀밥", "쌀밥", "공기밥", "백미", "밥"],
    "현미밥": ["현미밥", "즉석현미밥"],
    "현미": ["현미", "현미쌀"],
    "삼겹살": ["삼겹살", "삼겹", "돼지삼겹살", "삼겹살구이"],
    "닭가슴살": ["닭가슴살", "닭가슴"],
    "닭다리살": ["닭다리살", "닭다리", "봉육"],
    "닭안심": ["닭안심"],
    "돼지 앞다리살": ["앞다리살", "돼지앞다리", "제육용"],
    "돼지 다짐육": ["돼지다짐", "다진돼지고기", "다진돼지"],
    "돼지 안심": ["돼지고기안심", "돼지안심"],
    "소고기": ["소고기", "한우", "쇠고기", "불고기감", "국거리"],
    "다진 소고기": ["다진소고기", "소고기다짐"],
    "계란": ["계란", "달걀", "특란", "왕란", "유정란", "계란판"],
    "대파": ["대파", "쪽파", "실파", "파"],
    "김치": ["김치", "배추김치", "포기김치", "맛김치"],
    "양파": ["양파"],
    "감자": ["감자"],
    "고구마": ["고구마"],
    "당근": ["당근", "홍당무"],
    "두부": ["두부", "부침두부", "찌개두부", "연두부", "순두부"],
    "순두부": ["순두부"],
    "배추": ["배추", "알배기"],
    "무": ["무", "무우", "열무"],
    "오이": ["오이"],
    "애호박": ["애호박", "호박"],
    "양배추": ["양배추"],
    "시금치": ["시금치"],
    "콩나물": ["콩나물"],
    "숙주": ["숙주", "숙주나물"],
    "브로콜리": ["브로콜리"],
    "파프리카": ["파프리카", "피망"],
    "청양고추": ["청양고추", "청양"],
    "표고버섯": ["표고", "표고버섯", "생표고"],
    "팽이버섯": ["팽이", "팽이버섯"],
    "버섯": ["양송이", "느타리", "새송이"],
    "마늘": ["통마늘", "마늘"],
    "다진 마늘": ["다진마늘", "마늘다진"],
    "생강": ["생강"],
    "토마토": ["토마토", "방울토마토"],
    "단무지": ["단무지"],
    "어묵": ["어묵", "오뎅"],
    "햄": ["햄", "스팸", "런천미트"],
    "소시지": ["소시지", "비엔나", "프랑크"],
    "참치캔": ["참치캔", "참치", "살코기참치", "동원참치"],
    "고등어": ["고등어", "고등어캔"],
    "갈치": ["갈치"],
    "오징어": ["오징어", "오징어채"],
    "새우": ["새우", "냉동새우", "칵테일새우"],
    "동태": ["동태", "동태포", "명태", "코다리"],
    "김": ["김", "김밥김", "도시락김", "재래김"],
    "라면": ["라면", "봉지라면", "신라면", "진라면"],
    "소면": ["소면", "소면사리"],
    "당면": ["당면"],
    "우동면": ["우동", "우동사리"],
    "떡볶이떡": ["떡볶이떡", "밀떡", "쌀떡"],
    "만두": ["만두", "군만두", "김치만두", "고기만두"],
    "식빵": ["식빵"],
    "우유": ["우유", "흰우유", "저지방우유"],
    "치즈": ["치즈", "슬라이스치즈", "모짜렐라", "체다치즈"],
    "버터": ["버터"],
    "요거트": ["요거트", "요구르트", "플레인요거트"],
    "사과": ["사과"],
    "바나나": ["바나나"],
    "귤": ["귤", "감귤", "밀감"],
    "딸기": ["딸기"],
    "포도": ["포도"],
    "레몬": ["레몬"],
    "상추": ["상추"],
    "깻잎": ["깻잎"],
    "부추": ["부추"],
    "콩": ["대두", "메주콩", "검은콩"],
    "쌀": ["쌀", "백미쌀"],
    "멸치": ["멸치", "잔멸치", "국멸치"],
    "미역": ["미역", "마른미역", "건미역"],
    "다시마": ["다시마"],
    "간장": ["간장", "진간장", "양조간장", "국간장"],
    "된장": ["된장", "재래된장"],
    "고추장": ["고추장"],
    "쌈장": ["쌈장"],
    "고춧가루": ["고춧가루", "고추가루"],
    "설탕": ["설탕", "백설탕", "하얀설탕"],
    "소금": ["소금", "꽃소금", "천일염", "구운소금"],
    "후추": ["후추", "후춧가루", "검은후추"],
    "참기름": ["참기름"],
    "들기름": ["들기름"],
    "식용유": ["식용유", "포도씨유", "카놀라유", "올리브유", "콩기름"],
    "식초": ["식초", "양조식초", "사과식초"],
    "맛술": ["맛술", "미림"],
    "올리고당": ["올리고당"],
    "굴소스": ["굴소스"],
    "케찹": ["케찹", "케첩", "토마토케첩"],
    "춘장": ["춘장", "짜장가루"],
    "카레가루": ["카레", "카레가루"],
    "통깨": ["통깨", "참깨", "깨"],
    "밀가루": ["밀가루"],
    "부침가루": ["부침가루"],
    "전분": ["전분", "감자전분", "옥수수전분"],
    "빵가루": ["빵가루"],
    "액젓": ["액젓", "멸치액젓", "까나리액젓"]
  };

  const BASE = ["가지", "감자전분", "건고추", "계란 흰자", "단호박", "떡", "땅콩", "목이버섯", "북어채", "스파게티면", "중화면", "칼국수", "오트밀", "연겨자", "칠리소스", "돈까스 소스", "두반장", "냉동 군만두", "황태", "멸치볶음", "잔멸치"];
  BASE.forEach(name => { if (!ALIASES[name]) ALIASES[name] = [name.replace(/\s+/g, "")]; });

  const FOODS = Object.keys(ALIASES).map(name => ({
    name,
    aliases: ALIASES[name].map(s => s.replace(/\s+/g, ""))
  }));

  const BRANDS = ["CJ", "하림", "한돈", "풀무원", "동원", "오뚜기", "청정원", "백설", "곰곰", "해표", "샘표", "사조", "목우촌", "마니커", "농심", "대상", "종가집", "비비고", "노브랜드", "올가", "피코크", "올바른"];
  const NONFOOD = ["휴지", "두루마리", "키친타월", "주방세제", "세제", "섬유유연제", "락스", "샴푸", "린스", "바디워시", "비누", "칫솔", "치약", "비닐백", "비닐봉투", "쓰레기봉투", "종량제", "행주", "수세미", "고무장갑", "쿠킹호일", "알루미늄호일", "위생백", "건전지", "양초", "방향제", "탈취", "물티슈", "기저귀", "생리대", "면봉", "화장솜", "세정제", "표백제", "치실", "면도", "화장지", "랩", "호일", "봉투"];
  const META = /합계|총액|총계|부가세|부가가치|과세|면세|승인|신용카드|체크카드|현금|거스름|사업자|전화|주소|영수증|매출|포인트|적립|쿠폰|배송비|배달비|주문번호|결제금액|결제|방문해|회원|할인금액|원\s*$|이마트|홈플러스|롯데마트|하나로|농협|쿠팡|로켓프레시|마켓컬리|컬리|네이버|스마트스토어|GS25|세븐일레븐|노브랜드/;

  function norm(s) {
    return String(s || "").toLowerCase().replace(/\s+/g, "").replace(/[()[\].,]/g, "");
  }
  function levenshtein(a, b) {
    if (Math.abs(a.length - b.length) > 2) return 9;
    const prev = new Array(a.length + 1);
    const cur = new Array(a.length + 1);
    for (let j = 0; j <= a.length; j++) prev[j] = j;
    for (let i = 1; i <= b.length; i++) {
      cur[0] = i;
      for (let j = 1; j <= a.length; j++) {
        const cost = b[i - 1] === a[j - 1] ? 0 : 1;
        cur[j] = Math.min(cur[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
      }
      for (let j = 0; j <= a.length; j++) prev[j] = cur[j];
    }
    return prev[a.length];
  }
  function matchFood(text) {
    const n = norm(text).replace(/[^가-힣a-z]/g, "");
    if (n.length < 1) return null;
    let best = null;
    let bestScore = 0;
    FOODS.forEach(food => {
      food.aliases.forEach(alias => {
        const a = norm(alias);
        if (a.length < 1) return;
        let score = 0;
        if (n === a) score = 100 + a.length;
        else if (a.length >= 2 && (n.includes(a) || (a.includes(n) && n.length >= 2))) score = 50 + a.length;
        else if (a.length >= 2 && n.length >= 2) {
          const d = levenshtein(n, a);
          const limit = a.length <= 3 ? 1 : 2;
          if (d <= limit) score = 30 + a.length - d * 5;
        }
        if (score > bestScore) { best = food; bestScore = score; }
      });
    });
    return bestScore >= 30 ? best : null;
  }
  function isNonFood(line) {
    const n = norm(line);
    return NONFOOD.some(word => n.includes(norm(word)));
  }
  function isMeta(line) {
    if (META.test(line) && !matchFood(line)) return true;
    if (/\d{4}[.\-/]\d{1,2}[.\-/]\d{1,2}/.test(line) && !matchFood(line)) return true;
    if (/^\d[\d\-\s]{7,}$/.test(line)) return true;
    if (/^[\d,.\s원]+$/.test(line)) return true;
    return false;
  }
  function canonUnit(unit, foodName) {
    const u = String(unit || "").toLowerCase();
    if (u === "kg") return { unit: "g", mul: 1000 };
    if (u === "l") return { unit: "ml", mul: 1000 };
    if (u === "봉지") return { unit: "봉", mul: 1 };
    if ((u === "구" || u === "입") && /계란|달걀/.test(foodName)) return { unit: "개", mul: 1 };
    if (u === "g" || u === "ml") return { unit: u, mul: 1 };
    return { unit: unit, mul: 1 };
  }
  function defaultUnit(name) {
    if (name === "김" || name === "라면" || name === "만두") return "봉";
    if (name === "두부" || name === "순두부") return "모";
    if (name === "대파") return "단";
    if (/계란|양파|감자|고구마|사과|귤|레몬/.test(name)) return "개";
    if (/고기|삼겹|닭|김치|배추|무|고기|쌀|설탕|고춧|밀가루|소금/.test(name)) return "g";
    if (/간장|기름|식용유|식초|우유|굴소스/.test(name)) return "ml";
    return "개";
  }
  function tidyOcr(s) {
    return String(s || "")
      .replace(/(\d{2,4})8(?=\s*(?:[x×]|\d{1,3},\d{3}))/g, "$1g")
      .replace(/(\d+(?:[.,]\d+)?)\s+8\s*$/g, "$1 g")
      .replace(/(\d+(?:[.,]\d+)?)8\s*$/g, "$1g")
      .replace(/(\d+(?:[.,]\d+)?)\s*mi\s*$/i, "$1 ml")
      .replace(/(\d+(?:[.,]\d+)?)\s*[!|]\s*$/g, "$1ml")
      .replace(/(\d+)\s*7[}\])]\s*$/g, "$1개");
  }
  function parseLine(raw) {
    const text = tidyOcr(raw).replace(/\s+/g, " ").trim();
    if (!text || text.length < 2) return null;
    if (isNonFood(text)) return { type: "ignore", text, reason: "식품 아님" };
    if (isMeta(text)) return { type: "ignore", text, reason: "결제·가게 정보" };
    let rest = text;
    let mult = 1;
    const multMatch = rest.match(/(?:수량\s*[:：]?\s*|[x×X*]\s*)(\d{1,2})(?!\d)/);
    if (multMatch) {
      mult = Number(multMatch[1]);
      rest = rest.replace(multMatch[0], " ");
    }
    let qty = null;
    let unit = "";
    const qtyMatch = rest.match(/(\d+(?:[.,]\d+)?)\s*(kg|KG|g|G|ml|ML|l|L|개|구|입|봉|봉지|단|팩|마리|모|캔|줌|쪽|포기|송이|장|통|공기)/);
    if (qtyMatch) {
      qty = parseFloat(qtyMatch[1].replace(",", "."));
      unit = qtyMatch[2];
      rest = rest.replace(qtyMatch[0], " ");
    }
    BRANDS.forEach(brand => { rest = rest.replace(new RegExp(brand, "gi"), " "); });
    rest = rest.replace(/\d{1,3}(?:,\d{3})+/g, " ").replace(/\s+/g, " ").trim();
    const food = matchFood(rest) || matchFood(text);
    if (!food) {
      if (/[가-힣]/.test(text)) return { type: "ignore", text, reason: "식재료로 안 보임" };
      return { type: "ignore", text, reason: "식재료 아님" };
    }
    if (qty == null) qty = mult > 1 ? mult : 1;
    else qty = Math.round(qty * mult * 100) / 100;
    const mapped = canonUnit(unit || defaultUnit(food.name), food.name);
    qty = Math.round(qty * mapped.mul * 100) / 100;
    if (!unit) unit = mapped.unit;
    else unit = mapped.unit;
    return { type: "food", name: food.name, qty, unit, raw: text };
  }
  function parseText(text) {
    const foods = [];
    const ignored = [];
    String(text || "").split(/\n+/).forEach(line => {
      const row = parseLine(line);
      if (!row) return;
      if (row.type === "food") foods.push(row);
      else ignored.push(row);
    });
    const merged = [];
    foods.forEach(row => {
      const found = merged.find(item => item.name === row.name && item.unit === row.unit);
      if (found) found.qty = Math.round((found.qty + row.qty) * 100) / 100;
      else merged.push({ name: row.name, qty: row.qty, unit: row.unit, raw: row.raw });
    });
    return { foods: merged, ignored };
  }

  function loadImage(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("image")); };
      img.src = url;
    });
  }
  function preprocess(img) {
    const maxW = 1600;
    const scale = Math.min(2, maxW / img.width);
    const w = Math.max(1, Math.round(img.width * scale));
    const h = Math.max(1, Math.round(img.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    const image = ctx.getImageData(0, 0, w, h);
    const d = image.data;
    for (let i = 0; i < d.length; i += 4) {
      let y = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      y = (y - 128) * 1.7 + 128;
      y = y < 140 ? Math.max(0, y - 30) : Math.min(255, y + 25);
      d[i] = d[i + 1] = d[i + 2] = y;
    }
    ctx.putImageData(image, 0, 0);
    return canvas;
  }
  async function warm(url) {
    if (!("caches" in root)) return;
    const cache = await caches.open("recipes-v6-ocr");
    const hit = await cache.match(url);
    if (hit) return;
    const res = await fetch(url, { mode: "cors" });
    if (res.ok) await cache.put(url, res.clone());
  }
  async function loadTesseract() {
    if (root.Tesseract) return root.Tesseract;
    await warm(CDN);
    await new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = CDN;
      s.async = true;
      s.onload = () => resolve();
      s.onerror = () => reject(new Error("tesseract"));
      document.head.appendChild(s);
    });
    return root.Tesseract;
  }
  async function read(file) {
    const img = await loadImage(file);
    const canvas = preprocess(img);
    const Tesseract = await loadTesseract();
    await Promise.all([warm(WORKER), warm(CORE), warm(LANG + "/kor.traineddata.gz"), warm(LANG + "/eng.traineddata.gz")]);
    const worker = await Tesseract.createWorker("kor+eng", 1, {
      workerPath: WORKER,
      corePath: CORE,
      langPath: LANG,
      workerBlobURL: true
    });
    try {
      await worker.setParameters({ tessedit_pageseg_mode: "6", preserve_interword_spaces: "1" });
      const out = await worker.recognize(canvas);
      const text = (out && out.data && out.data.text) || "";
      const parsed = parseText(text);
      const letters = text.replace(/\s/g, "");
      if (letters.length < 8 && !parsed.foods.length) return { kind: "no-text", text, foods: [], ignored: parsed.ignored };
      return { kind: "ok", text, foods: parsed.foods, ignored: parsed.ignored };
    } finally {
      await worker.terminate();
    }
  }

  root.ReceiptKit = { parseText, parseLine, read, matchFood };
})(typeof globalThis !== "undefined" ? globalThis : this);
