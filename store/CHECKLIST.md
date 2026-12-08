# خطوات نشر نوناتي على Google Play

اسم الحزمة المعتمد: **`io.github.mj9111.nonati`** (لا يمكن تغييره بعد أول رفع).

## أ) تجربة الأصدقاء الآن (بلا متجر)

**الأسهل:** أرسل الرابط https://mj9111.github.io/NONATI/ وهذه الخطوات:
1. افتح الرابط في Chrome على أندرويد.
2. القائمة ⋮ ← «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».
3. تظهر أيقونة نوناتي وتعمل دون إنترنت بعد أول فتح، والتحديثات تصل تلقائياً.

**بملف APK** (من الخطوة ب): أرسل ملف `.apk` عبر واتساب أو تيليجرام، وعلى هاتف الصديق:
1. اضغط الملف ← سيطلب الهاتف السماح «بتثبيت تطبيقات غير معروفة» لواتساب أو مدير الملفات ← اسمح.
2. اضغط «تثبيت». إن ظهر تحذير Play Protect اختر «تثبيت على أي حال» (لأن التطبيق جديد وغير منشور).

## ب) إنشاء ملفي APK وAAB (مرة واحدة، 10 دقائق)

1. افتح https://www.pwabuilder.com واكتب `https://mj9111.github.io/NONATI/` ثم Start.
2. اضغط «Package for stores» ← Android ← «Generate Package».
3. في الخيارات:
   - Package ID: `io.github.mj9111.nonati`
   - App name: `نوناتي — صديقك الرقمي`، Launcher name: `نوناتي`
   - Version: `1.0.0`، Version code: `1`
   - Signing key: **Create new**
4. نزّل الملف المضغوط. داخله:
   - `*.aab` ← للرفع على Google Play.
   - `*.apk` ← لإرساله للأصدقاء مباشرة.
   - `signing.keystore` و`signing-key-info.txt` ← **مفتاح التوقيع وكلمة مروره.**
   - `assetLinks.json` ← ملف الربط.
5. ⚠️ احفظ `signing.keystore` و`signing-key-info.txt` في مكانين آمنين (مثلاً Google Drive وفلاشة). بدونهما لا تستطيع نشر تحديثات. **لا ترفعهما إلى GitHub ولا ترسلهما لأحد.**

## ج) إخفاء شريط العنوان داخل التطبيق (ملف assetlinks)

حتى يفتح التطبيق بلا شريط رابط المتصفح، يجب أن يكون الملف على **جذر النطاق**:
`https://mj9111.github.io/.well-known/assetlinks.json`
ولا يكفي وضعه داخل مستودع NONATI لأن رابطه يبدأ بـ`/NONATI/`.

1. أنشئ على GitHub مستودعاً عاماً اسمه بالضبط `mj9111.github.io`.
2. أضف فيه ملفاً فارغاً اسمه `.nojekyll` (حتى ينشر GitHub مجلد `.well-known`).
3. أضف الملف `.well-known/assetlinks.json` بمحتوى `assetLinks.json` الذي نزل مع PWABuilder.
4. فعّل GitHub Pages للمستودع (Settings ← Pages ← Branch: main).
5. بعد رفع التطبيق إلى Play Console، افتح Setup ← App signing وانسخ **SHA-256 لمفتاح توقيع التطبيق** (App signing key) وأضفه كسطر ثانٍ في `sha256_cert_fingerprints`. القالب جاهز في `android/assetlinks.json`.

> قبل هذه الخطوة يعمل التطبيق، لكن يظهر شريط رابط صغير أعلى الشاشة.

## د) حساب المطوّر وخطوات Google Play (عليك أنت)

1. **سجّل حساب مطوّر** في https://play.google.com/console (25 دولاراً مرة واحدة، مع التحقق من الهوية). اختر حساباً شخصياً.
2. **أنشئ التطبيق:** Create app ← الاسم «نوناتي — صديقك الرقمي» ← اللغة العربية ← Game ← Free.
3. **املأ «تواجد المتجر»** من ملف `store/LISTING.md` وارفع الصور من مجلد `store/`.
4. **رابط سياسة الخصوصية:** `https://mj9111.github.io/NONATI/privacy.html`
5. **املأ استبيانات App content:** الإعلانات (لا)، أمان البيانات (لا جمع)، تصنيف المحتوى، الفئة العمرية، الوصول للتطبيق (لا يحتاج تسجيل دخول).
6. **الاختبار المغلق (إلزامي للحسابات الشخصية الجديدة):**
   - Testing ← Closed testing ← أنشئ مساراً وارفع ملف `.aab`.
   - أضف قائمة بريد إلكتروني لـ**12 مختبِراً على الأقل** (حسابات Gmail أصدقائك).
   - أرسل لهم رابط الانضمام. يجب أن يبقوا مشتركين **14 يوماً متتالية**.
7. بعد 14 يوماً: Dashboard ← «Apply for production» وأجب عن أسئلة الاختبار، ثم انشر في Production.

## هـ) التحديثات لاحقاً
- أي تعديل في اللعبة على GitHub Pages يصل للمستخدمين تلقائياً دون رفع نسخة جديدة.
- ترفع AAB جديداً فقط إن غيّرت الأيقونة أو الاسم أو الإعدادات، مع زيادة Version code (2، 3، …) والتوقيع بنفس المفتاح.

## بديل متقدم: Bubblewrap
ملف `android/twa-manifest.json` جاهز. على حاسوب فيه Node.js وJDK 17:
```
npm i -g @bubblewrap/cli
mkdir nonati-android && cd nonati-android
cp ../NONATI/android/twa-manifest.json .
bubblewrap update && bubblewrap build
```
