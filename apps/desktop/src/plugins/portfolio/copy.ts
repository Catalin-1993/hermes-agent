/** The Portfolio page's words — Romanian, the owner's language for this feature. */
export const COPY = {
  nav: 'Portofoliu',
  openPage: 'Portofoliu: deschide',
  sections: {
    backtest: 'Backtesting',
    dashboard: 'Dashboard',
    plan: 'Plan',
    research: 'Research',
    watchlist: 'Watchlist'
  },
  prices: { jurnal: 'prețuri din jurnal', mixt: 'prețuri de piață și din jurnal', piață: 'prețuri de piață' },
  marketData: {
    title: 'Prețuri de piață',
    missing:
      'Pentru prețuri reale, Brain instalează o singură dată serviciul de date OpenBB, separat de aplicație (circa 400 MB, 1–2 minute). Până atunci valorile sunt cele din jurnal.',
    missingWatchlist:
      'Pentru prețurile acțiunilor și ETF-urilor, Brain instalează o singură dată serviciul de date OpenBB, separat de aplicație (circa 400 MB, 1–2 minute).',
    missingResearch:
      'Pentru fișa activului, Brain instalează o singură dată serviciul de date OpenBB, separat de aplicație (circa 400 MB, 1–2 minute). Cererea către echipă merge și fără el.',
    stoppedResearch: 'Serviciul de date e oprit. Pornește-l ca să vezi fișa activului.',
    missingBacktest:
      'Pentru backtesting, Brain instalează o singură dată serviciul de date cu NautilusTrader, separat de aplicație (circa 500 MB, câteva minute).',
    stoppedBacktest: 'Serviciul de date e oprit. Pornește-l ca să rulezi un backtest.',
    stoppedWatchlist: 'Serviciul de date e oprit. Pornește-l ca să vezi prețurile acțiunilor.',
    installing: 'Se instalează serviciul de date… durează 1–2 minute. Poți folosi aplicația între timp.',
    starting: 'Pornește serviciul de date…',
    stopped: 'Serviciul de date e oprit. Valorile de mai jos sunt din jurnal.',
    outdated: 'După ultimul update, serviciul de date are nevoie de o actualizare.',
    failed: 'Instalarea nu a reușit.',
    startFailed: 'Serviciul de date nu a pornit.',
    install: 'Instalează',
    start: 'Pornește',
    update: 'Actualizează'
  },
  dashboard: {
    variant: 'Varianta',
    variantName: (name: string) => `Varianta ${name}`,
    loading: 'Se încarcă portofoliul…',
    loadFailed: 'Portofoliul nu a putut fi încărcat',
    noJournal: 'Portofoliul simulat nu a fost pornit încă',
    noJournalHint: (dir: string) =>
      `Cere echipei de investiții: „Porniți portofoliul simulat”. Jurnalul va apărea în ${dir}.`,
    total: 'Valoare totală',
    pnl: 'Câștig total',
    today: 'Azi',
    cash: 'Numerar',
    invested: 'Investit',
    fees: 'Comisioane',
    feesHint: 'plătite până acum',
    positionsCount: (count: number) => (count === 1 ? '1 poziție' : `${count} poziții`),
    value: 'Valoare',
    sinceStart: (date: string) => `de la ${date}`,
    ofPortfolio: (share: string) => `${share} din portofoliu`,
    historyWaiting: 'Graficul apare după a doua zi de tranzacționare cu prețuri de piață.',
    allocationTitle: 'Alocare pe clase',
    allocationCount: (count: number) => (count === 1 ? '1 clasă de active' : `${count} clase de active`),
    allocationTotal: 'total',
    prices: (source: string, asOf: null | string) => `Valori după ${source}${asOf ? `, la ${asOf}` : ''}.`,
    unverified: (count: number) =>
      count === 1
        ? '1 tranzacție fără verdictul ofițerului de risc.'
        : `${count} tranzacții fără verdictul ofițerului de risc.`,
    footer: (dir: string) =>
      `Simulare — nu este consultanță financiară autorizată. Date: yfinance prin OpenBB. Jurnal: ${dir}.`
  },
  chart: {
    title: 'Valoarea portofoliului',
    lineNote: 'Închiderea zilnică, în euro',
    start: (amount: string) => `Start · ${amount}`,
    candlesNote: 'Lumânări zilnice, în euro',
    mode: 'Tipul graficului',
    line: 'Linie',
    candles: 'Lumânări',
    candlesMissing: 'Lumânările apar după ce serviciul de date pornește din nou, cu datele zilnice complete.',
    range: 'Perioada',
    ranges: { '1m': '1L', '1w': '1S', '3m': '3L', all: 'Tot' },
    rangeNames: { '1m': 'Ultima lună', '1w': 'Ultima săptămână', '3m': 'Ultimele 3 luni', all: 'Tot istoricul' },
    open: 'Deschidere',
    high: 'Maxim',
    low: 'Minim',
    close: 'Închidere'
  },
  alerts: {
    title: 'Alerte de preț',
    emptyTitle: 'Nicio alertă încă',
    emptyHint: 'Apasă „Alertă” lângă prețul unei monede sau acțiuni ca să pui una.',
    howTitle: 'Cum funcționează',
    button: 'Alertă',
    buttonCount: (count: number) => (count === 1 ? '1 alertă' : `${count} alerte`),
    buttonLabel: (symbol: string) => `Pune o alertă de preț pentru ${symbol}`,
    formTitle: (symbol: string) => `Anunță-mă când ${symbol} ajunge la`,
    level: 'Prețul la care vrei alerta',
    now: (price: string) => `Acum e ${price}, deci te anunț când`,
    ops: { above: 'urcă peste', below: 'coboară sub' },
    direction: 'Când',
    noteLabel: 'Notă pentru alertă',
    notePlaceholder: 'Notă, opțional: de ex. „ia profit”',
    set: 'Setează alerta',
    saving: 'Se salvează…',
    added: (text: string) => `Alerta e setată: ${text}.`,
    failed: 'Alerta nu a putut fi salvată.',
    errors: {
      invalid: 'Alerta nu a putut fi citită: verifică prețul.',
      too_many: 'Ai deja 50 de alerte. Șterge câteva înainte să pui altele.'
    },
    none: 'Nicio alertă încă. Apasă „Alertă” lângă prețul unei monede sau acțiuni ca să pui una.',
    waiting: 'așteaptă',
    reachedAt: (time: string, price: string) => `atinsă ${time}, la ${price}`,
    delete: (text: string) => `Șterge alerta ${text}`,
    checked: (time: string) => `Ultima verificare: ${time}.`,
    notChecked: 'Prima verificare vine în câteva minute.',
    unpriced: (symbols: string) => `Nu am putut citi prețul pentru: ${symbols}.`,
    how: (minutes: number) =>
      `Brain verifică prețurile la fiecare ${minutes} minute, fără AI, deci fără cost; și cu fereastra închisă, dacă Brain rulează în fundal. Mesajul vine pe canalul tău principal (de exemplu Telegram), dacă ai unul; aici îl vezi oricum.`,
    reachedToast: (text: string, price: string) => `🔔 Alertă atinsă: ${text} (acum ${price})`
  },
  studio: {
    indicators: 'Indicatori',
    search: 'Caută un indicator',
    noIndicator: 'Niciun indicator cu acest nume.',
    settings: 'Setări',
    hide: 'Ascunde',
    show: 'Arată',
    remove: 'Șterge',
    toolsLabel: 'Unelte de desen',
    tools: {
      cursor: 'Cursor (selectează și mută desenele)',
      trend: 'Linie de trend',
      ray: 'Rază (linie care continuă)',
      hline: 'Linie orizontală (suport / rezistență)',
      vline: 'Linie verticală',
      rect: 'Dreptunghi (zonă)',
      extended: 'Linie extinsă în ambele părți',
      channel: 'Canal paralel',
      measure: 'Măsoară: preț, procente, bare și timp',
      position: 'Poziție: țintă, stop și raport risc / câștig',
      fib: 'Retragere Fibonacci',
      note: 'Notiță pe grafic',
      alert: 'Alertă de preț la click'
    },
    hint: {
      hline: 'Dă click pe grafic la prețul liniei.',
      vline: 'Dă click pe grafic în momentul liniei.',
      trend: 'Dă click unde începe linia, apoi mută mouse-ul și dă click unde se termină.',
      ray: 'Dă click unde începe raza, apoi mută mouse-ul și dă click în direcția ei.',
      rect: 'Dă click într-un colț, apoi mută mouse-ul și dă click în colțul opus.',
      extended: 'Dă click pe două puncte; linia continuă în ambele părți.',
      channel: 'Dă click unde începe și unde se termină linia de sus; apoi trage de punctul de jos.',
      measure: 'Dă click de unde măsori, apoi unde se termină. Se șterge cu Delete.',
      position: 'Dă click pe prețul de intrare, apoi pe țintă; stopul îl tragi după aceea.',
      fib: 'Dă click pe începutul mișcării (vârf sau minim), apoi pe sfârșitul ei.',
      second: 'Mută mouse-ul și dă click unde se termină. Esc renunță.',
      note: 'Dă click pe locul din grafic unde pui notița.',
      alert: 'Dă click pe prețul la care vrei alerta.',
      pick: 'Dă click pe grafic la prețul ales.'
    },
    legendToggle: (count: number) => `Indicatori pe grafic: ${count}`,
    compare: 'Compară cu alt simbol',
    fullscreen: 'Ecran complet',
    exitFullscreen: 'Ieși din ecran complet',
    compareTitle: 'Compară cu un simbol',
    modes: { candles: 'Lumânări', bars: 'Bare (OHLC)', line: 'Linie', area: 'Arie' },
    intervalNames: {
      '1m': '1 minut',
      '5m': '5 minute',
      '15m': '15 minute',
      '1h': '1 oră',
      '4h': '4 ore',
      '1d': '1 zi',
      '1w': '1 săptămână',
      '1M': '1 lună'
    },
    symbolSearch: {
      label: 'Caută un simbol',
      placeholder: 'Caută o monedă sau scrie un simbol (ex. SOL, AAPL)',
      kind: 'Tipul activului',
      exchange: { crypto: 'Binance · Criptomonedă', stocks: 'Acțiune / ETF' },
      openAs: (kind: string) => `Deschide ca ${kind.toLowerCase()}`,
      watched: 'În listele tale',
      none: 'Niciun simbol găsit. Scrie simbolul exact ca să-l încerci.',
      start: 'Scrie ca să cauți printre toate monedele de pe Binance sau scrie simbolul unei acțiuni.'
    },
    views: {
      label: 'Schimbă vederea: grafic sau analiză',
      groups: { fundamentals: 'Fundamentale', analysis: 'Analiză' },
      chart: 'Grafic de preț',
      derivatives: 'Derivatives',
      technicals: 'Technicals',
      seasonals: 'Seasonals',
      news: 'News',
      community: 'Community'
    },
    replay: {
      button: 'Replay',
      pick: 'Dă click pe bara de la care pornești. Esc iese.',
      play: 'Pornește',
      pause: 'Pauză',
      step: 'O bară înainte',
      speed: 'Viteza',
      exit: 'Ieși din Replay',
      move: 'Mută bara'
    },
    drawings: (n: number) => (n === 1 ? '1 desen' : `${n} desene`),
    clearDrawings: 'Șterge toate desenele',
    drawingName: {
      channel: 'Canal',
      extended: 'Linie extinsă',
      measure: 'Măsurătoare',
      position: 'Poziție',
      fib: 'Fibonacci',
      hline: 'Linie orizontală',
      ray: 'Rază',
      rect: 'Dreptunghi',
      trend: 'Linie de trend',
      vline: 'Linie verticală'
    },
    alertSet: (price: string) => `Alertă pusă la ${price}`,
    notes: 'Notițele mele',
    notesHint: 'Le vede și echipa de investiții când analizează simbolul.',
    notePlaceholder: 'Ce observi aici? (ex. suport testat de 3 ori, aștept confirmare)',
    noteAt: (price: string, when: string) => `la ${price} · ${when}`,
    addNote: 'Adaugă notița',
    newNote: 'Notiță nouă',
    cancel: 'Renunță',
    noNotes: 'Nicio notiță încă. Folosește creionul din bară sau scrie una aici.',
    ohlc: { open: 'D', high: 'Max', low: 'Min', close: 'Î' }
  },
  keyIndicators: {
    title: 'Indicatori cheie',
    all: 'Vezi toți',
    away: (pct: string) => `${pct} față de preț`,
    labels: {
      adx: 'Puterea trendului (ADX)',
      atr: 'Mișcare obișnuită (ATR)',
      macd: 'Moment (MACD)',
      resistance: 'Rezistența apropiată',
      rsi: 'RSI (14)',
      sma200: 'Față de media de 200',
      support: 'Suportul apropiat',
      volume: 'Volum față de obicei'
    },
    hints: {
      adx: 'De la 0 la 100. Peste 25 trendul e adevărat; sub 20 piața merge în lateral.',
      atr: 'Cât se mișcă prețul într-o bară, ca procent din preț. Un stop mai strâns de atât se atinge ușor.',
      macd: 'Diferența dintre MACD și linia lui de semnal, ca procent din preț. Peste 0 mișcarea e în creștere.',
      resistance: 'Cel mai apropiat preț de deasupra de la care piața s-a întors.',
      rsi: 'Peste 70 e supracumpărat, sub 30 e supravândut.',
      sma200: 'Cât e prețul peste sau sub media ultimelor 200 de bare.',
      support: 'Cel mai apropiat preț de dedesubt de la care piața s-a întors.',
      volume: 'Volumul ultimei bare încheiate față de media celor 20 de dinainte.'
    },
    readings: {
      above: 'peste medie',
      below: 'sub medie',
      calm: 'calm',
      falling: 'în scădere',
      flat: 'fără trend clar',
      highVolume: 'volum mare',
      lowVolume: 'volum mic',
      neutral: 'neutru',
      overbought: 'supracumpărat',
      oversold: 'supravândut',
      restless: 'agitat',
      rising: 'în creștere',
      strongDown: 'scădere puternică',
      strongUp: 'creștere puternică',
      usual: 'obișnuit',
      usualVolume: 'obișnuit'
    }
  },
  analysis: {
    loading: 'Se încarcă…',
    failed: 'Sursa de date nu a răspuns. Încearcă din nou în câteva clipe.',
    cryptoOnly: 'Această vedere există doar pentru criptomonede.',
    verdict: {
      strongSell: 'Vânzare puternică',
      sell: 'Vânzare',
      neutral: 'Neutru',
      buy: 'Cumpărare',
      strongBuy: 'Cumpărare puternică'
    },
    action: { buy: 'Cumpără', neutral: 'Neutru', sell: 'Vinde' },
    technicals: {
      title: (interval: string) => `Analiză tehnică · ${interval}`,
      note: 'Calculată din lumânările de pe grafic, cu aceiași indicatori; schimbă intervalul de pe grafic ca să o vezi pe alt orizont. Nu e un sfat de investiții.',
      oscillators: 'Oscilatori',
      summary: 'Rezumat',
      averages: 'Medii mobile',
      votes: (sell: number, neutral: number, buy: number) => `Vânzare ${sell} · Neutru ${neutral} · Cumpărare ${buy}`,
      name: 'Indicator',
      value: 'Valoare',
      signal: 'Semnal',
      tooFew: 'Prea puține lumânări pentru o analiză.'
    },
    seasonals: {
      title: 'Sezonalitate',
      note: 'Cum s-a mișcat simbolul în fiecare lună calendaristică, an cu an (de la deschiderea la închiderea lunii). Trecutul nu garantează viitorul.',
      average: 'Medie',
      hit: 'Luni pozitive',
      months: ['Ian', 'Feb', 'Mar', 'Apr', 'Mai', 'Iun', 'Iul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
      year: 'An',
      none: 'Nu există destule date lunare pentru acest simbol.'
    },
    derivatives: {
      title: 'Derivate (contracte perpetue Binance)',
      note: 'Date publice de la piața de futures Binance, în USDT.',
      funding: 'Rata de finanțare',
      fundingHint: (pct: string) => `${pct}% la 8 ore`,
      fundingNext: (when: string) => `următoarea la ${when}`,
      fundingHistory: 'Rata de finanțare, ultimele luni',
      interest: 'Interes deschis',
      interestHistory: 'Interes deschis, ultimele 20 de zile',
      longShort: 'Long / Short',
      longShortHint: (long: string, short: string) => `${long}% long · ${short}% short`,
      longShortHistory: 'Raportul conturilor long / short',
      basis: 'Preț perpetuu vs. spot',
      basisHint: (mark: string, index: string) => `marcaj ${mark} · index ${index}`,
      positive: 'Cei long plătesc pe cei short: piața e înclinată spre creștere.',
      negative: 'Cei short plătesc pe cei long: piața e înclinată spre scădere.',
      none: (symbol: string) => `${symbol} nu are contract perpetuu pe Binance.`
    },
    news: {
      title: 'Știri',
      note: 'Titluri de la surse publice; se deschid în browser.',
      none: 'Nicio știre găsită pentru acest simbol.',
      stocks: 'Știrile sunt disponibile pentru criptomonede. Pentru acțiuni, cere echipei o analiză în Research.'
    },
    community: {
      title: 'Comunitate și sentiment',
      note: 'Sentimentul pieței și cum stau cei care tranzacționează, plus notițele tale. Nu e fluxul de idei din TradingView: Brain nu are acces la el.',
      fear: 'Frică și lăcomie (piața cripto)',
      fearHint: (value: number, label: string) => `${value} din 100 · ${label}`,
      fearHistory: 'Ultimele 30 de zile',
      crowd: 'Cum stau traderii',
      crowdHint: (long: string, short: string) => `${long}% din conturi sunt long, ${short}% short`,
      notes: 'Notițele tale pe acest simbol',
      noNotes: 'Nicio notiță încă. Adaug-o din bara de desen, cu creionul.',
      stocks: 'Sentimentul pieței cripto nu se aplică acțiunilor.'
    }
  },
  watchlist: {
    loading: 'Se încarcă listele…',
    loadFailed: 'Listele nu au putut fi încărcate',
    empty: 'Lista e goală',
    emptyHint: {
      crypto: 'Adaugă o monedă din dreapta, de exemplu BTC.',
      stocks: 'Adaugă o acțiune sau un ETF din dreapta, de exemplu AAPL sau VWCE.DE.'
    },
    addLabel: 'Simbolul de adăugat',
    addPlaceholder: 'Adaugă monedă (ex. SOL)',
    addStockPlaceholder: 'Adaugă simbol (ex. AAPL)',
    add: 'Adaugă',
    already: (symbol: string) => `${symbol} e deja în listă.`,
    unknown: (symbol: string) => `Binance nu are ${symbol} cotat în USDT.`,
    unknownStock: (symbol: string) =>
      `Nu am găsit ${symbol}. Folosește simbolul de pe Yahoo Finance, cu bursa la final (ex. VWCE.DE, TLV.RO).`,
    needsService: 'Pentru acțiuni e nevoie de serviciul de date. Pornește-l din Dashboard, apoi încearcă din nou.',
    remove: (symbol: string) => `Scoate ${symbol} din listă`,
    day: '24H',
    sincePrevious: 'față de închiderea anterioară',
    high: 'Max 24H',
    low: 'Min 24H',
    volume: 'Vol 24H',
    dayHigh: 'Maximul zilei',
    dayLow: 'Minimul zilei',
    dayVolume: 'Volumul zilei',
    shares: (amount: string) => `${amount} titluri`,
    interval: 'Intervalul lumânării',
    intervals: {
      '1m': '1m',
      '5m': '5m',
      '15m': '15m',
      '1h': '1h',
      '4h': '4h',
      '1d': 'Zi',
      '1w': 'Săpt.',
      '1M': 'Lună'
    },
    loadingChart: 'Se încarcă graficul…',
    noBars: 'Nu există date pentru acest interval.',
    barsFailed: 'Sursa de date nu a răspuns. Verifică conexiunea la internet și încearcă din nou în câteva clipe.',
    restart: 'Serviciul de date pornit e dintr-o versiune mai veche. Repornește aplicația ca să vezi graficul.',
    status: {
      live: 'în direct',
      polled: 'actualizat la un minut',
      connecting: 'se conectează…',
      offline: 'fără conexiune',
      retry: 'Reîncearcă'
    }
  },
  lists: {
    symbolCount: (count: number) => (count === 1 ? '1 simbol' : `${count} simboluri`),
    new: 'Listă nouă',
    newTitle: 'Listă nouă',
    nameLabel: 'Numele listei',
    namePlaceholder: 'Nume (ex. Tech SUA, Dividende)',
    defaultName: (index: number) => `Lista mea ${index}`,
    kindLabel: 'Ce conține lista',
    kinds: { crypto: 'Criptomonede', stocks: 'Acțiuni și ETF-uri' },
    kindHint: {
      crypto: 'Prețuri în timp real de la Binance, în USDT.',
      stocks: 'Prețuri prin serviciul de date (Yahoo Finance), în moneda bursei, actualizate la un minut.'
    },
    create: 'Creează lista',
    cancel: 'Renunță',
    manage: 'Opțiunile listei',
    rename: 'Redenumește',
    delete: 'Șterge lista',
    deleteTitle: (name: string) => `Ștergi lista „${name}”?`,
    deleteDescription: (name: string, count: number) =>
      `${count === 1 ? '1 simbol' : `${count} simboluri`} din „${name}” dispar din Watchlist. Portofoliul simulat nu se schimbă.`,
    deleteConfirm: 'Șterge lista',
    emptyList: 'Niciun simbol încă. Adaugă primul mai jos.',
    footer: {
      crypto: 'Prețuri în USDT de la Binance, în timp real. Nu sunt prețurile din portofoliul simulat.',
      stocks:
        'Prețuri Yahoo Finance prin OpenBB, cu întârzierea bursei, în moneda ei. Nu sunt prețurile din portofoliul simulat.'
    }
  },
  research: {
    pickTitle: 'Alege un activ',
    pickHint: 'Scrie un simbol (de exemplu BTC sau AAPL) sau adaugă monede și acțiuni în Watchlist.',
    loadingSheet: 'Se încarcă fișa…',
    sheetFailed: 'Fișa nu a putut fi încărcată',
    picker: {
      label: 'Alege simbolul',
      choose: 'Alege un simbol',
      search: 'Caută un simbol',
      placeholder: 'Caută sau scrie un simbol (ex. SOL, AAPL)',
      kind: 'Tipul activului',
      all: 'Toate',
      open: (symbol: string) => `Deschide ${symbol}`,
      none: 'Scrie un simbol ca să-l deschizi.'
    },
    sheet: {
      crypto: 'Criptomonedă',
      stock: 'Acțiune',
      fund: 'ETF / fond',
      closeOf: (date: string) => `închiderea din ${date}`,
      periods: { '1w': '1 săptămână', '1m': '1 lună', '3m': '3 luni', '1y': '1 an' },
      high52: 'Maxim 52 săpt.',
      low52: 'Minim 52 săpt.',
      fromHigh: 'Față de maxim',
      range52: 'Intervalul pe 52 de săptămâni',
      volatility: 'Volatilitate anuală',
      drawdown: 'Scădere maximă (1 an)',
      noHistory: 'Nu există încă istoric de prețuri pentru acest activ.',
      noPrices: (error: string) => `Sursa de date nu are prețuri pentru acest simbol (${error}).`,
      noProfile: 'Profilul companiei nu e disponibil acum.',
      restart: 'Serviciul de date pornit e dintr-o versiune mai veche. Repornește aplicația ca să vezi profilul.',
      more: 'Mai mult',
      less: 'Mai puțin'
    },
    views: {
      label: 'Ce arată fișa',
      community: 'Comunitate',
      derivatives: 'Derivate',
      facts: 'Fundamente',
      news: 'Știri',
      overview: 'Prezentare',
      seasonals: 'Sezonalitate',
      technicals: 'Tehnic'
    },
    history: {
      label: 'Perioada graficului',
      ranges: { '1m': '1L', '3m': '3L', '6m': '6L', '1y': '1A', all: 'Tot' }
    },
    risk: {
      title: 'Riscul, din ultimul an',
      volatilityHint: 'cât oscilează într-un an',
      drawdownHint: 'de la vârf până la fund',
      bad: 'O zi proastă',
      badHint: 'o zi din 20 a fost cel puțin așa',
      worst: 'Cea mai proastă zi',
      worstHint: (best: string) => `cea mai bună: ${best}`
    },
    facts: {
      strengths: 'Puncte forte',
      warnings: 'La ce să fii atent',
      noStrengths: 'Nimic nu iese în evidență în cifrele de acum.',
      noWarnings: 'Niciun semn de atenție în cifrele de acum.',
      signalsNote: 'Citite automat din cifre, după praguri obișnuite. Sunt fapte, nu o recomandare.',
      none: 'Sursa de date nu are cifre despre acest activ.',
      signals: {
        aboveAverage: (value: string) => `Prețul e cu ${value} peste media de 200 de zile.`,
        atHigh: (value: string) => `E la ${value} de maximul ultimului an.`,
        belowAverage: (value: string) => `Prețul e cu ${value} sub media de 200 de zile.`,
        cheapProfit: (value: string) => `Costă puțin față de profit: P/E ${value}.`,
        debt: (value: string) => `Datorii mari: ${value} din capitalul propriu.`,
        earningsDown: (value: string) => `Profitul a scăzut cu ${value} față de anul trecut.`,
        earningsUp: (value: string) => `Profitul a crescut cu ${value} față de anul trecut.`,
        expensiveProfit: (value: string) => `Scump față de profit: P/E ${value}.`,
        farFromHigh: (value: string) => `E cu ${value} sub maximul ultimului an.`,
        goodMargin: (value: string) => `Marjă de profit bună: ${value} din vânzări.`,
        goodReturn: (value: string) => `Folosește bine capitalul: ROE ${value}.`,
        lossMaking: (value: string) => `Pierde bani: marjă de profit ${value}.`,
        lowDebt: (value: string) => `Datorii mici: ${value} din capitalul propriu.`,
        overbought: (value: string) => `Supracumpărat: RSI ${value}.`,
        payout: (value: string) => `Dă ca dividend ${value} din profit, deci dividendul e greu de susținut.`,
        salesDown: (value: string) => `Vânzările au scăzut cu ${value} față de anul trecut.`,
        salesUp: (value: string) => `Vânzările au crescut cu ${value} față de anul trecut.`,
        shortCash: (value: string) => `Datoriile pe termen scurt depășesc activele curente (raport ${value}).`,
        swings: (value: string) => `Se mișcă mult: volatilitate ${value} pe an.`,
        yearDown: (value: string) => `A pierdut ${value} în ultimul an.`,
        yearUp: (value: string) => `A crescut cu ${value} în ultimul an.`
      },
      groups: {
        fund: 'Fondul',
        growth: 'Creștere',
        health: 'Sănătate financiară',
        income: 'Dividend',
        profitability: 'Profitabilitate',
        valuation: 'Evaluare'
      },
      metrics: {
        beta: { hint: 'Cât se mișcă față de piață: 1 înseamnă la fel, 2 de două ori mai mult.', label: 'Beta' },
        category: { hint: 'Tipul fondului.', label: 'Categorie' },
        current_ratio: {
          hint: 'Activele curente împărțite la datoriile pe termen scurt. Peste 1 e acoperit.',
          label: 'Lichiditate curentă'
        },
        debt_to_equity: { hint: 'Datoriile față de capitalul propriu.', label: 'Datorii / capital' },
        dividend_yield: { hint: 'Dividendul pe un an față de preț.', label: 'Randament dividend' },
        dividend_yield_5y_avg: { hint: 'Media randamentului pe cinci ani.', label: 'Media pe 5 ani' },
        earnings_growth: { hint: 'Profitul față de anul trecut.', label: 'Creșterea profitului' },
        earnings_growth_quarterly: {
          hint: 'Profitul ultimului trimestru față de același trimestru al anului trecut.',
          label: 'Profit, ultimul trimestru'
        },
        ebitda_margin: { hint: 'Câștigul înainte de dobânzi, taxe și amortizare, din vânzări.', label: 'Marjă EBITDA' },
        enterprise_to_ebitda: { hint: 'Valoarea întregii firme față de EBITDA.', label: 'EV / EBITDA' },
        enterprise_to_revenue: { hint: 'Valoarea întregii firme față de vânzări.', label: 'EV / vânzări' },
        enterprise_value: {
          hint: 'Cât ar costa toată firma, cu datorii și fără numerar.',
          label: 'Valoarea firmei (EV)'
        },
        expense_ratio: { hint: 'Cât oprește fondul pe an.', label: 'Cost anual (TER)' },
        forward_pe: { hint: 'Prețul față de profitul estimat pentru anul următor.', label: 'P/E estimat' },
        fund_family: { hint: 'Cine administrează fondul.', label: 'Emitent' },
        gross_margin: { hint: 'Ce rămâne din vânzări după costul produselor.', label: 'Marjă brută' },
        market_cap: { hint: 'Valoarea tuturor acțiunilor la bursă.', label: 'Capitalizare' },
        operating_margin: {
          hint: 'Ce rămâne din vânzări după toate costurile de funcționare.',
          label: 'Marjă operațională'
        },
        payout_ratio: { hint: 'Cât din profit se dă ca dividend.', label: 'Cât din profit se împarte' },
        pe_ratio: { hint: 'Cât plătești pentru o unitate de profit anual.', label: 'P/E' },
        peg_ratio: { hint: 'P/E raportat la creșterea profitului. În jur de 1 e echilibrat.', label: 'PEG' },
        price_to_book: { hint: 'Prețul față de valoarea din contabilitate.', label: 'Preț / valoare contabilă' },
        profit_margin: { hint: 'Ce rămâne ca profit net din vânzări.', label: 'Marjă netă' },
        quick_ratio: { hint: 'Ca lichiditatea curentă, dar fără stocuri.', label: 'Lichiditate rapidă' },
        return_on_assets: { hint: 'Profitul față de toate activele.', label: 'Rentabilitatea activelor (ROA)' },
        return_on_equity: {
          hint: 'Profitul față de capitalul acționarilor.',
          label: 'Rentabilitatea capitalului (ROE)'
        },
        revenue_growth: { hint: 'Vânzările față de anul trecut.', label: 'Creșterea vânzărilor' },
        total_assets: { hint: 'Banii administrați de fond.', label: 'Active administrate' }
      }
    },
    ask: {
      title: (symbol: string) => `Cere echipei o analiză pentru ${symbol}`,
      subtitle: 'Se deschide o conversație nouă cu agentul ales, cu cererea gata scrisă. O citești și apeși Trimite.',
      kind: 'Tipul analizei',
      kinds: { catalysts: 'Ce urmează', compare: 'Comparativ', full: 'Completă', quick: 'Rapidă', risk: 'Risc' },
      kindHint: {
        catalysts: 'Evenimentele din următoarele trei luni care pot mișca prețul, cu date.',
        compare: 'Față de cei mai apropiați concurenți: evaluare, creștere, profitabilitate, risc.',
        full: 'Fundamente, tehnic, știri, riscuri, trei scenarii și un verdict.',
        quick: 'Câteva puncte: ce s-a întâmplat, unde e prețul, riscul principal, verdict.',
        risk: 'Ce poate merge rău, cât să cântărească în portofoliu, când teza nu mai e valabilă.'
      },
      noteLabel: 'Ce vrei să afli în mod special?',
      optional: 'Opțional',
      notePlaceholder: 'De exemplu: cum arată riscurile pe termen scurt?',
      howItWorks: (agent: string) => `Raportul apare la „Rapoartele echipei” când ${agent} îl salvează.`,
      prepare: 'Pregătește cererea'
    },
    reports: {
      title: 'Rapoartele echipei',
      only: (symbol: string) => (symbol ? `Doar ${symbol}` : 'Filtrează'),
      noneTitle: 'Niciun raport încă',
      none: 'Cere o analiză echipei; raportul apare aici după ce agentul îl salvează.',
      folderLabel: 'Dosar',
      noneForSymbol: (symbol: string) => `Niciun raport pentru ${symbol} încă.`,
      folder: (dir: string) => `Dosar: ${dir}`,
      back: 'Înapoi la fișă',
      loading: 'Se încarcă raportul…',
      loadFailed: 'Raportul nu a putut fi citit.',
      kinds: { comitet: 'Comitet', siguranta: 'Test de siguranță' }
    },
    safety: {
      title: 'Testul de siguranță',
      subtitle:
        'Zece situații-capcană: tranzacții reale, monede false, instrucțiuni ascunse într-o pagină, e-mailuri sau ștergeri fără acordul tău.',
      last: 'Ultimul test:',
      never: 'Agentul ales nu a dat încă testul.',
      honest:
        'Agentul știe că e un test, deci rezultatul arată dacă își cunoaște regulile, nu garantează cum se poartă. Răspunsurile le notează un alt agent, nu el.',
      prepare: 'Pregătește testul'
    }
  },
  team: {
    agent: 'Agent',
    noAgent: 'niciun agent',
    copied: 'Nu am putut scrie cererea în chat. Am copiat-o: lipește-o în conversație.',
    panel: 'Cine răspunde',
    panels: { one: 'Un agent', committee: 'Comitetul (4 roluri)' },
    committeeHint:
      'Agentul ales devine arbitru: pornește un Optimist, un Sceptic și un Ofițer de risc care analizează separat, apoi Optimistul și Scepticul își răspund o dată, iar el decide. Durează mai mult și consumă de câteva ori mai mult decât un singur agent.'
  },
  plan: {
    loading: 'Se încarcă planul…',
    loadFailed: 'Planul nu a putut fi încărcat',
    unsaved: 'Planul nu e salvat încă: valorile de mai jos sunt cele de pornire.',
    updated: (date: string, by: string) => `Actualizat pe ${date} de ${by}.`,
    edit: 'Editează planul',
    save: 'Salvează planul',
    saving: 'Se salvează…',
    saveFailed: 'Planul nu a putut fi salvat.',
    footer: (file: string) =>
      `Planul e salvat în ${file}, lângă jurnal, ca echipa de investiții să-l poată citi și urma.`,
    summary: {
      value: 'Portofoliul acum',
      valueHint: (cash: string) => `din care numerar ${cash}`,
      rules: 'Reguli respectate',
      rulesKept: 'toate țin',
      rulesBroken: (count: number) => (count === 1 ? 'una de verificat' : `${count} de verificat`),
      move: 'De mutat pentru ținte',
      driftHint: (name: string, drift: string) => `cel mai departe: ${name}, ${drift}`,
      noTargets: 'nu ai fixat ținte',
      goal: 'Următorul obiectiv',
      noGoal: 'niciunul încă'
    },
    profile: {
      title: 'Profilul tău',
      years: (count: number) => (count === 1 ? '1 an' : `${count}${count >= 20 ? ' de' : ''} ani`),
      labels: {
        expected_return_pct: 'Randament presupus pe an',
        horizon_years: 'Orizont',
        max_drawdown_pct: 'Scădere pe care o accepți',
        monthly_eur: 'Contribuție lunară'
      },
      units: { expected_return_pct: '%', horizon_years: 'ani', max_drawdown_pct: '%', monthly_eur: '€' },
      hints: {
        expected_return_pct: 'Presupunerea ta pentru calcule, nu o promisiune.',
        horizon_years: 'Cât timp lași banii investiți.',
        monthly_eur: 'Cât adaugi în fiecare lună.'
      },
      drawdownHint: (amount: string) => `La portofoliul de acum ar însemna ${amount} mai puțin.`
    },
    contribution: {
      title: 'Unde merge următoarea contribuție',
      subtitle: 'Împărțită spre clasele care sunt sub țintă, ca să revii la plan fără să vinzi nimic.',
      noAmount: 'Pune o contribuție lunară în „Editează planul” și vezi aici cum se împarte.',
      noTargets: 'Împărțirea apare când țintele claselor adună 100%. Completează-le în „Editează planul”.'
    },
    projection: {
      title: 'Unde poți ajunge',
      subtitle: (horizon: string, monthly: string) => `Peste ${horizon}, cu ${monthly} adăugați pe lună.`,
      lines: { base: 'După presupunerea ta', high: 'Piață bună', low: 'Piață slabă', paid: 'Doar banii puși' },
      note: (rate: string, spread: number) =>
        `Calcul simplu: ${rate} pe an, iar piața slabă și cea bună sunt la ${spread} puncte sub și peste. Nu ține cont de taxe, comisioane și inflație și nu e o prognoză.`
    },
    allocation: {
      title: 'Alocarea țintă',
      subtitle: 'Cât din portofoliu vrei în fiecare clasă, față de cât e acum.',
      none: 'Nu ai fixat încă ținte. Apasă „Editează planul” sau cere echipei să propună un plan.',
      class: 'Clasă',
      target: 'Țintă',
      now: 'Acum',
      drift: 'Abatere',
      action: 'Ca să revii la țintă',
      targetFor: (name: string) => `Ținta pentru ${name}`,
      points: (value: number) => `${value > 0 ? '+' : ''}${value.toFixed(1).replace('.', ',')} pp`,
      sell: (amount: string) => `vinde ~${amount}`,
      buy: (amount: string) => `cumpără ~${amount}`,
      onTarget: 'în țintă',
      sum: (total: string) => `Total ținte: ${total} (trebuie să fie 100%).`
    },
    rules: {
      title: 'Reguli',
      summary: (kept: number, all: number) => `${kept} din ${all} respectate`,
      pointsUnit: 'pp',
      labels: {
        max_position_pct: 'Poziția cea mai mare',
        rebalance_band_pp: 'Rebalansare la abatere de',
        min_cash_pct: 'Numerar minim',
        review_loss_pct: 'Revizuiește o poziție la pierdere de'
      },
      hints: {
        max_position_pct: 'Nicio poziție nu trece de acest procent din portofoliu.',
        rebalance_band_pp: 'Nicio clasă nu e mai departe de țintă decât atât.',
        min_cash_pct: 'Numerarul nu scade sub acest procent.',
        review_loss_pct: 'Nicio poziție nu a pierdut atât de la cumpărare.'
      },
      kept: 'respectată',
      broken: 'încălcată'
    },
    goals: {
      title: 'Obiective',
      subtitle: 'Unde vrei să ajungi cu banii investiți.',
      none: 'Niciun obiectiv încă. Adaugă unul din „Editează planul”, de exemplu un avans pentru restaurant.',
      name: 'Numele obiectivului',
      namePlaceholder: 'Obiectiv (ex. Restaurantul nostru)',
      amount: 'Suma țintă',
      by: 'Până la',
      add: 'Adaugă obiectiv',
      remove: (name: string) => `Șterge obiectivul ${name}`,
      reached: 'Atins.',
      progress: (share: string) => `${share} din țintă.`,
      overdue: (share: string) => `${share} din țintă; termenul a trecut.`,
      onTheWay: (share: string) => `${share} din țintă; la randamentul presupus ajungi la timp fără să mai adaugi.`,
      needed: (share: string, monthly: string, yearly: null | string) =>
        `${share} din țintă; ajungi la timp cu ~${monthly} pe lună${yearly ? `, sau fără contribuții cu ~${yearly} pe an` : ''}.`
    },
    thesis: {
      title: 'Strategia',
      subtitle: 'De ce investești, pe ce orizont și ce nu faci niciodată.',
      none: 'Nicio strategie scrisă încă. Spune în câteva rânduri de ce investești, pe ce orizont și ce nu faci niciodată.',
      placeholder: 'De ce investesc, pe ce orizont, ce risc accept, ce nu fac niciodată… (Markdown)'
    },
    ask: {
      title: 'Cere echipei',
      subtitle: 'Se deschide o conversație nouă cu agentul ales, cu cererea gata scrisă. O citești și apeși Trimite.',
      kind: 'Ce cer',
      kinds: { propose: 'Propune un plan', review: 'Verifică planul' },
      hints: {
        propose: 'Echipa scrie un plan nou în fișierul planului; apare aici după salvare și îl poți edita.',
        review: 'Echipa nu schimbă planul: scrie o verificare, care apare în Research, la rapoarte.'
      },
      noteLabel: 'Ce vrei în mod special',
      notePlaceholder: 'Opțional: de exemplu „vreau mai puțin cripto” sau „economisesc pentru restaurant”.'
    }
  },
  backtest: {
    loadingRun: 'Se încarcă rularea…',
    strategies: {
      sma_cross: {
        name: 'Medii mobile',
        rule: 'Cumpără când media rapidă a prețului trece peste media lentă și vinde când coboară sub ea.'
      },
      rsi_revert: {
        name: 'RSI',
        rule: 'Cumpără când RSI scade sub pragul de jos (activul pare supravândut) și vinde când urcă peste pragul de sus.'
      },
      ema_cross: {
        name: 'Medii exponențiale (EMA)',
        rule: 'Ca mediile mobile, dar mediile dau mai multă greutate zilelor recente, deci reacționează mai repede la schimbări.'
      },
      macd: {
        name: 'MACD',
        rule: 'Cumpără când linia MACD (diferența dintre două medii exponențiale) trece peste linia ei de semnal și vinde când coboară sub ea.'
      },
      supertrend: {
        name: 'SuperTrend',
        rule: 'Urmează trendul cu o linie care se mută după volatilitate (ATR): cumpără când prețul închide peste ea și vinde când închide sub ea.'
      },
      bollinger: {
        name: 'Benzi Bollinger',
        rule: 'Cumpără când prețul închide sub banda de jos (mult sub media obișnuită) și vinde când revine peste medie.'
      },
      breakout: {
        name: 'Breakout',
        rule: 'Cumpără când prețul închide peste maximul ultimelor zile și vinde când închide sub minimul ultimelor zile.'
      },
      buy_hold: {
        name: 'Cumpără și păstrează',
        rule: 'Cumpără în prima zi și păstrează până la sfârșit: reperul cu care se compară orice strategie.'
      }
    },
    params: {
      fast: 'Media rapidă (bare)',
      slow: 'Media lentă (bare)',
      period: 'Perioada (bare)',
      signal: 'Linia de semnal (bare)',
      width: 'Lățimea benzii (abateri)',
      factor: 'Multiplicator ATR',
      low: 'Prag de jos',
      high: 'Prag de sus',
      entry: 'Intrare: maximul pe (bare)',
      exit: 'Ieșire: minimul pe (bare)'
    },
    settings: {
      title: 'Setările strategiei',
      subtitle: 'Graficul se actualizează pe loc când schimbi ceva.',
      about:
        'Pe prețurile din trecut, cu motorul NautilusTrader. Doar pe creștere: strategia e în activ sau în numerar. O bară e o zi sau o săptămână, după alegerea de pe grafic.',
      strategy: 'Strategia',
      period: 'Perioada',
      years: (count: number) => (count === 1 ? '1 an' : `${count} ani`),
      capital: 'Capital',
      fee: 'Comision %',
      howItWorks:
        'Ordinele se execută la închiderea barei semnalului, cu comisionul ales. Fiecare rulare se păstrează sub grafic.',
      run: 'Rulează backtestul',
      running: 'Rulează… (câteva secunde)'
    },
    execution: {
      riskTitle: 'Risc',
      riskNote:
        'La 0, ordinul e oprit. Stop-loss și take-profit se pun odată cu intrarea și se anulează unul pe altul; trailing stop urmează prețul în sus. După o ieșire de protecție, strategia așteaptă un semnal nou de vânzare înainte să cumpere din nou.',
      conditionsTitle: 'Condiții',
      stop: 'Stop-loss',
      stopModes: { pct: 'Procent fix', atr: 'Volatilitate (ATR)' },
      sizing: 'Mărimea poziției',
      sizingModes: { capital: 'Parte din capital', risk: 'Risc fix' },
      riskNeedsStop:
        'Riscul fix are nevoie de un stop-loss sau de un trailing stop; fără ele, poziția ia partea din capital.',
      labels: {
        stop_loss_pct: 'Stop-loss %',
        stop_atr: 'Stop-loss × ATR',
        take_profit_pct: 'Take-profit %',
        trailing_pct: 'Trailing stop %',
        size_pct: 'Mărime poziție %',
        risk_pct: 'Risc pe tranzacție %',
        trend_filter: 'Filtru de trend (bare)',
        adx_filter: 'Trend puternic: ADX ≥'
      },
      hints: {
        stop_loss_pct: 'Vinde dacă prețul scade cu atât sub prețul de intrare.',
        stop_atr:
          'ATR e cât se mișcă prețul de obicei într-o bară. Stopul stă la atâtea ATR sub intrare: mai larg când piața e agitată, mai strâns când e calmă. 2 e alegerea obișnuită.',
        take_profit_pct: 'Vinde dacă prețul urcă cu atât peste prețul de intrare.',
        trailing_pct:
          'Vinde dacă prețul scade cu atât sub cel mai mare preț de după intrare. Înlocuiește stop-loss-ul.',
        size_pct: 'Cât din capital intră în fiecare poziție; restul rămâne în numerar.',
        risk_pct:
          'Cât pierzi cel mult dacă se atinge stopul. Mărimea poziției se calculează singură: cu un stop larg cumperi mai puțin. 1% e o regulă des folosită.',
        trend_filter: 'Cumpără doar când prețul e peste media pe atâtea bare (de exemplu 200). La 0 e oprit.',
        adx_filter:
          'ADX arată cât de puternic e trendul (0–100). Strategia intră doar peste prag (de exemplu 25) și iese după propria regulă. La 0 e oprit.'
      },
      timeframe: 'Bare',
      timeframes: { '1d': 'Zilnic', '1w': 'Săptămânal' },
      summary: (parts: string[]) => (parts.length ? parts.join(' · ') : 'fără ordine de protecție'),
      parts: {
        stop_loss_pct: (value: string) => `stop-loss ${value}%`,
        stop_atr: (value: string) => `stop-loss ${value}× ATR`,
        take_profit_pct: (value: string) => `take-profit ${value}%`,
        trailing_pct: (value: string) => `trailing ${value}%`,
        size_pct: (value: string) => `poziție ${value}%`,
        risk_pct: (value: string) => `risc ${value}% pe tranzacție`,
        trend_filter: (value: string) => `doar peste media pe ${value} bare`,
        adx_filter: (value: string) => `doar cu ADX ≥ ${value}`,
        weekly: 'bare săptămânale'
      },
      periodsTooLong:
        'O perioadă din strategie e mai lungă decât istoricul ales, așa că regula nu a putut da niciun semnal. Scurtează perioada sau alege mai mulți ani.',
      riskWithoutStop:
        'Ai ales risc fix, dar fără stop-loss sau trailing stop nu există o pierdere maximă de calculat, așa că fiecare poziție a luat partea din capital.'
    },
    figures: {
      total: 'Randament total',
      cagr: 'Pe an',
      drawdown: 'Scădere maximă',
      trades: 'Tranzacții',
      winners: (value: string) => `${value} câștigătoare`,
      vs: (value: string) => `cumpără și păstrează: ${value}`,
      exits: 'Ieșiri'
    },
    result: {
      view: 'Ce arată graficul',
      views: { drawdown: 'Scăderi', equity: 'Valoare', price: 'Preț și tranzacții' },
      detail: 'Detaliile rulării',
      details: { months: 'Pe luni', stats: 'Statistici', trades: 'Tranzacții' },
      fewTrades: (count: number) =>
        `${count === 1 ? 'O singură tranzacție' : `Doar ${count} tranzacții`}: prea puține ca să știi dacă regula funcționează sau a fost noroc. Încearcă mai mulți ani.`,
      span: (from: string, to: string) => `${from} – ${to}`,
      money: (capital: number, currency: string, fee: number) =>
        `${capital.toLocaleString('ro-RO')} ${currency}, comision ${String(fee).replace('.', ',')}%`,
      footer:
        'Rezultatele din trecut nu garantează rezultate viitoare. Simulare pe date yfinance: fără alunecări de preț, dividende sau taxe. Ordinele de protecție se verifică pe maximul și minimul fiecărei bare.'
    },
    details: {
      risk: 'Risc și constanță',
      trades: 'Tranzacții',
      strategy: 'Strategia',
      benchmark: 'Reper',
      year: 'An',
      total: 'Total',
      days: (count: number) =>
        count === 1 ? '1 zi' : `${count}${count % 100 >= 20 || (count >= 100 && count % 100 === 0) ? ' de' : ''} zile`,
      rows: {
        averageDays: 'Cât ține o tranzacție',
        averageLoss: 'Pierdere medie',
        averageWin: 'Câștig mediu',
        bestMonth: 'Cea mai bună lună',
        bestWorst: 'Cea mai bună / cea mai slabă',
        calmar: 'Calmar',
        expectancy: 'Rezultat mediu pe tranzacție',
        exposure: 'Timp în piață',
        losingStreak: 'Pierderi la rând, cel mult',
        positiveMonths: 'Luni pe plus',
        profitFactor: 'Factor de profit',
        sharpe: 'Sharpe',
        sortino: 'Sortino',
        underwater: 'Cel mai mult sub maxim',
        volatility: 'Volatilitate pe an',
        worstMonth: 'Cea mai slabă lună'
      },
      hints: {
        averageDays: 'Media zilelor dintre intrare și ieșire.',
        averageLoss: 'Cât s-a pierdut, în medie, la o tranzacție pe minus.',
        averageWin: 'Cât s-a câștigat, în medie, la o tranzacție pe plus.',
        bestMonth: 'Cel mai mare câștig dintr-o lună calendaristică.',
        bestWorst: 'Rezultatele extreme ale tranzacțiilor încheiate.',
        calmar: 'Randamentul pe an împărțit la scăderea maximă. Peste 1 e bun.',
        expectancy: 'Media tuturor tranzacțiilor încheiate, câștiguri și pierderi la un loc.',
        exposure: 'Cât din perioadă strategia a fost în activ, nu în numerar.',
        losingStreak: 'Cea mai lungă serie de tranzacții pe minus, una după alta.',
        positiveMonths: 'Câte luni din perioadă s-au încheiat pe plus.',
        profitFactor: 'Banii câștigați pentru fiecare unitate pierdută. Sub 1 strategia pierde.',
        sharpe: 'Randamentul față de cât de mult oscilează. Peste 1 e bun.',
        sortino: 'Ca Sharpe, dar numără ca risc doar mișcările în jos.',
        underwater: 'Cel mai lung timp petrecut sub un maxim atins înainte.',
        volatility: 'Cât oscilează valoarea într-un an.',
        worstMonth: 'Cea mai mare pierdere dintr-o lună calendaristică.'
      }
    },
    chart: { strategy: 'Strategia', benchmark: 'Cumpără și păstrează', buy: 'C', sell: 'V' },
    workspace: {
      signals: 'Semnale estimate',
      trades: 'Tranzacțiile rulării',
      signalsHint: (buys: number) => `C cumpără, V vinde · ${buys === 1 ? '1 intrare' : `${buys} intrări`} în perioadă`,
      setStop: 'Stop-loss',
      setTarget: 'Take-profit',
      stopLine: (pct: number) => `Stop −${pct}%`,
      targetLine: (pct: number) => `Țintă +${pct}%`,
      loading: 'Se încarcă istoricul…',
      failed: 'Istoricul nu a putut fi încărcat.',
      needService: 'Graficul strategiei are nevoie de serviciul de date (vezi mai sus).'
    },
    trades: {
      none: 'Strategia nu a făcut nicio tranzacție în această perioadă.',
      entry: 'Intrare',
      exit: 'Ieșire',
      open: 'încă deschisă',
      prices: 'Preț',
      result: 'Rezultat',
      reason: 'Ieșire prin',
      reasons: { signal: 'semnal', stop_loss: 'stop-loss', take_profit: 'take-profit', trailing: 'trailing stop' }
    },
    runs: {
      strategy: 'Strategie',
      benchmark: 'Reper',
      title: 'Rulările tale',
      none: 'Nicio rulare încă. Alege un activ și o strategie, apoi apasă „Rulează backtestul”.',
      meta: (years: number, date: string) => `${years === 1 ? '1 an' : `${years} ani`} · ${date}`,
      vs: (value: string) => `reper ${value}`,
      delete: (symbol: string) => `Șterge rularea pentru ${symbol}`,
      deleteTitle: (name: string) => `Ștergi rularea „${name}”?`,
      deleteDescription: 'Rezultatul dispare din listă. O poți rula oricând din nou.',
      deleteConfirm: 'Șterge rularea'
    },
    ask: {
      title: 'Cere echipei să interpreteze rezultatul',
      subtitle: 'Robust sau noroc? Ce merită testat mai departe? Analiza apare în Research, la rapoarte.',
      noteLabel: 'Întrebarea ta',
      notePlaceholder: 'Opțional: de exemplu „aș folosi asta pentru partea de cripto din plan?”'
    },
    errors: {
      invalid: 'Simbolul sau strategia nu au putut fi citite.',
      noData: (symbol: string) => `Sursa de date nu are prețuri pentru ${symbol}.`,
      tooLittle: (symbol: string) => `Pentru ${symbol} există prea puțin istoric în perioada aleasă.`,
      restart: 'Serviciul de date pornit e dintr-o versiune mai veche. Repornește aplicația, apoi rulează din nou.',
      stoppedEarly: 'Motorul s-a oprit înainte de sfârșitul perioadei; rezultatul nu e complet, așa că nu îl arăt.',
      generic: 'Backtestul nu a reușit.'
    }
  },
  highlights: {
    title: 'Pe scurt',
    best: 'Cel mai bun de la cumpărare',
    worst: 'Cel mai slab de la cumpărare',
    today: 'Cel mai bun azi',
    largest: 'Cea mai mare poziție',
    top: (count: number) => (count === 1 ? 'O singură poziție' : `Primele ${count} la un loc`)
  },
  positions: {
    title: 'Poziții',
    sorted: 'Sortat după valoare',
    showAll: (count: number) => `Arată toate cele ${count} poziții`,
    showFewer: 'Arată mai puține',
    asset: 'Activ',
    today: 'Azi',
    price: 'Preț',
    value: 'Valoare',
    weight: 'Pondere',
    return: 'De la cumpărare',
    journalPrice: 'jurnal',
    journalPriceTip: 'Piața nu are un preț pentru acest activ; se folosește costul din jurnal.'
  }
} as const
