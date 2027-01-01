/* 들머리 번호 확인.
   처음 한 번만 묻고, 맞으면 이 브라우저에 적어 두어 다음부터는 묻지 않는다.
   상징으로 두는 문이다. 페이지와 이 파일은 모두 공개되어 있고, 번호가 내용을 지켜 주지는 않는다.

   쓰는 법: 페이지의 <head>에서 다른 스크립트보다 먼저 부른다.
     <script src="../assets/gate.js"></script>
   이 파일을 읽지 못한 곳(폴더 하나만 떼어 다른 데서 열 때)에서는 묻지 않고 그대로 열린다.
   번호를 바꾸려면 아래 MARK를 새 번호의 지문으로 바꾼다. 지문은 브라우저 콘솔에서
     MathGate.mark('새번호')
   로 얻는다. MARK가 바뀌면 모두에게 한 번씩 다시 묻는다. */
(function () {
  'use strict';
  var KEY = 'math.gate.v1';
  var MARK = '1tzl6gt5p2i';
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
  function read() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function write(v) { try { localStorage.setItem(KEY, v); } catch (e) { /* 저장이 막힌 브라우저에서는 열 때마다 묻는다 */ } }

  window.MathGate = {
    mark: mark,
    lock: function () { try { localStorage.removeItem(KEY); } catch (e) {} location.reload(); }
  };
  if (read() === MARK) return;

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
      if (mark(v) === MARK) {
        write(MARK);
        root.classList.remove('gate-wait');
        box.remove();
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
