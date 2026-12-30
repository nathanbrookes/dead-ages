#!/usr/bin/env python3
"""Inline font files into index.html between /*FONTS-BEGIN*/ and /*FONTS-END*/.
usage: python3 parts/inline_fonts.py <default-id> font_a.js font_b.js ...   (files in parts/, in menu order)"""
import sys, re, os
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
p = os.path.join(root, 'index.html')
s = open(p).read()
default, files = sys.argv[1], sys.argv[2:]
body = '\n'.join('// ---- ' + f + '\n' + open(os.path.join(root, 'parts', f)).read().strip() for f in files)
a, b = s.index('/*FONTS-BEGIN*/') + len('/*FONTS-BEGIN*/'), s.index('/*FONTS-END*/')
s = s[:a] + '\n' + body + '\n' + s[b:]
s = re.sub(r"const DEFAULT_FONT='[^']*';", "const DEFAULT_FONT='%s';" % default, s)
open(p, 'w').write(s)
print('inlined', files, 'default', default)
