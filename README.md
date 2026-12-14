# CoreAtlas

موقع ثلاثي الأبعاد عن قطع الحاسوب والشبكات والأمن. الواجهة بالإنجليزية.
الأقسام: 3D Studio، Explore 3D، Security Lab، Learn، Glossary، Cheat sheets، Contact.

## 1) Supabase (لنموذج المراسلة)

1. أنشئ مشروعاً في supabase.com.
2. افتح **SQL Editor** والصق محتوى `supabase/schema.sql` ثم اضغط **Run**.
3. من **Project Settings > API Keys** انسخ رابط المشروع ومفتاح **publishable** (أو `anon`).
4. ضعهما في `public/config.js`. **لا تضع أبداً مفتاح `secret` أو `service_role`.**
5. الرسائل تظهر لك في **Table Editor > contact_messages**.

الموقع يعمل بدون هذه الخطوة، ويبقى نموذج المراسلة فقط غير مفعّل.

## 2) GitHub

فك الضغط، ثم داخل المجلد:

```bash
git init
git add .
git commit -m "CoreAtlas"
git branch -M main
git remote add origin https://github.com/USERNAME/coreatlas.git
git push -u origin main
```

إذا رفعت من المتصفح (**Add file > Upload files**) فتأكد أن المجلد المخفي `.github` والملف `.gitignore` قد رُفعا.

## 3) Cloudflare

1. **Workers & Pages > Create > Import a repository** واختر المستودع.
2. اسم المشروع: `coreatlas` (نفس الاسم في `wrangler.jsonc`).
3. Build command: `npm run build`
4. Deploy command: `npx wrangler deploy`
5. اضغط **Deploy**.

## للتطوير

```bash
npm install
npm test
npm run check:rules
npm run dev
```

الكود في `src/` (TypeScript)، وناتج البناء في `public/js/`.
