"""يبني js/ayat.js: يأخذ مواضع الآيات من js/course.js ونصها المشكول من alquran.cloud (نص تنزيل).

يفشل بوضوح إن لم يطابق المقطع المكتوب نص الآية، فلا يدخل المنصة نص غير موثّق.
الاستعمال: python tools/build_ayat.py
"""
import json, pathlib, re, subprocess

ROOT = pathlib.Path(__file__).resolve().parent.parent
API = "https://api.alquran.cloud/v1/quran/quran-simple"


def bare(w):
    w = re.sub(r"[^\u0621-\u063a\u0641-\u064a\u0671]", "", w)
    return re.sub("[أإآٱ]", "ا", w)


raw = subprocess.run(["curl", "-sSfL", "-m", "90", API], capture_output=True, check=True).stdout
data = json.loads(raw)["data"]["surahs"]
names, quran = {}, {}
for s in data:
    names[s["number"]] = (re.sub(r"[\u064b-\u0652\u0670\u0653\u06e1]", "", s["name"]).replace("سورة", "").replace("ٱ", "ا").strip()).replace("ال عمران", "آل عمران")
    for v in s["ayahs"]:
        quran[s["number"], v["numberInSurah"]] = v["text"].strip().lstrip("\ufeff۞ ")

src = (ROOT / "js/course.js").read_text(encoding="utf8")
out = {}
for ref, part in re.findall(r"\ba\('([\d:\-]+)'(?:, '([^']+)')?\)", src):
    su, rng = ref.split(":")
    lo, _, hi = rng.partition("-")
    su, lo, hi = int(su), int(lo), int(hi or lo)
    text = " ۝ ".join(quran[su, n] for n in range(lo, hi + 1))
    if part:
        words = [w for w in text.split()]
        idx = [i for i, w in enumerate(words) if bare(w)]
        have = [bare(words[i]) for i in idx]
        want = [bare(w) for w in part.split()]
        hit = next((k for k in range(len(have)) if have[k:k + len(want)] == want), None)
        if hit is None:
            raise SystemExit(f"لا يطابق: {ref} {part}\n{text}")
        text = " ".join(words[idx[hit]:idx[hit + len(want) - 1] + 1])
        text = re.sub(r"[\u06d6-\u06dc]+$", "", text)
    label = f"{names[su]}: {lo}" + (f"–{hi}" if hi != lo else "")
    out[f"{ref}|{part}"] = [text, label, f"{su}/{lo}" + (f"-{hi}" if hi != lo else "")]

(ROOT / "js/ayat.js").write_text(
    "/* ملف مولّد من tools/build_ayat.py، لا تعدّله يدويًا */\nwindow.AYAT = "
    + json.dumps(out, ensure_ascii=False, indent=0) + ";\n", encoding="utf8")
print(len(out), "ayat written")
