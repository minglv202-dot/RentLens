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
    'Living Stone':'https://living-stone.be/en/apartment/for-rent/leuven-3012/sint-agathaplein-1-0001-rshaj',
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

def check(name):
    if name=='Zimmo': return name+' | paused after robots HTTP 403'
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
        if name=='KU Leuven':
            block=s.partition('Parijsstraat 72A')[2].partition('Ladeuzeplein 30')[0]
            rent=re.search(r'Rent: €\s*([0-9,]+)',block)
            advance=re.search(r'advance payment of €\s*(\d+)',block)
            if rent and advance and 'Deposit: one month' in block:
                cost=int(rent[1].replace(',',''))
                old=next(r for r in json.loads(Path('residences.json').read_text()) if r['id']=='parijs')
                diff={k:v for k,v in dict(rent=cost,deposit=cost,includedAdvance=int(advance[1])).items() if old.get(k)!=v}
                result+=f' | rent={cost} advance={advance[1]} deposit={cost} changes={diff}'
            for marker in ('Ladeuzeplein 30','Minderbroedersstraat 8A','Hogeschoolplein 3'):
                part=s.partition(marker)[2][:950]
                result+=' | '+marker+' '+str(re.findall(r'[^€]{0,40}€[ 0-9.,]+',part))
        if name=='Wilgimmo':
            result+=' | '+str(re.findall(r'[^€]{0,38}€[ 0-9.,]+.{0,25}',s)[:6])
        if name=='Zimmo':
            result+=' | listing links='+str(sum(bool(re.search('/appartement/[A-Z0-9]{5}/?$',x)) for x in parser.links))
        return result
    except urllib.error.HTTPError as e: return f'{name} | {stage} HTTP {e.code}'
    except Exception as e: return f'{name} | {stage} {type(e).__name__}'

if __name__=='__main__':
    with ThreadPoolExecutor(5) as pool:
        for line in pool.map(check,pages): print('CHECK',line)
