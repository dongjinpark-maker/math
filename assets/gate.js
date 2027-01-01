/* 들머리 번호 확인.
   처음 한 번만 묻고, 맞으면 이 브라우저에 적어 두어 다음부터는 묻지 않는다.
   상징으로 두는 문이다. 페이지와 이 파일은 모두 공개되어 있고, 번호가 내용을 지켜 주지는 않는다.

   번호는 사람을 가리는 데 쓴다. 사람마다 바뀌지 않는 칸 이름(id)이 있고, 번호는 그 칸을 여는 것일 뿐이다.
   기록은 칸 이름 아래에 남으므로 번호를 바꿔도 기록은 그대로다. 번호가 바뀌면 그 사람에게 한 번 다시 묻는다.
   여럿이 같은 번호를 쓸 수 있다. 번호만 넣으면 먼저 적힌 칸이 열리고, 보관 링크로 들어오면 링크 주인의 칸이 열린다(sync.js).
   아래 PEOPLE에는 칸 이름과 번호의 지문만 적는다. 누구의 칸인지와 번호 자체는 이 저장소에 두지 않는다.

   쓰는 법: 페이지의 <head>에서 다른 스크립트보다 먼저 부른다.
     <script src="../assets/gate.js"></script>
   그 뒤의 스크립트는 MathGate.id(들어온 사람의 칸 이름, 아직 번호를 넣지 않았으면 빈 글)를 읽는다.
   번호를 넣으면 페이지를 다시 열어 주므로, id가 빈 글일 때는 기록을 읽거나 쓰지 않으면 된다.
   이 파일을 읽지 못한 곳(폴더 하나만 떼어 다른 데서 열 때)에서는 묻지 않고 그대로 열린다. */
(function () {
  'use strict';
  var KEY = 'math.gate.v2';        // { id, mark }
  /* PEOPLE:BEGIN (손으로 고치지 않는다. 저장소 밖의 번호표에서 만들어 넣는다) */
  var PEOPLE = [
    { id: 'p1', mark: '1tzl6gt5p2i', label: '학습용' },
    { id: 'p2', mark: '1tzl6gt5p2i', label: '확인용' }
  ];
  /* PEOPLE:END */
  var root = document.documentElement;
  root.setAttribute('data-site', '1');   // 자료 목록으로 돌아가는 링크를 보이게 하는 표시

  function mark(s) {
    s = 'math:' + s;
    var h1 = 0xdeadbeef ^ 2028, h2 = 0x41c6ce57 ^ 2028;
    for (var i = 0, c; i < s.length; i++) {
      c = s.charCodeAt(i);
      h1 = Math.imul(h1 ^ c, 2654435761);
      h2 = Math.imul(h2 ^ c, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
  }
  function person(id) { return PEOPLE.filter(function (p) { return p.id === id; })[0] || null; }
  // 번호의 주인. 여럿이면 이 브라우저가 쓰던 칸(hint), 없으면 먼저 적힌 칸
  function byMark(m, hint) {
    var same = PEOPLE.filter(function (p) { return p.mark === m; });
    return same.filter(function (p) { return p.id === hint; })[0] || same[0] || null;
  }
  var hint = '';   // 번호가 바뀌어 다시 묻는 브라우저가 쓰던 칸
  function stores() { var a = []; try { a.push(localStorage); } catch (e) {} try { a.push(sessionStorage); } catch (e) {} return a; }
  function read() {
    var ss = stores(), i, o, p;
    for (i = 0; i < ss.length; i++) {
      try {
        o = JSON.parse(ss[i].getItem(KEY) || 'null');
        p = o && person(o.id);
        if (p && p.mark === o.mark) return p.id;
        if (p) hint = p.id;   // 번호가 바뀌었으면 지문이 달라져 여기서 걸리고, 다시 묻는다
      } catch (e) {}
    }
    try {   // 칸을 나누기 전(v1)에 들어온 브라우저: 그때 넣은 번호의 주인으로 잇는다
      p = byMark(localStorage.getItem('math.gate.v1'));
      if (p && write(p)) { localStorage.removeItem('math.gate.v1'); return p.id; }
    } catch (e) {}
    return '';
  }
  function write(p) {
    var v = JSON.stringify({ id: p.id, mark: p.mark }), ss = stores();
    for (var i = 0; i < ss.length; i++) {
      try { ss[i].setItem(KEY, v); if (ss[i].getItem(KEY) === v) return true; } catch (e) {}
    }
    return false;
  }

  var gate = window.MathGate = {
    id: '',
    label: '',                   // 칸의 쓰임(번호를 함께 쓸 때만 적혀 있다)
    legacyOwner: 'p1',   // 칸을 나누기 전에 이 주소에 남은 기록의 주인(그때는 번호가 하나였다)
    mark: mark,
    // 같은 번호를 쓰는 다른 칸들 [{ id, label }]
    others: function () {
      var me = person(gate.id);
      return me ? PEOPLE.filter(function (p) { return p.mark === me.mark && p.id !== me.id; }).map(function (p) { return { id: p.id, label: p.label || p.id }; }) : [];
    },
    // 같은 번호를 쓰는 다른 칸으로 옮긴다. 옮겼으면 true(부른 쪽이 페이지를 다시 연다)
    enter: function (id) { return gate.others().some(function (p) { return p.id === id; }) && write(person(id)); },
    lock: function () { stores().forEach(function (st) { try { st.removeItem(KEY); } catch (e) {} }); location.reload(); }
  };
  gate.id = read();
  gate.label = gate.id ? person(gate.id).label || '' : '';
  if (gate.id) return;

  root.classList.add('gate-wait');
  var css = document.createElement('style');
  css.textContent =
    'html.gate-wait{overflow:hidden}' +
    'html.gate-wait body{visibility:hidden}' +
    '.gate{visibility:visible;position:fixed;inset:0;z-index:1000;display:grid;place-items:center;padding:24px;' +
      'background:#f3f5f2;color:#1b2431;font-family:"IBM Plex Sans KR","Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif;line-height:1.6;word-break:keep-all}' +
    '.gate form{width:100%;max-width:340px;display:flex;flex-direction:column;gap:12px}' +
    '.gate h1{margin:0;font-family:"Noto Serif KR","Nanum Myeongjo","Batang",serif;font-size:1.6rem;line-height:1.3}' +
    '.gate p{margin:0;color:#5a6677}' +
    '.gate label{font-weight:600;margin-top:8px}' +
    '.gate input{font:inherit;color:inherit;font-size:1.25rem;letter-spacing:.2em;padding:10px 12px;border:1px solid #d5dbe1;border-radius:8px;background:#fff;width:100%}' +
    '.gate button{font:inherit;font-weight:600;padding:10px 12px;border:1px solid #1b2431;border-radius:8px;background:#1b2431;color:#f3f5f2;cursor:pointer}' +
    '.gate input:focus-visible,.gate button:focus-visible{outline:2px solid #0b5cad;outline-offset:2px}' +
    '.gate .gmsg{min-height:1.6em;color:#b3402a}' +
    '@media (prefers-color-scheme:dark){' +
      '.gate{background:#12161c;color:#e6eaf0}.gate p{color:#9ba7b6}' +
      '.gate input{background:#1a2029;border-color:#2d3743}' +
      '.gate button{background:#e6eaf0;border-color:#e6eaf0;color:#12161c}' +
      '.gate input:focus-visible,.gate button:focus-visible{outline-color:#84b9f6}.gate .gmsg{color:#f0a391}}';
  (document.head || root).appendChild(css);

  function open() {
    var box = document.createElement('div');
    box.className = 'gate';
    box.innerHTML =
      '<form autocomplete="off" novalidate>' +
        '<h1>수학 공부 자료</h1>' +
        '<p>처음 한 번만 번호를 확인합니다.</p>' +
        '<label for="gate-in">들어가는 번호</label>' +
        '<input id="gate-in" type="password" inputmode="numeric" autocomplete="off" maxlength="12" aria-describedby="gate-msg">' +
        '<button type="submit">들어가기</button>' +
        '<p class="gmsg" id="gate-msg" role="status"></p>' +
      '</form>';
    document.body.appendChild(box);
    var input = box.querySelector('input'), msg = box.querySelector('.gmsg');
    box.querySelector('form').addEventListener('submit', function (e) {
      e.preventDefault();
      var v = input.value.replace(/\s+/g, '');
      if (!v) { input.focus(); return; }
      var p = byMark(mark(v), hint);
      if (p) {
        if (write(p)) location.reload();   // 들어온 사람의 기록 칸으로 페이지를 다시 연다
        else msg.textContent = '이 브라우저는 저장이 막혀 있어 들어갈 수 없습니다. 보통 창에서 다시 열어 주세요.';
        return;
      }
      msg.textContent = '번호가 맞지 않습니다. 다시 적어 보세요.';
      input.select();
    });
    input.focus();
  }
  if (document.body) open();
  else document.addEventListener('DOMContentLoaded', open);
})();
