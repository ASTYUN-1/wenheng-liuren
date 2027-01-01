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
    parser.add_argument("--version", choices=("v55", "v63", "both"), default="both")
    parser.add_argument("--engine", type=Path, help="旧引擎根目录，包含 index.html 和 js/")
    parser.add_argument("--books", type=Path, help="原书库目录，包含 北海闲人/ 和 现代著作/")
    parser.add_argument("--check", action="store_true", help="只校验文件，不复制")
    args = parser.parse_args()
    editions = ("v55", "v63") if args.version == "both" else (args.version,)
    plans = []
    classics = ROOT / "classics"
    items = read_json(classics / "index.json")
    for item in items:
        verify(under(classics, item["path"]), item["sha256"])
    print(f"古籍通过校验，共 {len(items)} 份。")
    for edition in editions:
        root = under(ROOT, edition)
        if root != ROOT / edition:
            raise SystemExit("版本目录不能重定向")
        src = read_json(root / "SOURCE.json")
        for name, meta in src["files"].items():
            verify(under(root, name), meta["public_sha256"])
        print(f"{edition} 通过校验，共 {len(src['files'])} 份源文件与配套材料。")
        for item in items:
            name = item["path"]
            plans.append((under(classics, name), under(root, "书籍库/经典古籍/" + name), item["sha256"]))
        if args.engine:
            manifest = read_json(root / "tools/liuren-direct/legacy-engine-manifest.json")
            for item in manifest["files"]:
                name = item["path"]
                plans.append((under(args.engine, name), under(root, "排盘工具魔改/" + name), item["sha256"]))
        if args.books:
            catalog = read_json(root / "knowledge/liuren-book-index/20261112/catalog.json")
            for item in catalog["books"]:
                if item["id"] == "RG":
                    continue  # Already included in the public corpus.
                name = Path(item["path"]).relative_to("书籍库")
                plans.append((under(args.books, name), under(root, item["path"]), item["sha256"]))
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

