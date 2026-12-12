"""Daily public-source checks. Only explicit numeric changes can be applied."""
from datetime import datetime, timedelta, timezone
from functools import lru_cache
import time
from zoneinfo import ZoneInfo
import json, re, urllib.request, urllib.robotparser, urllib.parse, urllib.error

from html.parser import HTMLParser
from pathlib import Path

UA = 'RentLens/0.1 (+https://github.com/minglv202-dot/RentLens)'
KU='https://www.kuleuven.be/residenties/apartments/overview'
MARKET='https://www.immoweb.be/en/search/apartment/for-rent/leuven/3000'
FILES=['inventory.json','residences.json']
TODAY=datetime.now(ZoneInfo("Europe/Brussels")).date()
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

def university(s):
    changes={}
    def record(key,rent,**extras):
        amount=int(re.sub('[.,]','',rent))
        if 100<=amount<=5000:
            changes[key]=dict(rent=amount,deposit=amount,**extras)
    if 'Parijsstraat 72A' in s:
        markers=['Parijsstraat 72A','Ladeuzeplein 30','Minderbroedersstraat 8A','Hogeschoolplein 3','Andreas Vesaliusstraat 22']
        for index,(start,end) in enumerate(zip(markers,markers[1:])):
            rest=s.partition(start)[2]
            if end not in rest: continue
            part=rest.partition(end)[0]
            if not re.search('deposit.{0,12}one month',part,re.I): continue
            advance=re.search(r'advance payment of €\s*(\d+)',part)
            if index<2 and (not advance or not 1<=int(advance[1])<=500): continue
            extras={'includedAdvance':int(advance[1])} if index<2 else {}
            fields=[{'parijs':'Rent:'},{'ladeuze1':'Apartment 1:', 'ladeuze2':'Apartment 2:', 'ladeuze':'Apartment 3:'},
                    {'minder3':'Apartment 8B:', 'minder0201':'Apartment 8A-0201:', 'minder2':'Apartment 8A-0301:', 'minder1':'Apartment 8A-0401:'},
                    {'hogeschool':'The rent is'}][index]
            for key,anchor in fields.items():
                m=re.search(re.escape(anchor)+r'(?:(?!Apartment )[^€]){0,120}€\s*(\d[\d.,]*)\s*per month',part)
                if m: record(key,m[1],**extras)
    return changes

@lru_cache(None)
def policy(host):
    rules=urllib.robotparser.RobotFileParser()
    try:
        rules.parse(read('https://'+host+'/robots.txt').splitlines())
    except urllib.error.HTTPError as error:
        if error.code not in (404,410): raise
        rules.parse([])
    return rules

blocked=set()
@lru_cache(None)
def page(url):
    u=urllib.parse.urlsplit(url)
    host=u.netloc
    if u.scheme!='https' or host not in {'www.kuleuven.be','www.studentcomfort.be','www.wilgimmo.be','www.immoweb.be'}:
        return '',set(),'unsupported'
    if host in blocked: return '',set(),'paused'
    try:
        if not policy(host).can_fetch(UA,url): return '',set(),'robots'
        time.sleep(2)
        parser=Text()
        parser.feed(read(url))
        return ' '.join(' '.join(parser.words).split()),parser.links,None
    except urllib.error.HTTPError as e:
        if e.code in (403,429): blocked.add(host)
        return '',set(),'HTTP '+str(e.code)
    except (OSError,ValueError) as e:
        return '',set(),type(e).__name__

def extract(row,s):
    key=row['id']
    if row['url']==KU: return university(s).get(key,{})
    if key.startswith('imm-') and key[4:] in s:
        m=re.search(r'(?:Apartment|Studio|Duplex|Appartement) (?:for rent|te huur)\s*€\s*(\d{1,2}[.,]\d{3}|\d{3,4})(?=\s*(?:\(|/|per ))',s,re.I)
        if not m: return {}
        return {'rent':int(re.sub('[.,]','',m[1]))}
    if key=='flint' and 'flint' in s.lower():
        m=re.search(r'Rent standaard-room:\s*€\s*(\d+)\b',s)
    elif key=='regina' and 'regina mundi' in s.lower():
        m=re.search(r'€\s*(\d+)\s*/\s*m',s)
    else: return {}
    return {'rent':int(m[1])} if m else {}

def apply(row,values,day):
    if not values: return 'manual'
    if any(not isinstance(row.get(k),int) or v<=0 or abs(v-row[k])>row[k]*.15 for k,v in values.items()):
        return 'price-review'
    if row['rent']!=values['rent'] and (row.get('listed') or row.get('deposit') and 'deposit' not in values or row.get('starting') or row.get('flag')):
        return 'linked-cost'
    row.update(values)
    row['rentChecked']=str(day)
    return None

def reports():
    grouped={}
    try:
        data=json.loads(read('https://api.github.com/repos/minglv202-dot/RentLens/issues?state=open&per_page=100'))
        for report in data:
            match=re.fullmatch(r'\[Unavailable\] public:([\w-]+)',report['title'])
            if match and not report.get('pull_request') and report['user']['type']=='User' and datetime.fromisoformat(report['created_at'].replace('Z','+00:00'))>datetime.now(timezone.utc)-timedelta(days=14):
                grouped.setdefault(match[1],set()).add(report['user']['id'])
    except (OSError,ValueError,KeyError,TypeError):
        print('CHECK reports unavailable')
    return {key:len(users) for key,users in grouped.items()}

def discover(links,known):
    for link in sorted(links):
        url=urllib.parse.urljoin(MARKET,link).split('?')[0]
        m=re.fullmatch(r'https://www.immoweb.be/en/classified/(?:apartment|studio|duplex)/for-rent/(?:leuven|heverlee)/(?:3000|3001)/(\d{7,10})',url)
        if not m: continue
        key='imm-'+m[1]
        if key not in known:
            known.add(key)
            yield {'id':key,'url':url,'reason':'new-candidate'}

def save(file,content):
    Path(file).write_text(json.dumps(content,ensure_ascii=False,indent=2)+'\n')

def main():
    data={file:json.loads(Path(file).read_text()) for file in FILES}
    rows=[row for listings in data.values() for row in listings]
    known={r['id'] for r in rows}
    if len(known)!=len(rows): raise ValueError('duplicate ids')
    review=json.loads(Path('reviewed.json').read_text())
    votes=reports()
    queue=[]
    matches=changes=0
    for row in rows:
        key=row['id']
        s,_,failure=page(row['url'])
        values=extract(row,s)
        before={k:row.get(k) for k in values}
        reason=failure or apply(row,values,TODAY)
        if not reason:
            matches+=1
            if values!=before:
                changes+=1
                print('CHECK',key,before,'->',values)
        recent=review.get(key,{})
        if votes.get(key,0)>recent.get('votes',0): reason='reported'
        elif reason in ('price-review','linked-cost','HTTP 404','HTTP 410'): pass
        elif row.get('flag'): reason=row['flag']
        elif row['checked']<=str(TODAY-timedelta(days=14)): reason=reason or 'terms-due'
        elif reason=='unsupported' or not reason: continue
        if recent.get('date','')>str(TODAY-timedelta(days=14)) and reason!='reported': continue
        queue.append(dict(id=key,url=row['url'],reason=reason,votes=votes.get(key,0),checked=row['checked'],observed=values))
    _,links,error=page(MARKET)
    candidates=[c for c in discover(links,known) if c['id'] not in review]
    queue.sort(key=lambda q: (q['reason']!='reported',q['reason'] not in ('price-review','linked-cost','HTTP 404','HTTP 410'),review.get(q['id'],{}).get('date',q['checked']),q['id']))
    work=queue[:10]+candidates[:2]
    work+=queue[10:10+12-len(work)]
    if (not candidates or TODAY.isocalendar().week%2==0) and not any(q['reason']=='reported' for q in work):
        source=['Kotwijs','Zimmo','Living Stone','Studentcomfort'][(TODAY.isocalendar().week//2)%4]
        work=work[:11]+[{'reason':'discovery','source':source,'limit':2}]
    print('CHECK',TODAY,'matched',matches,'changed',changes,'pending',len(queue),'candidates',len(candidates),'market',error or len(links),'batch',len(work))
    if not matches: raise RuntimeError('No verified prices; keeping previous files')
    for file,items in data.items(): save(file,items)
    save('review-queue.json',{'date':str(TODAY),'pending':len(queue),'tasks':work})

if __name__=='__main__': main()
