"""Kamuya açık canlı kameraların listesini üretir (cams.json).

Kaynaklar:
  • YouTube: yayıncısının yerleştirmeye izin verdiği 7/24 canlı yayınlar. Her bilinen yer için arama yapılır,
    başlığında yerin adı geçen ve ŞU AN canlı olan ilk yayın alınır; yerleştirilebilirliği oEmbed ile doğrulanır.
  • Fintraffic Digitraffic yol-hava kameraları (Finlandiya), lisans CC BY 4.0: fotoğraf, ~10 dakikada bir yenilenir.

  • cams_seed.json: daha önce toplanmış aday canlı yayınlar (ad, konum, YouTube kodu). Her çalıştırmada
    yalnızca ŞU AN canlı ve yerleştirilebilir olanlar listeye girer.

Kullanım: python cams_build.py <çıktı/cams.json>
Her gün çalıştırılır; kapanan yayınlar listeden kendiliğinden düşer.
"""
import gzip, json, os, re, sys, time, unicodedata, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor

UA = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', 'Accept-Language': 'en'}

# (görünen ad, arama, başlıkta aranacak kelime(ler), enlem, boylam)
PLACES = [
    # Türkiye
    ('İstanbul · Galata ve Kız Kulesi', 'Galata Kız Kulesi live', 'galata|kiz kulesi|istanbul', 41.0215, 28.9760),
    ('İstanbul Havalimanı', 'iGA Istanbul Airport live', 'istanbul airport', 41.2620, 28.7420),
    ('Bursa · Uludağ', 'Uludağ canlı kamera', 'uludag', 40.1060, 29.1290),
    ('Bolu · Kartalkaya', 'Kartalkaya canlı kamera', 'kartalkaya', 40.6105, 31.7515),
    ('Zonguldak · Devrek', 'Devrek belediyesi canlı', 'devrek', 41.2190, 31.9550),
    ('Ordu · Altınordu', 'Ordu canlı şehir kamerası', 'ordu', 40.9840, 37.8770),
    ('Giresun · Bulancak', 'Bulancak Dikmen canlı', 'bulancak', 40.9380, 38.2300),
    ('Giresun · Kale', 'Giresun Kalesi canlı', 'giresun', 40.9180, 38.3880),
    ('Rize · Merkez', 'Rize merkez meydan live', 'rize', 41.0255, 40.5175),
    ('Antalya', 'Antalya live cam', 'antalya', 36.8860, 30.7040),
    ('Alanya', 'Alanya live cam', 'alanya', 36.5440, 31.9990),
    ('Bodrum', 'Bodrum live cam', 'bodrum', 37.0340, 27.4300),
    ('Kapadokya', 'Cappadocia live cam', 'cappadocia|kapadokya|goreme', 38.6430, 34.8290),
    ('Trabzon', 'Trabzon canlı kamera', 'trabzon', 41.0050, 39.7260),
    ('İzmir', 'İzmir canlı kamera', 'izmir', 38.4230, 27.1420),
    ('Erzurum · Palandöken', 'Palandöken canlı kamera', 'palandoken', 39.8700, 41.2700),
    ('Kayseri · Erciyes', 'Erciyes canlı kamera', 'erciyes', 38.5300, 35.4800),
    # Avrupa
    ('Atina · Akropolis', 'Athens Acropolis live cam', 'athens|acropolis', 37.9715, 23.7257),
    ('Santorini', 'Santorini live cam', 'santorini', 36.4180, 25.4320),
    ('Venedik', 'Venice live cam', 'venice|venezia', 45.4340, 12.3390),
    ('Roma', 'Rome live cam', 'rome|roma', 41.9010, 12.4840),
    ('Napoli · Vezüv', 'Naples Vesuvius live cam', 'napoli|naples|vesuv', 40.8360, 14.2480),
    ('Etna', 'Etna live cam', 'etna', 37.7510, 14.9930),
    ('Floransa', 'Florence live cam', 'florence|firenze', 43.7700, 11.2550),
    ('Paris · Eyfel', 'Paris Eiffel live cam', 'paris|eiffel', 48.8580, 2.2950),
    ('Londra', 'London live cam', 'london', 51.5070, -0.1270),
    ('Dublin', 'Dublin live cam', 'dublin', 53.3490, -6.2600),
    ('Edinburgh', 'Edinburgh live cam', 'edinburgh', 55.9530, -3.1880),
    ('Amsterdam', 'Amsterdam live cam', 'amsterdam', 52.3730, 4.8930),
    ('Brüksel', 'Brussels live cam', 'brussels|bruxelles', 50.8460, 4.3520),
    ('Berlin', 'Berlin live cam', 'berlin', 52.5200, 13.4050),
    ('Münih', 'Munich live cam', 'munich|munchen', 48.1370, 11.5750),
    ('Hamburg', 'Hamburg live cam', 'hamburg', 53.5510, 9.9940),
    ('Viyana', 'Vienna live cam', 'vienna|wien', 48.2080, 16.3730),
    ('Prag', 'Prague live cam', 'prague|praha', 50.0870, 14.4210),
    ('Budapeşte', 'Budapest live cam', 'budapest', 47.4970, 19.0400),
    ('Varşova', 'Warsaw live cam', 'warsaw|warszawa', 52.2300, 21.0110),
    ('Krakov', 'Krakow live cam', 'krakow', 50.0610, 19.9370),
    ('Zakopane', 'Zakopane live cam', 'zakopane', 49.2990, 19.9490),
    ('Zermatt · Matterhorn', 'Zermatt Matterhorn live cam', 'zermatt|matterhorn', 46.0200, 7.7490),
    ('Interlaken', 'Interlaken live cam', 'interlaken|jungfrau', 46.6860, 7.8630),
    ('Zürih', 'Zurich live cam', 'zurich', 47.3770, 8.5420),
    ('Chamonix', 'Chamonix live cam', 'chamonix', 45.9240, 6.8690),
    ('Innsbruck', 'Innsbruck live cam', 'innsbruck', 47.2690, 11.4040),
    ('Barselona', 'Barcelona live cam', 'barcelona', 41.3850, 2.1730),
    ('Madrid', 'Madrid live cam', 'madrid', 40.4170, -3.7040),
    ('Lizbon', 'Lisbon live cam', 'lisbon|lisboa', 38.7220, -9.1390),
    ('Kanarya · Lanzarote', 'Lanzarote live webcam', 'lanzarote', 28.9500, -13.6050),
    ('Tenerife', 'Tenerife live cam', 'tenerife', 28.2910, -16.6290),
    ('Malta', 'Malta live cam', 'malta', 35.8990, 14.5140),
    ('Dubrovnik', 'Dubrovnik live cam', 'dubrovnik', 42.6410, 18.1080),
    ('Split', 'Split Croatia live cam', 'split', 43.5080, 16.4400),
    ('Saraybosna', 'Sarajevo live cam', 'sarajevo', 43.8560, 18.4130),
    ('Mavrovo', 'Mavrovo live camera', 'mavrovo', 41.6640, 20.7380),
    ('Sofya', 'Sofia live cam', 'sofia', 42.6980, 23.3220),
    ('Bükreş', 'Bucharest live cam', 'bucharest|bucuresti', 44.4270, 26.1030),
    ('Kopenhag', 'Copenhagen live cam', 'copenhagen|kobenhavn', 55.6760, 12.5680),
    ('Stockholm', 'Stockholm live cam', 'stockholm', 59.3290, 18.0690),
    ('Oslo', 'Oslo live cam', 'oslo', 59.9140, 10.7520),
    ('Bergen', 'Bergen Norway live cam', 'bergen', 60.3910, 5.3220),
    ('Lofoten', 'Lofoten live cam', 'lofoten', 68.2340, 14.5680),
    ('Tromsø', 'Tromso live cam', 'tromso', 69.6490, 18.9550),
    ('Helsinki', 'Helsinki live cam', 'helsinki', 60.1700, 24.9380),
    ('Reykjavik', 'Reykjavik live cam', 'reykjavik', 64.1470, -21.9400),
    ('İzlanda · Volkan', 'Iceland volcano live cam', 'volcano|iceland|grindavik|reykjanes', 63.8800, -22.4500),
    ('Tallinn', 'Tallinn live cam', 'tallinn', 59.4370, 24.7540),
    ('Riga', 'Riga live cam', 'riga', 56.9500, 24.1050),
    # Orta Doğu, Asya
    ('Dubai', 'Dubai live cam', 'dubai', 25.1970, 55.2740),
    ('Kudüs', 'Jerusalem live cam', 'jerusalem', 31.7780, 35.2350),
    ('Mekke', 'Makkah live', 'makkah|mecca|kaaba', 21.4225, 39.8262),
    ('Tiflis', 'Tbilisi live cam', 'tbilisi', 41.7150, 44.8270),
    ('Batum', 'Batumi live cam', 'batumi', 41.6420, 41.6340),
    ('Bakü', 'Baku live cam', 'baku', 40.4090, 49.8670),
    ('Tokyo · Shibuya', 'Shibuya crossing live cam', 'shibuya|tokyo', 35.6590, 139.7000),
    ('Fuji Dağı', 'Mount Fuji live cam', 'fuji', 35.3606, 138.7274),
    ('Osaka', 'Osaka live cam', 'osaka', 34.6940, 135.5020),
    ('Sapporo', 'Sapporo live cam', 'sapporo', 43.0620, 141.3540),
    ('Seul', 'Seoul live cam', 'seoul', 37.5660, 126.9780),
    ('Hong Kong', 'Hong Kong live cam', 'hong kong|victoria harbour', 22.2930, 114.1690),
    ('Taipei', 'Taipei live cam', 'taipei', 25.0330, 121.5650),
    ('Bangkok', 'Bangkok live cam', 'bangkok', 13.7560, 100.5020),
    ('Koh Samui', 'Koh Samui live cam', 'samui', 9.5120, 100.0140),
    ('Phuket', 'Phuket live cam', 'phuket', 7.8800, 98.3920),
    ('Bali', 'Bali live cam', 'bali', -8.6500, 115.2160),
    ('Singapur', 'Singapore live cam', 'singapore', 1.2830, 103.8600),
    ('Manila', 'Manila live cam', 'manila', 14.5990, 120.9840),
    ('Katmandu', 'Kathmandu live cam', 'kathmandu|everest|nepal', 27.7170, 85.3240),
    ('Maldivler', 'Maldives live cam', 'maldives', 4.1750, 73.5090),
    # Afrika
    ('Kahire · Piramitler', 'Giza pyramids live cam', 'giza|pyramid|cairo', 29.9790, 31.1340),
    ('Cape Town', 'Cape Town live cam', 'cape town|table mountain', -33.9250, 18.4240),
    ('Afrika · Su başı', 'Africam live', 'africam|waterhole|namibia|kenya|tembe', -24.0, 24.0),
    ('Marakeş', 'Marrakech live cam', 'marrakech|jemaa', 31.6260, -7.9890),
    ('Zanzibar', 'Zanzibar live cam', 'zanzibar', -6.1650, 39.2020),
    # Amerika
    ('New York · Times Square', 'Times Square live cam', 'times square|new york', 40.7580, -73.9855),
    ('Niagara Şelalesi', 'Niagara Falls live cam', 'niagara', 43.0800, -79.0750),
    ('Washington', 'Washington DC live cam', 'washington', 38.8890, -77.0350),
    ('Miami', 'Miami Beach live cam', 'miami', 25.7900, -80.1300),
    ('Key West', 'Key West live cam', 'key west', 24.5550, -81.7800),
    ('New Orleans', 'New Orleans live cam', 'new orleans|bourbon', 29.9580, -90.0650),
    ('Chicago', 'Chicago live cam', 'chicago', 41.8780, -87.6300),
    ('Las Vegas', 'Las Vegas live cam', 'las vegas', 36.1150, -115.1730),
    ('Los Angeles · Venice', 'Venice Beach live cam', 'venice beach|los angeles', 33.9850, -118.4730),
    ('San Francisco', 'San Francisco live cam', 'san francisco|golden gate', 37.8080, -122.4170),
    ('Seattle', 'Seattle live cam', 'seattle', 47.6060, -122.3320),
    ('Yellowstone', 'Yellowstone Old Faithful live', 'yellowstone|old faithful', 44.4600, -110.8280),
    ('Hawaii · Waikiki', 'Waikiki live cam', 'waikiki|honolulu', 21.2760, -157.8270),
    ('Hawaii · Kilauea', 'Kilauea live cam', 'kilauea', 19.4210, -155.2870),
    ('Alaska', 'Alaska live cam', 'alaska|anchorage|katmai', 61.2180, -149.9000),
    ('Banff', 'Banff live cam', 'banff', 51.1780, -115.5700),
    ('Vancouver', 'Vancouver live cam', 'vancouver', 49.2830, -123.1210),
    ('Toronto', 'Toronto live cam', 'toronto', 43.6530, -79.3830),
    ('Montreal', 'Montreal live cam', 'montreal', 45.5020, -73.5670),
    ('Meksiko · Cancún', 'Cancun live cam', 'cancun|playa del carmen', 21.1620, -86.8510),
    ('Popocatépetl', 'Popocatepetl live cam', 'popocatepetl', 19.0230, -98.6220),
    ('Curaçao', 'Curacao live cam', 'curacao', 12.1100, -68.9350),
    ('Aruba', 'Aruba live cam', 'aruba', 12.5210, -69.9680),
    ('Rio de Janeiro', 'Rio de Janeiro live cam', 'rio de janeiro|copacabana', -22.9710, -43.1820),
    ('Buenos Aires', 'Buenos Aires live cam', 'buenos aires', -34.6040, -58.3820),
    ('Patagonya', 'Patagonia live cam', 'patagonia|ushuaia', -54.8020, -68.3030),
    # Okyanusya, kutup
    ('Sidney', 'Sydney Harbour live cam', 'sydney', -33.8570, 151.2150),
    ('Gold Coast', 'Gold Coast live cam', 'gold coast|surfers paradise', -28.0020, 153.4310),
    ('Melbourne', 'Melbourne live cam', 'melbourne', -37.8140, 144.9630),
    ('Auckland', 'Auckland live cam', 'auckland', -36.8480, 174.7630),
    ('Queenstown', 'Queenstown live cam', 'queenstown', -45.0310, 168.6630),
    ('Antarktika', 'Antarctica live cam', 'antarctica|antarctic', -77.8460, 166.6760),
]


def fold(s):
    s = unicodedata.normalize('NFKD', s.lower().replace('ı', 'i'))
    return ''.join(c for c in s if not unicodedata.combining(c))


def get(url, timeout=25):
    return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=timeout)


def live_results(query):
    url = 'https://www.youtube.com/results?search_query=' + urllib.parse.quote(query) + '&sp=EgJAAQ%253D%253D'
    s = get(url).read().decode('utf-8', 'ignore')
    m = re.search(r'var ytInitialData = (\{.*?\});</script>', s)
    if not m:
        return []
    out = []

    def walk(o):
        if isinstance(o, dict):
            v = o.get('videoRenderer')
            if v and 'LIVE' in json.dumps(v.get('badges', []) + v.get('thumbnailOverlays', [])):
                out.append((v['videoId'], ''.join(r.get('text', '') for r in v.get('title', {}).get('runs', [])),
                            v.get('ownerText', {}).get('runs', [{}])[0].get('text', '')))
            for x in o.values():
                walk(x)
        elif isinstance(o, list):
            for x in o:
                walk(x)
    walk(json.loads(m.group(1)))
    return out


BAD = re.compile(r'radio|radyo|music|müzik|muzik|news|haber|tv canl|canli tv|çizgi|cizgi|bölüm|bolum|lofi|lo-fi|game|oyun|walk|walking|tour|dashboard|clock|24/7 relax|chill|sleep|top \d+|\d{3,} (top|live) (cams|webcams)|around the world|full hd izle', re.I)


def embeddable(vid):
    try:
        return get(f'https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v={vid}&format=json', 15).status == 200
    except Exception:
        return False


def is_live(vid):
    """Yayın şu an canlı mı? Önce YouTube oynatıcı servisi; cevap eksikse izleme sayfası. 3 deneme."""
    body = json.dumps({'videoId': vid, 'context': {'client': {'clientName': 'WEB', 'clientVersion': '2.20241201.00.00', 'hl': 'en'}}}).encode()
    for a in range(3):
        try:
            r = urllib.request.Request('https://www.youtube.com/youtubei/v1/player?prettyPrint=false', data=body,
                                       headers={**UA, 'Content-Type': 'application/json'})
            d = json.loads(urllib.request.urlopen(r, timeout=20).read().decode('utf-8', 'ignore'))
            vd = d.get('videoDetails')
            if vd:
                now = d.get('microformat', {}).get('playerMicroformatRenderer', {}).get('liveBroadcastDetails', {}).get('isLiveNow')
                return bool(vd.get('isLive') or now)
            s = get(f'https://www.youtube.com/watch?v={vid}').read().decode('utf-8', 'ignore')
            m = re.search(r'"isLiveNow":(true|false)', s)
            if m:
                return m.group(1) == 'true'
        except Exception:
            pass
        time.sleep(1.5 + 2 * a)
    return False


def check_seed(c):
    return c if is_live(c['id']) and embeddable(c['id']) else None


def find_yt(place):
    name, q, keys, lat, lon = place
    pat = re.compile(keys)
    try:
        res = live_results(q)
    except Exception:
        return None
    for vid, title, ch in res[:12]:
        t = fold(title + ' ' + ch)
        if BAD.search(t) or not pat.search(t):
            continue
        if embeddable(vid):
            return {'t': 'yt', 'id': vid, 'name': name, 'lat': lat, 'lon': lon}
    return None


def digitraffic():
    """Finlandiya yol-hava kameraları (Fintraffic, CC BY 4.0)."""
    try:
        r = urllib.request.Request('https://tie.digitraffic.fi/api/weathercam/v1/stations',
                                   headers={'Digitraffic-User': 'BoranHava/1.0', 'Accept-Encoding': 'gzip'})
        raw = urllib.request.urlopen(r, timeout=40).read()
        d = json.loads(gzip.decompress(raw) if raw[:2] == b'\x1f\x8b' else raw)
    except Exception:
        return []
    out = []
    for f in d.get('features', []):
        p = f['properties']
        if p.get('collectionStatus') != 'GATHERING' or not p.get('presets'):
            continue
        pr = next((x for x in p['presets'] if x.get('inCollection')), None)
        if not pr:
            continue
        lon, lat = f['geometry']['coordinates'][:2]
        nm = re.sub(r'^[a-z]{2}\d+_', '', p.get('name', '')).replace('_', ' ')
        out.append({'t': 'img', 'url': f"https://weathercam.digitraffic.fi/{pr['id']}.jpg", 'name': 'Finlandiya · ' + nm,
                    'lat': round(lat, 4), 'lon': round(lon, 4), 'src': 'Fintraffic / digitraffic.fi (CC BY 4.0)'})
    return out


def main(outp):
    with ThreadPoolExecutor(6) as ex:
        yt = [c for c in ex.map(find_yt, PLACES) if c]
    seen, cams = set(), []
    for c in yt:
        if c['id'] not in seen:
            seen.add(c['id']); cams.append(c)
    try:
        seed = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'cams_seed.json'), encoding='utf-8'))
    except Exception:
        seed = []
    seed = [c for c in seed if c['id'] not in seen]
    with ThreadPoolExecutor(4) as ex:
        for c in ex.map(check_seed, seed):
            if c and c['id'] not in seen:
                seen.add(c['id']); cams.append({'t': 'yt', **c})
    img = digitraffic()
    json.dump({'updated': time.strftime('%Y-%m-%dT%H:%MZ', time.gmtime()), 'cams': cams + img},
              open(outp, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(f'YouTube canlı: {len(cams)} (aday: {len(PLACES)} yer + {len(seed)} liste), Digitraffic: {len(img)} kamera')
    miss = [p[0] for p in PLACES if p[0] not in {c['name'] for c in cams}]
    print('bulunamayan:', ', '.join(miss))


if __name__ == '__main__':
    main(sys.argv[1])
