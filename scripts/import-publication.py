"""One-time public snapshot refresh before cutover. Never requests personal records."""
import argparse
from concurrent.futures import ThreadPoolExecutor
import json
from pathlib import Path
from urllib.parse import urlencode, urlsplit
from urllib.request import urlopen
from discover import FEED

def rows(base, path, param):
    query=''
    result=[]
    seen=set()
    while True:
        with urlopen(base+path+query,timeout=40) as response:
            page=json.load(response)
        result.extend(page['items'])
        cursor=(page.get('cursor') if page.get('more') else None) if param=='after' else page.get('next')
        if not cursor: return result
        if cursor in seen: raise ValueError('公開元のページ送りを確認してください。')
        seen.add(cursor)
        query=('&' if '?' in path else '?')+urlencode({param:cursor})

def combine(local,remote,key):
    current={r[key]:r for r in local}
    if len(current)!=len(local): raise ValueError('既存データに識別子の重複があります。')
    for r in remote:
        name=r[key]
        if name in current and current[name]!=r:
            raise ValueError('同じ識別子の内容が変わっています。両版を照合してください。 '+name)
        current[name]=r
    return list(current.values())

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('source',help='現在公開中の図鑑の https URL')
    url=parser.parse_args().source.rstrip('/')
    parsed=urlsplit(url)
    if parsed.scheme!='https' or not parsed.netloc or parsed.query or parsed.fragment or parsed.username: parser.error('公開元の HTTPS URL を指定してください。')
    specs=[('/api/journal/articles','before'),('/api/quiz/questions','after'),('/api/changes?kind=article','before'),('/api/changes?kind=quiz','before')]
    with ThreadPoolExecutor(4) as pool:
        batches=[pool.submit(rows,url,*spec) for spec in specs]
        a,q,ac,qc=[b.result() for b in batches]
    d=json.loads(FEED.read_text())
    d['articles']=combine(d['articles'],a,'key')
    d['questions']=combine(d['questions'],q,'id')
    for kind,source in [('article',ac),('quiz',qc)]:
        d['changes'][kind]=sorted(combine(d['changes'][kind],source,'cursor'),key=lambda e:e['cursor'],reverse=True)
    temp=FEED.with_suffix('.tmp');temp.write_text(json.dumps(d,ensure_ascii=False,indent=1)+'\n');temp.replace(FEED)
    print('読みものとクイズの公開データを照合しました。')

if __name__=='__main__':main()
