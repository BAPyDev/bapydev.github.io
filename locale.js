"use strict";
(() => {
  const pairs = `
How to set your car stereo equalizer with a microphone|Как настроить эквалайзер магнитолы с помощью микрофона
Start with the EQ bands at zero. Park the car, keep the cabin quiet and place the microphone at ear height in the listening position. Keep the volume and microphone position the same throughout the test.|Выставьте полосы эквалайзера на ноль. Припаркуйтесь, обеспечьте тишину в салоне и расположите микрофон на высоте уха слушателя. Сохраняйте громкость и положение микрофона одинаковыми во всех прогонах.
In Auto mode, enter the band frequencies shown on your head unit and start calibration. The first sweep measures the cabin response. Later sweeps test the proposed EQ settings and show which pass had the smallest overall deviation.|В режиме «Авто» укажите частоты полос вашей магнитолы и запустите калибровку. Первый свип измеряет АЧХ салона. Следующие прогоны проверяют предложенные настройки эквалайзера и показывают, при каком из них общее отклонение было меньше.
Apply the gains from the best pass to your head unit. For example, −3 dB at 500 Hz means lowering the 500 Hz band by three decibels. Run a fresh sweep to check the result at the same listening position.|Перенесите поправки лучшего прогона в магнитолу. Например, −3 дБ на 500 Гц означает, что полосу 500 Гц нужно опустить на три децибела. Запустите отдельный свип, чтобы проверить результат в той же точке салона.

ARTEM BORISENKO|АРТЁМ БОРИСЕНКО
Artem Borisenko|Артём Борисенко
Manufacturing ERP|ERP для производства
Artem in the mountains|Артём в горах
ERP DEMO|ДЕМО ERP
SPECTRUM ANALYZER|АНАЛИЗАТОР СПЕКТРА
Projects|Проекты
expand|развернуть
minimize|свернуть
Expand profile|Развернуть профиль
Minimize profile|Свернуть профиль
St. Petersburg, Russia|Санкт-Петербург, Россия
Phone|Телефон
Copy email address|Скопировать почту
Copy Telegram username|Скопировать имя в Telegram
Copy guest IP address|Скопировать IP гостя
requesting client IP...|запрос IP гостя…
guest ip: masked|IP гостя скрыт
guest ip:|IP гостя:
IP ALLOWED|IP РАЗРЕШЁН
IP MASKED|IP СКРЫТ
SSH checking...|проверка SSH…
SSH PASS|SSH ПРИНЯТ
offline mode|автономный режим
COPIED|СКОПИРОВАНО
COPY UNAVAILABLE|КОПИРОВАНИЕ НЕДОСТУПНО
Copied|Скопировано
Clipboard unavailable. Copy the selected contact manually.|Скопируйте выбранный контакт вручную.
INTERACTIVE ERP DEMO|ИНТЕРАКТИВНАЯ ДЕМО ERP
Production control|Управление производством
SIMULATED DATA|ДЕМО-ДАННЫЕ
Workspace sections|Разделы стенда
Dashboard|Сводка
Production|Производство
Orders|Заказы
Shift overview|Сводка смены
SHIFT OVERVIEW|СВОДКА СМЕНЫ
Shift plan completion|Выполнение плана смены
Plan 92%|План 92%
of|из
operations complete|операций выполнено
ACTIVE ORDERS|АКТИВНЫЕ ЗАКАЗЫ
OPEN EXCEPTIONS|ИНЦИДЕНТЫ
Production route|Производственный маршрут
Work order|Заказ
Select a number to complete all units through it. Select a checked number to reopen it and later units.|Нажмите на номер, чтобы отметить готовность всех изделий до него включительно. Повторное нажатие снимет отметку с этого и последующих изделий.
View work order|Открыть заказ
Work orders|Заказы
View selected production route ↗|К маршруту выбранного заказа ↗
Start|Старт
Parts supply|Поставка деталей
Blank preparation|Подготовка заготовок
Assembly|Сборка
Packaging|Упаковка
Inspection|Контроль качества
Approval|Согласование
Parts delivery|Доставка деталей
Production launch|Запуск производства
Awaiting approval|На согласовании
Approved|Согласован
Parts received|Детали получены
In production|В производстве
Awaiting inspection|Ожидает контроля качества
Ready|Готов
Assembly check|Проверка сборки
EXCEPTION · ASSEMBLY|ИНЦИДЕНТ · СБОРКА
Torque setting confirmation pending.|Требуется подтвердить момент затяжки.
Torque setting verified|Момент затяжки проверен
Exception 01 · Resolved ✓|Инцидент 01 · Устранено ✓
No orders released to production.|В производство пока не запущено ни одного заказа.
Batch packed ·|Партия упакована ·
Open inspection for|Открыть контроль качества заказа
View work orders|К заказам
View WO-|Открыть WO-
Production in progress|Идёт производство
operations)|операций)
Show required previous step|Показать предыдущий этап
Reopen from unit|Снять готовность с изделия №
Mark ready through unit|Отметить готовность до изделия №
CAR AUDIO|АВТОЗВУК
Car stereo EQ calibration and online spectrum analyzer|Настройка эквалайзера магнитолы онлайн — анализатор спектра
Car audio spectrum analyzer|Анализатор спектра для автозвука
Tune your car stereo with a microphone and a 20 Hz–20 kHz sweep. Compare the response before and after EQ, then apply the measured band settings to your head unit.|Настройте звук в машине с помощью микрофона и свипа от 20 Гц до 20 кГц. Сравните частотную характеристику до и после коррекции и перенесите поправки в эквалайзер магнитолы.
Spectrum analyzer|Анализатор спектра
Microphone and reference|Микрофон и эталон
0 dBFS is full scale. Lower input levels have negative values.|0 dBFS — верхняя граница цифровой шкалы. У более тихого сигнала уровень отрицательный.
Input level|Уровень сигнала
Dominant frequency|Доминирующая частота
Play without microphone|Воспроизвести без микрофона
Stop playback|Остановить воспроизведение
Enable microphone|Включить микрофон
Microphone|Микрофон
Live microphone spectrum in dBFS|Спектр микрофона в реальном времени, дБFS
Off|Выключен
Live|Включён
Measurement|Измерение
Connecting…|Подключение…
Filter noise|Отфильтровать шум
Reset filter|Сбросить фильтр
Noise floor applied|Шумовой фон учтён
Measuring noise floor · keep quiet|Измеряем уровень шума · соблюдайте тишину
Input spectrum · dBFS|Входной спектр · дБFS
Reference|Эталон
Recording progress|Ход записи
Measurement mode|Режим измерения
Auto|Авто
Start calibration|Запустить калибровку
Calibration signal|Тестовый сигнал
Play continuous pink noise|Включить непрерывный розовый шум
Stop pink noise|Остановить розовый шум
Measure pink noise|Измерить розовый шум
Average across measurements|Среднее по замерам
Reset average|Сбросить среднее
Pink noise|Розовый шум
Measuring with pink noise|Измерение с розовым шумом
Checking microphone · baseline sweep|Проверка микрофона · исходный свип
Verifying correction|Проверяем коррекцию
Verifying refined correction|Проверяем уточнённую коррекцию
Best pass|Настройки лучшего прогона
Calibration complete|Калибровка завершена
Too few comparable frequencies.|Недостаточно общих частот для сравнения.
Frequency response|Частотная характеристика
Analyzer|Анализатор
Sweep|Свип
Instrument|Инструмент
Track|Трек
SWEEP|СВИП
INSTRUMENT|ИНСТРУМЕНТ
TRACK|ТРЕК
Cabin measurement|Измерение в салоне
Connect your phone to the head unit, set a moderate volume and hold the microphone at the driver’s ear level. Start with a flat EQ and keep the cabin quiet while the noise floor is measured.|Подключите телефон к магнитоле, выставьте умеренную громкость и держите микрофон на уровне уха водителя. Выставьте все полосы эквалайзера на ноль. Пока измеряется фоновый шум, в салоне нужна тишина.
Run sweep · 20 Hz–20 kHz|Запустить свип · 20 Гц–20 кГц
Instrument spectrum|Спектр инструмента
Choose a synthesized reference. Listen to its spectrum, or measure it through your speakers for EQ adjustments.|Выберите эталонный звук. Его можно прослушать или воспроизвести через динамики и измерить для настройки эквалайзера.
Reference sounds|Эталонные звуки
Play|Воспроизвести
Play reference|Воспроизвести эталон
Stop reference|Остановить эталон
Measure in cabin|Измерить в салоне
Instrument spectrum with its focus range highlighted|Спектр инструмента с выделенным диапазоном
Track comparison|Сравнение трека
Reference track · MP3 or WAV|Эталонный трек · MP3 или WAV
Choose audio file|Выбрать аудиофайл
Track excerpt ·|Фрагмент трека ·
Choose a track|Выберите трек
Start analysis|Запустить анализ
Stop recording|Остановить запись
EQ correction curve|Кривая коррекции
Recommended gain by frequency in decibels|Рекомендуемое усиление по частотам в децибелах
Save curve|Сохранить кривую
Delete curve|Удалить кривую
Could not delete curve.|Не удалось удалить кривую.
Orange: saved curve and frequencies|Оранжевым — сохранённая кривая и частоты
Could not save on this device.|Не удалось сохранить кривую на этом устройстве.
Save baseline|Сохранить исходную кривую
Equalizer adjustments|Настройки эквалайзера
Head unit band centers (Hz)|Центральные частоты полос магнитолы (Гц)
Gain adjustments by band|Поправки усиления по полосам
Audio is processed on this device.|Звук обрабатывается на этом устройстве.
Preparing reference…|Подготовка эталона…
Opening track…|Открываем трек…
Measuring noise floor|Измеряем фоновый шум
Synchronizing|Синхронизация
Recording · microphone and reference|Запись · микрофон и эталон
Finishing measurement|Завершаем измерение
No data|Нет данных
Adjustments rounded to 1 dB.|Поправки округлены до 1 дБ.
Run a measurement to calculate adjustments.|Запустите измерение для расчёта поправок.
Enter up to 32 whole-number frequencies from 20 to 20,000 Hz.|Введите до 32 целых частот от 20 до 20 000 Гц.
Recommended gain (dB)|Поправка усиления (дБ)
Awaiting measurement|Ожидание измерения
Blue: current · Red: saved baseline|Синяя — текущая · Красная — сохранённая
Enter a valid start time in seconds.|Укажите время начала в секундах.
Preparing capture…|Подготовка записи…
Recording stopped.|Запись остановлена.
Allow microphone access in the site settings.|Разрешите доступ к микрофону в настройках сайта.
This audio file could not be decoded. Try MP3 or WAV.|Не удалось прочитать аудиофайл. Попробуйте MP3 или WAV.
Baseline saved in this tab. Adjust the head unit and run another sweep.|Исходная кривая сохранена в этой вкладке. Измените настройки магнитолы и повторите свип.
Waiting for microphone access…|Ожидание доступа к микрофону…
Duration unavailable · starts at 0:00|Длительность неизвестна · начало с 0:00
Reference · enable microphone for live overlay|Эталон · включите микрофон для сравнения в реальном времени
Reference (violet) · microphone (blue)|Эталон (фиолетовый) · микрофон (синий)
Kick · punch|Бочка · панч
Snare drum|Малый барабан
Floor tom|Напольный том
Bass guitar|Бас-гитара
Low voice|Низкий голос
High voice|Высокий голос
Picked guitar|Гитара с медиатором
Sub bass|Саб-бас
Lowest bass notes|Нижний бас
Claves|Клавесы
Percussive attack|Атака перкуссии
Saved correction|Сохранённая поправка
Closed hi-hat|Закрытый хай-хэт
Body and punch|Плотность и удар
Drum body|Основной тон барабана
Shell resonance|Резонанс корпуса
Fundamental notes|Основные тоны
Fundamental pitch|Основной тон
Pick and upper harmonics|Атака и верхние гармоники
Metallic sizzle|Металлический призвук
Too little signal in the reference range. Check playback and repeat the measurement.|Слабый сигнал в эталонном диапазоне. Проверьте воспроизведение и повторите измерение.
Choose a start time with at least one second remaining.|Выберите фрагмент длительностью хотя бы секунду.
Choose a start time with at least one second of audio remaining.|Оставьте хотя бы секунду звука после начала фрагмента.
Open the analyzer over HTTPS or localhost in a browser with microphone access.|Откройте анализатор по HTTPS или на localhost и разрешите доступ к микрофону.
Microphone processing is still enabled. Try another browser or microphone.|Обработка микрофона всё ещё включена. Попробуйте другой браузер или микрофон.
The microphone sample rate is too low. Check whether Bluetooth switched to headset mode.|Частота дискретизации слишком низкая. Проверьте, включился ли режим гарнитуры Bluetooth.
Recording was interrupted. Keep this tab open and try again.|Запись прервана. Оставьте вкладку открытой и повторите попытку.
Sync signal not detected. Check that the head unit plays the test signal during recording.|Сигнал синхронизации не найден. Проверьте, воспроизводит ли магнитола тестовый сигнал во время записи.
Recording ended before the test signal. Run the measurement again.|Запись завершилась раньше тестового сигнала. Повторите измерение.
The microphone clipped. Lower the volume and repeat the measurement.|Микрофон перегружен. Уменьшите громкость и повторите измерение.
Gaps indicate insufficient signal.|Пропуски означают, что сигнал слишком слабый.
The browser could not verify that all microphone processing was disabled.|Браузеру не удалось проверить отключение обработки микрофона.
Peak:|Пик:
Dip:|Провал:
Hz|Гц
dB|дБ
`.trim().split('\n').map(line => line.trim().split('|')).filter(([key, value]) => key && value);
  const dict = new Map(pairs);
  const phrases = [...dict.keys()].sort((a,b) => b.length-a.length)
    .map(key => key.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'));
  const pattern = new RegExp('(?<![A-Za-z])(?:'+phrases.join('|')+')(?![A-Za-z])','g');
  const originals = new WeakMap();
  let lang = 'en';
  try { lang = localStorage.getItem('portfolio-language') || 'en'; } catch {}
  if (location.pathname.endsWith('/ru.html')) lang = 'ru';
  function years(n) {
    return n%10===1 && n%100!==11 ? 'год' : [2,3,4].includes(n%10) && ![12,13,14].includes(n%100) ? 'года' : 'лет';
  }
  function translate(s) {
    if (lang !== 'ru') return s;
    if (s === tenureWord) return String(tenure);
    if (s.trim()==='years old') return ' '+years(Number(document.querySelector('#age').textContent));
    if (s.trim()==='years engineering ERP for factories') return ' '+years(tenure)+' в разработке производственных ERP-систем';
    return s.replace(/Units (\d+) to (\d+), (\d+) of (\d+) ready/g,'Изделия $1–$2, готово $3 из $4').replace(/Plan by now: (\d+) operations \(92%\)\. (.*)/,(_,n,rest)=>'План на сейчас — '+n+' операций (92%). '+(rest==='On plan.'?'Идём по плану.':rest.replace(/(\d+) operations (behind|ahead of) plan\./,(_,v,d)=>(d==='behind'?'Отставание':'Опережение')+' — '+v+'.')))
      .replace(/Unit (\d+) needs (.+)\./,(_,n,stages)=>'Изделие '+n+' ожидает этап: '+stages.replace(' and ',' и ')+'.')
      .replace(/(\d+) units/g,'$1 шт.').replace(/, unit /g,', изделие № ').replace(/ units$/,' — изделия')
      .replace(' complete.',' — готово.').replace(' reopened.',' — возвращено в работу.').replace('Reopened downstream units:', 'Снята готовность на следующих этапах:')
      .replace(pattern, key=>dict.get(key));
  }
  function update(node,attr) {
    const value=attr?node.getAttribute(attr):node.data;
    if(!value || (!/[A-Za-zА-Яа-я]/.test(value) && !originals.has(node))) return;
    if(node.parentElement?.id==='track-name' && document.querySelector('#track').files.length)return;
    const values=originals.get(node)||{};
    const old=values[attr];
    const source=old && old.shown===value ? old.source : value;
    const shown=translate(source);
    values[attr]={source,shown}; originals.set(node,values);
    if(value!==shown) { if(attr) node.setAttribute(attr,shown); else node.data=shown; }
  }
  function scan(node) {
    if(node.nodeType===3){if(!node.parentElement?.closest('script,style,textarea,[data-languages],#track-name[data-file]'))update(node,'');return;}
    if(node.nodeType!==1 || node.matches('script,style,textarea,[data-languages]'))return;
    for(const attr of ['aria-label','title','alt'])if(node.hasAttribute(attr))update(node,attr);
    for(const child of node.childNodes)scan(child);
  }
  // Restore the English source of prerendered Russian labels before the first live translation.
  if (document.documentElement.lang === 'ru') {
    const sourceByLabel = new Map(pairs.map(([en,ru])=>[ru,en]));
    const walker = document.createTreeWalker(document.documentElement,NodeFilter.SHOW_TEXT);
    while(walker.nextNode()){
      const node=walker.currentNode, source=sourceByLabel.get(node.data.trim());
      if(source) node.data=node.data.replace(node.data.trim(),source);
    }
  }
  function apply(){
    document.documentElement.lang=lang;
    const url='https://bapydev.github.io/'+(lang==='ru'?'ru.html':'');
    const title=translate('Car stereo EQ calibration and online spectrum analyzer');
    const description=translate('Tune your car stereo with a microphone and a 20 Hz–20 kHz sweep. Compare the response before and after EQ, then apply the measured band settings to your head unit.');
    document.querySelector('link[rel=canonical]').href=url;
    document.querySelector('meta[property="og:url"]').content=url;
    document.querySelector('meta[property="og:title"]').content=title;
    for(const tag of document.querySelectorAll('meta[name=description],meta[property="og:description"]')) tag.content=description;
    const schema=document.querySelector('script[type="application/ld+json"]');
    schema.textContent=JSON.stringify({...JSON.parse(schema.textContent),name:title,description,url,inLanguage:lang});
    for(const b of document.querySelectorAll('[data-lang]')) b.setAttribute('aria-current',b.dataset.lang===lang ? 'true' : 'false');
    scan(document.documentElement);
  }
  document.querySelector('[data-languages]').onclick=e=>{
    if(!e.target.dataset.lang)return;
    if(e.ctrlKey || e.metaKey || e.shiftKey || e.altKey)return;
    e.preventDefault();
    lang=e.target.dataset.lang;
    if(location.protocol !== 'file:')history.replaceState(null,'',(lang==='ru'?'ru.html':'./')+location.search+location.hash);
    try{localStorage.setItem('portfolio-language',lang)}catch{}
    apply();
  };
  apply();
  new MutationObserver(records=>{
    for(const r of records){
      if(r.type==='childList')for(const n of r.addedNodes)scan(n);
      else if(r.type==='attributes')update(r.target,r.attributeName);
      else scan(r.target);
    }
  }).observe(document.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['aria-label','title','alt']});
})();
