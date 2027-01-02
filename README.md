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

## الطريق: ثماني وحدات

| | الوحدة | عمّ تتحدث؟ | الدروس |
|---|---|---|---|
| 1 | **من أنا؟** | النفس والروح والعقل والقلب، ومن يقود من | 4 |
| 2 | **طريق التزكية** | كيف يبدأ الطريق، وكيف يصير الجهد خُلقًا | 3 |
| 3 | **طريق الهوى** | من خاطرة عابرة إلى عادة تقودك | 3 |
| 4 | **الشيطان وقرين السوء** | من أين تأتي الوسوسة، وكيف تُغلق أبوابها | 4 |
| 5 | **السقوط والعودة** | كيف يتراكم السواد، وكيف يُصقل القلب | 4 |
| 6 | **الآباء والأبناء** | ما ينتقل بين الأجيال، وكيف تُكسر الدائرة | 4 |
| 7 | **المصيبة والرضا** | الصدمة الأولى، وفهم البلاء، وقرار التغيير | 4 |
| 8 | **الارتقاء** | العلاج، والبرنامج اليومي، وسلّم النفس المطمئنة | 4 |

بعد كل وحدة اختبار قصير وواجب من حياتك، وفي النهاية شهادة.

## ماذا فيها؟

| للمتدرّب | للمدرّب ومركز التدريب |
|---|---|
| بطاقة لكل يوم من السنة | دورات بخطة ومواعيد ورابط دعوة |
| مواقف تفاعلية ترى فيها نتيجة اختيارك | متابعة التقدّم ومراجعة الواجبات |
| دفتر محاسبة لا يراه غيرك | مكتبة للدورة: فيديو وصوت ونصوص |
| قياس قبل البرنامج وبعده | شهادات يمكن التحقق منها برقم |
| مساعد ذكي يجيب من مراجع المنصة ويذكر المصدر | مساحة مستقلة لكل مركز، والحسابات بموافقة |
| دخول بالبريد أو بحساب Google | نسخة احتياطية وتحقق بخطوتين لحسابات الإدارة |

<table>
<tr>
<td width="50%"><img src="docs/lesson.webp" alt="صفحة درس"><br>درس قصير مع رسم يوضّح الفكرة</td>
<td width="50%"><img src="docs/journey.webp" alt="الرحلة التفاعلية في الوضع الليلي"><br>الرحلة التفاعلية، في الوضع الليلي</td>
</tr>
<tr>
<td width="50%"><img src="docs/trainer.webp" alt="لوحة المدرّب"><br>لوحة المدرّب: ما ينتظره اليوم</td>
<td width="50%"><img src="docs/account.webp" alt="صفحة الحساب"><br>الحساب: المعلومات والحماية في مكان واحد</td>
</tr>
</table>

الأسماء في الصور تجريبية.

## كيف تعمل؟

| الجزء | التقنية |
|---|---|
| الواجهة | HTML وCSS وJavaScript، بلا أطر ولا خطوة بناء |
| الاستضافة | GitHub Pages |
| الحسابات والبيانات | Supabase (PostgreSQL) مع صلاحيات على مستوى كل صف |
| المساعد | نماذج مجانية عبر OpenRouter وGroq، تجيب من المراجع فقط |
| بلا إنترنت | تعمل الدروس على الجهاز بعد أول زيارة |

```mermaid
flowchart LR
  A["المتصفح<br>الدروس والبطاقات"] -->|"بلا حساب: يُحفظ على الجهاز"| A
  A -->|"مع حساب"| B["Supabase<br>الحسابات والتقدّم"]
  B --> C["المدرّب<br>المتابعة والواجبات"]
  A -->|"سؤال"| D["المساعد<br>يبحث في المراجع ثم يجيب"]
```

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

## آخر التحديثات

**يناير 2027**

- شريط علوي أبسط، وصفحات حساب ودخول جديدة، وتذييل مرتب.
- الدخول بحساب Google، والتحقق بخطوتين لحسابات الإدارة.
- صفحة «عن المنصة»، وظهور أسرع للصفحة الأولى على الهاتف.
- 365 بطاقة يومية مرتبة بالتاريخ.
- فحص كلمات المرور المسرّبة، وخطوط محفوظة في المنصة نفسها.

هل وجدت خطأ أو عندك اقتراح؟ [افتح بلاغًا](https://github.com/m08ij/tazkiya/issues).

## من صنعها؟

برمجها **مهند** بأسلوب البرمجة بالمحادثة (Vibe Coding) وبمساعدة **Claude** من Anthropic. ‏Claude أداة استُعملت في البناء، وليست Anthropic مالكة للمنصة ولا راعية لها.

</div>

## English

**Tazkiya** is a free Arabic training platform about the self, the soul and the mind, grounded in the Quran, the Sunnah and the words of scholars. It has eight units with short lessons, quizzes and assignments, 365 daily cards, interactive scenarios, a private self-accountability journal, trainer-led cohorts and verifiable certificates.

It is a static site in plain HTML, CSS and JavaScript with no build step, hosted on GitHub Pages and backed by Supabase with row-level security. Lessons keep working offline. Built by its developer, Mohanad, through vibe coding, with help from Claude.

[Open the platform](https://m08ij.github.io/tazkiya/)
