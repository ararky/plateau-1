import sys,math,os,urllib.request,concurrent.futures as cf
D=sys.argv[1]
def rng(z,bb):
    f=lambda lo,la:((lo+180)/360*2**z,(1-math.asinh(math.tan(math.radians(la)))/math.pi)/2*2**z)
    x0,y0=f(bb[0],bb[3]);x1,y1=f(bb[2],bb[1]);return [(z,x,y) for x in range(int(x0),int(x1)+1) for y in range(int(y0),int(y1)+1)]
J=[('seamlessphoto','jpg',t) for t in rng(18,(139.7845,35.6715,139.8135,35.7045))+rng(17,(139.757,35.6695,139.7845,35.6925))+rng(15,(139.70,35.58,139.89,35.76))]
J+=[('dem5a_png','png',t) for t in rng(15,(139.70,35.58,139.89,35.76))]
J+=[('std','png',t) for t in rng(16,(139.79,35.678,139.805,35.698))]
def g(j):
    l,e,(z,x,y)=j;p=f'{D}/gsi/{l}/{z}/{x}_{y}.{e}'
    if os.path.exists(p):return
    os.makedirs(os.path.dirname(p),exist_ok=True)
    try: open(p,'wb').write(urllib.request.urlopen(f'https://cyberjapandata.gsi.go.jp/xyz/{l}/{z}/{x}/{y}.{e}',timeout=30).read())
    except Exception as ex: print(j,ex)
with cf.ThreadPoolExecutor(8) as ex: list(ex.map(g,J))
print(len(J))
