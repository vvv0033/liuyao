import json
import re
from pathlib import Path

ROOT = Path(".")
META = json.loads(Path("sources/hexagrams.json").read_text(encoding="utf-8"))["hexagrams"]
OUT = Path("sources/benyi-full.json")

def strip_frontmatter(text):
    text = text.replace("\r\n", "\n").replace("\r", "\n").replace("\u3000", " ")
    if text.startswith("---"):
        text = text.split("---", 2)[2]
    return text

def clean(text):
    text = re.sub(r"[\uE000-\uF8FF\u200B-\u200D\uFEFF]", "", text)
    text = text.replace("\u3000", " ")
    lines = [line.strip() for line in text.splitlines()]
    chunks = []
    current = []
    for line in lines:
        if not line:
            if current:
                chunks.append("".join(current))
                current = []
            continue
        current.append(line)
    if current:
        chunks.append("".join(current))
    return "\n\n".join(c.strip() for c in chunks if c.strip())

def normal_key(lower, upper):
    table = {"干": "乾", "兊": "兑"}
    return f"{table.get(lower, lower)}下，{table.get(upper, upper)}上。"

# 1) The punctuated 周易本义 has 55 hexagrams (it lacks 22–30).
raw = strip_frontmatter(Path("sources/benyi.md").read_text(encoding="utf-8"))
head_re = re.compile(r"^\s*([乾坤震巽坎离艮兑])下，([乾坤震巽坎离艮兑])上。", re.M)
heads = list(head_re.finditer(raw))
blocks = {}
for i, m in enumerate(heads):
    end = heads[i + 1].start() if i + 1 < len(heads) else len(raw)
    block = raw[m.end():end]
    if i + 1 == len(heads):
        appendix = re.search(r"\n\s*系辞", block)
        if appendix:
            block = block[:appendix.start()]
    blocks[f"{m.group(1)}下，{m.group(2)}上。"] = clean(block)
print("punctuated blocks", len(blocks))

# 2) The complete 原本周易本义 supplies 22–30. It is unpunctuated and uses 干/兊.
raw2 = strip_frontmatter(Path("sources/benyi-original.md").read_text(encoding="utf-8"))
head2_re = re.compile(r"【([乾坤震巽坎离艮兑干兊])下([乾坤震巽坎离艮兑干兊])上】")
heads2 = list(head2_re.finditer(raw2))
blocks2 = {}
for i, m in enumerate(heads2):
    end = heads2[i + 1].start() if i + 1 < len(heads2) else len(raw2)
    key = normal_key(m.group(1), m.group(2))
    blocks2[key] = clean(raw2[m.end():end])
print("complete blocks", len(blocks2))

result = {}
missing = []
supplemented = []
for h in META:
    lower = h["lower"]["name"] if isinstance(h["lower"], dict) else h["lower"]
    upper = h["upper"]["name"] if isinstance(h["upper"], dict) else h["upper"]
    key = f"{lower}下，{upper}上。"
    text = blocks.get(key)
    source = "朱熹《周易本义》"
    if not text:
        text = blocks2.get(key)
        source = "朱熹《周易本义》（四库本补）"
        supplemented.append((h["number"], h["name"]))
    if not text:
        missing.append((h["number"], h["name"], key))
        continue
    result[str(h["number"])] = {"text": text, "source": source}

OUT.write_text(
    json.dumps(
        {
            "meta": {
                "title": "朱熹《周易本义》",
                "author": "朱熹",
                "edition": "《周易本义》通行整理本；第二十二至三十卦据《原本周易本义》四库本补",
                "note": "古注为宋代朱熹《周易本义》，公有领域。第二十二至三十卦底本缺，据四库本补，句读从原书；个别字句保留底本异体。",
            },
            "hexagrams": result,
        },
        ensure_ascii=False,
                indent=2,
    ),
    encoding="utf-8",
)
print("wrote", OUT, OUT.stat().st_size)
print("supplemented", supplemented)
print("missing", missing)

for n in ["1", "2", "22", "23", "30", "64"]:
    item = result.get(n)
    print("---", n, item["source"] if item else "MISSING", len(item["text"]) if item else 0)
    print(item["text"][:160] if item else "")
