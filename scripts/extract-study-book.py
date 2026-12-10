"""Extract and clean CC BY-ND book text into passages for the study corpus."""
import sys, re, json, collections
# Usage: python scripts/extract-study-book.py <book.pdf> lib/server/study-corpus.json lib/server/study-books/<name>.json  (needs: pip install pymupdf)
sys.stdout.reconfigure(encoding='utf-8')
import pymupdf

pdf, corpus_json, out = sys.argv[1], sys.argv[2], sys.argv[3]
TASHKEEL = re.compile('[\u064B-\u0652\u0670\u0640]')
def norm(w):
    w = TASHKEEL.sub('', w)
    return re.sub('[أإآ]', 'ا', w).replace('ة', 'ه').replace('ى', 'ي')

# ---- vocabulary from the site's clean texts
vocab = collections.Counter()
for c in json.load(open(corpus_json, encoding='utf-8'))['chunks']:
    if c['id'].startswith('book-'): continue
    for w in re.findall('[\u0621-\u064A]+', c['title'] + ' ' + c['text']):
        vocab[norm(w)] += 1
PFX = ('وال', 'بال', 'فال', 'كال', 'لل', 'ال', 'و', 'ب', 'ف', 'ل', 'ك')
def known(w):
    n = norm(w)
    if vocab[n]: return True
    for p in PFX:
        if n.startswith(p) and len(n) - len(p) >= 3 and (vocab[n[len(p):]] or vocab['ال' + n[len(p):]]): return True
    return False

LIG = {'ال': 'لا', 'أل': 'لأ', 'إل': 'لإ', 'آل': 'لآ'}
LIG_RE = re.compile('ال|أل|إل|آل')
def fix_word(w):
    if w == 'ال': return 'لا'
    w = w.replace('هللا', 'الله')
    w = re.sub('^([وف]?)ألن', lambda m: m.group(1) + 'لأن', w)
    spots = [m.start() for m in LIG_RE.finditer(w) if m.start() > 0]
    if not spots: return w
    if known(w): return w
    # try each subset of swaps (at most 3 spots)
    best = None
    spots = spots[:3]
    for mask in range(1, 1 << len(spots)):
        s = list(w)
        for k, pos in enumerate(spots):
            if mask >> k & 1:
                pair = w[pos:pos + 2]; s[pos:pos + 2] = list(LIG[pair])
        cand = ''.join(s)
        if known(cand): best = cand; break
    if best: return best
    # safe structural rules
    x = re.sub('^([وبفكل]?)ا(ال|أل|إل|آل)', lambda m: m.group(1) + 'ال' + LIG[m.group(2)][1], w)
    x = re.sub('(?<=.)ال(?=ئ|ء)', 'لا', x)
    x = re.sub('(?<=..)الت$', 'لات', x)
    x = re.sub('(?<=..)الل', 'لال', x)
    # مصادر افتعل/استفعل: استلام، اختلاف، استهلاك، امتلاك
    x = re.sub('^((?:[وبفل]?ال|[وبفل])?(?:است|ا[^ا\\s]ت|اط|اد|از)[^\\s]*?)ال([^\\sايهة])$', lambda m: m.group(1) + 'لا' + m.group(2), x)
    return x

def fix_text(t):
    t = re.sub(' ?ٌ', 'ي', t)
    t = re.sub('ًف(?=\\s|$)', 'في', t)
    t = re.sub('(?<=\\s)ً(?=[\u0621-\u064A])', '', t)
    t = re.sub(' ً', 'ً', t)
    return re.sub('[\u0621-\u064A]+', lambda m: fix_word(m.group(0)), t)

STANDALONE = {'و', 'في', 'من', 'عن', 'أو', 'او', 'ما', 'ان', 'أن', 'إن', 'ثم', 'هو', 'هي', 'لم', 'لن', 'قد', 'كل', 'بل', 'مع', 'إلى', 'الى', 'أي', 'اي'}
ENG = re.compile('^[\\sA-Za-z0-9&().,\'’/-]+$')

d = pymupdf.open(pdf)
heading = ''
heading_page = -99
paras = []  # (page, heading, text)
for pi in range(d.page_count):
    raw = [l.strip() for l in d[pi].get_text().split('\n')]
    raw = [l for l in raw if l and not re.fullmatch('[\\d\\s\\-–.\\\\/:,]+', l)]
    buf = ''
    for i, l in enumerate(raw):
        if ENG.match(l):
            # Arabic heading usually precedes its English twin
            if re.search('[A-Za-z]{4}', l) and buf and len(buf.split()) <= 9 and not buf.rstrip().endswith('.'):
                heading = fix_text(buf).strip(' :-–'); heading_page = pi + 1
                buf = ''
            continue
        if not buf: buf = l; continue
        last = buf.split()[-1] if buf.split() else ''
        first = l.split()[0]
        if last == 'ال':
            glue = bool(vocab[norm('ال' + first)]) or first.startswith('مشروع')
            buf = buf + ('' if glue else ' ') + l
            continue
        glue = (len(last) <= 2 and last not in STANDALONE and re.match('[\u0621-\u064A]', last)) or (len(first) == 1 and first not in ('و',) and re.match('[\u0621-\u064A]', first))
        buf = buf + ('' if glue else ' ') + l
    if buf: paras.append((pi + 1, heading if pi + 1 - heading_page <= 4 else '', fix_text(re.sub('\\s+', ' ', buf))))

def prose_quality(t):
    toks = t.split()
    if len(toks) < 12: return 0
    ar = sum(1 for x in toks if re.fullmatch('[\u0621-\u064A]{2,}[.,،:؛]?', x))
    digits = len(re.findall('\\d', t))
    singles = sum(1 for x in toks if len(x) == 1)
    return ar / len(toks) - digits / max(1, len(t)) * 3 - singles / len(toks)

chunks = []
for page, head, text in paras:
    sents = [s.strip() for s in re.split('(?<=[.؟!])\\s+', text) if s.strip()]
    cur = ''
    for s in sents:
        if len(cur) + len(s) > 750 and cur:
            chunks.append((page, head, cur)); cur = ''
        cur = (cur + ' ' + s).strip()
    if cur: chunks.append((page, head, cur))

kept = []
for page, head, text in chunks:
    q = prose_quality(text)
    toks = text.split()
    if q < 0.72 or len(text) < 120: continue
    if len(set(toks)) / len(toks) < 0.55: continue
    if re.search('التاريخ الشرح|بعد دراستك|مخطط الفصل|المراجع والمصادر|الإجابة الصحيحة|االجابة', text): continue
    if page <= 6: continue
    if re.search('من ح|الى ح|إلى ح', text) and q < 0.85: continue
    if len(re.findall('[.,،:؛]', text)) / len(toks) < 0.025: continue
    h = re.sub('[A-Za-z0-9()\\[\\]–\\-.:]+', ' ', head)
    h = re.sub('\\s+', ' ', h).strip()
    if len(h) < 6 or re.search('(^| )\\S( |$)', h): h = ''
    if re.search('المراجع|الشكل|شكل|المجموع', h): h = ''
    kept.append({'page': page, 'heading': h, 'text': text})

json.dump({'book': 'مبادئ محاسبة (1)', 'author': 'عصام العربيد', 'license': 'CC BY-ND 4.0', 'passages': kept}, open(out, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
print('paras', len(paras), 'chunks', len(chunks), 'kept', len(kept), 'chars', sum(len(k['text']) for k in kept))
