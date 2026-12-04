#!/usr/bin/env python3
"""README / 文檔一致性檢查。只用標準庫。

用法：
    python3 scripts/check_docs.py            # 檢查工作區
    python3 scripts/check_docs.py --remote   # 另抓遠端三份 README 比對（需 GITHUB_TOKEN）

退出碼 0 表示全綠，1 表示有問題。
"""

from __future__ import annotations

import json
import os
import re
import sys
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DOCS = ["README.md", "README.zh-CN.md", "README.zh-TW.md"]
UPSTREAM = "https://github.com/elwyn921/acu361"

problems: list[str] = []


def bad(msg: str) -> None:
    problems.append(msg)


def read(name: str) -> str:
    return (ROOT / name).read_text(encoding="utf-8")


def h1(text: str) -> str | None:
    for line in text.splitlines():
        line = line.strip()
        m = re.match(r"<h1[^>]*>(.*?)</h1>", line)
        if m:
            return re.sub(r"<[^>]+>", "", m.group(1)).strip()
        if line.startswith("# "):
            return line[2:].strip()
    return None


def sections(text: str) -> list[str]:
    heads = []
    for line in text.splitlines():
        if re.match(r"^#{1,6} ", line):
            heads.append(line.lstrip("#").strip())
    return heads


def slug(title: str) -> str:
    t = title.strip().lower()
    t = re.sub(r"[^\w\u4e00-\u9fff \-]", "", t)
    return t.replace(" ", "-")


def check_titles(texts: dict[str, str]) -> None:
    for name, text in texts.items():
        title = h1(text)
        if not title:
            bad(f"{name}: 找不到 H1")
        elif "acu361" in title.lower():
            bad(f"{name}: H1 仍是舊名 {title!r}")
        elif title.replace(" ", "") not in {"ACUNexus", "ACUNexus（acu-nexus）"}:
            bad(f"{name}: H1 不是 ACU Nexus，而是 {title!r}")


def check_forbidden(texts: dict[str, str]) -> None:
    patterns = {
        "email 地址": r"[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}",
        "佔位符": r"〔[^〕]*〕|TODO|TBD|<待補>|待填",
        "舊專案名當標題": r"(?i)^#+\s*Acu361",
    }
    for name, text in texts.items():
        for label, pat in patterns.items():
            for m in re.finditer(pat, text, re.MULTILINE):
                line = text[: m.start()].count("\n") + 1
                bad(f"{name}:{line}: {label} → {m.group(0)!r}")


def check_self_link(texts: dict[str, str]) -> None:
    # 「衍生自 Acu361」句中若出現自家 Pages，就是錯連結
    for name, text in texts.items():
        for m in re.finditer(r"(衍生|derivative|Derived|derived)[^\n]{0,200}", text):
            line = text[: m.start()].count("\n") + 1
            if "bengdex.github.io" in m.group(0):
                bad(f"{name}:{line}: 衍生說明指向自己的 Pages，應指 {UPSTREAM}")
        for m in re.finditer(r"howpublished\s*=\s*\{\\url\{([^}]+)\}\}", text):
            url = m.group(1)
            if "bengdex.github.io" in url:
                bad(f"{name}: BibTeX howpublished 指向 {url}，應指上游或 DOI")


def check_versions(texts: dict[str, str]) -> None:
    versions = []
    for name, text in texts.items():
        for m in re.finditer(r"version[ =:]+([0-9]+\.[0-9]+\.[0-9]+)", text, re.I):
            versions.append((f"{name}: version 欄位", m.group(1)))
        for m in re.finditer(r"\b([0-9]+\.[0-9]+\.[0-9]+)\b", text):
            ctx = text[max(0, m.start() - 30): m.end() + 30]
            if "://" in ctx or m.group(1).startswith("127."):
                continue  # IP 與網址不是版本號
            line = text[: m.start()].count("\n") + 1
            versions.append((f"{name}:{line}", m.group(1)))
    cff = read("CITATION.cff")
    m = re.search(r"^version:\s*([0-9.]+)", cff, re.MULTILINE)
    if m:
        versions.append(("CITATION.cff", m.group(1)))
    pkg = json.loads(read("site/package.json"))
    versions.append(("site/package.json", pkg["version"]))
    uniq = {v for _, v in versions}
    if len(uniq) > 1:
        detail = ", ".join(f"{k}={v}" for k, v in versions)
        bad(f"版本號不一致：{detail}")


def check_links(texts: dict[str, str]) -> None:
    for name, text in texts.items():
        for m in re.finditer(r"\]\(([^)#\s]+)\)", text):
            target = m.group(1)
            if target.startswith(("http://", "https://", "mailto:")):
                continue
            if not (ROOT / target).exists():
                line = text[: m.start()].count("\n") + 1
                bad(f"{name}:{line}: 相對連結目標不存在 → {target}")
        for m in re.finditer(r'src="([^"]+)"', text):
            target = m.group(1)
            if target.startswith("http"):
                continue
            if not (ROOT / target).exists():
                line = text[: m.start()].count("\n") + 1
                bad(f"{name}:{line}: 圖片路徑不存在 → {target}")
        for m in re.finditer(r"\]\(#([^)]+)\)", text):
            anchor = m.group(1)
            heads = sections(text)
            if anchor not in {slug(h) for h in heads}:
                line = text[: m.start()].count("\n") + 1
                bad(f"{name}:{line}: 錨點 #{anchor} 無對應標題")


def roadmap_rows(text: str) -> list[str]:
    rows = []
    for line in text.splitlines():
        if re.match(r"^\|\s*V[0-9]", line):
            rows.append(line.split("|")[1].strip())
    return rows


def check_roadmap(texts: dict[str, str]) -> None:
    sets = {name: roadmap_rows(text) for name, text in texts.items()}
    if len({tuple(v) for v in sets.values()}) > 1:
        detail = "; ".join(f"{k}={v}" for k, v in sets.items())
        bad(f"Roadmap 版本列不一致：{detail}")
    for name, text in texts.items():
        for m in re.finditer(r"^\|\s*V[0-9][^\n]*", text, re.MULTILINE):
            if re.search(r"林正泰|劉紅雲|刘红云|林正泰", m.group(0)):
                bad(f"{name}: Roadmap 出現個人姓名 → {m.group(0)[:40]}")


def nav_links(text: str) -> int:
    m = re.search(r"<p align=\"center\">(.*?)</p>", text, re.DOTALL)
    if not m:
        return 0
    return len(re.findall(r'<a href="', m.group(1)))


def check_nav(texts: dict[str, str]) -> None:
    counts = {}
    for name, text in texts.items():
        if name == "README.zh-TW.md":
            continue  # TW 版用編號章節，另計
        counts[name] = nav_links(text)
    if len(set(counts.values())) > 1:
        bad(f"頁首 nav 連結數不一致：{counts}")


def check_remote(texts: dict[str, str]) -> None:
    token = os.environ.get("GITHUB_TOKEN", "").strip()
    if not token:
        bad("--remote 需要環境變數 GITHUB_TOKEN")
        return
    for name in DOCS:
        url = f"https://api.github.com/repos/bengdex/acu-nexus/contents/{name}?ref=main"
        req = urllib.request.Request(url, headers={
            "Authorization": f"token {token}",
            "Accept": "application/vnd.github.raw",
            "User-Agent": "acu-nexus-check",
        })
        try:
            with urllib.request.urlopen(req, timeout=30) as resp:
                remote = resp.read().decode("utf-8")
        except Exception as exc:  # noqa: BLE001
            bad(f"{name}: 無法取得遠端內容（{exc}）")
            continue
        if remote != texts[name]:
            local_only = len(texts[name]) - len(remote)
            bad(f"{name}: 遠端與工作區不同（長度差 {local_only}），可能尚未推送")
        if "zhan6013" in remote or "@purdue" in remote:
            bad(f"{name}: 遠端仍含個人信箱")


def main() -> int:
    texts = {name: read(name) for name in DOCS}
    check_titles(texts)
    check_forbidden(texts)
    check_self_link(texts)
    check_versions(texts)
    check_links(texts)
    check_roadmap(texts)
    check_nav(texts)
    if "--remote" in sys.argv:
        check_remote(texts)

    if problems:
        print(f"FAIL — {len(problems)} 項：")
        for p in problems:
            print(f"  - {p}")
        return 1
    print("PASS — 文檔檢查全綠")
    return 0


if __name__ == "__main__":
    sys.exit(main())
