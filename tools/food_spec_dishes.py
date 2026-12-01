# 구운계란 등 빠진 일상식 + 식약처 음식DB(분석·재료량) 요리를 대량으로 넣어요.
# 생재료가 아니라 실제 먹는 요리·완제품 위주. 수치는 공식 DB만 사용해요.

# ── 구운계란·훈제란 (식약처 가공식품, 알가열제품, 1개=1회 섭취참고량)
def _egg_rows(pat, excl, kmin=100, kmax=220):
    rx, ex = re.compile(pat), re.compile(excl) if excl else None
    out = []
    for r in _SNACK_ROWS:
        if r.get('식품소분류명') != '알가열제품':
            continue
        if not rx.search(r['식품명']):
            continue
        if ex and ex.search(r['식품명']):
            continue
        k = fooddb._n(r['에너지(kcal)'])
        if kmin <= k <= kmax:
            out.append(r)
    return out

# _SNACK_ROWS 는 snacks 스크립트가 먼저 exec 되므로 재사용. 없으면 직접 로드.
if '_SNACK_ROWS' not in globals():
    import csv as _csv2
    _SNACK_ROWS = []
    for _r in _csv2.DictReader(open(f'{fooddb.D}/mfds_processed.csv', encoding='utf-8-sig')):
        if _r['영양성분함량기준량'] in ('100g', '100ml') and fooddb._n(_r['에너지(kcal)']) > 0:
            _SNACK_ROWS.append(_r)

def _add_egg(display, rows, aka, note):
    if display in C or not rows:
        return
    refs = []
    for r in rows:
        g = _g_of(r.get('1회 섭취참고량') or '') if '_g_of' in globals() else None
        if g is None:
            m = re.search(r'([\d.]+)\s*g', r.get('1회 섭취참고량') or '', re.I)
            if m:
                g = float(m.group(1))
        if g and 30 <= g <= 70:
            refs.append(g)
    one = statistics.median(refs) if refs else None
    if one is None:
        raise SystemExit(f'{display}: 1회 섭취참고량(1개)을 공식 값에서 못 찾았어요')
    one = int(one) if abs(one - round(one)) < 1e-9 else round(one, 1)
    n = len(rows)
    ks = [fooddb._n(r['에너지(kcal)']) for r in rows]
    ps = [fooddb._n(r['단백질(g)']) for r in rows]
    cs = [fooddb._n(r['탄수화물(g)']) for r in rows]
    fs = [fooddb._n(r['지방(g)']) for r in rows]
    k, p, c, f = statistics.median(ks), statistics.median(ps), statistics.median(cs), statistics.median(fs)
    por = enrich_por([[f'1개({one:g}g)', one], [f'2개({one*2:g}g)', one * 2]])
    C[display] = dict(
        id='v2:' + display, name=display, cat='계란',
        k=round(k, 1), p=round(p, 2), c=round(c, 2), f=round(f, 2), unit='g',
        src='식약처 제품', srcName=f'시판 제품 {n}개 중앙값',
        srcNote=f'식약처 통합식품영양성분DB(가공식품) 알가열제품 {n}개의 100g당 중앙값. 1개는 1회 섭취참고량 {one:g}g이에요.',
        state='시판 구운란·훈제란(1개 단위)', est=False, note=note, por=por, aka=aka,
    )

_guun = _egg_rows(r'구운란|구운계란|구운 계란|맥반석.{0,6}구운', r'월병|샐러드|덮밥|카레|오징어|용가리')
_add_egg(
    '구운계란 (맥반석·구운란)',
    _guun,
    aka='구운계란 구운란 맥반석구운란 맥반석란 맥반석 구운계란 구운 계란 baked egg smoked 아닌 구운란',
    note='편의점·마트에서 파는 맥반석 구운란·구운계란이에요. 100g당 값은 식약처에 오른 알가열제품의 중앙값이고, 1개는 제품 표기 1회 섭취참고량이에요. 간을 한 제품이라 삶은 계란과 다를 수 있어요.',
)
_hunje = _egg_rows(r'훈제란', r'샐러드|조림|파프리카')
_add_egg(
    '훈제란',
    _hunje,
    aka='훈제란 훈제계란 훈제 계란 스모크란 smoked egg',
    note='시판 훈제란이에요. 100g당 값은 식약처 알가열제품 중앙값이고, 1개는 1회 섭취참고량이에요.',
)

# 즉석밥 aka 보강 (이미 햇반이 들어가 있으면 그대로)
if '즉석밥 (백미)' in C:
    a = C['즉석밥 (백미)'].get('aka') or ''
    if '햇반' not in a:
        C['즉석밥 (백미)']['aka'] = (a + ' 햇반').strip()

# ── 식약처 음식DB 요리 대량 추가
def _disp(name):
    s = name.strip()
    if '_' in s:
        head, *rest = s.split('_')
        rest = [x for x in rest if x]
        if rest:
            s = f"{head.strip()} ({', '.join(x.strip() for x in rest)})"
    s = re.sub(r'\s+', ' ', s).strip()
    return s or name

def _norm_key(name):
    return re.sub(r'[\s_·()\-]+', '', (name or '')).lower()

def _dish_cat(name):
    n = name.replace(' ', '')
    if re.search(r'짜장|짬뽕|탕수육|마파두부|깐풍|유산슬|양장피|난자완스|팔보채|우육면|마라탕|마라샹궈|훠궈|딤섬|꿔바로우|고추잡채|잡채밥|볶음밥_새우|크림새우|라조기|깐쇼|동파육|중식', n):
        return '중식'
    if re.search(r'초밥|사시미|모밀|소바|라멘|라면(?!.*라면떡)|돈카츠|돈까스|우동|가츠동|회덮밥|규동|오니기리|가라아게|가라아게|다코야키|타코야키|미소시루|나가사키짬뽕|일식|오코노미야키|나베', n):
        return '일식'
    if re.search(r'파스타|스파게티|피자|스테이크|리조또|리조토|오믈렛|오믈렛|햄버거|샌드위치|라자냐|그라탕|크림스프|비프스튜|오므라이스|해시브라운|팬케이크|리코타|리조또|양식|로제파스타|봉골레|알리오', n):
        return '양식'
    if re.search(r'국밥|찌개|전골|육개장|설렁탕|곰탕|갈비탕|알탕|매운탕|삼계탕|추어탕|순댓국|뼈해장국|청국장|된장찌개|김치찌개|순두부|부대찌개|동태찌개|생선찌개|콩비지|오리탕|도가니탕|감자탕|해장국|맑은장국|토장국|미소국|국\b|탕\b', n) and not re.search(r'냉면|국수|칼국수|우동|스파게티', n):
        return '국·찌개'
    if re.search(r'라면|김밥|떡볶이|순대$|오뎅|어묵|핫도그|토스트|라볶이|쫄면|잔치국수|떡국|만두국|칼국수|라면볶이|튀김$|가락국수|컵라면|분식', n):
        return '분식'
    if re.search(r'버거|후라이드치킨|양념치킨|피자|치킨$|배달', n):
        return '외식·패스트푸드'
    if re.search(r'무침|나물|장아찌|젓갈|장조림|밑반찬|겉절이|생채|볶음김치|김치볶음$', n):
        return '반찬'
    if re.search(r'죽\b|죽_|블랙타이거|카페', n):
        return '한식 요리'
    return '한식 요리'

_have = {_norm_key(n) for n in C}
# 기존 aka 도 정규화해서 중복 방지
for _f in C.values():
    for _w in re.split(r'\s+', _f.get('aka') or ''):
        if len(_w) >= 2:
            _have.add(_norm_key(_w))

_dpri = set()
_added_d = 0
_skipped = 0
for _f in M:
    if _f['kind'] not in DPRI:
        continue
    official = _f['name']
    if official in _dpri:
        continue
    _dpri.add(official)
    disp = _disp(official)
    nk, nd = _norm_key(official), _norm_key(disp)
    if nk in _have or nd in _have:
        _skipped += 1
        continue
    if disp in C or official in C:
        _skipped += 1
        continue
    # 너무 원재료처럼 보이는 이름(생것, 가루만)은 건너뛰고 요리만
    if re.search(r'생것|가루$|분말$|엑기스|원액', official):
        _skipped += 1
        continue
    cat = _dish_cat(official)
    # Dd 가 실패하면 F 가 ERR 에 넣고 return. 실패를 피하려고 후보가 있는지 먼저 확인.
    cands = [x for x in M if x['name'] == official and x['kind'] in DPRI]
    if not cands:
        _skipped += 1
        continue
    F(disp, cat, Dd(official), state='조리음식', aka=official if official != disp else '',
      note='식약처 식품영양성분DB(음식) 값이에요. 집·식당마다 양념·기름이 달라요.')
    if disp in C:
        _have.add(nk); _have.add(nd)
        _added_d += 1

print(f'dishes added: {_added_d}, skipped: {_skipped}, egg 구운={ "구운계란 (맥반석·구운란)" in C } 훈제={ "훈제란" in C }')
