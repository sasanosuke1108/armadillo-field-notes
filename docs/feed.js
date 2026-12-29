'use strict';
let atlasFeedLoad;
function readAtlasFeed() {
  if (!atlasFeedLoad) {
    atlasFeedLoad = fetch(new URL('content/feed.json', document.baseURI), {cache:'no-cache'})
      .then(response => {
        if (!response.ok) throw Error('図鑑の追加データを取得できませんでした。');
        return response.json();
      }).catch(error => { atlasFeedLoad = undefined; throw error; });
  }
  return atlasFeedLoad;
}
function changePage(list, offset=0) {
  const items = list.slice(offset,offset+12);
  return {items,next:offset+items.length<list.length ? items.at(-1).cursor : null};
}
