"""Cuts the rendered pair into operator + two leaves (glass made translucent) and makes the soft pictures seen through them."""
import os; from PIL import Image, ImageFilter, ImageDraw
os.chdir(os.path.dirname(os.path.abspath(__file__))); P="../../../../public/media/"
im=Image.open("out/leaves/pair.png").convert("RGB"); W,H=im.size; k=H/2.672; top=round(.2*k)
os.makedirs(P+"doors",exist_ok=True)
im.crop((0,0,W,top-1)).save(P+"doors/operator.webp",quality=88)
y0=round(.212*k); st=round(.06*k); rail=round(.075*k); bot=round(.075*1.35*k); c=W//2; lw=round(.96*k)
for n,x0 in(("left",c-lw),("right",c+1)):
    l=im.crop((x0,y0,x0+lw,H)).convert("RGBA"); w,h=l.size; a=Image.new("L",(w,h),255); d=ImageDraw.Draw(a); d.rectangle((st+1,rail+1,w-st-2,h-bot-1),fill=78)
    px=l.load(); m=a.load()
    for y in range(h):              # the safety marks stay solid
        for x in range(st+2,w-st-2):
            r,g,b,_=px[x,y]
            if m[x,y]<255 and b>r-8: m[x,y]=225
    l.putalpha(a); l.save(P+f"doors/{n}.webp",quality=88,alpha_quality=95); print(n,l.size)
for i in "retail malls healthcare hospitality transport offices industrial".split():
    p=Image.open(P+f"industries/{i}-800.webp").convert("RGB").resize((200,250)).filter(ImageFilter.GaussianBlur(7)); p.save(P+f"industries/{i}-soft.webp",quality=72)
# preview
bg=Image.open(P+"industries/hospitality-soft.webp").resize((W,H-top)); bg.save("out/leaves/bg.png")
o=Image.new("RGB",(W,H)); o.paste(Image.open(P+"doors/operator.webp"),(0,0)); o.paste(bg,(0,top)); 
for n,x in(("left",c-lw),("right",c+1)):
    l=Image.open(P+f"doors/{n}.webp").convert("RGBA"); o.paste(l,(x,y0),l)
o.save("out/leaves/preview.png")
