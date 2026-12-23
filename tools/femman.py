# Ritar om 5, 2, B och Z i PixelifySans (originalets 5 och 2 går inte att skilja från S och 8, B ser ut som G). Utgår från originalet i git (19d40a5): python tools/femman.py
from fontTools.ttLib import TTFont
from fontTools.ttLib.tables.TupleVariation import TupleVariation
from fontTools.ttLib.tables._g_l_y_f import GlyphCoordinates
from fontTools.varLib.iup import iup_delta
from array import array
F='fonts/PixelifySans.ttf'; t=TTFont(F); gl=t['glyf']; S=gl['S']; g=gl['five']
# (x hämtas ur S-punkt, y ur S-punkt), så att fetstilens förskjutningar följer med
M=[(i,i) for i in range(8)]+[(10,8),(10,13),(16,14),(16,19)]+[(i,i) for i in range(20,28)]
c=list(S.coordinates); assert len(c)==28
mix=lambda p:[(round(p[a][0]),round(p[b][1])) for a,b in M]
nya=[]
for v in t['gvar'].variations['S']:
    d=v.coordinates; full=iup_delta(d,c+[(0,0),(586,0),(0,0),(0,0)],[27])
    nya.append(TupleVariation(v.axes,mix(full)+[(round(x),round(y)) for x,y in full[28:]]))
g.coordinates=GlyphCoordinates(mix(c)); g.endPtsOfContours=[len(M)-1]; g.flags=array('B',[1]*len(M))
g.recalcBounds(gl); t['gvar'].variations['five']=nya
# 2, B och Z: 5×7 rutor på typsnittets eget rutnät, varje rad eller stapel är en rektangel som överlappar grannen
VL,VR=[60,151,241,333,423],[161,251,343,433,525]; NED,UPP=[-12,78,169,260,350,440,530],[88,179,270,359,450,540,631]
def rita(namn,rader):
    R=rader.split()[::-1]; C=[(x,y) for y in range(7) for x in range(5) if R[y][x]=='X']; har=set(C); rekt=[]; tackt=set()
    for dx,dy in((1,0),(0,1)):
        for x,y in C:
            if (x-dx,y-dy) in har: continue
            n=1
            while (x+dx*n,y+dy*n) in har: n+=1
            if n>1: rekt.append((x,y,x+dx*(n-1),y+dy*(n-1))); tackt|={(x+dx*i,y+dy*i) for i in range(n)}
    rekt+=[(x,y,x,y) for x,y in C if (x,y) not in tackt]
    P,D,slut=[],[],[]
    for a,b,c2,d2 in rekt:   # medurs, och fetstilen växer lika mycket som i S
        l,r,n,u=VL[a],VR[c2],NED[b],UPP[d2]; dl,dr,dn,du=1-a*2,27-c2*2,-4*b,34-4*d2
        P+=[(l,n),(l,u),(r,u),(r,n)]; D+=[(dl,dn),(dl,du),(dr,du),(dr,dn)]; slut.append(len(P)-1)
    g=gl[namn]; bredd=t['gvar'].variations[namn][0].coordinates[-4:]
    g.numberOfContours=len(slut); g.coordinates=GlyphCoordinates(P); g.endPtsOfContours=slut; g.flags=array('B',[0x41]+[1]*(len(P)-1)); g.recalcBounds(gl)
    t['gvar'].variations[namn]=[TupleVariation(t['gvar'].variations['S'][0].axes,D+[x or (0,0) for x in bredd])]
rita('two','.XXX. X...X ....X ...X. ..X.. .X... XXXXX')
rita('B','XXXX. X...X X...X XXXX. X...X X...X XXXX.')
rita('seven','XXXXX ....X ...X. ..X.. ..X.. .X... .X...')
rita('C','.XXX. X...X X.... X.... X.... X...X .XXX.')
rita('Z','XXXXX ....X ...X. ..X.. .X... X.... XXXXX')
# ligaturerna bort: «fi» såg ut som ett A (semi-final lästes semi-Anal)
for r in t['GSUB'].table.FeatureList.FeatureRecord:
    if r.FeatureTag in ('liga','dlig'): r.Feature.LookupListIndex=[]; r.Feature.LookupCount=0
t.save(F); print('ok',len(nya),'vikter')
