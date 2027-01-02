<div align="center">

<a href="https://m08ij.github.io/tazkiya/"><img src="docs/cover.webp" alt="منصة تزكية: من خاطرة عابرة إلى نفس مطمئنة" width="100%"></a>

# منصة تزكية

برنامج تدريبي عربي مجاني عن النفس والروح والعقل، في ضوء القرآن والسنة وكلام العلماء.

**[افتح المنصة](https://m08ij.github.io/tazkiya/)** &nbsp;|&nbsp; [عن المنصة](https://m08ij.github.io/tazkiya/#about) &nbsp;|&nbsp; [دليل التطوير](docs/DEVELOPMENT.md) &nbsp;|&nbsp; [English](#english)

[![الفحص اليومي](https://github.com/m08ij/tazkiya/actions/workflows/daily.yml/badge.svg)](https://github.com/m08ij/tazkiya/actions/workflows/daily.yml)

</div>

<div dir="rtl">

## ما هي؟

ليست كتابًا تقرؤه ثم تغلقه، بل طريق تمشيه: تقيس نفسك، وتدرس درسًا قصيرًا، وتطبّقه في يومك، ثم تحاسب نفسك في المساء. يمكنك أن تبدأ وحدك بلا حساب، أو تنضم إلى دورة يتابعك فيها مدرّب.

<img src="docs/phones.webp" alt="المنصة على الهاتف: الرئيسية، وبطاقة اليوم، والرحلة التفاعلية، وصفحة عن المنصة" width="100%">

## ماذا فيها؟

| للمتدرّب | للمدرّب ومركز التدريب |
|---|---|
| ثماني وحدات فيها 30 درسًا، مع اختبار وواجب لكل وحدة | دورات بخطة ومواعيد ورابط دعوة |
| بطاقة لكل يوم من السنة | متابعة التقدّم ومراجعة الواجبات |
| مواقف تفاعلية ترى فيها نتيجة اختيارك | مكتبة للدورة: فيديو وصوت ونصوص |
| دفتر محاسبة لا يراه غيرك | شهادات يمكن التحقق منها برقم |
| قياس قبل البرنامج وبعده، وشهادة إتمام | مساحة مستقلة لكل مركز، والحسابات بموافقة |
| مساعد ذكي يجيب من مراجع المنصة ويذكر المصدر | نسخة احتياطية وتحقق بخطوتين لحسابات الإدارة |

<table><tr>
<td width="50%"><img src="docs/lesson.webp" alt="صفحة درس"><br>درس قصير مع رسم يوضّح الفكرة</td>
<td width="50%"><img src="docs/trainer.webp" alt="لوحة المدرّب"><br>لوحة المدرّب: الواجبات المنتظرة والتقدّم (أسماء تجريبية)</td>
</tr></table>

## كيف تعمل؟

| الجزء | التقنية |
|---|---|
| الواجهة | HTML وCSS وJavaScript، بلا أطر ولا خطوة بناء |
| الاستضافة | GitHub Pages |
| الحسابات والبيانات | Supabase (PostgreSQL) مع صلاحيات على مستوى كل صف |
| المساعد | نماذج مجانية عبر OpenRouter وGroq، تجيب من المراجع فقط |
| بلا إنترنت | تعمل الدروس على الجهاز بعد أول زيارة |

## الخصوصية والحماية

- لا إعلانات ولا أدوات تتبّع، والخطوط من المنصة نفسها.
- كل مستخدم يقرأ ما يخصّه فقط، وتُفرض الصلاحيات داخل قاعدة البيانات. لها أكثر من 160 فحصًا آليًا في `tools/test_db.mjs`.
- كلمات المرور المسرّبة مرفوضة، وسياسة أمان المحتوى تحدّد الخوادم المسموحة.
- لا مفاتيح سرية ولا بيانات مستخدمين في هذا المستودع.

## التشغيل على جهازك

    git clone https://github.com/m08ij/tazkiya.git
    cd tazkiya
    python -m http.server 8080

ثم افتح `http://localhost:8080`. بقية التفاصيل في [دليل التطوير](docs/DEVELOPMENT.md).

## من صنعها؟

برمجها **مهند** بأسلوب البرمجة بالمحادثة (Vibe Coding) وبمساعدة **Claude** من Anthropic. ‏Claude أداة استُعملت في البناء، وليست Anthropic مالكة للمنصة ولا راعية لها.

</div>

## English

**Tazkiya** is a free Arabic training platform about the self, the soul and the mind, grounded in the Quran, the Sunnah and the words of scholars. It has eight units with short lessons, quizzes and assignments, 365 daily cards, interactive scenarios, a private self-accountability journal, trainer-led cohorts and verifiable certificates.

It is a static site in plain HTML, CSS and JavaScript with no build step, hosted on GitHub Pages and backed by Supabase with row-level security. Lessons keep working offline. Built by its developer, Mohanad, through vibe coding, with help from Claude.

[Open the platform](https://m08ij.github.io/tazkiya/)
