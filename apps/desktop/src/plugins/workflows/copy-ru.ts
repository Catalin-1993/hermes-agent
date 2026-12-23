/** The Workflows page's words in Russian. */

import type { TriggerType } from './api'
import type { WorkflowsCopy } from './copy-ro'

/** 1 шаг, 2 шага, 5 шагов. */
function plural(n: number, one: string, few: string, many: string): string {
  const tens = n % 100
  const units = n % 10

  if (tens >= 11 && tens <= 14) {
    return many
  }

  return units === 1 ? one : units >= 2 && units <= 4 ? few : many
}

export const ru: WorkflowsCopy = {
  nav: 'Workflows',
  openPage: 'Workflows: открыть',
  automateCard: 'Автоматизировать',
  newWorkflow: 'Новый workflow',
  automationsNav: 'Автоматизации',
  newRoutine: 'Новая регулярная задача',
  teach: {
    title: 'Научить задаче',
    describe: 'Описать словами',
    describeHint: 'Агент сохранит шаги как навык',
    show: 'Показать в браузере',
    showHint: 'Записывает ваши действия по шагам',
    hint: 'Один раз расскажите или покажите агенту, как это делается, и он сохранит шаги как навык.',
    say: 'Режим обучения включён. Опишите задачу по шагам и отправьте.',
    steps: 'Откройте начальную страницу, нажмите «Record», выполните задачу и нажмите «Stop».',
    close: 'Закрыть браузер',
    learning: 'Изучает задачу',
    asks: 'У агента есть к вам вопрос.',
    done: 'Готово, задача изучена.',
    failed: 'Не удалось изучить задачу.',
    openChat: 'Открыть чат',
    stop: 'Остановить'
  },
  automations: {
    start: {
      title: 'Что вы хотите автоматизировать?',
      hint: 'Напишите в строке внизу, что и как нужно сделать, или выберите, с чего начать.',
      job: 'Регулярная задача',
      jobHint:
        'Агент сам выполняет одну задачу: каждое утро, по будням, раз в неделю или каждый час. Начните с нуля или с шаблона.',
      workflow: 'Полный workflow',
      workflowHint: 'Несколько связанных шагов: проверки, согласования, сообщения и другие триггеры.',
      recommended: 'Рекомендуем'
    },
    simple: {
      title: 'Задача по расписанию',
      hint: 'Расписание и агент, который выполняет задачу.',
      when: 'Когда запускается',
      what: 'Что делает агент',
      results: 'Куда отправляются результаты',
      more: 'Нужно больше шагов? Добавьте их через «Add» — задача станет полным workflow.'
    },
    chat: {
      profileModel: 'Использовать модель профиля',
      modelDenied:
        '(Ответила модель профиля: чтобы панель использовала выбранную модель, один раз выполните «hermes plugins enable workflows» и подтвердите.)',
      working: 'Создаю автоматизацию',
      created: (name: string) => 'Создано: «' + name + '».',
      updated: (name: string) => 'Обновлено: «' + name + '».',
      failed: 'Не удалось создать автоматизацию.',
      noAnswer: 'Не понял. Скажите, что она должна делать и когда.',
      dismiss: 'Закрыть'
    },
    resize: 'Перетащите, чтобы изменить размер · двойной щелчок: размер по умолчанию'
  },
  page: {
    title: 'Автоматизации',
    subtitle: 'Связанные шаги, которые запускает триггер.',
    search: 'Поиск',
    noMatch: 'Ничего не подходит.',
    loadFailed: 'Не удалось загрузить workflow.',
    pick: 'Выберите автоматизацию в списке или создайте новую.',
    openList: 'Все автоматизации',
    titleHint: 'Клик: все автоматизации · двойной клик по названию: переименовать',
    sortRecent: 'Недавние',
    sortName: 'Название',
    actions: (name: string) => `Действия для «${name}»`,
    whenTitle: 'Когда использовать',
    when: [
      'Процесс из нескольких зависящих друг от друга шагов с контрольной точкой (подтверждением).',
      'Источник (расписание, вебхук, сообщение), связанный с действием или уведомлением.',
      'Для разовой работы хватит задачи; для повторяющейся из одного шага — cron-задания.'
    ]
  },
  toolbar: {
    add: 'Добавить',
    run: 'Запустить',
    runAll: 'Запустить весь workflow',
    runFrom: 'Запустить с выбранного шага',
    runStep: 'Запустить только выбранный шаг',
    pickStep: 'Выберите шаг на холсте',
    runs: 'Запуски',
    settings: 'Настройки',
    saving: 'Сохранение…',
    saved: 'Сохранено',
    saveFailed: 'Не сохранено',
    undo: 'Отменить',
    redo: 'Повторить',
    fit: 'Вписать',
    zoomIn: 'Увеличить',
    zoomOut: 'Уменьшить',
    more: 'Ещё',
    duplicate: 'Дублировать workflow',
    versions: 'Версии',
    delete: 'Удалить workflow',
    rename: 'Переименовать'
  },
  add: {
    steps: 'Шаги',
    visual: 'На холсте',
    after: (name: string) => `Связывается после «${name}»`
  },
  kinds: {
    trigger: { label: 'Триггер', hint: 'Что запускает workflow.' },
    agent: { label: 'Агент', hint: 'Отправляет задачу агенту Brain.' },
    llm: { label: 'LLM', hint: 'Промпт к модели, с необязательным системным промптом.' },
    image: { label: 'Изображение', hint: 'Создаёт или изменяет изображение.' },
    video: { label: 'Видео', hint: 'Создаёт видео из текста или из изображения.' },
    condition: { label: 'Условие', hint: 'Ветвление Да / Нет по правилу.' },
    approval: { label: 'Подтверждение', hint: 'Останавливает поток, пока вы не подтвердите.' },
    answer: { label: 'Ответ', hint: 'Запрашивает поля, которые вы заполняете.' },
    output: { label: 'Вывод', hint: 'Уведомление или сообщение в канал.' },
    text: { label: 'Текст', hint: 'Заголовок на холсте.' },
    note: { label: 'Заметка', hint: 'Стикер на холсте.' },
    shape: { label: 'Фигура', hint: 'Рамка, группирующая шаги.' }
  },
  triggers: {
    manual: 'Вручную',
    schedule: 'Расписание',
    webhook: 'Вебхук',
    github: 'GitHub',
    discord: 'Discord',
    telegram: 'Telegram',
    slack: 'Slack',
    workflow: 'Workflow'
  },
  shortcuts: {
    title: 'Сочетания клавиш',
    items: [
      [['⌘', 'Z'], 'Отменить (и стрелка ←)'],
      [['⇧', '⌘', 'Z'], 'Повторить (и стрелка →)'],
      [['⌫'], 'Удалить выделенное'],
      [['⌘', 'D'], 'Дублировать'],
      [['⌘', 'прокрутка'], 'Масштаб']
    ]
  },
  triggerGroups: { start: 'Запуск', event: 'Событие', message: 'Сообщение' },
  after: {
    source: 'После workflow',
    any: 'Любой другой workflow',
    when: 'Когда',
    whens: { succeeded: 'Он успешен', failed: 'Он завершился ошибкой', finished: 'Он завершился (как угодно)' },
    hint: 'Запускается сам, когда другой workflow завершается. Его последний результат приходит сюда как {{trigger.body}}; его имя — {{trigger.source_name}}.',
    summary: (name: string, when: string) => `После: ${name} · ${when.toLowerCase()}`,
    anyName: 'любой workflow'
  },
  schedule: {
    mode: 'Повторять',
    modes: {
      daily: 'Ежедневно',
      weekdays: 'По будням',
      weekly: 'Еженедельно',
      hourly: 'Каждый час',
      cron: 'Cron'
    },
    time: 'Время',
    day: 'День',
    minute: 'Минута',
    cron: 'Cron-выражение',
    cronHint: 'минута час день месяц день-недели, например 0 9 * * 1-5',
    next: (when: string) => `Следующий запуск: ${when}`,
    viaCron: 'Расписание — это cron-задание Brain, его видно и в Cron.'
  },
  channels: {
    notification: 'Уведомление Brain',
    chat: 'Ответ в разговоре',
    github: 'GitHub',
    discord: 'Discord',
    telegram: 'Telegram',
    slack: 'Slack'
  },
  connect: {
    hooksOff: 'Триггеры извне Brain выключены. Их включают один раз, для всех workflow.',
    hooksOn: 'Включить триггеры',
    hooksBusy: 'Включение…',
    hooksRestart: 'Включено. Перезапустите шлюз, чтобы он начал слушать.',
    hooksFailed: 'Не удалось включить триггеры.',
    webhookOff: 'Сервер вебхуков Brain выключен, поэтому этот адрес пока ничего не получает.',
    openWebhooks: 'Открыть Webhooks',
    routeOff: 'Адрес этого workflow выключен на странице Webhooks.',
    preparing: 'Подготовка адреса…',
    url: 'Адрес',
    secret: 'Секрет',
    show: 'Показать',
    hide: 'Скрыть',
    rotate: 'Новый секрет',
    rotateTitle: 'Создать новый секрет?',
    rotateDescription: 'Текущий сразу перестанет работать: его нужно поменять и у отправителя.',
    rotateBusy: 'Создание…',
    rotated: 'Новый секрет создан.',
    test: 'Отправить тест',
    testing: 'Отправка…',
    testOk: 'Тест дошёл. Запуск появится в разделе Запуски.',
    testRefused: (status: number, body: string) => `Сервер ответил ${status}: ${body}`,
    webhookHelp:
      'Отправьте POST с телом JSON, подписанный секретом: X-Webhook-Timestamp (секунды) и X-Webhook-Signature-V2, HMAC-SHA256 от «метка.тело». Тело станет входом первого шага: {{input.поле}}.',
    example: 'Пример с curl',
    githubHelp:
      'В GitHub: Settings ▸ Webhooks ▸ Add webhook. Payload URL = адрес, Content type = application/json, Secret = секрет. GitHub должен доставать до адреса из интернета (например, через туннель).',
    repository: 'Репозиторий',
    repositoryPlaceholder: 'owner/repo — пусто = любой репозиторий',
    events: 'События',
    eventsHint: 'Ничего не выбрано = любое событие. Событие с точкой проверяет и действие: pull_request.opened.',
    customEvent: 'Другое событие, напр. pull_request.closed',
    addEvent: 'Добавить',
    removeEvent: (event: string) => `Убрать ${event}`,
    botMissing: (platform: string) => `${platform} не подключён к Brain. Подключите бота в Настройки ▸ Мессенджеры.`,
    conversation: 'Разговор',
    anyConversation: 'Любой разговор',
    otherConversation: 'Другой ID…',
    conversationId: 'ID разговора',
    filter: 'Только сообщения, содержащие',
    filterPlaceholder: 'пусто = любое сообщение',
    passThrough: 'Агент тоже отвечает',
    passThroughHint: 'Выкл.: сообщение принадлежит только workflow. Вкл.: агент отвечает как обычно.',
    everyMessage: (platform: string) =>
      `Любое сообщение в ${platform} запускает workflow, а агент больше не отвечает. Выберите разговор или фильтр.`,
    chatInput:
      'Сообщение — вход первого шага. {{trigger.user_name}} и {{trigger.chat_name}} говорят, кто и откуда его прислал.',
    homeChannel: 'Основной канал',
    noHome: (platform: string) =>
      `У ${platform} нет основного канала. Выберите разговор или задайте его, написав /sethome в чате.`,
    githubTarget: 'Issue или pull request',
    githubTargetPlaceholder: 'owner/repo#123 — пусто = из события',
    ghMissing: 'Для комментариев в GitHub установите GitHub CLI (gh) и выполните gh auth login.',
    chatReply: 'Отвечает в разговоре, откуда пришло сообщение, в той же ветке.',
    chatNeedsTrigger: 'Работает только с триггером Telegram, Discord или Slack.'
  },
  media: {
    prompt: 'Что создать',
    promptPlaceholder: 'Опишите изображение. Пусто = вывод предыдущего шага.',
    videoPromptPlaceholder: 'Опишите видео. Пусто = вывод предыдущего шага.',
    source: 'Исходное изображение (необязательно)',
    sourcePlaceholder: '{{steps.<id>.image}}, URL или путь',
    sourceHint: 'С изображением шаг Изображение его меняет, а шаг Видео — оживляет.',
    aspect: 'Формат',
    aspects: { landscape: 'Альбомный', square: 'Квадрат', portrait: 'Портретный' },
    resolution: 'Разрешение',
    duration: 'Длительность (секунды)',
    durationHint: '0 = как выберет провайдер',
    notReady: (what: string) =>
      `Генерация ${what} не настроена. Выберите провайдера и модель в Настройки ▸ Инструменты и вернитесь.`,
    uses: (provider: string, model: string) =>
      `Использует ${provider || 'провайдера по умолчанию'}${model ? ` · ${model}` : ''}, как агент. Модель меняется в Настройки ▸ Инструменты.`,
    images: 'изображений',
    videos: 'видео'
  },
  files: {
    import: 'Импорт',
    importHint: 'Импортировать экспортированный workflow (.json)',
    imported: (name: string) => `«${name}» импортирован.`,
    importFailed: 'Файл не является экспортированным workflow Brain.',
    export: 'Экспортировать в файл',
    exported: 'Workflow экспортирован. Секрет вебхука, запуски и версии не включены.'
  },
  fieldTypes: { text: 'Текст', number: 'Число', boolean: 'Да / Нет', list: 'Список' },
  colors: {
    default: 'Нейтральный',
    yellow: 'Жёлтый',
    green: 'Зелёный',
    blue: 'Синий',
    purple: 'Фиолетовый',
    red: 'Красный',
    orange: 'Оранжевый'
  },
  shapes: { rectangle: 'Прямоугольник', ellipse: 'Эллипс', diamond: 'Ромб' },
  inspector: {
    workflow: 'Workflow',
    name: 'Название',
    description: 'Описание',
    descriptionPlaceholder: 'Что делает workflow, кратко',
    title: 'Заголовок',
    titlePlaceholder: 'Название шага',
    agent: 'Агент',
    defaultAgent: 'Главный агент',
    task: 'Задача',
    taskPlaceholder: 'Что должен сделать агент. {{input}} — то, что дал предыдущий шаг.',
    timeout: 'Лимит (минуты)',
    prompt: 'Промпт',
    promptPlaceholder: 'Что вы спрашиваете у модели. {{input}} — вывод предыдущего шага.',
    system: 'Системный промпт (необязательно)',
    systemPlaceholder: 'Как модели отвечать',
    model: 'Модель (необязательно)',
    modelPlaceholder: 'Пусто = активная модель',
    jsonOut: 'Ответ в JSON',
    jsonHint: 'Его поля может прочитать Условие: priority = high',
    rule: 'Правило',
    rulePlaceholder: 'priority = high and count > 2',
    ruleHelp:
      'Сравнивает поля вывода предыдущего шага: =, !=, >, >=, <, <=, contains; соединяйте через and / or / not, группируйте скобками.',
    ruleOk: 'Правило читается.',
    branches: 'Ветка Да идёт вправо вверх, ветка Нет — вправо вниз.',
    message: 'Сообщение',
    approvalPlaceholder: 'Что вы подтверждаете на этом шаге',
    answerPlaceholder: 'Что у вас спрашивают на этом шаге',
    fields: 'Поля',
    addField: 'Добавить поле',
    fieldLabel: 'Подпись',
    fieldType: 'Тип',
    fieldOptions: 'Варианты через запятую (пусто = свободный список)',
    required: 'Обязательное',
    removeField: 'Убрать поле',
    channel: 'Канал',
    outputPlaceholder: 'Что отправить. Пусто = вывод предыдущего шага.',
    target: 'Куда',
    text: 'Текст',
    size: 'Размер',
    color: 'Цвет',
    shape: 'Фигура',
    label: 'Подпись',
    refs: 'Ссылки',
    refsHelp: '{{input}} · {{input.поле}} · {{steps.<id>.output}} · {{trigger.type}} · {{date}} · {{time}}',
    stepId: (id: string) => `ID шага: ${id}`,
    runFrom: 'Запустить отсюда',
    runOnly: 'Только этот шаг',
    delete: 'Удалить шаг',
    duplicate: 'Дублировать шаг',
    problems: 'Исправить'
  },
  runs: {
    title: 'Запуски',
    empty: 'Запусков пока нет.',
    emptyHint: 'Нажмите Запустить. Запуск не ждёт результата: следите за ним здесь.',
    modes: { all: 'Весь workflow', from: 'С шага', step: 'Один шаг' },
    triggers: (type: string): string => (ru.triggers[type as TriggerType] ?? type).toLowerCase(),
    status: {
      queued: 'В очереди',
      running: 'Выполняется',
      waiting: 'Ждёт вас',
      succeeded: 'Успешно',
      failed: 'Ошибка',
      cancelled: 'Остановлен',
      rejected: 'Отклонён'
    },
    stepStatus: {
      pending: 'Ожидает',
      running: 'Выполняется',
      waiting: 'Ждёт вас',
      succeeded: 'Готово',
      failed: 'Ошибка',
      skipped: 'Пропущен'
    },
    back: 'Все запуски',
    cancel: 'Остановить',
    approve: 'Подтвердить',
    reject: 'Отклонить',
    note: 'Заметка (необязательно)',
    submit: 'Отправить',
    output: 'Вывод',
    error: 'Ошибка',
    noOutput: 'Нет вывода.',
    duration: (seconds: number) =>
      seconds < 60
        ? `${Math.max(1, Math.round(seconds))} с`
        : `${Math.floor(seconds / 60)} мин ${Math.round(seconds % 60)} с`,
    started: 'Запуск начался.',
    showOnCanvas: 'Показать на холсте',
    hideOnCanvas: 'Скрыть с холста',
    version: (v: number) => `v${v}`,
    waitingApproval: 'Ждёт вашего подтверждения',
    waitingAnswer: 'Ждёт вашего ответа'
  },
  versions: {
    title: 'Версии',
    hint: 'Новая версия появляется, когда вы меняете шаги, связи или название. Перемещение на холсте версию не создаёт.',
    current: 'текущая',
    restore: 'Восстановить',
    restoreTitle: (v: number) => `Восстановить v${v}?`,
    restoreDescription: 'Workflow вернётся к тогдашним шагам как новая версия. Текущая версия останется в списке.',
    restoreBusy: 'Восстановление…',
    restored: (v: number) => `Восстановлено из v${v}.`,
    steps: (n: number) => `${n} ${plural(n, 'шаг', 'шага', 'шагов')}`,
    first: 'Самая старая сохранённая версия',
    noChange: 'Только настройки',
    added: 'Добавлено',
    removed: 'Удалено',
    changed: 'Изменено',
    linksAdded: (n: number) => `+${n} ${plural(n, 'связь', 'связи', 'связей')}`,
    linksRemoved: (n: number) => `−${n} ${plural(n, 'связь', 'связи', 'связей')}`,
    renamed: 'Переименовано',
    described: 'Новое описание',
    show: 'Показать шаги',
    hide: 'Скрыть шаги',
    empty: 'Версий пока нет.'
  },
  confirmDelete: {
    title: (name: string) => `Удалить «${name}»?`,
    description: 'Все его запуски и версии тоже удалятся. Это нельзя отменить.',
    confirm: 'Удалить',
    busy: 'Удаление…'
  },
  notify: {
    succeeded: (name: string) => `«${name}» завершён.`,
    failed: (name: string) => `«${name}» завершился ошибкой.`,
    waiting: (name: string) => `«${name}» ждёт вас.`,
    open: 'Открыть'
  },
  list: {
    steps: (n: number) => `${n} ${plural(n, 'шаг', 'шага', 'шагов')}`,
    never: 'не запускался'
  },
  weekdays: ['Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота', 'Воскресенье'],
  dateLocale: 'ru-RU',
  time: {
    now: 'сейчас',
    minutes: (n: number) => `${n} мин назад`,
    hours: (n: number) => `${n} ч назад`
  },
  summary: {
    cron: (expression: string) => `cron ${expression}`,
    cronEmpty: 'cron —',
    daily: (time: string) => `Ежедневно в ${time}`,
    hourly: (minute: string) => `Каждый час, в ${minute} минут`,
    weekdays: (time: string) => `Пн–Пт в ${time}`,
    weekly: (day: string, time: string) => `${day}, ${time}`,
    anyEvent: 'любое событие',
    chosenWorkflow: 'выбранный workflow',
    oneConversation: 'один разговор',
    anyConversation: 'любой разговор',
    noTask: 'нет задачи',
    noFields: 'нет полей',
    awaitingConfirmation: 'Ждёт вашего подтверждения',
    noRule: 'нет правила',
    fromPrevious: 'из предыдущего шага',
    activeModel: 'активная модель',
    noPrompt: 'нет промпта'
  },
  answerDefaults: {
    key: 'otvet',
    label: 'Ответ',
    newField: (n: number) => `Поле ${n}`,
    listPlaceholder: 'один, два, три'
  },
  problems: {
    rule_missing: () => 'Напишите правило условия.',
    rule_empty: () => 'Правило пустое.',
    rule_unreadable: (at: string) => `Не удаётся прочитать правило начиная с «${at}».`,
    rule_unknown: (word: string) => `«${word}» в правиле непонятно.`,
    rule_paren: () => 'В правиле не хватает «)».',
    rule_value: () => 'Правило заканчивается раньше значения.',
    agent_task: () => 'Напишите задачу агента.',
    llm_prompt: () => 'Напишите промпт.',
    answer_fields: () => 'Добавьте хотя бы одно поле.',
    chat_trigger: () => 'Для ответа в разговоре нужен триггер Telegram, Discord или Slack.',
    github_target: () => 'Укажите, где комментировать: owner/repo#123.',
    cron_missing: () => 'Напишите cron-выражение (например 0 9 * * 1-5).',
    cron_invalid: (expression: string) => `«${expression}» — некорректное cron-выражение.`
  },
  branch: { yes: 'Да', no: 'Нет' },
  untitled: 'Без названия'
}
