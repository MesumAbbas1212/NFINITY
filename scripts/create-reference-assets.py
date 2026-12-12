"""Derive artwork from the supplied reference, without inventing new colors or scenes."""
from pathlib import Path
import json
import numpy as np
import cv2
from PIL import Image, ImageDraw, ImageFilter
root=Path(__file__).resolve().parent.parent
im=Image.open(root/'resources/design-reference.jpeg').convert('RGB')
folder=root/'public/images/reference';folder.mkdir(parents=True,exist_ok=True)

def clean_band(box,regions,name):
 a=np.array(im.crop(box));mask=np.zeros(a.shape[:2],np.uint8)
 for (x1,y1,x2,y2) in regions:
  crop=a[y1:y2,x1:x2]
  # The original scenes are retained. Only the overlaid typesetting is masked.
  light=(crop.max(axis=2)>104)&(crop.mean(axis=2)>66)
  mask[y1:y2,x1:x2][light]=255
 mask=cv2.morphologyEx(mask,cv2.MORPH_CLOSE,np.ones((7,7),np.uint8))
 mask=cv2.dilate(mask,np.ones((9,9),np.uint8),iterations=1)
 clean=cv2.inpaint(a,mask,5,cv2.INPAINT_TELEA)
 # Reconstruct the low-detail left gradient behind the HTML copy. The skyline,
 # hiker, book, lettering on the right, and all other artwork remain the supplied pixels.
 # This avoids retaining JPEG halos of the removed screenshot text.
 original=a.astype(float)
 left=np.median(original[:,:28,:],axis=1)
 right=np.median(original[:,350:357,:],axis=1)
 left=cv2.GaussianBlur(left,(1,9),0);right=cv2.GaussianBlur(right,(1,9),0)
 for x in range(354):
  t=(x/354)**4.1
  gradient=left*(1-t)+right*t
  clean[:,x,:]=np.clip(gradient,0,255).astype(np.uint8)
 # Keep the untouched original ground at the bottom of the photographic band.
 end=a.shape[0]-14
 for y in range(end,a.shape[0]):
  t=(y-end)/max(a.shape[0]-end-1,1)
  clean[y,:354,:]=(clean[y,:354,:]*(1-t)+a[y,:354,:]*t).astype(np.uint8)
 Image.fromarray(clean).save(folder/name,optimize=True)
clean_band((0,63,853,449),[(64,40,330,306),(66,313,260,355)],'mountain-hero.png')
clean_band((0,691,853,997),[(65,36,333,237),(68,244,234,283)],'featured-planner-scene.png')
# The right-hand editorial illustration is kept intact, including its original lettering.
im.crop((439,1000,853,1177)).save(folder/'reflection-mountains.png',optimize=True)
# Transparent logo lifted from the reference's header.
logo=im.crop((68,7,158,62)).convert('RGBA');a=np.array(logo);bg=np.median(np.vstack([a[:3,:,:3].reshape(-1,3),a[-3:,:,:3].reshape(-1,3),a[:,:3,:3].reshape(-1,3),a[:,-3:,:3].reshape(-1,3)]),axis=0)
diff=np.max(np.abs(a[:,:,:3].astype(float)-bg),axis=2)
a[:,:,3]=np.clip((diff-8)/12*255,0,255).astype(np.uint8)
Image.fromarray(a).save(folder/'vault-logo.png',optimize=True)
# Product cut-out: actual supplied cover, rather than a differently colored AI mockup.
box=(394,695,624,994);book=im.crop(box).convert('RGBA');mask=Image.new('L',book.size,0)
points=[(411,716),(596,699),(610,707),(619,980),(412,990),(398,980),(396,736)]
ImageDraw.Draw(mask).polygon([(x-box[0],y-box[1]) for x,y in points],fill=255)
mask=mask.filter(ImageFilter.GaussianBlur(.45));book.putalpha(mask);book.save(folder/'hard-thing-first-book.png',optimize=True)
# The palette is deliberately sampled from the reference, not a generic navy/gold preset.
palette={
 'navy':'#031c30','navy_deep':'#011627','header_left':'#02162e','header_right':'#153147',
 'ivory':'#f5f4f0','gold':'#e5b052','gold_bright':'#f3bc5f','gold_muted':'#b49865',
 'ink':'#102a3c','body_ink':'#46545d','text_on_navy':'#efefea','line':'#d6c9ad',
 'source':'resources/design-reference.jpeg','source_size':[853,1280],
 'sampling':{'ivory':[20,480],'navy':[20,1210],'navy_deep':[20,730],'header_left':[15,20],'header_right':[835,20],
 'gold':'Most frequent solid gold inside FIRST: rgb(229,176,82)',
 'gold_bright':'Most frequent light gold inside the featured CTA: rgb(243,188,95)'}
}
(root/'src/theme/palette.json').write_text(json.dumps(palette,indent=2)+'\n')
print('Reference artwork extracted and overlaid copy removed. Original scene/cover colors retained.')
