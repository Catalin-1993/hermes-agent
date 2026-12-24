import type { BundledLocale } from './types'

/** Brain (Pro Mode): the Apps menu and its button in the chat bar (app/pro/brain-apps-menu.tsx). */
export interface AppsMenuCopy {
  title: string
  search: string
  recent: string
  all: string
  noMatch: (query: string) => string
  none: string
}

export const appsMenuCopy: Record<BundledLocale, AppsMenuCopy> = {
  en: {
    title: 'Apps',
    search: 'Search apps',
    recent: 'Recently used',
    all: 'All apps',
    noMatch: query => `No app is named “${query}”.`,
    none: 'The apps you install show up here.'
  },
  de: {
    title: 'Apps',
    search: 'Apps suchen',
    recent: 'Zuletzt verwendet',
    all: 'Alle Apps',
    noMatch: query => `Keine App heißt „${query}“.`,
    none: 'Installierte Apps erscheinen hier.'
  },
  es: {
    title: 'Aplicaciones',
    search: 'Buscar aplicaciones',
    recent: 'Usadas recientemente',
    all: 'Todas las aplicaciones',
    noMatch: query => `Ninguna aplicación se llama «${query}».`,
    none: 'Las aplicaciones que instales aparecerán aquí.'
  },
  fr: {
    title: 'Applications',
    search: 'Rechercher une application',
    recent: 'Utilisées récemment',
    all: 'Toutes les applications',
    noMatch: query => `Aucune application ne s’appelle « ${query} ».`,
    none: 'Les applications que vous installez apparaissent ici.'
  },
  ja: {
    title: 'アプリ',
    search: 'アプリを検索',
    recent: '最近使ったアプリ',
    all: 'すべてのアプリ',
    noMatch: query => `「${query}」という名前のアプリはありません。`,
    none: 'インストールしたアプリがここに表示されます。'
  },
  ru: {
    title: 'Приложения',
    search: 'Поиск приложений',
    recent: 'Недавние',
    all: 'Все приложения',
    noMatch: query => `Нет приложения с названием «${query}».`,
    none: 'Здесь появятся установленные приложения.'
  },
  ar: {
    title: 'التطبيقات',
    search: 'البحث في التطبيقات',
    recent: 'المستخدمة مؤخرًا',
    all: 'كل التطبيقات',
    noMatch: query => `لا يوجد تطبيق باسم «${query}».`,
    none: 'تظهر هنا التطبيقات التي تثبّتها.'
  },
  zh: {
    title: '应用',
    search: '搜索应用',
    recent: '最近使用',
    all: '全部应用',
    noMatch: query => `没有名为“${query}”的应用。`,
    none: '安装的应用会显示在这里。'
  },
  'zh-hant': {
    title: '應用程式',
    search: '搜尋應用程式',
    recent: '最近使用',
    all: '所有應用程式',
    noMatch: query => `沒有名為「${query}」的應用程式。`,
    none: '安裝的應用程式會顯示在這裡。'
  }
}
