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
  // spec 6.1. Lines marked "not in spec" were written for 0.5 and need approval.
  auth: {
    title: "כניסה לניהול",
    email: "דוא\"ל",
    password: "סיסמה",
    submit: "כניסה",
    wrongCredentials: "הדוא\"ל או הסיסמה שגויים.",
    tooManyAttempts: (minutes: number) => `בוצעו יותר מדי ניסיונות. אפשר לנסות שוב בעוד ${minutes} דקות.`,
    codeTitle: "קוד אימות",
    codeHint: "שלחנו קוד של 6 ספרות לדוא\"ל שלך. הקוד בתוקף 10 דקות.", // not in spec
    codeDigit: (n: number) => `ספרה ${n}`,
    codeSubmit: "אישור",
    rememberDevice: "לזכור את המחשב הזה ל-30 יום",
    wrongCode: "הקוד שגוי או שתוקפו פג.",
    useBackupCode: "כניסה עם קוד גיבוי", // not in spec
    useEmailCode: "כניסה עם הקוד מהדוא\"ל", // not in spec
    backupCodeLabel: "קוד גיבוי", // not in spec
    backToPassword: "חזרה למסך הכניסה", // not in spec
    backupCodesTitle: "קודי גיבוי", // not in spec
    backupCodesIntro:
      "אלה 10 קודי גיבוי. כל קוד מאפשר כניסה אחת בלי הקוד מהדוא\"ל. הקודים מוצגים פעם אחת בלבד, לכן כדאי להדפיס אותם או להעתיק אותם למקום בטוח.", // not in spec
    backupCodesDone: "שמרתי את הקודים, להמשך", // not in spec
    unexpected: "משהו השתבש. אפשר לנסות שוב.", // not in spec
  },
  // Emails from spec 6.1. Section 7 has no template for these two yet.
  authEmail: {
    codeSubject: "קוד אימות – תבואות שור", // not in spec
    codeBody: (code: string) => `קוד האימות לכניסה לניהול האתר: ${code}\nהקוד בתוקף 10 דקות.`, // not in spec
    lockSubject: "החשבון ננעל – תבואות שור", // not in spec
    lockBody: "היו 20 ניסיונות כניסה שגויים לחשבון. החשבון ננעל לשעה.",
  },
  // spec 6.0
  admin: {
    metaTitle: "ניהול האתר",
    brandSub: "ניהול האתר",
    nav: "תפריט ניהול",
    openNav: "פתיחת תפריט הניהול",
    closeNav: "סגירת תפריט הניהול",
    hello: "שלום,",
    viewSite: "לצפייה באתר",
    logout: "יציאה",
    newCount: (n: number) => `${n} חדשים`,
    sections: {
      home: "לוח בית",
      orders: "הזמנות",
      books: "ספרים",
      shiurim: "שיעורים",
      articles: "מאמרים",
      categories: "קטגוריות",
      series: "סדרות ספרים",
      questions: "שאלות",
      messages: "פניות",
      homePage: "דף הבית",
      about: "אודות",
      shipping: "משלוחים",
      media: "ספריית מדיה",
      settings: "הגדרות",
      log: "יומן פעולות",
    },
    dashboardPlaceholder: "[לוח הבית נבנה במשימה 1.13]",
    notFound: "המסך הזה עוד לא קיים.", // not in spec
    pagination: {
      label: "מעבר בין עמודים",
      prev: "הקודם",
      next: "הבא",
      page: (n: number, of: number) => `עמוד ${n} מתוך ${of}`,
    },
  },
  // spec 6.13
  log: {
    title: "יומן פעולות",
    filterAction: "סוג פעולה",
    allActions: "כל הפעולות",
    from: "מתאריך",
    to: "עד תאריך",
    filter: "סינון",
    clear: "ניקוי הסינון",
    colDate: "תאריך",
    colAction: "פעולה",
    colSubject: "על מה",
    colChanges: "שינויים",
    empty: "אין פעולות ביומן.",
    caption: "יומן הפעולות, מהחדש לישן",
    actions: {
      create: "יצירה",
      update: "עריכה",
      delete: "מחיקה",
      status: "שינוי סטטוס",
      login: "כניסה",
      login_failed: "ניסיון כניסה כושל",
      logout: "יציאה",
      lockout: "נעילת החשבון",
      password_change: "שינוי סיסמה",
      password_reset: "איפוס סיסמה",
      "2fa_reset": "איפוס האימות הדו-שלבי",
      backup_codes: "יצירת קודי גיבוי",
      devices_revoked: "ביטול המחשבים הזכורים",
    },
    entities: { User: "המשתמשת" } as Record<string, string>,
  },
  placeholder: {
    title: "תבואות שור",
    body: "האתר בבנייה.",
  },
} as const;
