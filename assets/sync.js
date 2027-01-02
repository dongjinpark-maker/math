/* 보관함(기록 상자)과 기록을 맞춘다. gate.js 다음에, 자료의 스크립트보다 먼저 부른다.
     <script src="../assets/gate.js"></script>
     <script src="../assets/sync.js"></script>

   기록은 지금처럼 브라우저에 먼저 남고, 보관함에 닿을 때 상자에 올리고 받아 온다. 닿지 않으면 브라우저만으로 돈다.
   여섯 자리 번호는 상자를 열지 못한다. 상자는 사람마다 따로 받은 긴 열쇠(링크의 #k= 뒤 43자)로만 열린다.
   열쇠가 든 링크로 한 번 들어오면 이 브라우저에, 들어온 사람의 칸 이름 아래에 넣어 두고 주소창에서는 지운다.
   열쇠는 다시 꺼내 읽을 수 없는 형태로 둔다(IndexedDB의 CryptoKey). 저장소(localStorage)에는 「열쇠가 있다」는 표시만 남는다.
   열쇠가 있으면 자동 보관이 기본이다. 끄는 것은 쓰는 사람이 고른 때뿐이고, 꺼도 열쇠는 남아 링크 없이 다시 켠다.
   열쇠가 든 링크로 다시 들어오면 켜진다.
   링크의 주인(잠긴 칸에 적힌 이름)이 지금 칸과 다르면, 같은 번호를 쓰는 칸이면 그 칸으로 옮겨 가고 아니면 받지 않는다.
   그래서 열쇠는 늘 제 칸에만 있고, 두 사람의 기록이 섞이지 않는다.

   보관함의 주소는 바뀔 수 있다. 지금 주소는 같은 출처의 ENTRY 파일에 잠겨 올라오고, 열쇠로 자기 칸만 푼다.
   그 칸에 적힌 곳 가운데 주소가 /u/<이름>/ 으로 끝나는 것이 내 자리이고, 그 아래 box/math 가 이 사이트의 상자다.
   잠그는 형식은 그 파일을 올리는 쪽(v1)과 같아야 한다. 형식이 바뀌면 여기서는 「닿지 않음」이 된다.

   상자에는 글 한 덩이가 들어간다: { v: 1, who: 칸 이름, at: 올린 때, docs: { 자료 이름: 그 자료의 기록 } }
   자료는 MathSync.pull('자료 이름') 으로 받고 MathSync.push('자료 이름', 기록) 으로 올린다. 합치는 일은 자료가 한다.
   올릴 때는 마지막으로 받은 글의 지문(base)을 붙인다. 그사이 다른 기기가 고쳤으면 상자가 받지 않고(409) push 가 'stale' 을 돌려준다.
   그러면 자료는 다시 받아 합친 뒤 올린다. 그래서 늘 pull 한 다음 push 한다.

   내 자리에는 프로그램이 열려 있기도 하다(/u/<이름>/app/<프로그램>/). MathSync.app('프로그램') 이 그 주소를 돌려준다. */
(function () {
  'use strict';
  var gate = window.MathGate, who = gate && gate.id ? gate.id : '';
  var ENTRY = '/a/d.json';
  var LABEL = new TextEncoder().encode('alfred-entry/v1');
  var PLACE = /^(https:\/\/[^\s"'<>\/]+|http:\/\/(127\.0\.0\.1|localhost)(:\d+)?)\/u\/[A-Za-z0-9_-]{24,64}\/$/;
  var SLOT = 'box/math';
  var FLAG = who ? 'math.sync.v1.' + who : '';   // 열쇠 자체가 아니라 표시다. '1' 열쇠가 있고 자동 보관을 한다, '0' 열쇠는 있지만 사람이 껐다
  var subtle = window.crypto && window.crypto.subtle;
  var state = { key: false, on: false, ok: null, at: 0, other: false };   // key: 열쇠가 있다. on: 자동으로 보관한다. ok: null 아직 모름, true 닿았다, false 닿지 않는다. at: 마지막으로 맞춘 때. other: 다른 번호의 링크가 들어와 받지 않았다
  var watchers = [], url = '', whole = null, base = '', master = null;

  function keyFrom(text) {
    var t = String(text || '').trim(), m = /(?:^|[#&?])k=([A-Za-z0-9_-]+)$/.exec(t), k = m ? m[1] : t;
    return /^[A-Za-z0-9_-]{43}$/.test(k) ? k : null;
  }
  function flag() { try { return localStorage.getItem(FLAG); } catch (e) { return null; } }
  function setFlag(v) { try { v === null ? localStorage.removeItem(FLAG) : localStorage.setItem(FLAG, v); } catch (e) {} }
  function tell(ok) {
    state.key = !!(who && subtle && (master || flag()));
    state.on = state.key && flag() !== '0';
    if (ok !== undefined) { state.ok = ok; if (ok) state.at = Date.now(); }
    watchers.forEach(function (f) { try { f(state); } catch (e) {} });
  }
  // 열쇠를 넣어 두는 곳. 꺼낼 수 없는 형태 그대로 둔다.
  function vault(mode, work) {
    return new Promise(function (resolve, reject) {
      var req = indexedDB.open('math-sync', 1);
      req.onupgradeneeded = function () { req.result.createObjectStore('k'); };
      req.onerror = function () { reject(req.error); };
      req.onsuccess = function () {
        var db = req.result, tx = db.transaction('k', mode), out = work(tx.objectStore('k'));
        tx.oncomplete = function () { db.close(); resolve(out && out.result); };
        tx.onerror = function () { db.close(); reject(tx.error); };
      };
    });
  }
  // 새 열쇠는 먼저 대기 자리에 넣고(바로 다른 쪽으로 넘어가도 잃지 않게), 주인을 확인한 뒤에 쓴다.
  async function keep(text) {
    var key = await subtle.importKey('raw', unb64(text), 'HKDF', false, ['deriveBits']);
    try { await vault('readwrite', function (st) { return st.put(key, who + '.new'); }); } catch (e) {}
    return adopt(key);
  }
  async function adopt(key) {
    var mine = null;
    try { mine = await readEntry(key); } catch (e) {}          // 닿지 않으면 주인을 아직 모른다
    if (mine && mine.id && mine.id !== who && await moveTo(mine.id, key)) return new Promise(function () {});   // 페이지가 다시 열린다
    state.other = !!(mine && mine.id && mine.id !== who);
    if (state.other || !mine && master) {                      // 남의 링크거나, 모르는데 쓰던 열쇠가 있다: 쓰던 것을 그대로 쓴다
      if (state.other) { try { await vault('readwrite', function (st) { return st.delete(who + '.new'); }); } catch (e) {} }
      return false;
    }
    master = key; url = ''; whole = null; setFlag('1');
    // 넣어 두지 못하는 브라우저에서도 이번에 열려 있는 동안은 쓴다
    try { await vault('readwrite', function (st) { st.delete(who + '.new'); return st.put(key, who); }); } catch (e) {}
    return true;
  }
  // 같은 번호를 쓰는 다른 칸의 열쇠다: 그 칸에 넣고 그 칸으로 페이지를 다시 연다
  async function moveTo(id, key) {
    if (!gate.others().some(function (p) { return p.id === id; })) return false;
    try { await vault('readwrite', function (st) { st.delete(who + '.new'); return st.put(key, id); }); } catch (e) { return false; }
    if (!gate.enter(id)) return false;
    try { localStorage.setItem('math.sync.v1.' + id, '1'); } catch (e) {}
    location.reload();
    return true;
  }
  async function drop() {
    master = null; url = ''; whole = null; setFlag(null);
    try { await vault('readwrite', function (st) { st.delete(who + '.new'); return st.delete(who); }); } catch (e) {}
  }

  // 열쇠가 든 링크로 들어왔으면 주소창에서 바로 지우고 넣어 둔다. 번호를 넣기 전이면 그대로 둔다(넣은 뒤 다시 열릴 때 넣는다).
  function takeKey() {
    if (!who || !/^#k=/.test(location.hash)) return null;
    var k = keyFrom(location.hash);
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
    return k;
  }
  var arrived = takeKey();
  var ready = (async function () {
    if (!who || !subtle) return;
    try {
      var old = keyFrom(flag());                       // 열쇠를 글 그대로 적어 두던 때의 것이면 옮긴다
      var get = function (name) { return vault('readonly', function (st) { return st.get(name); }).catch(function () { return null; }); };
      master = (await get(who)) || null;
      if (arrived || old) await keep(arrived || old);
      else { var waiting = await get(who + '.new'); if (waiting) await adopt(waiting); }
      if (!master) setFlag(null);
      else if (flag() === null) setFlag('1');          // 열쇠가 있으면 자동 보관이 기본이다
    } catch (e) { if (!master) setFlag(null); }
    tell();
  })();
  // 이미 열려 있는 탭의 주소창에 링크를 넣으면 # 뒤만 바뀌고 페이지는 다시 돌지 않는다. 그때도 받는다.
  window.addEventListener('hashchange', function (e) {
    var k = takeKey();
    if (!k || !subtle) return;
    e.stopImmediatePropagation();
    ready.then(function () { return keep(k); }).then(function (done) { tell(done ? null : undefined); }, function () {});
  });

  function unb64(text) {
    var s = String(text).replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    var bin = atob(s), out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  function b64(bytes) {
    var bin = '';
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  async function derive(master, info, bits) {
    return new Uint8Array(await subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: LABEL, info: new TextEncoder().encode(info) }, master, bits));
  }
  // 잠긴 파일 + 열쇠 → 내 칸에 적힌 것, 없으면 null
  async function openSlot(doc, master) {
    if (!doc || doc.v !== 1 || !Array.isArray(doc.slots)) return null;
    var tag = await derive(master, 'slot', 128), label = b64(tag);
    var slot = doc.slots.filter(function (s) { return s && s.t === label; })[0];
    if (!slot) return null;
    var key = await subtle.importKey('raw', await derive(master, 'enc', 256), 'AES-GCM', false, ['decrypt']);
    var aad = new Uint8Array(LABEL.length + tag.length);
    aad.set(LABEL, 0); aad.set(tag, LABEL.length);
    var body = new Uint8Array(await subtle.decrypt({ name: 'AES-GCM', iv: unb64(slot.n), additionalData: aad }, key, unb64(slot.c)));
    return JSON.parse(new TextDecoder().decode(body.slice(2, 2 + ((body[0] << 8) | body[1]))));
  }
  async function readEntry(key) {
    var res = await fetch(ENTRY + '?t=' + Date.now(), { cache: 'no-store' });
    if (!res.ok) throw new Error('주소 파일 ' + res.status);
    return openSlot(await res.json(), key);
  }
  async function find() {
    await ready;
    if (!master) throw new Error('열쇠 없음');
    var mine = await readEntry(master);
    if (mine && mine.id && mine.id !== who) {
      var stray = master;
      await drop();
      if (await moveTo(mine.id, stray)) return new Promise(function () {});
      state.other = true; throw new Error('다른 번호의 열쇠');
    }
    var hit = ((mine && mine.services) || []).filter(function (s) { return s && typeof s.url === 'string' && PLACE.test(s.url); })[0];
    if (!hit) throw new Error('자리 없음');
    return hit.url + SLOT;
  }
  // 주소를 모르거나 바뀌었으면 한 번 다시 찾아서 해 본다
  async function reach(work) {
    try {
      if (!url) url = await find();
      return await work(url);
    } catch (e) {
      url = await find();
      return await work(url);
    }
  }
  async function sha(bytes) {
    return Array.from(new Uint8Array(await subtle.digest('SHA-256', bytes))).map(function (b) { return b.toString(16).padStart(2, '0'); }).join('');
  }
  async function getWhole() {
    return reach(async function (u) {
      var res = await fetch(u, { cache: 'no-store' });
      if (!res.ok) throw new Error('받기 ' + res.status);
      var bytes = await res.arrayBuffer(), text = new TextDecoder().decode(bytes), doc = null;
      base = await sha(bytes);
      try { doc = text.trim() ? JSON.parse(text) : null; } catch (e) { doc = null; }
      return doc && typeof doc === 'object' && doc.docs && typeof doc.docs === 'object' ? doc : { v: 1, docs: {} };
    });
  }

  window.MathSync = {
    state: state,
    watch: function (f) { watchers.push(f); },
    ready: ready,                                    // 처음에 열쇠를 넣어 두는 일이 끝났을 때
    // 열쇠를 손으로 넣는다(받은 링크 전체나 열쇠만). 넣었으면 true, 다른 번호의 링크면 state.other 가 켜진다
    connect: async function (text) {
      var k = who && subtle && keyFrom(text);
      if (!k) return false;
      var done = false;
      try { done = await keep(k); } catch (e) {}
      tell(done ? null : undefined);
      return done;
    },
    // 자동 보관을 켜고 끈다. 열쇠는 그대로 둔다
    auto: function (on) { if (state.key) { setFlag(on ? '1' : '0'); tell(); } },
    forget: function () { var done = drop(); tell(null); return done; },   // 열쇠까지 지운다. 화면은 바로 바뀌고, 넣어 둔 열쇠는 이어서 지운다
    // 상자에서 이 자료의 기록을 받는다. 없거나 닿지 않으면 null
    pull: async function (name) {
      if (!state.key) return null;
      try { whole = await getWhole(); tell(true); return whole.docs[name] || null; }
      catch (e) { tell(false); return null; }
    },
    // 내 자리에 열려 있는 프로그램의 주소. 열려 있지 않거나 닿지 않으면 빈 글
    app: async function (name) {
      if (!state.key) return '';
      try {
        return await reach(async function (u) {
          var at = u.slice(0, -SLOT.length) + 'app/' + name + '/', res = await fetch(at, { method: 'HEAD', cache: 'no-store' });
          if (res.status === 404) return '';
          if (!res.ok) throw new Error('프로그램 ' + res.status);
          return at;
        });
      } catch (e) { return ''; }
    },
    // 방금 받은 것 가운데 다른 자료의 기록을 본다. 새로 받지 않는다
    peek: function (name) { return (whole && whole.docs[name]) || null; },
    // 이 자료의 기록을 상자에 올린다. 먼저 pull 로 받아 합친 것이어야 한다. 'ok', 'stale'(그사이 바뀌었다), 'fail'
    push: async function (name, record, leaving) {
      if (!state.key || !whole) return 'fail';
      try {
        var next = { v: 1, who: who, at: Date.now(), docs: Object.assign({}, whole.docs) };
        next.docs[name] = record;
        var body = JSON.stringify(next), code = 0;
        var send = async function (u) {
          // 글 그대로(text/plain) 보낸다. 미리 묻는 요청 없이 한 번에 간다.
          var res = await fetch(u + '?base=' + base, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: body, keepalive: !!leaving && body.length < 20000 });
          code = res.status;
          if (!res.ok && code !== 409) throw new Error('올리기 ' + code);
        };
        if (leaving) await send(url);                  // 떠나는 길이라 주소를 다시 찾을 틈이 없다
        else await reach(send);
        if (code === 409) { whole = null; return 'stale'; }
        whole = next; base = await sha(new TextEncoder().encode(body));
        tell(true); return 'ok';
      } catch (e) { tell(false); return 'fail'; }
    }
  };
  tell();
})();
