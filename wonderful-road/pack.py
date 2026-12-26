#!/usr/bin/env python3
"""画像を 1つの ファイル（img.bin）に まとめる。

img/ の 画像を 足したり 差しかえたり したら、かならず これを 実行する:
    python3 wonderful-road/pack.py
（実行しないと ゲームには 前の 画像が 出たままになる）
ならび: 先頭4バイト=もくじの長さ(LE) / もくじJSON {名前:[位置,長さ]} / 画像データ
"""
import glob, hashlib, io, json, os, re, struct
from PIL import Image
D = os.path.dirname(os.path.abspath(__file__))
idx, data = {}, b''


def light(f):
    # スマホで 見分けが つかない ていどに 軽くする（軽く ならない ものは そのまま）
    b = open(f, 'rb').read()
    if len(b) < 6000:
        return b
    o = io.BytesIO()
    q = 66 if f.endswith('sel/map.webp') else 74
    Image.open(f).save(o, 'WEBP', quality=q, alpha_quality=90, method=6)
    return o.getvalue() if len(o.getvalue()) < len(b) * .92 else b


for f in sorted(glob.glob(D + '/img/**/*.webp', recursive=True)):
    n = os.path.relpath(f, D + '/img')[:-5].replace(os.sep, '/')
    if n == 'logo':  # よみこみ画面で 先に 出すので べつ
        continue
    b = light(f)
    idx[n] = [len(data), len(b)]
    data += b
h = json.dumps(idx, separators=(',', ':')).encode()
out = struct.pack('<I', len(h)) + h + data
open(D + '/img.bin', 'wb').write(out)
v = hashlib.md5(out).hexdigest()[:8]
p = D + '/index.html'
s = open(p, encoding='utf-8').read()
s, n = re.subn(r"const PKV='[^']*',PKN=\d+", "const PKV='%s',PKN=%d" % (v, len(out)), s)
assert n == 1
open(p, 'w', encoding='utf-8').write(s)
print(len(idx), 'こ', len(out) // 1024, 'KB', v)
