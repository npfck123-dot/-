/* 소식 목록(news.html) 채널 탭: 누르면 그 채널 글만 보여줌
   주소에 ?channel=가맹 안내 처럼 붙이면 그 채널이 열린 상태로 시작 (블로그에서 채널로 바로 연결할 때) */
(function () {
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.news-tab'));
  var cards = Array.prototype.slice.call(document.querySelectorAll('.news-card'));
  var empty = document.getElementById('news-empty');
  if (!tabs.length) return;

  function show(channel, push) {
    var shown = 0;
    cards.forEach(function (card) {
      var match = !channel || card.getAttribute('data-channel') === channel;
      card.hidden = !match;
      if (match) {
        shown++;
        card.classList.add('is-in'); /* 스크롤 등장 효과를 기다리지 않고 바로 보이게 */
      }
    });
    tabs.forEach(function (tab) {
      var active = (tab.getAttribute('data-channel') || '') === (channel || '');
      tab.classList.toggle('is-active', active);
      if (active) tab.setAttribute('aria-current', 'page'); else tab.removeAttribute('aria-current');
    });
    if (empty) empty.hidden = shown > 0;
    if (push && window.history && history.replaceState) {
      var url = channel ? 'news.html?channel=' + encodeURIComponent(channel) : 'news.html';
      history.replaceState(null, '', url);
    }
  }

  tabs.forEach(function (tab) {
    tab.addEventListener('click', function (e) {
      e.preventDefault();
      show(tab.getAttribute('data-channel') || '', true);
      /* 휴대폰에서 고른 탭이 가로 목록 안에서 보이게 */
      if (tab.scrollIntoView) tab.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
    });
  });

  var start = '';
  try { start = new URLSearchParams(location.search).get('channel') || ''; } catch (err) { start = ''; }
  var known = tabs.some(function (t) { return (t.getAttribute('data-channel') || '') === start; });
  show(known ? start : '', false);
})();
