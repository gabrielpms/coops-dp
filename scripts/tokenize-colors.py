#!/usr/bin/env python3
"""Troca as cores fixas da paleta (#B7A6FF etc.) por variáveis de styles/tokens.css, para o CSS ser a fonte única.
Só mexe onde é CSS de verdade: objetos style={{...}}, constantes de estilo em components/ds/tokens.ts,
atributos SVG fill/stroke e os arquivos styles/*.css. Dados (avatares, cores de squad salvas no banco) ficam como estão."""
import re, sys, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
PALETTE = {
    '0E0E12': 'ink-900', '17171D': 'ink-800', '212129': 'ink-700', '2C2C36': 'ink-600', '3A3846': 'ink-500', '4A4858': 'ink-400',
    'A3A1AD': 'ink-300', 'F5F2EC': 'paper', 'EEE9FF': 'lilac-100', 'D9CFFF': 'lilac-200', 'B7A6FF': 'lilac-300', '8B74F2': 'lilac-500',
    '4B36B0': 'lilac-700', 'F3D36B': 'deck-skills', 'F5A9D6': 'deck-brain', 'FF8A5B': 'deck-jornada', '8FE3C8': 'deck-agente',
    'A9D8F5': 'deck-saude', 'C9F0B8': 'deck-alavancas',
}
RGB = {(14, 14, 18): 'ink-900', (245, 242, 236): 'paper', (183, 166, 255): 'lilac-300'}
HEX = re.compile(r'#([0-9A-Fa-f]{6})\b')
RGBA = re.compile(r'rgba\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*(\.?\d*\.?\d+)\s*\)')
SKIP_DIRS = ('components/avatar/', 'components/landing/data.ts')
count = {'hex': 0, 'rgba': 0}

def hex_to_var(m):
    t = PALETTE.get(m.group(1).upper())
    if not t: return m.group(0)
    count['hex'] += 1
    return f'var(--{t})'

def rgba_to_mix(m):
    t = RGB.get((int(m.group(1)), int(m.group(2)), int(m.group(3))))
    if not t: return m.group(0)
    a = float(m.group(4)); pct = round(a * 100, 2); pct = int(pct) if pct == int(pct) else pct
    count['rgba'] += 1
    return f'color-mix(in srgb, var(--{t}) {pct}%, transparent)'

def tokenize(s):
    return RGBA.sub(rgba_to_mix, HEX.sub(hex_to_var, s))

def extent(src, i):
    """Índice logo após o `}` que fecha o objeto aberto em src[i] == '{' (respeita strings e templates)."""
    depth, j, n = 0, i, len(src)
    stack = []  # 'tpl' para template literal aberto
    while j < n:
        c = src[j]
        if c in '\'"':
            q = c; j += 1
            while j < n and src[j] != q:
                j += 2 if src[j] == '\\' else 1
        elif c == '`':
            j += 1
            while j < n and src[j] != '`':
                if src[j] == '\\': j += 2; continue
                if src[j] == '$' and src[j + 1:j + 2] == '{':
                    j = extent(src, j + 1) - 1
                j += 1
        elif c == '{': depth += 1
        elif c == '}':
            depth -= 1
            if depth == 0: return j + 1
        j += 1
    return n

def tsx(path):
    src = path.read_text()
    out, pos = [], 0
    for m in re.finditer(r'style=\{\{', src):
        if m.start() < pos: continue
        s = m.end() - 1                     # segundo '{' do objeto
        e = extent(src, s)
        out.append(src[pos:s]); out.append(tokenize(src[s:e])); pos = e
    out.append(src[pos:]); res = ''.join(out)
    res = re.sub(r'\b(stroke|fill|stopColor)="(#[0-9A-Fa-f]{6})"', lambda m: f'{m.group(1)}="{tokenize(m.group(2))}"', res)
    return res

def whole(path): return tokenize(path.read_text())

# Fora da conversão: cores que são DADO (avatares, landing, SQUAD_COLORS salvas no banco em lib/validation.ts) e
# valores que o navegador lê como hex fora do CSS (themeColor do layout).
KEEP = ('app/layout.tsx', 'lib/validation.ts')
changed = []
# 1) em código de interface, vale qualquer cor da paleta (viram valores de style, atributos SVG ou props repassadas a style)
files = sorted(list((ROOT / 'app').rglob('*.tsx')) + list((ROOT / 'components').rglob('*.tsx')) + list((ROOT / 'components').rglob('*.ts')))
files += [ROOT / 'lib/tools.ts', ROOT / 'lib/motion/deckMotion.ts']
for p in files:
    rel = str(p.relative_to(ROOT))
    if rel.startswith(SKIP_DIRS) or rel in KEEP: continue
    new = whole(p)
    if new != p.read_text(): p.write_text(new); changed.append(rel)
for p in sorted((ROOT / 'styles').glob('*.css')):
    if p.name == 'tokens.css': continue
    new = whole(p)
    if new != p.read_text(): p.write_text(new); changed.append(str(p.relative_to(ROOT)))
print(f"{len(changed)} arquivos · {count['hex']} cores e {count['rgba']} transparências trocadas")
