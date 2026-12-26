import type { BundledLocale } from './types'

/** Brain (Pro Mode): the Apps menu and its button in the chat bar (app/pro/brain-apps-menu.tsx). */
export interface AppsMenuCopy {
  title: string
  search: string
  recent: string
  all: string
  noMatch: (query: string) => string
  none: string
  /** Its switch in Settings › Appearance. */
  settingTitle: string
  settingDesc: string
}

export const appsMenuCopy: Record<BundledLocale, AppsMenuCopy> = {
  en: {
    title: 'Apps',
    search: 'Search apps',
    recent: 'Recently used',
    all: 'All apps',
    noMatch: query => `No app is named “${query}”.`,
    none: 'The apps you install show up here.',
    settingTitle: 'Apps menu',
    settingDesc:
      'A button beside the chat bar opens your apps in a menu of their own. Off, they are listed in the left sidebar.'
  },
  de: {
    title: 'Apps',
    search: 'Apps suchen',
    recent: 'Zuletzt verwendet',
    all: 'Alle Apps',
    noMatch: query => `Keine App heißt „${query}“.`,
    none: 'Installierte Apps erscheinen hier.',
    settingTitle: 'Apps-Menü',
    settingDesc:
      'Eine Schaltfläche neben der Chatleiste öffnet deine Apps in einem eigenen Menü. Ausgeschaltet stehen sie in der linken Seitenleiste.'
  },
  es: {
    title: 'Aplicaciones',
    search: 'Buscar aplicaciones',
    recent: 'Usadas recientemente',
    all: 'Todas las aplicaciones',
    noMatch: query => `Ninguna aplicación se llama «${query}».`,
    none: 'Las aplicaciones que instales aparecerán aquí.',
    settingTitle: 'Menú de aplicaciones',
    settingDesc:
      'Un botón junto a la barra de chat abre tus aplicaciones en su propio menú. Si está desactivado, aparecen en la barra lateral izquierda.'
  },
  fr: {
    title: 'Applications',
    search: 'Rechercher une application',
    recent: 'Utilisées récemment',
    all: 'Toutes les applications',
    noMatch: query => `Aucune application ne s’appelle « ${query} ».`,
    none: 'Les applications que vous installez apparaissent ici.',
    settingTitle: 'Menu Applications',
    settingDesc:
      'Un bouton à côté de la barre de chat ouvre vos applications dans leur propre menu. Désactivé, elles figurent dans la barre latérale gauche.'
  },
  ja: {
    title: 'アプリ',
    search: 'アプリを検索',
    recent: '最近使ったアプリ',
    all: 'すべてのアプリ',
    noMatch: query => `「${query}」という名前のアプリはありません。`,
    none: 'インストールしたアプリがここに表示されます。',
    settingTitle: 'アプリメニュー',
    settingDesc:
      'チャットバーの横のボタンから、アプリを専用メニューで開きます。オフにすると、左のサイドバーに表示されます。'
  },
  ru: {
    title: 'Приложения',
    search: 'Поиск приложений',
    recent: 'Недавние',
    all: 'Все приложения',
    noMatch: query => `Нет приложения с названием «${query}».`,
    none: 'Здесь появятся установленные приложения.',
    settingTitle: 'Меню приложений',
    settingDesc:
      'Кнопка рядом с полем чата открывает приложения в отдельном меню. Если выключено, они показаны на левой боковой панели.'
  },
  ar: {
    title: 'التطبيقات',
    search: 'البحث في التطبيقات',
    recent: 'المستخدمة مؤخرًا',
    all: 'كل التطبيقات',
    noMatch: query => `لا يوجد تطبيق باسم «${query}».`,
    none: 'تظهر هنا التطبيقات التي تثبّتها.',
    settingTitle: 'قائمة التطبيقات',
    settingDesc: 'زر بجانب شريط الدردشة يفتح تطبيقاتك في قائمة خاصة بها. عند إيقافه تظهر في الشريط الجانبي الأيسر.'
  },
  zh: {
    title: '应用',
    search: '搜索应用',
    recent: '最近使用',
    all: '全部应用',
    noMatch: query => `没有名为“${query}”的应用。`,
    none: '安装的应用会显示在这里。',
    settingTitle: '应用菜单',
    settingDesc: '聊天栏旁的按钮会在独立菜单中打开你的应用。关闭后，应用显示在左侧边栏中。'
  },
  'zh-hant': {
    title: '應用程式',
    search: '搜尋應用程式',
    recent: '最近使用',
    all: '所有應用程式',
    noMatch: query => `沒有名為「${query}」的應用程式。`,
    none: '安裝的應用程式會顯示在這裡。',
    settingTitle: '應用程式選單',
    settingDesc: '聊天列旁的按鈕會在獨立選單中開啟你的應用程式。關閉後，應用程式會顯示在左側邊欄中。'
  }
}
