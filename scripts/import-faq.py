"""Import the owner's revised FAQ; keep editorial publishing notes out of public content."""
from pathlib import Path
import json, re, hashlib, sys, subprocess
from pypdf import PdfReader
root=Path(__file__).resolve().parent.parent
source=root/'resources/content/NFYNYTY_VAULT_FAQ_Revised.pdf'
titles={
 'ABOUT THE SYSTEM':'About the system',
 'WHAT YOU RECEIVE':'What you receive',
 'BEFORE YOU BUY':'Before you buy',
 'PURCHASE & DELIVERY':'Purchase & delivery',
 'OWNERSHIP & USE':'Ownership & use',
 'REFUNDS & SUPPORT':'Refunds & support',
 'RESULTS & EXPECTATIONS':'Results & expectations',
 'ABOUT NFYNYTY VAULT':'About NFYNYTY VAULT',
}
items=[]; current=None; category=None; notes=[]; editorial=False
for page_number,page in enumerate(PdfReader(source).pages[1:],2):
 for raw in page.extract_text().splitlines():
  line=re.sub(r'\s+',' ',raw).strip()
  if not line or line.isdigit() or line.startswith('NFYNYTY VAULT | THE HARD THING FIRST'): continue
  if line=='BEFORE PUBLISHING':
   if current:items.append(current);current=None
   editorial=True;continue
  if editorial:notes.append(line);continue
  if line in titles:
   if current:items.append(current);current=None
   category=titles[line];continue
  m=re.match(r'^(\d{2})\.\s+(.+)$',line)
  if m:
   if current:items.append(current)
   current={'id':'faq-'+m.group(1),'number':int(m.group(1)),'category':category,'question':m.group(2),'answer':'','sourcePage':page_number}
  elif current: current['answer']+=(' ' if current['answer'] else '')+line
if current:items.append(current)
assert len(items)==41 and [x['number'] for x in items]==list(range(1,42))
assert all(x['category'] and x['question'].endswith('?') and x['answer'] for x in items)
topics=[{'label':label,'count':sum(x['category']==label for x in items)} for label in titles.values()]
metadata={
 'title':'NFYNYTY VAULT — Frequently Asked Questions',
 'product':'THE HARD THING FIRST', 'subtitle':'A Daily Discipline Planner', 'edition':'Revised Edition',
 'introduction':'Clear answers about the planner, what it includes, how to use it, digital delivery, ownership, support, and the NFYNYTY VAULT brand.',
 'source':'NFYNYTY_VAULT_FAQ_Revised.pdf','sourceSha256':hashlib.sha256(source.read_bytes()).hexdigest(),
}
if '--check' in sys.argv:
 actual=json.loads(subprocess.check_output(['node','--input-type=module','-e','import {faqItems,faqTopics,faqMetadata} from "./shared/faq-content.js"; console.log(JSON.stringify({items:faqItems,topics:faqTopics,metadata:faqMetadata}));'],cwd=root,text=True))
 assert actual['items']==items, 'Published FAQ copy differs from the PDF.'
 assert actual['topics']==topics, 'FAQ topic grouping differs from the PDF.'
 assert actual['metadata']==metadata, 'FAQ document metadata differs.'
 print('PASS — all 41 questions, answers, numbering, and eight topics match the revised PDF.')
 sys.exit(0)
code='// Authoritative copy imported from the supplied revised PDF. Do not duplicate FAQ wording in pages.\n'
for name,value in [('faqMetadata',metadata),('faqTopics',topics),('faqItems',items)]:code+='export const '+name+' = '+json.dumps(value,ensure_ascii=False,indent=2)+';\n\n'
code+='export const productFaqItems = faqItems.filter(item => [7, 8, 9, 10, 19, 23, 28].includes(item.number));\n'
(root/'shared/faq-content.js').write_text(code)
(root/'docs/FAQ-PUBLISHING-CHECKLIST.md').write_text('''# FAQ publishing checklist — owner documentation

Source: `resources/content/NFYNYTY_VAULT_FAQ_Revised.pdf`, revised edition, five pages.

The public FAQ contains all 41 numbered questions and answers, in the source order and eight source topics. PDF running headers/page numbers are omitted and wrapped lines are joined; answer wording is preserved. The public product-page FAQs use a subset of the same content, not a separate copy.

## The document’s “Before publishing” note

> '''+' '.join(notes)+'''

This is an editorial checklist, not a 42nd customer-facing question.

## Current implementation boundaries

- The working preview still uses demo checkout and the existing three-/six-page sample PDFs. Importing this FAQ does not create the full final product described in the document.
- The FAQ displays a separate preview notice explaining the sample-file/demo-payment limitation. The authored answers themselves are unchanged.
- Contact submissions are stored in the private Studio inbox. No email provider or response-time commitment is configured.
- Before a commercial launch, reconcile the final product files, product/checkout descriptions, delivery rules, licence/refund terms, official support channel, and response window with this FAQ.
- No new provider, delivery schedule, device/app compatibility, refund entitlement, or update promise has been invented.

## Maintaining the FAQ

Edit `shared/faq-content.js` for deliberate copy changes. To re-import this exact source PDF, install `pypdf` and run `python scripts/import-faq.py`. The website, product FAQ excerpts, site-search answers, and FAQ structured data read the same source file.
''')
print('Imported',len(items),'questions across',len(topics),'topics.')
for t in topics:print(t['label'],t['count'])
