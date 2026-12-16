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
<meta name="theme-color" content="#12121a">
<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black">
<meta name="apple-mobile-web-app-title" content="Rowdy Rows">
<link rel="manifest" href="manifest.webmanifest"><link rel="apple-touch-icon" href="icon-192.png">
<style>html,body{margin:0;height:100%;background:#12121a;overflow:hidden;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
canvas{position:absolute;display:block;image-rendering:auto;outline:none;-webkit-tap-highlight-color:transparent}
#rotate{position:fixed;inset:0;display:none;flex-direction:column;align-items:center;justify-content:center;gap:18px;background:#12121a;color:#fff;
font:700 22px "Trebuchet MS","Segoe UI",sans-serif;text-align:center;padding:24px;z-index:5}
#rotate .ph{width:54px;height:92px;border:5px solid #ffd166;border-radius:12px;animation:turn 2.4s ease-in-out infinite}
@keyframes turn{0%,30%{transform:rotate(0)}60%,100%{transform:rotate(-90deg)}}</style>
</head><body><canvas id="game" tabindex="0"></canvas>
<div id="rotate"><div class="ph"></div><div>Turn your phone sideways to play Rowdy Rows</div></div>
<script>
''' + js + '''
</script></body></html>
'''
os.makedirs(os.path.join(root, 'dist'), exist_ok=True)
open(os.path.join(root, 'dist', 'index.html'), 'w').write(html)
# home-screen icon and manifest (for "Add to Home Screen" on phones)
import shutil
for f in os.listdir(os.path.join(root, 'web')):
    shutil.copy(os.path.join(root, 'web', f), os.path.join(root, 'dist', f))
print('dist/index.html', len(html), 'bytes')
