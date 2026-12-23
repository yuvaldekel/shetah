# שבוע שטח · פלוגה ד׳

אתר ליצירת טבלאות ופליירים להדפסה ולשליחה. Next.js, בלי שרת ובלי משתני סביבה.

```bash
npm install
npm run dev
```

**העלאה ל־Vercel:** Add New Project, בוחרים את הריפו ולוחצים Deploy. אין מה להגדיר.

**איפה המידע:** המסמכים נשמרים ב־localStorage של הדפדפן. קישור שיתוף מכיל את המסמך עצמו אחרי ה־`#`, ולכן כל מי שיש לו הקישור יכול לקרוא אותו.

**איפה משנים:**
- תבנית חדשה: שורה ב־`lib/templates.ts`
- הסמל והנוף: `components/Dalet.tsx`
- סוג בלוק חדש בפלייר: `lib/types.ts`, `components/Sheets.tsx` ו־`components/Panels.tsx`
- מעבר למסד נתונים משותף: `lib/store.ts`
