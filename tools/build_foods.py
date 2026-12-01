"""foods.js 생성기. 모든 영양값은 원자료(공공DB)에서 읽어 100g(또는 100ml)당 값으로 저장해요.
사용: python3 tools/build_foods.py  (원자료 위치: 환경변수 FOODDATA, 받는 곳은 README '음식 데이터 출처' 참고)
출처 코드
  RDA  = 농촌진흥청 국가표준식품성분표 10개정판 (data.go.kr 15137343). 원출처(농진청/수산과학원/USDA/JAPAN 등)도 함께 기록
  MFDS = 식품의약품안전처 통합식품영양성분정보(음식) (data.go.kr 15100070)
  PROD = 식품의약품안전처 통합식품영양성분정보(가공식품) (data.go.kr 15100066) — 시판 제품 여러 개의 중앙값
  USDA = USDA FoodData Central, SR Legacy (2018-04)
"""
import csv, json, re, statistics, sys, os
sys.path.insert(0, os.path.dirname(__file__))
import fooddb
R = fooddb.load_rda(); M = fooddb.load_mfds(); U = fooddb.load_usda()
PROD = []
for r in csv.DictReader(open(f'{fooddb.D}/mfds_processed.csv', encoding='utf-8-sig')):
    if r['영양성분함량기준량'] in ('100g', '100ml'):
        PROD.append((r['식품명'], fooddb._n(r['에너지(kcal)']), fooddb._n(r['단백질(g)']), fooddb._n(r['탄수화물(g)']), fooddb._n(r['지방(g)']), r['식품중량'], r.get('1회 섭취참고량') or '', r.get('식품소분류명') or '', r.get('식품대분류명') or '', r.get('제조사명') or ''))

def Rr(name): return ('R', name)
def Uu(fid): return ('U', str(fid))
def Dd(name, kind=None): return ('D', name, kind)
def Pp(pat, excl=None, kmin=None, kmax=None, nmin=3):
    opts = {}
    if kmin is not None: opts['kmin'] = kmin
    if kmax is not None: opts['kmax'] = kmax
    if nmin != 3: opts['nmin'] = nmin
    return ('P', pat, excl, opts) if opts else ('P', pat, excl)

ORIGIN = {'농진청': '농진청 분석', '수': '국립수산과학원', 'USDA': 'USDA 인용', 'JAPAN': '일본식품성분표 인용', '식약': '식약처', '국': '국립보건원', '축산연': '축산과학원', '대푯값': '대푯값'}
DPRI = ['외식(분석함량)', '외식(재료량 기반 산출함량)', '가정식(분석 함량)', '산업체급식(재료량 기반 산출 함량)']

def resolve(ref):
    kind = ref[0]
    if kind == 'R':
        f = R.get(ref[1]); assert f, ('RDA 없음', ref[1])
        o = f['origin']; m = re.match(r"([^(']+)\('?(\d+)\)", o)
        od = (ORIGIN.get(m.group(1), m.group(1)) + " '" + m.group(2)) if m else o
        return dict(k=f['kcal'], p=f['p'], c=f['c'], f=f['f'], src='농진청', srcName=f['name'], srcNote=f'국가표준식품성분표 10개정판 ({od})', unit='g')
    if kind == 'U':
        f = U[ref[1]]
        return dict(k=f['kcal'], p=f['p'], c=f['c'], f=f['f'], src='USDA', srcName=f['name'], srcNote=f'USDA FoodData Central SR Legacy #{ref[1]}', unit='g')
    if kind == 'D':
        name, want = ref[1], ref[2]
        c = [f for f in M if f['name'] == name and f['kind'] in DPRI and (want is None or f['kind'].startswith(want))]
        assert c, ('MFDS 없음', name)
        c.sort(key=lambda f: DPRI.index(f['kind']))
        f = c[0]
        # 1인분 중량: 같은 이름의 행들 중 기준량(100)과 다른 '식품중량' 값들의 중앙값
        ws = []
        for g in [f] + [x for x in M if x['name'] == name and x['kind'] in DPRI]:
            m = re.match(r'([\d.]+)', g['weight'] or '')
            if m and float(m.group(1)) not in (0.0, 100.0): ws.append(float(m.group(1)))
        serve = round(statistics.median(ws)) if ws else None
        unit = 'ml' if f['basis'].endswith('ml') else 'g'
        return dict(k=f['kcal'], p=f['p'], c=f['c'], f=f['f'], src='식약처', srcName=f"{f['name']} ({f['kind']})", srcNote=f"식약처 식품영양성분DB 음식 {f['code']}", unit=unit, serveG=serve)
    if kind == 'P':
        pat, excl = re.compile(ref[1]), re.compile(ref[2]) if ref[2] else None
        opts = ref[3] if len(ref) > 3 and isinstance(ref[3], dict) else {}
        rows = [r for r in PROD if pat.search(r[0]) and not (excl and excl.search(r[0])) and r[1] > 0]
        if opts.get('kmin') is not None: rows = [r for r in rows if r[1] >= opts['kmin']]
        if opts.get('kmax') is not None: rows = [r for r in rows if r[1] <= opts['kmax']]
        nmin = opts.get('nmin', 3)
        assert len(rows) >= nmin, ('제품 부족', ref[1], len(rows), opts)
        med = lambda i: statistics.median(r[i] for r in rows)
        if len(rows) == 1:
            return dict(k=rows[0][1], p=rows[0][2], c=rows[0][3], f=rows[0][4], src='식약처 제품', srcName=rows[0][0], srcNote=f'식약처 통합식품영양성분DB(가공식품) 「{rows[0][0]}」 100g당 값', unit='g')
        return dict(k=med(1), p=med(2), c=med(3), f=med(4), src='식약처 제품', srcName=f'시판 제품 {len(rows)}개 중앙값', srcNote=f'식약처 통합식품영양성분DB(가공식품) 제품 {len(rows)}개의 100g당 중앙값', unit='g')
    raise ValueError(ref)

def enrich_por(por):
    """1개·1잔·1인분 등 앞에 0.5/1.5/2 배수를 덧붙여요."""
    if not por: return por
    out = [list(p) for p in por]
    head = re.match(r'^(1인분|1개|1잔|1조각|1봉|1공기|1캔|1접시|1줄|1팩|1장|1컵|1병)', out[0][0].replace('≈','').strip())
    if not head: return out
    unit = head.group(1)[1:]  # 인분/개/잔...
    g0 = out[0][1]
    approx = '≈' in out[0][0]
    have = {re.sub(r'[≈()].*$','',p[0]).strip() for p in out}
    extra = []
    for mul, lab in ((0.5, '0.5'+unit), (1.5, '1.5'+unit), (2, '2'+unit)):
        if lab in have: continue
        g = g0 * mul
        g = int(g) if abs(g - round(g)) < 1e-9 else round(g, 1)
        extra.append([lab + ('≈' if approx else ''), g])
    # keep the 1x first (default), then 0.5 / 1.5 / 2
    return out[:1] + extra + out[1:]

C = {}
ERR = []
def F(name, cat, ref, portions=(), state='', note='', est=False, aka=''):
    try: v = resolve(ref)
    except AssertionError as e:
        ERR.append(e.args[0]); return
    por = [list(p) for p in portions]
    if v.get('serveG') and not any(p[0].startswith('1인분') for p in por):
        por.insert(0, [f"1인분({v['serveG']:g}{v['unit']})", v['serveG']])
    por = enrich_por(por)
    assert name not in C, ('중복', name)
    C[name] = dict(id='v2:' + name, name=name, cat=cat, k=round(v['k'], 1), p=round(v['p'], 2), c=round(v['c'], 2), f=round(v['f'], 2), unit=v['unit'],
                   src=v['src'], srcName=v['srcName'], srcNote=v['srcNote'], state=state, est=est or v['src'] == '식약처',
                   note=note, por=por, aka=aka)

DISH_CATS = {'국·찌개', '한식 요리', '분식', '외식·패스트푸드'}
exec(open(os.path.join(os.path.dirname(__file__), 'food_spec.py'), encoding='utf-8').read())
exec(open(os.path.join(os.path.dirname(__file__), 'food_spec_expand.py'), encoding='utf-8').read())
exec(open(os.path.join(os.path.dirname(__file__), 'food_spec_snacks.py'), encoding='utf-8').read())
exec(open(os.path.join(os.path.dirname(__file__), 'food_spec_dishes.py'), encoding='utf-8').read())

# 생채소·생과일·견과·양념과 '생것' 단일 원재료는 기본 목록이 아니라 '재료' 탭으로 모아요.
# 김치·깍두기 같은 완제품 반찬은 재료가 아니라 반찬으로 남겨 둬요.
_SIDE = re.compile(r'김치|깍두기|단무지|피클|장아찌|젓갈')
_RAW_CAT = {'닭·오리', '고기', '생선·해산물', '계란', '밥·곡류', '건어물·해조류', '콩·두부'}
for _f in C.values():
    if _f['cat'] == '채소' and _SIDE.search(_f['name']):
        _f['cat'] = '반찬'
        continue
    if _f['cat'] in {'채소', '과일', '견과·씨앗', '기름·양념'}:
        _f['ing'] = True
        _f['cat'] = '재료'
        continue
    st = _f.get('state') or ''
    if _f['cat'] in _RAW_CAT and ('생것' in st or '생것' in _f['name'] or '흰자' in _f['name'] or '노른자' in _f['name']):
        _f['ing'] = True
        _f['cat'] = '재료'

if ERR:
    for e in ERR:
        print('ERR', e)
        if e[0] == 'RDA 없음':
            ks = [k for k in re.split(r'[ ,()]+', e[1]) if k]
            sc = sorted(R, key=lambda n: -sum(k in n for k in ks))
            print('   후보:', sc[:8])
        if e[0] == 'MFDS 없음':
            print('   후보:', sorted({f['name'] for f in M if f['name'].startswith(e[1].split('_')[0]) and f['kind'] in DPRI})[:12])
    sys.exit(1)
out = list(C.values())
ORDER = ['디저트·빵', '과자·스낵', '카페·음료',
         '국·찌개', '한식 요리', '반찬', '분식', '중식', '일식', '양식',
         '외식·패스트푸드', '편의점·가공', '간식',
         '계란', '닭·오리', '고기', '생선·해산물', '콩·두부', '밥·곡류', '빵·떡·면',
         '건어물·해조류', '유제품', '음료', '주류', '보충제', '재료']
assert {f['cat'] for f in out} <= set(ORDER), {f['cat'] for f in out} - set(ORDER)
cats = [c for c in ORDER if any(f['cat'] == c for f in out)]
js = ('/* 자동 생성 파일 — tools/build_foods.py 로 만들어요. 직접 고치지 마세요.\n'
      '   값은 100g(음료는 100ml)당. src: 농진청=국가표준식품성분표 10개정판, 식약처=식품영양성분DB(음식), 식약처 제품=가공식품DB 제품 중앙값, USDA=FoodData Central SR Legacy */\n'
      f'window.FOOD_CATS = {json.dumps(cats, ensure_ascii=False)};\n'
      f'window.FOODS = {json.dumps(out, ensure_ascii=False, separators=(",", ":"))};\n')
open(os.path.join(os.path.dirname(__file__), '..', 'foods.js'), 'w', encoding='utf-8').write(js)
print(len(out), 'foods,', len(cats), 'cats')
from collections import Counter
print(Counter(f['src'] for f in out))
