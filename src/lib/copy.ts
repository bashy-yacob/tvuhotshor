// All user-facing text (site visitors and the secretary) lives here (spec 2.2).
export const copy = {
  site: {
    name: "תבואות שור",
    fullName: "מכון תבואות שור",
    tagline: "מכון להלכות שחיטה וטרפות",
    rabbi: "הרה\"ג יצחק אליעזר יאקאב שליט״א",
    description: "[תיאור האתר]",
  },
  format: {
    minutes: "דק׳",
  },
  a11y: {
    skipToContent: "דלגו לתוכן",
    newTab: "(נפתח בלשונית חדשה)",
  },
  // spec 3.1-3.3
  nav: {
    home: "בית",
    about: "אודות",
    books: "ספרים",
    shiurim: "שיעורים",
    articles: "מאמרים",
    ask: "שאלות לרב",
    contact: "צור קשר",
    terms: "תקנון",
    privacy: "מדיניות פרטיות",
    accessibility: "הצהרת נגישות",
  },
  header: {
    mainNavStart: "תפריט ראשי, חלק א",
    mainNavEnd: "תפריט ראשי, חלק ב",
    mobileNav: "תפריט ראשי",
    logoLabel: "תבואות שור, לדף הבית",
    cart: "סל",
    cartWithCount: (n: number) => `סל (${n})`,
    openSearch: "חיפוש באתר",
    closeSearch: "סגירת החיפוש",
    searchLabel: "חיפוש באתר",
    searchSubmit: "חיפוש",
    openMenu: "פתיחת תפריט",
    closeMenu: "סגירת התפריט",
    whatsapp: "הודעה בוואטסאפ",
    phone: "טלפון",
  },
  // spec 3.4
  footer: {
    nav: "ניווט תחתון",
    institute: "מכון תבואות שור · הרה\"ג יצחק אליעזר יאקאב שליט״א",
    whatsapp: "הודעה בוואטסאפ",
    whatsappText: "שלום, הגעתי מהאתר מכון תבואות שור",
    copyright: (hebrewYear: string) => `© ${hebrewYear} מכון תבואות שור. כל הזכויות שמורות.`,
    credit: "עיצוב ובניית האתר: באשי קליין",
    creditUrl: "https://bashy-yacob.github.io/portfolio/",
    phoneLabel: "טל׳",
  },
  placeholder: {
    title: "תבואות שור",
    body: "האתר בבנייה.",
  },
} as const;
