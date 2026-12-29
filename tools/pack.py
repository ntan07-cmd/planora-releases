"""Build Windows installers on Linux or a DMG on macOS. See docs/BUILD.md."""
from pathlib import Path
from subprocess import run
from hashlib import sha256
import shutil,sys,os,json,plistlib
root=Path(__file__).resolve().parents[1]
os.chdir(root)
cache=Path(os.environ.get('PLANORA_CACHE','.cache')).resolve()
cache.mkdir(exist_ok=True)
version=json.loads(Path('package.json').read_text())['version']
dest=root/os.environ.get('PLANORA_OUT','dist')
dest.mkdir(exist_ok=True)
electron='44.13.3'
def cmd(*args,**opts):
    run([str(a) for a in args],check=True,**opts)
def sign(bundle):
    if sys.platform=='darwin':
        cmd('codesign','--force','--deep','--sign','-',bundle)
        cmd('codesign','--verify','--deep','--strict',bundle)
    else:
        cmd('rcodesign','sign',bundle)
def rename(app,product,app_id):
    info=app/'Contents'/'Info.plist'
    props=plistlib.loads(info.read_bytes())
    old=app.stem
    name=old.replace('Electron',product)
    binary=app/'Contents'/'MacOS'/old
    binary.rename(binary.with_name(name))
    props.update(CFBundleName=name,CFBundleDisplayName=name,CFBundleExecutable=name,CFBundleIdentifier=props['CFBundleIdentifier'].replace('com.github.Electron',app_id),CFBundleShortVersionString=version,CFBundleVersion=version)
    for k in list(props):
        if k.endswith('UsageDescription') or k=='ElectronAsarIntegrity':del props[k]
    if old=='Electron':
        props['LSApplicationCategoryType']='public.app-category.productivity'
        props['UTExportedTypeDeclarations']=[{'UTTypeIdentifier':'app.planora.look','UTTypeDescription':'Giao diện Planora','UTTypeConformsTo':['public.data'],'UTTypeTagSpecification':{'public.filename-extension':['planora']}}]
        props['CFBundleDocumentTypes']=[{'CFBundleTypeName':'Giao diện Planora','CFBundleTypeRole':'Viewer','LSHandlerRank':'Owner','CFBundleTypeIconFile':'electron.icns','LSItemContentTypes':['app.planora.look']}]
        props['NSAppTransportSecurity']={'NSAllowsLocalNetworking':True}
    info.write_bytes(plistlib.dumps(props))
    return app.rename(app.with_name(name+'.app'))
def package(arch,digest):
    platform,chip=arch.split('-')
    mac=platform=='darwin'
    meta=json.loads((root/'stage'/platform/'app'/'package.json').read_text())
    channel=os.environ.get('PLANORA_CHANNEL','dev')
    product={'stable':'Planora','beta':'Planora Beta','dev':'Planora Dev'}[channel]
    prefix=product.replace(' ','-')
    if (meta['channel'],meta['productName'],meta['version'],meta['build'],meta['edition'])!=(channel,product,version,int(os.environ.get('PLANORA_BUILD','0')),platform):
        raise RuntimeError('Stage does not match target. Re-run npm test with the selected channel.')
    label=meta['versionLabel']
    src=cache/('electron-v'+electron+'-'+arch+'.zip')
    if not src.exists():
        cmd('curl','-fsSL','--retry','3','-o',src,'https://github.com/electron/electron/releases/download/v'+electron+'/'+src.name)
    if sha256(src.read_bytes()).hexdigest()!=digest:raise RuntimeError('Sai SHA-256 '+str(src))
    target=dest/('runtime-'+arch)
    if target.exists():shutil.rmtree(target)
    cmd('unzip','-q',src,'-d',target)
    if mac:
        orig=target/'Electron.app'
        for sub in (orig/'Contents'/'Frameworks').glob('*.app'):rename(sub,product,meta['appId'])
        app=rename(orig,product,meta['appId'])
        resources=app/'Contents'/'Resources'
        shutil.copy('assets/icon.icns',resources/'electron.icns')
        for f in ['LICENSE','LICENSES.chromium.html']:shutil.copy(target/f,resources/f)
    else:
        cmd('node','tools/brand.mjs',target,product)
        resources=target/'resources'
    (resources/'default_app.asar').unlink()
    folder=resources/'app'
    shutil.copytree(root/'stage'/platform/'app',folder)
    native=folder/'native'
    native.mkdir()
    if mac:
        cmd('zig','cc','-target','aarch64-macos','-O2','-fblocks','native/verify-mac.c','-o',native/'verify')
        cmd('zig','cc','-target','aarch64-macos','-O2','native/update-mac.c','-o',native/'update')
        sign(app)
        if sys.platform=='darwin':
            import tempfile
            out=dest/(prefix+'-Mac-arm64.dmg')
            with tempfile.TemporaryDirectory(dir=dest) as tmp:
                cmd('ditto',app,Path(tmp)/app.name)
                (Path(tmp)/'Applications').symlink_to('/Applications')
                cmd('hdiutil','create','-ov','-format','UDZO','-fs','HFS+','-volname',product,'-srcfolder',tmp,out)
            cmd('hdiutil','verify',out)
            if channel=='stable' and dest==root/'dist':
                cmd('node','tools/mac-update-test.mjs')
        else:
            out=dest/(prefix+'-Mac-arm64.zip')
            out.unlink(missing_ok=True)
            cmd('zip','-qry','-6',out,app.name,cwd=target)
    else:
        triple='aarch64' if chip=='arm64' else 'x86_64'
        cmd('zig','cc','-target',triple+'-windows-gnu','-Os','-s','-Wl,--subsystem,windows','native/verify-win.c','-luser32','-o',native/'verify.exe')
        cmd('zig','cc','-target',triple+'-windows-gnu','-Os','-s','-Wl,--subsystem,windows','native/update-win.c','-lshell32','-lole32','-o',native/'update.exe')
        out=dest/(prefix+'-Windows-'+chip+'.exe')
        cmd('makensis','-INPUTCHARSET','UTF8','-V2','-DPRODUCT='+product,'-DVERSION='+label,'-DARCH='+chip,'-DFILETYPE='+meta['appId']+'.look','-DOUT='+str(out),'-DSRC='+str(target),'tools/setup.nsi')
    (dest/(out.name+'.sha256')).write_text(sha256(out.read_bytes()).hexdigest()+'  '+out.name+'\n')
    print(out, out.stat().st_size)
hashes={'win32-x64':'0f3c0bc3c1b41eece303c88aa87755c7368b3394cba0d643079a45b4d5b23ced','win32-arm64':'48f255a0d40116e9596769e2b109dfcb710e30ff7819febff3182abe410ae333','darwin-arm64':'ec1389a42e478861756d7d5d3ff57c32ae91ba925d364d6e3df1719fdef56ca6'}
for arch in sys.argv[1:] or hashes:package(arch,hashes[arch])
