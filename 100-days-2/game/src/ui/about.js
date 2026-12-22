// About: who made the game and the credits, behind an "About" button at the bottom of the settings.
// Credits go here as models are brought over from game 1 (its bears need one; the animals used so far are CC0).
const link = (href, text) => '<a href="' + href + '" target="_blank" rel="noopener" style="color:inherit;text-decoration:underline">' + text + '</a>';

const ABOUT = '<div class="about" style="margin:10px auto 0;max-width:440px;padding:10px 14px;border-radius:10px;background:rgba(0,0,0,.25);font-size:14px;line-height:1.55;text-align:left">' +
  '<b>100 Days 2</b><br>' +
  'Made for Caspar.<br>' +
  'Built with ' + link('https://threejs.org', 'three.js') + '.<br>' +
  'Leaves, bark, wood and ground photographed by ' + link('https://ambientcg.com', 'ambientCG') + ' (CC0).<br>' +
  'The people stand and move on the skeleton of "Man" by ' + link('https://quaternius.com', 'Quaternius') + ' (CC0).<br>' +
  'Scout is "Shiba Inu" and the shark is "Shark", both by Quaternius (CC0), with new coats.' +
  '</div>';

document.addEventListener('click', e => {
  const el = e.target && e.target.closest && e.target.closest('[data-a="about"]');
  if (!el) return;
  e.stopPropagation();
  const open = el.nextElementSibling && el.nextElementSibling.classList.contains('about');
  if (open) el.nextElementSibling.remove(); else el.insertAdjacentHTML('afterend', ABOUT);
}, true);

export { ABOUT };
