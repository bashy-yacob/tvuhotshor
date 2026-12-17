---
name: zaidy-site-build
description: Use when writing, reviewing or debugging code for the Tevuos Shor site (Zaidy site) – folder structure, coding conventions, store/payment invariants, security rules and the checks to run before calling work done.
---

# תבואות שור – כללי בנייה ומניעת שגיאות

לפני משימה: קרא את הסעיף שלה ב-`docs/spec.md` ואת מקומה ב-`docs/build-plan.md`. טען גם את zaidy-site-spec לפני שינוי מבני, ולעבודת UI גם את zaidy-site-design.

## מבנה תיקיות (לא ממציאים מיקומים חדשים)
```
src/
  app/(site)/...           # האתר הציבורי, נתיב לכל עמוד באיפיון
  app/admin/               # הדשבורד (layout משלו), כולל login/
  app/api/payments/webhook/
  app/api/inbound/article/   # מייל נכנס ממאמר של הרב (4.6)
  app/download/[token]/      # הורדת PDF מוגנת (4.12)
  actions/                 # פעולות שרת של הדשבורד
  lib/db.ts                # מופע Prisma יחיד
  lib/auth/                # סיסמה, סשן, נעילה, אימות דו-שלבי במייל, קודי גיבוי, requireAdmin()
  lib/audit.ts             # רישום ב-AuditLog לכל כתיבה בדשבורד
  lib/storage.ts           # מקומי בפיתוח, Supabase Storage בייצור. דלי ציבורי media (תמונות), דלי פרטי book-pdfs
  lib/payments/provider.ts + mock.ts + <provider>.ts
  lib/pdf/                 # הטבעת שם ב-PDF (pdf-lib)
  lib/email/               # תבניות המיילים מסעיף 7, דרך Resend
  lib/orders/  lib/validation/
  lib/hebrew-date.ts       # תאריך עברי: מלא, מקוצר, דשבורד (2.1)
  lib/format.ts            # מחיר מאגורות, טלפון, משך שיעור (2.1)
  lib/copy.ts              # כל הטקסטים שמוצגים לגולש ולמזכירה, במקום אחד (2.2)
  lib/fonts.ts             # הגופנים המקומיים (next/font/local), במקום אחד. הקבצים ב-src/fonts/
  lib/settings.ts          # הגדרות לאתר הציבורי ("use cache", תגית settings) והשנה העברית
  lib/whatsapp.ts          # קישורי wa.me לשיחה ולשיתוף (3.4, 3.5)
  components/ui/           # רכיבי בסיס ותוכן משותפים (רשימה ושיוך למשימות: docs/components.md)
  components/site/         # כותרת עליונה, מגירה בנייד, תחתית, לוגו, ניווט
prisma/schema.prisma  prisma/migrations/  prisma/seed.ts
netlify/functions/         # משימות מתוזמנות (שחרור שמירות מלאי, ניקוי יומן)
scripts/                   # admin:reset-password, admin:reset-2fa
middleware.ts (או proxy.ts לפי גרסת Next.js)
```

## מוסכמות קוד
- TypeScript strict. בלי any. טיפוסים נוצרים מסכמת Prisma — לא כותבים ידנית.
- קוד, שמות קבצים ושדות באנגלית; כל טקסט למשתמש בעברית, ונמצא ב-lib/copy.ts ולא מפוזר ברכיבים.
- אסור אימוג'ים בקוד ובממשק. רק אייקונים (lucide-react).
- Server Components כברירת מחדל; 'use client' רק לעגלה, טפסים ואינטראקציה.
- כל קלט מבחוץ (טופס, פעולת דשבורד, עגלה, וובהוק, query) עובר Zod בצד השרת.
- סכומים כמספרים שלמים באגורות. פורמט תצוגה דרך פונקציה אחת (Intl.NumberFormat he-IL ILS).
- שינויי מבנה במסד רק דרך prisma migrate (בייצור: prisma migrate deploy). לעולם לא ידנית.
- חיבור למסד: DATABASE_URL דרך ה-pooler של Supabase, DIRECT_URL ל-migrations.
- סודות רק ב-process.env (ובייצור במשתני הסביבה של Netlify); לעולם לא בקוד, לא בלוגים, לא בצד הלקוח (אין NEXT_PUBLIC_ לסודות).

## חוקי החנות — אסור להפר
1. הדפדפן שולח רק {bookId, qty}. מחיר, מלאי וסכום מחושבים בשרת מהמסד.
2. ההזמנה נוצרת בסטטוס PENDING לפני ההפניה לספק, ובאותה פעולה אטומית נשמרים העותקים ל-15 דקות. אין מלאי, אין הזמנה (5.2).
3. רק הוובהוק מעביר ל-PAID: אימות חתימה → אימות מול API הספק שהסכום ומספר ההזמנה תואמים → עדכון idempotent (אם כבר PAID, לא עושים כלום).
4. ב-PAID השמירה נעשית קבועה ונוצרים אסימוני הורדה ל-PDF, בתוך טרנזקציה אחת מוגנת מכפילות. המיילים נשלחים אחרי הטרנזקציה, וכישלון בהם לא מבטל תשלום.
4א. שמירה שפגה חוזרת למלאי (משימה מתוזמנת). תשלום מאוחר על עותק שנמכר: PAID עם stockShortage ומייל למזכירה.
4ב. רק מעברי הסטטוס שבטבלה בסעיף 5.3 מותרים. כל מעבר נרשם ב-OrderEvent.
5. דף התודה לא משנה סטטוס. /order/[id] דורש אסימון אקראי.
6. פריטי ההזמנה שומרים צילום של שם ומחיר.
7. הקוד הספציפי לספק רק בקובץ ה-provider; שאר המערכת מדברת עם הממשק. `mock.ts` פעיל רק כש-PAYMENT_PROVIDER=mock, וחסום בייצור.
8. קובצי PDF בדלי פרטי. ההורדה רק דרך `/download/[token]`, עם בדיקת מספר הורדות ותוקף, והקובץ המסומן נוצר מחדש בכל הורדה ולא נשמר.

## אבטחה
- כל פעולת שרת של הדשבורד קוראת ל-requireAdmin() בשורה הראשונה, ולא מסתמכים רק על middleware או על הסתרת העמוד. כל כתיבה נרשמת ב-AuditLog (מה היה ומה נהיה).
- אין גישה למסד מהדפדפן (אין supabase-js בצד הלקוח). RLS מופעל על כל הטבלאות וחוסם גישה ציבורית; Prisma ניגש מהשרת בלבד.
- האתר הציבורי שולף רק status=published. Orders/Questions רק לדשבורד. Order נוצר רק בקוד השרת.
- התחברות: bcrypt, אסימון סשן אקראי שנשמר מוצפן במסד, עוגייה httpOnly + Secure + SameSite, תפוגה, נעילה אחרי ניסיונות כושלים, אימות דו-שלבי חובה בקוד למייל (6.1). אין הרשמה ציבורית.
- טפסים ציבוריים: Zod + honeypot + הגבלת קצב לפי IP. בלי CAPTCHA חיצוני.
- תוכן עשיר נשמר כ-JSON ומרונדר ברנדרר בטוח — אין dangerouslySetInnerHTML על תוכן משתמשים.
- כותרות אבטחה ב-next.config: HSTS, CSP (רק הדומיין + ספק הסליקה), X-Frame-Options, Referrer-Policy.
- שגיאות נשלחות ל-Sentry מהשרת בלבד. אין סקריפט Sentry בדפדפן (סינון).
- העלאות: רק דרך lib/storage.ts, רק משתמשת מחוברת, סוגי קבצים מוגבלים (תמונה/PDF), גודל מוגבל (PDF עד 50MB).
- מייל נכנס של מאמר: רק אחרי בדיקת SPF ו-DKIM ושולח מרשימת השולחים המורשים. נשמר כטיוטה.
- אין מקורות חיצוניים: אין YouTube, גופנים דרך next/font מקומי, אין סקריפטים מ-CDN.
- תמונות רק דרך next/image, כך שהדפדפן מקבל אותן מהדומיין שלנו. אף פעם לא כתובת ישירה של supabase.co ב-HTML, וגם לא בתמונות השיתוף (og:image).

## מטמון ורענון (סעיף 6.0)
- כל שליפה של תוכן ציבורי מסומנת ב-"use cache" עם cacheTag לפי ישות (למשל books, book:<slug>, shiurim, settings).
- כל שמירה, מחיקה או שינוי סדר בדשבורד קוראת ל-revalidateTag על כל התגיות שהשינוי נוגע בהן.
- סל, קופה, הזמנות, הורדות ו-/admin דינמיים, ולא נשמרים במטמון.

## לפני שאומרים "סיימתי"
בדוק את תנאי הקבלה של הסעיף ב-`docs/spec.md`. הרץ ותקן עד שהכל עובר:
1. prisma validate (ואם הסכמה השתנתה — migration חדש)
2. tsc --noEmit
3. lint
4. next build
5. בדיקות קיימות (אם יש)
לשינוי בחנות — עבור גם על: תשלום מוצלח, כושל, בוטל, וובהוק כפול, וובהוק עם חתימה שגויה (חייב להידחות), סכום שונה (חייב להידחות). בסביבת Sandbox בלבד.
לשינוי בדשבורד — ודא שפעולת שרת נדחית כשאין סשן.
דווח מה הורץ ומה התוצאה; אל תטען שמשהו עובד בלי שהורץ. אחרי זה סמן V במשימה ב-`docs/build-plan.md`.

## Netlify
- פונקציה מוגבלת ל-10 שניות בתוכנית החינמית. עבודה כבדה (PDF גדול) נבדקת מול המגבלה הזו.
- משימות מתוזמנות ב-Netlify Scheduled Functions, לא בשירות חיצוני.

## טעויות נפוצות שצריך להימנע מהן
- שליפת תוכן לא-מפורסם לאתר הציבורי.
- פעולת שרת בדשבורד בלי requireAdmin().
- שכחת revalidateTag בפעולת השמירה (העמוד לא מתעדכן).
- יצירת מופע Prisma חדש בכל בקשה במקום lib/db.ts.
- left/right במקום מאפיינים לוגיים (ms/me/ps/pe/start/end).
- חישוב סכום בצד הלקוח.
- שימוש במפתחות סליקה אמיתיים מחוץ לייצור.
- שינוי ב-`prisma/schema.prisma` או ב-`components/ui` בלי אישור (ראה כללי העבודה במקביל ב-`docs/build-plan.md`).
- טקסט בלשון זכר כשמדובר במזכירה.