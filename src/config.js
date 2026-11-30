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

// Фон — раскадровка видео, которая «проигрывается» скроллом.
// Кадры готовятся командой `npm run frames` из video-src/apple-tree.mp4.
export const video = {
  // Экраны уже этой пропорции (ширина/высота) получают «мобильный» набор кадров —
  // только центр картинки. Совпадает с media у preload-ссылок (scripts/prerender.js).
  mobileMaxAspect: 0.95,
  scrubUntil: 'contact', // id раздела, к которому видео доходит до последнего кадра
  scrubEndOffset: 0.5, // последний кадр, когда верх раздела на середине экрана (0 — у верхнего края)
  scrubSmoothing: 0.12, // 0..1: меньше — плавнее и «инертнее», 1 — без сглаживания
  // false — на мобильных показываем только градиент (экономия трафика)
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

// Цвет этапа (--stage) по мере прокрутки: в шапке, знаке логотипа, подписях разделов.
// Этап полностью «включается», когда верх раздела доходит до середины экрана,
// между этапами цвет плавно перетекает. Главная кнопка и форма знака не меняются.
export const stages = [
  { section: 'top', color: '#e56a45' }, // рассвет — оранжевый (палитра 03)
  { section: 'advantages', color: '#537cff' }, // день, листва — синий (палитра 02)
  { section: 'process', color: '#a78bfa' }, // цветение — фиолетовый (палитра 04)
  { section: 'faq', color: '#42e8d5' }, // плоды — бирюзовый (палитра 04)
]
