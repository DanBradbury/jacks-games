"""Local tabletop tracker. Run with Python 3; no third-party dependencies."""
import datetime
import json
import os
from pathlib import Path
import posixpath
import re
import tempfile
from http.server import BaseHTTPRequestHandler, HTTPServer
from xml.dom import minidom
from xml.etree import ElementTree as ET
from zipfile import ZipFile

HERE = Path(__file__).resolve().parent
BOOK = HERE.parent / 'Hearthbound Playtest Master.xlsx'
PORT = 8765
ORIGIN = 'http://127.0.0.1:%d' % PORT
ASSETS = {'/': ('index.html', 'text/html'), '/app.js': ('app.js', 'text/javascript'),
          '/style.css': ('style.css', 'text/css'), '/enemies.jpg': ('enemies.jpg', 'image/jpeg')}
ASSETS.update({'/felt.jpg': ('felt.jpg', 'image/jpeg'), '/s01': ('s01.html', 'text/html'), '/battle.css': ('battle.css', 'text/css'),
               '/battle.mjs': ('battle.mjs', 'text/javascript'), '/arena.mjs': ('arena.mjs', 'text/javascript')})
for number in range(1, 16):
    face = 'faces/LC%03d.webp' % number
    ASSETS['/' + face] = (face, 'image/webp')
for hero in ('lyla', 'jack', 'brianna'):
    ASSETS['/'+hero+'.jpg'] = ('../gallery/'+hero+'.jpg', 'image/jpeg')
NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'


def parts(z):
    book = ET.fromstring(z.read('xl/workbook.xml'))
    rels = ET.fromstring(z.read('xl/_rels/workbook.xml.rels'))
    targets = {r.get('Id'): posixpath.normpath(posixpath.join('xl', r.get('Target'))).lstrip('/') for r in rels}
    paths = {s.get('name'): targets[next(v for k, v in s.attrib.items() if k.endswith('}id'))]
             for s in book.findall('.//{*}sheet')}
    strings = []
    if 'xl/sharedStrings.xml' in z.namelist():
        strings = [''.join(t.text or '' for t in si.iterfind('.//{*}t'))
                   for si in ET.fromstring(z.read('xl/sharedStrings.xml'))]
    return paths, strings


def rows(z, path, strings):
    result = {}
    for row in ET.fromstring(z.read(path)).findall('.//{*}sheetData/{*}row'):
        data = {}
        for c in row.findall('{*}c'):
            v = c.findtext('{*}v')
            if c.get('t') == 'inlineStr':
                v = ''.join(t.text or '' for t in c.iterfind('.//{*}t'))
            elif c.get('t') == 's' and v is not None:
                v = strings[int(v)]
            elif c.get('t', 'n') == 'n' and v is not None:
                v = float(v)
            if v is not None and v != '':
                data[re.match('[A-Z]+', c.get('r')).group()] = v
        result[int(row.get('r'))] = data
    return result


def catalog(book=BOOK):
    with ZipFile(book) as z:
        paths, strings = parts(z)
        def records(name, cols):
            return [[r.get(c) for c in cols] for i, r in rows(z, paths[name], strings).items()
                    if i >= 5 and r.get('A') is not None]
        return dict(scenarios=records('Scenarios', 'ABCDEFGHIJKP'), enemies=records('Enemies', 'ABCDEF'),
                    cards=records('Cards', 'ABCDEFGHI'+'MNO'), dice=records('Dice', 'ABC'),
                    rules=records('Start', 'AB'))


def filled(d, cols):
    return any(d.get(c) is not None for c in cols)


def update_cells(xml, updates):
    doc = minidom.parseString(xml)
    cells = {c.getAttribute('r'): c for c in doc.getElementsByTagNameNS(NS, 'c')}
    byrow = {int(r.getAttribute('r')): r for r in doc.getElementsByTagNameNS(NS, 'row')}
    for row, values in updates:
        parent = byrow[row]
        prefix = (parent.prefix + ':') if parent.prefix else ''
        for col, value in values.items():
            if value is None or value == '':
                continue
            addr = col + str(row)
            cell = cells.get(addr)
            if cell is None:
                cell = doc.createElementNS(NS, prefix+'c')
                cell.setAttribute('r', addr)
                later = next((c for c in parent.childNodes if c.nodeType == c.ELEMENT_NODE and
                              c.localName == 'c' and re.match('[A-Z]+', c.getAttribute('r')).group() > col), None)
                parent.insertBefore(cell, later)
            if cell.getElementsByTagNameNS(NS, 'f'):
                raise ValueError('Destination contains a formula. Check workbook layout.')
            for child in list(cell.childNodes):
                cell.removeChild(child)
            cell.setAttribute('t', 'str' if isinstance(value, str) else 'n')
            v = doc.createElementNS(NS, prefix+'v')
            v.appendChild(doc.createTextNode(str(value)))
            cell.appendChild(v)
    return doc.toxml(encoding='utf-8')


def save_run(d, book=BOOK):
    def check(ok, msg):
        if not ok:
            raise ValueError(msg)
    def locked():
        return book.with_name('~$'+book.name).exists()
    def fingerprint():
        st=book.stat()
        return st.st_ino, st.st_size, st.st_mtime_ns
    check(not locked(), 'Save and close the master in Excel, then click Save to workbook again. Your run is kept here.')
    before = fingerprint()
    rid = d['id']
    check(isinstance(rid,str) and re.fullmatch(r'HB-[a-zA-Z0-9-]{8,50}',rid),'Invalid run ID.')
    temp = None
    try:
        with ZipFile(book) as z:
            paths,strings = parts(z)
            logs = rows(z,paths['Log'],strings)
            rr = rows(z,paths['Rounds'],strings)
            if any(r.get('A') == rid for r in logs.values()):
                return rid
            def integer(x,low,high):
                return type(x) is int and low <= x <= high
            check(d['outcome'] in ['Win','Loss','Draw'] and all(integer(d[k],0,999) for k in ('family','enemy')), 'Check HP and outcome.')
            scenarios = rows(z,paths['Scenarios'],strings)
            scenario = next((r for r in scenarios.values() if r.get('A')==d['scenario']),None)
            check(scenario and scenario.get('P')==d['mode'],'Scenario or enemy mode has changed. Restore the original setup before saving.')
            rounds = d['rounds']
            check(isinstance(rounds,list) and 1<=len(rounds)<=12,'Expected 1–12 rounds.')
            for i,r in enumerate(rounds):
                check(r['familiarity'] in ['Known','Learning'] and r['coverage'] in ['Full','Partial'] and integer(r['seconds'],1,86400*7),'Check round details.')
                check(r['coverage']=='Full' or i==len(rounds)-1,'Only the final round may be partial.')
                face=r.get('die')
                check((face is None and (d['mode']=='Fixed' or r['coverage']=='Partial')) or
                      (d['mode']=='D6' and integer(face,1,6)),'Check recorded die rolls.')
            def slots(records,start,end,cols):
                return [n for n in range(start,end+1) if n in records and not filled(records[n],cols)]
            free=slots(logs,5,204,'ABCDEFGHIJKLM')
            space=slots(rr,5,404,'ABCDEFK')
            check(free and len(space)>=len(rounds),'The workbook has insufficient reserved rows.')
            focus=next((i for i,r in enumerate(rounds,1) if r.get('focus')),None)
            build = d.get('build', '0.2')
            check(build in ('0.2', '0.3', '0.4'), 'Unknown rules build.')
            values=[rid,(datetime.date.today()-datetime.date(1899,12,30)).days,build,d['scenario'],d.get('tester'),
                    d['outcome'],len(rounds),d['family'],d['enemy'],focus,sum(bool(r.get('idle')) for r in rounds),
                    d.get('setup'),d.get('notes')]
            updates={paths['Log']:update_cells(z.read(paths['Log']),[(free[0],dict(zip('ABCDEFGHIJKLM',values)))]),
                     paths['Rounds']:update_cells(z.read(paths['Rounds']),[(space[i],dict(zip('ABCDEFK',
                       [rid,i+1,r['familiarity'],r['seconds'],r['coverage'],r.get('die'),r.get('note')]))) for i,r in enumerate(rounds)])}
            # Mark cached scenario summaries and lookups for recalculation in Excel.
            wb=minidom.parseString(z.read('xl/workbook.xml'))
            calc=wb.getElementsByTagNameNS(NS,'calcPr')
            if calc:
                calc=calc[0]
            else:
                root=wb.documentElement
                calc=wb.createElementNS(NS,((root.prefix+':') if root.prefix else '')+'calcPr')
                extension = next((n for n in root.childNodes if n.localName == 'extLst'), None)
                root.insertBefore(calc, extension)
            calc.setAttribute('fullCalcOnLoad','1')
            updates['xl/workbook.xml']=wb.toxml(encoding='utf-8')
            with tempfile.NamedTemporaryFile(dir=book.parent,suffix='.xlsx',delete=False) as f:
                temp=Path(f.name)
            with ZipFile(temp,'w') as dest:
                for entry in z.infolist():
                    dest.writestr(entry, updates[entry.filename] if entry.filename in updates else z.read(entry))
        check(not locked() and before==fingerprint(),'Workbook changed during save. Close Excel and retry.')
        os.chmod(temp,book.stat().st_mode & 0o777)
        os.replace(temp,book)
        return rid
    finally:
        if temp and temp.exists():
            temp.unlink()


class Handler(BaseHTTPRequestHandler):
    def reply(self,status,data,mime='application/json'):
        if mime=='application/json':
            data=json.dumps(data).encode()
        self.send_response(status)
        self.send_header('Content-Type',mime)
        self.send_header('Content-Length',str(len(data)))
        self.send_header('Cache-Control','no-store')
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        if self.headers.get('Host')!=ORIGIN.split('//')[1]:
            return self.reply(403,{'error':'Local access only.'})
        if self.path=='/catalog':
            try:
                return self.reply(200,catalog())
            except Exception:
                return self.reply(409,{'error':'Could not read the master workbook. Check its filename and sheets.'})
        asset=ASSETS.get(self.path.split('?')[0])
        if not asset:
            return self.reply(404,{'error':'Unknown page.'})
        self.reply(200,(HERE/asset[0]).read_bytes(),asset[1])

    def do_POST(self):
        if self.path!='/report' or self.headers.get('Origin')!=ORIGIN or self.headers.get('Host')!=ORIGIN.split('//')[1]:
            return self.reply(403,{'error':'Local tracker only.'})
        try:
            size=int(self.headers.get('Content-Length','0'))
            if not 0<size<=64000:
                raise ValueError('Invalid report size.')
            rid=save_run(json.loads(self.rfile.read(size)))
            self.reply(200,{'saved':rid})
        except (ValueError,KeyError,TypeError,OSError) as e:
            self.reply(409,{'error':str(e)})

if __name__=='__main__':
    print('Tabletop tracker at '+ORIGIN,flush=True)
    HTTPServer(('127.0.0.1',PORT),Handler).serve_forever()
