"""Verify the published tree and optionally connect local-only dependencies."""
from pathlib import Path
import argparse
import hashlib
import json

ROOT = Path(__file__).resolve().parents[1]


def read_json(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


def verify(path, expected):
    payload = path.read_bytes()
    if hashlib.sha256(payload).hexdigest() != expected:
        raise SystemExit(f"文件与指定版本不符，已停止。请核对 {path}")
    return payload


def under(parent, rel):
    folder = parent.resolve()
    path = (folder / rel).resolve()
    if not path.is_relative_to(folder):
        raise SystemExit(f"路径超出所选目录 {rel}")
    return path


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--version", choices=("v55", "v63", "both", "room"), default="both",
                        help="默认准备 v55 和 v63。原版解课室用 --version room")
    parser.add_argument("--engine", type=Path, help="旧引擎根目录，包含 index.html 和 js/")
    parser.add_argument("--calendar", type=Path, help="解课室正时历算目录，包含 crypto-js.js 和 lrpp.js")
    parser.add_argument("--books", type=Path, help="原书库目录，包含 北海闲人/ 和 现代著作/")
    parser.add_argument("--check", action="store_true", help="只校验文件，不复制")
    args = parser.parse_args()
    if args.version == "room" and args.books:
        parser.error("解课室不使用七书索引，请省略 --books")
    if args.calendar and args.version != "room":
        parser.error("--calendar 仅适用于 --version room")
    editions = ("v55", "v63") if args.version == "both" else (args.version,)
    plans = []
    classics = ROOT / "classics"
    items = [] if args.version == "room" else read_json(classics / "index.json")
    for item in items:
        verify(under(classics, item["path"]), item["sha256"])
    if items:
        print(f"古籍通过校验，共 {len(items)} 份。")
    for edition in editions:
        root = under(ROOT, edition)
        if root != ROOT / edition:
            raise SystemExit("版本目录不能重定向")
        src = read_json(root / "SOURCE.json")
        for name, meta in src["files"].items():
            verify(under(root, name), meta["public_sha256"])
        if edition == "room":
            checksums = {name: meta["public_sha256"] for name, meta in src["files"].items()}
            if read_json(under(root, "核对清单.json")) != checksums:
                raise SystemExit("解课室的运行清单与公开清单不一致")
            if args.calendar:
                for name in ("crypto-js.js", "lrpp.js"):
                    dest = under(root, "内核/android-custom/stage/assets/data/JS/" + name)
                    plans.append((under(args.calendar, name), dest, src["local_calendar_sha256"][name]))
        print(f"{edition} 通过校验，共 {len(src['files'])} 份源文件与配套材料。")
        for item in items:
            name = item["path"]
            plans.append((under(classics, name), under(root, "书籍库/经典古籍/" + name), item["sha256"]))
        if args.engine:
            engine_base = under(root, "内核") if edition == "room" else root
            manifest = read_json(under(engine_base, "tools/liuren-direct/legacy-engine-manifest.json"))
            for item in manifest["files"]:
                name = item["path"]
                plans.append((under(args.engine, name), under(engine_base, "排盘工具魔改/" + name), item["sha256"]))
        if args.books:
            catalog = read_json(root / "knowledge/liuren-book-index/20261112/catalog.json")
            for item in catalog["books"]:
                if item["id"] == "RG":
                    continue  # Already included in the public corpus.
                name = Path(item["path"]).relative_to("书籍库")
                plans.append((under(args.books, name), under(root, item["path"]), item["sha256"]))
    if args.version == "room" and not plans:
        print("已校验公开文件。未指定旧引擎或历算目录，本次未检查外部依赖。")
        return
    # Check the entire plan before writing. Do not overwrite a different edition.
    pending = []
    for source, dest, expected in plans:
        verify(source, expected)
        if dest.exists():
            verify(dest, expected)
        else:
            pending.append((source, dest, expected))
    if args.check:
        print(f"校验完成。尚有 {len(pending)} 份本地依赖可以接入。")
        return
    for source, dest, expected in pending:
        payload = verify(source, expected)
        dest.parent.mkdir(parents=True, exist_ok=True)
        with dest.open("xb") as output:
            output.write(payload)
    print(f"已接入 {len(pending)} 份文件，已有文件保持原样。")


if __name__ == "__main__":
    main()

