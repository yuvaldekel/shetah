# שבוע שטח · פלוגה ד׳

אתר ליצירת טבלאות ופליירים להדפסה ולשליחה. Next.js.

```bash
npm install
npm run dev
```

## שני מצבים

- **בלי הגדרות:** אין משתמשים, וכל מסמך נשמר בדפדפן שבו נוצר.
- **מצב צוות:** כניסה עם Google למוזמנים בלבד, מסמכים משותפים ושלושה תפקידים. נדלק רק כשכל המשתנים שבטבלה קיימים.

| משתנה | מה שמים |
|---|---|
| `DATABASE_URL` | נוצר לבד כשמחברים מסד Neon דרך Storage ב־Vercel |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | מ־Google Cloud Console, סוג Web application |
| `NEXTAUTH_SECRET` | מחרוזת אקראית ארוכה, למשל מ־`openssl rand -base64 32` |
| `ADMIN_EMAILS` | כתובות המנהלים הקבועים, מופרדות בפסיק |

ב־Google, תחת Authorized redirect URIs, מוסיפים `https://shetah.vercel.app/api/auth/callback/google`. לפיתוח מקומי מוסיפים גם `http://localhost:3000/api/auth/callback/google`.

אחרי שינוי משתנים ב־Vercel צריך לפרוס מחדש. הטבלאות במסד נוצרות לבד בכניסה הראשונה.

| | מנהל | עורך | צופה |
|---|---|---|---|
| צפייה, הדפסה, הורדה | כן | כן | כן |
| יצירה ועריכה | כן | כן | לא |
| מחיקה | הכול | רק מה שיצר | לא |
| הזמנה והרשאות | כן | לא | לא |

קישורי `/share` ישנים מכילים את המסמך עצמו, ולכן נפתחים גם בלי כניסה.

**איפה משנים:**
- תבנית חדשה: שורה ב־`lib/templates.ts`
- הסמל והנוף: `components/Dalet.tsx`
- סוג בלוק חדש בפלייר: `lib/types.ts`, `components/Sheets.tsx` ו־`components/Panels.tsx`
- שמירה: `lib/store.ts` בדפדפן, `app/api` בשרת
- תפקידים: `lib/roles.ts`
