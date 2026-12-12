"""One public page per source. Never write listing data or use credentials."""
import json, re, urllib.request, urllib.robotparser, urllib.parse, urllib.error
from concurrent.futures import ThreadPoolExecutor
from html.parser import HTMLParser
from pathlib import Path

UA = 'RentLens/0.1 (+https://github.com/minglv202-dot/RentLens)'
pages = {
    'KU Leuven':'https://www.kuleuven.be/residenties/apartments/overview',
    'Kotwijs':'https://kotwijs.be/tenant/listing/13884',
    'Zimmo':'https://www.zimmo.be/nl/leuven-3000/te-huur/appartement/',
    'Living Stone via Immoweb':'https://www.immoweb.be/nl/zoekertje/appartement/te-huur/leuven/3000/22023790',
    'Studentcomfort':'https://www.studentcomfort.be/en/aanbod/residentie-regina-mundi-janseniusstraat-38/',
    'Wilgimmo':'https://www.wilgimmo.be/en/residence/de-flint',
    'Immoweb':'https://www.immoweb.be/en/classified/apartment/for-rent/leuven/3000/22053680'
}

class Text(HTMLParser):
    def __init__(self):
        super().__init__()
        self.skip=False
        self.words=[]
        self.links=set()
    def handle_starttag(self,tag,attrs):
        if tag in ('style','script'): self.skip=True
        if tag=='a': self.links.add(dict(attrs).get('href') or '')
    def handle_endtag(self,tag):
        if tag in ('style','script'): self.skip=False
    def handle_data(self,data):
        if not self.skip: self.words.append(data)

def read(url):
    with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':UA}),timeout=12) as res:
        if urllib.parse.urlsplit(res.url).hostname!=urllib.parse.urlsplit(url).hostname:
            raise ValueError('host changed')
        return res.read(3000000).decode('utf8','replace')

def compare(name,s):
    changes=[]
    rows={r['id']:r for file in ('residences.json','inventory.json') for r in json.loads(Path(file).read_text())}
    def record(key,rent,**extras):
        amount=int(re.sub('[.,]','',rent))
        if not 100<=amount<=5000: raise ValueError('unexpected amount')
        values={'rent':amount,**extras}
        if name=='KU Leuven': values['deposit']=amount
        diff={k:v for k,v in values.items() if rows[key].get(k)!=v}
        changes.append(f'{key} {values} '+(f'REVIEW {diff}' if diff else 'MATCH'))
    if name=='KU Leuven':
        markers=['Parijsstraat 72A','Ladeuzeplein 30','Minderbroedersstraat 8A','Hogeschoolplein 3','Andreas Vesaliusstraat 22']
        for index,(start,end) in enumerate(zip(markers,markers[1:])):
            part=s.partition(start)[2].partition(end)[0]
            if not re.search('deposit.{0,12}one month',part,re.I): continue
            advance=re.search(r'advance payment of €\s*(\d+)',part)
            if index<2 and not advance: continue
            extras={'includedAdvance':int(advance[1])} if index<2 else {}
            fields=[{'parijs':'Rent:'},{'ladeuze1':'Apartment 1:', 'ladeuze2':'Apartment 2:', 'ladeuze':'Apartment 3:'},
                    {'minder3':'Apartment 8B:', 'minder0201':'Apartment 8A-0201:', 'minder2':'Apartment 8A-0301:', 'minder1':'Apartment 8A-0401:'},
                    {'hogeschool':'The rent is'}][index]
            for key,anchor in fields.items():
                m=re.search(re.escape(anchor)+r'(?:(?!Apartment )[^€]){0,120}€\s*(\d[\d.,]*)\s*per month',part)
                if m: record(key,m[1],**extras)
    else:
        key,pattern={
          'Wilgimmo':('flint',r'Rent standaard-room:\s*€\s*([0-9]+)\b'),
          'Studentcomfort':('regina',r'€\s*(\d+)\s*/\s*m'),
          'Immoweb':('imm-22053680',r'Rent:\s*€\s*([0-9,]+)\s*\+'),
          'Living Stone via Immoweb':('imm-22023790',r'€\s*([0-9.]+)\s*\(\+\s*€')
        }[name]
        identity={'flint':'flint','regina':'regina mundi'}.get(key,key.split('-')[-1])
        match=re.search(pattern,s,re.I)
        if match and identity in s.lower(): record(key,match[1])
    return changes

def check(name):
    if name=='Zimmo': return name+' | paused after robots HTTP 403'
    if name=='Kotwijs': return name+' | paused after empty HTML shell'
    url=pages[name]
    stage='robots'
    try:
        try:
            rules=urllib.robotparser.RobotFileParser()
            rules.parse(read(urllib.parse.urljoin(url,'/robots.txt')).splitlines())
            if not rules.can_fetch(UA,url): return name+' | robots disallow'
        except urllib.error.HTTPError as e:
            if e.code not in (404,410): raise
        stage='page'
        parser=Text()
        parser.feed(read(url))
        s=' '.join(' '.join(parser.words).split())
        prices=len(re.findall(r'€\s*[0-9]',s))
        result=f'{name} | text={len(s)} prices={prices} links={len(parser.links)}'
        items=compare(name,s)
        return result+' | '+(' ; '.join(items) or 'UNVERIFIED')
    except urllib.error.HTTPError as e: return f'{name} | {stage} HTTP {e.code}'
    except Exception as e: return f'{name} | {stage} {type(e).__name__}'

if __name__=='__main__':
    with ThreadPoolExecutor(1) as pool:
        for line in pool.map(check,pages): print('CHECK',line)
