"""OpenStreetMap Overpass dump -> src/data/surroundings.json (local metres, x east, z south). (c) OpenStreetMap contributors, ODbL."""
import json, sys, math
d = json.load(open(sys.argv[1])); la0, lo0 = 39.90985, 116.3626
kx = 111320 * math.cos(math.radians(la0)); ky = 110990
out = []
for e in d['elements']:
    t = e.get('tags', {})
    if e['type'] != 'way' or 'building' not in t or e['id'] == 923653816: continue
    p = [[round((q['lon'] - lo0) * kx, 1), round(-(q['lat'] - la0) * ky, 1)] for q in e['geometry']]
    if p[0] == p[-1]: p.pop()
    cx = sum(a for a, _ in p) / len(p); cz = sum(b for _, b in p) / len(p)
    if -147 < cx < 160 and -51 < cz < 66: continue  # campus itself: modelled by hand
    out.append(dict(id=e['id'], l=int(float(t.get('building:levels', 0))) or (4 + e['id'] % 4), n=t.get('name', ''), p=p))
json.dump(out, open(sys.argv[2], 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(out), [(o['n'], o['l'], [round(min(a for a,_ in o['p'])), round(max(a for a,_ in o['p'])), round(min(b for _,b in o['p'])), round(max(b for _,b in o['p']))]) for o in out])
