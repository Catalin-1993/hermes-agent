/** The Workflows page's words in Romanian. Every other bundle has this shape (`WorkflowsCopy`). */

import type {
  AnswerFieldType,
  NodeKind,
  NoteColor,
  OutputChannel,
  RunStatus,
  ScheduleMode,
  ShapeKind,
  StepStatus,
  TriggerType
} from './api'

export const ro = {
  nav: 'Workflows',
  openPage: 'Workflows: deschide',
  /** The entry in a Kanban card's menu that turns the card into a workflow. */
  automateCard: 'Automatizează asta',
  newWorkflow: 'Workflow nou',
  /** The sidebar row that stands in for Scheduled jobs: workflows and simple scheduled jobs, in one place. */
  automationsNav: 'Automatizări',
  /** A schedule and one agent step: what a cron routine does, made as a workflow that can grow. */
  newRoutine: 'Rutină nouă',
  teach: {
    title: 'Învață-l o sarcină',
    describe: 'Descrie în cuvinte',
    describeHint: 'Agentul păstrează pașii ca abilitate',
    show: 'Arată-i în browser',
    showHint: 'Înregistrează ce faci, pas cu pas',
    hint: 'Îi spui sau îi arăți o dată agentului cum se face, iar el păstrează pașii ca abilitate.',
    say: 'Modul de învățare e pornit. Spune cum se face sarcina, pas cu pas, apoi trimite.',
    steps: 'Mergi la pagina de la care pornești, apasă Record, fă sarcina, apoi apasă Stop.',
    close: 'Închide browserul',
    learning: 'Învață sarcina',
    asks: 'Agentul are o întrebare pentru tine.',
    done: 'A învățat.',
    failed: 'Sarcina nu a putut fi învățată.',
    openChat: 'Deschide chatul',
    stop: 'Oprește'
  },
  /** The Automations page: how a new automation starts, the simple job's form, the chat bar and the panel. */
  automations: {
    start: {
      title: 'Ce vrei să automatizezi?',
      hint: 'Spune în bara de jos ce vrei și cum, sau alege de unde pornești.',
      job: 'Rutină',
      jobHint:
        'Un agent face singur o sarcină: în fiecare dimineață, în zilele lucrătoare, săptămânal sau din oră în oră. Pornești de la zero sau de la un șablon.',
      workflow: 'Workflow complet',
      workflowHint: 'Mai mulți pași legați: verificări, aprobări, mesaje și alte declanșatoare.',
      recommended: 'Recomandat'
    },
    simple: {
      title: 'Job programat',
      hint: 'Un program și un agent care face sarcina.',
      when: 'Când rulează',
      what: 'Ce face agentul',
      results: 'Unde ajung rezultatele',
      more: 'Ai nevoie de mai mulți pași? Adaugă-i din „Add”; jobul devine un workflow complet.'
    },
    chat: {
      profileModel: 'Folosește modelul profilului',
      modelDenied:
        '(Am folosit modelul profilului: ca bara să poată folosi modelul ales, rulează o dată «hermes plugins enable workflows» și acceptă.)',
      working: 'Construiesc automatizarea',
      created: (name: string) => 'Am creat „' + name + '”.',
      updated: (name: string) => 'Am actualizat „' + name + '”.',
      failed: 'Nu am putut construi automatizarea.',
      noAnswer: 'Nu am înțeles. Spune-mi ce trebuie să facă și când.',
      dismiss: 'Închide'
    },
    resize: 'Trage pentru a redimensiona · dublu-click: mărimea implicită'
  },
  page: {
    title: 'Automatizări',
    subtitle: 'Pași legați între ei, porniți de un declanșator.',
    search: 'Caută',
    noMatch: 'Nimic nu se potrivește.',
    loadFailed: 'Nu am putut încărca workflow-urile.',
    pick: 'Alege o automatizare din listă sau creează una nouă.',
    openList: 'Toate automatizările',
    titleHint: 'Clic: toate automatizările · dublu-clic pe nume: redenumește',
    sortRecent: 'Recente',
    sortName: 'Nume',
    actions: (name: string) => `Acțiuni pentru „${name}”`,
    whenTitle: 'Când îl folosești',
    when: [
      'Un proces cu mai mulți pași care depind unul de altul, cu un punct de verificare (o aprobare).',
      'O sursă (program, webhook, mesaj) legată de o acțiune sau o notificare.',
      'Pentru o sarcină unică ajunge un task; pentru una repetată, cu un singur pas, o rutină cron.'
    ]
  },
  toolbar: {
    add: 'Adaugă',
    run: 'Rulează',
    runAll: 'Rulează tot workflow-ul',
    runFrom: 'Rulează de la pasul ales',
    runStep: 'Rulează doar pasul ales',
    pickStep: 'Alege un pas pe canvas',
    runs: 'Rulări',
    settings: 'Setări',
    saving: 'Se salvează…',
    saved: 'Salvat',
    saveFailed: 'Nesalvat',
    undo: 'Anulează',
    redo: 'Refă',
    fit: 'Încadrează',
    zoomIn: 'Mărește',
    zoomOut: 'Micșorează',
    more: 'Mai mult',
    duplicate: 'Duplică workflow-ul',
    versions: 'Versiuni',
    delete: 'Șterge workflow-ul',
    rename: 'Redenumește'
  },
  add: {
    steps: 'Pași',
    visual: 'Pe canvas',
    after: (name: string) => `Se leagă după „${name}”`
  },
  kinds: {
    trigger: { label: 'Declanșator', hint: 'Ce pornește workflow-ul.' },
    agent: { label: 'Agent', hint: 'Trimite sarcina unui agent Brain.' },
    llm: { label: 'LLM', hint: 'Un prompt către un model, cu system prompt opțional.' },
    image: { label: 'Imagine', hint: 'Generează sau modifică o imagine.' },
    video: { label: 'Video', hint: 'Generează un video, din text sau dintr-o imagine.' },
    condition: { label: 'Condiție', hint: 'Ramificație Da / Nu după o regulă.' },
    approval: { label: 'Aprobare', hint: 'Oprește fluxul până confirmi.' },
    answer: { label: 'Răspuns', hint: 'Cere câmpuri pe care le completezi tu.' },
    output: { label: 'Ieșire', hint: 'O notificare sau un mesaj pe un canal.' },
    text: { label: 'Text', hint: 'Un titlu pe canvas.' },
    note: { label: 'Notă', hint: 'O notă lipită pe canvas.' },
    shape: { label: 'Formă', hint: 'Un chenar care grupează pași.' }
  } satisfies Record<NodeKind, { hint: string; label: string }>,
  triggers: {
    manual: 'Manual',
    schedule: 'Program',
    webhook: 'Webhook',
    github: 'GitHub',
    discord: 'Discord',
    telegram: 'Telegram',
    slack: 'Slack',
    workflow: 'Workflow'
  } satisfies Record<TriggerType, string>,
  shortcuts: {
    title: 'Scurtături',
    items: [
      [['⌘', 'Z'], 'Anulează (și săgeata ←)'],
      [['⇧', '⌘', 'Z'], 'Refă (și săgeata →)'],
      [['⌫'], 'Șterge selecția'],
      [['⌘', 'D'], 'Duplică'],
      [['⌘', 'scroll'], 'Zoom']
    ] as [string[], string][]
  },
  triggerGroups: { start: 'Pornire', event: 'Eveniment', message: 'Mesaj' },
  after: {
    source: 'După workflow-ul',
    any: 'Oricare alt workflow',
    when: 'Când',
    whens: { succeeded: 'Reușește', failed: 'Eșuează', finished: 'Se termină (oricum)' },
    hint: 'Pornește singur când celălalt workflow se termină. Ultimul lui rezultat ajunge aici ca {{trigger.body}}; numele lui e {{trigger.source_name}}.',
    summary: (name: string, when: string) => `După ${name} · ${when.toLowerCase()}`,
    anyName: 'orice workflow'
  },
  schedule: {
    mode: 'Repetă',
    modes: {
      daily: 'Zilnic',
      weekdays: 'În zilele lucrătoare',
      weekly: 'Săptămânal',
      hourly: 'Din oră în oră',
      cron: 'Cron'
    } satisfies Record<ScheduleMode, string>,
    time: 'Ora',
    day: 'Ziua',
    minute: 'Minutul',
    cron: 'Expresie cron',
    cronHint: 'minut oră zi lună zi-a-săptămânii, de exemplu 0 9 * * 1-5',
    next: (when: string) => `Următoarea rulare: ${when}`,
    viaCron: 'Programul e o rutină cron a Brain, vizibilă și în Cron.'
  },
  channels: {
    notification: 'Notificare în Brain',
    chat: 'Răspuns în conversație',
    github: 'GitHub',
    discord: 'Discord',
    telegram: 'Telegram',
    slack: 'Slack'
  } satisfies Record<OutputChannel, string>,
  connect: {
    hooksOff: 'Declanșatorii din afara Brain sunt opriți. Îi pornești o dată, pentru toate workflow-urile.',
    hooksOn: 'Pornește declanșatorii',
    hooksBusy: 'Se pornesc…',
    hooksRestart: 'Porniți. Repornește gateway-ul ca să înceapă să asculte.',
    hooksFailed: 'Nu am putut porni declanșatorii.',
    webhookOff: 'Serverul de webhook-uri al Brain e oprit, așa că adresa nu primește nimic încă.',
    openWebhooks: 'Deschide Webhooks',
    routeOff: 'Adresa acestui workflow e oprită în pagina Webhooks.',
    preparing: 'Se pregătește adresa…',
    url: 'Adresa',
    secret: 'Secretul',
    show: 'Arată',
    hide: 'Ascunde',
    rotate: 'Secret nou',
    rotateTitle: 'Generezi un secret nou?',
    rotateDescription: 'Cel de acum nu mai funcționează din clipa asta: trebuie să-l schimbi și la cel care trimite.',
    rotateBusy: 'Se generează…',
    rotated: 'Secret nou generat.',
    test: 'Trimite un test',
    testing: 'Se trimite…',
    testOk: 'Testul a ajuns. Rularea apare în Rulări.',
    testRefused: (status: number, body: string) => `Serverul a răspuns ${status}: ${body}`,
    webhookHelp:
      'Trimite un POST cu un corp JSON, semnat cu secretul: X-Webhook-Timestamp (secunde) și X-Webhook-Signature-V2, HMAC-SHA256 al „timestamp.corp”. Corpul devine intrarea primului pas: {{input.câmp}}.',
    example: 'Exemplu cu curl',
    githubHelp:
      'În GitHub: Settings ▸ Webhooks ▸ Add webhook. Payload URL = adresa, Content type = application/json, Secret = secretul. GitHub trebuie să ajungă la adresă din internet (un tunel, de exemplu).',
    repository: 'Depozit',
    repositoryPlaceholder: 'owner/repo — gol = orice depozit',
    events: 'Evenimente',
    eventsHint: 'Niciunul ales = orice eveniment. Unul cu punct ține cont și de acțiune: pull_request.opened.',
    customEvent: 'Alt eveniment, de ex. pull_request.closed',
    addEvent: 'Adaugă',
    removeEvent: (event: string) => `Scoate ${event}`,
    botMissing: (platform: string) => `${platform} nu e conectat în Brain. Conectează botul în Setări ▸ Mesagerie.`,
    conversation: 'Conversația',
    anyConversation: 'Orice conversație',
    otherConversation: 'Alt ID…',
    conversationId: 'ID-ul conversației',
    filter: 'Doar mesajele care conțin',
    filterPlaceholder: 'gol = orice mesaj',
    passThrough: 'Agentul răspunde și el',
    passThroughHint: 'Oprit: mesajul e doar al workflow-ului. Pornit: agentul îi răspunde ca de obicei.',
    everyMessage: (platform: string) =>
      `Orice mesaj din ${platform} pornește workflow-ul, iar agentul nu mai răspunde. Alege o conversație sau un filtru.`,
    chatInput:
      'Mesajul e intrarea primului pas. {{trigger.user_name}} și {{trigger.chat_name}} spun de la cine și de unde vine.',
    homeChannel: 'Canalul principal',
    noHome: (platform: string) =>
      `${platform} nu are un canal principal. Alege o conversație sau setează-l scriind /sethome în chat.`,
    githubTarget: 'Issue sau pull request',
    githubTargetPlaceholder: 'owner/repo#123 — gol = cel al evenimentului',
    ghMissing: 'Pentru comentarii pe GitHub, instalează GitHub CLI (gh) și rulează gh auth login.',
    chatReply: 'Răspunde în conversația din care a venit mesajul, în același fir.',
    chatNeedsTrigger: 'Merge doar cu un declanșator Telegram, Discord sau Slack.'
  },
  media: {
    prompt: 'Ce să genereze',
    promptPlaceholder: 'Descrie imaginea. Gol = ieșirea pasului anterior.',
    videoPromptPlaceholder: 'Descrie video-ul. Gol = ieșirea pasului anterior.',
    source: 'Imagine de pornire (opțional)',
    sourcePlaceholder: '{{steps.<id>.image}}, un URL sau o cale',
    sourceHint: 'Cu o imagine, pasul Imagine o modifică, iar pasul Video o animă.',
    aspect: 'Format',
    aspects: { landscape: 'Peisaj', square: 'Pătrat', portrait: 'Portret' },
    resolution: 'Rezoluție',
    duration: 'Durată (secunde)',
    durationHint: '0 = cât alege furnizorul',
    notReady: (what: string) =>
      `Generarea de ${what} nu e configurată. Alege un furnizor și un model în Setări ▸ Unelte, apoi revino.`,
    uses: (provider: string, model: string) =>
      `Folosește ${provider || 'furnizorul implicit'}${model ? ` · ${model}` : ''}, ca agentul. Modelul se schimbă în Setări ▸ Unelte.`,
    images: 'imagini',
    videos: 'video'
  },
  files: {
    import: 'Importă',
    importHint: 'Importă un workflow exportat (.json)',
    imported: (name: string) => `„${name}” a fost importat.`,
    importFailed: 'Fișierul nu e un workflow Brain exportat.',
    export: 'Exportă ca fișier',
    exported: 'Workflow-ul a fost exportat. Secretul de webhook, rulările și versiunile nu sunt incluse.'
  },
  fieldTypes: { text: 'Text', number: 'Număr', boolean: 'Da / Nu', list: 'Listă' } satisfies Record<
    AnswerFieldType,
    string
  >,
  colors: {
    default: 'Neutru',
    yellow: 'Galben',
    green: 'Verde',
    blue: 'Albastru',
    purple: 'Mov',
    red: 'Roșu',
    orange: 'Portocaliu'
  } satisfies Record<NoteColor, string>,
  shapes: { rectangle: 'Dreptunghi', ellipse: 'Elipsă', diamond: 'Romb' } satisfies Record<ShapeKind, string>,
  inspector: {
    workflow: 'Workflow',
    name: 'Nume',
    description: 'Descriere',
    descriptionPlaceholder: 'Ce face workflow-ul, pe scurt',
    title: 'Titlu',
    titlePlaceholder: 'Un nume pentru pas',
    agent: 'Agent',
    defaultAgent: 'Agentul principal',
    task: 'Sarcina',
    taskPlaceholder: 'Ce trebuie să facă agentul. Poți folosi {{input}} pentru ce a dat pasul anterior.',
    timeout: 'Limită (minute)',
    prompt: 'Prompt',
    promptPlaceholder: 'Ce îi ceri modelului. {{input}} e ieșirea pasului anterior.',
    system: 'System prompt (opțional)',
    systemPlaceholder: 'Cum să răspundă modelul',
    model: 'Model (opțional)',
    modelPlaceholder: 'Gol = modelul activ',
    jsonOut: 'Răspuns JSON',
    jsonHint: 'Câmpurile lui pot fi citite de o Condiție: prioritate = ridicată',
    rule: 'Regula',
    rulePlaceholder: 'prioritate = ridicată și număr > 2',
    ruleHelp:
      'Compară câmpuri din ieșirea pasului anterior: =, !=, >, >=, <, <=, conține; leagă cu și / sau / nu, grupează cu paranteze.',
    ruleOk: 'Regula se citește corect.',
    branches: 'Ramura Da merge spre dreapta sus, ramura Nu spre dreapta jos.',
    message: 'Mesajul',
    approvalPlaceholder: 'Ce aprobi la acest pas',
    answerPlaceholder: 'Ce ți se cere la acest pas',
    fields: 'Câmpuri',
    addField: 'Adaugă câmp',
    fieldLabel: 'Eticheta',
    fieldType: 'Tip',
    fieldOptions: 'Opțiuni, separate prin virgulă (gol = listă liberă)',
    required: 'Obligatoriu',
    removeField: 'Scoate câmpul',
    channel: 'Canal',
    outputPlaceholder: 'Ce trimite. Gol = ieșirea pasului anterior.',
    target: 'Destinație',
    text: 'Text',
    size: 'Mărime',
    color: 'Culoare',
    shape: 'Formă',
    label: 'Etichetă',
    refs: 'Referințe',
    refsHelp: '{{input}} · {{input.câmp}} · {{steps.<id>.output}} · {{trigger.type}} · {{date}} · {{time}}',
    stepId: (id: string) => `ID pas: ${id}`,
    runFrom: 'Rulează de aici',
    runOnly: 'Doar acest pas',
    delete: 'Șterge pasul',
    duplicate: 'Duplică pasul',
    problems: 'De rezolvat'
  },
  runs: {
    title: 'Rulări',
    empty: 'Nicio rulare încă.',
    emptyHint: 'Apasă Rulează. Rularea nu așteaptă rezultatul: o urmărești aici.',
    modes: { all: 'Tot workflow-ul', from: 'De la un pas', step: 'Un singur pas' },
    triggers: (type: string): string => (ro.triggers[type as TriggerType] ?? type).toLowerCase(),
    status: {
      queued: 'În coadă',
      running: 'Rulează',
      waiting: 'Te așteaptă',
      succeeded: 'Reușită',
      failed: 'Eșuată',
      cancelled: 'Oprită',
      rejected: 'Respinsă'
    } satisfies Record<RunStatus, string>,
    stepStatus: {
      pending: 'În așteptare',
      running: 'Rulează',
      waiting: 'Te așteaptă',
      succeeded: 'Gata',
      failed: 'Eșuat',
      skipped: 'Sărit'
    } satisfies Record<StepStatus, string>,
    back: 'Toate rulările',
    cancel: 'Oprește',
    approve: 'Aprob',
    reject: 'Resping',
    note: 'Notă (opțional)',
    submit: 'Trimite',
    output: 'Ieșire',
    error: 'Eroare',
    noOutput: 'Fără ieșire.',
    duration: (seconds: number) =>
      seconds < 60
        ? `${Math.max(1, Math.round(seconds))} s`
        : `${Math.floor(seconds / 60)} min ${Math.round(seconds % 60)} s`,
    started: 'Rularea a pornit.',
    showOnCanvas: 'Arată pe canvas',
    hideOnCanvas: 'Ascunde de pe canvas',
    version: (v: number) => `v${v}`,
    waitingApproval: 'Așteaptă aprobarea ta',
    waitingAnswer: 'Așteaptă răspunsul tău'
  },
  versions: {
    title: 'Versiuni',
    hint: 'O versiune nouă apare când schimbi pașii, legăturile sau numele. Mutarea pe canvas nu face o versiune.',
    current: 'actuală',
    restore: 'Restaurează',
    restoreTitle: (v: number) => `Restaurezi v${v}?`,
    restoreDescription: 'Workflow-ul revine la pașii de atunci, ca o versiune nouă. Versiunea de acum rămâne în listă.',
    restoreBusy: 'Se restaurează…',
    restored: (v: number) => `Restaurat din v${v}.`,
    steps: (n: number) => (n === 1 ? '1 pas' : `${n} pași`),
    first: 'Cea mai veche versiune păstrată',
    noChange: 'Doar ajustări de setări',
    added: 'Adăugat',
    removed: 'Scos',
    changed: 'Modificat',
    linksAdded: (n: number) => (n === 1 ? '+1 legătură' : `+${n} legături`),
    linksRemoved: (n: number) => (n === 1 ? '−1 legătură' : `−${n} legături`),
    renamed: 'Redenumit',
    described: 'Descriere nouă',
    show: 'Arată pașii',
    hide: 'Ascunde pașii',
    empty: 'Nicio versiune încă.'
  },
  confirmDelete: {
    title: (name: string) => `Ștergi „${name}”?`,
    description: 'Se șterg și toate rulările și versiunile lui. Nu se poate anula.',
    confirm: 'Șterge',
    busy: 'Se șterge…'
  },
  notify: {
    succeeded: (name: string) => `„${name}” s-a terminat.`,
    failed: (name: string) => `„${name}” a eșuat.`,
    waiting: (name: string) => `„${name}” te așteaptă.`,
    open: 'Deschide'
  },
  list: {
    steps: (n: number) => (n === 1 ? '1 pas' : `${n} pași`),
    never: 'nerulat'
  },
  weekdays: ['Luni', 'Marți', 'Miercuri', 'Joi', 'Vineri', 'Sâmbătă', 'Duminică'],
  dateLocale: 'ro-RO',
  time: {
    now: 'acum',
    minutes: (n: number) => `acum ${n} min`,
    hours: (n: number) => `acum ${n} h`
  },
  summary: {
    cron: (expression: string) => `cron ${expression}`,
    cronEmpty: 'cron —',
    daily: (time: string) => `Zilnic la ${time}`,
    hourly: (minute: string) => `Din oră în oră, la minutul ${minute}`,
    weekdays: (time: string) => `Luni–vineri la ${time}`,
    weekly: (day: string, time: string) => `${day} la ${time}`,
    anyEvent: 'orice eveniment',
    chosenWorkflow: 'un workflow ales',
    oneConversation: 'o conversație',
    anyConversation: 'orice conversație',
    noTask: 'fără sarcină',
    noFields: 'fără câmpuri',
    awaitingConfirmation: 'Așteaptă confirmarea ta',
    noRule: 'fără regulă',
    fromPrevious: 'din pasul anterior',
    activeModel: 'model activ',
    noPrompt: 'fără prompt'
  },
  answerDefaults: {
    key: 'raspuns',
    label: 'Răspuns',
    newField: (n: number) => `Câmp ${n}`,
    listPlaceholder: 'unu, doi, trei'
  },
  problems: {
    rule_missing: () => 'Scrie regula condiției.',
    rule_empty: () => 'Regula e goală.',
    rule_unreadable: (at: string) => `Nu pot citi regula de la „${at}”.`,
    rule_unknown: (word: string) => `Nu înțeleg „${word}” din regulă.`,
    rule_paren: () => 'Lipsește „)” din regulă.',
    rule_value: () => 'Regula se termină înainte de o valoare.',
    agent_task: () => 'Scrie sarcina agentului.',
    llm_prompt: () => 'Scrie promptul.',
    answer_fields: () => 'Adaugă cel puțin un câmp.',
    chat_trigger: () => 'Răspunsul în conversație cere un declanșator Telegram, Discord sau Slack.',
    github_target: () => 'Scrie unde se comentează: owner/repo#123.',
    cron_missing: () => 'Scrie o expresie cron (de exemplu 0 9 * * 1-5).',
    cron_invalid: (expression: string) => `„${expression}” nu e o expresie cron validă.`
  } as Record<string, (arg: string) => string>,
  branch: { yes: 'Da', no: 'Nu' },
  untitled: 'Fără nume'
}

export type WorkflowsCopy = typeof ro
