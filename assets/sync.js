/* 보관함(기록 상자)과 기록을 맞춘다. gate.js 다음에, 자료의 스크립트보다 먼저 부른다.
     <script src="../assets/gate.js"></script>
     <script src="../assets/sync.js"></script>

   기록은 지금처럼 브라우저에 먼저 남고, 보관함에 닿을 때 상자에 올리고 받아 온다. 닿지 않으면 브라우저만으로 돈다.
   여섯 자리 번호는 상자를 열지 못한다. 상자는 사람마다 따로 받은 긴 열쇠(링크의 #k= 뒤 43자)로만 열린다.
   열쇠가 든 링크로 한 번 들어오면 이 브라우저에, 들어온 사람의 칸 이름 아래에 적어 두고 주소창에서는 지운다.

   보관함의 주소는 바뀔 수 있다. 지금 주소는 같은 출처의 ENTRY 파일에 잠겨 올라오고, 열쇠로 자기 칸만 푼다.
   그 칸에 적힌 곳 가운데 주소가 /u/<이름>/ 으로 끝나는 것이 내 자리이고, 그 아래 box/math 가 이 사이트의 상자다.
   잠그는 형식은 그 파일을 올리는 쪽(v1)과 같아야 한다. 형식이 바뀌면 여기서는 「닿지 않음」이 된다.

   상자에는 글 한 덩이가 들어간다: { v: 1, who: 칸 이름, at: 올린 때, docs: { 자료 이름: 그 자료의 기록 } }
   자료는 MathSync.pull('자료 이름') 으로 받고 MathSync.push('자료 이름', 기록) 으로 올린다. 합치는 일은 자료가 한다. */
(function () {
  'use strict';
  var gate = window.MathGate, who = gate && gate.id ? gate.id : '';
  var ENTRY = '/a/d.json';
  var LABEL = new TextEncoder().encode('alfred-entry/v1');
  var PLACE = /^(https:\/\/[^\s"'<>\/]+|http:\/\/(127\.0\.0\.1|localhost)(:\d+)?)\/u\/[A-Za-z0-9_-]{24,64}\/$/;
  var SLOT = 'box/math';
  var KEYNAME = who ? 'math.sync.v1.' + who : '';
  var subtle = window.crypto && window.crypto.subtle;
  var state = { on: false, ok: null, at: 0 };   // on: 열쇠가 있다. ok: null 아직 모름, true 닿았다, false 닿지 않는다. at: 마지막으로 맞춘 때
  var watchers = [], url = '', whole = null;

  function keyFrom(text) {
    var t = String(text || '').trim(), m = /(?:^|[#&?])k=([A-Za-z0-9_-]+)$/.exec(t), k = m ? m[1] : t;
    return /^[A-Za-z0-9_-]{43}$/.test(k) ? k : null;
  }
  function readKey() { try { return keyFrom(localStorage.getItem(KEYNAME)); } catch (e) { return null; } }
  function tell(ok) {
    state.on = !!(who && subtle && readKey());
    if (ok !== undefined) { state.ok = ok; if (ok) state.at = Date.now(); }
    watchers.forEach(function (f) { try { f(state); } catch (e) {} });
  }

  // 열쇠가 든 링크로 들어왔으면 적어 두고 주소창에서 지운다. 번호를 넣기 전이면 그대로 둔다(넣은 뒤 다시 열릴 때 적는다).
  if (who && /^#k=/.test(location.hash)) {
    var got = keyFrom(location.hash);
    if (got) { try { localStorage.setItem(KEYNAME, got); } catch (e) {} }
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
  }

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
  async function openSlot(doc, keyText) {
    if (!doc || doc.v !== 1 || !Array.isArray(doc.slots)) return null;
    var master = await subtle.importKey('raw', unb64(keyText), 'HKDF', false, ['deriveBits']);
    var tag = await derive(master, 'slot', 128), label = b64(tag);
    var slot = doc.slots.filter(function (s) { return s && s.t === label; })[0];
    if (!slot) return null;
    var key = await subtle.importKey('raw', await derive(master, 'enc', 256), 'AES-GCM', false, ['decrypt']);
    var aad = new Uint8Array(LABEL.length + tag.length);
    aad.set(LABEL, 0); aad.set(tag, LABEL.length);
    var body = new Uint8Array(await subtle.decrypt({ name: 'AES-GCM', iv: unb64(slot.n), additionalData: aad }, key, unb64(slot.c)));
    return JSON.parse(new TextDecoder().decode(body.slice(2, 2 + ((body[0] << 8) | body[1]))));
  }
  async function find() {
    var key = readKey();
    if (!key) throw new Error('열쇠 없음');
    var res = await fetch(ENTRY + '?t=' + Date.now(), { cache: 'no-store' });
    if (!res.ok) throw new Error('주소 파일 ' + res.status);
    var mine = await openSlot(await res.json(), key);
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
  async function getWhole() {
    return reach(async function (u) {
      var res = await fetch(u, { cache: 'no-store' });
      if (!res.ok) throw new Error('받기 ' + res.status);
      var text = await res.text(), doc = null;
      try { doc = text.trim() ? JSON.parse(text) : null; } catch (e) { doc = null; }
      return doc && typeof doc === 'object' && doc.docs && typeof doc.docs === 'object' ? doc : { v: 1, docs: {} };
    });
  }

  window.MathSync = {
    state: state,
    watch: function (f) { watchers.push(f); },
    // 열쇠를 손으로 넣는다(받은 링크 전체나 열쇠만). 모양이 맞으면 true
    connect: function (text) {
      var k = who && keyFrom(text);
      if (!k) return false;
      try { localStorage.setItem(KEYNAME, k); } catch (e) { return false; }
      url = ''; whole = null; tell(null);
      return true;
    },
    forget: function () { try { localStorage.removeItem(KEYNAME); } catch (e) {} url = ''; whole = null; tell(null); },
    // 상자에서 이 자료의 기록을 받는다. 없거나 닿지 않으면 null
    pull: async function (name) {
      if (!state.on) return null;
      try { whole = await getWhole(); tell(true); return whole.docs[name] || null; }
      catch (e) { tell(false); return null; }
    },
    // 이 자료의 기록을 상자에 올린다. 올렸으면 true
    push: async function (name, record, leaving) {
      if (!state.on) return false;
      try {
        if (!whole) whole = await getWhole();
        whole.v = 1; whole.who = who; whole.at = Date.now(); whole.docs[name] = record;
        var body = JSON.stringify(whole);
        await reach(async function (u) {
          // 글 그대로(text/plain) 보낸다. 미리 묻는 요청 없이 한 번에 간다.
          var res = await fetch(u, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: body, keepalive: !!leaving && body.length < 20000 });
          if (!res.ok) throw new Error('올리기 ' + res.status);
        });
        tell(true); return true;
      } catch (e) { tell(false); return false; }
    }
  };
  tell();
})();
