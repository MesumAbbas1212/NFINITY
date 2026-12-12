from pathlib import Path
from PIL import Image
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
root=Path(__file__).resolve().parent.parent
for name in ['intentional-morning','one-thing','quiet-forest']:
 p=root/'public/images'/f'{name}.png'
 if p.exists():
  im=Image.open(p).convert('RGB');im.thumbnail((1600,1600));im.save(p.with_suffix('.jpg'),quality=89,optimize=True)
serif='/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf'
sans='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
pdfmetrics.registerFont(TTFont('VaultSerif',serif));pdfmetrics.registerFont(TTFont('VaultSans',sans))
W,H=A4
forest=HexColor('#031c30');ink=HexColor('#102a3c');muted=HexColor('#46545d');line=HexColor('#d6c9ad')
def page(c,title,subtitle,n,tier):
 c.setFillColor(HexColor('#f5f4f0'));c.rect(0,0,W,H,fill=1,stroke=0)
 c.setFillColor(forest);c.setFont('VaultSans',9);c.drawString(48,H-47,'THE HARD THING FIRST  |  NFYNYTY VAULT')
 c.setFont('VaultSans',8);c.drawRightString(W-48,H-47,tier.upper()+'  /  UNDATED')
 c.setStrokeColor(line);c.line(48,H-63,W-48,H-63)
 c.setFont('VaultSerif',29);c.drawString(48,H-116,title)
 c.setFont('VaultSans',9);c.setFillColor(muted);c.drawString(48,H-140,subtitle)
 c.setStrokeColor(line);c.line(48,48,W-48,48)
 c.setFont('VaultSans',8);c.drawString(48,31,'Small steps. Big changes.');c.drawRightString(W-48,31,f'NFYNYTY VAULT  /  {n:02d}')
def label(c,text,x,y):
 c.setFont('VaultSans',8);c.setFillColor(forest);c.drawString(x,y,text.upper())
def lines(c,x,y,width,count=4,spacing=28):
 c.setStrokeColor(line);c.setLineWidth(.6)
 for i in range(count):c.line(x,y-i*spacing,x+width,y-i*spacing)
def field(c,title,y,count=3):
 label(c,title,48,y);lines(c,48,y-26,W-96,count)
def daily(c,n,tier):
 page(c,'A day with intention.','Make room for what matters. Let the rest find its place.',n,tier)
 label(c,'DATE',48,650);lines(c,88,646,145,1)
 label(c,'TODAY, I WANT TO FEEL',285,650);lines(c,285,620,262,1)
 field(c,'The one thing that matters most',580,2)
 field(c,'Three small priorities',476,3)
 field(c,'A little space for notes',344,4)
 field(c,'Today, I am glad I...',185,2)
 c.showPage()
def weekly(c,n,tier):
 page(c,'A week, thoughtfully.','Choose a direction. Leave room to be human.',n,tier)
 field(c,'This week matters because',650,2)
 days=['MONDAY','TUESDAY','WEDNESDAY','THURSDAY','FRIDAY','SATURDAY','SUNDAY','A MOMENT TO REFLECT']
 for i,d in enumerate(days):
  x=48+(i%2)*258;y=541-(i//2)*109
  label(c,d,x,y);lines(c,x,y-23,240,3,23)
 c.showPage()
def monthly(c,n,tier):
 page(c,'See the bigger picture.','Progress has a rhythm. Notice yours.',n,tier)
 field(c,'MONTH / YEAR',650,1)
 cols=7;cw=(W-96)/7;top=573
 for i,d in enumerate(['MON','TUE','WED','THU','FRI','SAT','SUN']):label(c,d,52+i*cw,top+12)
 c.setStrokeColor(line)
 for i in range(8):c.line(48+i*cw,top,48+i*cw,top-300)
 for i in range(6):c.line(48,top-i*60,W-48,top-i*60)
 field(c,'One direction for this month',233,2);field(c,'Something worth remembering',135,2)
 c.showPage()
def excuses(c,n,tier):
 page(c,'The excuse breaker.','Meet the resistance with curiosity, not criticism.',n,tier)
 for title,y in [('What am I putting off?',650),('What is making this feel hard?',510),('What is within my control?',370),('My smallest useful next step',230)]:field(c,title,y,3)
 label(c,'I WILL BEGIN AT',48,105);lines(c,155,102,170,1)
 c.showPage()
def focus(c,n,tier):
 page(c,'One thing at a time.','A clear beginning. A protected window. An intentional pause.',n,tier)
 field(c,'By the end of this session, I will have...',650,2)
 field(c,'My focus window: from / to',542,1)
 field(c,'One distraction I can set aside',459,2)
 field(c,'Not now: a place for passing thoughts',350,4)
 field(c,'What moved forward? What comes next?',183,2)
 c.showPage()
def reset(c,n,tier):
 page(c,'Begin again, gently.','You are returning with experience. You are not starting from zero.',n,tier)
 for title,y in [('What happened? Just the facts.',650),('What did this teach me?',510),('What can I make smaller or simpler?',370),('My next realistic opportunity to return',230)]:field(c,title,y,3)
 c.showPage()
for tier,funcs in [('Standard',[daily,weekly,monthly]),('Premium',[daily,weekly,monthly,excuses,focus,reset])]:
 file=root/'data/downloads'/f'planner-{tier.lower()}.pdf';c=canvas.Canvas(str(file),pagesize=A4)
 c.setTitle(f'The Hard Thing First - {tier} | NFYNYTY VAULT');c.setAuthor('NFYNYTY VAULT')
 for n,f in enumerate(funcs,1):f(c,n,tier)
 c.save()
c=canvas.Canvas(str(root/'data/downloads/starting-small.pdf'),pagesize=A4);c.setTitle('Your First Small Step | NFYNYTY VAULT')
page(c,'Your first small step.','A five-minute worksheet for a more intentional beginning.',1,'Free resource')
for title,y in [('One direction I care about',650),('One action I can do in five minutes',518),('After this existing part of my day, I will begin',386),('If I miss a day, my kindest way back is...',254)]:field(c,title,y,3)
c.setFont('VaultSerif',12);c.setFillColor(forest);c.drawString(48,104,'You do not need a perfect start. Just an honest one.');c.showPage();c.save()
import shutil
(root/'resources/downloads').mkdir(parents=True,exist_ok=True)
for f in (root/'data/downloads').glob('*.pdf'):shutil.copy2(f,root/'resources/downloads'/f.name)
print('Optimized photos and created 3 planner PDFs.')
