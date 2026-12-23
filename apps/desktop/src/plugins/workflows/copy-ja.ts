/** The Workflows page's words in Japanese. */

import type { TriggerType } from './api'
import type { WorkflowsCopy } from './copy-ro'

export const ja: WorkflowsCopy = {
  nav: 'ワークフロー',
  openPage: 'ワークフロー：開く',
  automateCard: '自動化する',
  newWorkflow: '新しいワークフロー',
  automationsNav: 'オートメーション',
  newRoutine: '新しいルーティン',
  teach: {
    title: 'タスクを教える',
    describe: '言葉で説明',
    describeHint: '手順をスキルとして保存します',
    show: 'ブラウザーで見せる',
    showHint: '操作を順に記録します'
  },
  automations: {
    start: {
      title: '何を自動化しますか？',
      hint: '下のバーにしたいことと方法を書くか、始め方を選んでください。',
      job: 'ルーティン',
      jobHint:
        'エージェントが毎朝・平日・毎週・毎時など決まった時間に1つのタスクを自動で行います。空の状態からでもテンプレートからでも始められます。',
      workflow: '完全なワークフロー',
      workflowHint: '確認、承認、メッセージ、他のトリガーなど複数のステップをつなげます。',
      recommended: 'おすすめ'
    },
    simple: {
      title: 'スケジュールジョブ',
      hint: 'スケジュールと、タスクを実行するエージェント。',
      when: '実行するタイミング',
      what: 'エージェントがすること',
      results: '結果の送り先',
      more: 'ステップを増やしたい場合は「Add」から追加すると、完全なワークフローになります。'
    },
    chat: {
      profileModel: 'プロファイルのモデルを使う',
      modelDenied:
        '（プロファイルのモデルが応答しました。選んだモデルを使うには「hermes plugins enable workflows」を一度実行して許可してください。）',
      working: '自動化を作成中',
      created: (name: string) => '「' + name + '」を作成しました。',
      updated: (name: string) => '「' + name + '」を更新しました。',
      failed: '自動化を作成できませんでした。',
      noAnswer: 'よくわかりませんでした。何をいつするかを教えてください。',
      dismiss: '閉じる'
    },
    resize: 'ドラッグでサイズ変更・ダブルクリックで既定のサイズ'
  },
  page: {
    title: 'オートメーション',
    subtitle: 'トリガーで始まる、つながったステップ。',
    search: '検索',
    noMatch: '一致するものはありません。',
    loadFailed: 'ワークフローを読み込めませんでした。',
    pick: '一覧からオートメーションを選ぶか、新しく作成してください。',
    openList: 'すべてのオートメーション',
    titleHint: 'クリック：すべてのオートメーション · 名前をダブルクリック：名前を変更',
    sortRecent: '最近',
    sortName: '名前',
    actions: (name: string) => `「${name}」の操作`,
    whenTitle: '使いどころ',
    when: [
      '互いに依存する複数のステップと、確認ポイント（承認）があるプロセス。',
      'アクションや通知につながるソース（スケジュール、Webhook、メッセージ）。',
      '一度きりの作業ならタスクで十分。1 ステップの繰り返し作業なら cron ルーチン。'
    ]
  },
  toolbar: {
    add: '追加',
    run: '実行',
    runAll: 'ワークフロー全体を実行',
    runFrom: '選んだステップから実行',
    runStep: '選んだステップだけを実行',
    pickStep: 'キャンバスでステップを選択',
    runs: '実行履歴',
    settings: '設定',
    saving: '保存中…',
    saved: '保存済み',
    saveFailed: '未保存',
    undo: '元に戻す',
    redo: 'やり直す',
    fit: '全体を表示',
    zoomIn: '拡大',
    zoomOut: '縮小',
    more: 'その他',
    duplicate: 'ワークフローを複製',
    versions: 'バージョン',
    delete: 'ワークフローを削除',
    rename: '名前を変更'
  },
  add: {
    steps: 'ステップ',
    visual: 'キャンバス上',
    after: (name: string) => `「${name}」の後につなぐ`
  },
  kinds: {
    trigger: { label: 'トリガー', hint: 'ワークフローを開始するもの。' },
    agent: { label: 'エージェント', hint: 'タスクを Brain のエージェントに送ります。' },
    llm: { label: 'LLM', hint: 'モデルへのプロンプト。システムプロンプトは任意。' },
    image: { label: '画像', hint: '画像を生成または編集します。' },
    video: { label: '動画', hint: 'テキストや画像から動画を生成します。' },
    condition: { label: '条件', hint: 'ルールによる はい / いいえ の分岐。' },
    approval: { label: '承認', hint: '確認するまでフローを止めます。' },
    answer: { label: '回答', hint: 'あなたが入力する項目を求めます。' },
    output: { label: '出力', hint: '通知、またはチャンネルへのメッセージ。' },
    text: { label: 'テキスト', hint: 'キャンバス上の見出し。' },
    note: { label: 'メモ', hint: 'キャンバスに貼る付箋。' },
    shape: { label: '図形', hint: 'ステップをまとめる枠。' }
  },
  triggers: {
    manual: '手動',
    schedule: 'スケジュール',
    webhook: 'Webhook',
    github: 'GitHub',
    discord: 'Discord',
    telegram: 'Telegram',
    slack: 'Slack',
    workflow: 'ワークフロー'
  },
  shortcuts: {
    title: 'ショートカット',
    items: [
      [['⌘', 'Z'], '元に戻す（← キーも可）'],
      [['⇧', '⌘', 'Z'], 'やり直す（→ キーも可）'],
      [['⌫'], '選択を削除'],
      [['⌘', 'D'], '複製'],
      [['⌘', 'スクロール'], 'ズーム']
    ]
  },
  triggerGroups: { start: '開始', event: 'イベント', message: 'メッセージ' },
  after: {
    source: '後に続くワークフロー',
    any: 'ほかのどのワークフローでも',
    when: 'タイミング',
    whens: { succeeded: '成功したとき', failed: '失敗したとき', finished: '終了したとき（結果を問わず）' },
    hint: 'もう一方のワークフローが終わると自動で開始します。その最後の結果は {{trigger.body}}、名前は {{trigger.source_name}} として届きます。',
    summary: (name: string, when: string) => `${name} の後 · ${when}`,
    anyName: 'いずれかのワークフロー'
  },
  schedule: {
    mode: '繰り返し',
    modes: {
      daily: '毎日',
      weekdays: '平日',
      weekly: '毎週',
      hourly: '毎時',
      cron: 'Cron'
    },
    time: '時刻',
    day: '曜日',
    minute: '分',
    cron: 'cron 式',
    cronHint: '分 時 日 月 曜日。例：0 9 * * 1-5',
    next: (when: string) => `次回の実行：${when}`,
    viaCron: 'スケジュールは Brain の cron ルーチンで、Cron にも表示されます。'
  },
  channels: {
    notification: 'Brain の通知',
    chat: '会話で返信',
    github: 'GitHub',
    discord: 'Discord',
    telegram: 'Telegram',
    slack: 'Slack'
  },
  connect: {
    hooksOff: 'Brain の外からのトリガーはオフです。すべてのワークフロー用に一度オンにします。',
    hooksOn: 'トリガーをオンにする',
    hooksBusy: 'オンにしています…',
    hooksRestart: 'オンにしました。受信を始めるにはゲートウェイを再起動してください。',
    hooksFailed: 'トリガーをオンにできませんでした。',
    webhookOff: 'Brain の Webhook サーバーがオフのため、このアドレスはまだ何も受け取りません。',
    openWebhooks: 'Webhooks を開く',
    routeOff: 'このワークフローのアドレスは Webhooks ページでオフになっています。',
    preparing: 'アドレスを準備しています…',
    url: 'アドレス',
    secret: 'シークレット',
    show: '表示',
    hide: '隠す',
    rotate: '新しいシークレット',
    rotateTitle: '新しいシークレットを生成しますか？',
    rotateDescription: '現在のものはすぐに使えなくなります。送信側でも変更が必要です。',
    rotateBusy: '生成しています…',
    rotated: '新しいシークレットを生成しました。',
    test: 'テストを送信',
    testing: '送信中…',
    testOk: 'テストが届きました。実行は実行履歴に表示されます。',
    testRefused: (status: number, body: string) => `サーバーの応答 ${status}：${body}`,
    webhookHelp:
      'シークレットで署名した JSON 本文の POST を送ります：X-Webhook-Timestamp（秒）と X-Webhook-Signature-V2（「タイムスタンプ.本文」の HMAC-SHA256）。本文は最初のステップの入力になります：{{input.項目}}。',
    example: 'curl の例',
    githubHelp:
      'GitHub で：Settings ▸ Webhooks ▸ Add webhook。Payload URL = アドレス、Content type = application/json、Secret = シークレット。GitHub がインターネットからアドレスに届く必要があります（トンネルなど）。',
    repository: 'リポジトリ',
    repositoryPlaceholder: 'owner/repo — 空 = すべてのリポジトリ',
    events: 'イベント',
    eventsHint: '未選択 = すべてのイベント。ドット付きはアクションも確認します：pull_request.opened。',
    customEvent: '別のイベント（例：pull_request.closed）',
    addEvent: '追加',
    removeEvent: (event: string) => `${event} を外す`,
    botMissing: (platform: string) =>
      `${platform} は Brain に接続されていません。設定 ▸ メッセージングでボットを接続してください。`,
    conversation: '会話',
    anyConversation: 'すべての会話',
    otherConversation: '別の ID…',
    conversationId: '会話の ID',
    filter: '次を含むメッセージのみ',
    filterPlaceholder: '空 = すべてのメッセージ',
    passThrough: 'エージェントも返信する',
    passThroughHint: 'オフ：メッセージはワークフローだけのもの。オン：エージェントもいつも通り返信します。',
    everyMessage: (platform: string) =>
      `${platform} のすべてのメッセージでワークフローが始まり、エージェントは返信しなくなります。会話かフィルターを選んでください。`,
    chatInput:
      'メッセージは最初のステップの入力です。{{trigger.user_name}} と {{trigger.chat_name}} で送信者と送信元がわかります。',
    homeChannel: 'ホームチャンネル',
    noHome: (platform: string) =>
      `${platform} にホームチャンネルがありません。会話を選ぶか、チャットで /sethome と入力して設定してください。`,
    githubTarget: 'Issue または Pull Request',
    githubTargetPlaceholder: 'owner/repo#123 — 空 = イベントのもの',
    ghMissing: 'GitHub へのコメントには GitHub CLI（gh）をインストールし、gh auth login を実行してください。',
    chatReply: 'メッセージが来た会話の同じスレッドに返信します。',
    chatNeedsTrigger: 'Telegram、Discord、Slack のトリガーでのみ使えます。'
  },
  media: {
    prompt: '生成する内容',
    promptPlaceholder: '画像を説明してください。空 = 前のステップの出力。',
    videoPromptPlaceholder: '動画を説明してください。空 = 前のステップの出力。',
    source: '元画像（任意）',
    sourcePlaceholder: '{{steps.<id>.image}}、URL、またはパス',
    sourceHint: '画像があると、画像ステップはそれを編集し、動画ステップはそれを動かします。',
    aspect: '形式',
    aspects: { landscape: '横長', square: '正方形', portrait: '縦長' },
    resolution: '解像度',
    duration: '長さ（秒）',
    durationHint: '0 = プロバイダーに任せる',
    notReady: (what: string) =>
      `${what}生成が設定されていません。設定 ▸ ツールでプロバイダーとモデルを選んでから戻ってください。`,
    uses: (provider: string, model: string) =>
      `エージェントと同じ ${provider || '既定のプロバイダー'}${model ? ` · ${model}` : ''} を使います。モデルは設定 ▸ ツールで変更します。`,
    images: '画像',
    videos: '動画'
  },
  files: {
    import: 'インポート',
    importHint: 'エクスポートしたワークフローをインポート（.json）',
    imported: (name: string) => `「${name}」をインポートしました。`,
    importFailed: 'このファイルはエクスポートされた Brain のワークフローではありません。',
    export: 'ファイルとしてエクスポート',
    exported: 'ワークフローをエクスポートしました。Webhook のシークレット、実行履歴、バージョンは含まれません。'
  },
  fieldTypes: { text: 'テキスト', number: '数値', boolean: 'はい / いいえ', list: 'リスト' },
  colors: {
    default: 'ニュートラル',
    yellow: '黄',
    green: '緑',
    blue: '青',
    purple: '紫',
    red: '赤',
    orange: 'オレンジ'
  },
  shapes: { rectangle: '長方形', ellipse: '楕円', diamond: 'ひし形' },
  inspector: {
    workflow: 'ワークフロー',
    name: '名前',
    description: '説明',
    descriptionPlaceholder: 'ワークフローの内容を簡単に',
    title: 'タイトル',
    titlePlaceholder: 'ステップの名前',
    agent: 'エージェント',
    defaultAgent: 'メインエージェント',
    task: 'タスク',
    taskPlaceholder: 'エージェントにしてほしいこと。前のステップの結果は {{input}} で使えます。',
    timeout: '制限時間（分）',
    prompt: 'プロンプト',
    promptPlaceholder: 'モデルへの依頼。{{input}} は前のステップの出力です。',
    system: 'システムプロンプト（任意）',
    systemPlaceholder: 'モデルの答え方',
    model: 'モデル（任意）',
    modelPlaceholder: '空 = 現在のモデル',
    jsonOut: 'JSON で回答',
    jsonHint: 'その項目は条件で読めます：priority = high',
    rule: 'ルール',
    rulePlaceholder: 'priority = high and count > 2',
    ruleHelp:
      '前のステップの出力の項目を比較します：=、!=、>、>=、<、<=、contains。and / or / not でつなぎ、括弧でまとめます。',
    ruleOk: 'ルールは正しく読めます。',
    branches: '「はい」の分岐は右上へ、「いいえ」の分岐は右下へ進みます。',
    message: 'メッセージ',
    approvalPlaceholder: 'このステップで承認する内容',
    answerPlaceholder: 'このステップで求められる内容',
    fields: '項目',
    addField: '項目を追加',
    fieldLabel: 'ラベル',
    fieldType: '種類',
    fieldOptions: '選択肢（カンマ区切り、空 = 自由なリスト）',
    required: '必須',
    removeField: '項目を外す',
    channel: 'チャンネル',
    outputPlaceholder: '送る内容。空 = 前のステップの出力。',
    target: '送信先',
    text: 'テキスト',
    size: 'サイズ',
    color: '色',
    shape: '図形',
    label: 'ラベル',
    refs: '参照',
    refsHelp: '{{input}} · {{input.項目}} · {{steps.<id>.output}} · {{trigger.type}} · {{date}} · {{time}}',
    stepId: (id: string) => `ステップ ID：${id}`,
    runFrom: 'ここから実行',
    runOnly: 'このステップだけ',
    delete: 'ステップを削除',
    duplicate: 'ステップを複製',
    problems: '要修正'
  },
  runs: {
    title: '実行履歴',
    empty: '実行はまだありません。',
    emptyHint: '「実行」を押してください。実行は結果を待たないので、ここで経過を確認します。',
    modes: { all: 'ワークフロー全体', from: 'ステップから', step: '1 ステップのみ' },
    triggers: (type: string): string => ja.triggers[type as TriggerType] ?? type,
    status: {
      queued: '待機中',
      running: '実行中',
      waiting: 'あなたの対応待ち',
      succeeded: '成功',
      failed: '失敗',
      cancelled: '停止',
      rejected: '却下'
    },
    stepStatus: {
      pending: '保留中',
      running: '実行中',
      waiting: 'あなたの対応待ち',
      succeeded: '完了',
      failed: '失敗',
      skipped: 'スキップ'
    },
    back: 'すべての実行',
    cancel: '停止',
    approve: '承認',
    reject: '却下',
    note: 'メモ（任意）',
    submit: '送信',
    output: '出力',
    error: 'エラー',
    noOutput: '出力はありません。',
    duration: (seconds: number) =>
      seconds < 60
        ? `${Math.max(1, Math.round(seconds))} 秒`
        : `${Math.floor(seconds / 60)} 分 ${Math.round(seconds % 60)} 秒`,
    started: '実行を開始しました。',
    showOnCanvas: 'キャンバスに表示',
    hideOnCanvas: 'キャンバスから隠す',
    version: (v: number) => `v${v}`,
    waitingApproval: 'あなたの承認待ち',
    waitingAnswer: 'あなたの回答待ち'
  },
  versions: {
    title: 'バージョン',
    hint: 'ステップ、つながり、名前を変えると新しいバージョンができます。キャンバス上の移動ではできません。',
    current: '現在',
    restore: '復元',
    restoreTitle: (v: number) => `v${v} を復元しますか？`,
    restoreDescription:
      'ワークフローは当時のステップに戻り、新しいバージョンになります。現在のバージョンは一覧に残ります。',
    restoreBusy: '復元しています…',
    restored: (v: number) => `v${v} から復元しました。`,
    steps: (n: number) => `${n} ステップ`,
    first: '保存されている最も古いバージョン',
    noChange: '設定の調整のみ',
    added: '追加',
    removed: '削除',
    changed: '変更',
    linksAdded: (n: number) => `+${n} つながり`,
    linksRemoved: (n: number) => `−${n} つながり`,
    renamed: '名前を変更',
    described: '説明を更新',
    show: 'ステップを表示',
    hide: 'ステップを隠す',
    empty: 'バージョンはまだありません。'
  },
  confirmDelete: {
    title: (name: string) => `「${name}」を削除しますか？`,
    description: 'すべての実行とバージョンも削除されます。元に戻せません。',
    confirm: '削除',
    busy: '削除しています…'
  },
  notify: {
    succeeded: (name: string) => `「${name}」が完了しました。`,
    failed: (name: string) => `「${name}」が失敗しました。`,
    waiting: (name: string) => `「${name}」があなたを待っています。`,
    open: '開く'
  },
  list: {
    steps: (n: number) => `${n} ステップ`,
    never: '未実行'
  },
  weekdays: ['月曜日', '火曜日', '水曜日', '木曜日', '金曜日', '土曜日', '日曜日'],
  dateLocale: 'ja-JP',
  time: {
    now: 'たった今',
    minutes: (n: number) => `${n} 分前`,
    hours: (n: number) => `${n} 時間前`
  },
  summary: {
    cron: (expression: string) => `cron ${expression}`,
    cronEmpty: 'cron —',
    daily: (time: string) => `毎日 ${time}`,
    hourly: (minute: string) => `毎時 ${minute} 分`,
    weekdays: (time: string) => `月〜金 ${time}`,
    weekly: (day: string, time: string) => `${day} ${time}`,
    anyEvent: 'すべてのイベント',
    chosenWorkflow: '選んだワークフロー',
    oneConversation: '1 つの会話',
    anyConversation: 'すべての会話',
    noTask: 'タスクなし',
    noFields: '項目なし',
    awaitingConfirmation: 'あなたの確認を待ちます',
    noRule: 'ルールなし',
    fromPrevious: '前のステップから',
    activeModel: '現在のモデル',
    noPrompt: 'プロンプトなし'
  },
  answerDefaults: {
    key: 'answer',
    label: '回答',
    newField: (n: number) => `項目 ${n}`,
    listPlaceholder: '一つ、二つ、三つ'
  },
  problems: {
    rule_missing: () => '条件のルールを書いてください。',
    rule_empty: () => 'ルールが空です。',
    rule_unreadable: (at: string) => `「${at}」以降のルールを読み取れません。`,
    rule_unknown: (word: string) => `ルール中の「${word}」を理解できません。`,
    rule_paren: () => 'ルールに「)」がありません。',
    rule_value: () => 'ルールが値の前で終わっています。',
    agent_task: () => 'エージェントのタスクを書いてください。',
    llm_prompt: () => 'プロンプトを書いてください。',
    answer_fields: () => '項目を 1 つ以上追加してください。',
    chat_trigger: () => '会話での返信には Telegram、Discord、Slack のトリガーが必要です。',
    github_target: () => 'コメント先を書いてください：owner/repo#123。',
    cron_missing: () => 'cron 式を書いてください（例：0 9 * * 1-5）。',
    cron_invalid: (expression: string) => `「${expression}」は有効な cron 式ではありません。`
  },
  branch: { yes: 'はい', no: 'いいえ' },
  untitled: '無題'
}
