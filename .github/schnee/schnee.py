#!/usr/bin/env python3
# Schneelage je Skigebiet und Meereshoehe aus frei nutzbaren Messstationen. Aufruf: schnee.py <Zieldatei>
# Quellen (einmal am Tag abgefragt): GeoSphere Austria (CC BY 4.0), MeteoSchweiz (CC BY 4.0), WSL-Institut fuer Schnee- und Lawinenforschung SLF (CC BY 4.0),
# Autonome Provinz Bozen (CC0). Nur Python-Standardbibliothek.
# Verfahren: nahe Stationen in aehnlicher Hoehe zaehlen am meisten; geprueft mit gesch.py (Station weglassen, aus den anderen berechnen).
import csv,datetime as D,io,json,math,os,re,sys,time,unicodedata,urllib.request
from concurrent.futures import ThreadPoolExecutor
AG={'User-Agent':'Skikarte-Datenpflege/1.0'}
HOEHEN=list(range(400,3401,200));R,Z,ST=15.,150.,.5
def hol(u,t=60,n=3):
    for v in range(n):
        try:return urllib.request.urlopen(urllib.request.Request(u,headers=AG),timeout=t).read()
        except Exception as e:
            if v==n-1 or getattr(e,'code',0) in(403,404):raise
            time.sleep(3*(v+1))
def oesterreich(tag):
    G='https://dataset.api.hub.geosphere.at/v1/station/historical/klima-v2-1d';S={int(s['id']):s for s in json.loads(hol(G+'/metadata'))['stations'] if s.get('is_active')};E=[]
    for f in json.loads(hol(G+'?parameters=sh,sh_manu&start=%s&end=%s&station_ids=%s'%(tag,tag,','.join(map(str,S)))))['features']:
        p=f['properties']['parameters'];s=S[int(f['properties']['station'])]
        for k in('sh_manu','sh'):
            v=(p.get(k)or{}).get('data')or[None]
            if v[-1] is not None:E.append((s['name'],s['lat'],s['lon'],s['altitude'],v[-1]));break
    return E
def slf(tag):
    B='https://measurement-api.slf.ch/public/api/';E=[]
    for netz,u in(('study-plot','study-plot/measurements'),('imis','imis/daily-snow')):
        S={s['code']:s for s in json.loads(hol(B+netz+'/stations')) if s.get('type','SNOW_FLAT')=='SNOW_FLAT'};L={}
        for m in json.loads(hol(B+u)):
            k=m['station_code']
            if k in S and m.get('HS') is not None and m['measure_date'][:10]>=tag and(k not in L or m['measure_date']>L[k]['measure_date']):L[k]=m
        E+=[(S[k]['label'],S[k]['lat'],S[k]['lon'],S[k]['elevation'],m['HS']) for k,m in L.items()]
    return E
def meteoschweiz(tag):
    t='.'.join(reversed(tag.split('-')));A=[]
    for netz,sp in(('smn','htoautd0'),('nime','hto000d0')):
        B='https://data.geo.admin.ch/ch.meteoschweiz.ogd-'+netz;T=lambda n:list(csv.DictReader(io.StringIO(hol('%s/ogd-%s_meta_%s.csv'%(B,netz,n)).decode('latin1')),delimiter=';'))
        da={i['station_abbr'] for i in T('datainventory') if i['parameter_shortname']==sp and not(i.get('data_till')or'').strip()};A+=[(B,netz,sp,s) for s in T('stations') if s['station_abbr'] in da]
    def eins(a):
        B,netz,sp,s=a;k=s['station_abbr'].lower()
        try:
            for z in csv.DictReader(io.StringIO(hol('%s/%s/ogd-%s_%s_d_recent.csv'%(B,k,netz,k),30,2).decode('latin1')),delimiter=';'):
                if z['reference_timestamp'].startswith(t) and(z.get(sp)or'').strip():return(s['station_name'],float(s['station_coordinates_wgs84_lat']),float(s['station_coordinates_wgs84_lon']),float(s['station_height_masl']),float(z[sp]))
        except Exception:return None
    with ThreadPoolExecutor(4) as p:return[r for r in p.map(eins,A) if r]
def suedtirol(tag):
    U='https://geoservices.buergernetz.bz.it/services/meteo/v1/';S={f['properties']['SCODE']:f['properties'] for f in json.loads(hol(U+'stations'))['features']}
    return[(S[m['SCODE']]['NAME_D'],S[m['SCODE']]['LAT'],S[m['SCODE']]['LONG'],S[m['SCODE']]['ALT'],m['VALUE']) for m in json.loads(hol(U+'sensors')) if m['TYPE']=='HS' and m['SCODE'] in S and m.get('VALUE') is not None and str(m.get('DATE'))[:10]>=tag]
def gebiete():
    L=[z.split('|') for z in open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../huetten/gebiete.txt'),encoding='utf8').read().strip().split('\n')]
    if not any(z[0].startswith('Steinplatte') for z in L):L.insert(0,['Steinplatte-Winklmoosalm','','47.575,12.535,47.672,12.625'])
    E={}
    L=[z for z in L if z[3:]!=['NO']]# Norwegen: keine Messstationen, dort keine Schneelage
    for z in L:a,b,c,d=map(float,z[2].split(','));E[re.sub('[^a-z0-9]+','',unicodedata.normalize('NFD',z[0]).lower())]=((a+c)/2,(b+d)/2)
    return E
def schaetze(M,la,lo,h,ohne=None):
    """Schneehoehe in cm an einem Ort; M: (Name, Breite, Laenge, Hoehe, cm)"""
    sw=sx=sy=0;W=[]
    for i,(n,a,b,z,cm) in enumerate(M):
        d=math.hypot((a-la)*111.2,(b-lo)*75.8);x=z-h
        if ohne and d<1.5 and abs(x)<60:continue
        w=math.exp(-(d/R)**2/2-(x/Z)**2/2)+1e-9*math.exp(-d/60-abs(x)/400);y=math.sqrt(max(0,cm));W.append((w,x,y));sw+=w;sx+=w*x;sy+=w*y
    if not sw:return None
    mx=sx/sw;my=sy/sw;k=ST*150**2;return max(0,my-(sum(w*(x-mx)*(y-my) for w,x,y in W)/sw+k*.004)/(sum(w*(x-mx)**2 for w,x,y in W)/sw+k)*mx)**2
def profil(M,la,lo):
    """je Hoehenstufe; nach oben hin nie weniger Schnee (Messluecken und verwehte Stationen)"""
    P=[];m=0
    for h in HOEHEN:m=max(m,schaetze(M,la,lo,h));P.append(m)
    return P
def main(ziel):
    tag=(D.datetime.now(D.timezone.utc).date()-D.timedelta(1)).isoformat();M=[];Q={}
    for f in(oesterreich,slf,meteoschweiz,suedtirol):
        try:E=[(n,float(a),float(b),float(z),float(v)) for n,a,b,z,v in f(tag) if z is not None and -20<=v<1000]
        except Exception as e:print(f.__name__,'fehlt:',repr(e)[:200]);E=[]
        Q[f.__name__]=len(E);M+=E
    print(tag,Q)
    # Lieber den alten Stand behalten als mit zu wenigen Messungen rechnen
    if Q['oesterreich']<150 or Q['slf']<100 or Q['meteoschweiz']<100 or Q['suedtirol']<8:sys.exit('Zu wenige Messungen, der letzte Stand bleibt')
    g=n=0
    for x in M:
        if 600<x[3]<2300:n+=1;g+=(schaetze(M,*x[1:4],ohne=True)>=3)==(x[4]>=3)
    print('Gegenprobe: weiss/gruen an %d von %d Stationen gleich (%.0f%%)'%(g,n,100*g/n))
    if g/n<.75:sys.exit('Gegenprobe schlecht, der letzte Stand bleibt')
    json.dump({'tag':tag,'stationen':len(M),'gleich':round(100*g/n),'h':HOEHEN,'g':{k:[round(v) for v in profil(M,*o)] for k,o in gebiete().items()}},open(ziel,'w'),separators=(',',':'))
if __name__=='__main__':main(sys.argv[1])
