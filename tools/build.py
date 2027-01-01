"""Builds index.html and README.md from tools/course.py.   python3 tools/build.py
The site itself needs no build step: GitHub Pages serves the files as they are.
A cheat sheet, a homework set or a solution shows up on the page as soon as its PDF lies in the top folder (solutions also need SHOW_SOLUTIONS)."""
import re, sys
from html import escape
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent)); sys.dont_write_bytecode = True
from course import L, PARTS, LABS, PLAYLIST, SHOW_SOLUTIONS

ROOT = Path(__file__).resolve().parent.parent
SITE = 'https://tonylowgroup.github.io/Applied-Quantum-Mechanics/'
REPO = 'https://github.com/tonylowgroup/Applied-Quantum-Mechanics'
COURSE = 'Applied Quantum Mechanics'
e = lambda s: escape(s, quote=True)
has = lambda n, kind: (ROOT / f"{L[n]['file']}_{kind}.pdf").exists() and (kind != 'homework_solutions' or SHOW_SOLUTIONS)
pdf = lambda n, kind: f"{L[n]['file']}_{kind}.pdf"
watch = lambda n: f"https://www.youtube.com/watch?v={L[n]['youtube']}" if L[n]['youtube'] else None
labs_of = lambda n: [b for b in LABS if n in b['lectures']]
online = [n for n in L if L[n]['youtube']]
sets = [n for n in L if has(n, 'homework')]
solved = [n for n in L if has(n, 'homework_solutions')]
missing = [n for n in L if not has(n, 'cheat_sheet')]
assert not missing, f'no cheat sheet for {missing}'


def numbers(ns):
    """[1, 2, 3, 5] -> '1 to 3 and 5'"""
    runs = []
    for n in ns:
        if runs and n == runs[-1][1] + 1: runs[-1][1] = n
        else: runs.append([n, n])
    s = [x for a, b in runs for x in ([str(a), str(b)] if b == a + 1 else [str(a) if a == b else f'{a} to {b}'])]
    return s[0] if len(s) == 1 else ', '.join(s[:-1]) + ' and ' + s[-1]


# ---------------------------------------------------------------- the four lines that everything else stands on
RULES = [(r'|\psi\rangle=\sum_n|n\rangle\langle n|\psi\rangle', 'A state is an arrow, and every set of axes gives it an address'),
         (r'P_n=|\langle n|\psi\rangle|^2', 'Ask a question, and the square of one bracket is the chance'),
         (r'A=\sum_n a_n|a_n\rangle\langle a_n|', 'Whatever a meter shows is a list of values, each with its own filter'),
         (r'i\hbar\frac{d}{dt}|\psi\rangle=H|\psi\rangle', 'While nobody measures, energy moves the state')]


def card(n):
    d, u = L[n], watch(n)
    img = f'<img src="images/video_{n:02d}_thumbnail.png" width="1280" height="720"{"" if n < 4 else " loading=" + chr(34) + "lazy" + chr(34)} alt="Lecture {n}: {e(d["thumb"])}">'
    if u: top = f'<a class="watch" href="{u}">\n          {img}\n          <h3>{e(d["title"])}</h3>\n          <span>Watch on YouTube</span>\n        </a>'
    else: top = f'<div class="watch soon">\n          {img}\n          <h3>{e(d["title"])}</h3>\n          <span>Coming soon to YouTube</span>\n        </div>'
    return f'      <article>\n        {top}\n        <p>{e(d["blurb"])}</p>\n      </article>'


def sheet(n):
    d, f = L[n], pdf(n, 'cheat_sheet')
    return (f'      <article>\n        <a class="paper" href="{f}"><img src="images/video_{n:02d}_cheat_sheet.png" width="1638" height="1158" loading="lazy" alt="Cheat sheet for lecture {n}, {e(d["name"])}"></a>\n'
            f'        <h3>{n}. {e(d["name"])}</h3>\n        <a class="btn dark" href="{f}">Open cheat sheet {n} (PDF)</a>\n      </article>')


def homework(n):
    d = L[n]
    b = f'<a class="btn" href="{pdf(n, "homework")}" download>Download homework {n} (PDF)</a>'
    if n in solved: b += f'<a class="btn line" href="{pdf(n, "homework_solutions")}" download>Download solutions {n} (PDF)</a>'
    line = f'        <p>{e(d["homework"])}</p>\n' if d['homework'] else ''
    return f'      <li id="homework-{n}">\n        <h3>{n}. {e(d["name"])}</h3>\n{line}        <p class="go">{b}</p>\n      </li>'


def line(n):
    d, a = L[n], []
    if watch(n): a.append(f'<a href="{watch(n)}">Watch the video</a>')
    a.append(f'<a href="{pdf(n, "cheat_sheet")}">Cheat sheet (PDF)</a>')
    if n in sets: a.append(f'<a href="{pdf(n, "homework")}" download>Homework (PDF)</a>')
    if n in solved: a.append(f'<a href="{pdf(n, "homework_solutions")}" download>Solutions (PDF)</a>')
    a += [f'<a href="labs/{b["file"]}">Lab {b["n"]}</a>' for b in labs_of(n)]
    return (f'        <li id="lecture-{n}">\n          <b class="num">{n}</b>\n          <div><h4>{e(d["name"])}</h4>\n            <p>{e(d["idea"])}</p>\n'
            f'            <p class="links">{" ".join(a)}</p></div>\n          <figure><div class="tex" data-tex="{e(d["tex"])}"></div><figcaption>{e(d["cap"])}</figcaption></figure>\n        </li>')


def part(p):
    k, name, a, b, q = p
    return (f'    <section class="part" id="part-{k.lower()}">\n      <header><h3>{k}. {e(name)}</h3><p>{e(q)}</p></header>\n      <ol start="{a}">\n'
            + '\n'.join(line(n) for n in range(a, b + 1)) + '\n      </ol>\n    </section>')


def labs_section():
    """One row per lab. The labs' own pages, and the list labs/index.html, are written by hand."""
    out = ''
    for i, b in enumerate(LABS):
        lectures = [f'<a href="#lecture-{n}">{n}</a>' for n in b['lectures']]
        lectures = f'lecture{"s" if len(lectures) > 1 else ""} ' + (', '.join(lectures[:-1]) + ' and ' if len(lectures) > 1 else '') + lectures[-1]
        out += f'''
  <section class="lab-home band" id="{f'lab-{b["n"]}' if i else 'labs'}">
    <a href="labs/{b["file"]}"><img src="images/{b["image"]}" width="1280" height="720" loading="lazy" alt="Lab {b["n"]}: {e(b["alt"])}"></a>
    <div><h2>{e(b["heading"])}</h2>
    <p>{e(b["text"])}</p>
    <p>It goes with {lectures}, and there is nothing to install.</p>
    <p class="go"><a class="btn" href="labs/{b["file"]}">Open lab {b["n"]}</a></p></div>
  </section>
'''
    return out


if len(online) == 30:
    intro = 'All 30 are on YouTube. Pick one below' + (f', or open the <a href="https://www.youtube.com/playlist?list={PLAYLIST}">full course playlist</a>.' if PLAYLIST else '.')
elif online:
    intro = f'Lecture{"s" if len(online) > 1 else ""} {numbers(online)} {"are" if len(online) > 1 else "is"} on YouTube. The others follow. Their cheat sheets are already here.'
else:
    intro = 'The videos are on their way to YouTube, and each one gets its link here. The cheat sheets are ready now.'
if online: intro += ' Got a question? <a href="#pico">Ask Pico</a> under the video.'
ask = 'Post your question in the comments under the video, and Pico will answer you there.' if online else 'Once a video is on YouTube, post your question in the comments under it, and Pico will answer you there.'
start = f'<a class="btn" href="{watch(1)}">Watch lecture 1</a><a class="btn line" href="#lectures">See all 30 lectures</a><a class="btn line" href="#cheat-sheets">Get the cheat sheets</a>' if watch(1) else \
        '<a class="btn" href="#videos">See what’s coming</a><a class="btn line" href="#lectures">All 30 lectures</a><a class="btn line" href="#cheat-sheets">Get the cheat sheets</a>'
hours = 'He checks for new comments once an hour, from 6:36 AM to 10:36 PM Central, every day. A question posted overnight waits until 6:36 AM.'    # the same check as on Applied Electromagnetics
pick = '\n      <p class="go"><a class="btn" href="#videos">Pick a video and ask</a></p>' if online else ''
menu = '<a href="#cheat-sheets">Cheat sheets</a><a href="#lectures">Lectures</a>' + ('<a href="#homework">Homework</a>' if sets else '') + ('<a href="labs/">Labs</a>' if LABS else '')
hw = ''
if sets:
    rest = '' if len(sets) == 30 else ' The sets for the other lectures are added as they are finished.'
    how = 'Try them first, then compare with the solutions, which explain every step.' if solved else 'Everything you need is on the cheat sheets.'
    hw = f'''
  <section class="homework band" id="homework">
    <div><h2>Homework{", with worked solutions" if solved else ""}</h2>
    <p>Pen-and-paper problems on the ideas of each lecture. {how}{rest}</p></div>
    <nav class="jump" aria-label="Homework by lecture">{"".join(f'<a href="#homework-{n}">{n}</a>' for n in sets)}</nav>
    <ol>
{chr(10).join(homework(n) for n in sets)}
    </ol>
  </section>
'''

page = f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>{COURSE}</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="A free lecture course in 30 videos: Schrödinger’s equation as pictures, then used to explain a flash memory, a laser and a qubit. With one-page cheat sheets.">
<meta name="theme-color" content="#191a1d">
<meta property="og:type" content="website">
<meta property="og:title" content="{COURSE}">
<meta property="og:description" content="Schrödinger’s equation as pictures. A lecture course in 30 videos, with one-page cheat sheets.">
<meta property="og:url" content="{SITE}">
<meta property="og:image" content="{SITE}images/video_04_thumbnail.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='7' fill='%234a9eff'/%3E%3Cpath d='M9 7v18M15 7l8 9-8 9' stroke='%23191a1d' stroke-width='4' fill='none'/%3E%3C/svg%3E">
<link rel="stylesheet" href="assets/katex/katex.min.css">
<link rel="stylesheet" href="assets/site.css">
</head>
<body>
<header class="band me">
  <a href="https://professornano.me"><span aria-hidden="true">←</span> <i>Back to </i>professornano.me</a>
  <span><a href="https://www.youtube.com/@professornano">YouTube<i> channel</i></a><a href="https://www.linkedin.com/in/tony-low-4b470851">LinkedIn</a></span>
</header>
<nav class="band">
  <a class="brand" href="#top">{COURSE}</a>
  <span>{menu}</span>
</nav>

<main id="top">
  <section class="hero band">
    <canvas id="slits" role="img" aria-label="A wave comes to a wall with two slits and goes through both. On the screen behind it, single electrons land as dots, one at a time, and the dots build up stripes."></canvas>
    <div class="intro">
      <h1>{COURSE}</h1>
      <p class="lead">See Schrödinger’s equation as pictures. Then use it to explain a flash memory, a laser and a qubit.</p>
      <p>A lecture course in 30 videos by Professor Nano, for senior undergraduates in physics and in electrical engineering. You need calculus, complex numbers and basic probability. No quantum mechanics yet.</p>
      <p class="go">{start}</p>
    </div>
    <div class="try">
      <div><button id="close" type="button" aria-pressed="false">Close one slit</button><button id="again" type="button">Start again</button></div>
      <p><b id="count">0</b> electrons so far, one at a time. Each one makes a single dot. The wave behind the wall says how likely each place is. Drag a slit up or down, and see what the stripes do.</p>
    </div>
  </section>

  <section class="pico band" id="pico">
    <img src="images/pico.svg" width="548" height="700" alt="Pico, a small round character with arrows for hair, round blue glasses, a plus sign for a nose, and a pencil almost as tall as he is">
    <div>
      <h2>Meet Pico, Professor Nano’s TA</h2>
      <p class="lead">Is a step unclear, or do you wonder “what if”? {ask}</p>
      <p>Pico is the course’s AI teaching assistant. Any question about the lecture is welcome, also a basic one. If you’re stuck, somebody else is too. It helps if you give the minute in the video and say what you expected to happen.</p>
      <p>{hours}</p>{pick}
      <h3>Why is he called Pico?</h3>
      <p>Pico means a trillionth, and nano means a billionth. So a pico is a thousand times smaller than a nano: the right size for Professor Nano’s assistant. See how far light gets in each:</p>
      <dl>
        <div><dt>1 nanosecond, 10<sup>−9</sup> s</dt><dd>30 cm</dd></div>
        <div><dt>1 picosecond, 10<sup>−12</sup> s</dt><dd>0.3 mm</dd></div>
      </dl>
      <p class="note">Pico can make mistakes, so say so in the comments if an answer looks wrong. If he isn’t sure, he asks Professor Nano first. Comments are public: please leave out grades and private details.</p>
    </div>
  </section>

  <section class="first band" id="videos">
    <h2>The lectures</h2>
    <p>{intro}</p>
    <div class="cards">
{chr(10).join(card(n) for n in L)}
    </div>
  </section>

  <section class="sheets band" id="cheat-sheets">
    <h2>One page per lecture</h2>
    <p>Each cheat sheet holds the key equations, the symbols with their units, and numbers worth remembering. A star marks the one equation to keep. The sheet of lecture 5 has a second page with the ten tools that the whole course works with.</p>
    <div class="cards">
{chr(10).join(sheet(n) for n in L)}
    </div>
  </section>
{hw}{labs_section()}
  <section class="rules band">
    <div><h2>Four lines, no longer just symbols</h2>
    <p>Part A builds these, one picture at a time. Everything after it puts them to work.</p></div>
    <div class="four">
{chr(10).join(f'      <figure><div class="tex" data-tex="{e(t)}"></div><figcaption>{e(c)}</figcaption></figure>' for t, c in RULES)}
    </div>
  </section>

  <section class="lectures band" id="lectures">
    <h2>All 30 lectures</h2>
    <p>Each one starts with something to watch and a prediction to make. Then comes the board: one derivation, line by line, in bras and kets.</p>
    <div class="jump">{"".join(f'<a href="#part-{p[0].lower()}">{e(p[1])}</a>' for p in PARTS)}</div>
{chr(10).join(part(p) for p in PARTS)}
  </section>
</main>

<footer class="band">
  <p>The main textbook beside the course is A. F. J. Levi, <cite>Applied Quantum Mechanics</cite> (Cambridge University Press). The course has its own order, and the explanations and animations are its own. SI units throughout.</p>
  <p><a href="https://professornano.me">professornano.me</a><a href="https://www.youtube.com/@professornano">YouTube channel</a><a href="https://www.linkedin.com/in/tony-low-4b470851">LinkedIn</a></p>
</footer>
<script src="assets/katex/katex.min.js"></script>
<script src="assets/site.js"></script>
</body>
</html>
'''
(ROOT / 'index.html').write_text(re.sub(r'\n{3,}', '\n\n', page))

# ---------------------------------------------------------------- README.md, the front page on GitHub
anchor = lambda s: re.sub(r'[^\w\- ]', '', s.lower()).replace(' ', '-')
md = lambda s: s.replace('|', r'\|')


def md_links(n):
    a = [f'[Video]({watch(n)})'] if watch(n) else []
    a.append(f'[Cheat sheet (PDF)]({pdf(n, "cheat_sheet")})')
    if n in sets: a.append(f'[Homework (PDF)]({pdf(n, "homework")})')
    if n in solved: a.append(f'[Solutions (PDF)]({pdf(n, "homework_solutions")})')
    return ' · '.join(a)


r = [f'''# {COURSE}

**A lecture course in 30 videos, from one electron at two slits to a gate for two qubits.**

By the end, you will look at Schrödinger's equation and see pictures, not symbols. Then you will use it to explain a flash memory, a laser and a qubit.

$$
i\\hbar\\frac{{d}}{{dt}}|\\psi\\rangle=H|\\psi\\rangle
$$

- **Who it is for:** senior undergraduates in physics and in electrical engineering. You need calculus, complex numbers and basic probability. No quantum mechanics yet.
- **How it teaches:** each video starts with something to watch and a prediction to make. Then comes one derivation, line by line, in bras and kets.
- **What you see:** animated waves, computed from Schrödinger's equation, in SI units throughout.
- **What you take away:** a cheat sheet for each video, and eight problems with worked solutions, free to download here.

**[Course website]({SITE})**{f" · **[Watch on YouTube](https://www.youtube.com/playlist?list={PLAYLIST})**" if PLAYLIST else ""} · [Cheat sheets](#cheat-sheets){" · [Homework](#homework)" if sets else ""}{" · [Labs](#labs)" if LABS else ""} · [All 30 lectures](#all-30-lectures) · [Textbook](#textbook) · [professornano.me](https://professornano.me)

## Meet Pico, Professor Nano's TA

<img src="images/pico.png" width="220" alt="Pico, a small round character with arrows for hair, round blue glasses, a plus sign for a nose, and a pencil almost as tall as he is">

Pico is the course's AI teaching assistant. Is a step unclear, or do you wonder "what if"? {ask} It helps if you give the minute in the video and say what you expected to happen.

{hours}

**Why "Pico"?** Pico means a trillionth, and nano means a billionth. So a pico is a thousand times smaller than a nano: the right size for Professor Nano's assistant. In a nanosecond, light travels 30 cm. In a picosecond, it travels 0.3 mm.

Pico can make mistakes, so say so in the comments if an answer looks wrong. If he isn't sure, he asks Professor Nano first. Comments are public: please leave out grades and private details.

## Cheat sheets

The key equations of a video, the symbols with their units, and numbers worth remembering. There is one for every lecture.
''']
for n, d in L.items():
    r.append(f'''### Video {n}. {d["name"]}

[![Cheat sheet for Video {n}, {d["name"]}](images/video_{n:02d}_cheat_sheet.png)]({pdf(n, "cheat_sheet")})

**[Open the Video {n} cheat sheet (PDF)]({pdf(n, "cheat_sheet")})**
''')
if sets:
    r.append(f'## Homework\n\nPen-and-paper problems on the ideas of each video{", with worked solutions in a separate file. Try the problems first" if solved else ""}.\n')
    r.append('\n'.join(['| Video | Homework |' + (' Solutions |' if solved else ''), '| --- | --- |' + (' --- |' if solved else '')]
                       + [f'| {n}. {L[n]["name"]} | [Homework {n} (PDF)]({pdf(n, "homework")}) |' + ((f' [Solutions {n} (PDF)]({pdf(n, "homework_solutions")}) |' if n in solved else ' |') if solved else '') for n in sets]) + '\n')
if LABS:
    r.append('## Labs\n\nInteractive labs that run in the browser, with nothing to install. Each one starts from an example of the lectures.\n')
    r.append('\n'.join(f'- **[Lab {b["n"]}: {b["name"]}]({SITE}labs/{b["file"]})**, for video{"s" if len(b["lectures"]) > 1 else ""} {numbers(b["lectures"])}. {b["readme"]}' for b in LABS) + '\n')
r.append('## All 30 lectures\n\n' + '\n'.join(['| Part | Videos | The question it answers |', '| --- | --- | --- |'] + [f'| [{k}. {name}](#{anchor(k + ". " + name)}) | {a}–{b} | {q} |' for k, name, a, b, q in PARTS]) + '\n')
for k, name, a, b, q in PARTS:
    r.append(f'### {k}. {name}\n\n' + '\n'.join(['| # | Lecture | Key idea | Headline equation |', '| --- | --- | --- | --- |']
             + [f'| {n} | **{L[n]["name"]}** <br> {md_links(n)} | {md(L[n]["idea"])} | {md(L[n]["cap"])} |' for n in range(a, b + 1)]) + '\n')
if len(online) < 30: r.append('The videos are on their way to YouTube, and each one gets its link here.\n')
r.append('## Textbook\n\nThe main textbook beside the course is A. F. J. Levi, *Applied Quantum Mechanics* (Cambridge University Press). The course has its own order, and the explanations and animations are its own.')
(ROOT / 'README.md').write_text('\n'.join(r) + '\n')
print(f'index.html and README.md written: 30 cheat sheets, {len(sets)} homework sets, {len(solved)} solutions shown, {len(online)} videos online, {len(LABS)} labs')
