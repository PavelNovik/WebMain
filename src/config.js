// Общие настройки, не зависящие от языка. Тексты — в src/i18n/*.js

export const studio = {
  name: 'N314 Studio',
  // Боевой адрес сайта — нужен для canonical, sitemap, hreflang и разметки Schema.org.
  // Поменяйте здесь, когда появится свой домен (или задайте SITE_URL в Vercel).
  siteUrl: __SITE_URL__ || 'https://n314-studio.vercel.app',
  email: 'n314.studio@gmail.com',
  telegram: 'no_314',
  phone: '+48 515 423 651',
  city: 'Poznań',
  region: 'Wielkopolskie',
  country: 'PL',
}

// Фон — облако точек: при загрузке собрано в логотип, дальше скроллом — в ракету, космонавта, МКС и Землю.
// Сама сцена — src/background/particleScene.js.
// Каждая фигура привязана к разделам: [id раздела, доля раздела], где 0 — верх раздела
// у верхнего края экрана, 1 — его низ там же. «Портфолио» с непрозрачными скриншотами
// намеренно отдано под переход между МКС и Землёй.
export const background = {
  figures: [
    { assembled: ['top', 0], released: ['top', 0.08] }, // логотип — собран уже при загрузке
    { assembled: ['top', 0.85], released: ['advantages', 0.6] }, // ракета
    { assembled: ['services', 0.4], released: ['services', 0.95] }, // космонавт
    { assembled: ['process', 0.4], released: ['process', 0.95] }, // МКС
    { assembled: ['faq', 0.1], released: ['contact', 0.6] }, // Земля
  ],
  // false — на мобильных показываем только градиент (экономия батареи)
  enableOnMobile: true,
}

// Минимальные цены в PLN — для структурированных данных (Schema.org).
// Порядок совпадает с services.items в переводах.
export const servicePrices = [1500, 2500, 4500]

// Карточки портфолио (порядок как в portfolio.items в переводах).
// url + image — реальный проект со скриншотом; без них — карточка-заглушка.
export const portfolio = [
  {
    url: 'https://photograph1.vercel.app/',
    image: '/portfolio/mk-photography',
    color: '#b8935a',
  },
  {
    url: 'https://kawiarnia-ten.vercel.app/',
    image: '/portfolio/ziarno',
    color: '#c47a3d',
  },
  {
    url: 'https://trainer-nine-rho.vercel.app/',
    image: '/portfolio/kowal',
    color: '#c8ff00',
  },
  {
    url: 'https://remonty-six.vercel.app/',
    image: '/portfolio/profesjonalista',
    color: '#1f45e0',
    ink: '#fff',
  },
  {
    url: 'https://schoolengdeu.vercel.app/',
    image: '/portfolio/most',
    color: '#ffc93c',
  },
  {
    url: 'https://warsztat-azure.vercel.app/',
    image: '/portfolio/auto61',
    color: '#e8202a',
    ink: '#fff', // цвет текста на акценте (по умолчанию тёмный)
  },
]

export const navIds = ['advantages', 'services', 'process', 'portfolio', 'faq', 'contact']
