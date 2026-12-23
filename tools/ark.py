# Kontaktark av omritningens bilder: python tools/ark.py ut.png bild1 bild2 …
import sys
from PIL import Image
ut,*f=sys.argv[1:]; n=min(6,len(f)); s=Image.new('RGB',(n*400,((len(f)+n-1)//n)*860))
for i,x in enumerate(f):
    im=Image.open(x).convert('RGB'); s.paste(im.resize((390,844),Image.BOX),((i%n)*400,(i//n)*860))
s.save(ut)
