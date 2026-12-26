"""Mağaza metinleri 1.2.5 (10 dil): kısa açıklama, tam açıklama, sürüm notu. Ad (title) store_texts.py'den gelir.
Play: kısa ≤ 80, tam ≤ 4000, sürüm notu ≤ 500. App Store: tanıtım metni ≤ 170, açıklama ≤ 4000, yenilikler ≤ 4000.
"""
L = {}

L["tr"] = dict(
short="Yağmur, kar ve rüzgar saat saat haritada. Canlı kamera, şimşek ve bildirim.",
notes="Sürüm 1.2.5: Avrupa ve ABD hava modelleri birleştirildi, daha isabetli tahmin; Türkiye ve çevresi için 5 gün ayrıntılı tahmin; sade ve okunur harita, ince bulut görünümü; açılışta anında görünen saatlik tahmin; konum ve bildirim izni girişte; kararlılık düzeltmeleri.",
full="""Boran; yağmuru, karı, bulutları ve rüzgarı harita üzerinde saat saat gösterir. Yağışın ne zaman, nereye geleceğini tek bakışta görün.

★ YENİ – SÜRÜM 1.2.5
• Daha isabetli tahmin: Avrupa ve ABD hava modelleri birlikte kullanılıyor.
• Türkiye ve çevresi için 5 gün boyunca ayrıntılı (yaklaşık 7 km) tahmin.
• Daha sade, okunur ekran; ince ve sakin bulut görünümü.
• Saatlik tahmin açılışta anında görünür.

◆ SAAT SAAT 4 GÜNLÜK HARİTA
Zaman çubuğunu parmağınızla kaydırın; bugün, yarın ve sonraki iki gün boyunca yağmurun, karın ve bulutların nasıl ilerlediğini görün.

◆ YAĞMUR VE KAR AYRI RENKTE
Yağmur maviyle, kar pembeyle gösterilir. Renk koyulaştıkça yağış şiddetlenir.

◆ CANLI KAMERALAR
Dünyanın dört bir yanından 2.300'den fazla canlı kamera: gökyüzünün şu an nasıl olduğunu kendi gözünüzle görün.

◆ ŞİMŞEK HARİTASI
Avrupa, Afrika ve Orta Doğu'da son dakikalarda çakan yıldırımlar haritada.

◆ HER SABAH BİLDİRİM
Her sabah 07:30'da bulunduğunuz yer için günün planı: yağmur ya da kar ne zaman başlıyor, ne kadar sürüyor, sıcaklık kaç derece. Tek dokunuşla kapatılabilir.

◆ BULUNDUĞUNUZ YERİN TAHMİNİ
Konumunuz otomatik bulunur. Saatlik sıcaklık, hissedilen sıcaklık, rüzgar ve hamle, nem, fırtına riski, gün doğumu, gün batımı ve ay evresi.

◆ ŞEHİR SICAKLIKLARI VE RÜZGAR AKIŞI
Haritada şehirlerin sıcaklığı ve rüzgarın yönünü, gücünü gösteren akan çizgiler.

◆ UYDU VE GECE HARİTASI
Uydu görüntüsü ile şehir ışıklı gece haritası arasında geçiş yapın; akşam olunca gece görünümü kendiliğinden açılır.

◆ TELEFON VE TABLET, 10 DİL
Telefonunuzun dilinde açılır. Hesap gerekmez; konumunuz yalnızca telefonunuzda kullanılır, hiçbir sunucuya gönderilmez.

Veri kaynakları: NOAA GFS; © ECMWF açık veri (CC BY 4.0); Deutscher Wetterdienst ICON-EU (CC BY 4.0); şimşek © EUMETSAT; uydu haritası NASA GIBS; sınırlar Natural Earth; yer adları GeoNames (CC BY 4.0). Canlı yayınlar sahiplerine aittir. Bu kurumlar uygulamayı desteklemez veya onaylamaz.

Not: Tahminler otomatik üretilir ve bilgilendirme amaçlıdır. Can ve mal güvenliğini ilgilendiren durumlarda resmi meteoroloji uyarılarını esas alın.

Uygulama ücretsizdir ve reklam içerir.""")

L["en"] = dict(
short="Rain, snow and wind hour by hour on a map. Live cams, lightning and alerts.",
notes="Version 1.2.5: European and US weather models combined for a more accurate forecast; detailed 5-day forecast for Turkey and the surrounding region; a cleaner, easier-to-read map with lighter clouds; hourly forecast appears instantly on launch; location and notification permission asked at start; stability fixes.",
full="""Boran shows rain, snow, clouds and wind on a map, hour by hour. See at a glance when and where the rain or snow is coming.

★ NEW IN VERSION 1.2.5
• More accurate forecasts: European and US weather models are now combined.
• Detailed (about 7 km) 5-day forecast for Turkey and the surrounding region.
• A cleaner, easier-to-read screen with light, calm clouds.
• The hourly forecast appears instantly when you open the app.

◆ 4-DAY HOURLY MAP
Drag the time bar with your finger and watch rain, snow and clouds move through today, tomorrow and the next two days.

◆ RAIN AND SNOW IN DIFFERENT COLORS
Rain is blue, snow is pink. The darker the color, the heavier the precipitation.

◆ LIVE CAMERAS
More than 2,300 live cameras around the world: see what the sky looks like right now with your own eyes.

◆ LIGHTNING MAP
Lightning strikes from the last few minutes across Europe, Africa and the Middle East.

◆ MORNING NOTIFICATION
Every morning at 07:30, the day's outlook for your location: when rain or snow starts, how long it lasts and the temperature range. Turn it off with one tap.

◆ FORECAST FOR WHERE YOU ARE
Your location is found automatically. Hourly temperature, feels-like, wind and gusts, humidity, storm risk, sunrise, sunset and moon phase.

◆ CITY TEMPERATURES AND WIND FLOW
City temperatures on the map and flowing lines that show wind direction and strength.

◆ SATELLITE AND NIGHT MAP
Switch between satellite imagery and a night map with city lights; the night view turns on by itself in the evening.

◆ PHONE AND TABLET, 10 LANGUAGES
Opens in your phone's language. No account needed; your location is used only on your phone and is never sent to a server.

Data sources: NOAA GFS; © ECMWF open data (CC BY 4.0); Deutscher Wetterdienst ICON-EU (CC BY 4.0); lightning © EUMETSAT; satellite map NASA GIBS; borders Natural Earth; place names GeoNames (CC BY 4.0). Live streams belong to their owners. These organisations do not endorse or approve this app.

Note: forecasts are generated automatically and are for information only. For safety-critical decisions, follow your national weather service's official warnings.

The app is free and contains ads.""")

L["zh"] = dict(
short="地图逐小时显示雨、雪和风。实时摄像头、闪电地图和每日提醒。",
notes="1.2.5 版：结合欧洲和美国天气模式，预报更准确；土耳其及周边地区 5 天精细预报；更简洁易读的地图和更轻薄的云层；启动即显示逐小时预报；启动时请求位置和通知权限；稳定性修复。",
full="""Boran 在地图上逐小时显示雨、雪、云和风。一眼看清雨雪何时、何地到来。

★ 1.2.5 版新功能
• 预报更准确：现在结合欧洲和美国的天气模式。
• 土耳其及周边地区 5 天精细（约 7 公里）预报。
• 更简洁易读的界面，云层轻薄柔和。
• 打开应用即可立即看到逐小时预报。

◆ 4 天逐小时地图
用手指拖动时间条，查看今天、明天和之后两天雨、雪和云的移动。

◆ 雨和雪用不同颜色
雨为蓝色，雪为粉色。颜色越深，降水越强。

◆ 实时摄像头
全球 2,300 多个实时摄像头：亲眼看看此刻的天空。

◆ 闪电地图
显示欧洲、非洲和中东最近几分钟的雷击。

◆ 每日早晨提醒
每天早上 07:30 推送您所在地当天的天气：雨雪何时开始、持续多久以及气温范围。一键即可关闭。

◆ 您所在地的预报
自动获取位置。逐小时气温、体感温度、风和阵风、湿度、风暴风险、日出日落和月相。

◆ 城市气温和风流
地图上显示城市气温，流动线条显示风向和风力。

◆ 卫星与夜间地图
在卫星图像和城市灯光夜间地图之间切换；傍晚自动切换到夜间视图。

◆ 手机和平板，10 种语言
以手机语言打开。无需账号；位置仅在您的手机上使用，不会发送到任何服务器。

数据来源：NOAA GFS；© ECMWF 开放数据（CC BY 4.0）；德国气象局 ICON-EU（CC BY 4.0）；闪电 © EUMETSAT；卫星地图 NASA GIBS；边界 Natural Earth；地名 GeoNames（CC BY 4.0）。直播内容归其所有者。上述机构不认可或支持本应用。

注意：预报自动生成，仅供参考。涉及人身和财产安全时，请以官方气象预警为准。

本应用免费并含有广告。""")

L["hi"] = dict(
short="नक्शे पर घंटे-दर-घंटे बारिश, बर्फ़ और हवा। लाइव कैमरे, बिजली और अलर्ट।",
notes="संस्करण 1.2.5: यूरोपीय और अमेरिकी मौसम मॉडल मिलाकर अधिक सटीक पूर्वानुमान; तुर्की और आसपास के क्षेत्र के लिए 5 दिन का विस्तृत पूर्वानुमान; साफ़ और आसान नक्शा, हल्के बादल; खुलते ही घंटेवार पूर्वानुमान; शुरुआत में स्थान और सूचना अनुमति; स्थिरता सुधार।",
full="""Boran नक्शे पर बारिश, बर्फ़, बादल और हवा घंटे-दर-घंटे दिखाता है। एक नज़र में देखें कि बारिश या बर्फ़ कब और कहाँ आ रही है।

★ संस्करण 1.2.5 में नया
• अधिक सटीक पूर्वानुमान: अब यूरोपीय और अमेरिकी मौसम मॉडल एक साथ।
• तुर्की और आसपास के क्षेत्र के लिए 5 दिन का विस्तृत (लगभग 7 किमी) पूर्वानुमान।
• साफ़, पढ़ने में आसान स्क्रीन और हल्के, शांत बादल।
• ऐप खोलते ही घंटेवार पूर्वानुमान तुरंत दिखता है।

◆ 4 दिन का घंटेवार नक्शा
उंगली से समय पट्टी खिसकाएँ और आज, कल और अगले दो दिनों में बारिश, बर्फ़ और बादलों की चाल देखें।

◆ बारिश और बर्फ़ अलग रंग में
बारिश नीली, बर्फ़ गुलाबी। रंग जितना गहरा, वर्षा उतनी तेज़।

◆ लाइव कैमरे
दुनिया भर के 2,300 से अधिक लाइव कैमरे: अभी आसमान कैसा है, अपनी आँखों से देखें।

◆ बिजली का नक्शा
यूरोप, अफ़्रीका और मध्य पूर्व में पिछले कुछ मिनटों में गिरी बिजली।

◆ सुबह की सूचना
हर सुबह 07:30 बजे आपके स्थान का दिन भर का हाल: बारिश या बर्फ़ कब शुरू होगी, कितनी देर रहेगी और तापमान कितना होगा। एक टैप से बंद करें।

◆ आपके स्थान का पूर्वानुमान
स्थान अपने आप मिलता है। घंटेवार तापमान, महसूस होने वाला तापमान, हवा और झोंके, नमी, तूफ़ान का जोखिम, सूर्योदय, सूर्यास्त और चंद्रमा।

◆ शहरों का तापमान और हवा का प्रवाह
नक्शे पर शहरों का तापमान और हवा की दिशा व ताकत दिखाती बहती रेखाएँ।

◆ उपग्रह और रात का नक्शा
उपग्रह चित्र और शहर की रोशनी वाले रात के नक्शे के बीच बदलें; शाम को रात का दृश्य अपने आप चालू होता है।

◆ फ़ोन और टैबलेट, 10 भाषाएँ
आपके फ़ोन की भाषा में खुलता है। कोई खाता नहीं चाहिए; आपका स्थान केवल आपके फ़ोन पर उपयोग होता है, किसी सर्वर पर नहीं भेजा जाता।

डेटा स्रोत: NOAA GFS; © ECMWF ओपन डेटा (CC BY 4.0); Deutscher Wetterdienst ICON-EU (CC BY 4.0); बिजली © EUMETSAT; उपग्रह नक्शा NASA GIBS; सीमाएँ Natural Earth; स्थान नाम GeoNames (CC BY 4.0)। लाइव प्रसारण उनके मालिकों के हैं। ये संस्थाएँ इस ऐप का समर्थन या अनुमोदन नहीं करतीं।

नोट: पूर्वानुमान स्वचालित रूप से बनते हैं और केवल जानकारी के लिए हैं। सुरक्षा से जुड़े मामलों में आधिकारिक मौसम चेतावनियों का पालन करें।

ऐप मुफ़्त है और इसमें विज्ञापन हैं।""")

L["es"] = dict(
short="Lluvia, nieve y viento hora a hora en un mapa. Cámaras, rayos y avisos.",
notes="Versión 1.2.5: modelos meteorológicos europeo y estadounidense combinados para un pronóstico más preciso; pronóstico detallado de 5 días para Turquía y su entorno; mapa más limpio y legible con nubes más ligeras; pronóstico por horas al instante al abrir; permisos de ubicación y notificaciones al inicio; mejoras de estabilidad.",
full="""Boran muestra la lluvia, la nieve, las nubes y el viento en un mapa, hora a hora. Ve de un vistazo cuándo y dónde llegará la lluvia o la nieve.

★ NOVEDADES DE LA VERSIÓN 1.2.5
• Pronósticos más precisos: ahora se combinan los modelos meteorológicos europeo y estadounidense.
• Pronóstico detallado (unos 7 km) de 5 días para Turquía y su entorno.
• Pantalla más limpia y legible, con nubes ligeras y tranquilas.
• El pronóstico por horas aparece al instante al abrir la app.

◆ MAPA POR HORAS DE 4 DÍAS
Desliza la barra de tiempo con el dedo y mira cómo avanzan la lluvia, la nieve y las nubes hoy, mañana y los dos días siguientes.

◆ LLUVIA Y NIEVE EN COLORES DISTINTOS
La lluvia es azul y la nieve rosa. Cuanto más oscuro el color, más intensa la precipitación.

◆ CÁMARAS EN DIRECTO
Más de 2.300 cámaras en directo de todo el mundo: mira con tus propios ojos cómo está el cielo ahora.

◆ MAPA DE RAYOS
Rayos de los últimos minutos en Europa, África y Oriente Medio.

◆ AVISO CADA MAÑANA
Cada mañana a las 07:30, el plan del día para tu ubicación: cuándo empieza la lluvia o la nieve, cuánto dura y qué temperatura hará. Se desactiva con un toque.

◆ PRONÓSTICO PARA TU UBICACIÓN
Tu ubicación se detecta automáticamente. Temperatura por horas, sensación térmica, viento y ráfagas, humedad, riesgo de tormenta, salida y puesta del sol y fase lunar.

◆ TEMPERATURAS DE CIUDADES Y FLUJO DEL VIENTO
Temperaturas de las ciudades en el mapa y líneas que muestran la dirección y la fuerza del viento.

◆ MAPA SATELITAL Y NOCTURNO
Cambia entre imagen satelital y mapa nocturno con las luces de las ciudades; la vista nocturna se activa sola al anochecer.

◆ TELÉFONO Y TABLET, 10 IDIOMAS
Se abre en el idioma de tu teléfono. Sin cuenta; tu ubicación solo se usa en tu teléfono y nunca se envía a ningún servidor.

Fuentes de datos: NOAA GFS; © ECMWF datos abiertos (CC BY 4.0); Deutscher Wetterdienst ICON-EU (CC BY 4.0); rayos © EUMETSAT; mapa satelital NASA GIBS; fronteras Natural Earth; nombres de lugares GeoNames (CC BY 4.0). Las transmisiones pertenecen a sus propietarios. Estas organizaciones no respaldan ni aprueban esta app.

Nota: los pronósticos se generan automáticamente y son solo informativos. En situaciones de seguridad, sigue los avisos oficiales de tu servicio meteorológico.

La app es gratuita y contiene anuncios.""")

L["ar"] = dict(
short="المطر والثلج والرياح ساعة بساعة على الخريطة. كاميرات مباشرة وبرق وتنبيهات.",
notes="الإصدار 1.2.5: دمج النماذج الجوية الأوروبية والأمريكية لتوقعات أدق؛ توقعات مفصلة لمدة 5 أيام لتركيا والمنطقة المحيطة؛ خريطة أبسط وأوضح مع غيوم أخف؛ التوقعات بالساعة تظهر فور الفتح؛ طلب إذن الموقع والإشعارات عند البدء؛ إصلاحات للثبات.",
full="""يعرض Boran المطر والثلج والسحب والرياح على الخريطة ساعة بساعة. اعرف بنظرة واحدة متى وأين سيأتي المطر أو الثلج.

★ الجديد في الإصدار 1.2.5
• توقعات أدق: دمج النماذج الجوية الأوروبية والأمريكية معًا.
• توقعات مفصلة (نحو 7 كم) لمدة 5 أيام لتركيا والمنطقة المحيطة.
• شاشة أبسط وأسهل قراءة مع سحب خفيفة وهادئة.
• تظهر التوقعات بالساعة فور فتح التطبيق.

◆ خريطة بالساعة لأربعة أيام
اسحب شريط الوقت بإصبعك وشاهد حركة المطر والثلج والسحب اليوم وغدًا واليومين التاليين.

◆ المطر والثلج بلونين مختلفين
المطر بالأزرق والثلج بالوردي. كلما كان اللون أغمق كان الهطول أشد.

◆ كاميرات مباشرة
أكثر من 2,300 كاميرا مباشرة حول العالم: شاهد السماء الآن بعينيك.

◆ خريطة البرق
صواعق آخر الدقائق في أوروبا وأفريقيا والشرق الأوسط.

◆ إشعار كل صباح
كل صباح الساعة 07:30 توقعات اليوم لموقعك: متى يبدأ المطر أو الثلج، وكم يستمر، ودرجة الحرارة. يمكن إيقافه بلمسة واحدة.

◆ توقعات موقعك
يُحدَّد موقعك تلقائيًا. درجة الحرارة بالساعة، والإحساس الحراري، والرياح والهبات، والرطوبة، وخطر العواصف، والشروق والغروب وطور القمر.

◆ درجات حرارة المدن وتدفق الرياح
درجات حرارة المدن على الخريطة وخطوط متحركة تبيّن اتجاه الرياح وقوتها.

◆ خريطة الأقمار الصناعية والخريطة الليلية
بدّل بين صور الأقمار الصناعية وخريطة ليلية بأضواء المدن؛ يتفعّل العرض الليلي تلقائيًا في المساء.

◆ الهاتف والجهاز اللوحي، 10 لغات
يفتح بلغة هاتفك. لا حاجة إلى حساب؛ يُستخدم موقعك على هاتفك فقط ولا يُرسل إلى أي خادم.

مصادر البيانات: NOAA GFS؛ © ECMWF بيانات مفتوحة (CC BY 4.0)؛ Deutscher Wetterdienst ICON-EU (CC BY 4.0)؛ البرق © EUMETSAT؛ خريطة الأقمار الصناعية NASA GIBS؛ الحدود Natural Earth؛ أسماء الأماكن GeoNames (CC BY 4.0). البث المباشر ملك لأصحابه. هذه الجهات لا تدعم التطبيق ولا تقرّه.

ملاحظة: تُنشأ التوقعات تلقائيًا وهي للمعلومات فقط. في الأمور المتعلقة بالسلامة اتبع التحذيرات الرسمية للأرصاد الجوية.

التطبيق مجاني ويحتوي على إعلانات.""")

L["fr"] = dict(
short="Pluie, neige et vent heure par heure sur une carte. Caméras, éclairs, alertes.",
notes="Version 1.2.5 : modèles météo européen et américain combinés pour des prévisions plus précises ; prévisions détaillées sur 5 jours pour la Turquie et sa région ; carte plus épurée et lisible, nuages plus légers ; prévisions horaires affichées dès l'ouverture ; autorisations de localisation et de notification au démarrage ; corrections de stabilité.",
full="""Boran affiche la pluie, la neige, les nuages et le vent sur une carte, heure par heure. Voyez d'un coup d'œil quand et où la pluie ou la neige arrive.

★ NOUVEAUTÉS DE LA VERSION 1.2.5
• Prévisions plus précises : les modèles météo européen et américain sont désormais combinés.
• Prévisions détaillées (environ 7 km) sur 5 jours pour la Turquie et sa région.
• Écran plus épuré et lisible, nuages légers et calmes.
• Les prévisions horaires s'affichent dès l'ouverture.

◆ CARTE HORAIRE SUR 4 JOURS
Faites glisser la barre du temps et regardez la pluie, la neige et les nuages avancer aujourd'hui, demain et les deux jours suivants.

◆ PLUIE ET NEIGE EN COULEURS DIFFÉRENTES
La pluie est bleue, la neige rose. Plus la couleur est foncée, plus les précipitations sont fortes.

◆ CAMÉRAS EN DIRECT
Plus de 2 300 caméras en direct dans le monde : voyez le ciel en ce moment, de vos propres yeux.

◆ CARTE DES ÉCLAIRS
Les éclairs des dernières minutes en Europe, en Afrique et au Moyen-Orient.

◆ NOTIFICATION CHAQUE MATIN
Chaque matin à 07:30, le programme de la journée pour votre position : quand la pluie ou la neige commence, combien de temps elle dure et la température. Désactivable d'un geste.

◆ PRÉVISIONS POUR VOTRE POSITION
Votre position est trouvée automatiquement. Température heure par heure, ressenti, vent et rafales, humidité, risque d'orage, lever et coucher du soleil, phase de la lune.

◆ TEMPÉRATURES DES VILLES ET FLUX DU VENT
Températures des villes sur la carte et lignes animées montrant la direction et la force du vent.

◆ CARTE SATELLITE ET DE NUIT
Passez de l'image satellite à la carte de nuit avec les lumières des villes ; la vue de nuit s'active seule le soir.

◆ TÉLÉPHONE ET TABLETTE, 10 LANGUES
S'ouvre dans la langue de votre téléphone. Aucun compte ; votre position n'est utilisée que sur votre téléphone et n'est jamais envoyée à un serveur.

Sources des données : NOAA GFS ; © ECMWF données ouvertes (CC BY 4.0) ; Deutscher Wetterdienst ICON-EU (CC BY 4.0) ; éclairs © EUMETSAT ; carte satellite NASA GIBS ; frontières Natural Earth ; noms de lieux GeoNames (CC BY 4.0). Les flux en direct appartiennent à leurs propriétaires. Ces organismes ne soutiennent ni n'approuvent cette application.

Remarque : les prévisions sont générées automatiquement et sont fournies à titre indicatif. Pour toute question de sécurité, suivez les alertes officielles de votre service météo.

L'application est gratuite et contient des publicités.""")

L["bn"] = dict(
short="মানচিত্রে ঘণ্টায় ঘণ্টায় বৃষ্টি, তুষার ও বাতাস। লাইভ ক্যামেরা ও বজ্রপাত।",
notes="সংস্করণ 1.2.5: ইউরোপীয় ও মার্কিন আবহাওয়া মডেল মিলিয়ে আরও নির্ভুল পূর্বাভাস; তুরস্ক ও আশপাশের অঞ্চলের জন্য ৫ দিনের বিস্তারিত পূর্বাভাস; পরিচ্ছন্ন, সহজপাঠ্য মানচিত্র ও হালকা মেঘ; খোলার সাথে সাথে ঘণ্টাভিত্তিক পূর্বাভাস; শুরুতেই অবস্থান ও বিজ্ঞপ্তির অনুমতি; স্থিতিশীলতা সংশোধন।",
full="""Boran মানচিত্রে বৃষ্টি, তুষার, মেঘ ও বাতাস ঘণ্টায় ঘণ্টায় দেখায়। এক নজরে দেখুন বৃষ্টি বা তুষার কখন, কোথায় আসছে।

★ সংস্করণ 1.2.5-এ নতুন
• আরও নির্ভুল পূর্বাভাস: এখন ইউরোপীয় ও মার্কিন আবহাওয়া মডেল একসাথে।
• তুরস্ক ও আশপাশের অঞ্চলের জন্য ৫ দিনের বিস্তারিত (প্রায় ৭ কিমি) পূর্বাভাস।
• আরও পরিচ্ছন্ন, সহজপাঠ্য পর্দা এবং হালকা, শান্ত মেঘ।
• অ্যাপ খোলার সাথে সাথে ঘণ্টাভিত্তিক পূর্বাভাস দেখা যায়।

◆ ৪ দিনের ঘণ্টাভিত্তিক মানচিত্র
আঙুল দিয়ে সময়ের দণ্ড সরান এবং আজ, কাল ও পরের দুই দিনে বৃষ্টি, তুষার ও মেঘের চলাচল দেখুন।

◆ বৃষ্টি ও তুষার আলাদা রঙে
বৃষ্টি নীল, তুষার গোলাপি। রং যত গাঢ়, বৃষ্টিপাত তত বেশি।

◆ লাইভ ক্যামেরা
বিশ্বজুড়ে ২,৩০০-র বেশি লাইভ ক্যামেরা: এই মুহূর্তে আকাশ কেমন, নিজের চোখে দেখুন।

◆ বজ্রপাতের মানচিত্র
ইউরোপ, আফ্রিকা ও মধ্যপ্রাচ্যে গত কয়েক মিনিটের বজ্রপাত।

◆ প্রতিদিন সকালে বিজ্ঞপ্তি
প্রতিদিন সকাল ০৭:৩০-এ আপনার অবস্থানের দিনের পূর্বাভাস: বৃষ্টি বা তুষার কখন শুরু, কতক্ষণ চলবে এবং তাপমাত্রা কত। এক ট্যাপে বন্ধ করা যায়।

◆ আপনার অবস্থানের পূর্বাভাস
অবস্থান স্বয়ংক্রিয়ভাবে পাওয়া যায়। ঘণ্টাভিত্তিক তাপমাত্রা, অনুভূত তাপমাত্রা, বাতাস ও দমকা হাওয়া, আর্দ্রতা, ঝড়ের ঝুঁকি, সূর্যোদয়, সূর্যাস্ত ও চাঁদের অবস্থা।

◆ শহরের তাপমাত্রা ও বাতাসের প্রবাহ
মানচিত্রে শহরের তাপমাত্রা এবং বাতাসের দিক ও শক্তি দেখানো প্রবাহিত রেখা।

◆ উপগ্রহ ও রাতের মানচিত্র
উপগ্রহ চিত্র ও শহরের আলোসহ রাতের মানচিত্রের মধ্যে বদল করুন; সন্ধ্যায় রাতের দৃশ্য নিজে থেকেই চালু হয়।

◆ ফোন ও ট্যাবলেট, ১০টি ভাষা
আপনার ফোনের ভাষায় খোলে। কোনো অ্যাকাউন্ট লাগে না; আপনার অবস্থান শুধু ফোনেই ব্যবহৃত হয়, কোনো সার্ভারে পাঠানো হয় না।

ডেটার উৎস: NOAA GFS; © ECMWF ওপেন ডেটা (CC BY 4.0); Deutscher Wetterdienst ICON-EU (CC BY 4.0); বজ্রপাত © EUMETSAT; উপগ্রহ মানচিত্র NASA GIBS; সীমানা Natural Earth; স্থানের নাম GeoNames (CC BY 4.0)। লাইভ সম্প্রচার তাদের মালিকদের। এই প্রতিষ্ঠানগুলো অ্যাপটিকে সমর্থন বা অনুমোদন করে না।

দ্রষ্টব্য: পূর্বাভাস স্বয়ংক্রিয়ভাবে তৈরি এবং শুধু তথ্যের জন্য। নিরাপত্তা-সংক্রান্ত বিষয়ে সরকারি আবহাওয়া সতর্কতা অনুসরণ করুন।

অ্যাপটি বিনামূল্যে এবং এতে বিজ্ঞাপন আছে।""")

L["pt"] = dict(
short="Chuva, neve e vento hora a hora no mapa. Câmeras ao vivo, raios e alertas.",
notes="Versão 1.2.5: modelos meteorológicos europeu e americano combinados para uma previsão mais precisa; previsão detalhada de 5 dias para a Turquia e região; mapa mais limpo e legível com nuvens mais leves; previsão por hora instantânea ao abrir; permissões de localização e notificação no início; correções de estabilidade.",
full="""O Boran mostra chuva, neve, nuvens e vento no mapa, hora a hora. Veja num relance quando e onde a chuva ou a neve vai chegar.

★ NOVIDADES DA VERSÃO 1.2.5
• Previsões mais precisas: os modelos meteorológicos europeu e americano agora são combinados.
• Previsão detalhada (cerca de 7 km) de 5 dias para a Turquia e região.
• Tela mais limpa e fácil de ler, com nuvens leves e tranquilas.
• A previsão por hora aparece na hora ao abrir o app.

◆ MAPA POR HORA DE 4 DIAS
Arraste a barra de tempo com o dedo e veja a chuva, a neve e as nuvens avançarem hoje, amanhã e nos dois dias seguintes.

◆ CHUVA E NEVE EM CORES DIFERENTES
A chuva é azul e a neve é rosa. Quanto mais escura a cor, mais forte a precipitação.

◆ CÂMERAS AO VIVO
Mais de 2.300 câmeras ao vivo pelo mundo: veja como está o céu agora com seus próprios olhos.

◆ MAPA DE RAIOS
Raios dos últimos minutos na Europa, na África e no Oriente Médio.

◆ NOTIFICAÇÃO TODA MANHÃ
Toda manhã às 07:30, a previsão do dia para sua localização: quando a chuva ou a neve começa, quanto tempo dura e a temperatura. Desative com um toque.

◆ PREVISÃO PARA ONDE VOCÊ ESTÁ
Sua localização é encontrada automaticamente. Temperatura por hora, sensação térmica, vento e rajadas, umidade, risco de tempestade, nascer e pôr do sol e fase da lua.

◆ TEMPERATURA DAS CIDADES E FLUXO DO VENTO
Temperaturas das cidades no mapa e linhas animadas que mostram a direção e a força do vento.

◆ MAPA DE SATÉLITE E NOTURNO
Alterne entre imagem de satélite e mapa noturno com as luzes das cidades; a visão noturna liga sozinha à noite.

◆ CELULAR E TABLET, 10 IDIOMAS
Abre no idioma do seu celular. Sem conta; sua localização é usada só no seu celular e nunca é enviada a nenhum servidor.

Fontes de dados: NOAA GFS; © ECMWF dados abertos (CC BY 4.0); Deutscher Wetterdienst ICON-EU (CC BY 4.0); raios © EUMETSAT; mapa de satélite NASA GIBS; fronteiras Natural Earth; nomes de lugares GeoNames (CC BY 4.0). As transmissões pertencem aos seus donos. Essas instituições não endossam nem aprovam este app.

Observação: as previsões são geradas automaticamente e servem apenas para informação. Em questões de segurança, siga os alertas oficiais do serviço meteorológico.

O app é gratuito e contém anúncios.""")

L["ru"] = dict(
short="Дождь, снег и ветер по часам на карте. Веб-камеры, молнии и уведомления.",
notes="Версия 1.2.5: объединены европейская и американская погодные модели — прогноз точнее; детальный прогноз на 5 дней для Турции и соседних регионов; более чистая и понятная карта, лёгкие облака; почасовой прогноз сразу при запуске; разрешения на геолокацию и уведомления при старте; исправления стабильности.",
full="""Boran показывает дождь, снег, облака и ветер на карте по часам. С одного взгляда видно, когда и где пойдёт дождь или снег.

★ НОВОЕ В ВЕРСИИ 1.2.5
• Более точный прогноз: теперь объединены европейская и американская погодные модели.
• Детальный (около 7 км) прогноз на 5 дней для Турции и соседних регионов.
• Более чистый и понятный экран, лёгкие спокойные облака.
• Почасовой прогноз появляется сразу при открытии.

◆ ПОЧАСОВАЯ КАРТА НА 4 ДНЯ
Передвигайте шкалу времени пальцем и смотрите, как движутся дождь, снег и облака сегодня, завтра и в следующие два дня.

◆ ДОЖДЬ И СНЕГ РАЗНЫМИ ЦВЕТАМИ
Дождь — синий, снег — розовый. Чем темнее цвет, тем сильнее осадки.

◆ ВЕБ-КАМЕРЫ
Более 2 300 веб-камер по всему миру: посмотрите, какое небо прямо сейчас.

◆ КАРТА МОЛНИЙ
Удары молний за последние минуты в Европе, Африке и на Ближнем Востоке.

◆ УТРЕННЕЕ УВЕДОМЛЕНИЕ
Каждое утро в 07:30 — прогноз на день для вашего места: когда начнётся дождь или снег, сколько продлится и какая будет температура. Отключается одним касанием.

◆ ПРОГНОЗ ДЛЯ ВАШЕГО МЕСТА
Местоположение определяется автоматически. Почасовая температура, ощущаемая температура, ветер и порывы, влажность, риск грозы, восход, закат и фаза луны.

◆ ТЕМПЕРАТУРА ГОРОДОВ И ПОТОКИ ВЕТРА
Температура городов на карте и движущиеся линии, показывающие направление и силу ветра.

◆ СПУТНИКОВАЯ И НОЧНАЯ КАРТА
Переключайтесь между спутниковым снимком и ночной картой с огнями городов; вечером ночной вид включается сам.

◆ ТЕЛЕФОН И ПЛАНШЕТ, 10 ЯЗЫКОВ
Открывается на языке вашего телефона. Аккаунт не нужен; местоположение используется только на телефоне и никуда не отправляется.

Источники данных: NOAA GFS; © ECMWF открытые данные (CC BY 4.0); Deutscher Wetterdienst ICON-EU (CC BY 4.0); молнии © EUMETSAT; спутниковая карта NASA GIBS; границы Natural Earth; названия мест GeoNames (CC BY 4.0). Трансляции принадлежат их владельцам. Эти организации не поддерживают и не одобряют приложение.

Примечание: прогнозы создаются автоматически и носят информационный характер. В вопросах безопасности руководствуйтесь официальными предупреждениями метеослужбы.

Приложение бесплатное и содержит рекламу.""")

if __name__ == "__main__":
    for k, v in L.items():
        print(k, len(v["short"]), len(v["full"]), len(v["notes"]))
        assert len(v["short"]) <= 80 and len(v["full"]) <= 4000 and len(v["notes"]) <= 500, k
