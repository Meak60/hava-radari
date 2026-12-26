"""Play Store mağaza metinleri (10 dil) + ekran görüntüsü başlıkları.
python store_texts.py <çıktı klasörü>  →  MAGAZA-DILLER.md ve her dil için <kod>.txt
Play Console sınırları: ad ≤ 30, kısa açıklama ≤ 80, tam açıklama ≤ 4000 karakter.
"""
import os, sys

# Play Console dil kodları
PLAY = {"tr": "tr-TR", "en": "en-US", "zh": "zh-CN", "hi": "hi-IN", "es": "es-ES",
        "ar": "ar", "fr": "fr-FR", "bn": "bn-BD", "pt": "pt-BR", "ru": "ru-RU"}

T = {
"tr": dict(
 title="Boran Hava Durumu ve Radar",
 short="Bulut, yağmur, kar ve rüzgar 4 gün boyunca saat saat, animasyonlu haritada.",
 full="""Boran; bulutları, yağmuru, karı ve rüzgarı harita üzerinde saat saat, animasyonlu olarak gösterir. Yağışın ne zaman, nereye geleceğini tek bakışta görün.

◆ 4 GÜNLÜK SAATLİK TAHMİN HARİTASI
Bugün, yarın ve sonraki iki gün için kaydırıcıyı hareket ettirin ya da ▶ ile oynatın; bulutların ve yağış alanlarının nasıl ilerlediğini izleyin.

◆ YAĞMUR VE KAR AYRI RENKTE
Yağmur maviyle, kar pembeyle gösterilir. Renk koyulaştıkça yağış şiddetlenir.

◆ CANLI RÜZGAR AKIŞI
Rüzgarın yönü ve gücü haritada akan çizgilerle görünür.

◆ HER SABAH YAĞIŞ BİLDİRİMİ
Her sabah 07:30'da bulunduğunuz yer için günün planı gelir: kar ya da yağmur ne zaman başlıyor, ne kadar sürüyor, sıcaklık kaç derece. Tek dokunuşla kapatılabilir.

◆ BULUNDUĞUNUZ YER VE NOKTA TAHMİNİ
Üst çubukta bulunduğunuz yer yazar (ör. Türkiye · Tokat · Erbaa). Haritada herhangi bir yere dokunun: o nokta için saatlik sıcaklık, hava durumu, bulut, yağış ve rüzgar bilgisi gelir.

◆ UYDU VE GECE HARİTASI
Uydu görüntüsü ile gece ışıkları haritası arasında geçiş yapın.

◆ TELEFON VE TABLET, 10 DİL
Telefonda ve tablette, dikey ve yatay kullanıma uygun. Telefonunuzun dilinde açılır.

◆ HAFİF VE GİZLİLİĞE SAYGILI
Hesap gerekmez. Konumunuz yalnızca telefonunuzda kullanılır, hiçbir sunucuya gönderilmez.

Veri kaynakları: Tahminler NOAA GFS sayısal hava modelinden üretilir; uydu haritası NASA GIBS'ten, ülke sınırları Natural Earth'ten, yer adları GeoNames'ten (CC BY 4.0) gelir. NOAA ve NASA bu uygulamayı desteklemez veya onaylamaz.

Not: Tahminler otomatik üretilir ve bilgilendirme amaçlıdır. Can ve mal güvenliğini ilgilendiren durumlarda resmi meteoroloji uyarılarını esas alın.

Uygulama ücretsizdir ve reklam içerir.""",
 caps=[("Bulunduğunuz yerde", "yağmur ve kar saat saat haritada"), ("Dokunduğunuz yer için", "saatlik sıcaklık, yağış ve rüzgar"),
       ("4 gün ileriye", "bulut ve yağış animasyonu"), ("Gece haritası", "şehir ışıkları altında yağış ve bulut")]),
"en": dict(
 title="Boran Weather & Radar",
 short="Clouds, rain, snow and wind hour by hour for 4 days on an animated map.",
 full="""Boran shows clouds, rain, snow and wind on an animated map, hour by hour. See at a glance when and where the rain or snow is coming.

◆ 4-DAY HOURLY FORECAST MAP
Move the slider or press ▶ to play today, tomorrow and the next two days, and watch clouds and precipitation move.

◆ RAIN AND SNOW IN DIFFERENT COLORS
Rain is shown in blue, snow in pink. The darker the color, the heavier the precipitation.

◆ LIVE WIND FLOW
Wind direction and strength appear as flowing lines on the map.

◆ MORNING PRECIPITATION NOTIFICATION
Every morning at 07:30 you get the day's outlook for your location: when rain or snow starts, how long it lasts and the temperature range. Turn it off with one tap.

◆ YOUR LOCATION AND POINT FORECAST
The top bar shows where you are (country · region · town). Tap anywhere on the map for hourly temperature, conditions, cloud cover, precipitation and wind at that point.

◆ SATELLITE AND NIGHT MAP
Switch between satellite imagery and the night-lights map.

◆ PHONE AND TABLET, 10 LANGUAGES
Works on phones and tablets, in portrait and landscape. Opens in your phone's language.

◆ LIGHT AND PRIVATE
No account needed. Your location is used only on your phone and is never sent to a server.

Data sources: forecasts are produced from the NOAA GFS numerical weather model; satellite map from NASA GIBS, country borders from Natural Earth, place names from GeoNames (CC BY 4.0). NOAA and NASA do not endorse or approve this app.

Note: forecasts are generated automatically and are for information only. For safety-critical decisions, follow your national weather service's official warnings.

The app is free and contains ads.""",
 caps=[("Where you are", "rain and snow on the map, hour by hour"), ("Tap any place", "hourly temperature, rain and wind"),
       ("4 days ahead", "animated clouds and precipitation"), ("Night map", "rain and clouds over city lights")]),
"zh": dict(
 title="Boran 天气与雷达",
 short="动画地图逐小时显示未来 4 天的云、雨、雪和风。",
 full="""Boran 在动画地图上逐小时显示云、雨、雪和风。一眼看清雨雪何时、何地到来。

◆ 4 天逐小时预报地图
拖动滑块或点按 ▶ 播放今天、明天及之后两天的预报，观看云层和降水的移动。

◆ 雨和雪颜色不同
雨显示为蓝色，雪显示为粉色。颜色越深，降水越强。

◆ 实时风流
风向和风力以流动线条显示在地图上。

◆ 每日早晨降水提醒
每天早上 07:30 推送您所在位置当天的预报：雨雪何时开始、持续多久以及气温范围。一键即可关闭。

◆ 您的位置与定点预报
顶部栏显示您所在的位置（国家 · 地区 · 城镇）。点按地图任意位置，即可查看该点逐小时的气温、天气、云量、降水和风。

◆ 卫星与夜间地图
在卫星影像和夜间灯光地图之间切换。

◆ 手机和平板，10 种语言
适用于手机和平板，支持竖屏和横屏。自动使用手机的语言。

◆ 轻巧且注重隐私
无需注册账号。您的位置只在手机上使用，绝不会发送到任何服务器。

数据来源：预报来自 NOAA GFS 数值天气模型；卫星地图来自 NASA GIBS，国界来自 Natural Earth，地名来自 GeoNames（CC BY 4.0）。NOAA 和 NASA 不认可或支持本应用。

注意：预报为自动生成，仅供参考。涉及安全的决定请以官方气象预警为准。

本应用免费，含广告。""",
 caps=[("您所在的位置", "逐小时查看地图上的雨雪"), ("点按任意位置", "逐小时气温、降水和风"),
       ("未来 4 天", "云和降水动画"), ("夜间地图", "城市灯光下的雨和云")]),
"hi": dict(
 title="Boran मौसम और रडार",
 short="एनिमेटेड मानचित्र पर 4 दिनों तक घंटे-दर-घंटे बादल, बारिश, बर्फ़ और हवा।",
 full="""Boran एनिमेटेड मानचित्र पर घंटे-दर-घंटे बादल, बारिश, बर्फ़ और हवा दिखाता है। एक नज़र में देखें कि बारिश या बर्फ़ कब और कहाँ आएगी।

◆ 4 दिनों का घंटेवार पूर्वानुमान मानचित्र
स्लाइडर खिसकाएँ या ▶ दबाएँ और आज, कल और अगले दो दिनों में बादलों और वर्षा की चाल देखें।

◆ बारिश और बर्फ़ अलग रंग में
बारिश नीले और बर्फ़ गुलाबी रंग में दिखती है। रंग जितना गहरा, वर्षा उतनी तेज़।

◆ लाइव हवा प्रवाह
हवा की दिशा और ताकत मानचित्र पर बहती रेखाओं के रूप में दिखती है।

◆ हर सुबह वर्षा सूचना
हर सुबह 07:30 बजे आपके स्थान का दिन भर का अनुमान: बारिश या बर्फ़ कब शुरू होगी, कितनी देर रहेगी और तापमान कितना होगा। एक टैप में बंद करें।

◆ आपका स्थान और बिंदु पूर्वानुमान
ऊपर की पट्टी में आपका स्थान दिखता है (देश · राज्य · शहर)। मानचित्र पर कहीं भी टैप करें और उस जगह का घंटेवार तापमान, मौसम, बादल, वर्षा और हवा देखें।

◆ उपग्रह और रात्रि मानचित्र
उपग्रह चित्र और रात की रोशनी वाले मानचित्र के बीच बदलें।

◆ फ़ोन और टैबलेट, 10 भाषाएँ
फ़ोन और टैबलेट पर, खड़े और आड़े दोनों तरह काम करता है। आपके फ़ोन की भाषा में खुलता है।

◆ हल्का और निजता का सम्मान
कोई खाता नहीं चाहिए। आपका स्थान सिर्फ़ आपके फ़ोन पर इस्तेमाल होता है, किसी सर्वर पर नहीं भेजा जाता।

डेटा स्रोत: पूर्वानुमान NOAA GFS संख्यात्मक मौसम मॉडल से बनते हैं; उपग्रह मानचित्र NASA GIBS से, सीमाएँ Natural Earth से, स्थानों के नाम GeoNames (CC BY 4.0) से। NOAA और NASA इस ऐप का समर्थन या अनुमोदन नहीं करते।

ध्यान दें: पूर्वानुमान स्वचालित रूप से बनते हैं और केवल जानकारी के लिए हैं। सुरक्षा से जुड़े निर्णयों के लिए आधिकारिक मौसम चेतावनियों का पालन करें।

ऐप मुफ़्त है और इसमें विज्ञापन हैं।""",
 caps=[("आप जहाँ हैं", "मानचित्र पर घंटेवार बारिश और बर्फ़"), ("कहीं भी टैप करें", "घंटेवार तापमान, वर्षा और हवा"),
       ("4 दिन आगे तक", "बादल और वर्षा का एनिमेशन"), ("रात्रि मानचित्र", "शहर की रोशनी पर बारिश और बादल")]),
"es": dict(
 title="Boran: Tiempo y Radar",
 short="Nubes, lluvia, nieve y viento hora a hora durante 4 días en un mapa animado.",
 full="""Boran muestra nubes, lluvia, nieve y viento en un mapa animado, hora a hora. Ve de un vistazo cuándo y dónde llegará la lluvia o la nieve.

◆ MAPA DE PRONÓSTICO POR HORAS A 4 DÍAS
Mueve el control deslizante o pulsa ▶ para ver hoy, mañana y los dos días siguientes, y observa cómo avanzan las nubes y la precipitación.

◆ LLUVIA Y NIEVE EN COLORES DISTINTOS
La lluvia se muestra en azul y la nieve en rosa. Cuanto más oscuro, más intensa.

◆ FLUJO DE VIENTO EN VIVO
La dirección y la fuerza del viento aparecen como líneas en movimiento.

◆ AVISO DE PRECIPITACIÓN CADA MAÑANA
Cada mañana a las 07:30 recibes la previsión del día para tu ubicación: cuándo empieza la lluvia o la nieve, cuánto dura y la temperatura. Se desactiva con un toque.

◆ TU UBICACIÓN Y PRONÓSTICO PUNTUAL
La barra superior muestra dónde estás (país · región · localidad). Toca cualquier punto del mapa para ver temperatura, estado del cielo, nubes, precipitación y viento hora a hora.

◆ MAPA SATELITAL Y NOCTURNO
Cambia entre imagen satelital y mapa de luces nocturnas.

◆ MÓVIL Y TABLET, 10 IDIOMAS
Funciona en móviles y tablets, en vertical y horizontal. Se abre en el idioma de tu teléfono.

◆ LIGERA Y RESPETUOSA CON TU PRIVACIDAD
Sin cuentas. Tu ubicación solo se usa en tu teléfono y nunca se envía a ningún servidor.

Fuentes de datos: los pronósticos se generan con el modelo numérico NOAA GFS; mapa satelital de NASA GIBS, fronteras de Natural Earth y nombres de lugares de GeoNames (CC BY 4.0). La NOAA y la NASA no respaldan ni aprueban esta aplicación.

Nota: los pronósticos se generan automáticamente y son solo informativos. Para decisiones de seguridad, sigue los avisos oficiales de tu servicio meteorológico.

La aplicación es gratuita y contiene anuncios.""",
 caps=[("Donde estás", "lluvia y nieve en el mapa, hora a hora"), ("Toca cualquier lugar", "temperatura, lluvia y viento por horas"),
       ("4 días por delante", "nubes y precipitación animadas"), ("Mapa nocturno", "lluvia y nubes sobre las luces")]),
"ar": dict(
 title="بوران: الطقس والرادار",
 short="السحب والمطر والثلج والرياح ساعة بساعة لمدة 4 أيام على خريطة متحركة.",
 full="""يعرض بوران السحب والمطر والثلج والرياح على خريطة متحركة ساعة بساعة. اعرف بنظرة واحدة متى وأين سيأتي المطر أو الثلج.

◆ خريطة توقعات بالساعة لمدة 4 أيام
حرّك المؤشر أو اضغط ▶ لمشاهدة اليوم والغد واليومين التاليين، وتابع حركة السحب والهطول.

◆ المطر والثلج بلونين مختلفين
يظهر المطر باللون الأزرق والثلج باللون الوردي. كلما كان اللون أغمق كان الهطول أشد.

◆ تدفق الرياح المباشر
يظهر اتجاه الرياح وقوتها على شكل خطوط متحركة على الخريطة.

◆ إشعار الهطول كل صباح
كل صباح الساعة 07:30 تصلك توقعات اليوم لموقعك: متى يبدأ المطر أو الثلج، وكم يستمر، ودرجات الحرارة. يمكن إيقافه بلمسة واحدة.

◆ موقعك وتوقعات أي نقطة
يعرض الشريط العلوي مكانك (الدولة · المنطقة · المدينة). اضغط على أي مكان في الخريطة لترى درجة الحرارة والطقس والسحب والهطول والرياح ساعة بساعة.

◆ خريطة الأقمار الصناعية والخريطة الليلية
بدّل بين صور الأقمار الصناعية وخريطة أضواء الليل.

◆ للهاتف والجهاز اللوحي، 10 لغات
يعمل على الهواتف والأجهزة اللوحية عموديًا وأفقيًا، ويفتح بلغة هاتفك.

◆ خفيف ويحترم خصوصيتك
لا حاجة إلى حساب. يُستخدم موقعك على هاتفك فقط ولا يُرسل إلى أي خادم.

مصادر البيانات: التوقعات مستمدة من نموذج الطقس العددي NOAA GFS؛ خريطة الأقمار الصناعية من NASA GIBS، وحدود الدول من Natural Earth، وأسماء الأماكن من GeoNames (CC BY 4.0). لا تؤيد NOAA وNASA هذا التطبيق ولا تعتمدانه.

ملاحظة: التوقعات تُنشأ تلقائيًا وهي للعلم فقط. في القرارات المتعلقة بالسلامة اتّبع التحذيرات الرسمية لهيئة الأرصاد في بلدك.

التطبيق مجاني ويحتوي على إعلانات.""",
 caps=[("حيث أنت", "المطر والثلج على الخريطة ساعة بساعة"), ("اضغط على أي مكان", "الحرارة والمطر والرياح بالساعة"),
       ("4 أيام مقدمًا", "حركة السحب والهطول"), ("الخريطة الليلية", "المطر والسحب فوق أضواء المدن")]),
"fr": dict(
 title="Boran Météo et Radar",
 short="Nuages, pluie, neige et vent heure par heure sur 4 jours, carte animée.",
 full="""Boran affiche les nuages, la pluie, la neige et le vent sur une carte animée, heure par heure. Voyez d'un coup d'œil quand et où arrive la pluie ou la neige.

◆ CARTE DE PRÉVISIONS HORAIRES SUR 4 JOURS
Déplacez le curseur ou appuyez sur ▶ pour aujourd'hui, demain et les deux jours suivants, et suivez les nuages et les précipitations.

◆ PLUIE ET NEIGE DE COULEURS DIFFÉRENTES
La pluie est en bleu, la neige en rose. Plus la couleur est foncée, plus c'est intense.

◆ FLUX DE VENT EN DIRECT
La direction et la force du vent apparaissent sous forme de lignes en mouvement.

◆ NOTIFICATION DE PRÉCIPITATIONS CHAQUE MATIN
Chaque matin à 07:30, la prévision du jour pour votre position : début de la pluie ou de la neige, durée et températures. Désactivable d'un geste.

◆ VOTRE POSITION ET PRÉVISION EN UN POINT
La barre du haut indique où vous êtes (pays · région · ville). Touchez n'importe quel point de la carte pour voir température, temps, nuages, précipitations et vent heure par heure.

◆ CARTE SATELLITE ET DE NUIT
Passez de l'image satellite à la carte des lumières nocturnes.

◆ TÉLÉPHONE ET TABLETTE, 10 LANGUES
Fonctionne sur téléphone et tablette, en portrait et en paysage. S'ouvre dans la langue de votre téléphone.

◆ LÉGÈRE ET RESPECTUEUSE DE LA VIE PRIVÉE
Aucun compte. Votre position n'est utilisée que sur votre téléphone et n'est jamais envoyée à un serveur.

Sources : prévisions issues du modèle numérique NOAA GFS ; carte satellite de NASA GIBS, frontières de Natural Earth, noms de lieux de GeoNames (CC BY 4.0). La NOAA et la NASA ne soutiennent ni n'approuvent cette application.

Remarque : les prévisions sont générées automatiquement et fournies à titre indicatif. Pour toute décision de sécurité, suivez les alertes officielles de votre service météo.

L'application est gratuite et contient des annonces.""",
 caps=[("Là où vous êtes", "pluie et neige heure par heure"), ("Touchez un lieu", "température, pluie et vent par heure"),
       ("4 jours à l'avance", "nuages et précipitations animés"), ("Carte de nuit", "pluie et nuages sur les lumières")]),
"bn": dict(
 title="Boran আবহাওয়া ও রাডার",
 short="অ্যানিমেটেড মানচিত্রে ৪ দিন ধরে ঘণ্টায় ঘণ্টায় মেঘ, বৃষ্টি, তুষার ও বাতাস।",
 full="""Boran অ্যানিমেটেড মানচিত্রে ঘণ্টায় ঘণ্টায় মেঘ, বৃষ্টি, তুষার ও বাতাস দেখায়। এক নজরে দেখুন বৃষ্টি বা তুষার কখন, কোথায় আসছে।

◆ ৪ দিনের ঘণ্টাভিত্তিক পূর্বাভাস মানচিত্র
স্লাইডার সরান বা ▶ চাপুন—আজ, আগামীকাল ও পরের দুই দিনে মেঘ ও বৃষ্টিপাতের গতিপথ দেখুন।

◆ বৃষ্টি ও তুষার আলাদা রঙে
বৃষ্টি নীল আর তুষার গোলাপি রঙে দেখায়। রং যত গাঢ়, বৃষ্টিপাত তত বেশি।

◆ সরাসরি বাতাসের প্রবাহ
বাতাসের দিক ও শক্তি মানচিত্রে চলমান রেখা হিসেবে দেখা যায়।

◆ প্রতিদিন সকালে বৃষ্টিপাতের বিজ্ঞপ্তি
প্রতিদিন সকাল 07:30-এ আপনার এলাকার দিনের পূর্বাভাস: বৃষ্টি বা তুষার কখন শুরু, কতক্ষণ থাকবে, তাপমাত্রা কত। এক ট্যাপেই বন্ধ করা যায়।

◆ আপনার অবস্থান ও নির্দিষ্ট স্থানের পূর্বাভাস
উপরের বারে আপনার অবস্থান দেখায় (দেশ · অঞ্চল · শহর)। মানচিত্রের যেকোনো জায়গায় ট্যাপ করে সেখানকার ঘণ্টাভিত্তিক তাপমাত্রা, আবহাওয়া, মেঘ, বৃষ্টিপাত ও বাতাস দেখুন।

◆ স্যাটেলাইট ও রাতের মানচিত্র
স্যাটেলাইট চিত্র ও রাতের আলোর মানচিত্রের মধ্যে বদল করুন।

◆ ফোন ও ট্যাবলেট, ১০টি ভাষা
ফোন ও ট্যাবলেটে, খাড়া ও আড়াআড়ি দুইভাবেই চলে। আপনার ফোনের ভাষায় খোলে।

◆ হালকা ও গোপনীয়তার প্রতি শ্রদ্ধাশীল
কোনো অ্যাকাউন্ট লাগে না। আপনার অবস্থান শুধু আপনার ফোনেই ব্যবহৃত হয়, কোনো সার্ভারে পাঠানো হয় না।

ডেটার উৎস: পূর্বাভাস NOAA GFS সংখ্যাভিত্তিক আবহাওয়া মডেল থেকে তৈরি; স্যাটেলাইট মানচিত্র NASA GIBS থেকে, সীমানা Natural Earth থেকে, স্থানের নাম GeoNames (CC BY 4.0) থেকে। NOAA ও NASA এই অ্যাপকে সমর্থন বা অনুমোদন করে না।

দ্রষ্টব্য: পূর্বাভাস স্বয়ংক্রিয়ভাবে তৈরি এবং শুধু তথ্যের জন্য। নিরাপত্তা সংক্রান্ত সিদ্ধান্তে সরকারি আবহাওয়া সতর্কতা অনুসরণ করুন।

অ্যাপটি বিনামূল্যে এবং এতে বিজ্ঞাপন আছে।""",
 caps=[("আপনি যেখানে আছেন", "মানচিত্রে ঘণ্টায় ঘণ্টায় বৃষ্টি ও তুষার"), ("যেকোনো জায়গায় ট্যাপ করুন", "ঘণ্টাভিত্তিক তাপমাত্রা, বৃষ্টি ও বাতাস"),
       ("৪ দিন আগে পর্যন্ত", "মেঘ ও বৃষ্টিপাতের অ্যানিমেশন"), ("রাতের মানচিত্র", "শহরের আলোর ওপর বৃষ্টি ও মেঘ")]),
"pt": dict(
 title="Boran Clima e Radar",
 short="Nuvens, chuva, neve e vento hora a hora por 4 dias num mapa animado.",
 full="""O Boran mostra nuvens, chuva, neve e vento num mapa animado, hora a hora. Veja num relance quando e onde vai chover ou nevar.

◆ MAPA DE PREVISÃO POR HORA PARA 4 DIAS
Arraste o controle ou toque em ▶ para ver hoje, amanhã e os dois dias seguintes e acompanhe o movimento das nuvens e da chuva.

◆ CHUVA E NEVE EM CORES DIFERENTES
A chuva aparece em azul e a neve em rosa. Quanto mais escura a cor, mais forte a precipitação.

◆ FLUXO DE VENTO AO VIVO
A direção e a força do vento aparecem como linhas em movimento no mapa.

◆ NOTIFICAÇÃO DE CHUVA TODA MANHÃ
Toda manhã às 07:30 você recebe a previsão do dia para sua localização: quando a chuva ou a neve começa, quanto tempo dura e a temperatura. Desative com um toque.

◆ SUA LOCALIZAÇÃO E PREVISÃO EM QUALQUER PONTO
A barra superior mostra onde você está (país · estado · cidade). Toque em qualquer lugar do mapa para ver temperatura, condição do tempo, nuvens, chuva e vento hora a hora.

◆ MAPA DE SATÉLITE E NOTURNO
Alterne entre imagem de satélite e mapa das luzes noturnas.

◆ CELULAR E TABLET, 10 IDIOMAS
Funciona em celulares e tablets, na vertical e na horizontal. Abre no idioma do seu telefone.

◆ LEVE E RESPEITA SUA PRIVACIDADE
Sem conta. Sua localização é usada só no seu telefone e nunca é enviada a um servidor.

Fontes de dados: previsões geradas pelo modelo numérico NOAA GFS; mapa de satélite da NASA GIBS, fronteiras da Natural Earth e nomes de lugares do GeoNames (CC BY 4.0). A NOAA e a NASA não endossam nem aprovam este app.

Observação: as previsões são geradas automaticamente e são apenas informativas. Para decisões de segurança, siga os alertas oficiais do serviço meteorológico do seu país.

O app é gratuito e contém anúncios.""",
 caps=[("Onde você está", "chuva e neve no mapa, hora a hora"), ("Toque em qualquer lugar", "temperatura, chuva e vento por hora"),
       ("4 dias à frente", "nuvens e chuva animadas"), ("Mapa noturno", "chuva e nuvens sobre as luzes")]),
"ru": dict(
 title="Боран: погода и радар",
 short="Облака, дождь, снег и ветер по часам на 4 дня на анимированной карте.",
 full="""Боран показывает облака, дождь, снег и ветер на анимированной карте по часам. С одного взгляда видно, когда и где пойдёт дождь или снег.

◆ КАРТА ПОЧАСОВОГО ПРОГНОЗА НА 4 ДНЯ
Двигайте ползунок или нажмите ▶, чтобы увидеть сегодня, завтра и следующие два дня, и следите за движением облаков и осадков.

◆ ДОЖДЬ И СНЕГ РАЗНЫМИ ЦВЕТАМИ
Дождь показан синим, снег — розовым. Чем темнее цвет, тем сильнее осадки.

◆ ЖИВОЙ ПОТОК ВЕТРА
Направление и сила ветра видны как движущиеся линии на карте.

◆ УТРЕННЕЕ УВЕДОМЛЕНИЕ ОБ ОСАДКАХ
Каждое утро в 07:30 — прогноз на день для вашего места: когда начнётся дождь или снег, сколько продлится и какая будет температура. Отключается одним касанием.

◆ ВАШЕ МЕСТО И ПРОГНОЗ В ЛЮБОЙ ТОЧКЕ
В верхней строке видно, где вы находитесь (страна · регион · город). Нажмите на любое место карты, чтобы увидеть почасовую температуру, погоду, облачность, осадки и ветер.

◆ СПУТНИКОВАЯ И НОЧНАЯ КАРТА
Переключайтесь между спутниковым снимком и картой ночных огней.

◆ ТЕЛЕФОН И ПЛАНШЕТ, 10 ЯЗЫКОВ
Работает на телефонах и планшетах, вертикально и горизонтально. Открывается на языке вашего телефона.

◆ ЛЁГКОЕ И УВАЖАЕТ КОНФИДЕНЦИАЛЬНОСТЬ
Аккаунт не нужен. Ваше местоположение используется только на телефоне и никуда не отправляется.

Источники данных: прогнозы строятся по численной модели NOAA GFS; спутниковая карта — NASA GIBS, границы — Natural Earth, названия мест — GeoNames (CC BY 4.0). NOAA и NASA не поддерживают и не одобряют это приложение.

Примечание: прогнозы создаются автоматически и носят информационный характер. В вопросах безопасности руководствуйтесь официальными предупреждениями метеослужбы.

Приложение бесплатное и содержит рекламу.""",
 caps=[("Там, где вы", "дождь и снег на карте по часам"), ("Нажмите на любое место", "почасовая температура, осадки, ветер"),
       ("На 4 дня вперёд", "анимация облаков и осадков"), ("Ночная карта", "дождь и облака над огнями городов")]),
}

# 1.2.5: kısa ve tam açıklama store_listing.py'den (güncel özellikler)
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from store_listing import L as _L
for _k in T:
    T[_k]["short"], T[_k]["full"] = _L[_k]["short"], _L[_k]["full"]

if __name__ == "__main__":
    out = sys.argv[1]
    os.makedirs(os.path.join(out, "diller"), exist_ok=True)
    md = ["# Boran – Play Store mağaza metinleri (10 dil)\n",
          "Play Console → Ana mağaza girişi → **Çevirileri yönet → Kendi çevirilerimi ekle** → dili seç → aşağıdaki ad / kısa açıklama / tam açıklamayı yapıştır.",
          "Her dilin ekran görüntüleri `diller/<kod>/` klasöründe.\n"]
    for k, v in T.items():
        assert len(v["title"]) <= 30, (k, len(v["title"]))
        assert len(v["short"]) <= 80, (k, len(v["short"]))
        assert len(v["full"]) <= 4000, (k, len(v["full"]))
        md += [f"\n---\n\n## {k} · Play dil kodu: `{PLAY[k]}`\n", f"**Ad** ({len(v['title'])}/30)\n```\n{v['title']}\n```",
               f"**Kısa açıklama** ({len(v['short'])}/80)\n```\n{v['short']}\n```", f"**Tam açıklama** ({len(v['full'])}/4000)\n```\n{v['full']}\n```"]
        with open(os.path.join(out, "diller", f"{k}.txt"), "w", encoding="utf-8") as f:
            f.write(f"{v['title']}\n\n{v['short']}\n\n{v['full']}\n")
    with open(os.path.join(out, "MAGAZA-DILLER.md"), "w", encoding="utf-8") as f:
        f.write("\n".join(md) + "\n")
    print("ok")
