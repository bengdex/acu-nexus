#!/usr/bin/env python3
"""資料檔一致性健檢：data/points.json、data/extra-points.json、data/rx-textbook.v1.json。

只驗結構與互相引用，不改檔案；有問題印出並以退出碼 1 結束，可直接掛進 CI。
用法：python3 scripts/check_data.py
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

try:
    from zhconv import convert as zh_convert
except Exception:  # 缺套件時退化為原樣比對，只是少抓繁簡不一致
    def zh_convert(s: str, _to: str) -> str:
        return s

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"

PARTS = {"head", "chestAbdomen", "backWaist", "upperArm", "forearm", "hand", "thigh", "knee", "lowerLeg", "foot"}
SIDES = {"L", "R", "M"}
# 座標系：mm、右手系、x 向體左、y=0 腳底、z 前。留一點餘裕給身高與臂展。
POS_LIMITS = {"x": (-450.0, 450.0), "y": (-50.0, 1900.0), "z": (-350.0, 350.0)}

problems: list[str] = []


def fail(msg: str) -> None:
    problems.append(msg)


def fold(name: str) -> str:
    """穴名比對用：去空白、去尾「穴」、統一簡體。"""
    s = re.sub(r"\s+", "", name or "")
    if s.endswith("穴"):
        s = s[:-1]
    return zh_convert(s, "zh-cn")


def load(name: str) -> dict:
    path = DATA / name
    if not path.exists():
        fail(f"{name}：檔案不存在")
        return {}
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except json.JSONDecodeError as e:
        fail(f"{name}：JSON 解析失敗（{e}）")
        return {}


def check_pos(where: str, pos) -> None:
    if not (isinstance(pos, list) and len(pos) == 3):
        fail(f"{where}：pos 應為 3 元数组，實際 {pos!r}")
        return
    for key, v in zip("xyz", pos):
        if not isinstance(v, (int, float)):
            fail(f"{where}：pos.{key} 非數值（{v!r}）")
            continue
        lo, hi = POS_LIMITS[key]
        if not (lo <= v <= hi):
            fail(f"{where}：pos.{key}={v} 超出合理範圍 [{lo}, {hi}]")


# ---------------------------------------------------------------- points.json
def check_points() -> tuple[set[str], set[str]]:
    doc = load("points.json")
    pts = doc.get("points", [])
    counts = doc.get("counts", {})
    if not pts:
        return set(), set()

    keys: set[tuple[str, str]] = set()
    codes: set[str] = set()
    names: set[str] = set()
    for i, p in enumerate(pts):
        where = f"points.json[{i}]"
        code, side = p.get("code"), p.get("side")
        if not code:
            fail(f"{where}：缺 code")
        if side not in SIDES:
            fail(f"{where}：side 非法（{side!r}）")
        k = (code, side)
        if k in keys:
            fail(f"{where}：code+side 重複（{code}/{side}）")
        keys.add(k)
        codes.add(code)
        if not p.get("name_zh"):
            fail(f"{where}：缺 name_zh")
        else:
            names.add(fold(p["name_zh"]))
        if not p.get("meridian"):
            fail(f"{where}：缺 meridian")
        check_pos(where, p.get("pos"))

    if counts:
        if counts.get("codes") != len(codes):
            fail(f"points.json：counts.codes={counts.get('codes')} 與實際 {len(codes)} 不符")
        if counts.get("points") != len(pts):
            fail(f"points.json：counts.points={counts.get('points')} 與實際 {len(pts)} 不符")
    return codes, names


# ---------------------------------------------------------- extra-points.json
def check_extra() -> tuple[set[str], set[str], set[str]]:
    doc = load("extra-points.json")
    items = doc.get("items", [])
    if not items:
        return set(), set(), set()

    nums: set[int] = set()
    codes: set[str] = set()
    names: set[str] = set()
    for i, it in enumerate(items):
        num = it.get("num")
        name = it.get("name") or ""
        where = f"extra-points.json[{i}] {name}"
        if not isinstance(num, int):
            fail(f"{where}：缺 num")
        elif num in nums:
            fail(f"{where}：num 重複（{num}）")
        else:
            nums.add(num)
        if not name:
            fail(f"{where}：缺 name")
        else:
            names.add(fold(name))
        kind = it.get("kind")
        if kind not in {"one", "group"}:
            fail(f"{where}：kind 非法（{kind!r}）")
        if it.get("part") not in PARTS:
            fail(f"{where}：part 非法（{it.get('part')!r}）")
        if not it.get("page"):
            fail(f"{where}：缺 page")
        code = it.get("code") or ""
        if code and code != "教材未列":
            if not re.fullmatch(r"EX-[A-Z]+\d+", code):
                fail(f"{where}：奇穴 code 格式異常（{code}）")
            codes.add(code)

        members = it.get("members") or []
        if not members:
            fail(f"{where}：沒有任何點")
        if kind == "group" and len(members) < 2:
            fail(f"{where}：kind=group 但只有 {len(members)} 個點")
        for j, m in enumerate(members):
            label = m.get("label") if isinstance(m, dict) else None
            if isinstance(m, dict) and m.get("side") not in SIDES:
                fail(f"{where} members[{j}]（{label}）：side 非法（{m.get('side')!r}）")
            check_pos(f"{where} members[{j}]（{label}）", m.get("pos") if isinstance(m, dict) else m)

        area = it.get("area")
        if area:
            shape = area.get("shape")
            if shape == "polygon":
                if len(area.get("pts") or []) < 3:
                    fail(f"{where}：area 多邊形少於 3 點")
            elif shape == "band":
                if not (area.get("width") or 0) > 0:
                    fail(f"{where}：area band 缺 width")
                if len(area.get("pts") or []) < 2:
                    fail(f"{where}：area band 路徑少於 2 點")
            else:
                fail(f"{where}：area.shape 非法（{shape!r}）")
    return {str(n) for n in nums}, codes, names


# ------------------------------------------------------ rx-textbook.v1.json
def check_rx(point_codes: set[str], point_names: set[str], ex_codes: set[str], ex_names: set[str]) -> None:
    doc = load("rx-textbook.v1.json")
    items = doc.get("items", [])
    if not items:
        return
    known_names = point_names | ex_names
    ids: set[str] = set()
    for i, r in enumerate(items):
        rid = r.get("id", "")
        where = f"rx[{i}] {rid}"
        if not re.fullmatch(r"RX-TB-\d{3}", rid):
            fail(f"{where}：id 格式異常")
        if rid in ids:
            fail(f"{where}：id 重複")
        ids.add(rid)
        for field in ("section", "disease"):
            if not r.get(field):
                fail(f"{where}：缺 {field}")
        page = str(r.get("page_print", ""))
        if not re.fullmatch(r"\d+([–-]\d+)?", page):
            fail(f"{where}：page_print 非頁碼（{page!r}）")
        # 扭傷分期一類的方只有說明、不列穴，允許 main 為空但要有 flags 記原因
        if not r.get("main") and not r.get("flags"):
            fail(f"{where}：main 為空且無 flags 說明")
        for field in ("main", "adjunct"):
            for name in r.get(field) or []:
                if fold(name) not in known_names:
                    fail(f"{where}：{field} 的「{name}」在 points/extra-points 找不到對應")

    if ex_codes:
        for code in ex_codes:
            if code in point_codes:
                fail(f"extra-points.json：奇穴 code {code} 與 361 穴碼衝突")


# ------------------------------------------------------- ni-formulas.v1.json
def check_ni(point_codes: set[str], ex_names: set[str]) -> None:
    doc = load("ni-formulas.v1.json")
    items = doc.get("items", [])
    if not items:
        return
    ids: set[str] = set()
    for i, r in enumerate(items):
        rid = r.get("id", "")
        where = f"ni[{i}] {rid}"
        if not re.fullmatch(r"RX-NH-\d{3}", rid):
            fail(f"{where}：id 格式異常")
        if rid in ids:
            fail(f"{where}：id 重複")
        ids.add(rid)
        for field in ("section", "condition", "note", "ref"):
            if not r.get(field):
                fail(f"{where}：缺 {field}")
        page = str(r.get("page", ""))
        if not re.fullmatch(r"\d+([–-]\d+)?(、\d+([–-]\d+)?)*", page):
            fail(f"{where}：page 非頁碼（{page!r}）")
        branches = r.get("branches") or []
        if not branches:
            fail(f"{where}：沒有 branches")
        for j, b in enumerate(branches):
            codes = b.get("codes") or []
            if not codes and not (r.get("extra") or []):
                fail(f"{where} branches[{j}]：既無穴碼也無奇穴")
            for c in codes:
                if c not in point_codes:
                    fail(f"{where} branches[{j}]：穴碼 {c} 不在 361 穴表")
        for e in r.get("extra") or []:
            if not e.get("name"):
                fail(f"{where}：extra 缺 name")
            elif fold(e["name"]) not in ex_names:
                fail(f"{where}：奇穴「{e['name']}」不在 extra-points")
            if e.get("code") and e["code"] not in ("教材未列",) and not re.fullmatch(r"EX-[A-Z]+\d+", e["code"]):
                fail(f"{where}：奇穴碼格式異常（{e['code']}）")


def main() -> int:
    codes, names = check_points()
    _ids, ex_codes, ex_names = check_extra()
    check_rx(codes, names, ex_codes, ex_names)
    check_ni(codes, ex_names)
    if problems:
        print(f"FAIL：{len(problems)} 個問題")
        for p in problems:
            print("  -", p)
        return 1
    print(f"PASS：points {len(codes)} 碼、奇穴 {len(ex_codes)} 碼，引用一致（含倪師針方）")
    return 0


if __name__ == "__main__":
    sys.exit(main())
