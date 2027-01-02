/* Orders tab: a frame with its own page (orders.html), loaded only when opened. No order data is in this public site. */
{
const bar = document.querySelector('.views .wrap'), home = document.getElementById('darazView');
const link = Object.assign(document.createElement('a'), {href: '#orders', id: 'v-orders', textContent: 'Orders'}); bar.append(link);
const view = Object.assign(document.createElement('div'), {id: 'ordersView', hidden: true}); document.body.append(view);
const size = () => { view.style.height = `calc(100dvh - ${bar.parentElement.offsetHeight}px)`; };
let was = false;
const show = () => {
  const on = location.hash === '#orders'; view.hidden = !on;
  if (on) {
    if (!view.firstChild) view.append(Object.assign(document.createElement('iframe'), {src: 'orders.html', title: 'Orders and payments', style: 'width:100%;height:100%;border:0;display:block'}));
    for (const id of ['darazView', 'reviewView', 'botView']) { const e = document.getElementById(id); if (e) e.hidden = true; }
    for (const a of document.querySelectorAll('.views a')) a.removeAttribute('aria-current'); link.setAttribute('aria-current', 'page'); document.title = 'Orders and payments'; size(); scrollTo(0, 0);
  } else { link.removeAttribute('aria-current'); if (was && !['#review', '#live'].includes(location.hash)) home.hidden = false; }
  was = on;
};
addEventListener('hashchange', show); addEventListener('resize', size); show();
}
