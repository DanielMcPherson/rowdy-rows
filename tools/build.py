#!/usr/bin/env python3
"""Bundle the game into one self-contained page: dist/index.html"""
import os, hashlib
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
order = ['sim.js', 'lockstep.js', 'ai.js', 'art.js', 'themes/tidepool.js', 'themes/snowfort.js', 'themes/bugs.js', 'themes/clockwork.js', 'render.js', 'net.js', 'ui.js', 'main.js']
js = '\n'.join('// ---- %s ----\n%s' % (f, open(os.path.join(root, 'src', f)).read()) for f in order)
build = hashlib.sha1(js.encode()).hexdigest()[:10]   # both online players must run the same build
peer = open(os.path.join(root, 'vendor', 'peerjs.min.js')).read().replace('//# sourceMappingURL=peerjs.min.js.map', '')
js = ('/* PeerJS 1.5.5, MIT License, Copyright (c) 2015 Michelle Bu and Eric Zhang: see vendor/PEERJS-LICENSE */\n' + peer +
      '\nvar BUILD = %r;\n' % build + js)
js = js.replace('</script', '<\\/script')
html = '''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<title>Rowdy Rows</title>
<meta name="claude:search" content="Rowdy Rows is a two-player lane battle game prototype. Each side places energy makers and defenders in its home area and sends attackers down five rows to break into the other base. Play against the computer, against a friend on one keyboard or online, or watch two computers, in four original themes: tide pool, snow fort, anthill and toy workshop.">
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
