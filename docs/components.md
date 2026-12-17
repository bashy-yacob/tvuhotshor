# רכיבים משותפים: מה נבנה ומתי

הרשימה לקוחה מעמוד הרכיבים, `docs/design/components/C00-components.dc.html`. **קודם קוראים את `docs/design/components/NOTES.md`**: מהעמוד לוקחים רק מראה (צבעים, גדלים, ריווחים, קווים ומצבים). כל טקסט נלקח מ-`docs/spec.md`. ב-NOTES.md יש טבלה של המקומות שבהם הסקיצה לא תואמת לאיפיון.

המספר בעמודה "משימה" הוא מספר המשימה ב-`docs/build-plan.md`. רכיב נבנה במשימה הראשונה שצריכה אותו.

## כללים
- רכיבים שמשמשים יותר ממסלול אחד בשלב 1 נבנים לפני שהמסלולים מתחילים: בשלב 0, ב-1.1 או ב-1.2.
- סוכן במסלול רשאי להוסיף ל-`components/ui` קובץ חדש לרכיב של המסלול שלו, אבל לא לשנות רכיב קיים (`docs/build-plan.md`, עבודה במקביל).
- רכיבי מבנה האתר נמצאים ב-`components/site`. כל השאר ב-`components/ui`.
- אייקונים רק מ-lucide-react, בקו בעובי 2. אין רכיב Icon נפרד.

## מבנה האתר

| רכיב | משימה | קובץ | הערות |
| --- | --- | --- | --- |
| SiteHeader | 0.4, נבנה | `components/site/SiteHeader.tsx`, `HeaderBar.tsx` | דביקה, גם בנייד (3.2). קישורים לעוגנים נעצרים מתחתיה |
| MobileHeader + MobileDrawer | 0.4, נבנה | `components/site/HeaderBar.tsx`, `MobileMenu.tsx` | המגירה כוללת "בית", וואטסאפ וטלפון (3.3) |
| Logo | 0.4, נבנה | `components/site/Logo.tsx` | בפוטר הלוגו הוא טקסט בתוך SiteFooter |
| SiteFooter | 0.4, נבנה | `components/site/SiteFooter.tsx` | כתובת, "תקנון" ו"מדיניות פרטיות" בנפרד (3.4) |
| WhatsAppButton | 0.4, נבנה | `components/ui/WhatsAppButton.tsx` | רגיל וקטן. גם "שיתוף בוואטסאפ" (3.5) |
| PageHead + Breadcrumbs | 0.4, נבנה | `components/ui/PageHead.tsx`, `Breadcrumbs.tsx` | |
| Container / ReadingColumn | 0.4, נבנה | `components/ui/Container.tsx` | 1200 ו-720 |

## בסיס

| רכיב | משימה | קובץ | הערות |
| --- | --- | --- | --- |
| Button | 0.4, נבנה | `components/ui/Button.tsx` | ראשי, משני, קטן (44), לא זמין, על רקע כהה |
| TextLink | 0.4, נבנה | `components/ui/TextLink.tsx` | עם חץ, חיצוני, שקט |
| Icon | 0.4 | lucide-react | אין רכיב נפרד |
| Rule / DoubleRule | 0.4, נבנה | `components/ui/Rule.tsx` | כפול, דק, קו טקסט |
| SectionHeading | 0.4, נבנה | `components/ui/SectionHeading.tsx` | עם מקום לקישור "לכל..." |
| Tabs | 0.4, נבנה | `components/ui/Tabs.tsx` | רק בספרים ובמאמרים. בשיעורים אין לשוניות (4.3) |
| SkipLink, ExternalLink | 0.4, נבנה | `components/ui/` | לא בעמוד הרכיבים. נדרשים לפי 2.5 ו-2.7 |

## טפסים

| רכיב | משימה | הערות |
| --- | --- | --- |
| Field, TextInput, Select | 0.5, נבנה | `components/ui/Field.tsx`. ההתחברות משתמשת בהם ראשונה, ואחריה כל המסלולים |
| Textarea | 0.5, נבנה | `components/ui/Field.tsx`, עם מונה תווים. משמש את מסלול ג ואת הדשבורד |
| OtpInput | 0.5, נבנה | `components/ui/OtpInput.tsx`. קוד האימות בכניסה |
| RadioGroup | 1.6 | פורמט הספר (מסלול ב), ואחר כך שיטת המשלוח בקופה (2.3) |
| QuantityStepper | 1.6 | המלאי ברשימת הספרים בדשבורד (6.4), ואחר כך הסל (2.2) |
| SearchBox | 1.11 | עמוד החיפוש, ואחר כך דף הבית (1.12) |

## תוכן

| רכיב | משימה | מסלול |
| --- | --- | --- |
| ShiurLatest + ShiurRow | 1.3 | א. משמשים גם את דף הבית (1.12) |
| ShiurCard | 1.3 | א. עם מראה מקום אם מולא |
| ArticleItem + ArticleColumns | 1.4 | א. ArticleColumns הן שלוש העמודות בדף הבית |
| BookCover | 1.6 | ב |
| BookItem / BookTile | 1.6 | ב. כולל מצבי "יש גם PDF" ו"אזל" |
| AskBox | 1.9 | ג. הכפתור: "לשליחת שאלה לרב" (4.1) |
| StatusPage | 1.9 | ג. תודה על שאלה ופנייה, ואחר כך 404 ו-500 (1.10) והזמנה (2.4) |
| SearchResultGroup | 1.11 | אחרי המיזוג |

## חנות

| רכיב | משימה | הערות |
| --- | --- | --- |
| CartRow | 2.2 | כולל שורה שהוסרה עם "בטל" |
| OrderSummary | 2.2 | הכפתור בסל: "להמשך הזמנה" (4.9). בקופה: "מעבר לתשלום מאובטח · {סה"כ}" (4.10) |

## מצבים והודעות

| רכיב | משימה | הערות |
| --- | --- | --- |
| Notice | 0.5, נבנה | `components/ui/Notice.tsx`. שגיאות ההתחברות. הנוסח לפי האיפיון, לא לפי הסקיצה |
| Toast | 1.1 | "נשמר" ל-3 שניות (6.0) |
| ConfirmDialog | 1.1 | מחיקה מספריית המדיה, ואחר כך בכל הדשבורד (6.0) |
| EmptyState | 1.1 | ספריית מדיה ריקה, ואחר כך כל המסלולים |

## מערכת הניהול

| רכיב | משימה | הערות |
| --- | --- | --- |
| AdminShell, AdminSidebar, AdminTopbar | 0.5, נבנה | `components/admin/`: AdminShell (התפריט והפס העליון), AdminNavList, AdminMobileNav, AdminPage. שלד הדשבורד, עם המונים (6.0) |
| DataTable | 0.5, נבנה | `components/ui/DataTable.tsx`. יומן הפעולות (6.13) הוא הטבלה הראשונה |
| Panel | 1.1 | |
| Switch | 1.1 | המתגים בהגדרות (6.12) |
| SaveBar | 1.1 | |
| FileDrop + ThumbGrid | 1.1 | ספריית המדיה (6.11) |
| StatusTag | 1.1 | משמש את מסלולים א ו-ב (סטטוס מאמר) ואת ההזמנות. שמות הסטטוסים מטבלה 5.3 |
| RichTextEditor | 1.1ב | משמש את מסלול א (מאמרים) ואת מסלול ב (תיאור ספר, ביוגרפיה), ולכן לפני המסלולים |
| StatCard | 1.13 | לוח הבית של הדשבורד |
