/** The Workflows page's words in French. */

import type { TriggerType } from './api'
import type { WorkflowsCopy } from './copy-ro'

export const fr: WorkflowsCopy = {
  nav: 'Workflows',
  openPage: 'Workflows : ouvrir',
  automateCard: 'Automatiser ceci',
  newWorkflow: 'Nouveau workflow',
  automationsNav: 'Automatisations',
  newRoutine: 'Nouvelle routine',
  teach: {
    title: 'Apprendre une tâche',
    describe: 'La décrire',
    describeHint: 'L’agent garde les étapes comme compétence',
    show: 'La montrer dans le navigateur',
    showHint: 'Enregistre ce que vous faites',
    hint: 'Vous dites ou montrez une fois à l’agent comment faire, et il garde les étapes comme compétence.',
    say: 'Le mode apprentissage est activé. Décrivez la tâche étape par étape, puis envoyez.',
    steps: 'Ouvrez la page de départ, appuyez sur « Record », faites la tâche, puis appuyez sur « Stop ».',
    close: 'Fermer le navigateur',
    learning: 'Apprentissage de la tâche',
    asks: 'L’agent a une question pour vous.',
    done: 'C’est appris.',
    failed: 'La tâche n’a pas pu être apprise.',
    openChat: 'Ouvrir le chat',
    stop: 'Arrêter'
  },
  automations: {
    start: {
      title: 'Que voulez-vous automatiser ?',
      hint: 'Dites dans la barre du bas ce que vous voulez et comment, ou choisissez un point de départ.',
      job: 'Routine',
      jobHint:
        'Un agent fait une tâche de lui-même : chaque matin, en semaine, chaque semaine ou chaque heure. Partez de zéro ou d’un modèle.',
      workflow: 'Workflow complet',
      workflowHint: 'Plusieurs étapes liées : vérifications, validations, messages et autres déclencheurs.',
      recommended: 'Recommandé'
    },
    simple: {
      title: 'Tâche planifiée',
      hint: 'Un horaire et un agent qui fait la tâche.',
      when: 'Quand elle s’exécute',
      what: 'Ce que fait l’agent',
      results: 'Où vont les résultats',
      more: 'Besoin de plus d’étapes ? Ajoutez-les depuis « Add » ; la tâche devient un workflow complet.'
    },
    chat: {
      profileModel: 'Utiliser le modèle du profil',
      modelDenied:
        '(Le modèle du profil a répondu : pour que la barre utilise le modèle choisi, lancez une fois « hermes plugins enable workflows » et acceptez.)',
      working: 'Création de l’automatisation',
      created: (name: string) => '« ' + name + ' » créée.',
      updated: (name: string) => '« ' + name + ' » mise à jour.',
      failed: 'Impossible de créer l’automatisation.',
      noAnswer: 'Je n’ai pas compris. Dites-moi ce qu’elle doit faire, et quand.',
      dismiss: 'Fermer'
    },
    resize: 'Glisser pour redimensionner · double-clic : taille par défaut'
  },
  page: {
    title: 'Automatisations',
    subtitle: 'Des étapes reliées entre elles, lancées par un déclencheur.',
    search: 'Rechercher',
    noMatch: 'Aucun résultat.',
    loadFailed: 'Impossible de charger les workflows.',
    pick: 'Choisissez une automatisation dans la liste ou créez-en une.',
    openList: 'Toutes les automatisations',
    titleHint: 'Clic : toutes les automatisations · double-clic sur le nom : renommer',
    sortRecent: 'Récents',
    sortName: 'Nom',
    actions: (name: string) => `Actions pour « ${name} »`,
    whenTitle: 'Quand l’utiliser',
    when: [
      'Un processus en plusieurs étapes qui dépendent les unes des autres, avec un point de contrôle (une approbation).',
      'Une source (horaire, webhook, message) reliée à une action ou à une notification.',
      'Pour une tâche ponctuelle, une tâche suffit ; pour une tâche répétée à une seule étape, une routine cron.'
    ]
  },
  toolbar: {
    add: 'Ajouter',
    run: 'Exécuter',
    runAll: 'Exécuter tout le workflow',
    runFrom: 'Exécuter à partir de l’étape choisie',
    runStep: 'Exécuter seulement l’étape choisie',
    pickStep: 'Choisissez une étape sur le canevas',
    runs: 'Exécutions',
    settings: 'Réglages',
    saving: 'Enregistrement…',
    saved: 'Enregistré',
    saveFailed: 'Non enregistré',
    undo: 'Annuler',
    redo: 'Rétablir',
    fit: 'Ajuster',
    zoomIn: 'Agrandir',
    zoomOut: 'Réduire',
    more: 'Plus',
    duplicate: 'Dupliquer le workflow',
    versions: 'Versions',
    delete: 'Supprimer le workflow',
    rename: 'Renommer'
  },
  add: {
    steps: 'Étapes',
    visual: 'Sur le canevas',
    after: (name: string) => `Relié après « ${name} »`
  },
  kinds: {
    trigger: { label: 'Déclencheur', hint: 'Ce qui lance le workflow.' },
    agent: { label: 'Agent', hint: 'Envoie la tâche à un agent Brain.' },
    llm: { label: 'LLM', hint: 'Un prompt vers un modèle, avec un prompt système facultatif.' },
    image: { label: 'Image', hint: 'Génère ou modifie une image.' },
    video: { label: 'Vidéo', hint: 'Génère une vidéo, à partir d’un texte ou d’une image.' },
    condition: { label: 'Condition', hint: 'Branche Oui / Non selon une règle.' },
    approval: { label: 'Approbation', hint: 'Arrête le flux jusqu’à votre confirmation.' },
    answer: { label: 'Réponse', hint: 'Demande des champs que vous remplissez.' },
    output: { label: 'Sortie', hint: 'Une notification ou un message sur un canal.' },
    text: { label: 'Texte', hint: 'Un titre sur le canevas.' },
    note: { label: 'Note', hint: 'Une note collée sur le canevas.' },
    shape: { label: 'Forme', hint: 'Un cadre qui regroupe des étapes.' }
  },
  triggers: {
    manual: 'Manuel',
    schedule: 'Horaire',
    webhook: 'Webhook',
    github: 'GitHub',
    discord: 'Discord',
    telegram: 'Telegram',
    slack: 'Slack',
    workflow: 'Workflow'
  },
  shortcuts: {
    title: 'Raccourcis',
    items: [
      [['⌘', 'Z'], 'Annuler (et la flèche ←)'],
      [['⇧', '⌘', 'Z'], 'Rétablir (et la flèche →)'],
      [['⌫'], 'Supprimer la sélection'],
      [['⌘', 'D'], 'Dupliquer'],
      [['⌘', 'défilement'], 'Zoom']
    ]
  },
  triggerGroups: { start: 'Démarrage', event: 'Événement', message: 'Message' },
  after: {
    source: 'Après le workflow',
    any: 'N’importe quel autre workflow',
    when: 'Quand',
    whens: { succeeded: 'Il réussit', failed: 'Il échoue', finished: 'Il se termine (dans tous les cas)' },
    hint: 'Démarre tout seul quand l’autre workflow se termine. Son dernier résultat arrive ici comme {{trigger.body}} ; son nom est {{trigger.source_name}}.',
    summary: (name: string, when: string) => `Après ${name} · ${when.toLowerCase()}`,
    anyName: 'n’importe quel workflow'
  },
  schedule: {
    mode: 'Répéter',
    modes: {
      daily: 'Chaque jour',
      weekdays: 'Les jours ouvrés',
      weekly: 'Chaque semaine',
      hourly: 'Toutes les heures',
      cron: 'Cron'
    },
    time: 'Heure',
    day: 'Jour',
    minute: 'Minute',
    cron: 'Expression cron',
    cronHint: 'minute heure jour mois jour-de-la-semaine, par exemple 0 9 * * 1-5',
    next: (when: string) => `Prochaine exécution : ${when}`,
    viaCron: 'L’horaire est une routine cron de Brain, visible aussi dans Cron.'
  },
  channels: {
    notification: 'Notification Brain',
    chat: 'Réponse dans la conversation',
    github: 'GitHub',
    discord: 'Discord',
    telegram: 'Telegram',
    slack: 'Slack'
  },
  connect: {
    hooksOff:
      'Les déclencheurs extérieurs à Brain sont désactivés. Vous les activez une fois, pour tous les workflows.',
    hooksOn: 'Activer les déclencheurs',
    hooksBusy: 'Activation…',
    hooksRestart: 'Activés. Redémarrez la passerelle pour qu’elle commence à écouter.',
    hooksFailed: 'Impossible d’activer les déclencheurs.',
    webhookOff: 'Le serveur de webhooks de Brain est arrêté, cette adresse ne reçoit donc encore rien.',
    openWebhooks: 'Ouvrir Webhooks',
    routeOff: 'L’adresse de ce workflow est désactivée dans la page Webhooks.',
    preparing: 'Préparation de l’adresse…',
    url: 'Adresse',
    secret: 'Secret',
    show: 'Afficher',
    hide: 'Masquer',
    rotate: 'Nouveau secret',
    rotateTitle: 'Générer un nouveau secret ?',
    rotateDescription: 'L’actuel cesse de fonctionner immédiatement : il faut aussi le changer chez l’expéditeur.',
    rotateBusy: 'Génération…',
    rotated: 'Nouveau secret généré.',
    test: 'Envoyer un test',
    testing: 'Envoi…',
    testOk: 'Le test est arrivé. L’exécution apparaît dans Exécutions.',
    testRefused: (status: number, body: string) => `Le serveur a répondu ${status} : ${body}`,
    webhookHelp:
      'Envoyez un POST avec un corps JSON, signé avec le secret : X-Webhook-Timestamp (secondes) et X-Webhook-Signature-V2, HMAC-SHA256 de « horodatage.corps ». Le corps devient l’entrée de la première étape : {{input.champ}}.',
    example: 'Exemple avec curl',
    githubHelp:
      'Dans GitHub : Settings ▸ Webhooks ▸ Add webhook. Payload URL = l’adresse, Content type = application/json, Secret = le secret. GitHub doit pouvoir joindre l’adresse depuis Internet (via un tunnel, par exemple).',
    repository: 'Dépôt',
    repositoryPlaceholder: 'owner/repo — vide = n’importe quel dépôt',
    events: 'Événements',
    eventsHint:
      'Aucun choisi = n’importe quel événement. Un avec un point vérifie aussi l’action : pull_request.opened.',
    customEvent: 'Un autre événement, p. ex. pull_request.closed',
    addEvent: 'Ajouter',
    removeEvent: (event: string) => `Retirer ${event}`,
    botMissing: (platform: string) =>
      `${platform} n’est pas connecté à Brain. Connectez le bot dans Réglages ▸ Messagerie.`,
    conversation: 'Conversation',
    anyConversation: 'N’importe quelle conversation',
    otherConversation: 'Autre ID…',
    conversationId: 'ID de la conversation',
    filter: 'Seulement les messages contenant',
    filterPlaceholder: 'vide = n’importe quel message',
    passThrough: 'L’agent répond aussi',
    passThroughHint:
      'Désactivé : le message appartient seulement au workflow. Activé : l’agent y répond comme d’habitude.',
    everyMessage: (platform: string) =>
      `Chaque message ${platform} lance le workflow, et l’agent ne répond plus. Choisissez une conversation ou un filtre.`,
    chatInput:
      'Le message est l’entrée de la première étape. {{trigger.user_name}} et {{trigger.chat_name}} indiquent qui l’a envoyé et d’où.',
    homeChannel: 'Canal principal',
    noHome: (platform: string) =>
      `${platform} n’a pas de canal principal. Choisissez une conversation ou définissez-en un en tapant /sethome dans le chat.`,
    githubTarget: 'Issue ou pull request',
    githubTargetPlaceholder: 'owner/repo#123 — vide = celui de l’événement',
    ghMissing: 'Pour les commentaires GitHub, installez GitHub CLI (gh) et lancez gh auth login.',
    chatReply: 'Répond dans la conversation d’où vient le message, dans le même fil.',
    chatNeedsTrigger: 'Fonctionne seulement avec un déclencheur Telegram, Discord ou Slack.'
  },
  media: {
    prompt: 'Que générer',
    promptPlaceholder: 'Décrivez l’image. Vide = la sortie de l’étape précédente.',
    videoPromptPlaceholder: 'Décrivez la vidéo. Vide = la sortie de l’étape précédente.',
    source: 'Image de départ (facultatif)',
    sourcePlaceholder: '{{steps.<id>.image}}, une URL ou un chemin',
    sourceHint: 'Avec une image, l’étape Image la modifie et l’étape Vidéo l’anime.',
    aspect: 'Format',
    aspects: { landscape: 'Paysage', square: 'Carré', portrait: 'Portrait' },
    resolution: 'Résolution',
    duration: 'Durée (secondes)',
    durationHint: '0 = ce que choisit le fournisseur',
    notReady: (what: string) =>
      `La génération ${what} n’est pas configurée. Choisissez un fournisseur et un modèle dans Réglages ▸ Outils, puis revenez.`,
    uses: (provider: string, model: string) =>
      `Utilise ${provider || 'le fournisseur par défaut'}${model ? ` · ${model}` : ''}, comme l’agent. Le modèle se change dans Réglages ▸ Outils.`,
    images: 'd’images',
    videos: 'de vidéos'
  },
  files: {
    import: 'Importer',
    importHint: 'Importer un workflow exporté (.json)',
    imported: (name: string) => `« ${name} » a été importé.`,
    importFailed: 'Le fichier n’est pas un workflow Brain exporté.',
    export: 'Exporter en fichier',
    exported: 'Le workflow a été exporté. Le secret du webhook, les exécutions et les versions ne sont pas inclus.'
  },
  fieldTypes: { text: 'Texte', number: 'Nombre', boolean: 'Oui / Non', list: 'Liste' },
  colors: {
    default: 'Neutre',
    yellow: 'Jaune',
    green: 'Vert',
    blue: 'Bleu',
    purple: 'Violet',
    red: 'Rouge',
    orange: 'Orange'
  },
  shapes: { rectangle: 'Rectangle', ellipse: 'Ellipse', diamond: 'Losange' },
  inspector: {
    workflow: 'Workflow',
    name: 'Nom',
    description: 'Description',
    descriptionPlaceholder: 'Ce que fait le workflow, en bref',
    title: 'Titre',
    titlePlaceholder: 'Un nom pour l’étape',
    agent: 'Agent',
    defaultAgent: 'Agent principal',
    task: 'Tâche',
    taskPlaceholder: 'Ce que l’agent doit faire. Utilisez {{input}} pour ce qu’a donné l’étape précédente.',
    timeout: 'Limite (minutes)',
    prompt: 'Prompt',
    promptPlaceholder: 'Ce que vous demandez au modèle. {{input}} est la sortie de l’étape précédente.',
    system: 'Prompt système (facultatif)',
    systemPlaceholder: 'Comment le modèle doit répondre',
    model: 'Modèle (facultatif)',
    modelPlaceholder: 'Vide = le modèle actif',
    jsonOut: 'Réponse JSON',
    jsonHint: 'Ses champs peuvent être lus par une Condition : priorite = haute',
    rule: 'Règle',
    rulePlaceholder: 'priorite = haute and nombre > 2',
    ruleHelp:
      'Compare des champs de la sortie de l’étape précédente : =, !=, >, >=, <, <=, contains ; reliez avec and / or / not, groupez avec des parenthèses.',
    ruleOk: 'La règle se lit correctement.',
    branches: 'La branche Oui part en haut à droite, la branche Non en bas à droite.',
    message: 'Message',
    approvalPlaceholder: 'Ce que vous approuvez à cette étape',
    answerPlaceholder: 'Ce qui vous est demandé à cette étape',
    fields: 'Champs',
    addField: 'Ajouter un champ',
    fieldLabel: 'Libellé',
    fieldType: 'Type',
    fieldOptions: 'Options, séparées par des virgules (vide = liste libre)',
    required: 'Obligatoire',
    removeField: 'Retirer le champ',
    channel: 'Canal',
    outputPlaceholder: 'Ce qu’elle envoie. Vide = la sortie de l’étape précédente.',
    target: 'Destination',
    text: 'Texte',
    size: 'Taille',
    color: 'Couleur',
    shape: 'Forme',
    label: 'Libellé',
    refs: 'Références',
    refsHelp: '{{input}} · {{input.champ}} · {{steps.<id>.output}} · {{trigger.type}} · {{date}} · {{time}}',
    stepId: (id: string) => `ID de l’étape : ${id}`,
    runFrom: 'Exécuter à partir d’ici',
    runOnly: 'Seulement cette étape',
    delete: 'Supprimer l’étape',
    duplicate: 'Dupliquer l’étape',
    problems: 'À corriger'
  },
  runs: {
    title: 'Exécutions',
    empty: 'Aucune exécution pour l’instant.',
    emptyHint: 'Appuyez sur Exécuter. Une exécution n’attend pas le résultat : vous la suivez ici.',
    modes: { all: 'Tout le workflow', from: 'À partir d’une étape', step: 'Une seule étape' },
    triggers: (type: string): string => (fr.triggers[type as TriggerType] ?? type).toLowerCase(),
    status: {
      queued: 'En file',
      running: 'En cours',
      waiting: 'Vous attend',
      succeeded: 'Réussie',
      failed: 'Échouée',
      cancelled: 'Arrêtée',
      rejected: 'Refusée'
    },
    stepStatus: {
      pending: 'En attente',
      running: 'En cours',
      waiting: 'Vous attend',
      succeeded: 'Terminé',
      failed: 'Échoué',
      skipped: 'Ignoré'
    },
    back: 'Toutes les exécutions',
    cancel: 'Arrêter',
    approve: 'Approuver',
    reject: 'Refuser',
    note: 'Note (facultatif)',
    submit: 'Envoyer',
    output: 'Sortie',
    error: 'Erreur',
    noOutput: 'Aucune sortie.',
    duration: (seconds: number) =>
      seconds < 60
        ? `${Math.max(1, Math.round(seconds))} s`
        : `${Math.floor(seconds / 60)} min ${Math.round(seconds % 60)} s`,
    started: 'L’exécution a démarré.',
    showOnCanvas: 'Afficher sur le canevas',
    hideOnCanvas: 'Masquer du canevas',
    version: (v: number) => `v${v}`,
    waitingApproval: 'Attend votre approbation',
    waitingAnswer: 'Attend votre réponse'
  },
  versions: {
    title: 'Versions',
    hint: 'Une nouvelle version apparaît quand vous changez les étapes, les liens ou le nom. Déplacer des éléments sur le canevas ne crée pas de version.',
    current: 'actuelle',
    restore: 'Restaurer',
    restoreTitle: (v: number) => `Restaurer v${v} ?`,
    restoreDescription:
      'Le workflow revient aux étapes de l’époque, sous forme de nouvelle version. La version actuelle reste dans la liste.',
    restoreBusy: 'Restauration…',
    restored: (v: number) => `Restauré depuis v${v}.`,
    steps: (n: number) => (n === 1 ? '1 étape' : `${n} étapes`),
    first: 'La plus ancienne version conservée',
    noChange: 'Seulement des réglages',
    added: 'Ajouté',
    removed: 'Retiré',
    changed: 'Modifié',
    linksAdded: (n: number) => (n === 1 ? '+1 lien' : `+${n} liens`),
    linksRemoved: (n: number) => (n === 1 ? '−1 lien' : `−${n} liens`),
    renamed: 'Renommé',
    described: 'Nouvelle description',
    show: 'Afficher les étapes',
    hide: 'Masquer les étapes',
    empty: 'Aucune version pour l’instant.'
  },
  confirmDelete: {
    title: (name: string) => `Supprimer « ${name} » ?`,
    description: 'Toutes ses exécutions et versions sont aussi supprimées. Action irréversible.',
    confirm: 'Supprimer',
    busy: 'Suppression…'
  },
  notify: {
    succeeded: (name: string) => `« ${name} » est terminé.`,
    failed: (name: string) => `« ${name} » a échoué.`,
    waiting: (name: string) => `« ${name} » vous attend.`,
    open: 'Ouvrir'
  },
  list: {
    steps: (n: number) => (n === 1 ? '1 étape' : `${n} étapes`),
    never: 'jamais exécuté'
  },
  weekdays: ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'],
  dateLocale: 'fr-FR',
  time: {
    now: 'à l’instant',
    minutes: (n: number) => `il y a ${n} min`,
    hours: (n: number) => `il y a ${n} h`
  },
  summary: {
    cron: (expression: string) => `cron ${expression}`,
    cronEmpty: 'cron —',
    daily: (time: string) => `Chaque jour à ${time}`,
    hourly: (minute: string) => `Toutes les heures, à la minute ${minute}`,
    weekdays: (time: string) => `Du lundi au vendredi à ${time}`,
    weekly: (day: string, time: string) => `${day} à ${time}`,
    anyEvent: 'n’importe quel événement',
    chosenWorkflow: 'un workflow choisi',
    oneConversation: 'une conversation',
    anyConversation: 'n’importe quelle conversation',
    noTask: 'aucune tâche',
    noFields: 'aucun champ',
    awaitingConfirmation: 'Attend votre confirmation',
    noRule: 'aucune règle',
    fromPrevious: 'de l’étape précédente',
    activeModel: 'modèle actif',
    noPrompt: 'aucun prompt'
  },
  answerDefaults: {
    key: 'reponse',
    label: 'Réponse',
    newField: (n: number) => `Champ ${n}`,
    listPlaceholder: 'un, deux, trois'
  },
  problems: {
    rule_missing: () => 'Écrivez la règle de la condition.',
    rule_empty: () => 'La règle est vide.',
    rule_unreadable: (at: string) => `Impossible de lire la règle à partir de « ${at} ».`,
    rule_unknown: (word: string) => `« ${word} » n’est pas compris dans la règle.`,
    rule_paren: () => 'Il manque « ) » dans la règle.',
    rule_value: () => 'La règle se termine avant une valeur.',
    agent_task: () => 'Écrivez la tâche de l’agent.',
    llm_prompt: () => 'Écrivez le prompt.',
    answer_fields: () => 'Ajoutez au moins un champ.',
    chat_trigger: () => 'Répondre dans la conversation demande un déclencheur Telegram, Discord ou Slack.',
    github_target: () => 'Indiquez où commenter : owner/repo#123.',
    cron_missing: () => 'Écrivez une expression cron (par exemple 0 9 * * 1-5).',
    cron_invalid: (expression: string) => `« ${expression} » n’est pas une expression cron valide.`
  },
  branch: { yes: 'Oui', no: 'Non' },
  untitled: 'Sans titre'
}
