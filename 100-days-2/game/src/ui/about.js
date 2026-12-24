// About: who made the game and the credits, behind an "About" button at the bottom of the settings.
// Everything else (the land, trees, fish, boats, buildings, most animals and all the sounds) was made for this game.
const link = (href, text) => '<a href="' + href + '" target="_blank" rel="noopener" style="color:inherit;text-decoration:underline">' + text + '</a>';

const ABOUT = '<div class="about" style="margin:10px auto 0;max-width:440px;padding:10px 14px;border-radius:10px;background:rgba(0,0,0,.25);font-size:14px;line-height:1.55;text-align:left">' +
  '<b>100 Days of Fishing</b><br>' +
  'Made for Caspar.<br>' +
  'Built with ' + link('https://threejs.org', 'three.js') + '.<br>' +
  'Leaves, bark, wood and ground photographed by ' + link('https://ambientcg.com', 'ambientCG') + ' (CC0).<br>' +
  'The people stand and move on the skeleton of "Man" by ' + link('https://quaternius.com', 'Quaternius') + ' (CC0).<br>' +
  'Scout is "Shiba Inu" and the shark is "Shark", both by Quaternius (CC0), with new coats.<br>' +
  'The old photos in the museum are from the ' + link('https://www.slq.qld.gov.au', 'State Library of Queensland') + ', ' + link('https://commons.wikimedia.org', 'Wikimedia Commons') + ' and the National Library of Australia (public domain).<br>' +
  'The Djabugay words in the museum come from the State Library of Queensland (' + link('https://www.slq.qld.gov.au/sites/default/files/Djabugay%20Everyday%20Words.pdf', 'word list') + ', ' + link('https://creativecommons.org/licenses/by/3.0/au/', 'CC BY 3.0 AU') + '). The Guugu Yimithirr word "gangurru" comes from the ' + link('https://www.nma.gov.au/exhibitions/defining-symbols-australia/kangaroo', 'National Museum of Australia') + '.<br>' +
  'The real coast from Cairns to Cooktown is the Country of the Yidinji, Yirrganydji, Djabugay, Kuku Yalanji, Guugu Yimithirr and other peoples.<br>' +
  'Everything else was made for this game.<br><br>' +
  'The town, its islands and its people are made up. The fish rules come from the ' + link('https://www.qld.gov.au/recreation/activities/boating-fishing/rec-fishing/rules', 'Queensland Government') + ', and are simpler here. Check the real ones before you go fishing.' +
  '</div>';

document.addEventListener('click', e => {
  const el = e.target && e.target.closest && e.target.closest('[data-a="about"]');
  if (!el) return;
  e.stopPropagation();
  const open = el.nextElementSibling && el.nextElementSibling.classList.contains('about');
  if (open) el.nextElementSibling.remove(); else el.insertAdjacentHTML('afterend', ABOUT);
}, true);

export { ABOUT };
