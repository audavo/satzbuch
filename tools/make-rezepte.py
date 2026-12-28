"""Trägt in js/rezepte.js die Nährwerte je 100 g ein, passend zu den Kennungen (c) der Zutaten. Gehört nicht zur App.

  python3 tools/make-rezepte.py

Nach jeder neuen Zutat und nach jeder neuen Fassung von data/bls.json laufen lassen. Geändert wird nur die eine Zeile „const W = …“.
"""
import json, os, re

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
path = os.path.join(ROOT, 'js', 'rezepte.js')
foods = {f[0]: f for f in json.load(open(os.path.join(ROOT, 'data', 'bls.json'), encoding='utf-8'))['foods']}
text = open(path, encoding='utf-8').read()
values = {}
for key, code in re.findall(r"^    (\w+): \{ c: (?:'(\w+)'|null)", text, re.M):
    values[key] = [v or 0 for v in foods[code][2:9]] if code else [0] * 7
new, n = re.subn(r'^  const W = .*$', lambda m: '  const W = ' + json.dumps(values, separators=(',', ':')) + ';', text, count=1, flags=re.M)
assert n == 1 and len(values) > 100
open(path, 'w', encoding='utf-8').write(new)
print(len(values), 'Zutaten')
