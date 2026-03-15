javascript:(()=>{
  // ════════════════════════════════════════════════════════════
  //  세션 유지 북마클릿 (Session Keepalive Bookmarklet)
  //  북마클릿을 클릭하면 현재 사이트의 로그인 세션을 자동으로 유지합니다.
  //  작은 팝업 창이 열리며, 설정한 간격마다 서버에 요청을 보냅니다.
  //
  //  ⚠️ 주의: javascript: URL 에서 % 연산자 사용 불가
  //     브라우저가 북마클릿 URL 을 실행 전에 URL 디코딩하므로
  //     n%60 → n`60 (백틱) 으로 바뀌어 SyntaxError 발생
  //     → 나머지 연산은 반드시 n - Math.floor(n/60)*60 형태 사용
  // ════════════════════════════════════════════════════════════

  // 현재 사이트 정보 캡처 (팝업에 표시 + keepalive fetch 용)
  var site = window.location.hostname;
  var url  = window.location.href;

  // 간격 입력 (5~25분)
  var inp = prompt(
    '현재 사이트 [' + site + '] 의 로그인 세션을 자동으로 유지합니다.\n' +
    '세션 유지 간격을 분 단위로 입력하세요 (5~25분):',
    '25'
  );
  if (!inp) return;

  var MINS = parseFloat(inp) || 25;
  if (MINS < 0.01) MINS = 0.01;
  if (MINS > 25)   MINS = 25;
  var SECS = Math.round(MINS * 60);

  // 팝업 열기 (prompt 이후에 열어야 포커스 문제 없음)
  var p = window.open(
    'about:blank', 'bmrlKa',
    'width=300,height=90,top=20,left=20,resizable=no'
  );
  if (!p) {
    alert('팝업이 차단되었습니다. 이 사이트에서 팝업을 허용해 주세요.');
    return;
  }

  // 팝업 title 즉시 설정 (빈 창으로 보이지 않도록)
  p.document.title = '세션 유지 중 - ' + site;

  // 250ms 후에 body 조작 (팝업 document 가 완전히 준비된 후)
  setTimeout(function() {
    if (!p || p.closed) return;

    var pd = p.document;
    pd.title = '세션유지 - ' + site;
    pd.body.innerHTML = '';

    // 팝업 스타일
    pd.body.style.background   = '#111';
    pd.body.style.color        = '#8ec5ff';
    pd.body.style.fontFamily   = 'Consolas,monospace';
    pd.body.style.fontSize     = '12px';
    pd.body.style.padding      = '8px 14px';
    pd.body.style.display      = 'flex';
    pd.body.style.flexDirection= 'column';
    pd.body.style.gap          = '4px';

    // 사이트 이름 표시줄
    var info = pd.createElement('div');
    info.style.color     = '#aaa';
    info.style.fontSize  = '11px';
    info.textContent     = '세션 유지 대상: ' + site;

    // 카운트다운 + 중지 버튼 행
    var row = pd.createElement('div');
    row.style.display     = 'flex';
    row.style.alignItems  = 'center';
    row.style.gap         = '10px';

    var lbl = pd.createElement('span');

    var btn = pd.createElement('button');
    btn.textContent          = '중지';
    btn.style.border         = '0';
    btn.style.background     = '#b23b3b';
    btn.style.color          = '#fff';
    btn.style.padding        = '2px 9px';
    btn.style.borderRadius   = '5px';
    btn.style.cursor         = 'pointer';
    btn.style.fontFamily     = 'Consolas,monospace';
    btn.style.fontSize       = '11px';

    row.appendChild(lbl);
    row.appendChild(btn);
    pd.body.appendChild(info);
    pd.body.appendChild(row);

    // 카운트다운 상태
    var n = SECS;

    function fmt() {
      var m = Math.floor(n / 60);
      var s = n - m * 60;   // ← % 사용 금지 (URL 디코딩 이슈)
      return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
    }

    function upd() {
      var t = fmt() + '후 세션 갱신';
      lbl.textContent = t;
      pd.title = '[' + site + '] ' + t;
    }
    upd();

    // 메인 타이머 (popup.setInterval → 메인 창 이동해도 팝업 타이머 생존)
    var t2 = p.setInterval(function() {
      n--;
      if (n <= 0) {
        // fetch 로 서버에 요청 → 세션 타이머 리셋 (페이지 리로드 없음)
        try {
          var u = p.opener && !p.opener.closed
            ? p.opener.location.href
            : url;   // opener 가 닫혔거나 크로스오리진이면 원래 URL 사용
          fetch(u, { credentials: 'include' });
        } catch (e) {}
        n = SECS;   // 카운터 리셋
      }
      upd();
    }, 1000);

    // 중지 버튼
    btn.onclick = function() {
      p.clearInterval(t2);
      p.close();
    };

    // 팝업을 앞으로 가져오기
    p.focus();
  }, 250);
})();
