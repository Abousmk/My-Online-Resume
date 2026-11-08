/* A live, step-by-step replay of the U SPORTS coaches database I built in 2025.
   Drawn in HTML from one clock (HTML Demo engine). Labels, headers and rows
   come from the real app (style.css, coaches.php, load-to-mysql.php) and its data. */
(() => {
  const el = document.getElementById('usdemo');
  if (!el || !window.HTMLDemo) return;
  const { mount, ease, held, glide } = window.HTMLDemo;
  const FR = (document.documentElement.lang || '').startsWith('fr');

  const UNIS = ['All universities', 'Algoma University', "Bishop's University", 'Cape Breton University', 'Carleton University', 'Dalhousie University', 'MacEwan University', 'Nipissing University'];
  const SPORTS = ['All sports', 'Basketball', 'Cross Country', 'Curling', 'Football', 'Hockey', 'Rugby', 'Soccer'];
  const BASKET = [['Basketball', 'Men', '1988-2008', 'Eddie Pomykala'], ['Basketball', 'Men', '2008-22', 'Rod Gilpin'], ['Basketball', 'Men', '2022-present', 'Matt McLean'], ['Basketball', 'Women', '1971-83', 'Wayne Hussey'], ['Basketball', 'Women', '1983-92', 'unknown'], ['Basketball', 'Women', '1992-93', 'Toni Kordic-Gass'], ['Basketball', 'Women', '1993-2007', 'Rod Gilpin'], ['Basketball', 'Women', '2007-15', 'Alex Perno'], ['Basketball', 'Women', '2015-16', 'Alex Perno/Craig Norman'], ['Basketball', 'Women', '2016-22', 'Craig Norman']];
  const SOCCER = [['Soccer', 'Women', '1990-2000', 'Sophie Gailloux'], ['Soccer', 'Women', '2000-2006', 'Michael Richardson'], ['Soccer', 'Women', '2006-2007', 'Darren Matthews'], ['Soccer', 'Women', '2007-13', 'Phil Ribaux'], ['Soccer', 'Women', '2013-14', 'Chris Hornibrook'], ['Soccer', 'Women', '2014-15', 'Amanda Dewy-Plante'], ['Soccer', 'Women', '2016-present', 'Paul Ballard']];
  const LOAD = [['University of Regina', 'Basketball', 'Men', '1968-1970', 'Stan Fisher'], ['University of Regina', 'Basketball', 'Men', '1970-71', 'Gene Rizak'], ['University of Regina', 'Basketball', 'Men', '1973-74', 'Gene Rizak'], ['University of Regina', 'Basketball', 'Men', '1977-78', 'Gene Rizak'], ['University of Regina', 'Basketball', 'Men', '1978-79', 'Mike Frisby'], ['University of Regina', 'Basketball', 'Men', '1979-80', 'Gene Rizak'], ['University of Regina', 'Basketball', 'Men', '1980-81', 'Craig Chamberlin'], ['University of Regina', 'Basketball', 'Men', '1981-82', 'Wes Stevenson'], ['University of Regina', 'Basketball', 'Men', '1982-83', 'Ken Murray']];
  const H_EN = ['University', 'Sport', 'Gender', 'Years', 'Coach Name'];
  const H_FR = ['Université', 'Sport', 'Sexe', 'Années', "Nom de l'entraîneur"];
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* the app's page at 1200 x 750: header, title, filters, table (positions fixed so the pointer can aim) */
  const page = ({ uni, sport, list, rows }) => `
    <div class="usd-app">
      <header class="usd-head"><span class="usd-logo">U <b>SPORTS</b></span>
        <span class="usd-langs"><span class="usd-btn" data-l="en">English</span><span class="usd-btn" data-l="fr">Français</span></span>
        <span class="usd-credit">Built by <b>Aboubakar Samake</b></span></header>
      <h1 class="usd-title">U SPORTS Coaches Database</h1>
      <div class="usd-sel usd-uni"><span>${esc(uni)}</span></div>
      <div class="usd-sel usd-sport"><span>${esc(sport)}</span></div>
      <div class="usd-sel usd-gen"><span>All genders</span></div>
      <div class="usd-search">Search</div>
      ${list ? `<ul class="usd-list usd-list-${list.k}">${list.items.map((x, i) => `<li data-i="${i}">${esc(x)}</li>`).join('')}</ul>` : ''}
      <table class="usd-table"><thead><tr>${H_EN.map(h => `<th>${h}</th>`).join('')}</tr></thead>
      <tbody>${rows.map(r => `<tr>${["Bishop's University", ...r].map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>
    </div>`;
  const loader = () => `
    <div class="usd-load">
      <h2>U Sports Coaches Table Update</h2>
      <p>Select the file to use:</p>
      <p><span class="usd-file">Choose File</span> <span class="usd-fname">No file chosen</span></p>
      <p><span class="usd-file usd-upd">Update the table</span></p>
      <div class="usd-result"><div class="usd-scroll">
        <p>Table: <b>coaches</b><br>Columns: 6 fields<br>File size: 47296 bytes<br>Table size: 864 rows</p>
        <table><thead><tr><th>id</th><th>university</th><th>sport</th><th>gender</th><th>years</th><th>coach_name</th></tr></thead>
        <tbody>${LOAD.map(r => `<tr><td></td>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
        <p class="usd-ok">Upload successful. Table coaches updated.</p>
      </div>
    </div>`;

  /* show rows one after another from time a */
  const rowsIn = ($, t, a) => [...$('.usd-table tbody').children].forEach((tr, i) => { const k = ease(t, a + i * .07, a + i * .07 + .35); tr.style.opacity = k; tr.style.visibility = k ? 'visible' : 'hidden'; tr.style.transform = `translateY(${(1 - k) * 8}px)`; });
  const press = (node, on) => node && node.classList.toggle('usd-press', on);
  const listOpen = ($, t, a, b, pick, at) => {
    const L = $('.usd-list'); if (!L) return;
    const k = t >= a && t < b ? 1 : 0; L.style.opacity = k; L.style.visibility = k ? 'visible' : 'hidden';
    [...L.children].forEach((li, i) => li.classList.toggle('usd-hover', i === pick && t >= at));
  };

  const steps = [
    { id: 'uni', name: FR ? 'Choisir une université' : 'Pick a university', dur: 6.5,
      html: page({ uni: 'All universities', sport: 'All sports', list: { k: 'uni', items: UNIS }, rows: BASKET }),
      draw(t, $) {
        const CLICK1 = 1.1, PICK = 2.5, GO = 3.5;
        listOpen($, t, CLICK1 + .1, PICK + .1, 2, 1.9);
        $('.usd-uni span').textContent = t >= PICK + .1 ? "Bishop's University" : 'All universities';
        press($('.usd-search'), held(t, GO));
        rowsIn($, t, t >= GO + .1 ? GO + .15 : 99);
        return { cursor: glide(t, [[0, 0, 980, 640], [.3, 1.0, 400, 228], [1.6, 2.3, 390, 322], [2.8, 3.4, 915, 226], [4.4, 5.2, 1080, 700]], [CLICK1, PICK, GO]) };
      } },
    { id: 'sport', name: FR ? 'Filtrer par sport' : 'Filter by sport', dur: 6.5,
      html: page({ uni: "Bishop's University", sport: 'All sports', list: { k: 'sport', items: SPORTS }, rows: SOCCER }),
      draw(t, $) {
        const CLICK1 = 1.0, PICK = 2.3, GO = 3.3;
        listOpen($, t, CLICK1 + .1, PICK + .1, 7, 1.8);
        $('.usd-sport span').textContent = t >= PICK + .1 ? 'Soccer' : 'All sports';
        press($('.usd-search'), held(t, GO));
        rowsIn($, t, t >= GO + .1 ? GO + .15 : 99);
        return { cursor: glide(t, [[0, 0, 1080, 700], [.3, .9, 605, 228], [1.5, 2.1, 590, 452], [2.7, 3.2, 915, 226], [4.3, 5.1, 1080, 700]], [CLICK1, PICK, GO]) };
      } },
    { id: 'fr', name: FR ? 'Passer en français' : 'Switch to French', dur: 5.5,
      html: page({ uni: "Bishop's University", sport: 'Soccer', rows: SOCCER }),
      draw(t, $) {
        const CLICK = 1.2, on = t >= CLICK + .1;
        rowsIn($, t, -1);
        press($('[data-l="fr"]'), held(t, CLICK));
        $('.usd-title').textContent = on ? 'Base de données des entraîneurs U SPORTS' : 'U SPORTS Coaches Database';
        $('.usd-search').textContent = on ? 'Rechercher' : 'Search';
        $('.usd-gen span').textContent = on ? 'Tous les sexes' : 'All genders';
        [...$('.usd-table thead tr').children].forEach((th, i) => { th.textContent = on ? H_FR[i] : H_EN[i]; });
        const k = ease(t, CLICK + .1, CLICK + .5); $('.usd-title').style.opacity = .35 + .65 * (on ? k : 1);
        return { cursor: glide(t, [[0, 0, 1080, 700], [.2, 1.0, 1110, 40], [2.4, 3.2, 1000, 640]], [CLICK]) };
      } },
    { id: 'load', name: FR ? 'Mettre à jour par CSV' : 'Update from a CSV', dur: 7.5,
      html: loader(),
      draw(t, $) {
        const PICK = 1.0, FILE = 1.7, UPD = 2.8, SHOW = 3.0;
        press($('.usd-file'), held(t, PICK));
        press($('.usd-upd'), held(t, UPD));
        $('.usd-fname').textContent = t >= FILE ? 'usports_all_coaches.csv' : 'No file chosen';
        const r = $('.usd-result'); r.style.opacity = ease(t, SHOW, SHOW + .4);
        /* the page is long (864 rows): scroll to the message at the bottom */
        $('.usd-scroll').style.transform = `translateY(${-ease(t, 4.2, 5.6) * 120}px)`;
        $('.usd-ok').style.opacity = ease(t, 5.4, 5.8);
        return { cursor: glide(t, [[0, 0, 900, 600], [.2, .8, 70, 133], [1.9, 2.6, 80, 187], [3.4, 4.2, 900, 640]], [PICK, UPD]) };
      } }
  ];
  mount(el, { steps, tabs: ['localhost/usports'], label: FR ? 'Base de données des entraîneurs U SPORTS' : 'U SPORTS coaches database', stageClass: 'usd' });
})();
