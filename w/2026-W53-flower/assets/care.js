// 꽃 관리: 첫 화면과 같은 사진 벽. 벌어진 칸에는 그 꽃의 물, 줄기, 두는 곳이 나온다
(() => {
  const grid = document.querySelector('#og-grid');
  const wall = WALL(grid, { label: '꽃 관리', fill: (p, li) => { wall.picture(p, li.dataset.id, li.dataset.name); p.details.replaceChildren(li.querySelector('template').content.cloneNode(true)); } });
  const at = wall.items.find((l) => '#' + l.id === location.hash); if (at) wall.show(at);
})();
