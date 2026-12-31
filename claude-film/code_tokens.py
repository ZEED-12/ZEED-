"""The code on screen is this film's own source: tokens shared by the flat page (2D) and the city (3D)"""
import re,os,numpy as np
HERE=os.path.dirname(os.path.abspath(__file__)); KW=set('def return for in if else import from class while lambda with as and or not None True False'.split())
def tokens(nl=64,cols=74):
    src=[]
    for f in('m.py','engine.py','g2.py'):
        for l in open(os.path.join(HERE,f)).read().split('\n'):
            for q in l.split('; '):
                q=q.rstrip().replace('"""','')
                if 14<len(q)<cols and q.isascii(): src.append(q)
    L=src[6:6+nl]; T=[]
    for y,l in enumerate(L):
        for m in re.finditer(r'#.*|\'[^\']*\'|[A-Za-z_][\w\.]*|\d[\d\.]*|[^\s\w]+',l):
            w=m.group(); k=0 if w in KW else 1 if w[0]=="'" else 2 if w[0].isdigit() else 5 if w[0]=='#' else 3 if m.end()<len(l) and l[m.end()]=='(' else 4 if w[0].isalpha() or w[0]=='_' else 6
            T.append((m.start(),y,len(w),k,w))
    return T
CW=.5; LH=1.   # world units per column / line
