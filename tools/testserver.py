"""Nachgebauter Konto-Server zum Testen auf dem eigenen Rechner. Gehört nicht zur App, alles liegt nur im Arbeitsspeicher.

  python3 tools/testserver.py            startet auf http://127.0.0.1:8770

In der App (http://localhost:8765) in der Browser-Konsole einschalten und neu laden:
  localStorage.setItem('satzbuch.testserver', JSON.stringify({url:'http://127.0.0.1:8770', key:'test', operator:'Testbetrieb', mail:true, push:true}))

Einladungscodes: TEST1 bis TEST9. Code aus der "E-Mail": 123456.
Für den Coach zusätzlich chat:true eintragen. Die Antworten sind fest eingebaut, es wird nichts an Claude geschickt.
Benachrichtigungen (push:true) merkt sich der Testserver nur, er verschickt keine. {"dump":1} zeigt Geräte und Termine.
Für die Nährwerttabelle vom Foto label:true eintragen. Auch hier kommt immer dieselbe Testantwort, das Foto wird nicht gelesen.
/_test steuert den Server: {"chat":"ok|refusal|cut|error|drop|limit_user|limit_all|not_set_up"}, {"label":"ok|gap|unreadable|error|limit_user|limit_all|not_set_up"}, {"reset":1}, {"down":1}, {"expire":1} (Anmeldungen ungültig machen), {"dump":1}.
"""
import json, re, time, uuid
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from threading import Lock

LOCK, DB = Lock(), {}
def reset(): DB.update(users={}, state={}, access={}, refresh={}, invites={f'TEST{i}' for i in range(1, 10)}, down=False, confirm=False, log=[], chat='ok', label='ok', asked={}, last=None, foods={}, reports={}, consents={}, push={}, push_key='BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8')
reset()

class H(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def out(self, status, body=None):
        raw = b'' if body is None and status == 204 else json.dumps(body).encode()
        self.send_response(status)
        for k, v in {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*, authorization, apikey, content-type', 'Access-Control-Allow-Methods': 'GET, POST, PUT, OPTIONS', 'Content-Type': 'application/json', 'Content-Length': str(len(raw))}.items(): self.send_header(k, v)
        self.end_headers(); self.wfile.write(raw)
    def do_OPTIONS(self): self.out(200, {})
    def session(self, u):
        at, rt = uuid.uuid4().hex, uuid.uuid4().hex
        DB['access'][at] = u['id']; DB['refresh'][rt] = u['id']
        return {'access_token': at, 'refresh_token': rt, 'expires_in': 3600, 'user': {'id': u['id'], 'email': u['email']}}
    def handle_any(self):
        n = int(self.headers.get('Content-Length') or 0); b = json.loads(self.rfile.read(n) or b'{}'); p = self.path; chat = None
        with LOCK:
            if p == '/_test':
                if b.get('reset'): reset()
                if 'down' in b: DB['down'] = bool(b['down'])
                if 'confirm' in b: DB['confirm'] = bool(b['confirm'])
                if 'chat' in b: DB['chat'] = b['chat']
                if 'label' in b: DB['label'] = b['label']
                if 'push_key' in b: DB['push_key'] = b['push_key']
                if b.get('push_gone'): DB['push'].clear()
                if b.get('expire'): DB['access'].clear()
                if b.get('kill'): DB['access'].clear(); DB['refresh'].clear()
                if 'state' in b: DB['state'][b['uid']] = {'rev': b['rev'], 'data': b['state']}
                return self.out(200, {'state': DB['state'], 'users': list(DB['users']), 'log': DB['log'], 'last': DB['last'], 'foods': DB['foods'], 'reports': {k: list(v) for k, v in DB['reports'].items()}, 'consents': DB['consents'], 'push': DB['push']} if b.get('dump') else {})
            DB['log'].append(self.command + ' ' + p)
            if DB['down']: return self.out(503, {'message': 'down'})
            if self.headers.get('apikey') != 'test': return self.out(401, {'message': 'No API key'})
            err = lambda s, c, m='': self.out(s, {'error_code': c, 'msg': m})
            if p == '/auth/v1/signup':
                if b['email'] in DB['users']: return err(422, 'user_already_exists')
                if b['data']['invite'].upper() not in DB['invites']: return err(500, 'unexpected_failure', 'Database error saving new user')
                DB['invites'].discard(b['data']['invite'].upper())
                u = DB['users'][b['email']] = {'id': str(uuid.uuid4()), 'email': b['email'], 'pw': b['password'], 'ok': not DB['confirm']}; DB['consents'][u['id']] = {'at': time.time(), 'version': str(b['data'].get('consent_v', ''))[:20]}
                return self.out(200, self.session(u) if u['ok'] else {'id': u['id'], 'email': u['email']})
            if p.startswith('/auth/v1/token?grant_type=password'):
                u = DB['users'].get(b['email'])
                if not u or u['pw'] != b['password']: return err(400, 'invalid_credentials')
                return self.out(200, self.session(u)) if u['ok'] else err(400, 'email_not_confirmed')
            if p.startswith('/auth/v1/token?grant_type=refresh_token'):
                uid = DB['refresh'].pop(b['refresh_token'], None); u = next((x for x in DB['users'].values() if x['id'] == uid), None)
                return self.out(200, self.session(u)) if u else err(400, 'refresh_token_not_found')
            if p == '/auth/v1/recover': return self.out(200, {})
            if p == '/auth/v1/verify':
                u = DB['users'].get(b['email'])
                if not u or b['token'] != '123456': return err(403, 'otp_expired')
                u['ok'] = True; return self.out(200, self.session(u))
            uid = DB['access'].get((self.headers.get('Authorization') or '')[7:])
            if not uid: return self.out(401, {'code': 'PGRST301', 'message': 'JWT expired'})
            me = next((x for x in DB['users'].values() if x['id'] == uid), None)
            if p == '/auth/v1/user':
                if me['pw'] == b['password']: return err(422, 'same_password')
                me['pw'] = b['password']; return self.out(200, {'id': uid})
            if p.startswith('/auth/v1/logout'): return self.out(204)
            if p == '/functions/v1/chat': chat = uid, b
            if p == '/functions/v1/etikett':
                m, img = DB['label'], str(b.get('image', '')); DB['last'] = {'jpeg': img.startswith('/9j/'), 'len': len(img)}
                if m in ('error', 'not_set_up') or m.startswith('limit'): return self.out({'error': 502, 'not_set_up': 503}.get(m, 429), {'code': m})
                if m == 'unreadable': return self.out(200, {'readable': False})
                v = {'kcal': 381, 'protein': 33, 'carbs': 37, 'sugar': 3.4, 'fat': 12.1, 'fiber': 5.1, 'salt': 0.58}
                return self.out(200, {'readable': True, 'name': 'Testriegel', 'brand': 'Testmarke', 'unit': 'g', 'per100': {**v, **({'fat': None, 'salt': None} if m == 'gap' else {})}, 'portion': 55})
            row = DB['state'].get(uid)
            if p.startswith('/rest/v1/app_state'): return self.out(200, [{k: row[k] for k in (('rev', 'data') if 'data' in p else ('rev',))}] if row else [])
            if p == '/rest/v1/rpc/save_state':
                if not me: return self.out(409, {'code': '23503', 'message': 'foreign key'})
                if (b['p_base'] == 0) == bool(row) or (row and row['rev'] != b['p_base']): return self.out(200, None)
                DB['state'][uid] = {'rev': b['p_base'] + 1, 'data': b['p_data']}; return self.out(200, b['p_base'] + 1)
            if p.startswith('/rest/v1/shared_foods'):
                from urllib.parse import unquote
                q = unquote(p); vis = [f for f in DB['foods'].values() if not f['hidden']]
                cols = lambda f: {k: v for k, v in f.items() if k not in ('added_by', 'hidden', 'locked')}
                m = re.search(r'ean=eq\.(\d+)', q)
                if m: return self.out(200, [cols(f) for f in vis if f['ean'] == m.group(1)])
                m = re.search(r'name\.ilike\.\*(.*?)\*,', q); pat = re.compile('.*'.join(map(re.escape, m.group(1).split('*'))), re.I) if m else None
                return self.out(200, [cols(f) for f in vis if pat and (pat.search(f['name']) or pat.search(f['brand']))][:20])
            if p == '/rest/v1/rpc/food_share':
                f = {k[2:]: v for k, v in b.items()}; old = DB['foods'].get(f['ean'])
                if not re.match(r'^\d{8,14}$', f['ean']) or not 2 <= len(f['name'].strip()) <= 80 or not 0 <= f['kcal'] <= 930: return self.out(200, 'bad')
                if old and old['locked']: return self.out(200, 'locked')
                if old and old['added_by'] != uid and not old['hidden']: return self.out(200, 'exists')
                if old and old['hidden']: DB['reports'][f['ean']].discard(old['added_by'])
                f.update(added_by=uid, hidden=False, locked=False); DB['foods'][f['ean']] = f; DB['reports'].setdefault(f['ean'], set()); return self.out(200, 'ok')
            if p == '/rest/v1/rpc/food_report':
                f = DB['foods'].get(b['p_ean'])
                if not f: return self.out(200, 'gone')
                r = DB['reports'].setdefault(f['ean'], set()); r.add(uid)
                n = len(r - {f['added_by']})
                if n >= 2 or f['added_by'] == uid: f['hidden'] = True; f['locked'] = f['locked'] or n >= 2
                return self.out(200, 'ok')
            if p == '/rest/v1/rpc/push_key': return self.out(200, DB['push_key'])
            if p == '/rest/v1/rpc/push_save':
                if not re.match(r'^https://([a-z0-9-]+\.)*(push\.apple\.com|fcm\.googleapis\.com)/', b['p_endpoint']) or not re.match(r'^[\w-]{87}$', b['p_dh']) or not re.match(r'^[\w-]{22}$', b['p_secret']): return self.out(200, 'bad')
                old = DB['push'].get(b['p_endpoint']); keep = old['jobs'] if old and old['user'] == uid else {}
                DB['push'][b['p_endpoint']] = {'user': uid, 'tz': b['p_tz'], 'jobs': {**({'pause': keep['pause']} if 'pause' in keep else {}), **{j['kind']: j for j in b['p_list']}}}
                return self.out(200, 'ok')
            if p == '/rest/v1/rpc/push_rest':
                d = DB['push'].get(b['p_endpoint'])
                if not d or d['user'] != uid: return self.out(200, 'gone')
                if b['p_sec'] > 0: d['jobs']['pause'] = {'due': time.time() + b['p_sec'], 'title': b.get('p_title', 'Pause vorbei'), 'body': b['p_body']}
                else: d['jobs'].pop('pause', None)
                return self.out(200, 'ok')
            if p == '/rest/v1/rpc/push_off': DB['push'].pop(b['p_endpoint'], None); return self.out(204)
            if p == '/rest/v1/rpc/delete_me': DB['users'].pop(me['email'], None); DB['state'].pop(uid, None); DB['push'] = {k: v for k, v in DB['push'].items() if v['user'] != uid}; return self.out(204)
            if not chat: return self.out(404, {'message': 'not found'})
        self.chat(*chat) # ohne Sperre, weil die Antwort länger dauert
    def chat(self, uid, b):
        mode, DB['last'] = DB['chat'], b
        if mode.startswith('limit'): return self.out(429, {'code': mode})
        if mode == 'not_set_up': return self.out(503, {'code': mode})
        DB['asked'][uid] = DB['asked'].get(uid, 0) + 1
        text = ('Das ist eine **Testantwort** auf: ' + b['messages'][-1]['text'][:80] + '\n\nDrei Dinge helfen dir:\n- Bleib bei **14 kg**, bis alle Sätze sitzen\n- Lass noch 1 bis 2 Wiederholungen im Tank\n- Schlaf genug <b>nicht fett</b>\n\nWie fühlt sich der letzte Satz an?')
        self.send_response(200)
        for k, v in {'Access-Control-Allow-Origin': '*', 'Content-Type': 'application/x-ndjson; charset=utf-8'}.items(): self.send_header(k, v)
        self.end_headers()
        line = lambda o: (self.wfile.write((json.dumps(o, ensure_ascii=False) + '\n').encode()), self.wfile.flush())
        try:
            for i in range(0, len(text) if mode in ('ok', 'cut') else 40, 9): line({'t': text[i:i + 9]}); time.sleep(0.04)
            if mode != 'drop': line({'end': mode, 'left': 20 - DB['asked'][uid]})
        except OSError: DB['log'].append('chat abgebrochen')
    do_GET = do_POST = do_PUT = handle_any

if __name__ == '__main__': ThreadingHTTPServer(('127.0.0.1', 8770), H).serve_forever()
