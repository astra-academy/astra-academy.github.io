/* Formazione ASTRA – logica del sito · © 2026 dr. Jonathan D'Eugenio */
(function () {
  'use strict';
  const D = window.ASTRA, A = D.azienda;
  /* edizioni: sono pubblicate soltanto quelle con data di inizio non anteriore a oggi, in ordine di data */
  const OGGI = (() => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); })();
  const edFuture = () => D.edizioni.filter(e => e.data >= OGGI).sort((a, b) => a.data.localeCompare(b.data));
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const app = $('#app');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const intere = t => t.replace(/(?:parti )?\S*\d-\d\S*/g, '<span style="white-space:nowrap">$&</span>');  // numeri di norma con il trattino su una sola riga
  const euro = n => { const v = Math.round(Number(n) * 100) / 100, [i, d] = v.toFixed(2).split('.');
    return '€ ' + i.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (d !== '00' ? ',' + d : ''); };
  const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
  const MOD = {
    EL: { nome: 'E-learning', breve: 'E-learning', desc: 'Fruizione asincrona su piattaforma dedicata, con tracciamento dei tempi e degli esiti conforme allo standard SCORM' },
    VCS: { nome: 'Videoconferenza sincrona', breve: 'Videoconferenza', desc: 'Lezione sincrona con il docente, identificazione dei partecipanti e registrazione automatica delle presenze' },
    P: { nome: 'Aula', breve: 'Aula', desc: 'Didattica frontale presso la sede ASTRA o presso la sede del committente, previo accordo' }
  };
  const corso = id => D.corsi.find(c => c.id === id);
  const slug = c => c.titolo.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const urlCorso = c => 'corsi/' + slug(c) + '/';
  window.ASTRA_slug = slug;
  const amb = k => D.ambiti[k];

  /* ---------- Icone ---------- */
  const I = {
    freccia: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    orologio: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    cerca: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    carrello: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6.2"/><circle cx="10" cy="20" r="1.4"/><circle cx="17" cy="20" r="1.4"/></svg>',
    tel: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>',
    mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>',
    pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
    menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    su: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 14 6-6 6 6"/></svg>',
    ok: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5 10 17l9-10"/></svg>',
    info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg>',
    cestino: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>',
    laptop: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="5" width="16" height="11" rx="1.5"/><path d="M2 19h20"/></svg>',
    video: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="6" width="13" height="12" rx="2"/><path d="m16 10 5-3v10l-5-3"/></svg>',
    aula: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="3"/><path d="M3 20a5 5 0 0 1 10 0M14 5h7v8h-5"/></svg>',
    utenti: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3.2"/><path d="M3 20a6 6 0 0 1 12 0"/><circle cx="17" cy="9" r="2.4"/><path d="M16 14a5 5 0 0 1 5 5"/></svg>',
    calendario: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
    scudo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 4 6v6c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V6z"/><path d="m8.5 12 2.5 2.5 4.5-5"/></svg>',
    doc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/></svg>',
    campana: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 21h4"/></svg>',
    grafico: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20V4M4 20h16M8 16v-4M12 16V8M16 16v-6"/></svg>',
    lab: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 3h6M10 3v6L4.5 18.5A1.7 1.7 0 0 0 6 21h12a1.7 1.7 0 0 0 1.5-2.5L14 9V3"/><path d="M7 15h10"/></svg>'
  };

  /* ---------- Foto (srcset 1280 / 2560 / 3840) ---------- */
  function foto(slot, cls = '', sizes = '100vw', eager = false) {
    const f = D.foto[slot];
    if (!f) return '';
    const b = 'img/' + f.file;
    const ws = [640, 1024, 1600, 2560, 3840].filter(w => w <= (f.w || 2560));
    return `<picture><source type="image/webp" srcset="${ws.map(w => `${b}-${w}.webp ${w}w`).join(', ')}" sizes="${sizes}"><img class="${cls}" src="${b}-1280.jpg" srcset="${b}-1280.jpg 1280w, ${b}-2560.jpg 2560w" sizes="${sizes}" alt="${esc(f.alt)}" width="${f.w || 3840}" height="${f.h || 2160}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"></picture>`;
  }

  /* ---------- Carrello (memoria del browser, solo comodità) ---------- */
  const CK = 'astra-carrello-v1';
  /* corsi non acquistabili dal sito: la scheda riporta i soli contatti */
  const acquistabile = id => !['PONT'].includes(id);
  let cart = [];
  try { cart = JSON.parse(localStorage.getItem(CK) || '[]') || []; } catch (e) { cart = []; }
  cart = cart.filter(r => r && acquistabile(r.id) && D.corsi.some(c => c.id === r.id));
  if (D.avviso) { const av = document.createElement('div'); av.className = 'avviso-sito'; av.setAttribute('role', 'status'); av.textContent = D.avviso; app.parentNode.insertBefore(av, app); }
  const salva = () => { try { localStorage.setItem(CK, JSON.stringify(cart)); } catch (e) { } aggiornaBadge(); };
  function aggiungi(id, mod, qta, ed = null) {
    if (!acquistabile(id)) return;
    const r = cart.find(x => x.id === id && x.mod === mod && (x.ed || null) === (ed || null));
    if (r) r.qta += qta; else cart.push({ id, mod, qta, ed: ed || null });
    salva();
    toast(`${esc(corso(id).titolo)} aggiunto (${qta} ${qta > 1 ? 'posti' : 'posto'})`, '#/carrello', 'Vai al carrello');
  }
  function aggiornaBadge() {
    const n = cart.reduce((s, x) => s + x.qta, 0), b = $('#badge');
    if (!b) return;
    b.textContent = n; b.classList.toggle('on', n > 0);
    const bt = $('#badge-tab'); if (bt) { bt.textContent = n; bt.classList.toggle('on', n > 0); }
    $('#btn-carrello').setAttribute('aria-label', `Carrello, ${n} ${n === 1 ? 'posto' : 'posti'}`);
  }
  const SCONTI = (D.sconti && D.sconti.length ? D.sconti : [[20, 15], [10, 10], [5, 5]]).slice().sort((a, b) => b[0] - a[0]);
  const righeSconti = () => { const a = SCONTI.slice().reverse(); if (!a.length) return '<tr><td>qualsiasi numero</td><td class="c">—</td></tr>'; let r = a[0][0] > 1 ? `<tr><td>da 1 a ${a[0][0] - 1}</td><td class="c">—</td></tr>` : ''; a.forEach(([q, x], i) => { r += `<tr><td>${a[i + 1] ? 'da ' + q + ' a ' + (a[i + 1][0] - 1) : q + ' e oltre'}</td><td class="c">${x}%</td></tr>`; }); return r; };
  const testoSconti = () => SCONTI.length ? 'Sconti per più partecipanti: ' + SCONTI.slice().reverse().map(([q, s]) => 'da ' + q + ' sconto del ' + s + '%').join(', ') + ' (indicativo).' : '';
  const scontoPer = q => (SCONTI.find(([s]) => q >= s) || [0, 0])[1];
  /* prezzi per modalità e aule dedicate (listino.js) */
  const PM = (c, m) => (c.prezzi && c.prezzi[m] != null) ? c.prezzi[m] : c.prezzo;
  const AULA = D.aula || { minimo: 3, minimoVCS: 3, fasce: [[3, 0], [11, 10], [21, 15]] };
  const MVCS = AULA.minimoVCS != null ? AULA.minimoVCS : 3;
  /* condizioni di attivazione per modalità (solo le modalità ammesse dal corso, se indicato) */
  const attivazione = (c, cls = '') => { const mm = c ? c.mod : ['EL', 'VCS', 'P'], m = AULA.minimo;
    const r = [];
    if (mm.includes('EL')) r.push(['EL', 'E-learning', 'Sempre attivabile', 'L\'accesso è abilitato alla conferma del pagamento; il corso è fruito in autonomia, senza vincoli di data né numero minimo di iscritti.']);
    if (mm.includes('VCS')) r.push(['VCS', 'Videoconferenza sincrona', `Avvio con almeno ${MVCS} iscritti`, 'In difetto, la segreteria propone la prima edizione utile ovvero il rimborso integrale della quota versata.']);
    if (mm.includes('P')) r.push(['P', 'Aula, presso ASTRA o presso il committente', 'Svolgimento anche con un solo partecipante', `Con meno di ${m} partecipanti è dovuto un corrispettivo minimo pari a ${m} quote${c ? ` (${euro(PM(c, 'P') * m)} presso la sede ASTRA, ${euro(PM(c, 'PC') * m)} presso il committente)` : ''}.`]);
    return `<div class="attiva ${cls}">${r.map(([k, t, h, d]) => `<div class="attiva-r"><div class="attiva-t"><span class="chip ${k}">${k}</span><b>${t}</b></div><strong>${h}</strong><span>${d}</span></div>`).join('')}</div>`; };
  const NOMI_P = { EL: 'E-learning', VCS: 'Videoconferenza sincrona', P: 'Aula presso ASTRA (Teramo)', PC: 'Aula presso la sede del cliente' };
  const unPrezzo = c => { const v = Object.values(c.prezzi || {}); return !v.length || v.every(x => x === v[0]); };
  const tabellaPrezzi = c => `<table class="listino-mod"><tbody>${['EL', 'VCS', 'P', 'PC'].filter(m => c.prezzi && c.prezzi[m] != null).map(m => `<tr><td>${NOMI_P[m]}</td><td class="c">${euro(c.prezzi[m])}</td></tr>`).join('')}</tbody></table>`;
  const abilit = c => c.tipo === 'Abilitazione';
  const fasceAula = c => { const f = AULA.fasce.slice().sort((a, b) => a[0] - b[0]), m = AULA.minimo; let t = '';
    t += `<b>Edizioni riservate all'azienda</b>: `;
    if (abilit(c)) t += 'si applica la quota intera, senza riduzioni per numerosità, poiché nelle prove pratiche ogni gruppo di 6 discenti richiede un istruttore dedicato';
    else t += f.filter(x => x[1]).map(([n, x]) => 'riduzione del ' + x + '% da ' + n + ' partecipanti').join(', ');
    t += '.';
    if (c.mod.includes('P')) t += ' Per le sedi distanti oltre 100 km dalla sede ASTRA di Teramo, le spese di viaggio e il tempo di trasferimento del docente sono quotati nell\'offerta. Edizioni di sabato o festive: maggiorazione del 15%.';
    return t + ' <a href="#/condizioni">Condizioni Generali di Contratto</a>.'; };

  /* ---------- Toast ---------- */
  let tt;
  function toast(msg, href, lab) {
    const t = $('#toast');
    t.innerHTML = I.ok + `<span>${msg}</span>` + (href ? `<a href="${href}">${lab} →</a>` : '');
    t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 4200);
  }

  /* ---------- Componenti ---------- */
  const chips = mods => ['EL', 'VCS', 'P'].filter(m => mods.includes(m)).map(m =>
    `<span class="chip ${m}" title="${MOD[m].nome}">${m}</span>`).join('') + (mods.length === 1 && mods[0] === 'P' ? '<span class="chip aula-sola">Solo in aula</span>' : '');
  const RPF = D.rpf, telRPF = RPF.tel.replace(/\s/g, '');
  const nonAmmesse = c => ['EL', 'VCS'].filter(m => !c.mod.includes(m));
  const perNorma = c => (c.ambito === 'sicurezza' || c.id.startsWith('HACCP')) && !['ISO45', 'AUD45'].includes(c.id);
  const testoNonAmmesse = c => { const n = nonAmmesse(c); if (!n.length) return '';
    const norma = perNorma(c);
    return (n.length === 2 ? `E-learning e videoconferenza non sono ${norma ? 'ammessi dalla normativa' : 'previsti'}` : `${MOD[n[0]].nome} non è ${norma ? 'ammess' + (n[0] === 'EL' ? 'o' : 'a') + ' dalla normativa' : 'previst' + (n[0] === 'EL' ? 'o' : 'a') + ', in ragione delle esercitazioni pratiche'}`) +
      ' per questo corso. L\'erogazione avviene ' + (c.mod.includes('VCS') ? 'in videoconferenza sincrona oppure in aula' : 'in aula') +
      ', presso la sede ASTRA nelle date a calendario o presso la sede del cliente, previo accordo.'; };
  const SEZ = c => [['pres', 'Presentazione'], ['dest', 'Destinatari'], ['req', 'Requisiti'], ['obj', 'Obiettivi'], ['prog', 'Programma'], ['dati', 'Dati del corso'], ['met', 'Metodologia'], ['ver', 'Verifica'], ['att', 'Attestato'], ['doc2', 'Docenti']].concat(c.mod.includes('VCS') || c.mod.includes('EL') ? [['tec', 'Requisiti tecnici']] : []).concat([['ed', 'Edizioni']]);
  const ABIL = c => c.tipo === 'Abilitazione' || c.id === 'CONF';
  const NOTA_ORE = c => ABIL(c) ? 'Articolazione oraria conforme all\'Accordo Stato-Regioni del 17 aprile 2025. Il modulo pratico rispetta il rapporto istruttore/discenti di 1 a 6.'
    : ['AI-1', 'AI-2', 'AI-3'].includes(c.id) ? 'Ripartizione tra teoria ed esercitazioni pratiche conforme all\'Allegato III del D.M. 2 settembre 2021.'
    : ['PS-A', 'PS-BC'].includes(c.id) ? 'Articolazione in moduli A, B e C conforme agli Allegati 3 e 4 del D.M. 388/2003.'
    : 'La durata complessiva corrisponde a quella prevista dalla norma di riferimento; ove la norma non stabilisce la ripartizione oraria dei singoli moduli, questa è definita nel documento progettuale ASTRA.';
  const METODO = c => (ABIL(c) || c.mod.length === 1 && c.mod[0] === 'P'
    ? 'Lezioni frontali con supporti multimediali, alternate a esercitazioni pratiche svolte in presenza in condizioni di sicurezza, con attrezzature e dispositivi conformi.'
    : 'Metodo didattico interattivo, orientato al coinvolgimento dei partecipanti e alla discussione di casi di studio, con lezioni frontali, esercitazioni e confronto con il docente.')
    + ' Il numero massimo di partecipanti per edizione è di 30 per le sessioni teoriche. La lingua di erogazione è l\'italiano; per i lavoratori stranieri è preliminarmente accertata la comprensione della lingua.';
  const VERIFICA = c => 'L\'ammissione alla verifica finale è subordinata alla frequenza di almeno il 90% del monte ore. ' + (ABIL(c)
    ? 'Al termine del modulo teorico è somministrato un questionario a risposta multipla, il cui superamento consente l\'accesso al modulo pratico; la verifica finale consiste in una prova pratica e in un colloquio.'
    : ['AI-1', 'AI-2', 'AI-3', 'PS-A', 'PS-BC', 'QUOTA', 'PES'].includes(c.id) ? 'La verifica consiste in un test scritto e in una prova pratica.'
    : c.id === 'PONT' ? 'La verifica comprende un test intermedio, superato con almeno il 70% di risposte corrette, e una prova pratica finale.'
    : c.id === 'CSP' ? 'La verifica finale comprende un test, una simulazione e un colloquio.'
    : c.id.startsWith('RSPP-B-SP') ? 'La verifica finale comprende un test a risposta multipla, superato con almeno il 70% di risposte corrette, e una simulazione. Nei corsi in videoconferenza la verifica si svolge in diretta sulla piattaforma.'
    : 'La verifica consiste in un test a risposta multipla, superato con almeno il 70% di risposte corrette, oppure in un colloquio. Nei corsi in videoconferenza la verifica si svolge in diretta sulla piattaforma.');
  const ATTESTATO = c => c.ambito === 'haccp' && c.id.startsWith('HACCP') ? 'Al superamento della verifica finale è rilasciato l\'attestato di formazione previsto dalla disciplina della Regione Abruzzo, con validità triennale dalla data del rilascio.'
    : c.ambito === 'sicurezza' && !['ISO45', 'AUD45'].includes(c.id) ? 'Al superamento della verifica finale è rilasciato l\'attestato di frequenza con verifica dell\'apprendimento, emesso da AiFOS tramite ASTRA S.r.l., CFA – Centro di Formazione AiFOS, e registrato nel registro nazionale della formazione. L\'attestato ha validità su tutto il territorio nazionale ed è verificabile mediante QR code.'
    : 'Al superamento della verifica finale è rilasciato l\'attestato di frequenza con verifica dell\'apprendimento emesso da ASTRA S.r.l., verificabile mediante QR code.';
  const DOCENTI = c => c.ambito === 'sicurezza' ? 'I docenti possiedono i requisiti di qualificazione previsti dal Decreto Interministeriale 6 marzo 2013 e una documentata esperienza professionale nelle materie trattate.' + (ABIL(c) ? ' Gli istruttori delle esercitazioni pratiche possiedono esperienza professionale pratica almeno triennale nell\'uso delle attrezzature o nelle tecniche oggetto del corso.' : '')
    : 'I docenti sono professionisti del settore, tecnici e chimici con esperienza pluriennale nella consulenza e nelle attività del laboratorio accreditato ASTRA Studio Chimico Associato.';
  const boxRPF = (extra = '') => `<div class="box-rpf ${extra}"><span class="k">Corsi in aula presso il cliente</span>
      <span>Date, sede e numero di partecipanti si definiscono con un accordo preventivo. Contatta:</span>
      <b>${esc(RPF.nome)}</b><span class="r">Responsabile del Progetto Formativo (RPF)</span>
      <a class="btn btn-petrolio" href="tel:${telRPF}">${I.tel} ${RPF.tel}</a></div>`;
  const boxContatti = c => `<div class="box-rpf"><span class="k">Richiesta di informazioni</span>
      <span>Date, sede e numero di partecipanti si definiscono con un accordo preventivo. Contatta:</span>
      <b>${esc(RPF.nome)}</b><span class="r">Responsabile del Progetto Formativo (RPF)</span>
      <a class="btn btn-petrolio" href="tel:${telRPF}">${I.tel} ${RPF.tel}</a>
      <a class="btn btn-bordo" href="#/contatti?corso=${c.id}">${I.mail} Richiedi informazioni</a></div>`;
  const cardCorso = (c, i = 0) => {
    const a = amb(c.ambito);
    return `<a class="corso rivela ritardo-${i % 4}" href="${urlCorso(c)}">
      <span class="fascia" style="background:${a.colore}"></span>
      <div class="in">
        <div class="meta"><span class="chip amb" style="background:${a.colore}">${esc(a.nome)}</span><span class="codice">${c.id}</span></div>
        <h3>${esc(c.titolo)}</h3>
        <div class="chips">${chips(c.mod)}</div>
        <span class="ore">${I.orologio}${c.ore} ore · ${esc(c.tipo)}</span>
      </div>
      <div class="piede"><span class="prezzo">${unPrezzo(c) ? '' : '<small style="display:inline">da </small>'}${euro(c.prezzo)}<small>per partecipante · IVA esclusa</small></span><span class="freccia">${I.freccia}</span></div>
    </a>`;
  };
  /* immagine della pagina corso: alterna le varianti dell'area, diverse da quella della home */
  const fotoArea = c => { if (c.foto && D.foto[c.foto]) return c.foto; const v = [c.ambito + '2', c.ambito + '3'].filter(k => D.foto[k]); if (!v.length) return c.ambito;
    const i = D.corsi.filter(x => x.ambito === c.ambito).indexOf(c); return v[i % v.length]; };
  const testa = (titolo, sotto, briciola, slot, stile) => `
    <section class="testa-pagina${slot ? ' con-foto' : ''}"${stile ? ` style="${stile}"` : ''}>${slot ? foto(slot, 'sfondo', '100vw', true) : ''}
      <div class="wrap">
        <nav class="briciole" aria-label="Percorso"><a href="#/">Home</a><span aria-hidden="true">›</span>${briciola || `<b>${esc(titolo)}</b>`}</nav>
        <h1>${esc(titolo)}</h1>${sotto ? `<p>${sotto}</p>` : ''}
      </div>${slot && D.foto[slot] && D.foto[slot].credito ? `<span class="credito-foto">${esc(D.foto[slot].credito)}</span>` : ''}
    </section>`;
  const legendaMod = `<div class="legenda" aria-label="Legenda"><b>Legenda:</b>
    <span><span class="chip EL">EL</span> e-learning</span>
    <span><span class="chip VCS">VCS</span> videoconferenza sincrona</span>
    <span><span class="chip P">P</span> presenza</span>
    <span><span class="chip aula-sola">Solo in aula</span> e-learning e videoconferenza non ammessi</span></div>`;
  const dataBreve = s => { const d = new Date(s + 'T00:00'); return { g: d.getDate(), m: MESI[d.getMonth()].slice(0, 3), mese: MESI[d.getMonth()], a: d.getFullYear(), d }; };
  const periodo = e => { const d = dataBreve(e.data), f = dataBreve(e.fine); return e.data === e.fine ? dataLunga(e.data) : (d.m === f.m ? `dal ${d.g} al ${f.g} ${f.mese} ${f.a}` : `dal ${d.g} ${d.mese} al ${f.g} ${f.mese} ${f.a}`); };
  const dataLunga = s => { const d = dataBreve(s); return `${d.g} ${d.mese} ${d.a}`; };
  const statoPosti = n => n === 0 ? ['#EE0000', 'Esaurito'] : n <= 5 ? ['#FFC000', `Ultimi ${n} posti`] : ['#00B050', `${n} posti liberi`];

  /* ================= PAGINE ================= */
  const P = {};

  /* ---------- Home ---------- */
  P.home = () => {
    const prossime = edFuture().filter(e => e.posti > 0).slice(0, 4);
    const nCorsi = D.corsi.length;
    const anni = new Date().getFullYear() - 1981;
    const evid = ['PREP', 'DL', 'LAV-AGG', 'AI-2', 'CAMP-RIF', 'RENTRI', 'RSPP-AGG', 'CAR'].map(corso);
    return `
    <section class="hero" aria-label="Presentazione">
      ${['hero1', 'hero2', 'hero3'].filter(s => D.foto[s]).map((s, i) => `<div class="slide${i ? '' : ' on'}">${foto(s, '', '100vw', i === 0)}</div>`).join('')}
      <div class="wrap">
        <div>
          <span class="occhiello"><span>CFA – Centro di Formazione AiFOS<span class="citta"> · Teramo</span></span></span>
          <h1 class="slogan"><span class="marchio">Astra <span class="ac">Academy</span></span><span class="filetto" aria-hidden="true"></span><span class="claim">Alta formazione per la prevenzione, l'ambiente e l'energia</span></h1>
          <p class="sotto">Piattaforma accreditata per l'erogazione di percorsi formativi qualificati in materia di salute e sicurezza nei luoghi di lavoro, tutela ambientale, transizione energetica e igiene degli alimenti. La didattica è flessibile e fruibile in aula, in videoconferenza sincrona e in modalità e-learning, nel pieno rispetto dei quadri normativi di riferimento.</p>
          <form class="cerca-hero" role="search" id="cerca-hero">
            <label>${I.cerca}<span class="sr">Ricerca nel catalogo</span><input name="q" placeholder="Titolo o codice del corso" autocomplete="off"></label>
            <button class="btn btn-rosso">Cerca</button>
          </form>
          <div class="cta">
            <a class="btn btn-vetro" href="#/catalogo">Catalogo dei corsi ${I.freccia}</a>
            <a class="btn btn-vetro" href="#/aziende">Servizi per le aziende</a>
          </div>
        </div>
        <aside class="hero-card" aria-labelledby="h-prox">
          <h2 id="h-prox"><span class="live" aria-hidden="true"></span>Prossime edizioni</h2>
          ${prossime.length ? '' : '<p class="m" style="margin:6px 0 2px">Le nuove edizioni in aula e in videoconferenza sono in programmazione. I corsi in e-learning sono fruibili in qualsiasi momento.</p>'}
          <ol>${prossime.map(e => { const c = corso(e.corso), d = dataBreve(e.data); return `
            <li><a href="${urlCorso(c)}"><span class="data-box"><b>${d.g}</b><span>${d.m}</span></span>
              <span><span class="t">${esc(e.titolo || c.titolo)}</span><br><span class="m">${MOD[e.mod].breve} · ${esc(e.sede)} · ${c.ore} h</span></span></a></li>`; }).join('')}
          </ol>
          <a class="btn btn-vetro btn-s" style="margin-top:14px;width:100%" href="#/calendario">Calendario delle edizioni</a>
        </aside>
      </div>
      <div class="punti" role="tablist" aria-label="Immagini">${['hero1', 'hero2', 'hero3'].filter(s => D.foto[s]).map((s, i) => `<button role="tab" aria-label="Immagine ${i + 1}" class="${i ? '' : 'on'}" data-i="${i}"></button>`).join('')}</div>
    </section>

    <section class="banda-cerca" aria-labelledby="h-cerca"><div class="wrap"><h2 id="h-cerca">Ricerca dei corsi</h2>${cercaAvanzata()}</div></section>

    <section class="numeri" aria-label="ASTRA in numeri">
      <div class="wrap">
        <div class="numero rivela"><b data-conta="${anni}">0</b><span>anni di consulenza alle imprese, dal 1981</span></div>
        <div class="numero rivela ritardo-1"><b data-conta="${D.laboratorio.analisiAnno}" data-suffisso="+">0</b><span>analisi annue nel laboratorio accreditato</span></div>
        <div class="numero rivela ritardo-2"><b data-conta="${nCorsi}">0</b><span>corsi a catalogo in 4 aree tematiche</span></div>
        <div class="numero rivela ritardo-3"><b data-conta="3">0</b><span>modalità di erogazione: aula, videoconferenza, e-learning</span></div>
      </div>
    </section>

    <section class="sez">
      <div class="wrap">
        <div class="intest rivela"><div><span class="k">Le aree</span><h2>Aree formative</h2>
          <p>Formazione in materia di salute e sicurezza sul lavoro, tutela dell'ambiente, gestione dell'energia e igiene degli alimenti.</p></div>
          <a class="btn btn-bordo" href="#/catalogo">Catalogo completo ${I.freccia}</a></div>
        <div class="ambiti">${Object.entries(D.ambiti).map(([k, a], i) => `
          <a class="ambito rivela ritardo-${i}" href="#/catalogo?ambito=${k}">${foto(k, '', '(max-width:640px) 100vw, (max-width:1024px) 50vw, 25vw')}
            <div class="in"><span class="tag" style="background:${a.colore}">${D.corsi.filter(c => c.ambito === k).length} corsi</span>
              <h3>${esc(a.nome)}</h3><p>${esc(a.rif)}</p>
              <span class="vai">Consulta i corsi ${I.freccia}</span></div></a>`).join('')}
        </div>
      </div>
    </section>

    <section class="sez grigia">
      <div class="wrap">
        <div class="intest rivela"><div><span class="k">Didattica</span><h2>Modalità di erogazione</h2>
          <p>Per ciascun corso sono proposte esclusivamente le modalità di erogazione ammesse dalla normativa vigente.</p></div></div>
        <div class="modalita">
          ${[['EL', I.laptop, ['Accessibilità continuativa della piattaforma', 'Tracciamento della fruizione e verifica finale dell\'apprendimento', 'Tutoraggio didattico e assistenza tecnica']],
          ['VCS', I.video, ['Interazione sincrona con il docente', 'Identificazione dei partecipanti e registro elettronico delle presenze', 'Partecipazione da personal computer o tablet']],
          ['P', I.aula, ['Sede ASTRA di Teramo, nelle date a calendario', 'Sede del committente, previo accordo', `Edizioni presso il committente: ${RPF.tel}`]]].map(([m, ico, li], i) => `
          <article class="mod-card rivela ritardo-${i}"><span class="mod-ico">${ico}</span><span class="chip ${m}" style="width:max-content">${m}</span>
            <h3>${MOD[m].nome}</h3><p>${MOD[m].desc}.</p><ul>${li.map(x => `<li>${x}</li>`).join('')}</ul></article>`).join('')}
        </div>
      </div>
    </section>

    <section class="sez">
      <div class="wrap">
        <div class="intest rivela"><div><span class="k">Selezione</span><h2>Corsi in evidenza</h2></div>
          <a class="btn btn-bordo" href="#/catalogo">Catalogo completo ${I.freccia}</a></div>
        <div class="griglia home-evid">${evid.map(cardCorso).join('')}</div>
        ${legendaMod}
      </div>
    </section>

    <section class="sez grigia">
      <div class="wrap split">
        <div class="foto-tonda rivela">${foto('aziende', '', '(max-width:1024px) 100vw, 50vw')}
          ${SCONTI.length ? `<div class="flottante"><b>-${SCONTI[0][1]}%</b><span>riduzione a partire da ${SCONTI[0][0]} partecipanti, con assegnazione nominativa dei posti</span></div>` : ''}</div>
        <div class="rivela ritardo-1">
          <div class="intest" style="margin-bottom:0"><div><span class="k">Per le aziende</span><h2>Gestione centralizzata della formazione del personale</h2></div></div>
          <ul class="elenco-check">
            <li><span class="ico">${I.utenti}</span><div><b>Acquisto di più posti</b><span>L'azienda acquista i posti necessari e li assegna ai dipendenti indicandone nominativo e codice fiscale.</span></div></li>
            <li><span class="ico">${I.grafico}</span><div><b>Monitoraggio dell'avanzamento</b><span>Il referente aziendale verifica lo stato di avanzamento di ciascun partecipante e acquisisce gli attestati rilasciati.</span></div></li>
            <li><span class="ico">${I.campana}</span><div><b>Scadenzario degli obblighi formativi</b><span>Notifiche preventive a 120, 60 e 30 giorni dalla scadenza degli aggiornamenti obbligatori.</span></div></li>
          </ul>
          <div style="display:flex;gap:12px;flex-wrap:wrap;margin-top:30px"><a class="btn btn-rosso" href="#/aziende">Modalità del servizio</a><a class="btn btn-bordo" href="#/area-azienda">Dimostrazione dell'area azienda</a></div>
        </div>
      </div>
    </section>

    <section class="sez">
      <div class="wrap">
        <div class="intest rivela"><div><span class="k">Normativa</span><h2>Aggiornamenti normativi</h2></div><a class="btn btn-bordo" href="#/normativa">Tutti gli aggiornamenti ${I.freccia}</a></div>
        <div class="news">${D.news.slice(0, 3).map((n, i) => notizia(n, i)).join('')}</div>
      </div>
    </section>

    <section class="sez sez-cert" style="padding-top:72px;padding-bottom:72px">
      <div class="wrap">
        <div class="intest rivela"><div><span class="k">Qualità certificata</span><h2>Sistemi di gestione e accreditamenti</h2></div></div>
        <div class="cert">${certificazioni()}</div>
      </div>
    </section>

    <section class="sez" style="padding-top:72px">
      <div class="wrap"><div class="cta-banda rivela">${foto('cta', '', '100vw')}
        <div><h2>Piani formativi aziendali</h2><p>ASTRA effettua l'analisi dei fabbisogni formativi sulla base delle mansioni, della valutazione dei rischi e delle scadenze, e predispone un piano formativo dedicato, erogabile anche presso la sede del committente.</p></div>
        <div class="azioni"><a class="btn btn-bianco" href="#/contatti">Richiesta di preventivo</a><a class="btn btn-vetro" href="tel:${A.telefoni[0].replace(/\s/g, '')}">${I.tel} ${A.telefoni[0]}</a></div>
      </div></div>
    </section>`;
  };

  const notizia = (n, i = 0) => { const a = amb(n.area); return `
    <article class="notizia rivela ritardo-${i % 3}"><span class="area" style="color:${a.colore}">${esc(a.nome)}</span>
      <h3>${esc(n.titolo)}</h3><p>${esc(n.testo)}</p><span class="rif">Riferimento: ${esc(n.rif)}</span></article>`; };
  const certificazioni = () => [
    ['loghi/cert/certiquality-iso9001.png', 'UNI EN ISO 9001:2015', 'Sistema di gestione per la qualità', 'CISQ/CERTIQUALITY · cert. n. 3466'],
    ['loghi/cert/tuv-rheinland-iso14001-iso45001.jpg?v=2', 'UNI EN ISO 14001:2015', 'Sistema di gestione ambientale', 'TÜV Rheinland · cert. n. 01 104 2217518'],
    ['loghi/cert/tuv-rheinland-iso14001-iso45001.jpg?v=2', 'UNI ISO 45001:2018', 'Salute e sicurezza sul lavoro', 'TÜV Rheinland · cert. n. 01 213 2217518'],
    ['loghi/cert/mscert-pdr125.png', 'UNI/PdR 125:2022', 'Parità di genere', 'MSCert · cert. n. 68/PdR 125']].map(([img, t, d, e], i) => `<div class="rivela ritardo-${i}"><a class="cert-link" href="https://www.astrastudio.it/riconoscimenti/" target="_blank" rel="noopener" title="Apri le certificazioni sul sito ufficiale ASTRA"><span class="marchio"><img src="${img}" alt="Marchio di certificazione ${t} – ASTRA S.r.l." loading="eager"></span><b>${t}</b><span>${d}</span><span class="ente">${e}</span></a></div>`).join('');

  /* ---------- Destinatari e durate (ricerca avanzata) ---------- */
  const FIG = [
    ['lav', 'Lavoratori', /^LAV-/], ['prep', 'Preposti', /^PREP/], ['dir', 'Dirigenti', /^DIR$/], ['dl', 'Datori di lavoro / DL-SPP', /^(DL|DLSPP)$/],
    ['rspp', 'RSPP / ASPP', /^RSPP-/], ['rls', 'RLS', /^RLS$/], ['ai', 'Addetti antincendio', /^AI-/], ['ps', 'Addetti primo soccorso', /^PS-/],
    ['attr', 'Operatori di attrezzature (carrelli, PLE, gru, MMT)', /^(CAR|PLE|GRU|MMT)$/], ['quota', 'Lavori in quota e ambienti confinati', /^(QUOTA|CONF)$/],
    ['ele', 'Addetti ai lavori elettrici', /^PES$/], ['hse', 'HSE manager e tecnici della prevenzione', /^(ATEX|CHIM|CONF|FORM|REACH|RSPP-AGG)$/], ['form', 'Formatori per la sicurezza', /^FORM$/],
    ['amb', 'Responsabili e tecnici ambientali', /^(LEG-AMB|RA|RIF|RENTRI|CLASS|CAMP-RIF|CAMP-ACQ|EMI|MON-EMI|SCA|BON|REATI|REACH)$/],
    ['aud', 'Auditor e sistemi di gestione', /^(ISO14|AUD14|ISO50|ISO22)$/], ['ege', 'Energy manager ed EGE', /^(EGE|ISO50|DIAG|CER)$/], ['esg', 'Sustainability / ESG manager', /^(ESG|CFP)$/],
    ['ali', 'Alimentaristi', /^(HACCP|HACCP-AGG|ALL)$/], ['rhaccp', 'Responsabili HACCP e qualità alimentare', /^(HACCP-R|ISO22|ALL)$/]];
  const figDi = c => FIG.filter(f => f[2].test(c.id)).map(f => f[0]);
  const DUR = [['4', 'Fino a 4 ore', o => o <= 4], ['8', 'Da 5 a 8 ore', o => o > 4 && o <= 8], ['16', 'Da 9 a 16 ore', o => o > 8 && o <= 16], ['99', 'Oltre 16 ore', o => o > 16]];
  const cercaAvanzata = (dark) => `
    <form class="cerca-av${dark ? ' scura' : ''}" id="cerca-av" role="search" aria-label="Ricerca avanzata dei corsi">
      <label><span>Destinatari</span><select name="fig"><option value="">Tutte le figure</option>${FIG.map(f => `<option value="${f[0]}">${esc(f[1])}</option>`).join('')}</select></label>
      <label><span>Tipologia</span><select name="tipo"><option value="">Tutte le tipologie</option>${['Base', 'Aggiornamento', 'Abilitazione', 'Specialistico'].map(t => `<option>${t}</option>`).join('')}</select></label>
      <label><span>Area formativa</span><select name="ambito"><option value="">Tutte le aree</option>${Object.entries(D.ambiti).map(([k, a]) => `<option value="${k}">${esc(a.nome)}</option>`).join('')}</select></label>
      <label><span>Modalità di erogazione</span><select name="mod"><option value="">Tutte le modalità</option>${Object.entries(MOD).map(([k, m]) => `<option value="${k}">${esc(m.breve)}</option>`).join('')}</select></label>
      <label><span>Durata</span><select name="dur"><option value="">Qualsiasi</option>${DUR.map(d => `<option value="${d[0]}">${d[1]}</option>`).join('')}</select></label>
      <label class="q"><span>Parola chiave</span><input name="q" type="search" placeholder="Titolo, codice o norma"></label>
      <button class="btn btn-rosso">${I.cerca} Cerca</button>
    </form>`;

  /* ---------- Catalogo ---------- */
  let F = { ambito: [], mod: [], tipo: [], fig: [], dur: [], q: '', ord: 'rilevanza' };
  P.catalogo = (par) => {
    F = { ambito: par.ambito ? [par.ambito] : [], mod: par.mod ? [par.mod] : [], tipo: par.tipo ? [par.tipo] : [], fig: par.fig ? [par.fig] : [], dur: par.dur ? [par.dur] : [], q: par.q || '', ord: 'rilevanza' };
    const conta = (k, v) => D.corsi.filter(c => k === 'mod' ? c.mod.includes(v) : k === 'fig' ? figDi(c).includes(v) : k === 'dur' ? DUR.find(d => d[0] === v)[2](c.ore) : c[k] === v).length;
    const tipi = [...new Set(D.corsi.map(c => c.tipo))];
    return testa('Catalogo corsi', 'Offerta formativa completa, con indicazione della durata, delle modalità di erogazione ammesse dalla normativa e delle quote di partecipazione, consultabile per area tematica, modalità e tipologia.', null, 'aula') + `
    <div class="wrap filtri-wrap">
      <form class="filtri" id="filtri" aria-label="Filtri">
        <label class="campo">Cerca<input name="q" type="search" value="${esc(F.q)}" placeholder="Titolo o codice"></label>
        <button type="button" class="btn btn-bordo btn-s filtri-toggle" aria-expanded="false">Filtri: area, modalità, tipologia, durata, destinatari</button>
        <div class="filtri-corpo"><fieldset><legend>Area</legend>${Object.entries(D.ambiti).map(([k, a]) => `
          <label class="opz"><input type="checkbox" name="ambito" value="${k}" ${F.ambito.includes(k) ? 'checked' : ''}><span class="pallino" style="background:${a.colore}"></span>${esc(a.nome)}<span class="n">${conta('ambito', k)}</span></label>`).join('')}</fieldset>
        <fieldset><legend>Modalità</legend>${Object.entries(MOD).map(([k, m]) => `
          <label class="opz"><input type="checkbox" name="mod" value="${k}" ${F.mod.includes(k) ? 'checked' : ''}><span class="chip ${k}">${k}</span>${m.breve}<span class="n">${conta('mod', k)}</span></label>`).join('')}</fieldset>
        <fieldset><legend>Tipo</legend>${tipi.map(t => `
          <label class="opz"><input type="checkbox" name="tipo" value="${t}" ${F.tipo.includes(t) ? 'checked' : ''}>${t}<span class="n">${conta('tipo', t)}</span></label>`).join('')}</fieldset>
        <fieldset><legend>Durata</legend>${DUR.map(d => `
          <label class="opz"><input type="checkbox" name="dur" value="${d[0]}" ${F.dur.includes(d[0]) ? 'checked' : ''}>${d[1]}<span class="n">${conta('dur', d[0])}</span></label>`).join('')}</fieldset>
        <fieldset><legend>Destinatari</legend>${FIG.map(f => `
          <label class="opz"><input type="checkbox" name="fig" value="${f[0]}" ${F.fig.includes(f[0]) ? 'checked' : ''}>${esc(f[1])}<span class="n">${conta('fig', f[0])}</span></label>`).join('')}</fieldset>
        <button type="reset" class="btn btn-bordo btn-s">Reimposta i filtri</button></div>
      </form>
      <div>
        <div class="barra-risultati"><span class="n" id="n-ris" aria-live="polite"></span>
          <label class="ordina">Ordina per <select id="ord"><option value="rilevanza">Rilevanza</option><option value="prezzo">Quota crescente</option><option value="ore">Durata</option><option value="titolo">Titolo A–Z</option></select></label></div>
        <div class="griglia" id="ris"></div>
        ${legendaMod}
      </div>
    </div>`;
  };
  function filtraCatalogo() {
    const q = F.q.trim().toLowerCase();
    let l = D.corsi.filter(c =>
      (!F.ambito.length || F.ambito.includes(c.ambito)) &&
      (!F.mod.length || F.mod.some(m => c.mod.includes(m))) &&
      (!F.tipo.length || F.tipo.includes(c.tipo)) &&
      (!F.fig.length || figDi(c).some(f => F.fig.includes(f))) &&
      (!F.dur.length || DUR.some(d => F.dur.includes(d[0]) && d[2](c.ore))) &&
      (!q || (c.titolo + ' ' + c.id + ' ' + c.dest).toLowerCase().includes(q)));
    if (F.ord === 'prezzo') l.sort((a, b) => a.prezzo - b.prezzo);
    if (F.ord === 'ore') l.sort((a, b) => a.ore - b.ore);
    if (F.ord === 'titolo') l.sort((a, b) => a.titolo.localeCompare(b.titolo, 'it'));
    $('#n-ris').textContent = `${l.length} ${l.length === 1 ? 'corso' : 'corsi'}`;
    $('#ris').innerHTML = l.length ? l.map(cardCorso).join('') : `<div class="vuoto" style="grid-column:1/-1"><b>Nessun corso trovato.</b><br>Prova a togliere qualche filtro o <a href="#/contatti">chiedici un corso su misura</a>.</div>`;
    rivela();
  }
  function montaCatalogo() {
    const f = $('#filtri');
    const leggi = () => {
      const fd = new FormData(f);
      F.ambito = fd.getAll('ambito'); F.mod = fd.getAll('mod'); F.tipo = fd.getAll('tipo'); F.fig = fd.getAll('fig'); F.dur = fd.getAll('dur'); F.q = fd.get('q') || '';
      filtraCatalogo();
    };
    $('.filtri-toggle', f).addEventListener('click', e => { const o = f.classList.toggle('aperti'); e.currentTarget.setAttribute('aria-expanded', o); });
    f.addEventListener('input', leggi);
    f.addEventListener('submit', e => { e.preventDefault(); leggi(); });
    f.addEventListener('reset', () => setTimeout(leggi));
    $('#ord').addEventListener('change', e => { F.ord = e.target.value; filtraCatalogo(); });
    filtraCatalogo();
  }

  /* ---------- Dettaglio corso ---------- */
  P.corso = (par, id) => {
    const c = corso(id);
    if (!c) return P.nonTrovata();
    const a = amb(c.ambito);
    const ed = edFuture().filter(e => e.corso === c.id);
    const correlati = D.corsi.filter(x => x.ambito === c.ambito && x.id !== c.id).slice(0, 3);
    const primo = ['EL', 'VCS', 'P'].find(m => c.mod.includes(m));
    const edP = ed.filter(e => e.mod === 'P' && e.posti > 0), edV = ed.filter(e => e.mod === 'VCS' && e.posti > 0);
    return testa(c.titolo, `${esc(a.nome)} · ${c.ore} ore · ${esc(c.tipo)} · codice ${c.id}`,
      `<a href="#/catalogo">Catalogo</a><span aria-hidden="true">›</span><a href="#/catalogo?ambito=${c.ambito}">${esc(a.nome)}</a><span aria-hidden="true">›</span><b>${esc(c.titolo)}</b>`, fotoArea(c), c.fotoStile) + `
    <div class="wrap dettaglio">
      <div class="scheda">
        <nav class="indice-scheda" aria-label="Indice della scheda">${SEZ(c).map(([k, t]) => `<button type="button" data-sez="${k}">${t}</button>`).join('')}</nav>
        <section class="box rivela" id="s-pres"><h2>Presentazione del corso</h2><p>${esc(c.pres)}</p></section>
        <section class="box rivela" id="s-dest"><h2>Destinatari</h2><p>${esc(c.dest)}</p></section>
        <section class="box rivela" id="s-req"><h2>Requisiti di accesso</h2><p>${esc(c.req)}</p></section>
        <section class="box rivela" id="s-obj"><h2>Obiettivi del corso</h2><p>Il corso si pone l'obiettivo di:</p><ul class="elenco">${c.obj.map(o => `<li>${esc(o.charAt(0).toLowerCase() + o.slice(1))};</li>`).join('').replace(/;<\/li>$/, '.</li>')}</ul></section>
        <section class="box rivela" id="s-prog"><h2>Programma e articolazione oraria</h2>
          <div class="tab-wrap"><table class="t prog"><thead><tr><th>Modulo</th><th>Contenuti</th><th>Ore</th></tr></thead><tbody>
            ${c.moduli.map(m => `<tr><td><b>${esc(m.t)}</b></td><td><ul class="elenco stretto">${m.c.map(x => `<li>${intere(esc(x))}</li>`).join('')}</ul></td><td class="c"><b>${String(m.ore).replace(".", ",")}</b></td></tr>`).join('')}
            <tr class="totale"><td colspan="2"><b>Durata complessiva</b></td><td class="c"><b>${c.ore}</b></td></tr></tbody></table></div>
          <p class="nota-tab">${NOTA_ORE(c)}</p></section>
        <section class="box rivela" id="s-dati"><h2>Dati del corso</h2>
          <div class="tab-wrap"><table class="t"><tbody>
            <tr><th scope="row">Codice</th><td>${c.id}</td></tr>
            <tr><th scope="row">Area</th><td>${esc(a.nome)}</td></tr>
            <tr><th scope="row">Tipologia</th><td>${esc(c.tipo)}</td></tr>
            <tr><th scope="row">Durata</th><td>${c.ore} ore</td></tr>
            <tr><th scope="row">Modalità ammesse</th><td><div class="chips" style="display:flex;gap:6px;flex-wrap:wrap">${chips(c.mod)}</div></td></tr>
            ${nonAmmesse(c).length ? `<tr><th scope="row">${perNorma(c) ? 'Modalità non ammesse' : 'Modalità non previste'}</th><td>${nonAmmesse(c).map(m => MOD[m].nome).join(' e ')}</td></tr>` : ''}
            ${c.mod.includes('P') ? `<tr><th scope="row">Sede dell'aula</th><td>Sede ASTRA di Teramo nelle date a calendario, oppure presso la sede del cliente previo accordo preventivo (${esc(RPF.nome)}, ${esc(RPF.ruolo)}, tel. ${RPF.tel})</td></tr>` : ''}
            <tr><th scope="row">Aggiornamento</th><td>${c.agg === '—' ? 'Non previsto dalla normativa' : esc(c.agg)}</td></tr>
            <tr><th scope="row">Riferimenti normativi</th><td>${intere(esc(c.rif))}</td></tr>
          </tbody></table></div>${legendaMod}</section>
        <section class="box rivela" id="s-met"><h2>Metodologia didattica</h2><p>${METODO(c)}</p></section>
        <section class="box rivela" id="s-doc"><h2>Documentazione</h2><p>Ai partecipanti è fornito il materiale didattico in formato digitale. Per ogni edizione il soggetto formatore conserva il documento progettuale, il registro delle presenze, il verbale della verifica finale e copia degli attestati, per un periodo non inferiore a dieci anni.</p></section>
        <section class="box rivela" id="s-ver"><h2>Verifica dell'apprendimento</h2><p>${VERIFICA(c)}</p></section>
        <section class="box rivela" id="s-att"><h2>Attestato</h2><p>${ATTESTATO(c)}</p></section>
        <section class="box rivela" id="s-doc2"><h2>Docenti</h2><p>${DOCENTI(c)}</p></section>
        <section class="box rivela" id="s-gra"><h2>Valutazione del gradimento</h2><p>Al termine del corso è richiesto ai partecipanti di esprimere una valutazione sulla qualità dell'intervento formativo, sui contenuti, sui docenti e sull'organizzazione, mediante un questionario anonimo. Gli esiti sono utilizzati nel processo di miglioramento continuo del sistema di gestione per la qualità UNI EN ISO 9001.</p></section>
        ${c.mod.includes('VCS') || c.mod.includes('EL') ? `<section class="box rivela" id="s-tec"><h2>Requisiti tecnici</h2><ul class="elenco">
          ${c.mod.includes('VCS') ? `<li><b>Videoconferenza sincrona:</b> connessione Internet stabile (consigliata banda larga o fibra); computer o tablet dotato di webcam, microfono e uscita audio funzionanti. La webcam deve restare attiva per l'intera durata del corso ai fini dell'identificazione e del tracciamento della presenza; non è ammessa la partecipazione da smartphone.</li>` : ''}
          ${c.mod.includes('EL') ? `<li><b>E-learning:</b> computer o tablet con browser aggiornato e connessione Internet; la piattaforma registra tempi di fruizione, accessi ed esiti delle verifiche intermedie e finali.</li>` : ''}</ul></section>` : ''}
        ${['LAV-GEN','LAV-SPEC-B','LAV-SPEC-M','LAV-SPEC-A','LAV-AGG','PREP','PREP-AGG','DIR'].includes(c.id) ? `<section class="box rivela"><h2>Formazione in azienda</h2><p>Il corso può essere svolto anche presso la sede del cliente con il datore di lavoro come soggetto formatore e docenti ASTRA qualificati ai sensi del D.I. 6 marzo 2013 (Accordo Stato-Regioni 17/04/2025, Parte II, punto 2), previo accordo stipulato tra le parti. Referente: ${esc(RPF.nome)}, <a href="tel:${RPF.tel.replace(/\s/g, '')}">${RPF.tel}</a>. <a href="#/aziende">Dettagli della modalità</a>.</p></section>` : ''}
        <section class="box rivela" id="s-ed"><h2>Prossime edizioni</h2>${ed.length ? ed.map(edizione).join('') : `<p>Non sono presenti edizioni a calendario. ${c.mod.includes('EL') ? 'Il corso è fruibile in e-learning a decorrere dall\'iscrizione.' : '<a href="#/contatti?corso=' + c.id + '">È possibile richiedere la prossima data</a> presso la sede ASTRA, oppure un\'edizione presso la sede del cliente previo accordo preventivo (tel. ' + RPF.tel + ').'}</p>`}</section>
      </div>
      <aside>
        <form class="box acquisto" id="acquisto" data-id="${c.id}">
          <div class="top"><span class="prezzo" id="prezzo-mod">${euro(PM(c, primo))}<small>per partecipante · IVA esclusa · prezzo indicativo</small></span>${unPrezzo(c) ? '' : tabellaPrezzi(c)}</div>
          <div class="corpo">
            ${!acquistabile(c.id) ? boxContatti(c) : ''}<fieldset style="border:0;margin:0;padding:0"><legend class="b" style="color:var(--petrolio);margin-bottom:10px">Modalità</legend>
              ${testoNonAmmesse(c) ? `<div class="avviso giallo" style="margin-bottom:10px">${I.info}<span>${testoNonAmmesse(c)}</span></div>` : ''}
              <div class="scelte">${['EL', 'VCS'].filter(m => c.mod.includes(m)).map(m => `
                <label class="scelta"><input type="radio" name="mod" value="${m}" ${m === primo ? 'checked' : ''}>
                  <span><span class="t">${MOD[m].nome}</span><span class="d">${MOD[m].desc}</span></span></label>${m === 'VCS' ? `
                <div class="date-aula" id="date-vcs">${edV.length ? `<label class="campo">Data dell'edizione<select name="edv">${edV.map(e => `<option value="${e.data}">${periodo(e)} · ${esc(e.orario)}</option>`).join('')}<option value="">Altra data, da concordare</option></select></label>`
                  : `<p>Nessuna edizione in videoconferenza a calendario: la segreteria propone la prima data utile al raggiungimento del numero minimo di iscritti.</p><input type="hidden" name="edv" value="">`}</div>` : ''}`).join('')}
                ${c.mod.includes('P') ? `
                <label class="scelta"><input type="radio" name="mod" value="P" ${primo === 'P' ? 'checked' : ''}>
                  <span><span class="t">In aula presso ASTRA</span><span class="d">Sede ASTRA di Teramo, nelle date a calendario</span></span></label>
                <div class="date-aula" id="date-aula">${edP.length ? `<label class="campo">Data dell'edizione<select name="ed">${edP.map(e => `<option value="${e.data}">${periodo(e)} · ${esc(e.orario)}</option>`).join('')}<option value="">Altra data, da concordare</option></select></label>`
                  : `<p>Nessuna edizione in aula a calendario: la segreteria ti propone la prima data utile.</p><input type="hidden" name="ed" value="">`}</div>
                <label class="scelta"><input type="radio" name="mod" value="PC">
                  <span><span class="t">In aula presso la sede del cliente</span><span class="d">Previo accordo preventivo su date, sede e partecipanti</span></span></label>` : ''}
              </div></fieldset>
            ${!acquistabile(c.id) ? '' : `<div id="blocco-acq" style="display:flex;flex-direction:column;gap:16px">
            <div><span class="b" style="display:block;color:var(--petrolio);margin-bottom:10px" id="lbl-q">Numero di partecipanti</span>
              <div class="qta" role="group" aria-labelledby="lbl-q"><button type="button" data-d="-1" aria-label="Diminuisci">−</button><input name="qta" type="number" min="1" max="500" value="1" inputmode="numeric" aria-label="Partecipanti"><button type="button" data-d="1" aria-label="Aumenta">+</button></div></div>
            <div class="avviso blu">${I.info}<span id="nota-sconto">${testoSconti()}</span></div>
            ${c.nota ? `<div class="avviso giallo">${I.info}<span>${esc(c.nota)}</span></div>` : ''}
            <button class="btn btn-rosso" style="width:100%">${I.carrello} Aggiungi al carrello</button>
            </div>
            ${c.mod.includes('P') ? boxRPF('nascosto') : ''}`}
${c.mod.includes('EL') ? `<div class="box-prova" style="border:1px solid var(--linea, #D9E3E6);border-radius:14px;padding:16px 18px"><h3 class="tit-attiva" style="margin:0 0 6px">Prova gratuita in e-learning</h3><p style="margin:0 0 14px;font-size:13.5px;line-height:1.5">L'introduzione e il primo modulo del corso, con voce narrante, esercitazioni e verifiche identiche alla versione completa, senza registrazione.</p><a class="btn btn-bordo" style="width:100%" href="elearning/${c.id}/index.html" target="_blank" rel="noopener">Avvia la prova del corso</a></div>` : ''}
            <h3 class="tit-attiva">Condizioni di attivazione</h3>${attivazione(c, 'compatta')}
            <div class="avviso blu" style="margin-top:12px">${I.info}<span>${fasceAula(c)}</span></div>
          </div>
        </form>
      </aside>
    </div>
    ${correlati.length ? `<section class="sez grigia" style="padding-top:64px"><div class="wrap"><div class="intest"><div><span class="k">Nella stessa area</span><h2>Corsi correlati</h2></div></div><div class="griglia">${correlati.map(cardCorso).join('')}</div></div></section>` : ''}`;
  };
  /* scheda di un corso non acquistabile dal sito: restano l'indice, il prezzo per modalità e i contatti */
  function montaSoloContatti(f) {
    const c = corso(f.dataset.id), agg = () => { const m = (f.querySelector('input[name="mod"]:checked') || {}).value;
      const pz = $('#prezzo-mod'); if (pz) pz.firstChild.textContent = euro(PM(c, m)); const da = $('#date-aula'); if (da) da.hidden = m !== 'P'; };
    $$('.indice-scheda button').forEach(b => b.addEventListener('click', () => { const t = $('#s-' + b.dataset.sez); t && window.scrollTo({ top: t.getBoundingClientRect().top + scrollY - 150, behavior: 'smooth' }); }));
    $$('input[name="mod"]', f).forEach(r => r.addEventListener('change', agg)); agg();
    f.addEventListener('submit', e => e.preventDefault());
  }
  function montaCorso() {
    const f = $('#acquisto'); if (!f) return;
    if (!acquistabile(f.dataset.id)) return montaSoloContatti(f);
    const q = f.qta;
    const agg = () => { const n = Math.max(1, Math.min(500, parseInt(q.value) || 1)); q.value = n;
      const s = scontoPer(n), c = corso(f.dataset.id), m = (f.querySelector('input[name="mod"]:checked') || {}).value || 'VCS', u = PM(c, m);
      const pz = $('#prezzo-mod'); if (pz) pz.firstChild.textContent = euro(u);
      $('#nota-sconto').innerHTML = s ? `<b>Sconto ${s}%</b> per ${n} partecipanti: ${euro(u * n * (1 - s / 100))} invece di ${euro(u * n)} (IVA esclusa).` : testoSconti(); };
    $$('.qta button', f).forEach(b => b.addEventListener('click', () => { q.value = (parseInt(q.value) || 1) + +b.dataset.d; agg(); }));
    q.addEventListener('input', agg); q.addEventListener('change', agg);
    $$('.indice-scheda button').forEach(b => b.addEventListener('click', () => { const t = $('#s-' + b.dataset.sez); t && window.scrollTo({ top: t.getBoundingClientRect().top + scrollY - 150, behavior: 'smooth' }); }));
    const aggiornaMod = () => { const m = (f.querySelector('input[name="mod"]:checked') || {}).value;
      const da = $('#date-aula'); if (da) da.hidden = m !== 'P';
      const dv = $('#date-vcs'); if (dv) dv.hidden = m !== 'VCS';
      $('#blocco-acq').hidden = m === 'PC';
      const b = $('.box-rpf', f); if (b) b.classList.toggle('nascosto', m !== 'PC'); agg(); };
    const qp = new URLSearchParams((location.hash.split('?')[1]) || '');
    if (qp.get('mod')) { const r = f.querySelector(`input[name="mod"][value="${qp.get('mod')}"]`); if (r) r.checked = true;
      const sel = qp.get('mod') === 'P' ? f.ed : qp.get('mod') === 'VCS' ? f.edv : null; if (sel && sel.tagName === 'SELECT' && qp.get('ed')) sel.value = qp.get('ed'); }
    $$('input[name="mod"]', f).forEach(r => r.addEventListener('change', aggiornaMod)); aggiornaMod();
    f.addEventListener('submit', e => { e.preventDefault(); agg(); const m = f.querySelector('input[name="mod"]:checked').value;
      if (m === 'PC') return; aggiungi(f.dataset.id, m, parseInt(q.value), m === 'P' && f.ed ? f.ed.value : m === 'VCS' && f.edv ? f.edv.value : null); });
    $$('.edizione a[data-mod]').forEach(a => a.addEventListener('click', e => { e.preventDefault();
      const r = f.querySelector(`input[name="mod"][value="${a.dataset.mod}"]`); if (r) { r.checked = true; aggiornaMod(); }
      if (a.dataset.mod === 'P' && f.ed && a.dataset.data) f.ed.value = a.dataset.data;
      if (a.dataset.mod === 'VCS' && f.edv && a.dataset.data) f.edv.value = a.dataset.data;
      f.scrollIntoView({ behavior: 'smooth', block: 'center' }); }));
  }

  /* ---------- Calendario ---------- */
  const edizione = e => {
    const c = corso(e.corso), d = dataBreve(e.data), [col, lab] = statoPosti(e.posti), f = dataBreve(e.fine);
    return `<div class="edizione"><span class="data-box"><b>${d.g}</b><span>${d.m}</span></span>
      <div><h3>${esc(e.titolo || c.titolo)}</h3><div class="m"><span class="chip ${e.mod}">${e.mod}</span><span>${periodo(e)}</span><span>${esc(e.orario)}</span><span>${esc(e.sede)}</span><span>${c.ore} h</span></div></div>
      <span class="posti"><i style="background:${col}"></i>${lab}</span>
      ${!acquistabile(c.id) ? `<a class="btn btn-petrolio btn-s" href="#/contatti?corso=${c.id}">Richiedi informazioni</a>` : e.posti ? `<a class="btn btn-petrolio btn-s" href="#/corso/${c.id}?mod=${e.mod}&ed=${e.data}" data-mod="${e.mod}" data-data="${e.data}">Iscrizione</a>` : `<a class="btn btn-bordo btn-s" href="#/contatti?corso=${c.id}">Lista d'attesa</a>`}</div>`;
  };
  P.calendario = () => {
    const per = {};
    edFuture().forEach(e => { const d = dataBreve(e.data), k = `${d.mese} ${d.a}`; (per[k] = per[k] || []).push(e); });
    return testa('Calendario corsi', 'Edizioni programmate in aula e in videoconferenza sincrona. I corsi in e-learning non hanno date: sono fruibili in qualsiasi momento a decorrere dall\'abilitazione dell\'accesso.', null, 'hero3', '--pos:45% 58%;--posm:38% 55%') + `
    <div class="wrap" style="padding-top:28px;padding-bottom:96px">
      <h2 class="tit-attiva" style="font-size:22px">Condizioni di attivazione per modalità</h2>${attivazione()}
      <div class="avviso giallo" style="margin-top:12px">${I.info}<span>Date e disponibilità hanno carattere <b>indicativo</b> e sono confermate dalla segreteria all'atto dell'iscrizione.</span></div>
      <div class="legenda"><b>Legenda</b><span><i class="pt" style="background:#00B050"></i>posti disponibili</span><span><i class="pt" style="background:#FFC000"></i>ultimi posti (5 o meno)</span><span><i class="pt" style="background:#EE0000"></i>esaurito</span><span><span class="chip VCS">VCS</span>videoconferenza sincrona</span><span><span class="chip P">P</span>aula presso la sede ASTRA</span></div>
      ${Object.keys(per).length ? '' : '<div class="avviso" style="margin-top:18px">' + I.info + '<span>Al momento non sono presenti edizioni in programma: le nuove date sono pubblicate in questa pagina non appena fissate. I corsi in e-learning sono fruibili in qualsiasi momento.</span></div>'}
      ${Object.entries(per).map(([m, l]) => `<div class="mese rivela"><h2>${m.charAt(0).toUpperCase() + m.slice(1)}</h2>${l.map(edizione).join('')}</div>`).join('')}
    </div>`;
  };

  /* ---------- Carrello ---------- */
  let tipoCliente = 'azienda';
  P.carrello = () => {
    if (!cart.length) return testa('Carrello') + `<div class="wrap" style="padding:56px 24px 96px"><div class="vuoto"><b style="font-size:20px;color:var(--petrolio)">Il carrello è vuoto.</b><p style="margin:10px 0 20px">Selezionare un corso dal catalogo e indicare il numero di partecipanti.</p><a class="btn btn-rosso" href="#/catalogo">Consulta il catalogo</a></div></div>`;
    return testa('Carrello e richiesta d\'iscrizione', null) + `
    <div class="wrap carrello">
      <div>
        <div class="passi" aria-label="Passaggi"><span class="passo on"><b>1</b>Corsi</span><span class="passo on"><b>2</b>Dati</span><span class="passo"><b>3</b>Conferma</span></div>
        <div class="box" id="righe"></div>
        <form class="box" id="dati" style="margin-top:20px">
          <h2>Dati per l'iscrizione</h2>
          <div class="tipo-cliente" role="radiogroup" aria-label="Tipo di cliente" style="margin-bottom:18px">
            <label class="scelta"><input type="radio" name="tipo" value="azienda" ${tipoCliente === 'azienda' ? 'checked' : ''}><span><span class="t">Azienda o ente</span><span class="d">Fattura all'azienda, posti da assegnare</span></span></label>
            <label class="scelta"><input type="radio" name="tipo" value="privato" ${tipoCliente === 'privato' ? 'checked' : ''}><span><span class="t">Privato</span><span class="d">Iscrizione personale</span></span></label>
          </div>
          <div class="form-griglia" id="campi"></div>
          <div style="display:flex;flex-direction:column;gap:12px;margin-top:18px">
            <label class="spunta"><input type="checkbox" required name="privacy"><span>Dichiaro di aver preso visione dell'<a href="#/privacy">informativa sul trattamento dei dati personali</a>.</span></label>
            <label class="spunta"><input type="checkbox" required name="cond"><span>Accetto le <a href="#/condizioni" target="_blank">Condizioni Generali di Contratto</a> (prezzi e date da confermare da parte della segreteria).</span></label>
          </div>
          <div class="avviso blu" style="margin-top:18px">${I.info}<span>In questa anteprima la richiesta viene preparata come email alla segreteria. Il pagamento online (carta, bonifico, PayPal) sarà attivo nel portale definitivo.</span></div>
          <button class="btn btn-rosso" style="margin-top:18px">${I.mail} Invia la richiesta d'iscrizione</button>
        </form>
      </div>
      <aside class="box riepilogo acquisto" style="padding:0"><div class="top"><h2 style="color:#fff;font-size:20px;margin:0">Riepilogo</h2></div><div class="corpo" id="riep"></div></aside>
    </div>`;
  };
  const campiCliente = t => (t === 'azienda' ? [
    ['ragione', 'Ragione sociale', 'text', 1, 'tutta'], ['piva', 'Partita IVA', 'text', 1], ['cf', 'Codice fiscale azienda', 'text', 0],
    ['sdi', 'Codice destinatario SDI o PEC', 'text', 1], ['ateco', 'Codice ATECO', 'text', 0], ['ref', 'Referente', 'text', 1], ['email', 'Email', 'email', 1], ['tel', 'Telefono', 'tel', 1]
  ] : [
    ['nome', 'Nome e cognome', 'text', 1, 'tutta'], ['cf', 'Codice fiscale', 'text', 1], ['email', 'Email', 'email', 1], ['tel', 'Telefono', 'tel', 1], ['comune', 'Comune di residenza', 'text', 0]
  ]).map(([n, l, ty, r, cl]) => `<label class="campo ${cl || ''}"><span>${l}${r ? '' : ' <span style="font-family:var(--f);font-weight:400;color:var(--testo-3)">(facoltativo)</span>'}</span><input name="${n}" type="${ty}" ${r ? 'required' : ''} autocomplete="on"></label>`).join('');
  function calcoli() {
    const righe = cart.map(r => { const c = corso(r.id), lordo = PM(c, r.mod) * r.qta, s = scontoPer(r.qta); return { ...r, c, lordo, s, netto: lordo * (1 - s / 100) }; });
    const imp = righe.reduce((s, r) => s + r.netto, 0), lordo = righe.reduce((s, r) => s + r.lordo, 0);
    return { righe, lordo, sconto: lordo - imp, imp, iva: imp * .22, tot: imp * 1.22 };
  }
  function disegnaCarrello() {
    const k = calcoli();
    $('#righe').innerHTML = `<h2>Corsi selezionati</h2>` + k.righe.map((r, i) => `
      <div class="riga"><div><h3><a href="#/corso/${r.id}">${esc(r.c.titolo)}</a></h3><div class="m"><span class="chip ${r.mod}">${r.mod}</span>${r.mod === 'P' ? 'Aula presso ASTRA – ' + (r.ed ? dataLunga(r.ed) : 'data da concordare') : r.mod === 'VCS' ? MOD[r.mod].breve + ' – ' + (r.ed ? dataLunga(r.ed) : 'data da concordare') : MOD[r.mod].breve} · ${r.c.ore} h · ${euro(PM(r.c, r.mod))} a posto${r.s ? ` · <b style="color:var(--amb)">sconto ${r.s}%</b>` : ''}</div></div>
        <div class="qta" role="group" aria-label="Partecipanti"><button type="button" data-i="${i}" data-d="-1" aria-label="Diminuisci">−</button><input value="${r.qta}" data-i="${i}" type="number" min="1" aria-label="Partecipanti"><button type="button" data-i="${i}" data-d="1" aria-label="Aumenta">+</button></div>
        <b style="color:var(--petrolio);min-width:90px;text-align:right">${euro(r.netto)}</b>
        <button class="togli" data-x="${i}" aria-label="Rimuovi ${esc(r.c.titolo)}">${I.cestino}</button></div>`).join('');
    $('#riep').innerHTML = `<dl><dt>Partecipanti</dt><dd>${cart.reduce((s, x) => s + x.qta, 0)}</dd>
      <dt>Totale listino</dt><dd>${euro(k.lordo)}</dd>
      ${k.sconto ? `<dt>Sconto quantità</dt><dd style="color:var(--amb)">− ${euro(k.sconto)}</dd>` : ''}
      <dt>Imponibile</dt><dd>${euro(k.imp)}</dd><dt>IVA 22%</dt><dd>${euro(k.iva)}</dd>
      <dt class="tot">Totale</dt><dd class="tot">${euro(k.tot)}</dd></dl>
      <div class="avviso giallo">${I.info}<span>Prezzi <b>indicativi</b>. La segreteria conferma importi, eventuale esenzione IVA e date prima del pagamento.</span></div>`;
  }
  function montaCarrello() {
    if (!$('#righe')) return;
    disegnaCarrello();
    $('#campi').innerHTML = campiCliente(tipoCliente);
    $('#righe').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.x != null) { cart.splice(+b.dataset.x, 1); salva(); if (!cart.length) return route(); }
      else { const r = cart[+b.dataset.i]; r.qta = Math.max(1, r.qta + +b.dataset.d); salva(); }
      disegnaCarrello();
    });
    $('#righe').addEventListener('change', e => { if (e.target.dataset.i == null) return; cart[+e.target.dataset.i].qta = Math.max(1, parseInt(e.target.value) || 1); salva(); disegnaCarrello(); });
    $$('input[name="tipo"]').forEach(r => r.addEventListener('change', () => { tipoCliente = r.value; $('#campi').innerHTML = campiCliente(tipoCliente); }));
    $('#dati').addEventListener('submit', e => {
      e.preventDefault();
      const fd = new FormData(e.target), k = calcoli();
      const dati = [...fd.entries()].filter(([n]) => !['privacy', 'cond'].includes(n)).map(([n, v]) => `${n}: ${v}`).join('\n');
      const corsi = k.righe.map(r => `- ${r.c.id} ${r.c.titolo} – ${r.mod === 'P' ? 'Aula presso ASTRA, ' + (r.ed ? dataLunga(r.ed) : 'data da concordare') : r.mod === 'VCS' ? MOD[r.mod].nome + ', ' + (r.ed ? dataLunga(r.ed) : 'data da concordare') : MOD[r.mod].nome} – ${r.qta} partecipanti – ${euro(r.netto)}`).join('\n');
      const corpo = `Richiesta d'iscrizione dal sito\n\nCORSI\n${corsi}\n\nImponibile ${euro(k.imp)} – Totale con IVA ${euro(k.tot)} (indicativo)\n\nDATI\n${dati}`;
      location.href = `mailto:${A.email}?subject=${encodeURIComponent('Richiesta iscrizione corsi')}&body=${encodeURIComponent(corpo)}`;
      toast('Si sta aprendo il programma di posta con la richiesta già compilata');
    });
  }

  /* ---------- Aziende ---------- */
  P.aziende = () => testa('Soluzioni per le aziende', 'Piani formativi, acquisto di posti da assegnare ai dipendenti, corsi presso la sede del cliente e scadenzario della formazione.', null, 'aziende') + `
    <section class="sez"><div class="wrap">
      <div class="intest rivela"><div><span class="k">Procedura</span><h2>Dall'iscrizione al rilascio dell'attestato: articolazione del servizio</h2></div></div>
      <ol class="flusso">
        <li class="rivela"><b>Acquisto dei posti</b><span>Selezione del corso, della modalità di erogazione e del numero di partecipanti, con fatturazione unica all'azienda.</span></li>
        <li class="rivela ritardo-1"><b>Assegnazione dei partecipanti</b><span>Inserimento di nominativo, codice fiscale e indirizzo email dall'area azienda, anche mediante file CSV.</span></li>
        <li class="rivela ritardo-2"><b>Fruizione del corso</b><span>Ai partecipanti sono trasmesse le credenziali di accesso alla piattaforma o il collegamento alla sessione in videoconferenza.</span></li>
        <li class="rivela ritardo-3"><b>Rilascio dell'attestato</b><span>Nei corsi in e-learning, al superamento della verifica finale l'attestato è emesso automaticamente con codice univoco e codice QR, trasmesso per posta elettronica al corsista e al referente aziendale e reso disponibile nell'area riservata.</span></li>
      </ol>
    </div></section>
    <section class="sez grigia"><div class="wrap split">
      <div class="rivela"><div class="intest" style="margin-bottom:0"><div><span class="k">Servizi</span><h2>Servizi a supporto delle imprese</h2></div></div>
        <ul class="elenco-check">
          <li><span class="ico">${I.doc}</span><div><b>Analisi dei fabbisogni formativi</b><span>Individuazione degli obblighi formativi a partire dal documento di valutazione dei rischi e dalle mansioni.</span></div></li>
          <li><span class="ico">${I.aula}</span><div><b>Corsi in azienda</b><span>Edizioni dedicate presso la sede del cliente, previo accordo, con esercitazioni pratiche sulle attrezzature aziendali. Referente: ${esc(RPF.nome)}, ${esc(RPF.ruolo)}: <a href="tel:${telRPF}">${RPF.tel}</a>.</span></div></li>
          <li><span class="ico">${I.calendario}</span><div><b>Scadenzario della formazione</b><span>Notifiche automatiche a 120, 60 e 30 giorni dalla scadenza degli obblighi formativi.</span></div></li>
          <li><span class="ico">${I.lab}</span><div><b>Consulenza e laboratorio</b><span>Valutazione dei rischi, monitoraggi ambientali e analisi nel laboratorio accreditato ACCREDIA.</span></div></li>
        </ul></div>
      <div class="foto-tonda rivela ritardo-1">${foto('laboratorio', '', '(max-width:1024px) 100vw, 50vw')}<div class="flottante"><b>${(D.laboratorio.analisiAnno / 1000).toFixed(0)}k+</b><span>analisi annue eseguite dal laboratorio ${esc(D.laboratorio.ragioneSociale)}</span></div></div>
    </div></section>
    <section class="sez" id="formazione-interna"><div class="wrap">
      <div class="intest rivela"><div><span class="k">Formazione in azienda</span><h2>Il datore di lavoro come soggetto formatore, con i docenti ASTRA</h2>
        <p>L'Accordo Stato-Regioni del 17 aprile 2025 (Parte II, punto 2) consente al datore di lavoro di essere soggetto formatore per i propri lavoratori, preposti e dirigenti, senza passare da un ente accreditato o da AiFOS, a condizione che i docenti possiedano i requisiti del D.I. 6 marzo 2013 (prerequisito e almeno uno dei sei criteri di qualificazione). ASTRA mette a disposizione formatori qualificati e l'intera gestione del corso, previo accordo scritto stipulato tra le parti.</p></div></div>
      <div class="split">
        <div class="rivela"><ul class="elenco-check">
          <li><span class="ico">${I.aula}</span><div><b>Corsi ammessi</b><span>Lavoratori: formazione generale, specifica (rischio basso, medio e alto) e aggiornamento; preposti e aggiornamento; dirigenti. Erogazione in presenza presso la sede del cliente.</span></div></li>
          <li><span class="ico">${I.doc}</span><div><b>Ruoli</b><span>Soggetto formatore: il datore di lavoro, che firma registro e attestati. ASTRA: docenti qualificati, Responsabile del Progetto Formativo (RPF), progetto del corso, materiali didattici, test di verifica, verbale e fascicolo del corso.</span></div></li>
          <li><span class="ico">${I.calendario}</span><div><b>Adempimenti</b><span>Richiesta preventiva di collaborazione agli organismi paritetici (in assenza di risposta entro 15 giorni si procede autonomamente); massimo 30 partecipanti; frequenza minima del 90%; test finale di almeno 30 domande nei corsi base e 10 negli aggiornamenti; conservazione del fascicolo per almeno 10 anni.</span></div></li>
        </ul></div>
        <div class="box rivela ritardo-1"><h3 style="margin-top:0">Referente</h3><p><b>${esc(RPF.nome)}</b><br>${esc(RPF.qualifica)}</p><p><a class="btn btn-rosso" href="tel:${telRPF}">${I.tel} ${RPF.tel}</a></p><p style="font-size:14px;color:var(--testo-3)">Restano esclusi da questa modalità i corsi per datori di lavoro, RSPP e ASPP, coordinatori, attrezzature e ambienti confinati, che richiedono un soggetto formatore abilitato: per questi ASTRA eroga i corsi come CFA – Centro di Formazione AiFOS.</p><p><a class="btn btn-bordo" href="#/contatti">Richiesta di accordo</a></p></div>
      </div>
    </div></section>
    <section class="sez"><div class="wrap">
      <div class="intest rivela"><div><span class="k">Riduzioni per numerosità</span><h2>Condizioni per iscrizioni multiple</h2><p>Riduzioni applicate automaticamente in fase d'ordine, per ciascun corso, in funzione del numero di partecipanti della medesima organizzazione.</p></div></div>
      <div class="tab-wrap rivela" style="max-width:720px"><table class="t"><thead><tr><th>Partecipanti per corso</th><th>Sconto</th></tr></thead><tbody>
        ${righeSconti()}</tbody></table></div>
      <div class="intest rivela" style="margin-top:48px"><div><span class="k">Edizioni riservate</span><h2>Corsi riservati all'azienda e corrispettivo minimo</h2><p>Per le edizioni riservate a un'unica organizzazione il corrispettivo si determina a partire dalla quota individuale della modalità prescelta, secondo le fasce riportate. I corsi in aula si svolgono anche con un solo partecipante; al di sotto di ${AULA.minimo} partecipanti è tuttavia dovuto un corrispettivo minimo pari a ${AULA.minimo} quote. Il corrispettivo minimo non si applica alla videoconferenza sincrona, che si avvia al raggiungimento di ${MVCS} iscritti, né all'e-learning, sempre attivabile. La quota dell'aula presso la sede ASTRA include una maggiorazione del ${Math.round(((D.modalitaK || {}).kP || 1.1) * 100 - 100)}% rispetto alla videoconferenza sincrona, a copertura dei costi di aula, attrezzature e materiali; la quota dell'aula presso il committente include un'ulteriore maggiorazione del ${Math.round(((D.modalitaK || {}).kC || 1.1) * 100 - 100)}% per l'organizzazione e il trasferimento del docente.</p></div></div>
      <div class="tab-wrap rivela" style="max-width:720px"><table class="t"><thead><tr><th>Numero di partecipanti</th><th>Corrispettivo</th></tr></thead><tbody>
        <tr><td>da 1 a ${AULA.minimo - 1} (solo corsi in aula)</td><td class="c">minimo pari a ${AULA.minimo} quote</td></tr>
        ${AULA.fasce.slice().sort((x, y) => x[0] - y[0]).map(([n, x], i, f) => `<tr><td>${f[i + 1] ? 'da ' + n + ' a ' + (f[i + 1][0] - 1) : n + ' e oltre'}</td><td class="c">${x ? 'riduzione del ' + x + '%' : 'quota intera'}</td></tr>`).join('')}</tbody></table></div>
      <p style="max-width:720px;font-size:14px;color:var(--testo-3)">Nei corsi abilitanti all'uso delle attrezzature non si applicano riduzioni per numerosità, poiché nelle prove pratiche il rapporto massimo è di un istruttore ogni 6 discenti. Le edizioni in videoconferenza sincrona si avviano al raggiungimento di ${MVCS} iscrizioni; in difetto, la segreteria propone una data alternativa senza oneri per l'iscritto. Per le sedi distanti oltre 100 km dalla sede ASTRA di Teramo, le spese di viaggio e il tempo di trasferimento del docente sono quotati nell'offerta. Il numero massimo di partecipanti e il rapporto tra docente e discenti nelle esercitazioni pratiche sono quelli stabiliti dall'Accordo Stato-Regioni del 17 aprile 2025.</p>
      <div style="display:flex;gap:12px;flex-wrap:wrap;margin-top:32px"><a class="btn btn-rosso" href="#/area-azienda">Area riservata alle aziende</a><a class="btn btn-bordo" href="#/contatti">Richiesta di piano formativo</a></div>
    </div></section>`;

  /* ---------- Area azienda ---------- */
  P['area-azienda'] = () => testa('Area riservata alle aziende', 'Accesso del referente aziendale ai posti acquistati, all’avanzamento dei dipendenti, allo scadenzario della formazione e agli attestati.', null, null) + `
    <div class="wrap" style="max-width:880px;padding-top:40px;padding-bottom:96px">
      <div class="avviso giallo">${I.info}<span><b>Servizio in attivazione.</b> L’area riservata sarà disponibile con le credenziali rilasciate al referente aziendale all’attivazione del servizio. Nel frattempo la segreteria fornisce su richiesta il riepilogo dei posti acquistati, lo stato di avanzamento dei dipendenti, lo scadenzario della formazione e copia degli attestati.</span></div>
      <div style="display:flex;gap:12px;flex-wrap:wrap;margin-top:28px"><a class="btn btn-rosso" href="#/contatti">Contatta la segreteria</a><a class="btn btn-bordo" href="#/aziende">Soluzioni per le aziende</a></div>
    </div>`;
  function montaArea() { }

  /* ---------- Normativa ---------- */
  P.normativa = () => testa('Normativa e aggiornamenti', 'Sintesi ragionata delle principali novità normative in materia di obblighi formativi, salute e sicurezza, ambiente, energia e igiene degli alimenti.', null, 'sicurezza') + `
    <div class="wrap" style="display:grid;grid-template-columns:minmax(0,1fr);gap:32px;padding-top:48px;padding-bottom:96px">
      <div class="news">${D.news.map(notizia).join('')}</div>
      <div class="box rivela"><h2>Periodicità degli aggiornamenti</h2>
        <div class="tab-wrap"><table class="t"><thead><tr><th>Figura</th><th>Ore di aggiornamento</th><th>Ogni</th><th>Riferimento</th></tr></thead><tbody>
        ${[['Lavoratori', '6', '5 anni', 'ASR 17/04/2025'], ['Preposti', '6', '2 anni', 'ASR 17/04/2025'], ['Dirigenti', '6', '5 anni', 'ASR 17/04/2025'], ['Datori di lavoro', '6', '5 anni', 'ASR 17/04/2025'], ['Datore di lavoro RSPP', '8', '5 anni', 'ASR 17/04/2025'], ['RSPP', '40', '5 anni', 'ASR 17/04/2025'], ['ASPP', '20', '5 anni', 'ASR 17/04/2025'], ['RLS', '4 / 8', '1 anno', 'D.lgs. 81/2008 art. 37'], ['Operatori attrezzature', '4', '5 anni', 'ASR 17/04/2025'], ['Addetti antincendio', '2 / 5 / 8', '5 anni', 'D.M. 2/9/2021'], ['Addetti primo soccorso', '4 / 6', '3 anni', 'D.M. 388/2003'], ['Alimentaristi (Abruzzo)', '4', '3 anni', 'DGR 463/2007']].map(r => `<tr><td>${r[0]}</td><td class="c">${r[1]}</td><td class="c">${r[2]}</td><td class="c">${r[3]}</td></tr>`).join('')}</tbody></table></div>
        <p style="font-size:13px;margin-top:12px;text-align:left"><b>Legenda:</b> ASR = Accordo Stato-Regioni · RLS = Rappresentante dei lavoratori per la sicurezza · RSPP / ASPP = Responsabile / Addetto del servizio di prevenzione e protezione · DGR = Delibera di Giunta regionale. Per RLS 4 ore nelle aziende da 15 a 50 lavoratori, 8 ore oltre 50.</p></div>
    </div>`;

  /* ---------- Verifica attestato ---------- */
  P.attestato = par => testa('Verifica attestato', 'Verifica dell\'autenticità degli attestati mediante il codice univoco riportato sul documento o tramite lettura del codice QR.') + `
    <div class="wrap" style="max-width:880px;padding-top:40px;padding-bottom:96px">
      <form id="verifica" class="box" style="display:flex;gap:12px;flex-wrap:wrap;align-items:flex-end">
        <label class="campo" style="flex:1 1 320px">Codice attestato<input name="c" value="${esc(par.codice || '')}" placeholder="Codice riportato sull’attestato" style="letter-spacing:.04em;font-size:17px;height:52px"></label>
        <button class="btn btn-petrolio" style="height:52px">Verifica</button>
      </form>
      ${D.verificaApi ? '' : `<div class="avviso giallo" style="margin-top:14px">${I.info}<span><b>Verifica online in attivazione.</b> Fino all’attivazione del servizio l’autenticità di un attestato si verifica contattando la segreteria (${esc(A.email)}) e indicando il codice riportato sul documento.</span></div>`}
      <div id="esito" aria-live="polite" style="margin-top:20px"></div>
      <p style="font-size:13px;color:var(--testo-3);margin-top:20px">Per tutela della riservatezza la pagina mostra solo i dati necessari alla verifica: il codice fiscale è parzialmente oscurato.</p>
    </div>`;
  function montaAttestato() {
    const f = $('#verifica'); if (!f) return;
    const riga = (k, v) => `<tr><th scope="row">${k}</th><td>${esc(v)}</td></tr>`, dataIt = s => s ? s.split('-').reverse().join('/') : '—';
    const NOMI = { EL: 'E-learning', VCS: 'Videoconferenza sincrona', P: 'Presenza' };
    const nonTrovato = `<div class="avviso rosso">${I.info}<span><b>Codice non trovato.</b> Verificare la corretta trascrizione del codice o contattare la segreteria.</span></div>`;
    const v = () => { const c = f.c.value.trim().toUpperCase(); if (!c) return;
      if (D.verificaApi) {
        $('#esito').innerHTML = '<p style="color:var(--testo-3)">Verifica in corso…</p>';
        fetch(D.verificaApi + (D.verificaApi.includes('?') ? '&' : '?') + 'codice=' + encodeURIComponent(c), { cache: 'no-store' })
          .then(r => r.json()).then(r => {
            if (!r || !r.trovato) { $('#esito').innerHTML = nonTrovato; return; }
            const ok = !r.annullato;
            $('#esito').innerHTML = `<section class="box" style="padding:0;overflow:hidden;border-color:${ok ? '#9ED4B0' : '#F2A7A7'}"><div style="background:${ok ? '#00B050' : '#EE0000'};color:#fff;padding:14px 20px;display:flex;gap:10px;align-items:center" class="b"><span style="width:22px;height:22px">${ok ? I.ok : I.info}</span>${ok ? 'Attestato valido' : 'Attestato annullato'}</div>
              <table class="t"><tbody>${riga('Codice', r.codice)}${riga('Corsista', r.corsista + ' · codice fiscale ' + r.cf)}${riga('Corso', r.corso + (/\bore\b/.test(r.corso) ? '' : ' (' + String(r.ore).replace('.', ',') + ' ore)'))}${riga('Modalità', NOMI[r.modalita] || r.modalita)}${riga('Completato il', dataIt(r.completato))}${riga('Prossimo aggiornamento entro', r.scadenza ? dataIt(r.scadenza) : 'non previsto')}${riga('Rilasciato da', r.rilasciato)}</tbody></table></section>`;
          }).catch(() => { $('#esito').innerHTML = `<div class="avviso rosso">${I.info}<span>Servizio di verifica momentaneamente non raggiungibile. Riprovare più tardi.</span></div>`; });
        return;
      }
      $('#esito').innerHTML = `<div class="avviso giallo">${I.info}<span>La verifica online non è ancora attiva: per verificare il codice <b>${esc(c)}</b> contattare la segreteria (${esc(A.email)}).</span></div>`; };
    f.addEventListener('submit', e => { e.preventDefault(); v(); });
    if (f.c.value) v();
  }

  /* ---------- Chi siamo ---------- */
  P['chi-siamo'] = () => testa('Chi siamo', 'Dal 1981 supporto tecnico-scientifico alle imprese in materia di salute e sicurezza sul lavoro, tutela dell\'ambiente, energia e qualità.', null, 'chi') + `
    <section class="sez"><div class="wrap split">
      <div class="rivela">
        <div class="intest" style="margin-bottom:18px"><div><span class="k">Profilo</span><h2>${esc(A.ragioneSociale)}</h2></div></div>
        <p style="color:var(--testo-2);text-align:justify;font-size:17px">ASTRA S.r.l. è stata costituita a Teramo nel 1981 con l'obiettivo di offrire alle imprese un riferimento unitario in materia di salute e sicurezza sul lavoro, tutela dell'ambiente, energia e sistemi di gestione. Alla società di consulenza è affiancato ${esc(D.laboratorio.ragioneSociale)}, laboratorio di analisi attivo dal ${D.laboratorio.fondazione} e accreditato ACCREDIA, che esegue oltre ${D.laboratorio.analisiAnno.toLocaleString('it-IT')} analisi l'anno su acque, alimenti, aria, rifiuti e ambienti di lavoro.</p>
        <p style="color:var(--testo-2);text-align:justify;font-size:17px;margin-top:14px">Come CFA – Centro di Formazione AiFOS, ASTRA organizza ed eroga i corsi secondo i programmi e le procedure dell'associazione: gli attestati di salute e sicurezza sono rilasciati da AiFOS e registrati nel registro nazionale della formazione.</p>
        <div style="display:flex;gap:18px;align-items:center;margin-top:28px;flex-wrap:wrap"><img src="loghi/astra_logo.svg" alt="ASTRA" style="height:64px"><img src="loghi/aifos_logo.svg" alt="AiFOS" style="height:60px"><span style="font-size:15px;font-weight:400;color:var(--testo-3)">CFA – Centro di Formazione AiFOS</span></div>
      </div>
      <div class="foto-tonda rivela ritardo-1">${foto('laboratorio', '', '(max-width:1024px) 100vw, 50vw')}<div class="flottante"><b>1981</b><span>anno di fondazione di ASTRA S.r.l. a Teramo</span></div></div>
    </div></section>
    <section class="sez grigia"><div class="wrap">
      <div class="intest rivela"><div><span class="k">Struttura</span><h2>Responsabile della formazione</h2></div></div>
      <div class="rivela" style="display:flex;gap:24px;align-items:center;background:#fff;color:var(--testo);border:1px solid var(--linea);border-radius:22px;padding:28px;max-width:760px;flex-wrap:wrap">
        <img src="loghi/jd_logo_petrolio.svg" alt="Logo JD – Jonathan D'Eugenio" style="width:140px;height:140px">
        <div><b style="font-size:22px;display:block;color:var(--petrolio)">${esc(D.rpf.nome)}</b><span class="b" style="color:var(--testo-2);font-size:15.5px;display:block">${esc(D.rpf.qualifica)}</span><a class="b" style="color:var(--petrolio);display:inline-flex;gap:8px;align-items:center;margin-top:8px" href="tel:${telRPF}"><span style="width:18px;height:18px;display:inline-flex">${I.tel}</span>${RPF.tel}</a></div>
      </div>
    </div></section>
    <section class="sez"><div class="wrap">
      <div class="intest rivela"><div><span class="k">Qualità</span><h2>Certificazioni e accreditamenti</h2></div></div>
      <div class="cert">${certificazioni()}</div>
      <div class="tab-wrap rivela" style="margin-top:28px"><table class="t"><tbody>
        <tr><th scope="row">Laboratorio</th><td>${esc(D.laboratorio.accredia)}</td></tr>
        <tr><th scope="row">Autocontrollo alimentare</th><td>${esc(D.laboratorio.registroAlimentare)}</td></tr>
      </tbody></table></div>
    </div></section>`;

  /* ---------- Contatti ---------- */
  P.contatti = par => {
    const c = par.corso && corso(par.corso);
    const ind = `${A.indirizzo}, ${A.cap} ${A.comune} (${A.provincia})`;
    return testa('Contatti', 'Per informazioni sui corsi, richieste di preventivo o assistenza sulla piattaforma è possibile utilizzare il modulo seguente o i recapiti indicati.', null, null) + `
    <div class="wrap" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr));gap:32px;padding-top:48px;padding-bottom:96px;align-items:start">
      <div style="display:flex;flex-direction:column;gap:20px">
        <div class="tab-wrap"><table class="t"><tbody>
          <tr><th scope="row">Sede</th><td>${esc(ind)}</td></tr>
          <tr><th scope="row">Telefono</th><td>${A.telefoni.map(t => `<a href="tel:${t.replace(/\s/g, '')}">${t}</a>`).join(' · ')}</td></tr>
          <tr><th scope="row">Fax</th><td>${A.fax}</td></tr>
          <tr><th scope="row">Email</th><td><a href="mailto:${A.email}">${A.email}</a></td></tr>
          <tr><th scope="row">PEC</th><td><a href="mailto:${A.pec}">${A.pec}</a></td></tr>
          <tr><th scope="row">Corsi in aula presso il cliente</th><td>${esc(RPF.nome)} – ${esc(RPF.ruolo)} · <a href="tel:${telRPF}">${RPF.tel}</a></td></tr>
          <tr><th scope="row">Orari</th><td>${esc(A.orari)}</td></tr>
          <tr><th scope="row">Dati societari</th><td>P.IVA e C.F. ${A.piva}${A.rea ? ' · REA ' + esc(A.rea) : ''}${A.capitale ? ' · Capitale sociale ' + esc(A.capitale) : ''}</td></tr>
        </tbody></table></div>
        <a class="btn btn-bordo" target="_blank" rel="noopener" href="https://www.openstreetmap.org/search?query=${encodeURIComponent(ind)}">${I.pin} Localizzazione della sede</a>
      </div>
      <form class="box" id="contatto" style="display:flex;flex-direction:column;gap:14px">
        <h2 style="margin:0">Richiesta di informazioni</h2>
        <label class="campo">Nome e cognome<input name="nome" required autocomplete="name"></label>
        <label class="campo"><span>Azienda <span style="font-family:var(--f);font-weight:400;color:var(--testo-3)">(facoltativo)</span></span><input name="azienda" autocomplete="organization"></label>
        <label class="campo">Email<input name="email" type="email" required autocomplete="email"></label>
        <label class="campo">Argomento<select name="arg"><option>Informazioni su un corso</option><option ${c ? 'selected' : ''}>Preventivo o corso in azienda</option><option>Assistenza piattaforma</option><option>Attestati</option><option>Consulenza o analisi di laboratorio</option></select></label>
        <label class="campo">Messaggio<textarea name="msg" rows="5" required>${c ? `Vorrei informazioni sul corso ${c.id} – ${c.titolo}.` : ''}</textarea></label>
        <label class="spunta"><input type="checkbox" required><span>Dichiaro di aver preso visione dell'<a href="#/privacy">informativa sul trattamento dei dati personali</a>.</span></label>
        <button class="btn btn-rosso" style="align-self:flex-start">${I.mail} Invia la richiesta</button>
      </form>
    </div>`;
  };
  function montaContatti() {
    const f = $('#contatto'); if (!f) return;
    f.addEventListener('submit', e => { e.preventDefault();
      const b = `Nome: ${f.nome.value}\nAzienda: ${f.azienda.value}\nEmail: ${f.email.value}\n\n${f.msg.value}`;
      location.href = `mailto:${A.email}?subject=${encodeURIComponent(f.arg.value)}&body=${encodeURIComponent(b)}`;
      toast('Si sta aprendo il programma di posta con il messaggio già compilato'); });
  }

  /* ---------- Privacy, legenda ---------- */
  P.privacy = () => { const sez = (n, t, v) => `<h2${n > 1 ? ' style="margin-top:24px"' : ''}>${n}. ${t}</h2>${v.map(x => `<p>${x}</p>`).join('')}`;
    return testa('Informativa sul trattamento dei dati personali', 'Informativa resa ai sensi degli artt. 13 e 14 del Regolamento (UE) 2016/679 e del D.lgs. 196/2003, come modificato dal D.lgs. 101/2018.') + `<div class="wrap" style="max-width:900px;padding-top:40px;padding-bottom:96px"><div class="box condizioni">
    ${sez(1, 'Titolare del trattamento', [`${esc(A.ragioneSociale)}, con sede in ${esc(A.indirizzo)}, ${A.cap} ${A.comune} (${A.provincia}), P.IVA ${A.piva}. Recapiti: ${esc(A.email)} · PEC ${esc(A.pec)}.`])}
    ${sez(2, 'Categorie di dati trattati', ['Dati anagrafici e di contatto; codice fiscale; dati dell\'organizzazione di appartenenza e della mansione; dati relativi alla frequenza, alle verifiche dell\'apprendimento e al rilascio degli attestati; dati amministrativi e di fatturazione; dati tecnici di accesso alla piattaforma di apprendimento e alle sessioni in videoconferenza.'])}
    ${sez(3, 'Finalità e basi giuridiche', ['a) Iscrizione ai corsi, erogazione della formazione, verifica dell\'apprendimento, rilascio e registrazione degli attestati: esecuzione del contratto e delle misure precontrattuali (art. 6, par. 1, lett. b) del Regolamento).', 'b) Adempimento degli obblighi previsti dal D.lgs. 81/2008, dagli Accordi Stato-Regioni e dalla normativa fiscale e contabile, inclusa la conservazione della documentazione dei corsi: obbligo legale (art. 6, par. 1, lett. c).', 'c) Riscontro alle richieste inviate mediante il modulo di contatto: misure precontrattuali su richiesta dell\'interessato (art. 6, par. 1, lett. b).', 'd) Invio di comunicazioni informative sull\'offerta formativa: consenso dell\'interessato, revocabile in qualsiasi momento (art. 6, par. 1, lett. a).'])}
    ${sez(4, 'Natura del conferimento', ['Il conferimento dei dati di cui alle lettere a) e b) è necessario per l\'iscrizione e per il rilascio dell\'attestato; il mancato conferimento comporta l\'impossibilità di erogare il servizio. Il conferimento per la finalità d) è facoltativo.'])}
    ${sez(5, 'Destinatari', ['I dati possono essere comunicati ad AiFOS, quale ente che rilascia e registra gli attestati; ai docenti e ai tutor incaricati; ai fornitori dei servizi informatici, della piattaforma di apprendimento e della videoconferenza, nominati responsabili del trattamento ai sensi dell\'art. 28 del Regolamento; agli enti pubblici e agli organi di vigilanza, nei casi previsti dalla legge. I dati non sono diffusi.'])}
    ${sez(6, 'Trasferimento verso Paesi terzi', ['Qualora alcuni fornitori di servizi informatici trattino dati al di fuori dello Spazio economico europeo, il trasferimento avviene sulla base di una decisione di adeguatezza della Commissione europea o di clausole contrattuali tipo, ai sensi degli artt. 45 e 46 del Regolamento.'])}
    ${sez(7, 'Periodo di conservazione', ['La documentazione dei corsi (documento progettuale, registro delle presenze, verbale della verifica finale, copia degli attestati) e i dati fiscali sono conservati per dieci anni; i dati trattati per finalità informative sono conservati fino alla revoca del consenso; i dati delle richieste di contatto sono conservati per il tempo necessario al riscontro.'])}
    ${sez(8, 'Diritti dell\'interessato', [`L'interessato può esercitare i diritti di accesso, rettifica, cancellazione, limitazione, portabilità e opposizione (artt. 15–22 del Regolamento) scrivendo a ${esc(A.pec)}, e ha diritto di proporre reclamo al Garante per la protezione dei dati personali (art. 77).`])}
    ${sez(9, 'Cookie e archiviazione locale', ['Il sito non utilizza cookie di profilazione né strumenti di tracciamento di terze parti. Il contenuto del carrello e le preferenze di visualizzazione sono conservati esclusivamente nel browser dell\'utente, mediante la memoria locale del dispositivo.'])}</div></div>`; };
  P.condizioni = () => { const kP = Math.round(((D.modalitaK || {}).kP || 1.1) * 100 - 100), kC = Math.round(((D.modalitaK || {}).kC || 1.1) * 100 - 100), m = AULA.minimo;
    const rid = AULA.fasce.filter(f => f[1]).sort((a, b) => a[0] - b[0]).map(([n, x]) => `del ${x}% per gruppi a partire da ${n} partecipanti`);
    const sez = (n, t, v) => `<h2${n > 1 ? ' style="margin-top:26px"' : ''}>${n}. ${t}</h2><ul class="elenco">${v.map(x => `<li>${x}</li>`).join('')}</ul>`;
    return testa('Condizioni Generali di Contratto', 'Condizioni generali applicate alle iscrizioni individuali, alle edizioni a calendario e alle edizioni riservate alle aziende.') + `<div class="wrap" style="max-width:900px;padding-top:40px;padding-bottom:96px"><div class="box condizioni">
    ${sez(1, 'Quote', ['Le quote di partecipazione si intendono al netto dell\'IVA e sono espresse pro capite.', 'Ai corsi di formazione e aggiornamento del personale degli enti pubblici si applica, ove ne ricorrano i presupposti, l\'esenzione prevista dall\'art. 14, comma 10, della Legge 24 dicembre 1993, n. 537.', 'La quota di iscrizione comprende: docenza, materiale didattico in formato digitale, verifica dell\'apprendimento e rilascio dell\'attestato.'])}
    ${sez(2, 'Modalità di Erogazione', ['La quota varia in funzione della modalità didattica prescelta: e-learning, videoconferenza sincrona, aula presso la sede ASTRA di Teramo o aula presso la sede del committente.', `La quota per l'aula presso la sede ASTRA include una maggiorazione del ${kP}% rispetto alla modalità in videoconferenza, a copertura dei costi relativi ad aula, attrezzature e materiali.`, `La quota per l'aula presso la sede del committente include un'ulteriore maggiorazione del ${kC}% a titolo di rimborso per l'organizzazione e il trasferimento del docente.`])}
    ${sez(3, 'Perfezionamento dell\'Iscrizione e Pagamento', ['Il contratto di iscrizione si intende perfezionato a seguito della conferma scritta trasmessa dalla segreteria.', 'Il pagamento del corrispettivo dovrà essere effettuato preventivamente rispetto all\'inizio del corso, secondo le modalità indicate nella suddetta conferma.'])}
    ${sez(4, 'Attivazione dei Corsi', ['<b>E-learning</b>: il corso è sempre attivabile; l\'accesso alla piattaforma è abilitato alla conferma del pagamento e la fruizione avviene in autonomia, senza vincoli di data né numero minimo di iscritti.', `<b>Videoconferenza sincrona</b>: l'avvio dell'edizione è subordinato al raggiungimento di un numero minimo di ${MVCS} iscrizioni. In difetto di tale condizione, ASTRA provvederà a comunicare il rinvio con un preavviso di almeno 3 giorni lavorativi rispetto alla data prevista, proponendo la prima edizione utile ovvero, in alternativa, il rimborso integrale della quota versata.`, `<b>Aula</b>, presso la sede ASTRA o presso la sede del committente: il corso si svolge anche con un solo partecipante, fermo restando il corrispettivo minimo di cui al punto 5.`])}
    ${sez(5, 'Corrispettivo Minimo ed Edizioni Riservate alle Aziende', [`Per i corsi in aula, presso la sede ASTRA o presso la sede del committente, qualora il numero dei partecipanti sia inferiore a ${m}, sarà comunque dovuto un corrispettivo minimo pari a ${m} quote calcolate sulla modalità prescelta. Il corrispettivo minimo non si applica alle modalità in videoconferenza ed e-learning.`, ...(rid.length ? ['È prevista una riduzione ' + rid.join(', e ') + '.'] : []), 'Per i corsi abilitanti all\'uso di attrezzature non si applicano riduzioni per numerosità, in quanto il rapporto massimo stabilito è di un istruttore ogni 6 discenti e ciascun gruppo ulteriore richiede l\'assegnazione di un istruttore dedicato.', 'Le edizioni svolte nella giornata di sabato o in giorni festivi comportano una maggiorazione del 15%.', 'Per le sedi ubicate a una distanza superiore a 100 km dalla sede ASTRA di Teramo, le spese di viaggio e il tempo di trasferimento del docente saranno quantificati nell\'offerta economica.'])}
    ${sez(6, 'Disdetta e Sostituzione', ['La disdetta comunicata per iscritto entro il sesto giorno lavorativo antecedente l\'inizio del corso non comporta alcun onere a carico del partecipante.', 'Per le disdette comunicate dal quinto al terzo giorno lavorativo antecedente l\'inizio del corso, sarà dovuto il 50% della quota di iscrizione.', 'Oltre tale termine, ovvero in caso di mancata partecipazione (assenza non giustificata), sarà dovuta l\'intera quota di iscrizione.', 'È sempre ammessa la sostituzione del partecipante con altro nominativo della medesima organizzazione, purché in possesso dei requisiti di accesso al corso.'])}
    ${sez(7, 'Frequenza e Attestato', ['Il rilascio dell\'attestato è subordinato al raggiungimento della frequenza minima e al superamento della verifica finale previsti dalla normativa di riferimento del corso.', 'Il numero massimo di partecipanti e il rapporto tra docente e discenti nelle esercitazioni pratiche sono quelli stabiliti dall\'Accordo Stato-Regioni del 17 aprile 2025.'])}
    ${sez(8, 'Variazioni', ['ASTRA si riserva la facoltà di modificare date, sedi e docenti per comprovate esigenze organizzative, dandone tempestiva comunicazione agli iscritti.', 'Le eventuali variazioni delle quote non si applicano alle iscrizioni già confermate.'])}</div></div>`; };
  P.legenda = () => testa('Legenda delle sigle') + `<div class="wrap" style="max-width:960px;padding-top:40px;padding-bottom:96px"><div class="tab-wrap"><table class="t"><thead><tr><th>Sigla</th><th>Significato</th></tr></thead><tbody>
    ${[['AiFOS', 'Associazione italiana formatori ed operatori della sicurezza sul lavoro'], ['ASPP', 'Addetto del servizio di prevenzione e protezione'], ['ASR', 'Accordo Stato-Regioni'], ['ATECO', 'Classificazione delle attività economiche'], ['CER', 'Comunità energetica rinnovabile'], ['CFA', 'Centro di Formazione AiFOS'], ['D.lgs.', 'Decreto legislativo'], ['D.M.', 'Decreto ministeriale'], ['DGR', 'Delibera di Giunta regionale'], ['DPI', 'Dispositivi di protezione individuale'], ['DVR', 'Documento di valutazione dei rischi'], ['EGE', 'Esperto in gestione dell\'energia'], ['EL', 'E-learning'], ['ESG', 'Ambiente, sociale e governance'], ['HACCP', 'Analisi dei pericoli e punti critici di controllo'], ['P', 'Presenza (aula)'], ['PES / PAV / PEI', 'Persona esperta / avvertita / idonea ai lavori elettrici'], ['PLE', 'Piattaforma di lavoro mobile elevabile'], ['RENTRI', 'Registro elettronico nazionale per la tracciabilità dei rifiuti'], ['RLS', 'Rappresentante dei lavoratori per la sicurezza'], ['RPF', 'Responsabile del Progetto Formativo'], ['RSPP', 'Responsabile del servizio di prevenzione e protezione'], ['SCORM', 'Standard per il tracciamento dei corsi e-learning'], ['SDI', 'Sistema di interscambio per la fattura elettronica'], ['TPALL', 'Tecnico della prevenzione nell\'ambiente e nei luoghi di lavoro'], ['VCS', 'Videoconferenza sincrona']].map(r => `<tr><td class="c"><b>${r[0]}</b></td><td>${r[1]}</td></tr>`).join('')}</tbody></table></div></div>`;
  P.app = () => testa('App ASTRA Formazione', 'L\'applicazione per smartphone consente di consultare il catalogo, il calendario delle edizioni e l\'area riservata, con impaginazione dedicata ai dispositivi mobili.') + `
    <div class="wrap" style="padding-top:40px;padding-bottom:96px;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));gap:20px;align-items:start">
      <section class="box"><h2>Android</h2><ol class="elenco"><li>Aprire il sito con Google Chrome dallo smartphone.</li><li>Premere il pulsante <b>Installa l'app</b> qui sotto oppure, dal menu ⋮ di Chrome, la voce <b>Installa app</b>.</li><li>Confermare: l'icona ASTRA compare tra le applicazioni e si apre a schermo intero.</li></ol>
        <button class="btn btn-rosso" id="btn-inst-android" type="button" style="margin-top:16px">Installa l'app</button><p id="inst-esito" style="font-size:13px;color:var(--testo-3);margin-top:10px"></p></section>
      <section class="box"><h2>iPhone e iPad</h2><ol class="elenco"><li>Aprire il sito con <b>Safari</b>.</li><li>Toccare il pulsante <b>Condividi</b> (quadrato con freccia verso l'alto).</li><li>Selezionare <b>Aggiungi alla schermata Home</b> e confermare con <b>Aggiungi</b>.</li></ol></section>
      <section class="box" style="text-align:center"><h2>Dal computer</h2><p>Inquadrare il codice con la fotocamera dello smartphone per aprire il sito e installare l'app.</p><div id="qr" style="display:grid;place-items:center;margin-top:16px;min-height:200px"></div></section>
      <section class="box"><h2>Pubblicazione negli store</h2><p>La stessa applicazione è predisposta per la pubblicazione su App Store e Google Play. La pubblicazione richiede gli account sviluppatore intestati ad ASTRA S.r.l. e la revisione da parte di Apple e Google.</p></section>
    </div>`;
  P.nonTrovata = () => testa('Pagina non trovata') + `<div class="wrap" style="padding:56px 24px 96px"><div class="vuoto"><b>La pagina richiesta non esiste.</b><br><br><a class="btn btn-rosso" href="#/">Torna alla home</a></div></div>`;

  /* ---------- Installazione app ---------- */
  let promptInst = null;
  const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const iOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const INST = 'astra-app-installata';
  const giaInstallata = () => { try { return localStorage.getItem(INST) === '1'; } catch (e) { return false; } };
  const segnaInstallata = () => { try { localStorage.setItem(INST, '1'); } catch (e) { } nascondiInstalla(); };
  function nascondiInstalla() { $('#btn-app').hidden = true; $('#installa').hidden = true; document.documentElement.classList.add('app-installata'); }
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); promptInst = e;
    /* se il browser propone l'installazione, l'app non è (più) installata */
    try { localStorage.removeItem(INST); } catch (er) { } $('#btn-app').hidden = false; document.documentElement.classList.remove('app-installata'); mostraBanner(); });
  addEventListener('appinstalled', segnaInstallata);
  const ICO_SHARE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="i-in"><path d="M12 3v12M8 7l4-4 4 4"/><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/></svg>';
  const ICO_PLUS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" class="i-in"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8M8 12h8"/></svg>';
  function guida() {
    const g = $('#guida'), ios = iOS;
    $('#guida-passi').innerHTML = standalone() ? '<li>L\'app risulta già installata su questo dispositivo.</li>' : ios
      ? `<li><span class="n">1</span><span class="tx">Toccare il pulsante <b>Condividi</b> ${ICO_SHARE} nella barra di Safari</span></li><li><span class="n">2</span><span class="tx">Scorrere e scegliere <b>Aggiungi alla schermata Home</b> ${ICO_PLUS}</span></li><li><span class="n">3</span><span class="tx">Toccare <b>Aggiungi</b> in alto a destra</span></li>`
      : innerWidth > 900 ? `<li><span class="tx">Inquadrare il codice con la fotocamera dello smartphone</span></li><li><div id="qr-guida" class="qr-guida"></div></li>`
      : `<li><span class="n">1</span><span class="tx">Toccare il menu <b>⋮</b> in alto a destra di Chrome</span></li><li><span class="n">2</span><span class="tx">Scegliere <b>Installa app</b> oppure <b>Aggiungi a schermata Home</b></span></li><li><span class="n">3</span><span class="tx">Confermare con <b>Installa</b></span></li>`;
    $('#guida-freccia').className = 'guida-freccia ' + (ios && !standalone() ? 'giu' : (!ios && innerWidth <= 900 && !standalone() ? 'su' : 'no'));
    g.hidden = false; document.body.style.overflow = 'hidden';
    if ($('#qr-guida')) qr($('#qr-guida'), 220);
  }
  function installa() {
    $('#installa').hidden = true;
    if (promptInst) { promptInst.prompt(); promptInst.userChoice.then(r => { if (r.outcome === 'accepted') toast('App ASTRA installata'); }).finally(() => { promptInst = null; }); }
    else guida();
  }
  function qr(el, size) {
    el.innerHTML = `<img src="app/qr-app.svg?v=1" alt="Codice QR per aprire la pagina dell'app ASTRA Formazione" width="${size}" height="${size}" style="width:${size}px;height:${size}px;image-rendering:pixelated">`;
  }

  function mostraBanner() {
    let visto = false; try { visto = localStorage.getItem('astra-inst-no') === '1'; } catch (e) { }
    if (visto || standalone() || giaInstallata() || innerWidth > 900 || location.hash.startsWith('#/app')) return;
    const b = $('#installa');

    b.hidden = false;
  }
  function montaApp() {
    const b = $('#btn-inst-android');
    b && b.addEventListener('click', installa);
    const q = $('#qr'); if (q) qr(q, 200);
  }
  $('#inst-ok').addEventListener('click', installa);
  $('#btn-app').addEventListener('click', installa);
  $('#guida-x').addEventListener('click', () => { $('#guida').hidden = true; document.body.style.overflow = ''; });
  $('#guida').addEventListener('click', e => { if (e.target.id === 'guida') { $('#guida').hidden = true; document.body.style.overflow = ''; } });
  if (standalone()) segnaInstallata();
  else if (giaInstallata()) nascondiInstalla();
  if (!standalone() && navigator.getInstalledRelatedApps) navigator.getInstalledRelatedApps().then(l => { if (l && l.length) segnaInstallata(); }).catch(() => { });
  $('#inst-x').addEventListener('click', () => { $('#installa').hidden = true; try { localStorage.setItem('astra-inst-no', '1'); } catch (e) { } });
  if (standalone()) document.documentElement.classList.add('standalone');
  setTimeout(mostraBanner, 2500);

  /* ================= ROUTER ================= */
  P.autore = () => `<div id="autore-app" style="min-height:60vh;display:grid;place-items:center;color:var(--testo-3)">Caricamento dell'area autore…</div>`;
  const montaAutore = () => { const go = () => window.ASTRA_AUTORE($('#autore-app')); if (window.ASTRA_AUTORE) return go(); const s = document.createElement('script'); s.src = 'assets/autore.js?v=' + Date.now(); s.onload = go; document.head.appendChild(s); };
  const MONTA = { autore: montaAutore, app: montaApp, catalogo: montaCatalogo, corso: montaCorso, carrello: montaCarrello, 'area-azienda': montaArea, attestato: montaAttestato, contatti: montaContatti };
  const TITOLI = { autore: 'Area autore', app: 'App per smartphone', home: 'Formazione ASTRA – Sicurezza, ambiente, energia e HACCP a Teramo', catalogo: 'Catalogo corsi', calendario: 'Calendario corsi', carrello: 'Carrello', aziende: 'Soluzioni per le aziende', 'area-azienda': 'Area azienda', normativa: 'Normativa e aggiornamenti', attestato: 'Verifica attestato', 'chi-siamo': 'Chi siamo', contatti: 'Contatti', privacy: 'Informativa sul trattamento dei dati personali', condizioni: 'Condizioni Generali di Contratto', legenda: 'Legenda delle sigle' };
  let heroT;
  function route() {
    const h = location.hash.replace(/^#\/?/, '');
    const [path, qs] = h.split('?');
    const [pag, arg] = (path || 'home').split('/');
    const par = Object.fromEntries(new URLSearchParams(qs || ''));
    const fn = P[pag] || P.nonTrovata;
    clearInterval(heroT);
    app.innerHTML = fn(par, arg && decodeURIComponent(arg)); fineTestata();
    app.style.animation = 'none'; void app.offsetWidth; app.style.animation = '';
    document.title = pag === 'corso' && corso(arg) ? `${corso(arg).titolo} – Corso ${corso(arg).ore} ore – Formazione ASTRA Teramo` : (pag === 'home' ? TITOLI.home : `${TITOLI[pag] || 'Pagina non trovata'} – Formazione ASTRA`);
    $$('nav.menu a').forEach(a => { if (a.getAttribute('href').slice(2).split('?')[0] === pag) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    $$('.tabbar [data-tab]').forEach(t => t.classList.toggle('on', t.dataset.tab === (pag || 'home')));
    if (pag === 'app') $('#installa').hidden = true;
    chiudiMenu();
    window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
    (MONTA[pag] || (() => { }))();
    if (pag === 'home' || !h) montaHome();
    rivela(); contatori();
  }
  function montaHome() {
    const f = $('#cerca-hero');
    f && f.addEventListener('submit', e => { e.preventDefault(); location.hash = '#/catalogo?q=' + encodeURIComponent(f.q.value); });
    const fa = $('#cerca-av');
    fa && fa.addEventListener('submit', e => { e.preventDefault(); const p = new URLSearchParams(); new FormData(fa).forEach((v, k) => { if (v) p.set(k, v); }); location.hash = '#/catalogo' + (p.toString() ? '?' + p : ''); });
    const sl = $$('.hero .slide'), pt = $$('.hero .punti button');
    if (sl.length < 2) return;
    let i = 0;
    const vai = n => { sl[i].classList.remove('on'); pt[i].classList.remove('on'); i = n; sl[i].classList.add('on'); void pt[i].offsetWidth; pt[i].classList.add('on'); };
    const ridotto = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!ridotto) heroT = setInterval(() => vai((i + 1) % sl.length), 7000);
    pt.forEach((b, n) => b.addEventListener('click', () => { clearInterval(heroT); vai(n); }));
  }

  /* ---------- Animazioni ---------- */
  let io;
  function rivela() {
    if (!('IntersectionObserver' in window)) { $$('.rivela').forEach(e => e.classList.add('vista')); return; }
    io = io || new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('vista'); io.unobserve(e.target); } }), { rootMargin: '0px 0px 12% 0px', threshold: 0 });
    $$('.rivela:not(.vista)').forEach(e => io.observe(e));
  }
  function contatori() {
    const ridotto = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const parti = el => { const fine = +el.dataset.conta, suf = el.dataset.suffisso || '';
      if (ridotto) { el.innerHTML = fine.toLocaleString('it-IT') + (suf ? `<small>${suf}</small>` : ''); return; }
      const t0 = performance.now(), dur = 1600;
      const step = t => { const p = Math.min(1, (t - t0) / dur), v = Math.round(fine * (1 - Math.pow(1 - p, 3)));
        el.innerHTML = v.toLocaleString('it-IT') + (suf ? `<small>${suf}</small>` : ''); if (p < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step); };
    const els = $$('[data-conta]');
    if (!('IntersectionObserver' in window)) return els.forEach(parti);
    const o = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { parti(e.target); o.unobserve(e.target); } }), { threshold: .4 });
    els.forEach(e => o.observe(e));
  }

  /* ---------- Menu mobile, scroll ---------- */
  const menu = $('nav.menu');
  function chiudiMenu() { menu.classList.remove('aperto'); document.documentElement.classList.remove('menu-on'); $('#hamb').setAttribute('aria-expanded', 'false'); document.body.style.overflow = ''; }
  function apriMenu() { menu.classList.add('aperto'); document.documentElement.classList.add('menu-on'); $('#hamb').setAttribute('aria-expanded', 'true'); document.body.style.overflow = 'hidden'; menu.scrollTop = 0; }
  $('#hamb').addEventListener('click', apriMenu);
  menu.addEventListener('click', e => { if (e.target.closest('a')) chiudiMenu(); });
  $('#chiudi-menu').addEventListener('click', chiudiMenu);
  $('#tab-menu').addEventListener('click', () => { if (menu.classList.contains('aperto')) chiudiMenu(); else apriMenu(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') chiudiMenu(); });
  const testata = $('header.testata'), su = $('#su'), pl = $('#prog');
  addEventListener('scroll', () => {
    const y = scrollY, h = document.documentElement.scrollHeight - innerHeight;
    testata.classList.toggle('scesa', y > 40); su.classList.toggle('on', y > 700);
    pl.style.width = (h > 0 ? y / h * 100 : 0) + '%';
  }, { passive: true });
  su.addEventListener('click', () => scrollTo({ top: 0, behavior: 'smooth' }));

  /* ---------- Avvio ---------- */
  $('#anno').textContent = '2026';
  aggiornaBadge();
  /* pagine statiche: la rotta è indicata dalla pagina; in mancanza si ricava dal percorso (rete di sicurezza) */
  if (!location.hash && !window.ASTRA_ROTTA) {
    const pp = decodeURIComponent(location.pathname).replace(/\/index\.html$/, '').split('/').filter(Boolean);
    const ult = pp[pp.length - 1] || '', pen = pp[pp.length - 2] || '';
    const DIR = { catalogo: 'catalogo', calendario: 'calendario', aziende: 'aziende', normativa: 'normativa', 'chi-siamo': 'chi-siamo', contatti: 'contatti',
      'verifica-attestato': 'attestato', 'app-smartphone': 'app', legenda: 'legenda', condizioni: 'condizioni', privacy: 'privacy' };
    const sl = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    if (pen === 'corsi') { const c = D.corsi.find(x => sl(x.titolo) === ult); if (c) window.ASTRA_ROTTA = 'corso/' + c.id; }
    else if (DIR[ult]) window.ASTRA_ROTTA = DIR[ult];
  }
  if (!location.hash && window.ASTRA_ROTTA) history.replaceState(null, '', location.pathname + location.search + '#/' + window.ASTRA_ROTTA);
  /* velo della testata: scuro quanto serve al testo che gli sta sopra, e solo dove il testo c'è */
  function fineTestata() {
    const t = document.querySelector('.testa-pagina.con-foto'); if (!t) return;
    const r0 = t.getBoundingClientRect(); if (!r0.width || !r0.height) return;
    const v = (D.velo || {})[location.hash.replace(/^#\/?/, '').split('?')[0]]; if (v) for (const k in v) t.style.setProperty(k, v[k]);
    const mis = sel => { let x = 0, y = Infinity; t.querySelectorAll(sel).forEach(e => { const g = document.createRange(); g.selectNodeContents(e); for (const r of g.getClientRects()) if (r.width > 1 && r.height > 1) { x = Math.max(x, r.right - r0.left); y = Math.min(y, r.top - r0.top); } }); return [x, y]; };
    const [xp, yp] = mis('.briciole, .wrap > p'), [xt] = mis('h1');
    const pc = v => Math.min(100, Math.ceil(v / r0.width * 100) + 5) + '%';
    t.style.setProperty('--velo-p', pc(xp)); t.style.setProperty('--velo-t', pc(Math.max(xp, xt)));
    t.style.setProperty('--velo-y', isFinite(yp) ? Math.max(0, Math.floor(yp / r0.height * 100) - 3) + '%' : '100%');
  }
  addEventListener('resize', () => requestAnimationFrame(fineTestata));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fineTestata);
  addEventListener('hashchange', route);
  route();
})();
