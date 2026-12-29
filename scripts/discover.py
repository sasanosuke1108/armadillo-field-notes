"""Find source text for the next atlas update. Only public, read-only endpoints."""
from concurrent.futures import ThreadPoolExecutor
from datetime import date, timedelta
from email.utils import parsedate_to_datetime
from html import unescape
from html.parser import HTMLParser
import hashlib
import json
from pathlib import Path
import re
import sys
import time
from threading import Lock
from urllib.parse import quote, urlencode, urlsplit, urlunsplit
from urllib.error import HTTPError
from urllib.request import Request, urlopen
from xml.etree import ElementTree

ROOT = Path(__file__).resolve().parents[1]
FEED = ROOT / "docs/content/feed.json"
STATE = ROOT / "scripts/source-state.json"
FIRST_YEAR = 1940
TERMS = re.compile(r"armadill[oa]s?|armadilh[oa]|\btatus?\b|tatou[s]?\b|quirquincho|アルマジロ|Priodontes|Dasypus|Tolypeutes|Euphractus|Cabassous|Chaetophractus|Dasyphractus|Chlamyphorus|Calyptophractus|Zaedyus|Cingulata", re.I)
EXCLUDE = re.compile(r"armadillo repeat|armadillo domain|armadillo protein|armadillo family|catenin|leprosy|leprae|pathogen|coronavirus|viral infection|inoculat|leishmania|trypanosoma|armadillidium|armadillo lizard|railway|software|optimi[sz]ation|deep learning|wireless sensor|metaheuristic|armadillo officinalis|armadillo de los infante|zerocalcare|optimizasyon|metaheur[ií]stic|armadillo motif|armadillo shell structure|armadillo bug|armadillo girdled lizard", re.I)
COLUMNS = {
    'tennoji': ('天王寺動物園', 'https://www.tennojizoo.jp/feed/?s='+quote('アルマジロ')),
    'icas': ('野生動物保全研究所（ブラジル）', 'https://www.icasconservation.org.br/?s=tatu&feed=rss2'),
    'san-diego': ('サンディエゴ動物園野生生物同盟', 'https://sandiegozoowildlifealliance.org/rss.xml'),
    'mongabay-es': ('Mongabay（スペイン語版）', 'https://es.mongabay.com/?s=armadillo&feed=rss2'),
    'mongabay-br': ('Mongabay（ブラジル版）', 'https://brasil.mongabay.com/?s=tatu&feed=rss2'),
}

class PlainText(HTMLParser):
    def __init__(self):
        super().__init__()
        self.chunks = []
    def handle_data(self, text):
        self.chunks.append(text)
    def handle_endtag(self, tag):
        if tag in ('p','div','li','br','jats:p'): self.chunks.append(' ')

def clean(value):
    p = PlainText()
    p.feed(unescape(value or ''))
    return re.sub(r'\s+', ' ', ''.join(p.chunks)).strip()

def fetch(url):
    request = Request(url, headers={'User-Agent':'ArmadilloFieldNotes/1.0', 'Accept':'*/*'})
    with urlopen(request, timeout=35) as response:
        raw = response.read(12_000_001)
        if len(raw) > 12_000_000: raise ValueError('feed too large')
        return raw

def identity(url):
    parsed = urlsplit(url.strip())
    return urlunsplit(('https',parsed.netloc.lower().removeprefix('www.'),parsed.path.rstrip('/'),parsed.query,'')).lower()

def new_source(title, text, url, published, label, kind, doi=''):
    if not title or len(text)<130 or not published or not url.startswith('https://'): return None
    if not TERMS.search(title) or EXCLUDE.search(title+' '+text): return None
    biology=r'xenarthr|cingulat|dasypod|chlamyphor|Dasypus|Priodontes|Chaetophractus|Dasyphractus|Cabassous|Tolypeutes|Calyptophractus|Chlamyphorus|Euphractus|Zaedyus|mammal|mam[ií]fer|burrow|wildlife|vertebrate|camera trap|zool[oó]g|habitat|fauna|esp[eé]cie|tatu-canastra|tatu-bola|animai|生態|野生|飼育|動物園'
    if not re.search(biology,title+' '+text,re.I): return None
    return {'title':title,'body':text[:5400], 'url':url,'published':published,
            'publisher':label,'kind':kind,'doi':doi.lower()}

crossref_lock=Lock()

def crossref_page(params):
    url='https://api.crossref.org/works?'+urlencode(params)
    with crossref_lock:
        for attempt in range(3):
            time.sleep(1)
            try: return json.loads(fetch(url))['message']
            except HTTPError as exc:
                if exc.code not in (429,503) or attempt==2: raise
                delay=exc.headers.get('Retry-After','')
                if delay and not delay.isdigit(): raise
                wait=int(delay) if delay else 5*(attempt+1)
                if wait>60: raise
                time.sleep(wait)

def papers(start, end, search='armadillo'):
    params={'query.title':search,'filter':f'from-pub-date:{start},until-pub-date:{end},has-abstract:true,type:journal-article',
            'rows':50}
    params['cursor']='*'
    rows=[]
    while True:
        page=crossref_page(params)
        items=page['items']
        rows.extend(items)
        if len(items)<params['rows']: break
        cursor=page.get('next-cursor')
        if not cursor: raise ValueError('Crossrefの次ページ情報がありません。')
        if len(rows)>50000: raise ValueError('検索範囲が広すぎます。')
        params['cursor']=cursor
    result=[]
    for row in rows:
        if 'retraction' in row.get('subtype','') or row.get('update-to'): continue
        parts=row.get('published',{}).get('date-parts',[[]])[0]
        if not parts: continue
        published='-'.join([str(parts[0])]+[str(n).zfill(2) for n in parts[1:]])
        doi=row['DOI']
        result.append(new_source(clean((row.get('title') or [''])[0]),clean(row.get('abstract','')),
            'https://doi.org/'+doi,published,(row.get('container-title') or ['Crossref'])[0],'paper',doi))
    return [r for r in result if r]

def column_page(name, url, page):
    if page>1: url += ('&' if '?' in url else '?')+'paged='+str(page)
    try:
        root=ElementTree.fromstring(fetch(url))
    except HTTPError as exc:
        if exc.code==404 and page>1: return [],[]
        raise
    if root.tag!='rss': raise ValueError('RSS unavailable')
    rows=[]
    dates=[]
    for item in root.findall('./channel/item'):
        date_text=item.findtext('pubDate') or ''
        try: published=parsedate_to_datetime(date_text).date().isoformat()
        except (TypeError,ValueError): continue
        dates.append(published)
        raw=item.findtext('{http://purl.org/rss/1.0/modules/content/}encoded') or item.findtext('description')
        row=new_source(clean(item.findtext('title')),clean(raw),item.findtext('link','').strip(),published,name,'column')
        if row: rows.append(row)
    return rows,dates

def recent_columns(key, start, end):
    name,url=COLUMNS[key]
    rows=[]
    previous=None
    for page in range(1,101):
        batch,dates=column_page(name,url,page)
        if not dates or dates==previous: break
        rows.extend(r for r in batch if start<=r['published']<=end)
        if min(dates)<start or key=='san-diego': break
        previous=dates
    else: raise ValueError('配信元のページ上限に達しました。')
    return rows

def known(feed):
    raw=(ROOT/'docs/data.js').read_text().split('=',1)[1].strip().rstrip(';')
    base=json.loads(raw)
    urls=set()
    for item in [*base['articles'],*feed['articles']]:
        urls.update(identity(link) for label,link in item.get('sources',[]))
        if item.get('doi'): urls.add(identity('https://doi.org/'+item['doi']))
    return urls

TAXA=('armadillo','Dasypus','Priodontes','Tolypeutes','Cabassous','Chaetophractus',
      'Euphractus','Zaedyus','Chlamyphorus','Calyptophractus','Dasyphractus','Cingulata')
ARCHIVE_COLUMNS=('tennoji','icas','mongabay-es','mongabay-br')

def previous_month(today):
    end=today.replace(day=1)-timedelta(days=1)
    return end.replace(day=1),end

def collect(today, feed, state):
    start,end=previous_month(today)
    following=(end+timedelta(days=1)).isoformat()
    first=state.get('monthlyStart',start.isoformat())
    cursors=state.get('monthlySources',{})
    sources={}
    for taxon in TAXA:
        key='paper-'+taxon
        lower=cursors.get(key,first)
        if lower<following:
            sources[key]=lambda lower=lower,taxon=taxon: papers(lower,end.isoformat(),taxon)
    for key in COLUMNS:
        lower=cursors.get(key,first)
        if lower<following:
            sources[key]=lambda key=key,lower=lower: recent_columns(key,lower,end.isoformat())
    year=state.get('nextYear',FIRST_YEAR)
    which=ARCHIVE_COLUMNS[state.get('columnTurn',0)%len(ARCHIVE_COLUMNS)]
    page=state.get('columnPage',2)
    if state.get('archiveDone',{}).get('papers')!=end.isoformat():
        sources['archive-papers']=lambda: papers(f'{year}-01-01',f'{year}-12-31')
    if state.get('archiveDone',{}).get('column')!=end.isoformat():
        sources['archive-column']=lambda: column_page(*COLUMNS[which],page)[0]
    published=known(feed)
    results={}
    with ThreadPoolExecutor(3) as pool:
        futures={k:pool.submit(fn) for k,fn in sources.items()}
        for k,future in futures.items():
            try: batch=future.result()
            except Exception as exc:
                print(f'取得保留 {k}: {exc}',file=sys.stderr)
                continue
            results[k]={}
            for r in batch:
                key=fingerprint(r)
                if identity(r['url']) in published: continue
                if k.startswith('archive-'):
                    if r['published']>end.isoformat(): continue
                else:
                    # A record with only a year cannot be assigned to a particular month.
                    if len(r['published'])<7 or not cursors.get(k,first)[:7]<=r['published'][:7]<=end.isoformat()[:7]: continue
                results[k][key]=r
    if sources and not results: raise RuntimeError('すべての取得元への接続に失敗しました。')
    return results

def fingerprint(source):
    return hashlib.sha256(identity(source['url']).encode()).hexdigest()[:32]

if __name__=='__main__':
    feed=json.loads(FEED.read_text())
    state=json.loads(STATE.read_text()) if STATE.exists() else {}
    results=collect(date.today(),feed,state)
    print({source:len(rows) for source,rows in results.items()})
