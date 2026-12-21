"""Macht aus dem Bundeslebensmittelschlüssel (BLS 4.0) die kleine Datei data/bls.json für die Lebensmittelsuche. Gehört nicht zur App.

  python3 tools/make-bls.py BLS_4_0_Daten_2025_DE.xlsx

Die Excel-Datei steckt in BLS_4_0_2025_DE.zip von https://www.blsdb.de/download (Max Rubner-Institut, CC BY 4.0).
Übernommen werden nur Name und die Nährwerte, die die App kennt, je 100 g essbarer Anteil.
"""
import json, re, sys, zipfile
from xml.etree import ElementTree as ET

NS = '{http://schemas.openxmlformats.org/spreadsheetml/2006/main}'
# Spalten in der App-Reihenfolge: kcal, Eiweiß, Kohlenhydrate, Zucker, Fett, Ballaststoffe, Salz
CODES = ['ENERCC', 'PROT625', 'CHO', 'SUGAR', 'FAT', 'FIBT', 'NACL']
DIGITS = [0, 1, 1, 1, 1, 1, 2]

def rows(path):
    z = zipfile.ZipFile(path)
    ss = [''.join(t.text or '' for t in si.iter(NS + 't')) for si in ET.fromstring(z.read('xl/sharedStrings.xml')).findall(NS + 'si')]
    for _, el in ET.iterparse(z.open('xl/worksheets/sheet1.xml')):
        if el.tag != NS + 'row': continue
        r = {}
        for c in el.findall(NS + 'c'):
            v = c.find(NS + 'v')
            if v is None: continue
            n = 0
            for ch in re.match(r'[A-Z]+', c.get('r')).group(): n = n * 26 + ord(ch) - 64
            r[n - 1] = ss[int(v.text)] if c.get('t') == 's' else v.text
        el.clear()
        yield [r.get(i) for i in range(max(r) + 1)] if r else []

def main(path):
    it = rows(path); head = next(it)
    col = [next(i for i, h in enumerate(head) if h and h.startswith(code + ' ') and '[' in h) for code in CODES]
    out = []
    for r in it:
        if not r or not r[0] or not r[1]: continue
        vals = []
        for i, d in zip(col, DIGITS):
            v = r[i] if i < len(r) else None
            try: v = round(float(v), d); v = int(v) if v == int(v) else v
            except (TypeError, ValueError): v = None
            vals.append(v)
        if vals[0] is None: continue
        out.append([r[0], r[1].strip()] + vals)
    out.sort(key=lambda x: x[1].lower())
    doc = {'src': 'Max Rubner-Institut (2025): Bundeslebensmittelschlüssel (BLS), Version 4.0. DOI 10.25826/Data20251217-134202-0. Lizenz CC BY 4.0',
           'cols': ['code', 'name'] + ['kcal', 'protein', 'carbs', 'sugar', 'fat', 'fiber', 'salt'], 'foods': out}
    with open('data/bls.json', 'w', encoding='utf-8') as f: json.dump(doc, f, ensure_ascii=False, separators=(',', ':'))
    print(len(out), 'Lebensmittel')

if __name__ == '__main__': main(sys.argv[1])
