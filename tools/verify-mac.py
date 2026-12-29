"""Check the ad hoc signature of a packaged Mac app without a Mac.

Usage: python3 -I tools/verify-mac.py "path/Planora Dev.app"
"""
import struct,hashlib,plistlib,sys,os
from pathlib import Path
app=Path(sys.argv[1]);bad=[];n=0
def fail(*a):bad.append(a);print('FAIL',*a)
def macho(p):
    with open(p,'rb') as f:return f.read(4)==b'\xcf\xfa\xed\xfe'
def check(p,info=None,res=None):
    b=p.read_bytes();cpu,ft,nc=struct.unpack_from('<I4xII',b,4);off=32;sig=None
    if cpu!=0x0100000c:fail('cpu',p)
    for _ in range(nc):
        c,s=struct.unpack_from('<II',b,off)
        if c==0x1d:sig=struct.unpack_from('<II',b,off+8)
        off+=s
    if not sig:return fail('unsigned',p)
    o,sz=sig
    if o+sz!=len(b):fail('signature not at end',p)
    m,l,cnt=struct.unpack_from('>III',b,o);blobs={}
    for i in range(cnt):
        t,x=struct.unpack_from('>II',b,o+12+8*i);L=struct.unpack_from('>I',b,o+x+4)[0];blobs[t]=b[o+x:o+x+L]
    d=blobs[0];_,L,ver,flags,ho,io,ns,nco,lim,hs,ht,_,ps=struct.unpack_from('>IIIIIIIIIBBBB',d,0)
    H={1:hashlib.sha1,2:hashlib.sha256}[ht];ident=d[io:d.index(b'\0',io)].decode();P=1<<ps
    if lim!=o:fail('code limit',p,lim,o)
    for i in range(nco):
        if H(b[i*P:min((i+1)*P,lim)]).digest()!=d[ho+i*hs:ho+(i+1)*hs]:fail('page hash',p,i);break
    slot=lambda i:d[ho-i*hs:ho-(i-1)*hs] if i<=ns else None
    if info and slot(1)!=H(info.read_bytes()).digest():fail('Info.plist slot',p)
    if res and slot(3)!=H(res.read_bytes()).digest():fail('CodeResources slot',p)
    for i,t in ((5,5),(7,7)):
        if t in blobs and slot(i)!=H(blobs[t]).digest():fail('entitlement slot',p,i)
    return ident,hex(flags),hashlib.sha256(d).digest()[:20],{t:v[8:] for t,v in blobs.items() if t==5}
def bundle(root,base,exe,info):
    res=base/'_CodeSignature/CodeResources';r=check(exe,info,res);seal=plistlib.loads(res.read_bytes());f2=seal['files2'];seen=0
    for k,v in f2.items():
        p=base/k
        if 'cdhash' in v:
            if p.is_dir():
                e=p/'Contents/MacOS'/plistlib.loads((p/'Contents/Info.plist').read_bytes())['CFBundleExecutable'] if p.suffix=='.app' else p/'Versions/Current'/p.stem
            else:e=p
            if check(e)[2]!=v['cdhash']:fail('nested cdhash',p)
        elif 'symlink' in v:
            if os.readlink(p)!=v['symlink']:fail('symlink',p)
        elif hashlib.sha256(p.read_bytes()).digest()!=v['hash2']:fail('resource',p)
        seen+=1
    nested=[k for k,v in f2.items() if 'cdhash' in v];have=0
    for p in base.rglob('*'):
        if p.is_dir() and not p.is_symlink():continue
        k=str(p.relative_to(base))
        if k in f2 or p==exe or p==info or k.startswith('_CodeSignature') or any(k.startswith(x+'/') for x in nested):continue
        if k in('PkgInfo','version.plist') or k.endswith('.DS_Store'):continue
        fail('unsealed',root.name,k)
    print('ok ' ,root.name,r[0],r[1],'sealed',seen,'nested',len(nested))
    if r[3]:print('    entitlements',list(plistlib.loads(r[3][5])))
def app_(a):
    i=a/'Contents/Info.plist';bundle(a,a/'Contents',a/'Contents/MacOS'/plistlib.loads(i.read_bytes())['CFBundleExecutable'],i)
app_(app)
for x in sorted((app/'Contents/Frameworks').iterdir()):
    if x.suffix=='.app':app_(x)
    elif x.suffix=='.framework':
        v=x/'Versions/A';bundle(x,v,v/x.stem,v/'Resources/Info.plist')
        if not (x/x.stem).is_symlink():fail('framework link',x)
for p in app.rglob('*'):
    if p.is_file() and not p.is_symlink() and macho(p):
        n+=1;check(p)
        if not p.stat().st_mode&0o111 and p.suffix!='.dylib':fail('not executable',p)
print('Mach-O checked',n,'failures',len(bad));sys.exit(bool(bad))
