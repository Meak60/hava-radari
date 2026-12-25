"""Canlı kamera keşfi — yalnızca kendi kaynaklarımızla.

Uygulamanın kendi yer listesindeki (radar-app/places.json) şehirler için YouTube'da "<şehir> live cam"
araması yapar. Başlığında o şehrin adı geçen canlı yayınlar, şehrin konumuyla aday listesine
(cams_seed.json) yazılır. Günlük cams_build.py bu adaylardan yalnızca o an canlı ve yerleştirilebilir
olanları uygulamaya verir. Haftada bir çalıştırmak yeterli.

Kullanım: python cams_discover.py [en_az_nüfus=100000]
"""
import json, os, re, sys
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import cams_build as cb

HERE = os.path.dirname(os.path.abspath(__file__))
MINPOP = int(sys.argv[1]) if len(sys.argv) > 1 else 100000


def main():
    P = json.load(open(os.path.join(HERE, '..', 'radar-app', 'places.json'), encoding='utf-8'))
    codes = P['c']; tr = codes.index('TR') if 'TR' in codes else -1
    places = [p for p in P['p'] if p[3] >= MINPOP or (p[4] == tr and p[3] >= 20000)]
    seen_name = set(); todo = []
    for p in places:
        k = cb.fold(p[0])
        if k in seen_name or len(k) < 4:
            continue
        seen_name.add(k); todo.append(p)
    print('aranacak yer:', len(todo), flush=True)

    def one(p):
        name, lat, lon = p[0], p[1], p[2]
        key = cb.fold(name)
        pat = re.compile(r'(?<![a-z])' + re.escape(key) + r'(?![a-z])')
        q = f'{name} canlı kamera' if p[4] == tr else f'{name} live cam'
        try:
            res = cb.live_results(q)
        except Exception:
            return []
        out = []
        for vid, title, ch in res[:20]:
            t = cb.fold(title + ' ' + ch)
            if cb.BAD.search(t) or not pat.search(cb.fold(title)):
                continue
            nm = re.sub(r'\s+', ' ', re.sub(r'[\U0001F300-\U0001FAFF\u2600-\u27BF]|\b(live|cam|webcam|camera|stream|4k|hd|24/7|canlı|kamera)\b', ' ', title, flags=re.I)).strip(' -|·:')
            out.append({'id': vid, 'name': (nm or name)[:70], 'lat': round(lat, 4), 'lon': round(lon, 4)})
        return out

    found, ids = [], set()
    old = os.path.join(HERE, 'cams_seed.json')
    if os.path.exists(old):
        for c in json.load(open(old, encoding='utf-8')):
            if c['id'] not in ids:
                ids.add(c['id']); found.append(c)
    with ThreadPoolExecutor(6) as ex:
        for i, lst in enumerate(ex.map(one, todo)):
            for c in lst:
                if c['id'] not in ids:
                    ids.add(c['id']); found.append(c)
            if i % 250 == 0:
                print(i, len(found), flush=True)
    # yerel el ile seçilmiş liste (PLACES) zaten cams_build içinde aranıyor
    json.dump(found, open(old, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print('aday:', len(found))


if __name__ == '__main__':
    main()
