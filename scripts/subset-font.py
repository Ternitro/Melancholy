#!/usr/bin/env python3
"""按站点实际用到的字符对标题字体做子集化。

用法：
  python -m pip install fonttools brotli
  python scripts/subset-font.py

源字体：scripts/fonts/SourceHanSerifCN-Regular.woff2（完整字库，不随站点发布）
产物：public/fonts/SourceHanSerifCN-Regular.woff2（只保留 src/ 中出现过的字符）
新增文章后重新运行即可；没覆盖到的生僻字会自动回退到系统宋体。
"""

from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / 'scripts' / 'fonts' / 'SourceHanSerifCN-Regular.woff2'
TARGET = ROOT / 'public' / 'fonts' / 'SourceHanSerifCN-Regular.woff2'
SUFFIXES = {'.md', '.astro', '.ts', '.tsx', '.css'}

EXTRA = '，。、；：？！“”‘’（）《》〈〉【】「」『』—…·～￥％＋－×÷≤≥≠→←↑↓'

def collect_chars() -> set[str]:
    chars: set[str] = set(chr(c) for c in range(32, 127)) | set(EXTRA)
    for path in sorted((ROOT / 'src').rglob('*')):
        if path.is_file() and path.suffix in SUFFIXES:
            text = path.read_text(encoding='utf-8', errors='ignore')
            chars.update(ch for ch in text if 0x20 <= ord(ch) <= 0x7E or 0x4E00 <= ord(ch) <= 0x9FFF)
    return chars

def main() -> int:
    if not SOURCE.exists():
        print(f'缺少完整源字体：{SOURCE}', file=sys.stderr)
        return 1
    chars = collect_chars()
    text_file = ROOT / '.font-subset-chars.txt'
    try:
        text_file.write_text(''.join(sorted(chars)), encoding='utf-8')
        subprocess.run(
            [
                sys.executable, '-m', 'fontTools.subset', str(SOURCE),
                f'--text-file={text_file}',
                '--flavor=woff2',
                f'--output-file={TARGET}',
                '--layout-features=*',
            ],
            check=True,
        )
    finally:
        text_file.unlink(missing_ok=True)
    before = SOURCE.stat().st_size
    after = TARGET.stat().st_size
    print(f'子集化完成：{len(chars)} 个字符，{before / 1024:.0f} KB → {after / 1024:.0f} KB')
    return 0

if __name__ == '__main__':
    raise SystemExit(main())
