/** The Workflows page's words in German. */

import type { TriggerType } from './api'
import type { WorkflowsCopy } from './copy-ro'

export const de: WorkflowsCopy = {
  nav: 'Workflows',
  openPage: 'Workflows: öffnen',
  automateCard: 'Automatisieren',
  newWorkflow: 'Neuer Workflow',
  automationsNav: 'Automatisierungen',
  newRoutine: 'Neue Routine',
  teach: {
    title: 'Aufgabe beibringen',
    describe: 'Beschreiben',
    describeHint: 'Der Agent behält die Schritte als Skill',
    show: 'Im Browser zeigen',
    showHint: 'Zeichnet auf, was du tust'
  },
  automations: {
    start: {
      title: 'Was möchtest du automatisieren?',
      hint: 'Sag unten in der Leiste, was du willst und wie, oder wähle einen Start.',
      job: 'Routine',
      jobHint:
        'Ein Agent erledigt eine Aufgabe von selbst: jeden Morgen, werktags, wöchentlich oder stündlich. Leer beginnen oder mit einer Vorlage.',
      workflow: 'Vollständiger Workflow',
      workflowHint: 'Mehrere verbundene Schritte: Prüfungen, Freigaben, Nachrichten und andere Auslöser.',
      recommended: 'Empfohlen'
    },
    simple: {
      title: 'Geplanter Job',
      hint: 'Ein Zeitplan und ein Agent, der die Aufgabe erledigt.',
      when: 'Wann er läuft',
      what: 'Was der Agent tut',
      results: 'Wohin die Ergebnisse gehen',
      more: 'Mehr Schritte nötig? Füge sie über „Add“ hinzu; der Job wird zum vollständigen Workflow.'
    },
    chat: {
      profileModel: 'Modell des Profils verwenden',
      modelDenied:
        '(Das Modell des Profils hat geantwortet: Damit die Leiste das gewählte Modell nutzt, einmal „hermes plugins enable workflows“ ausführen und zustimmen.)',
      working: 'Automatisierung wird erstellt',
      created: (name: string) => '„' + name + '“ erstellt.',
      updated: (name: string) => '„' + name + '“ aktualisiert.',
      failed: 'Die Automatisierung konnte nicht erstellt werden.',
      noAnswer: 'Das habe ich nicht verstanden. Sag mir, was sie tun soll und wann.',
      dismiss: 'Schließen'
    },
    resize: 'Ziehen zum Anpassen · Doppelklick: Standardgröße'
  },
  page: {
    title: 'Automatisierungen',
    subtitle: 'Miteinander verbundene Schritte, gestartet von einem Auslöser.',
    search: 'Suchen',
    noMatch: 'Nichts passt.',
    loadFailed: 'Die Workflows konnten nicht geladen werden.',
    pick: 'Wähle eine Automatisierung aus der Liste oder erstelle eine neue.',
    openList: 'Alle Automatisierungen',
    titleHint: 'Klick: alle Automatisierungen · Doppelklick auf den Namen: umbenennen',
    sortRecent: 'Zuletzt',
    sortName: 'Name',
    actions: (name: string) => `Aktionen für „${name}“`,
    whenTitle: 'Wann man ihn nutzt',
    when: [
      'Ein Prozess aus mehreren voneinander abhängigen Schritten, mit einem Kontrollpunkt (einer Freigabe).',
      'Eine Quelle (Zeitplan, Webhook, Nachricht), verbunden mit einer Aktion oder einer Benachrichtigung.',
      'Für eine einmalige Aufgabe reicht ein Task; für eine wiederholte mit nur einem Schritt eine Cron-Routine.'
    ]
  },
  toolbar: {
    add: 'Hinzufügen',
    run: 'Ausführen',
    runAll: 'Ganzen Workflow ausführen',
    runFrom: 'Ab dem gewählten Schritt ausführen',
    runStep: 'Nur den gewählten Schritt ausführen',
    pickStep: 'Wähle einen Schritt auf der Arbeitsfläche',
    runs: 'Läufe',
    settings: 'Einstellungen',
    saving: 'Wird gespeichert…',
    saved: 'Gespeichert',
    saveFailed: 'Nicht gespeichert',
    undo: 'Rückgängig',
    redo: 'Wiederholen',
    fit: 'Einpassen',
    zoomIn: 'Vergrößern',
    zoomOut: 'Verkleinern',
    more: 'Mehr',
    duplicate: 'Workflow duplizieren',
    versions: 'Versionen',
    delete: 'Workflow löschen',
    rename: 'Umbenennen'
  },
  add: {
    steps: 'Schritte',
    visual: 'Auf der Arbeitsfläche',
    after: (name: string) => `Verbunden nach „${name}“`
  },
  kinds: {
    trigger: { label: 'Auslöser', hint: 'Was den Workflow startet.' },
    agent: { label: 'Agent', hint: 'Schickt die Aufgabe an einen Brain-Agenten.' },
    llm: { label: 'LLM', hint: 'Ein Prompt an ein Modell, mit optionalem System-Prompt.' },
    image: { label: 'Bild', hint: 'Erzeugt oder bearbeitet ein Bild.' },
    video: { label: 'Video', hint: 'Erzeugt ein Video, aus Text oder aus einem Bild.' },
    condition: { label: 'Bedingung', hint: 'Ja/Nein-Verzweigung nach einer Regel.' },
    approval: { label: 'Freigabe', hint: 'Hält den Ablauf an, bis du bestätigst.' },
    answer: { label: 'Antwort', hint: 'Fragt Felder ab, die du ausfüllst.' },
    output: { label: 'Ausgabe', hint: 'Eine Benachrichtigung oder eine Nachricht in einem Kanal.' },
    text: { label: 'Text', hint: 'Eine Überschrift auf der Arbeitsfläche.' },
    note: { label: 'Notiz', hint: 'Eine Haftnotiz auf der Arbeitsfläche.' },
    shape: { label: 'Form', hint: 'Ein Rahmen, der Schritte gruppiert.' }
  },
  triggers: {
    manual: 'Manuell',
    schedule: 'Zeitplan',
    webhook: 'Webhook',
    github: 'GitHub',
    discord: 'Discord',
    telegram: 'Telegram',
    slack: 'Slack',
    workflow: 'Workflow'
  },
  shortcuts: {
    title: 'Tastenkürzel',
    items: [
      [['⌘', 'Z'], 'Rückgängig (und die ←-Taste)'],
      [['⇧', '⌘', 'Z'], 'Wiederholen (und die →-Taste)'],
      [['⌫'], 'Auswahl löschen'],
      [['⌘', 'D'], 'Duplizieren'],
      [['⌘', 'Scrollen'], 'Zoom']
    ]
  },
  triggerGroups: { start: 'Start', event: 'Ereignis', message: 'Nachricht' },
  after: {
    source: 'Nach dem Workflow',
    any: 'Jeder andere Workflow',
    when: 'Wenn',
    whens: { succeeded: 'Er gelingt', failed: 'Er scheitert', finished: 'Er endet (egal wie)' },
    hint: 'Startet von selbst, wenn der andere Workflow endet. Sein letztes Ergebnis kommt hier als {{trigger.body}} an; sein Name ist {{trigger.source_name}}.',
    summary: (name: string, when: string) => `Nach ${name} · ${when.toLowerCase()}`,
    anyName: 'jedem Workflow'
  },
  schedule: {
    mode: 'Wiederholen',
    modes: {
      daily: 'Täglich',
      weekdays: 'An Werktagen',
      weekly: 'Wöchentlich',
      hourly: 'Stündlich',
      cron: 'Cron'
    },
    time: 'Uhrzeit',
    day: 'Tag',
    minute: 'Minute',
    cron: 'Cron-Ausdruck',
    cronHint: 'Minute Stunde Tag Monat Wochentag, zum Beispiel 0 9 * * 1-5',
    next: (when: string) => `Nächster Lauf: ${when}`,
    viaCron: 'Der Zeitplan ist eine Cron-Routine von Brain, auch unter Cron sichtbar.'
  },
  channels: {
    notification: 'Brain-Benachrichtigung',
    chat: 'Antwort in der Unterhaltung',
    github: 'GitHub',
    discord: 'Discord',
    telegram: 'Telegram',
    slack: 'Slack'
  },
  connect: {
    hooksOff: 'Auslöser von außerhalb von Brain sind aus. Du schaltest sie einmal ein, für alle Workflows.',
    hooksOn: 'Auslöser einschalten',
    hooksBusy: 'Wird eingeschaltet…',
    hooksRestart: 'Eingeschaltet. Starte das Gateway neu, damit es zuhört.',
    hooksFailed: 'Die Auslöser konnten nicht eingeschaltet werden.',
    webhookOff: 'Der Webhook-Server von Brain ist aus, diese Adresse empfängt also noch nichts.',
    openWebhooks: 'Webhooks öffnen',
    routeOff: 'Die Adresse dieses Workflows ist auf der Webhooks-Seite ausgeschaltet.',
    preparing: 'Adresse wird vorbereitet…',
    url: 'Adresse',
    secret: 'Geheimnis',
    show: 'Anzeigen',
    hide: 'Ausblenden',
    rotate: 'Neues Geheimnis',
    rotateTitle: 'Neues Geheimnis erzeugen?',
    rotateDescription: 'Das aktuelle funktioniert ab sofort nicht mehr: du musst es auch beim Absender ändern.',
    rotateBusy: 'Wird erzeugt…',
    rotated: 'Neues Geheimnis erzeugt.',
    test: 'Test senden',
    testing: 'Wird gesendet…',
    testOk: 'Der Test ist angekommen. Der Lauf erscheint unter Läufe.',
    testRefused: (status: number, body: string) => `Der Server antwortete ${status}: ${body}`,
    webhookHelp:
      'Sende einen POST mit JSON-Inhalt, signiert mit dem Geheimnis: X-Webhook-Timestamp (Sekunden) und X-Webhook-Signature-V2, HMAC-SHA256 von „Zeitstempel.Inhalt“. Der Inhalt wird zur Eingabe des ersten Schritts: {{input.feld}}.',
    example: 'Beispiel mit curl',
    githubHelp:
      'In GitHub: Settings ▸ Webhooks ▸ Add webhook. Payload URL = die Adresse, Content type = application/json, Secret = das Geheimnis. GitHub muss die Adresse aus dem Internet erreichen (zum Beispiel über einen Tunnel).',
    repository: 'Repository',
    repositoryPlaceholder: 'owner/repo — leer = jedes Repository',
    events: 'Ereignisse',
    eventsHint: 'Keines gewählt = jedes Ereignis. Eines mit Punkt prüft auch die Aktion: pull_request.opened.',
    customEvent: 'Ein anderes Ereignis, z. B. pull_request.closed',
    addEvent: 'Hinzufügen',
    removeEvent: (event: string) => `${event} entfernen`,
    botMissing: (platform: string) =>
      `${platform} ist nicht mit Brain verbunden. Verbinde den Bot unter Einstellungen ▸ Messaging.`,
    conversation: 'Unterhaltung',
    anyConversation: 'Jede Unterhaltung',
    otherConversation: 'Andere ID…',
    conversationId: 'ID der Unterhaltung',
    filter: 'Nur Nachrichten, die enthalten',
    filterPlaceholder: 'leer = jede Nachricht',
    passThrough: 'Der Agent antwortet auch',
    passThroughHint: 'Aus: die Nachricht gehört nur dem Workflow. An: der Agent antwortet wie gewohnt.',
    everyMessage: (platform: string) =>
      `Jede ${platform}-Nachricht startet den Workflow, und der Agent antwortet nicht mehr. Wähle eine Unterhaltung oder einen Filter.`,
    chatInput:
      'Die Nachricht ist die Eingabe des ersten Schritts. {{trigger.user_name}} und {{trigger.chat_name}} sagen, von wem und woher sie kommt.',
    homeChannel: 'Hauptkanal',
    noHome: (platform: string) =>
      `${platform} hat keinen Hauptkanal. Wähle eine Unterhaltung oder lege einen fest, indem du /sethome im Chat schreibst.`,
    githubTarget: 'Issue oder Pull Request',
    githubTargetPlaceholder: 'owner/repo#123 — leer = der des Ereignisses',
    ghMissing: 'Für GitHub-Kommentare installiere die GitHub CLI (gh) und führe gh auth login aus.',
    chatReply: 'Antwortet in der Unterhaltung, aus der die Nachricht kam, im selben Thread.',
    chatNeedsTrigger: 'Funktioniert nur mit einem Telegram-, Discord- oder Slack-Auslöser.'
  },
  media: {
    prompt: 'Was erzeugt werden soll',
    promptPlaceholder: 'Beschreibe das Bild. Leer = die Ausgabe des vorigen Schritts.',
    videoPromptPlaceholder: 'Beschreibe das Video. Leer = die Ausgabe des vorigen Schritts.',
    source: 'Ausgangsbild (optional)',
    sourcePlaceholder: '{{steps.<id>.image}}, eine URL oder ein Pfad',
    sourceHint: 'Mit einem Bild bearbeitet der Bild-Schritt es und der Video-Schritt animiert es.',
    aspect: 'Format',
    aspects: { landscape: 'Querformat', square: 'Quadrat', portrait: 'Hochformat' },
    resolution: 'Auflösung',
    duration: 'Länge (Sekunden)',
    durationHint: '0 = was der Anbieter wählt',
    notReady: (what: string) =>
      `Die ${what} ist nicht eingerichtet. Wähle einen Anbieter und ein Modell unter Einstellungen ▸ Werkzeuge und komm zurück.`,
    uses: (provider: string, model: string) =>
      `Nutzt ${provider || 'den Standardanbieter'}${model ? ` · ${model}` : ''}, wie der Agent. Das Modell änderst du unter Einstellungen ▸ Werkzeuge.`,
    images: 'Bilderzeugung',
    videos: 'Videoerzeugung'
  },
  files: {
    import: 'Importieren',
    importHint: 'Einen exportierten Workflow importieren (.json)',
    imported: (name: string) => `„${name}“ wurde importiert.`,
    importFailed: 'Die Datei ist kein exportierter Brain-Workflow.',
    export: 'Als Datei exportieren',
    exported: 'Der Workflow wurde exportiert. Webhook-Geheimnis, Läufe und Versionen sind nicht enthalten.'
  },
  fieldTypes: { text: 'Text', number: 'Zahl', boolean: 'Ja / Nein', list: 'Liste' },
  colors: {
    default: 'Neutral',
    yellow: 'Gelb',
    green: 'Grün',
    blue: 'Blau',
    purple: 'Lila',
    red: 'Rot',
    orange: 'Orange'
  },
  shapes: { rectangle: 'Rechteck', ellipse: 'Ellipse', diamond: 'Raute' },
  inspector: {
    workflow: 'Workflow',
    name: 'Name',
    description: 'Beschreibung',
    descriptionPlaceholder: 'Was der Workflow tut, kurz',
    title: 'Titel',
    titlePlaceholder: 'Ein Name für den Schritt',
    agent: 'Agent',
    defaultAgent: 'Hauptagent',
    task: 'Aufgabe',
    taskPlaceholder: 'Was der Agent tun soll. Nutze {{input}} für das, was der vorige Schritt geliefert hat.',
    timeout: 'Limit (Minuten)',
    prompt: 'Prompt',
    promptPlaceholder: 'Was du das Modell fragst. {{input}} ist die Ausgabe des vorigen Schritts.',
    system: 'System-Prompt (optional)',
    systemPlaceholder: 'Wie das Modell antworten soll',
    model: 'Modell (optional)',
    modelPlaceholder: 'Leer = das aktive Modell',
    jsonOut: 'JSON-Antwort',
    jsonHint: 'Ihre Felder kann eine Bedingung lesen: prioritaet = hoch',
    rule: 'Regel',
    rulePlaceholder: 'prioritaet = hoch and anzahl > 2',
    ruleHelp:
      'Vergleicht Felder aus der Ausgabe des vorigen Schritts: =, !=, >, >=, <, <=, contains; verbinde mit and / or / not, gruppiere mit Klammern.',
    ruleOk: 'Die Regel ist lesbar.',
    branches: 'Der Ja-Zweig geht nach rechts oben, der Nein-Zweig nach rechts unten.',
    message: 'Nachricht',
    approvalPlaceholder: 'Was du bei diesem Schritt freigibst',
    answerPlaceholder: 'Was bei diesem Schritt von dir verlangt wird',
    fields: 'Felder',
    addField: 'Feld hinzufügen',
    fieldLabel: 'Beschriftung',
    fieldType: 'Typ',
    fieldOptions: 'Optionen, durch Kommas getrennt (leer = freie Liste)',
    required: 'Pflichtfeld',
    removeField: 'Feld entfernen',
    channel: 'Kanal',
    outputPlaceholder: 'Was gesendet wird. Leer = die Ausgabe des vorigen Schritts.',
    target: 'Ziel',
    text: 'Text',
    size: 'Größe',
    color: 'Farbe',
    shape: 'Form',
    label: 'Beschriftung',
    refs: 'Verweise',
    refsHelp: '{{input}} · {{input.feld}} · {{steps.<id>.output}} · {{trigger.type}} · {{date}} · {{time}}',
    stepId: (id: string) => `Schritt-ID: ${id}`,
    runFrom: 'Ab hier ausführen',
    runOnly: 'Nur diesen Schritt',
    delete: 'Schritt löschen',
    duplicate: 'Schritt duplizieren',
    problems: 'Zu beheben'
  },
  runs: {
    title: 'Läufe',
    empty: 'Noch keine Läufe.',
    emptyHint: 'Drücke Ausführen. Ein Lauf wartet nicht auf das Ergebnis: du verfolgst ihn hier.',
    modes: { all: 'Ganzer Workflow', from: 'Ab einem Schritt', step: 'Ein einzelner Schritt' },
    triggers: (type: string): string => (de.triggers[type as TriggerType] ?? type).toLowerCase(),
    status: {
      queued: 'In der Warteschlange',
      running: 'Läuft',
      waiting: 'Wartet auf dich',
      succeeded: 'Erfolgreich',
      failed: 'Fehlgeschlagen',
      cancelled: 'Gestoppt',
      rejected: 'Abgelehnt'
    },
    stepStatus: {
      pending: 'Ausstehend',
      running: 'Läuft',
      waiting: 'Wartet auf dich',
      succeeded: 'Fertig',
      failed: 'Fehlgeschlagen',
      skipped: 'Übersprungen'
    },
    back: 'Alle Läufe',
    cancel: 'Stoppen',
    approve: 'Freigeben',
    reject: 'Ablehnen',
    note: 'Notiz (optional)',
    submit: 'Senden',
    output: 'Ausgabe',
    error: 'Fehler',
    noOutput: 'Keine Ausgabe.',
    duration: (seconds: number) =>
      seconds < 60
        ? `${Math.max(1, Math.round(seconds))} s`
        : `${Math.floor(seconds / 60)} min ${Math.round(seconds % 60)} s`,
    started: 'Der Lauf hat begonnen.',
    showOnCanvas: 'Auf der Arbeitsfläche zeigen',
    hideOnCanvas: 'Von der Arbeitsfläche ausblenden',
    version: (v: number) => `v${v}`,
    waitingApproval: 'Wartet auf deine Freigabe',
    waitingAnswer: 'Wartet auf deine Antwort'
  },
  versions: {
    title: 'Versionen',
    hint: 'Eine neue Version entsteht, wenn du Schritte, Verbindungen oder den Namen änderst. Verschieben auf der Arbeitsfläche erzeugt keine Version.',
    current: 'aktuell',
    restore: 'Wiederherstellen',
    restoreTitle: (v: number) => `v${v} wiederherstellen?`,
    restoreDescription:
      'Der Workflow kehrt zu den damaligen Schritten zurück, als neue Version. Die aktuelle Version bleibt in der Liste.',
    restoreBusy: 'Wird wiederhergestellt…',
    restored: (v: number) => `Aus v${v} wiederhergestellt.`,
    steps: (n: number) => (n === 1 ? '1 Schritt' : `${n} Schritte`),
    first: 'Die älteste aufbewahrte Version',
    noChange: 'Nur Einstellungen angepasst',
    added: 'Hinzugefügt',
    removed: 'Entfernt',
    changed: 'Geändert',
    linksAdded: (n: number) => (n === 1 ? '+1 Verbindung' : `+${n} Verbindungen`),
    linksRemoved: (n: number) => (n === 1 ? '−1 Verbindung' : `−${n} Verbindungen`),
    renamed: 'Umbenannt',
    described: 'Neue Beschreibung',
    show: 'Schritte zeigen',
    hide: 'Schritte ausblenden',
    empty: 'Noch keine Versionen.'
  },
  confirmDelete: {
    title: (name: string) => `„${name}“ löschen?`,
    description: 'Alle Läufe und Versionen werden ebenfalls gelöscht. Das lässt sich nicht rückgängig machen.',
    confirm: 'Löschen',
    busy: 'Wird gelöscht…'
  },
  notify: {
    succeeded: (name: string) => `„${name}“ ist fertig.`,
    failed: (name: string) => `„${name}“ ist fehlgeschlagen.`,
    waiting: (name: string) => `„${name}“ wartet auf dich.`,
    open: 'Öffnen'
  },
  list: {
    steps: (n: number) => (n === 1 ? '1 Schritt' : `${n} Schritte`),
    never: 'nie ausgeführt'
  },
  weekdays: ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'],
  dateLocale: 'de-DE',
  time: {
    now: 'gerade eben',
    minutes: (n: number) => `vor ${n} Min.`,
    hours: (n: number) => `vor ${n} Std.`
  },
  summary: {
    cron: (expression: string) => `cron ${expression}`,
    cronEmpty: 'cron —',
    daily: (time: string) => `Täglich um ${time}`,
    hourly: (minute: string) => `Stündlich, zur Minute ${minute}`,
    weekdays: (time: string) => `Montag–Freitag um ${time}`,
    weekly: (day: string, time: string) => `${day} um ${time}`,
    anyEvent: 'jedes Ereignis',
    chosenWorkflow: 'einem gewählten Workflow',
    oneConversation: 'eine Unterhaltung',
    anyConversation: 'jede Unterhaltung',
    noTask: 'keine Aufgabe',
    noFields: 'keine Felder',
    awaitingConfirmation: 'Wartet auf deine Bestätigung',
    noRule: 'keine Regel',
    fromPrevious: 'aus dem vorigen Schritt',
    activeModel: 'aktives Modell',
    noPrompt: 'kein Prompt'
  },
  answerDefaults: {
    key: 'antwort',
    label: 'Antwort',
    newField: (n: number) => `Feld ${n}`,
    listPlaceholder: 'eins, zwei, drei'
  },
  problems: {
    rule_missing: () => 'Schreibe die Regel der Bedingung.',
    rule_empty: () => 'Die Regel ist leer.',
    rule_unreadable: (at: string) => `Die Regel ist ab „${at}“ nicht lesbar.`,
    rule_unknown: (word: string) => `„${word}“ in der Regel ist unverständlich.`,
    rule_paren: () => 'In der Regel fehlt „)“.',
    rule_value: () => 'Die Regel endet vor einem Wert.',
    agent_task: () => 'Schreibe die Aufgabe des Agenten.',
    llm_prompt: () => 'Schreibe den Prompt.',
    answer_fields: () => 'Füge mindestens ein Feld hinzu.',
    chat_trigger: () => 'Eine Antwort in der Unterhaltung braucht einen Telegram-, Discord- oder Slack-Auslöser.',
    github_target: () => 'Gib an, wo kommentiert wird: owner/repo#123.',
    cron_missing: () => 'Schreibe einen Cron-Ausdruck (zum Beispiel 0 9 * * 1-5).',
    cron_invalid: (expression: string) => `„${expression}“ ist kein gültiger Cron-Ausdruck.`
  },
  branch: { yes: 'Ja', no: 'Nein' },
  untitled: 'Ohne Titel'
}
