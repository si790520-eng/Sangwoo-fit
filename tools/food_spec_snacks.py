# 식약처 가공식품DB에서 시판 과자·스낵·초콜릿·젤리·아이스크림을 넣어요.
# 값은 제품 100g당 그대로(여러 건이면 중앙값). 분량은 식품중량·1회 섭취참고량만 사용해요.
# build_foods.py 가 exec 하므로 F, C, Pp, re, statistics 를 그대로 써요.

import csv as _csv

_SNACK_ROWS = []
for _r in _csv.DictReader(open(f'{fooddb.D}/mfds_processed.csv', encoding='utf-8-sig')):
    if _r['영양성분함량기준량'] not in ('100g', '100ml'):
        continue
    k = fooddb._n(_r['에너지(kcal)'])
    if not k or k <= 0:
        continue
    _SNACK_ROWS.append(_r)

def _g_of(text):
    if not text:
        return None
    t = text.strip()
    m = re.search(r'([\d.]+)\s*(g|ml)\b', t, re.I)
    if m:
        v = float(m.group(1))
        return v if v > 0 else None
    m = re.search(r'([\d.]+)', t)
    if m:
        v = float(m.group(1))
        return v if v > 0 else None
    return None


def _unit_and_g(rows, kind):
    """공식 식품중량·1회 섭취참고량만으로 1봉/1개/1캔/1갑 무게를 정해요."""
    packs, refs = [], []
    for r in rows:
        p, e = _g_of(r.get('식품중량') or ''), _g_of(r.get('1회 섭취참고량') or '')
        if p and p < 5000:
            packs.append(p)
        if e and e < 2000:
            refs.append(e)
    def med_in(xs, lo, hi):
        ys = [x for x in xs if lo <= x <= hi]
        return statistics.median(ys) if ys else None
    if kind == 'can':
        g = med_in(packs, 40, 200) or med_in(refs, 30, 200)
        return ('1캔', g) if g else (None, None)
    if kind == 'box':
        g = med_in(packs, 20, 90) or med_in(refs, 20, 80)
        return ('1갑', g) if g else (None, None)
    if kind == 'piece':
        g = med_in(refs, 5, 120) or med_in(packs, 8, 80)
        return ('1개', g) if g else (None, None)
    if kind == 'ice':
        g = med_in(packs, 40, 250) or med_in(refs, 40, 200)
        return ('1개', g) if g else (None, None)
    # bag / default
    g = med_in(packs, 20, 130) or med_in(packs, 20, 200) or med_in(refs, 15, 150)
    return ('1봉', g) if g else (None, None)


def _nice_name(names):
    # 띄어 쓴 이름이 있으면 그걸, 아니면 가장 짧은 이름
    spaced = [n for n in names if ' ' in n]
    pool = spaced or list(names)
    return sorted(pool, key=lambda s: (len(s), s))[0]


def _kind_for(name, default='bag'):
    n = name.replace(' ', '')
    if re.search(r'프링글스', n):
        return 'can'
    if re.search(r'빼빼로|포키', n):
        return 'box'
    if re.search(r'초코파이|몽쉘|오예스|카스타드|빅파이|후레쉬베리|하임|칸쵸|홈런볼|파이\b|젤리|하리보|가나|킷캣|킷켓|스니커즈|트윅스|자유시간|드림카카오|초콜릿|초콜렛|초코바', n):
        return 'piece'
    if default == 'ice' or re.search(r'아이스|메로나|빠삐코|월드콘|부라보|구구콘|설레임|폴라포|하겐다즈|스크류바|탱크보이|보석바|비비빅|빵빠레|더위사냥|누가바|쌍쌍바|수박바|옥동자', n):
        return 'ice'
    return default


def _add_from_rows(display, rows, cat='과자·스낵', kind=None, aka='', note='', est=False):
    if display in C or not rows:
        return False
    ks = [fooddb._n(r['에너지(kcal)']) for r in rows]
    ps = [fooddb._n(r['단백질(g)']) for r in rows]
    cs = [fooddb._n(r['탄수화물(g)']) for r in rows]
    fs = [fooddb._n(r['지방(g)']) for r in rows]
    # 직접 F/resolve를 거치지 않고 공식 행 중앙값(또는 단건 값)을 C에 넣어요.
    n = len(rows)
    if n == 1:
        k, p, c, f = ks[0], ps[0], cs[0], fs[0]
        src_name = rows[0]['식품명']
        src_note = f"식약처 통합식품영양성분DB(가공식품) 「{rows[0]['식품명']}」 100g당 값"
    else:
        k, p, c, f = statistics.median(ks), statistics.median(ps), statistics.median(cs), statistics.median(fs)
        src_name = f'시판 제품 {n}개 중앙값'
        src_note = f'식약처 통합식품영양성분DB(가공식품) 제품 {n}개의 100g당 중앙값'
    kind = kind or _kind_for(display)
    ulab, g = _unit_and_g(rows, kind)
    por = []
    if ulab and g:
        g = int(g) if abs(g - round(g)) < 1e-9 else round(g, 1)
        por = [[f'{ulab}({g:g}g)', g]]
        if kind == 'piece' and ulab == '1개':
            # 파이·초콜릿은 1봉(팩) 중량이 따로 있으면 같이
            bag, bg = _unit_and_g(rows, 'bag')
            if bag and bg and bg > g * 1.4:
                bg = int(bg) if abs(bg - round(bg)) < 1e-9 else round(bg, 1)
                por.append([f'{bag}({bg:g}g)', bg])
    por = enrich_por(por)
    basis = rows[0]['영양성분함량기준량']
    unit = 'ml' if basis.endswith('ml') else 'g'
    names = sorted({r['식품명'] for r in rows})
    aka_bits = aka + ' ' + ' '.join(names[:8])
    C[display] = dict(
        id='v2:' + display, name=display, cat=cat,
        k=round(k, 1), p=round(p, 2), c=round(c, 2), f=round(f, 2), unit=unit,
        src='식약처 제품', srcName=src_name, srcNote=src_note,
        state='시판 제품', est=est, note=note, por=por, aka=aka_bits.strip(),
    )
    return True


def _select(pat, excl=None, sub=None, dae=None, kmin=None, kmax=None):
    rx = re.compile(pat)
    ex = re.compile(excl) if excl else None
    out = []
    for r in _SNACK_ROWS:
        if not rx.search(r['식품명']):
            continue
        if ex and ex.search(r['식품명']):
            continue
        if sub and r.get('식품소분류명') not in (sub if isinstance(sub, (list, tuple)) else [sub]):
            continue
        if dae and r.get('식품대분류명') not in (dae if isinstance(dae, (list, tuple)) else [dae]):
            continue
        k = fooddb._n(r['에너지(kcal)'])
        if kmin is not None and k < kmin:
            continue
        if kmax is not None and k > kmax:
            continue
        out.append(r)
    return out


def _group_add(pat, excl=None, sub=None, dae=None, kmin=None, kmax=None, kind=None, prefix_aka='', split=True, cat='과자·스낵'):
    rows = _select(pat, excl, sub, dae, kmin, kmax)
    if not rows:
        return 0
    by = {}
    for r in rows:
        key = re.sub(r'\s+', '', r['식품명'])
        key = re.sub(r'\(?\d+[\.,]?\d*\s*(g|ml|G|ML)\)?', '', key)
        by.setdefault(key, []).append(r)
    n = 0
    if not split:
        name = _nice_name({r['식품명'] for r in rows})
        if _add_from_rows(name, rows, cat=cat, kind=kind, aka=prefix_aka):
            n += 1
        return n
    for key, rs in by.items():
        name = _nice_name({r['식품명'] for r in rs})
        if name in C:
            continue
        if _add_from_rows(name, rs, cat=cat, kind=kind or _kind_for(name, kind or 'bag'), aka=prefix_aka):
            n += 1
    return n


# 소분류 필터
_GW = '과자'
_CD = '캔디류'
_CHOC = ('초콜릿', '초콜릿가공품', '준초콜릿', '밀크초콜릿', '화이트초콜릿')
_ICE = ('아이스크림', '아이스밀크', '샤베트', '해당없음', '비유지방아이스크림')

# 국내 인기 과자·스낵 (맛별 분리). 토스트·요리·비과자 혼입은 excl 로 빼요.
_FAMILIES = [
    (r'치토스', r'토스트|아이스크림|브런치', _GW, None, 'bag', '치토스 체토스 cheetos'),
    (r'포카칩', r'소스$', _GW, None, 'bag', '포카칩 pocachip'),
    (r'새우깡', r'냉동|크리스피 새우깡', _GW, None, 'bag', '새우깡'),
    (r'꼬깔콘', None, _GW, None, 'bag', '꼬깔콘'),
    (r'오징어땅콩', None, _GW, None, 'bag', '오징어땅콩'),
    (r'허니버터칩', None, _GW, None, 'bag', '허니버터칩'),
    (r'프링글스', r'또띠아콘칩', _GW, None, 'can', '프링글스 pringles'),
    (r'오감자', r'소스$', _GW, None, 'bag', '오감자'),
    (r'꿀꽈배기', None, _GW, None, 'bag', '꿀꽈배기'),
    (r'바나나킥', r'우유|음료|아이스크림', _GW, None, 'bag', '바나나킥'),
    (r'홈런볼', r'아이스크림|케이크', _GW, None, 'piece', '홈런볼'),
    (r'빼빼로', r'스콘|케이크|아이스크림|쿠키반죽|프라페|빙수', _GW, None, 'box', '빼빼로 pepero'),
    (r'초코파이', r'휘낭시에|케이크|아이스크림|쿠키|샌드위치|월병', None, '과자류·빵류 또는 떡류', 'piece', '초코파이'),
    (r'칸쵸', r'타드$', _GW, None, 'piece', '칸쵸'),
    (r'몽쉘', r'젤리', None, '과자류·빵류 또는 떡류', 'piece', '몽쉘'),
    (r'에이스', r'후코아|트리플에이스|원피스|포커|카드', _GW, None, 'bag', '에이스 비스킷'),
    (r'맛동산', r'탕수육|통등심', _GW, None, 'bag', '맛동산'),
    (r'콘칩', r'프링글스', _GW, None, 'bag', '콘칩'),
    (r'썬칩|썬칩', r'하비스트', _GW, None, 'bag', '썬칩 sunchips'),
    (r'도리토스', None, _GW, None, 'bag', '도리토스 doritos'),
    (r'양파링', r'야채까꿍|퓨어잇', _GW, None, 'bag', '양파링'),
    (r'감자깡', None, _GW, None, 'bag', '감자깡'),
    (r'고래밥', None, _GW, None, 'bag', '고래밥'),
    (r'쿠크다스', None, _GW, None, 'piece', '쿠크다스'),
    (r'버터와플', r'샌드$', _GW, None, 'piece', '버터와플'),
    (r'스윙칩', None, _GW, None, 'bag', '스윙칩'),
    (r'조청유과', None, _GW, None, 'bag', '조청유과'),
    (r'쌀로별', None, _GW, None, 'bag', '쌀로별'),
    (r'자갈치', r'생선|조림|구이|찌개', _GW, None, 'bag', '자갈치 과자'),
    (r'오징어집', None, _GW, None, 'bag', '오징어집'),
    (r'양파깡', None, _GW, None, 'bag', '양파깡'),
    (r'고구마깡', None, _GW, None, 'bag', '고구마깡'),
    (r'별뽀빠이', None, _GW, None, 'bag', '별뽀빠이'),
    (r'뿌셔뿌셔', None, _GW, None, 'bag', '뿌셔뿌셔'),
    (r'짱구', r'짱구야|극장판|초콜릿디핑|아이스크림', _GW, None, 'bag', '짱구 과자'),
    (r'치토스|싸바이', r'토스트', _GW, None, 'bag', ''),  # already covered
    (r'예감', r'예감치|예감하', _GW, None, 'bag', '예감'),
    (r'칩포테토|포테토칩', None, _GW, None, 'bag', '포테토칩'),
    (r'카스타드', r'아이스크림|케이크|푸딩|타르트', None, '과자류·빵류 또는 떡류', 'piece', '카스타드'),
    (r'빅파이', r'아이스크림', None, '과자류·빵류 또는 떡류', 'piece', '빅파이'),
    (r'오예스', r'아이스크림|케이크', None, '과자류·빵류 또는 떡류', 'piece', '오예스'),
    (r'후레쉬베리|후레시베리', None, None, '과자류·빵류 또는 떡류', 'piece', '후레쉬베리'),
    (r'초코하임|화이트하임', None, _GW, None, 'piece', '하임'),
    (r'다이제', r'아이스크림|케이크', _GW, None, 'bag', '다이제'),
    (r'칙촉', r'아이스크림', _GW, None, 'bag', '칙촉'),
    (r'마가렛트', None, _GW, None, 'bag', '마가렛트'),
    (r'버터링', r'아이스크림', _GW, None, 'bag', '버터링'),
    (r'웨하스', r'아이스크림|케이크', _GW, None, 'piece', '웨하스'),
    (r'하리보', r'아이스크림|케이크|음료', _CD, None, 'piece', '하리보 젤리 haribo'),
    (r'마이구미', None, _CD, None, 'piece', '마이구미'),
    (r'새콤달콤', r'치토스|소스|음료', _CD, None, 'piece', '새콤달콤'),
    (r'가나\s*초콜릿|가나초콜릿|가나마일드|가나 마일드|가나 블랙|가나타블렛', r'휘태커|가나슈|우간다|과나차|아이스크림|케이크', _CHOC, None, 'piece', '가나 초콜릿'),
    (r'킷캣', r'아이스크림|케이크|프라페', None, None, 'piece', '킷캣 kitkat'),
    (r'스니커즈', r'포즈|아이스크림|케이크', None, None, 'piece', '스니커즈 snickers'),
    (r'트윅스', r'아이스크림|케이크', None, None, 'piece', '트윅스 twix'),
    (r'몰티져스', None, None, None, 'piece', '몰티져스'),
    (r'자유시간', r'아이스크림', None, None, 'piece', '자유시간'),
    (r'드림카카오', None, _CHOC, None, 'piece', '드림카카오'),
    (r'크런키', r'꼬깔콘|아이스크림|케이크', _CHOC, None, 'piece', '크런키'),
    (r'아몬드초코볼|초코볼', r'아이스크림|시리얼', _GW, None, 'bag', '초코볼'),
    (r'허쉬\s*초콜릿|허쉬초콜릿|허쉬 다크|허쉬 밀크', r'아이스크림|시럽|음료', _CHOC, None, 'piece', '허쉬'),
    (r'킨더부에노|킨더 부에노|킨더초콜릿|킨더 초콜릿', r'아이스크림', None, None, 'piece', '킨더'),
]

# 이미 넣은 패밀리 중복 줄이기 위해 치토스 두 번째 항목은 위에서 빈 aka — 실제로는 첫 항목이 다 담음.
# 에이스는 이름 오탐이 많아서 제조사·과자만.

_added = 0
for pat, excl, sub, dae, kind, aka in _FAMILIES:
    _added += _group_add(pat, excl=excl, sub=sub, dae=dae, kind=kind, prefix_aka=aka)

# 아이스크림·빙과 (로깅용). 유제품이라 식단 교정 추천에는 안 나와요.
_ICE_FAMILIES = [
    (r'메로나', r'음료|라떼|스무디', 'ice', '메로나'),
    (r'빵빠레', None, 'ice', '빵빠레'),
    (r'비비빅', None, 'ice', '비비빅'),
    (r'더위사냥', None, 'ice', '더위사냥'),
    (r'스크류바', None, 'ice', '스크류바'),
    (r'탱크보이', None, 'ice', '탱크보이'),
    (r'보석바', None, 'ice', '보석바'),
    (r'월드콘', None, 'ice', '월드콘'),
    (r'부라보콘|브라보콘', None, 'ice', '부라보콘'),
    (r'구구콘', None, 'ice', '구구콘'),
    (r'빠삐코', None, 'ice', '빠삐코'),
    (r'설레임', None, 'ice', '설레임'),
    (r'폴라포', None, 'ice', '폴라포'),
    (r'하겐다즈', r'매장|스푼', 'ice', '하겐다즈'),
    (r'누가바', None, 'ice', '누가바'),
    (r'쌍쌍바', None, 'ice', '쌍쌍바'),
    (r'수박바', r'수박바삭', 'ice', '수박바'),
    (r'옥동자', r'과자', 'ice', '옥동자'),
    (r'투게더', r'케이크|과자', 'ice', '투게더'),
    (r'찰옥수수', r'과자|팝콘|스낵', 'ice', '찰옥수수 아이스'),
    (r'쿠앤크', r'과자|쿠키(?!.*아이스)', 'ice', '쿠앤크 아이스크림'),
]
# 아이스크림 대분류만
for pat, excl, kind, aka in _ICE_FAMILIES:
    _added += _group_add(pat, excl=excl, dae='빙과류', kind=kind, prefix_aka=aka)

# 추가로 잘 알려진 과자 키워드 (위에서 안 잡힌 것만)
_MORE = [
    r'허니버터아몬드', r'꿀구리', r'콘초', r'바나나킥', r'썬키스트젤리',
    r'마이쮸', r'말랑카우', r'자일리톨', r'목캔디',  # 캔디류 — 목캔디/자일리톨은 과자탭에 넣되 소분류 캔디
    r'포카칩', r'스윙칩', r'칩스Ahoy', r'레이즈|레이즈\s*클래식|Lays',
    r'치토스', r'오레오', r'초코칩쿠키', r'페레로로쉐', r'킨더조이',
    r'쵸코송이', r'참크래커', r'베이컨칩', r'구운양파', r'구운마늘빵',
    r'버터구이오징어', r'오징어다리', r'한입땅콩', r'허니버터',
    r'카카오72|카카오 72|카카오86', r'아몬드초콜릿', r'건빵', r'밀가루과자',
]
# 오레오
_added += _group_add(r'오레오', excl=r'아이스크림|케이크|프라페|밀크쉐이크|음료', sub=_GW, kind='piece', prefix_aka='오레오 oreo')
_added += _group_add(r'페레로로쉐|페레로 로쉐', excl=r'아이스크림', kind='piece', prefix_aka='페레로로쉐')
_added += _group_add(r'쵸코송이|초코송이', excl=r'아이스크림', sub=_GW, kind='bag', prefix_aka='초코송이')
_added += _group_add(r'참크래커', sub=_GW, kind='bag', prefix_aka='참크래커')
_added += _group_add(r'마이쮸', sub=_CD, kind='piece', prefix_aka='마이쮸')
_added += _group_add(r'말랑카우', sub=_CD, kind='piece', prefix_aka='말랑카우')
_added += _group_add(r'레이즈|Lays|라이즈칩', excl=r'프라이즈|마요', sub=_GW, kind='bag', prefix_aka='레이즈 lays')

# 기존 '간식' 탭의 일반 칩은 과자·스낵으로 옮겨 한곳에서 보이게
for _name in list(C):
    _f = C[_name]
    if _f['cat'] == '간식' and re.search(r'칩|과자|뻥튀기', _name):
        _f['cat'] = '과자·스낵'

print(f'snacks added this pass: {_added}, snack cat now {sum(1 for f in C.values() if f["cat"]=="과자·스낵")}')
