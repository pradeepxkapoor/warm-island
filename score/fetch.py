# Downloads the ~100 recorded notes the score is played on, from VSCO 2 Community Edition (CC0). About 165 MB.
import json,os,urllib.parse,urllib.request
from concurrent.futures import ThreadPoolExecutor
H=os.path.dirname(os.path.abspath(__file__));D=os.path.join(H,'samples');os.makedirs(D,exist_ok=True)
B='https://raw.githubusercontent.com/sgossner/VSCO-2-CE/master/'
def get(q):
    f=os.path.join(D,q['name']+'.wav')
    if not os.path.exists(f):urllib.request.urlretrieve(B+urllib.parse.quote(q['path']),f+'.part');os.replace(f+'.part',f)
S=json.load(open(os.path.join(H,'samples.json')))
with ThreadPoolExecutor(6) as p:list(p.map(get,S))
print(len(S),'notes ready')
