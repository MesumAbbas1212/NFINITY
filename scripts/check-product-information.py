"""Compare all published product-information words against the supplied PDF.
Only whitespace and PDF bullet glyphs are normalized. Requires pypdf.
"""
from pathlib import Path
from pypdf import PdfReader
import subprocess, re
root=Path(__file__).resolve().parent.parent
source=root/'resources/content/NFYNYTY_VAULT_Product_Information_Professional_Revised.pdf'
original='\n'.join(page.extract_text() for page in PdfReader(source).pages)
published=subprocess.check_output(['node','--input-type=module','-e','import {productInformationText} from "./shared/product-information.js"; console.log(productInformationText());'],cwd=root,text=True)
def normalize(s):return re.sub(r'\s+',' ',s.replace('\x7f',' ').replace('•',' ')).strip()
a,b=normalize(original),normalize(published)
if a!=b:
 from difflib import unified_diff
 print('\n'.join(unified_diff(a.split(),b.split(),fromfile='PDF',tofile='Website',lineterm='')))
 raise SystemExit('Product information does not match the source PDF.')
print('PASS — complete three-page PDF text matches the product-information source, including all headings, paragraphs, and bullet points.')
