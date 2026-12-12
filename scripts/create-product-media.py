"""Create honest gallery media from the existing demo/sample PDFs, not fictional final pages.
Requires: Pillow, pymupdf, imageio-ffmpeg. The finished assets ship with the website.
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageOps, ImageFilter
import pymupdf
import imageio_ffmpeg
import subprocess, tempfile, shutil, json
ROOT=Path(__file__).resolve().parent.parent
OUT=ROOT/'public/media/planner'; OUT.mkdir(parents=True,exist_ok=True)
NAVY='#081627'; GOLD='#F5B862'; PAPER='#F5F4F0'
W,H=720,960
ffmpeg=imageio_ffmpeg.get_ffmpeg_exe()
def font(size):
    try:return ImageFont.truetype(str(ROOT/'public/fonts/inter-0.woff2'),size)
    except:return ImageFont.load_default(size=size)
def centered(draw,text,y,size,color):
    f=font(size);box=draw.textbbox((0,0),text,font=f);draw.text(((W-(box[2]-box[0]))/2,y),text,font=f,fill=color)
def thumbnail(image,dest):
    canvas=Image.new('RGB',(180,222),NAVY)
    pic=ImageOps.contain(image.convert('RGBA'),(152,198),Image.Resampling.LANCZOS)
    canvas.paste(pic,((180-pic.width)//2,(222-pic.height)//2),pic)
    canvas.save(dest,quality=92,optimize=True)
def frame(image,label,tier,index):
    canvas=Image.new('RGB',(W,H),NAVY);draw=ImageDraw.Draw(canvas)
    centered(draw,'NFYNYTY VAULT',26,18,GOLD)
    centered(draw,'THE HARD THING FIRST',60,26,PAPER)
    centered(draw,'SAMPLE PREVIEW',104,13,'#b8c3cc')
    draw.line((58,140,W-58,140),fill='#75613d',width=1)
    pic=ImageOps.contain(image.convert('RGBA'),(550,684),Image.Resampling.LANCZOS)
    x=(W-pic.width)//2;y=160+(684-pic.height)//2
    shadow=Image.new('RGBA',(W,H));sd=ImageDraw.Draw(shadow);sd.rectangle((x+6,y+9,x+pic.width+6,y+pic.height+9),fill=(0,0,0,100));shadow=shadow.filter(ImageFilter.GaussianBlur(12));canvas=Image.alpha_composite(canvas.convert('RGBA'),shadow)
    canvas.alpha_composite(pic,(x,y));draw=ImageDraw.Draw(canvas)
    centered(draw,label,865,20,GOLD)
    centered(draw,'Sample pages shown. No audio.',908,13,'#b8c3cc')
    return canvas.convert('RGB')
cover=Image.open(ROOT/'public/images/reference-hd/hard-thing-first-book-2954.webp').convert('RGBA')
thumbnail(cover,OUT/'cover-thumb.jpg')
manifest={}
for tier, definitions in [
    ('Standard',[(0,'daily','Daily planning'),(1,'weekly','Weekly planning'),(2,'monthly','Monthly overview')]),
    ('Premium',[(3,'excuse-breaker','Excuse Breaker'),(4,'focus','Focus System'),(5,'reset','Reset System')]),
]:
    slug=tier.lower();pdf=pymupdf.open(ROOT/f'resources/downloads/planner-{slug}.pdf')
    images=[('The cover',cover)]; page_files=[]
    for page_index,key,label in definitions:
        pix=pdf[page_index].get_pixmap(matrix=pymupdf.Matrix(1.8,1.8),alpha=False)
        image=Image.frombytes('RGB',(pix.width,pix.height),pix.samples)
        # Keep gallery previews edition-neutral; downloadable files themselves are untouched.
        draw=ImageDraw.Draw(image);draw.rectangle((round(416*1.8),round(33*1.8),round(552*1.8),round(54*1.8)),fill=PAPER)
        header_label='SAMPLE / UNDATED';f=font(14);box=draw.textbbox((0,0),header_label,font=f);draw.text((round(547*1.8)-(box[2]-box[0]),round(37*1.8)),header_label,font=f,fill=NAVY)
        filename=f'{slug}-{key}.png';image.save(OUT/filename,optimize=True)
        thumbnail(image,OUT/f'{slug}-{key}-thumb.jpg')
        images.append((label,image));page_files.append(filename)
    pdf.close()
    work=Path(tempfile.mkdtemp(prefix='.media-',dir=ROOT))
    try:
        parts=[]
        for index,(label,image) in enumerate(images):
            still=frame(image,label,tier,index)
            png=work/f'{index}.png';still.save(png)
            if index==0:
                still.save(OUT/f'{slug}-video-poster.jpg',quality=94,optimize=True)
                thumbnail(still,OUT/f'{slug}-video-thumb.jpg')
            segment=work/f'{index}.mp4';parts.append(segment)
            subprocess.run([ffmpeg,'-hide_banner','-loglevel','error','-y','-loop','1','-framerate','24','-i',str(png),'-t','4','-vf','fade=t=in:st=0:d=0.25,fade=t=out:st=3.7:d=0.3,format=yuv420p','-c:v','libx264','-preset','veryfast','-crf','21','-profile:v','baseline','-level','3.1','-an',str(segment)],check=True,timeout=75)
        listing=work/'concat.txt';listing.write_text(''.join(f"file '{p.as_posix()}'\n" for p in parts))
        destination=OUT/f'{slug}-sample-preview.mp4'
        subprocess.run([ffmpeg,'-hide_banner','-loglevel','error','-y','-f','concat','-safe','0','-i',str(listing),'-c','copy','-movflags','+faststart',str(destination)],check=True,timeout=30)
        manifest[slug]={'source':f'resources/downloads/planner-{slug}.pdf','images':page_files,'video':destination.name,'durationSeconds':16,'audio':False,'purpose':'Labeled preview of the existing demo PDFs; not a new final product.'}
        print(tier,': 3 page previews, cover thumbnail, poster and 16-second MP4;',round(destination.stat().st_size/1024),'KB',flush=True)
    finally:shutil.rmtree(work)
(OUT/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
