"""Find source text for the next atlas update. Only public, read-only endpoints."""
from collections import defaultdict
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
from urllib.parse import quote, urlencode, urlsplit, urlunsplit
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

def papers(start, end, search='armadillo'):
    params={'query.title':search,'filter':f'from-pub-date:{start},until-pub-date:{end},has-abstract:true,type:journal-article',
            'rows':50,'sort':'published','order':'desc'}
    rows=json.loads(fetch('https://api.crossref.org/works?'+urlencode(params)))['message']['items']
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

def columns(name, url, page=1):
    if page>1: url += ('&' if '?' in url else '?')+'paged='+str(page)
    root=ElementTree.fromstring(fetch(url))
    if root.tag!='rss': raise ValueError('RSS unavailable')
    rows=[]
    for item in root.findall('./channel/item'):
        date_text=item.findtext('pubDate') or ''
        try: published=parsedate_to_datetime(date_text).date().isoformat()
        except (TypeError, ValueError): continue
        raw=item.findtext('{http://purl.org/rss/1.0/modules/content/}encoded') or item.findtext('description')
        rows.append(new_source(clean(item.findtext('title')),clean(raw),item.findtext('link','').strip(),published,name,'column'))
    return [r for r in rows if r]

def known(feed):
    raw=(ROOT/'docs/data.js').read_text().split('=',1)[1].strip().rstrip(';')
    base=json.loads(raw)
    urls=set()
    for item in [*base['articles'],*feed['articles']]:
        urls.update(identity(link) for label,link in item.get('sources',[]))
        if item.get('doi'): urls.add(identity('https://doi.org/'+item['doi']))
    return urls

def collect(today, feed, state):
    year=state.get('nextYear',FIRST_YEAR)
    page=state.get('columnPage',2)
    taxa=['Dasypus','Priodontes','Tolypeutes','Cabassous','Chaetophractus','Euphractus','Zaedyus','Chlamyphorus','Calyptophractus','Dasyphractus','Cingulata']
    taxon=taxa[today.toordinal()%len(taxa)]
    feeds={'recent-papers':lambda:papers(today-timedelta(days=120),today),
           'archive-papers':lambda:papers(f'{year}-01-01',f'{year}-12-31')}
    feeds['taxon-papers']=lambda:papers(today-timedelta(days=120),today,taxon)
    for key,(label,url) in COLUMNS.items():
        feeds[key]=lambda label=label,url=url:columns(label,url)
    older=['tennoji','icas','mongabay-es','mongabay-br']
    source=older[state.get('columnTurn',0)%len(older)]
    label,url=COLUMNS[source]
    feeds['archive-column']=lambda:columns(label,url,page)
    excludes=known(feed)
    groups=defaultdict(list)
    available=set()
    with ThreadPoolExecutor(5) as pool:
        jobs={k:pool.submit(f) for k,f in feeds.items()}
        for k,job in jobs.items():
            try: rows=job.result()
            except Exception as exc:
                print(f'{k}: {exc}', file=sys.stderr)
                continue
            available.add(k)
            for row in rows:
                key=identity(row['url'])
                if key in excludes or row['published']>today.isoformat(): continue
                excludes.add(key)
                groups[k].append(row)
    if not available: raise RuntimeError('取得元に接続できませんでした。')
    # Interleave publishers, publications and older work. Revisit deferred items after other candidates.
    queue=[]
    names=list(groups)
    while any(groups.values()):
        for k in names:
            if groups[k]: queue.append(groups[k].pop(0))
    attempts=state.get('attempts',{})
    queue.sort(key=lambda s:attempts.get(fingerprint(s),''))
    return queue,available

def fingerprint(source):
    return hashlib.sha256(identity(source['url']).encode()).hexdigest()[:32]

if __name__=='__main__':
    feed=json.loads(FEED.read_text())
    state=json.loads(STATE.read_text()) if STATE.exists() else {}
    rows,status=collect(date.today(),feed,state)
    print(len(rows),'candidates from',sorted(status))
    for row in rows[:8]: print(row['kind'],row['published'],row['title'])
