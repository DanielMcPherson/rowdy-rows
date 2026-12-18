#!/usr/bin/env python3
"""Build a small Android app (APK) that runs Rowdy Rows offline in a WebView.

No Android SDK is needed: this script writes the app's three binary parts
itself (the compiled manifest, the resource table that holds the icon, and the
Dalvik code for one Activity), zips them with the game, and signs the result
with APK Signature Scheme v2.

    python3 tools/build.py                       # makes dist/index.html first
    python3 tools/android/build_apk.py --key KEY.pem --cert CERT.pem [--out rowdy-rows.apk]
    python3 tools/android/build_apk.py --make-key KEY.pem --cert CERT.pem   # once

Keep the key private and keep using the same one: Android only installs an
update over an earlier copy when both are signed with the same key.

The Activity is the equivalent of:

    public class MainActivity extends Activity {
        public void onCreate(Bundle b) {
            super.onCreate(b);
            WebView w = new WebView(this);
            WebSettings s = w.getSettings();
            s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true);
            s.setAllowFileAccess(true); s.setMediaPlaybackRequiresUserGesture(false);
            w.setWebChromeClient(new WebChromeClient());   // shows prompt() boxes
            w.loadUrl("file:///android_asset/index.html");
            setContentView(w);
            getWindow().addFlags(FLAG_KEEP_SCREEN_ON);
            getWindow().getDecorView().setSystemUiVisibility(IMMERSIVE_FULLSCREEN);
        }
        public void onWindowFocusChanged(boolean f) { super...; hide the system bars again; }
        public void onBackPressed() { moveTaskToBack(true); }   // Back keeps the match alive
    }
"""
import argparse, hashlib, io, os, struct, sys, zipfile, zlib

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
PKG = 'com.rowdyrows.app'
ACT = PKG + '.MainActivity'
VERSION_CODE = 1
VERSION_NAME = '1.0'
MIN_SDK, TARGET_SDK = 24, 33
START_URL = 'file:///android_asset/index.html'
UI_FLAGS = 0x1706       # immersive sticky, hide status and navigation bars
KEEP_SCREEN_ON = 0x80

def u8(v): return struct.pack('<B', v)
def u16(v): return struct.pack('<H', v)
def u32(v): return struct.pack('<I', v)
def u64(v): return struct.pack('<Q', v)
def pad4(b): return b + b'\0' * (-len(b) % 4)

def uleb(v):
    out = bytearray()
    while True:
        b = v & 0x7f; v >>= 7
        if v: out.append(b | 0x80)
        else: out.append(b); return bytes(out)

# ---------------------------------------------------------------- dex

def L(name): return 'L' + name.replace('.', '/') + ';'
T_ACT, T_THIS = 'Landroid/app/Activity;', L(ACT)
T_WV, T_WS, T_WCC = 'Landroid/webkit/WebView;', 'Landroid/webkit/WebSettings;', 'Landroid/webkit/WebChromeClient;'
T_WIN, T_VIEW = 'Landroid/view/Window;', 'Landroid/view/View;'
T_BUNDLE, T_CTX, T_STR = 'Landroid/os/Bundle;', 'Landroid/content/Context;', 'Ljava/lang/String;'

# (class, name, return, params)
METHODS = {
    'act_init':   (T_ACT, '<init>', 'V', ()),
    'act_create': (T_ACT, 'onCreate', 'V', (T_BUNDLE,)),
    'act_focus':  (T_ACT, 'onWindowFocusChanged', 'V', ('Z',)),
    'act_setcv':  (T_ACT, 'setContentView', 'V', (T_VIEW,)),
    'act_win':    (T_ACT, 'getWindow', T_WIN, ()),
    'act_back':   (T_ACT, 'moveTaskToBack', 'Z', ('Z',)),
    'win_decor':  (T_WIN, 'getDecorView', T_VIEW, ()),
    'win_flags':  (T_WIN, 'addFlags', 'V', ('I',)),
    'view_ui':    (T_VIEW, 'setSystemUiVisibility', 'V', ('I',)),
    'wv_init':    (T_WV, '<init>', 'V', (T_CTX,)),
    'wv_set':     (T_WV, 'getSettings', T_WS, ()),
    'wv_chrome':  (T_WV, 'setWebChromeClient', 'V', (T_WCC,)),
    'wv_load':    (T_WV, 'loadUrl', 'V', (T_STR,)),
    'ws_js':      (T_WS, 'setJavaScriptEnabled', 'V', ('Z',)),
    'ws_dom':     (T_WS, 'setDomStorageEnabled', 'V', ('Z',)),
    'ws_file':    (T_WS, 'setAllowFileAccess', 'V', ('Z',)),
    'ws_media':   (T_WS, 'setMediaPlaybackRequiresUserGesture', 'V', ('Z',)),
    'wcc_init':   (T_WCC, '<init>', 'V', ()),
    'me_init':    (T_THIS, '<init>', 'V', ()),
    'me_create':  (T_THIS, 'onCreate', 'V', (T_BUNDLE,)),
    'me_focus':   (T_THIS, 'onWindowFocusChanged', 'V', ('Z',)),
    'me_back':    (T_THIS, 'onBackPressed', 'V', ()),
}

def shorty(ret, params):
    s = lambda t: 'L' if t[0] in 'L[' else t
    return s(ret) + ''.join(s(p) for p in params)

def build_dex():
    types = {T_ACT, T_THIS}
    strings = {START_URL}
    protos = set()
    for c, n, r, ps in METHODS.values():
        types.add(c); types.add(r); types.update(ps)
        strings.add(n); strings.add(shorty(r, ps)); protos.add((r, ps))
    types.update({T_WV, T_WCC})
    strings.update(types)
    strings = sorted(strings, key=lambda s: s.encode('utf-16-be'))
    sidx = {s: i for i, s in enumerate(strings)}
    types = sorted(types, key=lambda t: sidx[t])
    tidx = {t: i for i, t in enumerate(types)}
    protos = sorted(protos, key=lambda p: (tidx[p[0]], [tidx[x] for x in p[1]]))
    pidx = {p: i for i, p in enumerate(protos)}
    mlist = sorted(METHODS.values(), key=lambda m: (tidx[m[0]], sidx[m[1]], pidx[(m[2], m[3])]))
    midx = {m: i for i, m in enumerate(mlist)}
    M = {k: midx[v] for k, v in METHODS.items()}

    def ins35c(op, regs, ref):
        r = list(regs) + [0] * (5 - len(regs))
        return bytes([op, (len(regs) << 4) | r[4]]) + u16(ref) + u16(r[0] | (r[1] << 4) | (r[2] << 8) | (r[3] << 12))
    sup = lambda regs, m: ins35c(0x6f, regs, M[m])
    direct = lambda regs, m: ins35c(0x70, regs, M[m])
    virt = lambda regs, m: ins35c(0x6e, regs, M[m])
    new_inst = lambda a, t: bytes([0x22, a]) + u16(tidx[t])
    mro = lambda a: bytes([0x0c, a])                      # move-result-object vA
    const4 = lambda a, v: bytes([0x12, ((v & 0xf) << 4) | a])
    const16 = lambda a, v: bytes([0x13, a]) + u16(v)
    const_str = lambda a, s: bytes([0x1a, a]) + u16(sidx[s])
    ret_void = b'\x0e\x00'

    # onCreate: v0..v3 locals, p0 = v4 (this), p1 = v5 (bundle)
    create = b''.join([
        sup((4, 5), 'act_create'),
        new_inst(0, T_WV), direct((0, 4), 'wv_init'),
        virt((0,), 'wv_set'), mro(1),
        const4(2, 1), virt((1, 2), 'ws_js'), virt((1, 2), 'ws_dom'), virt((1, 2), 'ws_file'),
        const4(3, 0), virt((1, 3), 'ws_media'),
        new_inst(1, T_WCC), direct((1,), 'wcc_init'), virt((0, 1), 'wv_chrome'),
        const_str(1, START_URL), virt((0, 1), 'wv_load'),
        virt((4, 0), 'act_setcv'),
        virt((4,), 'act_win'), mro(1),
        const16(2, KEEP_SCREEN_ON), virt((1, 2), 'win_flags'),
        virt((1,), 'win_decor'), mro(1),
        const16(2, UI_FLAGS), virt((1, 2), 'view_ui'),
        ret_void])
    # onWindowFocusChanged: v0, v1 locals, p0 = v2, p1 = v3
    focus = b''.join([
        sup((2, 3), 'act_focus'),
        virt((2,), 'act_win'), mro(0), virt((0,), 'win_decor'), mro(0),
        const16(1, UI_FLAGS), virt((0, 1), 'view_ui'), ret_void])
    # onBackPressed: v0 local, p0 = v1
    back = const4(0, 1) + virt((1, 0), 'act_back') + ret_void
    init = direct((0,), 'act_init') + ret_void
    # name -> (registers, ins, outs, insns, access)
    code = {
        'me_init': (1, 1, 1, init, 0x10001),
        'me_create': (6, 2, 2, create, 0x1),
        'me_focus': (4, 2, 2, focus, 0x1),
        'me_back': (2, 1, 2, back, 0x1),
    }

    # ---- lay out the file
    n_s, n_t, n_p, n_m = len(strings), len(types), len(protos), len(mlist)
    off = 0x70
    string_ids_off = off; off += 4 * n_s
    type_ids_off = off; off += 4 * n_t
    proto_ids_off = off; off += 12 * n_p
    method_ids_off = off; off += 8 * n_m
    class_defs_off = off; off += 32
    data_off = off

    data = bytearray()
    def here(): return data_off + len(data)
    # code items
    code_off = {}
    for k in ('me_init', 'me_create', 'me_focus', 'me_back'):
        while here() % 4: data.append(0)
        regs, ins, outs, insns, _ = code[k]
        assert len(insns) % 2 == 0
        code_off[k] = here()
        data += u16(regs) + u16(ins) + u16(outs) + u16(0) + u32(0) + u32(len(insns) // 2) + insns
    code_items_start = code_off['me_init']
    # type lists for proto parameters
    tl_off = {}
    first_tl = None
    for p in protos:
        if not p[1] or p[1] in tl_off: continue
        while here() % 4: data.append(0)
        if first_tl is None: first_tl = here()
        tl_off[p[1]] = here()
        data += u32(len(p[1])) + b''.join(u16(tidx[t]) for t in p[1])
    n_tl = len(tl_off)
    # string data
    str_data_start = here()
    str_off = []
    for s in strings:
        str_off.append(here())
        data += uleb(len(s.encode('utf-16-le')) // 2) + s.encode('utf-8') + b'\0'
    # class data
    class_data_off = here()
    direct_m = [('me_init',)]
    virt_m = sorted(['me_create', 'me_focus', 'me_back'], key=lambda k: M[k])
    cd = uleb(0) + uleb(0) + uleb(1) + uleb(len(virt_m))
    cd += uleb(M['me_init']) + uleb(code['me_init'][4]) + uleb(code_off['me_init'])
    prev = 0
    for i, k in enumerate(virt_m):
        cd += uleb(M[k] - prev) + uleb(code[k][4]) + uleb(code_off[k]); prev = M[k]
    data += cd
    # map list
    while here() % 4: data.append(0)
    map_off = here()
    items = [(0x0000, 1, 0), (0x0001, n_s, string_ids_off), (0x0002, n_t, type_ids_off),
             (0x0003, n_p, proto_ids_off), (0x0005, n_m, method_ids_off), (0x0006, 1, class_defs_off),
             (0x2001, 4, code_items_start)]
    if n_tl: items.append((0x1001, n_tl, first_tl))
    items += [(0x2002, n_s, str_data_start), (0x2000, 1, class_data_off), (0x1000, 1, map_off)]
    data += u32(len(items)) + b''.join(u16(t) + u16(0) + u32(n) + u32(o) for t, n, o in items)
    while len(data) % 4: data.append(0)

    body = bytearray()
    body += b''.join(u32(o) for o in str_off)
    body += b''.join(u32(sidx[t]) for t in types)
    for r, ps in protos:
        body += u32(sidx[shorty(r, ps)]) + u32(tidx[r]) + u32(tl_off[ps] if ps else 0)
    for c, n, r, ps in mlist:
        body += u16(tidx[c]) + u16(pidx[(r, ps)]) + u32(sidx[n])
    body += u32(tidx[T_THIS]) + u32(0x1) + u32(tidx[T_ACT]) + u32(0) + u32(0xffffffff) + u32(0) + u32(class_data_off) + u32(0)
    assert 0x70 + len(body) == data_off
    file_size = data_off + len(data)
    hdr = bytearray(b'dex\n035\0' + b'\0' * 4 + b'\0' * 20)
    hdr += u32(file_size) + u32(0x70) + u32(0x12345678) + u32(0) + u32(0) + u32(map_off)
    hdr += u32(n_s) + u32(string_ids_off) + u32(n_t) + u32(type_ids_off) + u32(n_p) + u32(proto_ids_off)
    hdr += u32(0) + u32(0) + u32(n_m) + u32(method_ids_off) + u32(1) + u32(class_defs_off)
    hdr += u32(len(data)) + u32(data_off)
    dex = bytearray(hdr + body + data)
    assert len(dex) == file_size
    dex[12:32] = hashlib.sha1(dex[32:]).digest()
    dex[8:12] = u32(zlib.adler32(bytes(dex[12:])) & 0xffffffff)
    return bytes(dex)

# ---------------------------------------------------------------- binary XML (manifest)

ANDROID_NS = 'http://schemas.android.com/apk/res/android'
ATTR_IDS = {
    'theme': 0x01010000, 'label': 0x01010001, 'icon': 0x01010002, 'name': 0x01010003,
    'exported': 0x01010010, 'screenOrientation': 0x0101001e, 'configChanges': 0x0101001f,
    'minSdkVersion': 0x0101020c, 'versionCode': 0x0101021b, 'versionName': 0x0101021c,
    'targetSdkVersion': 0x01010270, 'hardwareAccelerated': 0x010102d3,
}
STR, INT, HEX, BOOL, REF = 'str', 'int', 'hex', 'bool', 'ref'

MANIFEST = ('manifest', [(None, 'package', STR, PKG), ('a', 'versionCode', INT, VERSION_CODE),
                         ('a', 'versionName', STR, VERSION_NAME)], [
    ('uses-sdk', [('a', 'minSdkVersion', INT, MIN_SDK), ('a', 'targetSdkVersion', INT, TARGET_SDK)], []),
    ('uses-permission', [('a', 'name', STR, 'android.permission.INTERNET')], []),
    ('uses-permission', [('a', 'name', STR, 'android.permission.ACCESS_NETWORK_STATE')], []),
    ('application', [('a', 'theme', REF, 0x0103012a),            # Theme.DeviceDefault.NoActionBar.Fullscreen
                     ('a', 'label', STR, 'Rowdy Rows'), ('a', 'icon', REF, 0x7f010000),
                     ('a', 'hardwareAccelerated', BOOL, True)], [
        ('activity', [('a', 'name', STR, ACT), ('a', 'exported', BOOL, True),
                      ('a', 'screenOrientation', INT, 6),          # sensorLandscape
                      ('a', 'configChanges', HEX, 0x1fb0)], [
            ('intent-filter', [], [
                ('action', [('a', 'name', STR, 'android.intent.action.MAIN')], []),
                ('category', [('a', 'name', STR, 'android.intent.category.LAUNCHER')], []),
            ]),
        ]),
    ]),
])

def string_pool(strs):
    offs, blob = [], bytearray()
    for s in strs:
        offs.append(len(blob))
        e = s.encode('utf-16-le')
        blob += u16(len(e) // 2) + e + b'\0\0'
    blob = pad4(bytes(blob))
    start = 0x1c + 4 * len(strs)
    body = b''.join(u32(o) for o in offs) + blob
    return u16(0x0001) + u16(0x1c) + u32(0x1c + len(body)) + u32(len(strs)) + u32(0) + u32(0) + u32(start) + u32(0) + body

def build_manifest():
    attr_names, other = [], []
    def walk(el):
        tag, attrs, kids = el
        other.append(tag)
        for ns, n, t, v in attrs:
            if ns: attr_names.append(n) if n not in attr_names else None
            else: other.append(n)
            if t == STR: other.append(v)
        for k in kids: walk(k)
    walk(MANIFEST)
    attr_names.sort(key=lambda n: ATTR_IDS[n])
    strs = list(attr_names)
    for s in ['android', ANDROID_NS] + other:
        if s not in strs: strs.append(s)
    si = {s: i for i, s in enumerate(strs)}
    NONE = 0xffffffff
    nodes = bytearray()
    def node(typ, ext): return u16(typ) + u16(0x10) + u32(0x10 + len(ext)) + u32(1) + u32(NONE) + ext
    nodes += node(0x0100, u32(si['android']) + u32(si[ANDROID_NS]))
    def emit(el):
        tag, attrs, kids = el
        # attributes with no resource id first, then by resource id
        attrs = sorted(attrs, key=lambda a: ATTR_IDS[a[1]] if a[0] else -1)
        ab = bytearray()
        for ns, n, t, v in attrs:
            nsi = si[ANDROID_NS] if ns else NONE
            if t == STR: raw, dt, d = si[v], 0x03, si[v]
            elif t == INT: raw, dt, d = NONE, 0x10, v
            elif t == HEX: raw, dt, d = NONE, 0x11, v
            elif t == BOOL: raw, dt, d = NONE, 0x12, 0xffffffff if v else 0
            else: raw, dt, d = NONE, 0x01, v
            ab += u32(nsi) + u32(si[n]) + u32(raw) + u16(8) + u8(0) + u8(dt) + u32(d)
        ext = u32(NONE) + u32(si[tag]) + u16(0x14) + u16(0x14) + u16(len(attrs)) + u16(0) + u16(0) + u16(0) + bytes(ab)
        nodes.extend(node(0x0102, ext))
        for k in kids: emit(k)
        nodes.extend(node(0x0103, u32(NONE) + u32(si[tag])))
    emit(MANIFEST)
    nodes += node(0x0101, u32(si['android']) + u32(si[ANDROID_NS]))
    pool = string_pool(strs)
    resmap = u16(0x0180) + u16(8) + u32(8 + 4 * len(attr_names)) + b''.join(u32(ATTR_IDS[n]) for n in attr_names)
    body = pool + resmap + bytes(nodes)
    return u16(0x0003) + u16(8) + u32(8 + len(body)) + body

# ---------------------------------------------------------------- resource table (one icon)

ICON_PATH = 'res/drawable/icon.png'

def build_arsc():
    gpool = string_pool([ICON_PATH])
    tpool = string_pool(['drawable'])
    kpool = string_pool(['icon'])
    spec = u16(0x0202) + u16(0x10) + u32(0x14) + u8(1) + u8(0) + u16(0) + u32(1) + u32(0)
    config = u32(64) + b'\0' * 60
    thead = 0x14 + len(config)
    entry = u16(8) + u16(0) + u32(0) + u16(8) + u8(0) + u8(0x03) + u32(0)
    tchunk_body = u32(0) + entry
    ttype = u16(0x0201) + u16(thead) + u32(thead + len(tchunk_body)) + u8(1) + u8(0) + u16(0) + u32(1) + u32(thead + 4) + config + tchunk_body
    name = PKG.encode('utf-16-le').ljust(256, b'\0')
    phead = 288
    type_strings = phead
    key_strings = phead + len(tpool)
    pbody = tpool + kpool + spec + ttype
    pkg = u16(0x0200) + u16(phead) + u32(phead + len(pbody)) + u32(0x7f) + name + u32(type_strings) + u32(1) + u32(key_strings) + u32(1) + u32(0) + pbody
    body = gpool + pkg
    return u16(0x0002) + u16(0x0c) + u32(0x0c + len(body)) + u32(1) + body

# ---------------------------------------------------------------- zip + v2 signature

def write_zip(files):
    """files: list of (name, bytes, stored). Stored entries are 4-byte aligned, as Android wants."""
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, 'w') as z:
        for name, data, stored in files:
            zi = zipfile.ZipInfo(name, date_time=(2026, 12, 18, 0, 0, 0))
            zi.compress_type = zipfile.ZIP_STORED if stored else zipfile.ZIP_DEFLATED
            zi.create_system = 0
            if stored:
                start = buf.tell() + 30 + len(name.encode())
                pad = -(start + 6) % 4
                zi.extra = u16(0xd935) + u16(2 + pad) + u16(4) + b'\0' * pad
            z.writestr(zi, data)
    return buf.getvalue()

def v2_sign(apk, key, cert_der):
    from cryptography.hazmat.primitives import hashes, serialization
    from cryptography.hazmat.primitives.asymmetric import padding
    eocd = apk.rfind(b'PK\x05\x06')
    assert eocd == len(apk) - 22, 'zip comment not expected'
    cd_size, cd_off = struct.unpack('<II', apk[eocd + 12:eocd + 20])
    s1, s3, s4 = apk[:cd_off], apk[cd_off:eocd], apk[eocd:]
    def chunks(b):
        for i in range(0, len(b), 1 << 20): yield b[i:i + (1 << 20)]
    digs = [hashlib.sha256(b'\xa5' + u32(len(c)) + c).digest() for sec in (s1, s3, s4) for c in chunks(sec)]
    top = hashlib.sha256(b'\x5a' + u32(len(digs)) + b''.join(digs)).digest()
    lp = lambda b: u32(len(b)) + b
    ALG = 0x0103   # RSASSA-PKCS1-v1_5 with SHA2-256
    signed_data = lp(lp(u32(ALG) + lp(top))) + lp(lp(cert_der)) + lp(b'')
    sig = key.sign(signed_data, padding.PKCS1v15(), hashes.SHA256())
    pub = key.public_key().public_bytes(serialization.Encoding.DER, serialization.PublicFormat.SubjectPublicKeyInfo)
    signer = lp(signed_data) + lp(lp(u32(ALG) + lp(sig))) + lp(pub)
    value = lp(lp(signer))
    pair = u64(4 + len(value)) + u32(0x7109871a) + value
    size = len(pair) + 8 + 16
    block = u64(size) + pair + u64(size) + b'APK Sig Block 42'
    new_eocd = s4[:16] + u32(cd_off + len(block)) + s4[20:]
    return s1 + block + s3 + new_eocd

def make_key(key_path, cert_path):
    import datetime
    from cryptography import x509
    from cryptography.x509.oid import NameOID
    from cryptography.hazmat.primitives import hashes, serialization
    from cryptography.hazmat.primitives.asymmetric import rsa
    key = rsa.generate_private_key(public_exponent=65537, key_size=3072)
    name = x509.Name([x509.NameAttribute(NameOID.COMMON_NAME, 'Rowdy Rows')])
    now = datetime.datetime(2026, 12, 1, tzinfo=datetime.timezone.utc)
    cert = (x509.CertificateBuilder().subject_name(name).issuer_name(name).public_key(key.public_key())
            .serial_number(x509.random_serial_number()).not_valid_before(now)
            .not_valid_after(now + datetime.timedelta(days=365 * 40)).sign(key, hashes.SHA256()))
    fd = os.open(key_path, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
    with os.fdopen(fd, 'wb') as f:
        f.write(key.private_bytes(serialization.Encoding.PEM, serialization.PrivateFormat.PKCS8, serialization.NoEncryption()))
    with open(cert_path, 'wb') as f:
        f.write(cert.public_bytes(serialization.Encoding.PEM))

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--key'); ap.add_argument('--cert', required=True)
    ap.add_argument('--make-key'); ap.add_argument('--out', default=os.path.join(ROOT, 'dist', 'rowdy-rows.apk'))
    a = ap.parse_args()
    if a.make_key:
        make_key(a.make_key, a.cert); print('made', a.make_key, a.cert); return
    from cryptography import x509
    from cryptography.hazmat.primitives import serialization
    key = serialization.load_pem_private_key(open(a.key, 'rb').read(), None)
    cert = x509.load_pem_x509_certificate(open(a.cert, 'rb').read())
    from cryptography.hazmat.primitives.serialization import Encoding
    game = open(os.path.join(ROOT, 'dist', 'index.html'), 'rb').read()
    icon = open(os.path.join(ROOT, 'web', 'icon-192.png'), 'rb').read()
    files = [('AndroidManifest.xml', build_manifest(), False),
             ('classes.dex', build_dex(), False),
             ('resources.arsc', build_arsc(), True),
             (ICON_PATH, icon, True),
             ('assets/index.html', game, False)]
    apk = v2_sign(write_zip(files), key, cert.public_bytes(Encoding.DER))
    with open(a.out, 'wb') as f: f.write(apk)
    print(a.out, len(apk), 'bytes')

if __name__ == '__main__':
    main()
