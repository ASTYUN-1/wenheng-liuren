"""Literal text search against the bundled editions. No index or network."""
from pathlib import Path
import argparse
import hashlib
import json
import sys

BASE = Path(__file__).resolve().parents[1] / "classics"


def main():
    parser = argparse.ArgumentParser(description="按原字检索公开古籍，行号从 1 开始。")
    parser.add_argument("query", help="要查找的原文")
    parser.add_argument("--book", default="", help="书名中包含的字，如 壬归")
    parser.add_argument("--limit", default=8, type=int, help="最多显示多少条结果")
    args = parser.parse_args()
    if not args.query.strip() or args.limit < 1:
        parser.error("请输入非空文字并将结果数设为正整数。")
    hits = 0
    for item in json.loads((BASE / "index.json").read_text(encoding="utf-8")):
        name = item["path"]
        if args.book not in Path(name).stem:
            continue
        path = (BASE / name).resolve()
        if not path.is_relative_to(BASE.resolve()):
            raise SystemExit("书目路径不在古籍目录内。")
        raw = path.read_bytes()
        if hashlib.sha256(raw).hexdigest() != item["sha256"]:
            raise SystemExit(f"底本已变化，请核对 {name}")
        for number, line in enumerate(raw.decode("utf-8-sig").splitlines(), 1):
            at = line.find(args.query)
            if at < 0:
                continue
            start = max(0, at - 42)
            end = at + len(args.query) + 58
            excerpt = ("…" if start else "") + line[start:end].strip() + ("…" if end < len(line) else "")
            print(f"{name}  第 {number} 行\n{excerpt}\n")
            hits += 1
            if hits == args.limit:
                return
    if not hits:
        print("未命中。可尝试去掉书名筛选，或换用异体字。", file=sys.stderr)


if __name__ == "__main__":
    main()

