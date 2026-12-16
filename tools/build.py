#!/usr/bin/env python3
"""Bundle the game into one self-contained page: dist/index.html"""
import os
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
order = ['sim.js', 'ai.js', 'art.js', 'themes/tidepool.js', 'themes/snowfort.js', 'themes/bugs.js', 'themes/clockwork.js', 'render.js', 'ui.js', 'main.js']
js = '\n'.join('// ---- %s ----\n%s' % (f, open(os.path.join(root, 'src', f)).read()) for f in order)
js = js.replace('</script', '<\\/script')
html = '''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<title>Rowdy Rows</title>
<meta name="claude:search" content="Rowdy Rows is a two-player lane battle game prototype. Each side places energy makers and defenders in its home area and sends attackers down five rows to break into the other base. Play against the computer, against a friend on one keyboard, or watch two computers, in four original themes: tide pool, snow fort, anthill and toy workshop.">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<style>html,body{margin:0;height:100%;background:#12121a;overflow:hidden;touch-action:none}
canvas{position:absolute;display:block;image-rendering:auto;outline:none}</style>
</head><body><canvas id="game" tabindex="0"></canvas>
<script>
''' + js + '''
</script></body></html>
'''
os.makedirs(os.path.join(root, 'dist'), exist_ok=True)
open(os.path.join(root, 'dist', 'index.html'), 'w').write(html)
print('dist/index.html', len(html), 'bytes')
