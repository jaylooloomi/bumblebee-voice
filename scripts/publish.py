"""Stage a static site, or publish the reviewed main revision."""
import argparse
import json
import shutil
import subprocess
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
WEB = ROOT / 'web'
PATHS = json.loads((ROOT / 'scripts/paths.json').read_text())


def stage(out):
    if out.exists() and any(out.iterdir()):
        raise ValueError('Choose an empty staging directory')
    out.mkdir(parents=True, exist_ok=True)
    for old, target in PATHS.items():
        source = (WEB / target).resolve()
        if not source.is_relative_to(WEB) or not source.is_file() or (WEB / target).is_symlink():
            raise ValueError(target)
        for name in {old, target}:
            dest = (out / name).resolve()
            if not dest.is_relative_to(out.resolve()):
                raise ValueError(name)
            dest.parent.mkdir(parents=True, exist_ok=True)
            if dest.exists() and dest.read_bytes() != source.read_bytes():
                raise ValueError('Conflicting routes: '+name)
            shutil.copyfile(source, dest)
    shutil.copyfile(ROOT / '.nojekyll', out / '.nojekyll')


def git(*args, cwd=ROOT):
    return subprocess.check_output(['git', *args], cwd=cwd, text=True).strip()


def publish():
    git('fetch','origin','main','gh-pages:refs/remotes/origin/gh-pages')
    rev = git('rev-parse','origin/main')
    if git('rev-parse','HEAD') != rev or git('status','--porcelain','--untracked-files=no'):
        raise ValueError('Publish from a clean checkout of origin/main')
    with tempfile.TemporaryDirectory() as tmp:
        site = Path(tmp)/'site'
        stage(site)
        from verify import verify
        verify(site)
        tree = Path(tmp)/'pages'
        git('worktree','add','--detach',str(tree),'origin/gh-pages')
        try:
            missing = set(git('ls-files',cwd=tree).splitlines()) - {
                str(p.relative_to(site)) for p in site.rglob('*') if p.is_file()}
            if missing:
                raise ValueError(f'Unmapped public files: {missing}')
            shutil.copytree(site, tree, dirs_exist_ok=True)
            git('add','.',cwd=tree)
            if not git('status','--porcelain',cwd=tree):
                return
            git('diff','--cached','--check',cwd=tree)
            git('commit','-m','Publish Bumblebee Voice '+rev[:12],cwd=tree)
            git('push','origin','HEAD:gh-pages',cwd=tree)
        finally:
            git('worktree','remove','--force',str(tree))


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    action = parser.add_mutually_exclusive_group(required=True)
    action.add_argument('--stage',type=Path)
    action.add_argument('--publish',action='store_true')
    args = parser.parse_args()
    if args.publish:
        publish()
    else:
        stage(args.stage)
