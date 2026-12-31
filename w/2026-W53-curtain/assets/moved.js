// 옛 주소를 새 쪽으로 넘긴다. 뒤에 붙은 #자리와 ?ax= 를 살려서 보낸다
(function () {
  var me = document.currentScript, to = me.dataset.to, map = JSON.parse(me.dataset.map || '{}'), id = location.hash.slice(1);
  var next = (map[id] || to).split('#');
  location.replace(next[0] + location.search + (next[1] ? '#' + next[1] : ''));
})();
