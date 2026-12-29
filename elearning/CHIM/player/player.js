/* ASTRA e-learning player (SCORM 1.2) – © 2026 dr. Jonathan D'Eugenio
   Tempo minimo per schermata, interazioni obbligatorie, narrazione, controllo di presenza,
   verifiche intermedie e test finale. Tracciamento su LMS (SCORM 1.2) o in locale. */
(function () {
  'use strict';
  function lettore() {
  const C = window.CORSO, ICO = window.ICONE || {}, ISO = window.ISO7010 || {};
  const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const ico = (n, cl = '') => (ICO[n] || '').replace('<svg', `<svg aria-hidden="true" class="${cl}"`);
  const L = i => String.fromCharCode(97 + i);
  const SVG = d => `<svg aria-hidden="true" viewBox="0 0 24 24">${d}</svg>`;
  const ICO_PAUSA = SVG('<path d="M6 4h4v16H6zM14 4h4v16h-4z"/>'), ICO_RIASCOLTA = SVG('<path d="M12 5V1.6L6.6 6.1 12 10.6V7.2a5.4 5.4 0 1 1-5.4 5.4H4.4A7.6 7.6 0 1 0 12 5z"/>'), ICO_PLAY = SVG('<path d="M7 4l13 8-13 8z"/>'),
    ICO_VIDEO = SVG('<path d="M3 5h13a2 2 0 0 1 2 2v2.6l4-2.6v10l-4-2.6V17a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zm5 4v6l5-3z"/>');
  const hms = s => `${String(Math.floor(s / 3600)).padStart(2, '0')}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

  /* ───────── SCORM 1.2 ───────── */
  const SC = (() => {
    let api = null;
    for (let w = window, n = 0; w && n < 12; n++) { try { if (w.API) { api = w.API; break; } } catch (e) {} if (w === w.parent) break; w = w.parent; }
    if (!api) try { if (window.opener && window.opener.API) api = window.opener.API; } catch (e) {}
    const ok = !!api && api.LMSInitialize('') + '' === 'true';
    let chiusa = false, guasto = false; // chiusa: sessione terminata; guasto: ultimo salvataggio respinto dalla piattaforma
    return {
      lms: ok,
      get guasto() { return guasto; },
      get: k => ok && !chiusa ? api.LMSGetValue(k) : null,
      set: (k, v) => ok && !chiusa && api.LMSSetValue(k, String(v)),
      commit: () => { if (!ok || chiusa) return false; guasto = String(api.LMSCommit('')) === 'false'; return !guasto; },
      fine: () => { if (!ok || chiusa) return false; chiusa = true; return api.LMSFinish(''); }
    };
  })();
  const qs = new URLSearchParams(location.search);
  const PROVA = !!C.prova && !SC.lms; // prova gratuita pubblicata sul sito: introduzione e primo modulo
  const ANTEPRIMA = !SC.lms && (qs.has('anteprima') || PROVA);
  const FATTORE = ANTEPRIMA ? 1 / 40 : 1; // in anteprima i tempi sono ridotti per la revisione dei contenuti

  /* ───────── elenco schermate e tempi minimi ───────── */
  const S = [];
  const SERVIZIO = { copertina: 1, obiettivi: 1, sezione: 1, sintesi: 1 };
  /* un modulo composto solo da schermate di servizio (es. M0: copertina e obiettivi) cede il tempo eccedente
     al modulo successivo: il monte ore complessivo del corso resta invariato */
  const voceSch = (m, si) => { const a = window.AUDIO && window.AUDIO.schermate[`${m.id}-${si}`]; return a ? (Array.isArray(a) ? a.reduce((x, y) => x + y.d, 0) : a.d) : 0; };
  const SEC_MOD = C.moduli.map(m => m.min * 60);
  C.moduli.forEach((m, mi) => {
    if (m.schermate.some(s => !SERVIZIO[s.t])) return;
    const dest = mi + 1 < C.moduli.length ? mi + 1 : mi - 1; if (dest < 0) return;
    const proprio = m.schermate.reduce((a, s, si) => a + Math.ceil((voceSch(m, si) + 15) / 5) * 5, 0);
    if (proprio < SEC_MOD[mi]) { SEC_MOD[dest] += SEC_MOD[mi] - proprio; SEC_MOD[mi] = proprio; }
  });
  C.moduli.forEach((m, mi) => {
    /* tempo minimo proporzionale alla durata della voce più il tempo di lettura o di attività della schermata */
    const ATT = { grafico: 60, testo: 25, articolo: 40, caso: 60, vf: 60, abbina: 60, ordina: 60, matrice: 60, verifica: 90, pittogrammi: 60, definizioni: 45, figure: 45, esempio: 240, classifica: 300, scenario: 480, applica: 300, laboratorio: 900 };

    /* tempo dell'attività calcolato sul contenuto reale della schermata (piano di riprogettazione, par. 4.3) */
    const parole = x => String(x || '').split(/\s+/).filter(Boolean).length;
    const attivita = s => {
      switch (s.t) {
        case 'verifica': return 45 * ((s.domande || []).length || 2);
        case 'vf': return 30 * ((s.voci || []).length || 2);
        case 'classifica': return 40 * s.schede.length;
        case 'scenario': return 150 * s.decisioni.length;
        case 'esempio': return 60 * s.passi.length;
        case 'applica': return 300;
        case 'laboratorio': return s.compiti.reduce((a, c) => a + (c.min || 5) * 60, 0);
        case 'definizioni': return 30 * ((s.voci || []).length || 2);
        case 'grafico': return s.grafico && s.grafico.tipo === 'calcolo' ? (s.grafico.risultati ? 360 : 180) : 120;
        case 'testo': return 15 + Math.round((parole(s.lead) + (s.punti || []).reduce((a, x) => a + parole(x), 0)) / 3.3);
        default: return ATT[s.t] || 20;
      }
    };
    const base = m.schermate.map((s, si) => { const a = window.AUDIO && window.AUDIO.schermate[`${m.id}-${si}`]; const d = a ? (Array.isArray(a) ? a.reduce((x, y) => x + y.d, 0) : a.d) : (s.nar ? s.nar.split(/\s+/).length / 2.4 : 0); return Math.max(20, d + attivita(s)) * (s.p && !a ? s.p : 1); });
    /* R1 – schermate di servizio (copertina, obiettivi, apertura modulo, sintesi): tempo minimo = voce + 15 s;
       il tempo del modulo si ripartisce sulle schermate di contenuto, così il monte ore resta invariato */
    const voceS = si => voceSch(m, si), TM = SEC_MOD[mi];
    const cont = m.schermate.map((s, si) => si).filter(si => !SERVIZIO[m.schermate[si].t]);
    const fisso = m.schermate.map((s, si) => SERVIZIO[s.t] ? Math.ceil((voceS(si) + 15) / 5) * 5 : 0);
    const disp = TM - fisso.reduce((a, b) => a + b, 0);
    const tot = (cont.length ? cont : m.schermate.map((s, si) => si)).reduce((a, si) => a + base[si], 0);
    const ultima = cont.length ? cont[cont.length - 1] : m.schermate.length - 1;
    let somma = 0;
    m.schermate.forEach((s, si) => {
      let sec = fisso[si] || Math.round(disp * base[si] / tot / 5) * 5;
      if (si === ultima) sec = 0;
      somma += sec;
      S.push(Object.assign({}, s, { mi, si, mod: m, sec }));
    });
    S[S.length - m.schermate.length + ultima].sec = TM - somma;
  });
  if (PROVA) S.push({ t: 'testfinale', tit: 'Fine della prova gratuita', mi: C.moduli.length, mod: { id: 'TF', titolo: 'Prova gratuita' }, sec: 0, nar: '' });
  else S.push({ t: 'testfinale', tit: 'Test finale di apprendimento', mi: C.moduli.length, mod: { id: 'TF', titolo: 'Test finale' }, sec: 0, nar: 'Si accede al test finale. Il test comprende ' + C.testFinale.domande + ' domande estratte casualmente, con le risposte in ordine casuale. Il superamento richiede almeno il ' + C.testFinale.soglia + ' per cento di risposte corrette. Sono disponibili ' + C.testFinale.tentativi + ' tentativi.' });
  const TOT_SEC = S.reduce((a, s) => a + s.sec, 0);

  /* ───────── stato ───────── */
  const K = 'astra-el-' + C.id;
  let st = { t: S.map(() => 0), d: S.map(() => 0), c: 0, tf: { n: 0, best: 0, ok: 0 } };
  const SESS = { a: Math.floor(Date.now() / 1000), e: 0, p: 0, np: 0, t0p: 0 };
  const carica = () => {
    let raw = SC.lms ? SC.get('cmi.suspend_data') : (() => { try { return localStorage.getItem(K); } catch (e) { return null; } })();
    if (!raw) return;
    try {
      const o = JSON.parse(raw);
      if (o.t && o.t.length) { o.t.forEach((v, i) => { if (i < S.length) st.t[i] = parseInt(v, 36) || 0; }); }
      if (o.d) [...o.d].forEach((v, i) => { if (i < S.length) st.d[i] = +v; });
      st.c = Math.min(o.c || 0, S.length - 1); if (o.tf) st.tf = o.tf; if (Array.isArray(o.mv)) st.mv = [o.mv[0] | 0, o.mv[1] | 0]; if (o.v && typeof o.v === 'object') st.v = o.v; if (Array.isArray(o.s)) st.s = o.s;
    } catch (e) {}
  };
  const salva = (commit) => {
    const o = { t: st.t.map(v => Math.floor(v).toString(36)), d: st.d.join(''), c: st.c, tf: st.tf };
    if (st.mv) o.mv = st.mv; if (st.v && Object.keys(st.v).length) o.v = st.v;
    // registro delle sessioni: [accesso (epoca, base 36), secondi effettivi, secondi complessivi, secondi di pausa, numero di pause]
    let ss = (st.s || []).concat([[SESS.a.toString(36), Math.round(SESS.e), Math.round(Date.now() / 1000 - SESS.a), Math.round(SESS.p), SESS.np]]).slice(-10);
    o.s = ss; let raw = JSON.stringify(o);
    while (raw.length > 4000 && ss.length > 1) { ss = ss.slice(1); o.s = ss; raw = JSON.stringify(o); } // limite SCORM 1.2: 4096 caratteri
    if (SC.lms) { SC.set('cmi.suspend_data', raw); SC.set('cmi.core.lesson_location', st.c); if (commit) SC.commit(); }
    else try { localStorage.setItem(K, raw); } catch (e) {}
  };
  carica();
  if (SC.lms) { const s = SC.get('cmi.core.lesson_status'); if (!s || s === 'not attempted') SC.set('cmi.core.lesson_status', 'incomplete'); }
  const t0 = Date.now();

  /* ───────── interfaccia ───────── */
  document.title = C.titolo + ' · ASTRA e-learning';
  document.body.innerHTML = `
  <div id="app">
    <header class="testata">
      <div class="logo"><img src="loghi/astra_bianco.svg" alt="ASTRA"></div>
      <div class="tit"><small>${esc(C.rif)}</small><span id="h-tit">${esc(C.titolo)}</span></div>
      <div class="azioni">
        <button class="ico-btn" id="b-ind" title="Indice del corso" aria-label="Indice del corso">${ico('FaListUl')}</button>
        <button class="ico-btn on" id="b-sott" title="Sottotitoli" aria-label="Sottotitoli">${ico('FaClosedCaptioning')}</button>
        <button class="ico-btn" id="b-tr" title="Trascrizione del commento" aria-label="Trascrizione">${ico('FaAlignLeft')}</button>
        <button class="ico-btn on" id="b-aud" title="Narrazione attiva" aria-label="Narrazione">${ico('FaVolumeHigh')}</button>
        <button class="ico-btn" id="b-pausa" title="Pausa della narrazione" aria-label="Pausa della narrazione">${ICO_PAUSA}</button>
        <button class="ico-btn" id="b-riasc" title="Riascolta la narrazione dall'inizio" aria-label="Riascolta la narrazione dall'inizio">${ICO_RIASCOLTA}</button>
      </div>
    </header>
    <div class="avanz"><i id="avz"></i></div>
    <main class="palco-wrap"><div class="palco-col"><div class="palco" id="palco"></div><div class="sottotit vuoto" id="sott" aria-live="polite"></div><div class="micro" id="micro" aria-live="polite"></div></div></main>
    <footer class="comandi">
      <div class="sx"><div class="firma"><img src="loghi/jd.svg?v=202612291530" alt="Logo dr. Jonathan D'Eugenio"><span>© 2026 dr. Jonathan D'Eugenio · ASTRA S.r.l.</span></div></div>
      <div class="centro">
        <button class="nav-btn" id="b-ind2" aria-label="Indietro">${ico('FaArrowLeft')}<span class="tx">Indietro</span></button>
        <div class="timer" id="timer" title="Tempo minimo di permanenza"><svg viewBox="0 0 52 52"><circle class="bg" cx="26" cy="26" r="22"/><circle class="fg" cx="26" cy="26" r="22" stroke-dasharray="138.2" stroke-dashoffset="138.2"/></svg><span>0:00</span></div>
        <button class="nav-btn av" id="b-av" aria-label="Avanti"><span class="tx">Avanti</span>${ico('FaArrowRight')}</button>
      </div>
      <div class="dx"><span class="req" id="req"></span><span class="pos" id="pos"></span></div>
    </footer>
  </div>
  <aside class="pannello sx indice" id="p-ind"><h3>Indice del corso</h3><div class="cont" id="ind"></div></aside>
  <aside class="pannello dx trascr" id="p-tr"><h3>Trascrizione</h3><div class="cont" id="tr"></div></aside>
  <div class="ov" id="ov-pres"><div class="box"><h3>Conferma della presenza</h3><p>Per garantire la tracciabilità della fruizione prevista dall'Accordo Stato-Regioni, è richiesto di premere il pulsante recante il codice indicato.</p><div class="codice" id="pres-cod"></div><div id="pres-bt" style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap"></div><div class="count" id="pres-cnt"></div></div></div>
  <div class="ov" id="ov-msg"><div class="box"><h3 id="msg-t"></h3><p id="msg-p"></p><button class="btn prim" id="msg-ok">Ho capito</button></div></div>
  ${PROVA ? '<div class="badge-ant">Prova gratuita · introduzione e primo modulo</div>' : ANTEPRIMA ? '<div class="badge-ant">Anteprima di revisione · tempi ridotti</div>' : ''}`;

  const palco = $('#palco'), bAv = $('#b-av'), bInd = $('#b-ind2'), req = $('#req');
  const msg = (t, p) => { $('#msg-t').textContent = t; $('#msg-p').textContent = p; $('#ov-msg').classList.add('on'); };
  $('#msg-ok').onclick = () => $('#ov-msg').classList.remove('on');

  /* ───────── narrazione: voce professionale pre-registrata (MP3 per frase) con sottotitoli;
     in assenza dei file audio si usa la migliore voce neurale disponibile nel sistema ───────── */
  const tts = window.speechSynthesis, AUD = window.AUDIO || null, player = new Audio();
  player.preload = 'auto';
  let audio = true, voce = null, narFine = true, narInizio = 0, narDur = 1, narGen = 0, sott = true, narPausa = false, narAuto = false, narModo = 'altro';
  try { const a = localStorage.getItem('astra-el-audio'); if (a === '0') audio = false; if (localStorage.getItem('astra-el-sott') === '0') sott = false; } catch (e) {}
  const scegliVoce = () => {
    if (!tts) return;
    const v = tts.getVoices().filter(x => /^it/i.test(x.lang));
    voce = v.find(x => /natural|online/i.test(x.name) && /isabella|elsa|diego|giuseppe/i.test(x.name)) || v.find(x => /natural|online|neural/i.test(x.name)) || v.find(x => /google/i.test(x.name)) || v[0] || null;
  };
  if (tts) { scegliVoce(); tts.onvoiceschanged = scegliVoce; }
  const durata = t => Math.max(4, t.split(/\s+/).length / 2.55);
  const chiave = s => s.mod.id === 'TF' ? 'TF-0' : `${s.mod.id}-${s.si}`;
  const sottotitolo = t => { const el = $('#sott'); el.textContent = t || ''; el.classList.toggle('vuoto', !t); };
  const parla = (testo, onSegno) => {
    const gen = ++narGen; zitto(gen); narPausa = false; narAuto = false;
    const tracce = AUD && AUD.schermate[chiave(S[st.c])];
    const frasi = tracce ? (Array.isArray(tracce) ? tracce.map(x => x.t) : tracce.frasi.map(x => x.t)) : (testo.match(/[^.!?;]+[.!?;]*/g) || [testo]).map(f => f.trim());
    narDur = tracce ? (Array.isArray(tracce) ? tracce.reduce((a, x) => a + x.d, 0) : tracce.d) : durata(testo); narInizio = Date.now(); narFine = false; narModo = (tracce && !Array.isArray(tracce) && audio) ? 'file' : 'altro'; statoNar();
    player.ontimeupdate = null;
    $('#tr').innerHTML = frasi.map((f, i) => `<p data-i="${i}">${esc(f)}</p>`).join('');
    const evid = i => { $$('#tr p').forEach(p => p.classList.toggle('att', +p.dataset.i === i)); sottotitolo(frasi[i]); };
    const fine = () => { if (gen !== narGen) return; narFine = true; narPausa = false; sottotitolo(''); statoNar(); aggiorna(); };
    if (!audio) { sottotitolo(''); const tm = setTimeout(fine, ANTEPRIMA ? 300 : narDur * 1000 * 0.6); timersSch.push(tm); return; }
    let i = 0;
    // traccia audio non disponibile: si mostrano i sottotitoli con i tempi di lettura, come in assenza di voce
    let sostituito = false;
    const soloSottotitoli = () => {
      if (gen !== narGen || sostituito) return; sostituito = true; narModo = 'altro'; player.ontimeupdate = null; player.onended = null; player.onerror = null; i = 0;
      const via = () => {
        if (gen !== narGen) return;
        if (i >= frasi.length) return fine();
        evid(i);
        const tm = setTimeout(() => { if (gen !== narGen) return; i++; if (onSegno) onSegno(i / frasi.length); via(); }, durata(frasi[i]) * 1000);
        timersSch.push(tm);
      };
      via();
    };
    if (tracce && !Array.isArray(tracce)) { // un solo file per schermata, con gli istanti di inizio di ogni frase
      evid(0); player.src = 'audio/' + tracce.f;
      player.ontimeupdate = () => { if (gen !== narGen) return; const t = player.currentTime; let j = 0; tracce.frasi.forEach((x, n) => { if (t >= x.s) j = n; }); if (j !== i) { i = j; evid(i); if (onSegno) onSegno(i / tracce.frasi.length); } };
      player.onended = () => { if (gen !== narGen) return; if (onSegno) onSegno(1); fine(); };
      player.onerror = soloSottotitoli;
      player.play().catch(e => { if (gen !== narGen) return; if (e && e.name === 'NotAllowedError') fine(); else soloSottotitoli(); });
      return;
    }
    if (tracce) {
      const via = () => {
        if (gen !== narGen) return;
        if (i >= tracce.length) return fine();
        evid(i); player.src = 'audio/' + tracce[i].f;
        player.onended = () => { if (gen !== narGen) return; i++; if (onSegno) onSegno(i / tracce.length); setTimeout(via, 180); };
        player.onerror = () => { i++; via(); };
        player.play().catch(() => fine());
      };
      return via();
    }
    // nessuna voce sintetica del dispositivo: senza registrazione della voce ufficiale si mostrano solo i sottotitoli
    const via = () => {
      if (gen !== narGen) return;
      if (i >= frasi.length) return fine();
      evid(i);
      const tm = setTimeout(() => { if (gen !== narGen) return; i++; if (onSegno) onSegno(i / frasi.length); via(); }, ANTEPRIMA ? 400 : durata(frasi[i]) * 1000);
      timersSch.push(tm);
    };
    via();
  };
  function zitto(gen) { if (gen === undefined) narGen++; if (tts) tts.cancel(); try { player.pause(); } catch (e) {} }
  /* pausa, ripresa e riascolto della narrazione (revisione 17/12/2026) */
  function inRiproduzione() { return narModo === 'file' ? (!player.paused && !player.ended) : !narFine; }
  function statoNar() {
    const bp = $('#b-pausa'), br = $('#b-riasc'); if (!bp) return;
    const haNar = !!(S[st.c] && S[st.c].nar);
    bp.disabled = !(audio && haNar && (narPausa || inRiproduzione()));
    bp.classList.toggle('on', narPausa); bp.innerHTML = narPausa ? ICO_PLAY : ICO_PAUSA;
    const et = narPausa ? 'Riprendi la narrazione' : 'Pausa della narrazione'; bp.title = et; bp.setAttribute('aria-label', et);
    if (br) br.disabled = !audio || !haNar;
  }
  function pausaNar(auto) {
    if (!audio || narPausa || !inRiproduzione()) return;
    narPausa = true; narAuto = !!auto;
    if (narModo === 'file') { try { player.pause(); } catch (e) {} } else zitto();
    statoNar(); aggiorna();
  }
  function riprendiNar() {
    if (!narPausa) return; narPausa = false; narAuto = false;
    if (audio) {
      if (narModo === 'file' && player.src && !player.ended) player.play().catch(() => { narPausa = true; statoNar(); aggiorna(); });
      else if (S[st.c].nar && !narFine) parla(S[st.c].nar, completo(st.c) ? null : progRivela);
    }
    statoNar(); aggiorna();
  }
  function riascolta() { if (!audio || !S[st.c] || !S[st.c].nar) return; parla(S[st.c].nar, completo(st.c) ? null : progRivela); statoNar(); aggiorna(); }
  ['play', 'pause', 'ended'].forEach(e => player.addEventListener(e, () => statoNar()));
  $('#b-pausa').onclick = () => (narPausa ? riprendiNar() : pausaNar(false));
  $('#b-riasc').onclick = riascolta;
  /* registro degli eventi sul sistema di gestione dell’apprendimento (SCORM 1.2, cmi.interactions) */
  const evento = (id, risposta, esito, durataSec) => {
    if (!SC.lms) return;
    const n = +SC.get('cmi.interactions._count') || 0, d = new Date();
    SC.set(`cmi.interactions.${n}.id`, String(id).replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 250)); SC.set(`cmi.interactions.${n}.type`, 'performance');
    SC.set(`cmi.interactions.${n}.time`, hms(d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds()));
    if (risposta !== undefined) SC.set(`cmi.interactions.${n}.student_response`, String(risposta).slice(0, 255));
    SC.set(`cmi.interactions.${n}.result`, esito || 'neutral');
    if (durataSec !== undefined) SC.set(`cmi.interactions.${n}.latency`, '00' + hms(Math.max(0, durataSec)));
    SC.commit();
  };
  $('#b-aud').onclick = () => {
    audio = !audio; $('#b-aud').classList.toggle('on', audio);
    try { localStorage.setItem('astra-el-audio', audio ? '1' : '0'); } catch (e) {}
    if (!audio) { zitto(); narFine = true; narPausa = false; statoNar(); aggiorna(); } else parla(S[st.c].nar || '', progRivela);
  };
  $('#b-aud').classList.toggle('on', audio);
  const pann = id => { const p = $(id), ap = !p.classList.contains('aperto'); $$('.pannello').forEach(x => x.classList.remove('aperto')); p.classList.toggle('aperto', ap); };
  $('#b-ind').onclick = () => { indice(); pann('#p-ind'); };
  $('#b-tr').onclick = () => pann('#p-tr');
  const applicaSott = () => { $('#b-sott').classList.toggle('on', sott); document.body.classList.toggle('no-sott', !sott); };
  $('#b-sott').onclick = () => { sott = !sott; try { localStorage.setItem('astra-el-sott', sott ? '1' : '0'); } catch (e) {} applicaSott(); };
  applicaSott();

  /* ───────── rivelazione progressiva sincronizzata con la narrazione ───────── */
  let rivela = [], timersSch = [];
  const MOBILE = matchMedia('(max-width:820px),(max-aspect-ratio:1/1)');
  const progRivela = frac => { const n = Math.ceil(frac * rivela.length + 0.0001); rivela.slice(0, n).forEach(el => mostra(el)); };
  const mostra = el => {
    if (el.classList.contains('vis')) return;
    el.classList.add('vis');
    const sc = el.closest('.scroll'); if (sc && el.offsetTop > sc.scrollTop + sc.clientHeight - el.offsetHeight) sc.scrollTo({ top: el.offsetTop - 20, behavior: 'smooth' });
    $$('.commi li.corrente', palco).forEach(x => x.classList.remove('corrente')); if (el.matches('.commi li')) el.classList.add('corrente');
    // smartphone: la slide scorre in verticale e segue il contenuto che compare con la narrazione
    if (MOBILE.matches && !el.closest('.full')) { const p = palco.getBoundingClientRect(), r = el.getBoundingClientRect(); if (r.bottom > p.bottom - 12) palco.scrollTo({ top: palco.scrollTop + r.bottom - p.bottom + 24, behavior: 'smooth' }); }
  };
  const avviaRivela = () => {
    rivela = $$('.an,.an-s', palco);
    const fisso = rivela.filter(el => el.dataset.subito !== undefined); fisso.forEach(mostra);
    rivela = rivela.filter(el => el.dataset.subito === undefined);
    const passo = ANTEPRIMA ? 90 : Math.min(1400, Math.max(220, (narDur * 1000 * 0.7) / Math.max(1, rivela.length)));
    rivela.forEach((el, i) => timersSch.push(setTimeout(() => mostra(el), 150 + i * passo)));
  };

  /* ───────── vincoli di completamento ───────── */
  let obbligo = null; // {fatto:()=>bool, testo:''}
  const completo = i => st.d[i] === 1;
  const tempoOk = i => st.t[i] >= S[i].sec * FATTORE;
  const verifica = () => {
    const i = st.c, s = S[i];
    if (completo(i)) return true;
    const ok = tempoOk(i) && (!obbligo || obbligo.fatto()) && (narFine || !audio || ANTEPRIMA) && s.t !== 'testfinale';
    if (ok) { st.d[i] = 1; salva(true); indice(); }
    return ok;
  };
  const aggiorna = () => {
    const i = st.c, s = S[i], fatto = verifica();
    bAv.disabled = !fatto || i >= S.length - 1;
    bAv.classList.toggle('pronto', fatto && i < S.length - 1);
    bInd.disabled = i === 0;
    const rest = Math.max(0, Math.ceil(s.sec * FATTORE - st.t[i]));
    const tm = $('#timer'), fg = $('.fg', tm), frac = s.sec ? Math.min(1, st.t[i] / (s.sec * FATTORE)) : 1;
    fg.style.strokeDashoffset = 138.2 * (1 - (completo(i) ? 1 : frac));
    tm.classList.toggle('fatto', completo(i) || rest === 0);
    $('span', tm).textContent = completo(i) ? '✓' : `${Math.floor(rest / 60)}:${String(rest % 60).padStart(2, '0')}`;
    let r = '';
    if (!completo(i) && s.t !== 'testfinale') {
      if (MV.pend) r = (Date.now() - MV.pend.t > 30000) ? 'Conteggio del tempo sospeso: svolgere l’esercitazione' : 'Svolgere l’esercitazione in corso';
      else if (obbligo && !obbligo.fatto()) r = obbligo.testo;
      else if (narPausa && !narFine && audio && !VD.aperto) r = 'Narrazione in pausa: premere Riprendi (il tempo non decorre)';
      else if (rest > 0) r = 'Tempo minimo di permanenza in corso';
      else if (!narFine && audio) r = 'Attendi la fine della narrazione';
    }
    if (SC.guasto) r = 'Salvataggio non riuscito: controllare la connessione a Internet';
    req.textContent = r;
    const fatti = S.slice(0, -1).reduce((a, x, k) => a + (completo(k) ? x.sec : Math.min(st.t[k], x.sec)), 0);
    $('#avz').style.width = (100 * fatti / TOT_SEC).toFixed(2) + '%';
    $('#pos').textContent = `${i + 1} / ${S.length}`;
  };

  /* ───────── regola dei 30 secondi: micro-verifiche di attenzione ─────────
     Quando la narrazione è terminata e il tempo minimo della schermata non è ancora trascorso,
     il corsista riceve entro 20–25 s una micro-verifica generata dai contenuti della schermata
     (completamento di un dato normativo o tecnico, oppure riconoscimento di un contenuto).
     Se la verifica resta senza risposta per più di 30 s, il conteggio del tempo si sospende. */
  const MV = { prossima: 0, pend: null, fatte: 0, giuste: 0, ultimoClic: 0 };
  if (st.mv) { MV.fatte = st.mv[0] | 0; MV.giuste = st.mv[1] | 0; }
  ['pointerdown', 'keydown'].forEach(e => addEventListener(e, () => { MV.ultimoClic = Date.now(); }, { passive: true }));
  const UNITA = 'ore|giorni|mesi|anni|minuti|secondi|kWh|kWp|kW|MWh|MW|mg\\/Nm³|µg\\/m³|mg\\/m³|mg\\/kg|g\\/h|kg\\/h|kg\\/m²|kg|tonnellate|t|m²|m³|m|cm|mm|€\\/MWh|euro|€|°C|dB\\(A\\)|dB|lavoratori|quote|%';
  const RE_TOK = [
    new RegExp('(?<![\\w.,])(\\d{1,3}(?:\\.\\d{3})*(?:,\\d+)?)\\s?(' + UNITA + ')(?![\\wà-ù])', 'g'),
    /\bartt?\.\s?\d+(?:-(?:bis|ter|quater|quinquies|sexies|septies|octies|novies|decies|undecies|duodecies|terdecies|quaterdecies|quinquiesdecies|sexiesdecies))?(?:\.\d+)?/g,
    /\b(?:D\.lgs\.|D\.M\.|D\.P\.R\.|L\.|D\.L\.)\s?\d+\/\d{4}/g,
    /\b(?:Reg\.|Dir\.)\s(?:\((?:UE|CE)\)\s)?\d{2,4}\/\d{1,4}/g,
    /\bUNI(?:\sCEI)?(?:\sEN)?(?:\sISO)?(?:\/IEC)?\s\d{3,5}(?:-\d)?/g,
    /\bCEI(?:\sEN)?\s\d{1,5}(?:-\d{1,3})?/g,
    /\bH\d{3}\b/g
  ];
  const classeTok = t => { for (let k = 0; k < RE_TOK.length; k++) { RE_TOK[k].lastIndex = 0; const m = RE_TOK[k].exec(t); if (m && m[0] === t) return k === 0 ? 'n:' + m[2] : 'r' + k; } return null; };
  const frasi = s => [s.lead, ...(s.punti || []), s.appro].filter(Boolean).flatMap(x => String(x).split(/(?<=[.;:])\s+(?=[A-ZÀ-Ù])/)).map(x => x.trim()).filter(x => x.length > 25 && x.length < 260);
  const tokens = f => { const out = []; RE_TOK.forEach(re => { re.lastIndex = 0; let m; while ((m = re.exec(f))) out.push(m[0]); }); return [...new Set(out)]; };
  let CORPUS = null;
  const corpus = () => {
    if (CORPUS) return CORPUS; CORPUS = {};
    S.forEach(s => frasi(s).forEach(f => tokens(f).forEach(t => { const c = classeTok(t); if (c) (CORPUS[c] = CORPUS[c] || new Set()).add(t); })));
    return CORPUS;
  };
  const varianti = t => { // varianti numeriche dello stesso dato, se il corso non offre alternative sufficienti
    const m = /^(\d{1,3}(?:\.\d{3})*(?:,\d+)?)(\s?)(.*)$/.exec(t); if (!m) return [];
    const v = parseFloat(m[1].replace(/\./g, '').replace(',', '.')); if (!isFinite(v) || v === 0) return [];
    const fmt = x => (Number.isInteger(x) ? x.toLocaleString('it-IT') : x.toLocaleString('it-IT', { maximumFractionDigits: 2 }));
    return [v * 2, v / 2, v * 3, v + (v >= 10 ? 10 : 1)].map(x => fmt(x) + m[2] + m[3]);
  };
  const mischia = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(x => x[1]);
  const USATE = new Set();
  const candidati = () => {
    const i = st.c, out = [S[i]];
    for (let k = i - 1; k >= 0 && out.length < 16; k--) if (S[k].mod === S[i].mod && S[k].t === 'testo') out.push(S[k]);
    S.forEach(x => { if (x.t === 'testo' && x !== S[i] && out.length < 40 && S.indexOf(x) < i) out.push(x); });
    return out;
  };
  const distrattori = (t, f) => {
    const c = classeTok(t); if (!c) return [];
    let alt = mischia([...(corpus()[c] || [])].filter(x => x !== t && !f.includes(x)));
    if (alt.length < 2) alt = alt.concat(varianti(t).filter(x => !f.includes(x) && !alt.includes(x)));
    return alt;
  };
  const coppie = cand => { // frasi con dato tecnico o normativo, non ancora usate
    const r = [];
    for (const s of cand) for (const f of mischia(frasi(s))) for (const t of mischia(tokens(f))) {
      const alt = distrattori(t, f); if (alt.length < 2) continue;
      r.push({ s, f, t, alt }); break;
    }
    return r;
  };
  const generaMicro = () => {
    const cand = candidati(), cp = mischia(coppie(cand)).filter(x => !USATE.has(x.f));
    // esercitazioni redatte nel corso (verifiche intermedie, vero/falso, casi) dei moduli già affrontati
    const banca = [];
    S.slice(0, st.c + 1).forEach((x, k) => {
      if (x.t === 'verifica') (x.domande || []).forEach((d, j) => banca.push({ tipo: 'domanda', fonte: x, testo: d[0], giusta: d[1][d[2]], opz: mischia(d[1].slice()), frase: d[3] || '', chiave: 'D' + k + '-' + j }));
      if (x.t === 'vf') (x.voci || []).forEach((v, j) => banca.push({ tipo: 'vf', fonte: x, testo: v[0], giusta: v[1] ? 'Vero' : 'Falso', opz: ['Vero', 'Falso'], frase: v[2] || '', chiave: 'V' + k + '-' + j }));
      if (x.t === 'caso' && k !== st.c) banca.push({ tipo: 'caso', fonte: x, testo: x.scena + ' ' + x.domanda, giusta: (x.opz.find(o => o[1]) || [])[0], opz: mischia(x.opz.map(o => o[0])), frase: (x.opz.find(o => o[1]) || [])[2] || '', chiave: 'C' + k });
    });
    const libere = mischia(banca.filter(b => !USATE.has(b.chiave)));
    if (libere.length && Math.random() < 0.45) { USATE.add(libere[0].chiave); return libere[0]; }
    const tipi = mischia(['completa', 'vf', 'abbina', 'completa', 'vf', 'riconosci']);
    for (const tipo of tipi) {
      if (tipo === 'completa' && cp.length) { const x = cp[0]; USATE.add(x.f); return { tipo, fonte: x.s, testo: x.f.replace(x.t, '______'), giusta: x.t, opz: mischia([x.t, x.alt[0], x.alt[1]]), frase: x.f }; }
      if (tipo === 'vf' && cp.length) {
        const x = cp[0]; USATE.add(x.f); const vero = Math.random() < 0.5;
        return { tipo, fonte: x.s, testo: vero ? x.f : x.f.replace(x.t, x.alt[0]), giusta: vero ? 'Vero' : 'Falso', opz: ['Vero', 'Falso'], frase: x.f };
      }
      if (tipo === 'abbina' && cp.length >= 3) {
        const sel = []; for (const x of cp) if (!sel.some(y => y.t === x.t)) { sel.push(x); if (sel.length === 3) break; }
        if (sel.length < 3) continue; sel.forEach(x => USATE.add(x.f));
        return { tipo, fonte: sel[0].s, voci: sel.map(x => ({ testo: x.f.replace(x.t, '______'), giusta: x.t, frase: x.f })), opz: mischia(sel.map(x => x.t)) };
      }
      if (tipo === 'riconosci') {
        const s = S[st.c], propri = frasi(s).filter(f => !USATE.has('R' + f)); if (!propri.length) continue;
        const altri = mischia(S.filter(x => x.mod !== s.mod && x.t === 'testo').flatMap(frasi)).slice(0, 2); if (altri.length < 2) continue;
        const g = propri[Math.floor(Math.random() * propri.length)]; USATE.add('R' + g);
        return { tipo, fonte: s, testo: `Quale dei seguenti contenuti è trattato nella schermata «${s.tit}»?`, giusta: g, opz: mischia([g, ...altri]), frase: g };
      }
    }
    if (USATE.size) { USATE.clear(); return generaMicro.ripeti ? null : (generaMicro.ripeti = 1, (() => { const q = generaMicro(); generaMicro.ripeti = 0; return q; })()); }
    return null;
  };
  const microBox = () => $('#micro');
  const ETICH = { domanda: 'Rispondere alla domanda', caso: 'Analizzare il caso e scegliere la condotta corretta', completa: 'Completare con il dato corretto', vf: 'Stabilire se l’affermazione è vera o falsa', abbina: 'Associare a ciascuna frase il dato corretto', riconosci: 'Riconoscere il contenuto' };
  const mostraMicro = () => {
    const q = generaMicro(); if (!q) { MV.prossima = 0; return; }
    MV.pend = { q, t: Date.now() };
    const b = microBox(), n = MV.fatte + 1;
    const testa = `<div class="mv-testa">${ico('FaCircleQuestion')}<b>Esercitazione ${n}</b><span>${ETICH[q.tipo]}${q.fonte !== S[st.c] ? ' · ripasso: ' + esc(q.fonte.tit) : ''}</span><em id="mv-cnt">30 s</em></div>`;
    const chiudi = (ok, testoEsito) => {
      MV.fatte++; if (ok) MV.giuste++;
      $('#mv-esito', b).textContent = testoEsito;
      const cn = $('#mv-cnt', b); if (cn) cn.textContent = ok ? 'corretto' : 'registrata';
      MV.pend = null; MV.prossima = Date.now() + (ok ? 5000 : 10000); // l’esercitazione successiva segue senza pause morte
      st.mv = [MV.fatte, MV.giuste];
      aggiorna();
    };
    if (q.tipo === 'abbina') {
      b.innerHTML = testa + q.voci.map((v, k) => `<div class="mv-ab"><p class="mv-q">«${esc(v.testo)}»</p><select class="mv-sel" data-k="${k}"><option value="">— scegliere —</option>${q.opz.map(o => `<option>${esc(o)}</option>`).join('')}</select></div>`).join('') + `<div class="mv-opz"><button class="mv-o" id="mv-ver" disabled>Verifica</button></div><p class="mv-esito" id="mv-esito"></p>`;
      const sels = $$('.mv-sel', b), ver = $('#mv-ver', b);
      sels.forEach(x => x.onchange = () => { ver.disabled = sels.some(y => !y.value); if (MV.pend) MV.pend.t = Date.now(); });
      ver.onclick = () => {
        let giuste = 0; sels.forEach(x => { const v = q.voci[+x.dataset.k]; const ok = x.value === v.giusta; if (ok) giuste++; x.classList.add(ok ? 'giusta' : 'errata'); x.disabled = true; });
        ver.disabled = true;
        chiudi(giuste === 3, `${giuste} associazioni corrette su 3. ` + q.voci.map(v => '«' + v.frase + '»').join(' '));
      };
    } else {
      b.innerHTML = testa + `<p class="mv-q">${['riconosci', 'domanda', 'caso'].includes(q.tipo) || q.chiave ? esc(q.testo) : '«' + esc(q.testo) + '»'}</p><div class="mv-opz">${q.opz.map((o, k) => `<button class="mv-o" data-k="${k}">${esc(o)}</button>`).join('')}</div><p class="mv-esito" id="mv-esito"></p>`;
      $$('.mv-o', b).forEach(bt => bt.onclick = () => {
        const ok = q.opz[+bt.dataset.k] === q.giusta;
        $$('.mv-o', b).forEach(x => { x.disabled = true; if (q.opz[+x.dataset.k] === q.giusta) x.classList.add('giusta'); });
        if (!ok) bt.classList.add('errata');
        chiudi(ok, (ok ? 'Corretto. ' : 'Risposta non corretta. ') + (q.tipo === 'riconosci' || !q.frase ? '' : (q.tipo === 'completa' || (q.tipo === 'vf' && !q.chiave) ? 'Testo di riferimento: «' + q.frase + '»' : q.frase)) + (ok || q.tipo === 'vf' ? '' : ' Risposta corretta: ' + q.giusta + '.'));
      });
    }
    b.classList.add('on');
  };
  const chiudiMicro = () => { MV.pend = null; MV.prossima = 0; const b = microBox(); if (b) { b.classList.remove('on'); b.innerHTML = ''; } };
  /* restituisce false se il conteggio del tempo va sospeso */
  const cicloMicro = () => {
    if (ANTEPRIMA) return true;
    const i = st.c, s = S[i], now = Date.now();
    if (completo(i) || s.t === 'testfinale' || SERVIZIO[s.t]) { if (MV.pend) chiudiMicro(); return true; } // R1: nessuna micro-verifica sulle schermate di servizio
    if (MV.pend) {
      const r = 30 - Math.floor((now - MV.pend.t) / 1000); const c = $('#mv-cnt'); if (c) c.textContent = r > 0 ? r + ' s' : 'tempo sospeso';
      return r > 0;
    }
    const rest = s.sec * FATTORE - st.t[i];
    if (rest <= 8 || (!narFine && audio)) { MV.prossima = 0; return true; }
    if (obbligo && !obbligo.fatto()) return true; // il corsista sta svolgendo l’attività obbligatoria della schermata
    if (!MV.prossima) MV.prossima = now + (s.t === 'testo' ? 12000 : 4000); // breve tempo di lettura, poi esercitazione continua
    if (now >= MV.prossima) mostraMicro();
    return true;
  };


  /* ───────── video di approfondimento (revisione 17/12/2026) ─────────
     Risorsa facoltativa collegata alla schermata: non condiziona l’avanzamento.
     modo «file»: filmato incluso nel pacchetto (solo materiale proprio o con autorizzazione scritta), con misura dei secondi visti;
     modo «link»: filmato consultabile sul sito del titolare, aperto in una nuova scheda, con registrazione dell’apertura e della durata dell’assenza.
     Stato per video: [aperture, secondi visti, completato, secondi di consultazione esterna]. */
  const VIDEO = window.VIDEO_CORSO || {};
  const VD = { aperto: false, v: null, lista: [], el: null, visti: null, ultimo: null, attesa: null, t0: 0 };
  document.querySelector('#app').insertAdjacentHTML('beforeend', `<div class="ov-video" id="ov-video" role="dialog" aria-modal="true" aria-labelledby="vd-tit"><div class="vd-box">
    <button class="vd-chiudi" id="vd-chiudi" aria-label="Chiudi il video e torna alla lezione">${ico('FaXmark')}</button>
    <div class="vd-tabs" id="vd-tabs"></div><h3 id="vd-tit"></h3><p class="vd-meta" id="vd-meta"></p>
    <div class="vd-palco" id="vd-palco"></div><div class="vd-scene" id="vd-scene"></div>
    <p class="vd-desc" id="vd-desc"></p><p class="vd-stato" id="vd-stato" aria-live="polite"></p><p class="vd-cred" id="vd-cred"></p></div></div>`);
  const recVideo = v => { st.v = st.v || {}; return (st.v[v.id] = st.v[v.id] || [0, 0, 0, 0]); };
  const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const statoVideo = () => {
    const v = VD.v; if (!v) return; const r = recVideo(v);
    $('#vd-stato').textContent = v.modo === 'file'
      ? `Visione registrata: ${mmss(r[1])}${v.durata ? ' su ' + mmss(v.durata) : ''}${r[2] ? ' · visione completata' : ''}`
      : `Aperture registrate: ${r[0]}${r[3] ? ' · consultazione esterna: ' + mmss(r[3]) : ''}`;
  };
  function apriVideo(lista, k) {
    VD.lista = lista; VD.aperto = true; VD.t0 = Date.now(); pausaNar(true); chiudiMicro();
    $('#vd-tabs').innerHTML = lista.length > 1 ? lista.map((x, i) => `<button class="vd-tab${i === k ? ' on' : ''}" data-i="${i}">${esc(x.titolo)}</button>`).join('') : '';
    $$('#vd-tabs .vd-tab').forEach(b => b.onclick = () => { fermaVideo(); mostraVideo(+b.dataset.i); $$('#vd-tabs .vd-tab').forEach(x => x.classList.toggle('on', x === b)); });
    $('#ov-video').classList.add('on'); mostraVideo(k); $('#vd-chiudi').focus();
  }
  function mostraVideo(k) {
    const v = VD.v = VD.lista[k], r = recVideo(v); VD.el = null; VD.ultimo = null; VD.attesa = null;
    $('#vd-tit').textContent = v.titolo;
    $('#vd-meta').textContent = [v.fonte, v.durata ? 'durata ' + mmss(v.durata) : '', v.lingua].filter(Boolean).join(' · ');
    $('#vd-desc').textContent = v.descrizione || '';
    $('#vd-cred').textContent = [v.crediti, v.licenza].filter(Boolean).join(' — ');
    const sc = $('#vd-scene'); sc.innerHTML = '';
    if (v.modo === 'file') {
      r[0]++; VD.visti = new Uint8Array(Math.ceil((v.durata || 0) + 2));
      $('#vd-palco').innerHTML = `<video id="vd-el" controls playsinline preload="metadata" ${v.poster ? `poster="${esc(v.poster)}"` : ''}><source src="${esc(v.src)}" type="video/mp4">${v.sottotitoli ? `<track kind="captions" srclang="it" label="Italiano" src="${esc(v.sottotitoli)}" default>` : ''}Il dispositivo non riproduce il filmato.</video>`;
      const el = VD.el = $('#vd-el');
      el.addEventListener('loadedmetadata', () => { if (!v.durata && isFinite(el.duration)) { v.durata = el.duration; VD.visti = new Uint8Array(Math.ceil(el.duration + 2)); } statoVideo(); });
      el.addEventListener('timeupdate', () => {
        const t = el.currentTime, s = Math.floor(t);
        if (!el.seeking && VD.ultimo !== null && t - VD.ultimo > 0 && t - VD.ultimo < 1.5) { // riproduzione continua: si registra ogni secondo interamente visto
          const sp = Math.floor(VD.ultimo); if (s > sp && sp < VD.visti.length && !VD.visti[sp]) { VD.visti[sp] = 1; r[1] = Math.min((v.durata || 1e9), r[1] + 1); }
        }
        VD.ultimo = t;
        if (!r[2] && v.durata && r[1] >= 0.9 * v.durata) { r[2] = 1; evento('video_' + v.id + '_completato', Math.round(r[1]) + ' s', 'correct', r[1]); salva(true); }
        statoVideo();
      });
      el.addEventListener('seeking', () => { VD.ultimo = null; });
      el.addEventListener('error', () => { $('#vd-stato').textContent = 'Il filmato non è disponibile: la lezione prosegue normalmente.'; });
      (v.scene || []).forEach(x => { const b = document.createElement('button'); b.className = 'vd-sc'; b.textContent = `${mmss(x.t)} · ${x.titolo}`; b.onclick = () => { el.currentTime = x.t; el.play().catch(() => {}); }; sc.appendChild(b); });
      evento('video_' + v.id + '_aperto', 'file', 'neutral');
    } else {
      $('#vd-palco').innerHTML = `<div class="vd-link"><p>Il filmato è pubblicato dal titolare dei diritti sul proprio sito e si apre in una nuova scheda. La lezione resta in pausa e riprende al rientro.</p><a class="btn prim" id="vd-apri" href="${esc(v.url)}" target="_blank" rel="noopener noreferrer">Apri il filmato sul sito del titolare</a>${v.cerca ? `<p class="vd-cerca">Titolo da selezionare nel sito: <b>${esc(v.cerca)}</b></p>` : ''}</div>`;
      $('#vd-apri').addEventListener('click', () => { r[0]++; VD.attesa = v; evento('video_' + v.id + '_aperto', 'link', 'neutral'); salva(true); statoVideo(); });
      (v.scene || []).forEach(x => { const b = document.createElement('span'); b.className = 'vd-sc statica'; b.textContent = `${mmss(x.t)} · ${x.titolo}`; sc.appendChild(b); });
    }
    statoVideo(); salva(false);
  }
  function cicloVideo(dt) { // il tempo della schermata decorre solo mentre il filmato incluso è in riproduzione
    const el = VD.el; if (el && !el.paused && !el.ended && !completo(st.c)) { st.t[st.c] = Math.min(st.t[st.c] + dt, 99999); SESS.e += dt; }
  }
  function pausaVideo() { try { if (VD.el && !VD.el.paused) VD.el.pause(); } catch (e) {} }
  function rientroVideo(sec) { const v = VD.attesa; if (!v) return; const r = recVideo(v); r[3] = Math.round(r[3] + sec); VD.attesa = null; evento('video_' + v.id + '_rientro', Math.round(sec) + ' s', 'neutral', sec); salva(true); statoVideo(); }
  function fermaVideo() { const v = VD.v; if (!v) return; pausaVideo(); const r = recVideo(v); if (v.modo === 'file') evento('video_' + v.id + '_chiuso', Math.round(r[1]) + ' s visti', r[2] ? 'correct' : 'neutral', r[1]); $('#vd-palco').innerHTML = ''; VD.el = null; }
  function chiudiVideo() { if (!VD.aperto) return; fermaVideo(); VD.aperto = false; VD.v = null; $('#ov-video').classList.remove('on'); salva(true); if (narPausa && narAuto) riprendiNar(); aggiorna(); }
  $('#vd-chiudi').onclick = chiudiVideo;
  $('#ov-video').addEventListener('click', e => { if (e.target.id === 'ov-video') chiudiVideo(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && VD.aperto) chiudiVideo(); });

  /* ───────── conteggio del tempo e presenza ───────── */
  let presT0 = 0, ultimoInput = Date.now(), inPausa = false, prossimaPres = Date.now() + rnd(9, 14) * 60000, presTimer = null;
  function rnd(a, b) { return a + Math.random() * (b - a); }
  ['pointerdown', 'keydown', 'wheel', 'touchstart', 'mousemove'].forEach(e => addEventListener(e, () => { ultimoInput = Date.now(); }, { passive: true }));
  const presenza = () => {
    if (ANTEPRIMA || inPausa) return;
    inPausa = true; pausaNar(true); presT0 = Date.now();
    const cod = String(Math.floor(rnd(10, 99))), alt = new Set([cod]); while (alt.size < 4) alt.add(String(Math.floor(rnd(10, 99))));
    $('#pres-cod').textContent = cod;
    $('#pres-bt').innerHTML = [...alt].sort(() => Math.random() - .5).map(c => `<button class="btn ${c === cod ? '' : ''}" data-c="${c}">${c}</button>`).join('');
    $('#ov-pres').classList.add('on');
    let sec = 60; $('#pres-cnt').textContent = `Tempo per rispondere: ${sec} s`;
    presTimer = setInterval(() => { sec--; $('#pres-cnt').textContent = sec > 0 ? `Tempo per rispondere: ${sec} s` : 'Conteggio del tempo sospeso: premi il codice corretto per riprendere.'; if (sec <= 0) clearInterval(presTimer); }, 1000);
    $$('#pres-bt button').forEach(b => b.onclick = () => {
      if (b.dataset.c !== cod) { b.disabled = true; return; }
      clearInterval(presTimer); $('#ov-pres').classList.remove('on'); inPausa = false; ultimoInput = Date.now();
      prossimaPres = Date.now() + rnd(9, 14) * 60000;
      if (SC.lms) { SC.set('cmi.comments', 'Presenza confermata ' + new Date().toISOString()); SC.commit(); }
      const att = (Date.now() - presT0) / 1000; SESS.p += att; SESS.np++; evento('presenza_' + (st.c + 1) + '_' + Date.now().toString(36), 'confermata', 'correct', att);
      if (narPausa && narAuto) riprendiNar(); else if (S[st.c].nar && audio && !narFine && !narPausa && !inRiproduzione()) parla(S[st.c].nar, progRivela);
    });
  };
  let tick = Date.now();
  setInterval(() => {
    const now = Date.now(), dt = Math.min(2, (now - tick) / 1000); tick = now;
    if (document.visibilityState !== 'visible' || inPausa) return;
    if (VD.aperto) { cicloVideo(dt); aggiorna(); return; } // video di approfondimento aperto
    if (narPausa && !narFine) { aggiorna(); return; } // narrazione in pausa: il tempo non decorre
    if (now - ultimoInput > 5 * 60000 && !ANTEPRIMA) { presenza(); return; }
    if (now > prossimaPres && !completo(st.c)) { presenza(); return; }
    const contaTempo = cicloMicro();
    if (!completo(st.c) && contaTempo) { st.t[st.c] = Math.min(st.t[st.c] + dt, 99999); SESS.e += dt; }
    aggiorna();
  }, 1000);
  setInterval(() => salva(true), 30000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') { SESS.t0p = Date.now(); if (!narPausa) pausaNar(true); if (VD.aperto) pausaVideo(); salva(true); }
    else { if (SESS.t0p) { SESS.p += (Date.now() - SESS.t0p) / 1000; SESS.np++; if (VD.attesa) rientroVideo((Date.now() - SESS.t0p) / 1000); SESS.t0p = 0; } if (narPausa && narAuto && !VD.aperto) riprendiNar(); }
  });

  /* ───────── indice ───────── */
  const indice = () => {
    let h = '', mi = -1;
    S.forEach((s, i) => {
      if (s.mi !== mi) { if (mi >= 0) h += '</div>'; mi = s.mi; h += `<div class="m"><b>${esc(s.mod.titolo)}</b>`; }
      const acc = i === 0 || completo(i - 1) || completo(i);
      h += `<button data-i="${i}" class="${i === st.c ? 'cur' : ''} ${completo(i) ? 'ok' : ''}" ${acc ? '' : 'disabled'}><i>${completo(i) ? '✓' : ''}</i>${esc(s.tit || s.mod.titolo)}</button>`;
    });
    $('#ind').innerHTML = h + '</div>';
    $$('#ind button').forEach(b => b.onclick = () => { vai(+b.dataset.i); pann('#p-ind'); });
  };

  /* ───────── rendering ───────── */
  const testa = (s, extra = '') => `<div class="sch-testa an" data-subito><div><div class="mod">${esc(s.mod.id === 'M0' ? 'Introduzione' : s.mod.id === 'TF' ? (PROVA ? 'Prova gratuita' : 'Verifica finale') : (/^(Modulo|Unità|UD)/.test(s.mod.titolo) ? s.mod.titolo : 'Modulo ' + s.mod.id.slice(1) + ' · ' + s.mod.titolo))}</div><h2>${esc(s.tit)}</h2>${s.sott ? `<div class="sott">${esc(s.sott)}</div>` : ''}</div>${s.rif ? `<div class="rif">${esc(s.rif)}</div>` : ''}${extra}</div>`;
  const foto = n => `img/${n}.jpg`;
  const CREDITI = window.FOTO_CREDITI || {}; // nome dell'immagine → [titolarità e licenza, testo alternativo, inquadratura orizzontale %]
  const credito = (n, tag) => CREDITI[n] ? `<${tag} class="cred">${esc(CREDITI[n][0])}</${tag}>` : '';
  const fondo = n => (!n || n === '-') ? '<div class="foto nofoto"></div>' : `<div class="foto${/^inf_/.test(n) ? ' inf' : ''}" style="background-image:url(${foto(n)})${(CREDITI[n] || [])[2] >= 0 ? `;background-position:${CREDITI[n][2]}% 50%` : ''}"></div>${credito(n, 'span')}`;
  const FOTO = (window.FOTO_CORSO && window.FOTO_CORSO.length) ? window.FOTO_CORSO : ['sicurezza', 'sicurezza2', 'sicurezza3', 'hero1', 'chi', 'aziende'];
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const svgISO = c => ISO[c] || '';
  const coloriLiv = v => v <= 2 ? ['#00A050', 'Basso', 'Rischio accettabile: mantenere le misure e verificarle nel tempo.'] : v <= 4 ? ['#C9A100', 'Medio-basso', 'Interventi da programmare nel medio periodo, con verifiche periodiche.'] : v <= 8 ? ['#E07000', 'Medio-alto', 'Interventi da programmare con urgenza, nel breve periodo.'] : ['#C81F26', 'Alto', 'Interventi immediati: il rischio non è accettabile.'];

/* ───────── grafici dinamici esplorabili (soglie, calcolo, flusso, intervalli) ─────────
     tracciati sottili su immagine attinente all'argomento, etichette dirette, dimensioni calcolate sullo spazio reale (rev. 24/12/2026) */
  const GR = {};
  const fmtN = (v, d = 1) => Number(v).toLocaleString('it-IT', { maximumFractionDigits: d, useGrouping: 'always' });
  const cifre = p => (String(p || 1).split('.')[1] || '').length; // decimali richiesti dal passo del cursore
  const conUnita = u => u ? (u === '%' ? '%' : ' ' + u) : '';
  const unitaDi = i => { const p = String(i.unita || '').split(' ')[0]; return p.length > 3 && i.nome.includes(p) ? '' : i.unita || ''; }; // l'unità già scritta nel nome della grandezza non si ripete
  const LUCE = { '#00b050': '#86F2BE', '#00a050': '#86F2BE', '#c9a100': '#FFC861', '#e07000': '#FFB070', '#c81f26': '#FFA596', '#c00000': '#FFA596', '#0f5c6b': '#86F2BE', '#2b7a8a': '#5FE3E8', '#5a9aa6': '#8CCBFF' };
  const luce = c => LUCE[String(c || '').toLowerCase()] || '#5FE3E8';
  const pannello = (s, dentro, cl = '') => {
    const n = (window.FOTO_GRAF || {})[`${s.mod.id}-${s.si}`];
    return `<div class="gr-pan ${cl}">${n ? `<div class="gr-foto" style="background-image:url(${foto(n)})"></div>` : ''}<div class="gr-in">${dentro}</div>${n ? credito(n, 'span') : ''}</div>`;
  };
  const titG = t => `<div class="gr-tit">${esc(t).replace('LEX,8h', 'L<sub>EX,8h</sub>').replace(/CO2/g, 'CO₂')}</div>`;
  /* soglie: cursore lungo una scala con zone normative (es. livelli d'azione) */
  GR.soglie = s => {
    const g = s.grafico, n = g.zone.length, p = v => 100 * (v - g.min) / (g.max - g.min), lim = [g.min, ...g.zone.map(z => Math.min(z.fino, g.max))], D = cifre(g.passo), u = conUnita(g.unita);
    let prec = -100;
    const tratti = g.zone.map((z, k) => `<i class="gs-tr${k === n - 1 ? ' fine' : ''}" style="left:${p(lim[k]).toFixed(2)}%;width:${(p(lim[k + 1]) - p(lim[k])).toFixed(2)}%;--c:${luce(z.colore)}"></i>`).join('');
    const nodi = g.zone.slice(0, -1).map(z => { const x = p(z.fino), alto = x - prec < 22; prec = alto ? -100 : x; return `<b class="gs-no" style="left:${x.toFixed(2)}%"></b><span class="gs-vl${alto ? ' alto' : ''}" style="left:${x.toFixed(2)}%">${fmtN(z.fino, Math.max(D, 1))}${esc(u)}</span>`; }).join('');
    const rami = g.zone.map((z, k) => { const a = (p(lim[k]) + p(lim[k + 1])) / 2, b = 100 * (k + .5) / n; return `<path data-k="${k}" d="M${a.toFixed(2)} 0V48C${a.toFixed(2)} 84 ${b.toFixed(2)} 62 ${b.toFixed(2)} 100" style="--c:${luce(z.colore)}"/>`; }).join('');
    return pannello(s, `${titG(g.variabile)}
      <div class="gs-asse" id="gs-asse">${tratti}${nodi}<input type="range" id="gr-in" min="${g.min}" max="${g.max}" step="${g.passo || 1}" value="${g.iniziale ?? g.min}" aria-label="${esc(g.variabile)}"><output class="gs-val" id="gr-val" for="gr-in"></output></div>
      <svg class="gs-rami" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${rami}</svg>
      <div class="gs-zone" style="--n:${n}">${g.zone.map((z, k) => `<div class="gs-z" data-k="${k}" style="--c:${luce(z.colore)}"><b>${esc(z.nome)}</b><p>${esc(z.testo)}</p></div>`).join('')}</div>
      <div class="gr-avanz" id="gr-avanz"></div><div class="gr-voce" id="gr-esito" aria-live="polite"></div>`, 'g-soglie');
  };
  /* calcolo: dati a sinistra, risultato disegnato a destra. La forma dipende dai dati del calcolo: contributi → punti su linea;
     due grandezze omogenee → linea di confronto; percentuale → arco sottile; altri casi → andamento al variare dell'ultimo dato modificato */
  const formaCalcolo = g => g.risultati ? (g.quote ? 'quote' : g.risultati.length === 2 && !g.risultati.some(r => r.unita) ? 'confronto' : 'arco') : g.unita === '%' ? 'arco' : 'andamento';
  GR.calcolo = s => {
    const g = s.grafico, f = formaCalcolo(g), u = r => r.unita || g.unita || '', R = g.risultati || [], tu = (t, x) => t + (x ? ` (${x})` : '');
    const numero = (r, k) => `<div class="gr-ris"><span>${esc(r.nome)}</span><b data-out="${k}"></b></div>`;
    const visto = f === 'quote' ? `<div class="gr-multi">${R.map(numero).join('')}</div><div class="gr-tit" id="gr-parti"></div><div class="gr-quote" id="gr-quote">${g.quote.map(q => `<div class="gq"><span>${esc(q.nome)}</span><b></b><i><u></u></i></div>`).join('')}</div>`
      : `${titG(f === 'andamento' ? tu(g.risultato, g.unita) : f === 'confronto' ? tu('Valori a confronto', g.unita) : R.length ? R[0].nome : g.risultato)}<div class="gr-dis" id="gr-dis"></div>${f === 'arco' && R.length > 1 ? `<div class="gr-multi uno">${numero(R[1], 1)}</div>` : ''}`;
    return `<div class="gc${g.ingressi.length < 4 ? ' pochi' : ''}"><div class="gc-dati"><div class="gr-formula">${esc(g.formula_testo)}</div>${g.ingressi.map(i => `<label class="gr-sl"><span>${esc(i.nome)}</span><b data-v="${i.id}"></b><input type="range" data-id="${i.id}" min="${i.min}" max="${i.max}" step="${i.passo || 1}" value="${i.val}"></label>`).join('')}<div class="gr-esito" id="gr-esito"></div><div class="gr-avanz" id="gr-avanz"></div></div>
      ${pannello(s, `${visto}<div class="gr-voce" id="gr-out" aria-live="polite"></div>`, 'g-calcolo g-' + f)}</div>`;
  };
  GR.flusso = s => pannello(s, `<ol class="gr-flusso" style="--n:${s.grafico.passi.length}">${s.grafico.passi.map((p, k) => `<li><button class="gr-nodo" data-k="${k}"><span class="n">${k + 1}</span><b>${esc(p.nome)}</b>${p.tempo ? `<em>${esc(p.tempo)}</em>` : ''}</button></li>`).join('')}</ol><div class="gr-dett" id="gr-dett" aria-live="polite">Selezionare ciascuna fase per visualizzarne il contenuto.</div><div class="gr-avanz" id="gr-avanz"></div>`, 'g-flusso');
  GR.intervalli = s => {
    const g = s.grafico, p = v => (100 * v / g.max).toFixed(2), T = [...Array(g.tacche + 1)].map((_, k) => g.max * k / g.tacche);
    return pannello(s, `${titG(g.unita)}<div class="gi" style="--n:${g.voci.length}">${g.voci.map((v, k) => `<div class="gr-iv" data-k="${k}" tabindex="0" role="button" style="--c:${luce(v.colore)};--da:${p(v.da)}%;--a:${p(v.a)}%"><span class="gi-n">${esc(v.nome)}</span><span class="gi-l">${T.map(t => `<u style="left:${p(t)}%"></u>`).join('')}<i></i><b class="da">${fmtN(v.da)}</b><b class="a">${fmtN(v.a)}</b></span></div>`).join('')}<div class="gi-asse" aria-hidden="true"><span></span><span class="gi-l">${T.map((t, k) => `<u class="${k % 2 ? 'disp' : ''}" style="left:${p(t)}%">${fmtN(t)}</u>`).join('')}</span></div></div>
      <div class="gr-dett" id="gr-dett" aria-live="polite">Selezionare ciascuna voce per visualizzarne il dettaglio.</div><div class="gr-avanz" id="gr-avanz"></div>`, 'g-intervalli');
  };

  /* disegno dei risultati: le misure sono quelle reali del riquadro, così i testi restano leggibili a ogni formato */
  const DIS = (() => {
    let nid = 0;
    const MENTA = '#86F2BE', CORALLO = '#FFA596', AZZURRO = '#8CCBFF', AMBRA = '#FFC861';
    const tx = (x, y, t, c, a = 'middle', col = '') => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${a}" class="${c}"${col ? ` style="fill:${col}"` : ''}>${esc(t)}</text>`;
    const nodo = (x, y, c, r = 7) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r * 2.5}" fill="${c}" opacity=".16"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r * 1.65}" fill="${c}" opacity=".26"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="${c}"/>`;
    const svg = (W, H, h) => `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">${h}</svg>`;
    const tra = (v, a, b) => Math.max(a, Math.min(b, v));
    return {
      /* andamento del risultato al variare di un dato, con gli altri fermi */
      andamento(el, g, f, v, j) {
        const W = el.clientWidth, H = el.clientHeight; if (W < 80 || H < 80) return;
        const i = g.ingressi[j], r = f(...v), D = g.scala <= 10 ? 2 : 1, F = tra(W / 27, 13, 25), G = F * 1.35, id = 'gd' + (++nid), sup = !!g.limite && r > g.limite;
        const curvaV = [...Array(121)].map((_, k) => { const w = v.slice(); w[j] = i.min + (i.max - i.min) * k / 120; return [w[j], f(...w)]; }).filter(p => isFinite(p[1]));
        const m = { l: 10, r: 10, t: G * 1.5, b: F * 3.1 }, ym = Math.max(g.scala, r / .86, Math.min(g.scala * 2.5, Math.max(...curvaV.map(p => p[1])) * 1.04)), yb = H - m.b;
        const X = a => m.l + (a - i.min) / (i.max - i.min) * (W - m.l - m.r), Y = b => yb - b / ym * (yb - m.t), P = curvaV.map(p => `${X(p[0]).toFixed(1)} ${tra(Y(p[1]), -900, yb).toFixed(1)}`);
        const linea = 'M' + P.join('L'), area = `${linea}L${P[P.length - 1].split(' ')[0]} ${yb}L${P[0].split(' ')[0]} ${yb}Z`, yL = g.limite ? tra(Y(g.limite), m.t * .3, yb) : 0, x = X(v[j]), y = Y(r), c = sup ? CORALLO : MENTA;
        const strato = (n, col, y0, y1) => `<clipPath id="${id}${n}"><rect x="0" y="${y0.toFixed(1)}" width="${W}" height="${Math.max(0, y1 - y0).toFixed(1)}"/></clipPath><linearGradient id="${id}g${n}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${col}" stop-opacity=".42"/><stop offset="1" stop-color="${col}" stop-opacity=".04"/></linearGradient><g clip-path="url(#${id}${n})"><path d="${area}" fill="url(#${id}g${n})"/><path d="${linea}" class="dl" stroke="${col}"/></g>`;
        const tv = fmtN(r, D), lv = tv.length * G * .6, tl = g.limite ? (/\d/.test(g.limite_testo || '') ? g.limite_testo : `${g.limite_testo || 'limite'} ${fmtN(g.limite)}`) : '', ll = tl.length * F * .6;
        const punti = P.map(q => q.split(' ').map(Number)), tocca = (p, q) => p[0] < q[2] && p[2] > q[0] && p[1] < q[3] && p[3] > q[1], curva = q => punti.filter(p => p[0] > q[0] - 4 && p[0] < q[2] + 4 && p[1] > q[1] - 3 && p[1] < q[3] + 3).length, fuori = q => q[0] < 0 || q[2] > W || q[1] < 0 || q[3] > yb - 2;
        const segno = [x - F * .9, y - F * .9, x + F * .9, y + F * .9], o = F * 1.5, vc = tra(x, lv / 2 + 4, W - lv / 2 - 4);
        // etichette del limite e del valore: fra le posizioni possibili si sceglie la coppia che non tocca linee, segni e altre scritte
        const PL = g.limite ? [[0, -1], [1, -1], [.5, -1], [.25, -1], [.75, -1], [0, 1], [1, 1], [.5, 1]].map(([h, w]) => { const x0 = m.l + h * (W - m.l - m.r - ll), y0 = yL + (w < 0 ? -F * .45 : F * 1.25); return { x: x0, y: y0, q: [x0, y0 - F * .95, x0 + ll, y0 + F * .25] }; }).map(c => ({ ...c, v: curva(c.q) + (fuori(c.q) ? 400 : 0) + (tocca(c.q, segno) ? 200 : 0) + (c.q[1] > yL ? 2 : 0) })) : [{ q: null, v: 0 }];
        const PV = [[vc, y - F * 1.45], [vc, y + F * 1.45 + G * .72], [x + o + lv / 2, y + G * .36], [x - o - lv / 2, y + G * .36], [x + o + lv / 2, y - G * .7], [x - o - lv / 2, y - G * .7], [x + o + lv / 2, y + G * 1.3], [x - o - lv / 2, y + G * 1.3], [x - o * 1.2 - lv / 2, y - G * 1.8], [x + o * 1.2 + lv / 2, y - G * 1.8], [vc, y - F * 3.2]].map(([cx, by]) => ({ x: cx, y: by, q: [cx - lv / 2 - 4, by - G * .78, cx + lv / 2 + 4, by + G * .14] })).map(c => ({ ...c, v: curva(c.q) * 3 + (fuori(c.q) ? 900 : 0) + (g.limite && c.q[1] < yL + 3 && c.q[3] > yL - 3 ? 120 : 0) }));
        let L = PL[0], V = PV[0], mn = Infinity; PL.forEach(a => PV.forEach((c, k) => { const t = a.v + c.v + k * .5 + (a.q && tocca(a.q, c.q) ? 5000 : 0); if (t < mn) { mn = t; L = a; V = c; } }));
        const xa = fmtN(v[j], cifre(i.passo)), ea = fmtN(i.min, 2), eb = fmtN(i.max, 2), la = q => q.length * F * .58, vicino = x - m.l < la(ea) + la(xa) / 2 + 10 || W - m.r - x < la(eb) + la(xa) / 2 + 10;
        el.innerHTML = svg(W, H, `${g.limite ? strato('a', MENTA, yL, H) + strato('b', CORALLO, -10, yL) + `<line x1="${m.l}" x2="${W - m.r}" y1="${yL.toFixed(1)}" y2="${yL.toFixed(1)}" class="dt"/>` + tx(L.x, L.y, tl, 'dr', 'start') : strato('a', MENTA, -10, H)}
          <line x1="${m.l}" x2="${W - m.r}" y1="${yb}" y2="${yb}" class="da"/><line x1="${x.toFixed(1)}" x2="${x.toFixed(1)}" y1="${y.toFixed(1)}" y2="${yb}" class="dg"/>${nodo(x, y, c, F * .5)}${tx(V.x, V.y, tv, 'dv', 'middle', c)}
          ${tx(m.l, yb + F * 1.25, ea, 'ds', 'start')}${tx(W - m.r, yb + F * 1.25, eb, 'ds', 'end')}${vicino ? '' : tx(x, yb + F * 1.25, xa, 'db')}${tx(W / 2, yb + F * 2.6, i.nome + (unitaDi(i) ? ', ' + unitaDi(i) : ''), 'ds')}`);
        el.style.setProperty('--dF', F.toFixed(1) + 'px'); el.style.setProperty('--dG', G.toFixed(1) + 'px');
      },
      /* arco sottile per le percentuali */
      arco(el, v, testo) {
        const W = el.clientWidth, H = el.clientHeight; if (W < 80 || H < 80) return;
        const F = tra(W / 27, 13, 25), R = Math.min(W * .4, H * .5) - F, cx = W / 2, cy = H * .54, a0 = 135, da = 270, q = tra(v / 100, 0, 1), pt = a => [cx + R * Math.cos(a * Math.PI / 180), cy + R * Math.sin(a * Math.PI / 180)];
        const tr = (a, b) => { const p = pt(a), z = pt(b); return `M${p[0].toFixed(1)} ${p[1].toFixed(1)}A${R.toFixed(1)} ${R.toFixed(1)} 0 ${b - a > 180 ? 1 : 0} 1 ${z[0].toFixed(1)} ${z[1].toFixed(1)}`; }, fin = pt(a0 + da * q), id = 'gd' + (++nid);
        el.innerHTML = svg(W, H, `<linearGradient id="${id}" x1="0" x2="1"><stop offset="0" stop-color="#5FE3E8"/><stop offset="1" stop-color="${MENTA}"/></linearGradient><path d="${tr(a0, a0 + da)}" class="dk"/>${q > .004 ? `<path d="${tr(a0, a0 + da * q)}" class="dc" stroke="url(#${id})"/>` : ''}${nodo(fin[0], fin[1], MENTA, F * .56)}${tx(cx, cy + R * .16, testo, 'dn')}${tx(pt(a0)[0], pt(a0)[1] + F * 1.8, '0%', 'ds')}${tx(pt(a0 + da)[0], pt(a0 + da)[1] + F * 1.8, '100%', 'ds')}`);
        el.style.setProperty('--dF', F.toFixed(1) + 'px'); el.style.setProperty('--dN', (R * .44).toFixed(1) + 'px');
      },
      /* due grandezze omogenee: linea di confronto */
      confronto(el, R, V, unita) {
        const W = el.clientWidth, H = el.clientHeight; if (W < 80 || H < 80) return;
        const F = tra(W / 27, 13, 24), G = F * 1.35, x1 = W * .27, x2 = W * .73, t = G * 1.1, b = H - F * 3.4, mx = Math.max(...V, 1e-6) * 1.04, Y = v => b - v / mx * (b - t), y = V.map(Y), id = 'gd' + (++nid), C = [AZZURRO, AMBRA];
        const righe = n => { const p = String(n).split(' '); if (p.length < 2) return [n]; const l = Math.ceil(p.length / 2); return [p.slice(0, l).join(' '), p.slice(l).join(' ')]; };
        el.innerHTML = svg(W, H, `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x1}" x2="${x2}" y1="0" y2="0"><stop offset="0" stop-color="${C[0]}"/><stop offset="1" stop-color="${C[1]}"/></linearGradient>${[x1, x2].map(x => `<line x1="${x}" x2="${x}" y1="${t * .6}" y2="${b}" class="da"/>`).join('')}<line x1="${x1}" x2="${x2}" y1="${y[0].toFixed(1)}" y2="${y[1].toFixed(1)}" class="dl" stroke="url(#${id})"/>
          ${[x1, x2].map((x, k) => nodo(x, y[k], C[k], F * .5) + tx(x + (k ? 1 : -1) * F * 1.6, y[k] + G * .35, fmtN(V[k], 1), 'dv', k ? 'start' : 'end', C[k]) + righe(R[k].nome).map((q, n) => tx(x, b + F * (1.4 + n * 1.25), q, 'ds')).join('')).join('')}`);
        el.style.setProperty('--dF', F.toFixed(1) + 'px'); el.style.setProperty('--dG', G.toFixed(1) + 'px');
      }
    };
  })();
  const BG = {
    soglie: (s, el) => {
      const g = s.grafico, inp = $('#gr-in', el), val = $('#gr-val', el), asse = $('#gs-asse', el), D = cifre(g.passo), u = conUnita(g.unita), viste = new Set();
      const up = () => { const v = +inp.value, t = g.zone.findIndex(z => v <= z.fino), k = t < 0 ? g.zone.length - 1 : t, z = g.zone[k], q = (v - g.min) / (g.max - g.min), nuova = asse.dataset.k !== String(k); viste.add(z.nome); asse.dataset.k = k;
        asse.style.setProperty('--x', (100 * q).toFixed(2) + '%'); asse.style.setProperty('--q', q.toFixed(4)); asse.style.setProperty('--c', luce(z.colore)); val.textContent = fmtN(v, D) + u; inp.setAttribute('aria-valuetext', fmtN(v, D) + u + ', ' + z.nome);
        $$('.gs-z', el).forEach((x, n) => { x.classList.toggle('att', n === k); if (n === k) x.classList.add('vista'); }); $$('.gs-rami path', el).forEach((x, n) => x.classList.toggle('att', n === k));
        if (nuova) $('#gr-esito', el).textContent = z.nome + '. ' + z.testo;
        $('#gr-avanz', el).textContent = `Zone esplorate: ${viste.size} / ${g.zone.length}`; aggiorna(); };
      inp.oninput = up; up(); obbligo = { fatto: () => viste.size >= g.zone.length, testo: 'Spostare il cursore in tutte le zone del grafico' };
    },
    calcolo: (s, el) => {
      const g = s.grafico, forma = formaCalcolo(g), ids = g.ingressi.map(i => i.id), fn = x => new Function(...ids, 'return (' + x + ');'), f = fn(g.formula || (g.risultati ? g.risultati[0].formula : '0')); let mosse = 0, asse = g.ingressi.length - 1;
      const FR = (g.risultati || []).map(r => fn(r.formula)), QF = (g.quote || []).map(q => fn(q.formula)), dis = $('#gr-dis', el), un = r => conUnita(r.unita || g.unita), num = (x, u) => { const d = u === 'kWh' ? 0 : u === 'kg CO₂e' ? 3 : 1; return Number(x).toLocaleString('it-IT', { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: 'always' }); };
      const valori = () => g.ingressi.map(i => +$(`input[data-id="${i.id}"]`, el).value);
      const traccia = v => { if (forma === 'andamento') DIS.andamento(dis, g, f, v, asse); else if (forma === 'confronto') DIS.confronto(dis, g.risultati, FR.map(x => x(...v)), g.unita); else if (forma === 'arco') { const r = g.risultati ? FR[0](...v) : f(...v); DIS.arco(dis, r, fmtN(r, 1) + '%'); } };
      const up = conta => { const v = valori(); g.ingressi.forEach((i, k) => { $(`[data-v="${i.id}"]`, el).textContent = fmtN(v[k], 2) + conUnita(unitaDi(i)); $(`input[data-id="${i.id}"]`, el).style.setProperty('--q', ((v[k] - i.min) / (i.max - i.min)).toFixed(4)); });
        (g.risultati || []).forEach((r, k) => { const o = $(`[data-out="${k}"]`, el); if (o) o.textContent = num(FR[k](...v), r.unita || g.unita) + un(r); });
        if (forma === 'quote') { const q = QF.map(x => x(...v)), tot = q.reduce((a, b) => a + b, 0), parti = Math.abs(tot - FR[0](...v)) < 1e-6 * Math.max(1, tot), mx = parti ? tot || 1 : Math.max(...q, 1e-9); // contributi al totale oppure metodi alternativi
          $('#gr-parti', el).textContent = `${parti ? 'Ripartizione del totale' : 'Valori a confronto'}${g.unita ? ` (${g.unita})` : ''}`;
          $$('.gq', el).forEach((x, k) => { x.style.setProperty('--q', Math.max(0, Math.min(1, q[k] / mx)).toFixed(4)); $('b', x).innerHTML = `${esc(num(q[k], g.unita))}${parti && tot ? `<small>${fmtN(100 * q[k] / tot, 0)}%</small>` : ''}`; }); }
        const r = f(...v), sup = !!g.limite && r > g.limite; traccia(v);
        const es = $('#gr-esito', el); es.textContent = g.limite ? (sup ? (g.testo_sup || 'Valore superiore al limite') : (g.testo_ok || 'Valore entro il limite')) : ''; es.classList.toggle('sup', sup);
        if (conta) { mosse++; $('#gr-out', el).textContent = g.risultati ? g.risultati.map((x, k) => `${x.nome}: ${num(FR[k](...v), x.unita || g.unita)}${un(x)}`).join('; ') : `${g.risultato}: ${fmtN(r, g.scala <= 10 ? 2 : 1)}${conUnita(g.unita)}`; }
        $('#gr-avanz', el).textContent = `Simulazioni eseguite: ${Math.min(mosse, 3)} / 3`; aggiorna(); };
      $$('input', el).forEach((i, k) => { i.oninput = () => { asse = k; up(false); }; i.onchange = () => { asse = k; up(true); }; }); up(false);
      if (dis) { const rid = () => traccia(valori()); if (window.ResizeObserver) new ResizeObserver(rid).observe(dis); else addEventListener('resize', rid); }
      obbligo = { fatto: () => mosse >= 3, testo: 'Eseguire almeno tre simulazioni modificando i valori' };
    },
    flusso: (s, el) => { const viste = new Set(), p = s.grafico.passi;
      $$('.gr-nodo', el).forEach(b => b.onclick = () => { const k = +b.dataset.k; viste.add(k); $$('.gr-nodo', el).forEach(x => x.classList.toggle('att', x === b)); b.classList.add('vista');
        $('#gr-dett', el).innerHTML = `<b>${k + 1}. ${esc(p[k].nome)}</b>${p[k].tempo ? ` <em>${esc(p[k].tempo)}</em>` : ''}<br>${esc(p[k].testo)}`; $('#gr-avanz', el).textContent = `Fasi consultate: ${viste.size} / ${p.length}`; aggiorna(); });
      $('#gr-avanz', el).textContent = `Fasi consultate: 0 / ${p.length}`; obbligo = { fatto: () => viste.size >= p.length, testo: 'Consultare tutte le fasi del diagramma' };
    },
    intervalli: (s, el) => { const viste = new Set(), v = s.grafico.voci;
      $$('.gr-iv', el).forEach(g => { const apri = () => { const k = +g.dataset.k; viste.add(k); $$('.gr-iv', el).forEach(x => x.classList.toggle('att', x === g)); g.classList.add('vista');
        $('#gr-dett', el).innerHTML = `<b>${esc(v[k].nome)}</b>: ${fmtN(v[k].da)}–${fmtN(v[k].a)} ${esc(s.grafico.unita_breve || '')}<br>${esc(v[k].testo)}`; $('#gr-avanz', el).textContent = `Voci consultate: ${viste.size} / ${v.length}`; aggiorna(); };
        g.onclick = apri; g.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); apri(); } }; });
      $('#gr-avanz', el).textContent = `Voci consultate: 0 / ${v.length}`; obbligo = { fatto: () => viste.size >= v.length, testo: 'Consultare tutte le voci del grafico' };
    }
  };

  /* piramide: la fascia più alta è l'evento più grave e più raro; etichette a lato, mai sopra il disegno */
  const piramide = v => {
    const n = v.length, W = 300, h = 100, q = 13, H = n * h + (n - 1) * q, C = [['#B51B22', '#E0555A'], ['#D24A1B', '#F08B45'], ['#CF8F0C', '#F0BE4A'], ['#1E7448', '#4FAF7C']], m = y => 6 + y / H * 136, X = x => x.toFixed(1);
    const fette = v.map((_, k) => { const a = k * (h + q) + 6, b = k * (h + q) + h - 6; return `<g class="an"><path d="${k ? `M${X(150 - m(a))} ${a}H${X(150 + m(a))}` : `M150 ${a}`}L${X(150 + m(b))} ${b}H${X(150 - m(b))}Z" fill="url(#pi${k})" stroke="url(#pi${k})"/></g>`; }).join('');
    return `<div class="pira"><div class="pi-d"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><defs>${C.map((c, k) => `<linearGradient id="pi${k}" gradientUnits="userSpaceOnUse" x1="20" x2="280" y1="0" y2="0"><stop offset="0" stop-color="${c[0]}"/><stop offset="1" stop-color="${c[1]}"/></linearGradient>`).join('')}</defs>${fette}</svg></div><ol style="--n:${n}">${v.map((l, k) => `<li class="an" style="--f:${((150 - m(k * (h + q) + h / 2)) / W).toFixed(4)};--c:${C[k][0]}">${esc(l)}</li>`).join('')}</ol></div>`;
  };

  const obiettivoMod = s => { const t = String(s.nar || '').replace(/^(Modulo|Unità|Parte)[^.]*\.\s*/, '').trim(); const f = (t.match(/^[^.]+\./) || [''])[0]; return f.length > 30 && !f.toLowerCase().includes(String(s.sott || '').toLowerCase()) ? f : ''; };
  const rifMod = s => { const c = {}; s.mod.schermate.forEach(x => String(x.rif || '').split('·').map(r => r.trim().replace(/,\s*(artt?\.|Allegat|Titolo|Capo|Parte|c\.).*$/, '')).filter(r => r.length > 4 && r.length < 60).forEach(r => c[r] = (c[r] || 0) + 1)); return Object.entries(c).filter(([k]) => !Object.keys(c).some(x => x !== k && x.startsWith(k + ':'))).sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => x[0]).join(' · '); };
  const R = {
    grafico: s => `<div class="schermata">${testa(s)}<div class="corpo gr">${s.lead ? `<p class="lead an" data-subito>${esc(s.lead)}</p>` : ''}${GR[s.grafico.tipo](s)}</div></div>`,
    copertina: s => `<div class="schermata full cop">${fondo((window.FOTO_MOD && window.FOTO_MOD[s.mod.id]) || s.mod.foto)}<div class="velo"></div>
      <div class="ombra"></div><div class="loghi an" data-subito><img class="astra" src="loghi/astra_bianco.svg" alt="ASTRA"><img class="jd" src="loghi/jd.svg?v=202612291530" alt="Logo dr. Jonathan D'Eugenio"></div>
      <div class="contenuto"><div class="kicker an">${esc(C.rif)}</div><h1 class="an">${esc(s.tit)}</h1><p class="an">${esc(C.sottotitolo)}</p></div></div>`,
    sezione: s => `<div class="schermata full">${fondo((window.FOTO_MOD && window.FOTO_MOD[s.mod.id]) || s.mod.foto)}<div class="velo"></div>
      <div class="num">${esc(((s.tit || "").match(/^(?:Modulo|Unità [A-Z]?|UD) ?(\d+)/) || [])[1] || s.mod.id.slice(1))}</div>
      <div class="contenuto"><div class="kicker an">${esc(s.tit)} · ${s.mod.min} minuti</div><h1 class="an">${esc(s.sott)}</h1>${obiettivoMod(s) ? `<div class="obiet an"><b>Obiettivo didattico</b>${esc(obiettivoMod(s))}</div>` : ''}${rifMod(s) ? `<div class="rifmod an">${esc(rifMod(s))}</div>` : ''}<p class="an">${s.mod.schermate.length - 1} schermate · esercitazioni, grafici interattivi e verifica intermedia</p></div></div>`,
    guida: s => `<div class="schermata">${testa(s)}<div class="corpo"><div class="guida">${s.voci.map(v => `<div class="g an"><div class="cerchio">${ico(v[0])}</div><b>${esc(v[1])}</b><p>${esc(v[2])}</p></div>`).join('')}</div></div></div>`,
    obiettivi: s => `<div class="schermata">${testa(s)}<div class="corpo"><ul class="check">${s.voci.map(v => `<li class="an">${ico('FaCircleCheck')}<span>${esc(v)}</span></li>`).join('')}</ul></div></div>`,
    sintesi: s => `<div class="schermata">${testa(s)}<div class="corpo sintesi-wrap"><ul class="check">${s.voci.map(v => `<li class="an">${ico('FaCircleCheck')}<span>${esc(v)}</span></li>`).join('')}</ul><div class="badge an-s"><div><div><b>${esc(s.mod.id.slice(1))}</b><span>modulo<br>completato</span></div></div></div></div></div>`,
    testo: s => { const nf = (window.FOTO_SCH && window.FOTO_SCH[`${s.mod.id}-${s.si}`]) || FOTO[(s.mi * 7 + s.si) % FOTO.length]; return `<div class="schermata">${testa(s)}<div class="corpo ${nf === '-' ? 'testo-solo' : 'testo-foto'}">${nf === '-' ? '' : `<figure class="foto-sl an${/^inf_/.test(nf) ? ' inf' : ''}" data-subito><img src="img/${nf}.jpg" alt="${esc((CREDITI[nf] || [])[1] || '')}"${(CREDITI[nf] || [])[2] >= 0 ? ` style="object-position:${CREDITI[nf][2]}% 50%"` : ''}>${credito(nf, 'figcaption')}</figure>`}<div class="scroll">${s.lead ? `<p class="lead an">${esc(s.lead)}</p>` : ''}<ul class="punti">${s.punti.map((p, i) => `<li class="an"><span class="n">${i + 1}</span><span>${esc(p)}</span></li>`).join('')}</ul></div></div></div>`; },
    definizioni: s => `<div class="schermata">${testa(s)}<div class="corpo"><div class="def-griglia" style="grid-template-columns:repeat(${s.voci.length > 4 ? 3 : 2},1fr)">${s.voci.map((v, i) => `<div class="def an-s" data-i="${i}" role="button" tabindex="0" aria-label="${esc(v[1])}"><div class="in"><div class="fr"><span class="lett">${/^[a-z]{1,2}$/.test(v[0]) ? 'Art. 2 · lett. ' + esc(v[0]) + ')' : esc(v[0])}</span><span class="ter">${esc(v[1])}</span><span class="clic">${ico('FaHandPointer')} Consulta</span></div><div class="re"><div class="ter">${esc(v[1])}</div><p>${esc(v[2])}</p></div></div></div>`).join('')}</div></div></div>`,
    articolo: s => `<div class="schermata">${testa(Object.assign({}, s, { rif: '' }))}<div class="corpo art"><div class="targa an" data-subito><div><div class="num">${esc(s.art)}</div>${s.sott ? `<div class="sott">${esc(s.sott)}</div>` : ''}</div>${s.nota ? `<div class="nota">${esc(s.nota)}</div>` : ''}</div><div class="scroll"><ul class="commi">${s.commi.map(c => `<li class="an"><span class="l">${esc(c[0])}${/^[a-z]/.test(c[0]) && c[0].length < 7 && !/^c\./.test(c[0]) ? ')' : ''}</span><span>${esc(c[1])}</span></li>`).join('')}</ul></div></div></div>`,
    figure: s => `<div class="schermata">${testa(s)}<div class="corpo"><div class="fig-griglia ${s.voci.length % 3 === 0 && s.voci.length < 8 ? 'tre' : ''}">${s.voci.map((v, i) => `<button class="fig an-s" data-i="${i}"><span class="cerchio">${ico(v[0])}</span><b>${esc(v[1])}</b></button>`).join('')}</div><div class="dettaglio an" id="det">${ico('FaHandPointer')}<div><b>Selezionare una scheda</b>Per proseguire è necessario consultare tutte le schede.</div></div></div></div>`,
    gerarchia: s => `<div class="schermata">${testa(s)}<div class="corpo ger-lato"><ol class="ger">${s.voci.map((v, i) => `<li class="an" style="--k:${i};--c:${['#2E7D4F', '#1D5566', '#2A7A8C', '#4A8797', '#5D6E76'][i]}"><span class="n">${i + 1}</span><b>${esc(v)}${[0, 4].includes(i) ? `<em>${i ? 'ultima barriera' : 'massima efficacia'}</em>` : ''}</b></li>`).join('')}</ol><div class="freccia-ger an"><span>Più efficace<br>indipendente dal comportamento</span><svg viewBox="0 0 40 300" style="height:calc(30*var(--u));width:auto;flex:none"><defs><linearGradient id="gg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2E7D4F"/><stop offset="1" stop-color="#5D6E76"/></linearGradient></defs><path d="M20 4 L34 26 M20 4 L6 26 M20 4 V296" fill="none" stroke="url(#gg)" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Meno efficace<br>dipende dalla persona</span>${s.nota ? `<p style="margin:2cqh 0 0;font-family:var(--f);color:var(--testo-2);font-size:calc(2.3*var(--u));line-height:1.4">${esc(s.nota)}</p>` : ''}</div></div></div>`,
    matrice: s => `<div class="schermata">${testa(s)}<div class="corpo mat"><div class="asse">PROBABILITÀ (P)</div><div class="grid">${[3, 2, 1, 0].map(p => `<div class="et">${p + 1} · ${esc(s.P[p])}</div>` + [0, 1, 2, 3].map(d => { const v = (p + 1) * (d + 1); return `<button class="cella an-s" data-v="${v}" data-p="${p}" data-d="${d}" style="background:${coloriLiv(v)[0]}">${v}</button>`; }).join('')).join('')}<div></div>${s.D.map((d, i) => `<div class="et">${i + 1} · ${esc(d)}</div>`).join('')}</div>
      <div class="esito an" id="esito"><div class="val">R = P × D</div><p>Selezionare una casella: P indica la probabilità, D la gravità del danno (magnitudo).</p><p style="margin-top:2cqh;font-family:var(--fb);color:var(--petrolio)">DANNO (D) sull'asse orizzontale</p></div></div></div>`,
    processo: s => `<div class="schermata">${testa(s)}<div class="corpo proc" style="grid-template-columns:repeat(${s.passi.length},1fr)">${s.passi.map((p, i) => `<div class="passo an"><span class="n">${i + 1}</span><b>${esc(p[0])}</b><p>${esc(p[1])}</p></div>`).join('')}</div></div>`,
    confronto: s => `<div class="schermata">${testa(s)}<div class="corpo conf"><div class="lato a an"><div class="t">${ico(s.sx.ico)}${esc(s.sx.tit)}</div><ul>${s.sx.voci.map(v => `<li>${esc(v)}</li>`).join('')}</ul></div><div class="vs an-s">VS</div><div class="lato b an"><div class="t">${ico(s.dx.ico)}${esc(s.dx.tit)}</div><ul>${s.dx.voci.map(v => `<li>${esc(v)}</li>`).join('')}</ul></div></div></div>`,
    iceberg: s => `<div class="schermata">${testa(s)}<div class="corpo ice">${piramide(s.livelli)}<div><p class="lead an">${esc(s.testo)}</p><ul class="punti"><li class="an"><span class="n">!</span><span>Ogni mancato infortunio va segnalato al preposto o secondo la procedura aziendale.</span></li><li class="an"><span class="n">?</span><span>Ogni segnalazione è un'occasione per individuare e rimuovere le cause.</span></li></ul></div></div></div>`,
    diritto: s => `<div class="schermata">${testa(Object.assign({}, s, { rif: '' }))}<div class="corpo dir"><div class="icona an-s">${ico('FaPersonRunning')}</div><blockquote class="an">${esc(s.testo)}<cite>${esc(s.rif)}</cite></blockquote></div></div>`,
    pittogrammi: s => `<div class="schermata">${testa(s)}<div class="corpo pit"><div class="tab">${s.gruppi.map((g, i) => `<button class="an" data-i="${i}"><i class="forma" style="background:${['#F9A800', '#C81F26', '#1F5FA8', '#00A050', '#C81F26'][i]};${i === 0 ? 'clip-path:polygon(50% 0,100% 100%,0 100%)' : i < 3 ? 'border-radius:50%' : 'border-radius:3px'}"></i>${esc(g.nome)}</button>`).join('')}</div><div class="pann an" id="pann"><div class="vuoto">Selezionare a sinistra una famiglia di segnali.<br>Per proseguire è necessario consultarle tutte.</div></div></div></div>`,
    vf: s => `<div class="schermata">${testa(s)}<div class="corpo"><div class="scroll"><div class="vf">${s.voci.map((v, i) => `<div class="r an" data-i="${i}"><p>${esc(v[0])}</p><div class="bt"><button data-v="1">Vero</button><button data-v="0">Falso</button></div><div class="spieg">${esc(v[2])}</div></div>`).join('')}</div></div></div></div>`,
    ordina: s => `<div class="schermata">${testa(s)}<div class="corpo"><div class="ord" id="ord"></div><div style="margin-top:2cqh;display:flex;gap:1.4cqh;align-items:center"><button class="btn prim" id="ver">Verifica</button><span class="fb" id="fb" style="margin:0"></span></div></div></div>`,
    caso: s => `<div class="schermata">${testa(s)}<div class="corpo caso"><div class="scena an" data-subito><span class="tag">Caso di studio</span><p>${esc(s.scena)}</p></div><div><p class="dom an">${esc(s.domanda)}</p><div class="opz">${s.opz.map((o, i) => `<button class="an" data-i="${i}"><span class="lt">${L(i).toUpperCase()}</span><span>${esc(o[0])}</span></button>`).join('')}</div><div class="fb" id="fb"></div></div></div></div>`,
    abbina: s => { const dest = shuffle(s.coppie.map(c => c[1])); return `<div class="schermata">${testa(s)}<div class="corpo"><div class="abb">${s.coppie.map((c, i) => `<div class="r an" data-i="${i}"><b>${esc(c[0])}</b><select aria-label="${esc(c[0])}"><option value="">Selezionare il compito…</option>${dest.map(d => `<option>${esc(d)}</option>`).join('')}</select></div>`).join('')}</div><div style="margin-top:1.8cqh;display:flex;gap:1.4cqh;align-items:center"><button class="btn prim" id="ver">Verifica</button><span class="fb" id="fb" style="margin:0"></span></div></div></div>`; },
    verifica: s => `<div class="schermata">${testa(s, `<div class="rif">Soglia: ${s.soglia}/${s.domande.length}</div>`)}<div class="corpo"><div class="scroll"><div class="ver" id="ver-q"></div><div style="margin:1.8cqh 0 1cqh;display:flex;gap:1.4cqh;align-items:center"><button class="btn prim" id="ver">Conferma le risposte</button></div><div id="ver-es"></div></div></div></div>`,
    testfinale: s => `<div class="schermata">${testa(s)}<div class="corpo tf" id="tf"></div></div>`,
    /* esempio guidato: i passaggi si aprono uno alla volta */
    esempio: s => `<div class="schermata">${testa(s)}<div class="corpo"><div class="scroll alto">${s.lead ? `<p class="lead an" data-subito>${esc(s.lead)}</p>` : ''}<ol class="es-passi">${s.passi.map((p, i) => `<li class="es-p${i ? '' : ' aperto'}" data-i="${i}"><span class="n">${i + 1}</span><div><b>${esc(p[0])}</b><p>${esc(p[1])}</p>${p[2] ? `<div class="es-calc">${esc(p[2])}</div>` : ''}</div></li>`).join('')}</ol><div class="es-com"><button class="btn prim" id="es-av">Passaggio successivo</button><span class="gr-avanz" id="es-n"></span></div></div></div></div>`,
    /* classificazione: si sceglie una scheda e poi la colonna di destinazione */
    classifica: s => `<div class="schermata">${testa(s)}<div class="corpo"><div class="scroll alto">${s.lead ? `<p class="lead an" data-subito>${esc(s.lead)}</p>` : ''}<div class="cl-pool" id="cl-pool">${shuffle(s.schede.map((c, i) => [c, i])).map(([c, i]) => `<button class="cl-sch" data-i="${i}">${esc(c[0])}</button>`).join('')}</div><div class="cl-col" style="grid-template-columns:repeat(${s.colonne.length},minmax(0,1fr))">${s.colonne.map((c, k) => `<div class="cl-c" data-k="${k}" role="button" tabindex="0"><div class="cl-t">${esc(c)}</div><div class="cl-in"></div></div>`).join('')}</div><div class="fb" id="fb"></div><div class="gr-avanz" id="cl-n"></div></div></div></div>`,
    /* scenario ramificato: decisioni in sequenza con conseguenze */
    scenario: s => `<div class="schermata">${testa(s)}<div class="corpo caso"><div class="scena an" data-subito><span class="tag">Scenario</span><p>${esc(s.scena)}</p><div class="sc-tappe">${s.decisioni.map((d, k) => `<i data-k="${k}"></i>`).join('')}</div></div><div class="scroll"><div id="sc-dec"></div></div></div></div>`,
    /* laboratorio: dossier del caso, compiti con elaborato del corsista, confronto con la soluzione di riferimento e autovalutazione */
    laboratorio: s => `<div class="schermata">${testa(s)}<div class="corpo caso"><div class="scena an lb-dos" data-subito><span class="tag">Dossier del caso</span>${s.lead ? `<p>${esc(s.lead)}</p>` : ''}${s.dossier && s.dossier.length ? `<dl>${s.dossier.map(d => `<dt>${esc(d[0])}</dt><dd>${esc(d[1])}</dd>`).join('')}</dl>` : ''}<div class="sc-tappe">${s.compiti.map((c, k) => `<i data-k="${k}"></i>`).join('')}</div></div><div class="scroll"><div id="lb-c"></div></div></div></div>`,
    /* applicazione al proprio contesto */
    applica: s => `<div class="schermata">${testa(s)}<div class="corpo"><div class="scroll alto">${s.lead ? `<p class="lead an" data-subito>${esc(s.lead)}</p>` : ''}<div class="ap-voci">${s.voci.map((v, i) => `<label class="ap-v"><input type="checkbox" data-i="${i}"><span>${esc(v)}</span></label>`).join('')}<label class="ap-v nessuna"><input type="checkbox" data-i="-1"><span>${esc(s.nessuna || 'Nessuna delle voci elencate')}</span></label></div><label class="ap-campo"><b>${esc(s.campo)}</b><textarea id="ap-t" maxlength="240" rows="3" placeholder="${esc(s.esempio || '')}"></textarea></label><div class="gr-avanz" id="ap-n"></div></div></div></div>`
  };

  /* ───────── comportamenti interattivi ───────── */
  const B = {
    grafico: (s, el) => BG[s.grafico.tipo](s, el),
    definizioni: (s, el) => {
      const viste = new Set();
      $$('.def', el).forEach(d => { const apri = () => { d.classList.toggle('aperta'); d.classList.add('vista'); viste.add(d.dataset.i); aggiorna(); }; d.onclick = apri; d.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); apri(); } }; });
      obbligo = { fatto: () => viste.size >= s.voci.length, testo: 'Aprire tutte le schede per proseguire' };
    },
    figure: (s, el) => {
      const viste = new Set();
      $$('.fig', el).forEach(b => b.onclick = () => {
        const v = s.voci[b.dataset.i]; viste.add(b.dataset.i);
        $$('.fig', el).forEach(x => x.classList.remove('attiva')); b.classList.add('attiva', 'vista');
        const d = $('#det', el); d.innerHTML = `${ico(v[0])}<div><b>${esc(v[1])}</b>${esc(v[2])}</div>`; d.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 400, easing: 'ease-out' });
        aggiorna();
      });
      obbligo = { fatto: () => viste.size >= s.voci.length, testo: 'Consultare tutte le schede per proseguire' };
    },
    matrice: (s, el) => {
      const sel = new Set();
      $$('.cella', el).forEach(c => c.onclick = () => {
        sel.add(c.dataset.v + '-' + c.dataset.p); $$('.cella', el).forEach(x => x.classList.remove('sel')); c.classList.add('sel');
        const v = +c.dataset.v, [col, liv, txt] = coloriLiv(v);
        $('#esito', el).innerHTML = `<div class="val">${v}</div><span class="liv" style="background:${col}">Rischio ${liv}</span><p><b>P = ${+c.dataset.p + 1}</b> (${esc(s.P[c.dataset.p])}) × <b>D = ${+c.dataset.d + 1}</b> (${esc(s.D[c.dataset.d])})</p><p style="margin-top:1.4cqh">${txt}</p>`;
        aggiorna();
      });
      obbligo = { fatto: () => sel.size >= 3, testo: 'Selezionare almeno tre caselle della matrice' };
    },
    pittogrammi: (s, el) => {
      const viste = new Set();
      $$('.tab button', el).forEach(b => b.onclick = () => {
        const g = s.gruppi[b.dataset.i]; viste.add(b.dataset.i);
        $$('.tab button', el).forEach(x => x.classList.remove('attiva')); b.classList.add('attiva', 'vista');
        $('#pann', el).innerHTML = `<div class="descr"><b>${esc(g.nome)}</b> · ${esc(g.forma)}. ${esc(g.desc)}.</div><div class="segni">${g.codici.map((c, k) => `<div class="segno" style="animation:entra .5s ${k * 70}ms both"><div class="svg">${svgISO(c[0])}</div><span>${esc(c[1])}</span><small>ISO 7010 – ${c[0]}</small></div>`).join('')}</div>`;
        aggiorna();
      });
      obbligo = { fatto: () => viste.size >= s.gruppi.length, testo: 'Consultare tutte le famiglie di segnali' };
    },
    vf: (s, el) => {
      const risp = {};
      $$('.vf .r', el).forEach(r => $$('button', r).forEach(b => b.onclick = () => {
        const i = r.dataset.i, v = b.dataset.v === '1', ok = v === s.voci[i][1];
        $$('button', r).forEach(x => { x.disabled = true; x.classList.toggle('sc', x === b); });
        r.classList.add(ok ? 'ok' : 'ko'); risp[i] = ok; aggiorna();
      }));
      obbligo = { fatto: () => Object.keys(risp).length >= s.voci.length, testo: 'Rispondere a tutte le affermazioni' };
    },
    ordina: (s, el) => {
      let ord = shuffle(s.voci); while (ord.join() === s.voci.join()) ord = shuffle(s.voci);
      let ok = false;
      const disegna = () => {
        $('#ord', el).innerHTML = ord.map((v, i) => `<div class="r"><span class="n">${i + 1}</span><span>${esc(v)}</span><button data-i="${i}" data-d="-1" aria-label="Sposta su" ${i === 0 ? 'disabled' : ''}>${ico('FaArrowUp')}</button><button data-i="${i}" data-d="1" aria-label="Sposta giù" ${i === ord.length - 1 ? 'disabled' : ''}>${ico('FaArrowDown')}</button></div>`).join('');
        $$('#ord button', el).forEach(b => b.onclick = () => { if (ok) return; const i = +b.dataset.i, j = i + +b.dataset.d; [ord[i], ord[j]] = [ord[j], ord[i]]; disegna(); });
      };
      disegna();
      $('#ver', el).onclick = () => {
        const righe = $$('#ord .r', el); let giuste = 0;
        ord.forEach((v, i) => { const g = v === s.voci[i]; giuste += g; righe[i].classList.add(g ? 'ok' : 'ko'); });
        const fb = $('#fb', el);
        if (giuste === ord.length) { ok = true; fb.className = 'fb ok'; fb.textContent = 'Corretto: la gerarchia delle misure di tutela è stata ricostruita.'; $('#ver', el).disabled = true; }
        else { fb.className = 'fb ko'; fb.textContent = `${giuste} su ${ord.length} nella posizione corretta. Occorre riordinare le voci e ripetere la verifica.`; setTimeout(() => righe.forEach(r => r.classList.remove('ok', 'ko')), 1600); }
        aggiorna();
      };
      obbligo = { fatto: () => ok, testo: 'Ordinare correttamente le misure e premere Verifica' };
    },
    caso: (s, el) => {
      let ok = false;
      $$('.opz button', el).forEach(b => b.onclick = () => {
        const o = s.opz[b.dataset.i], fb = $('#fb', el);
        b.classList.add(o[1] ? 'ok' : 'ko'); fb.className = 'fb ' + (o[1] ? 'ok' : 'ko'); fb.textContent = o[2];
        if (o[1]) { ok = true; $$('.opz button', el).forEach(x => x.disabled = true); } else b.disabled = true;
        aggiorna();
      });
      obbligo = { fatto: () => ok, testo: 'Individuare la risposta corretta' };
    },
    abbina: (s, el) => {
      let ok = false;
      $('#ver', el).onclick = () => {
        let g = 0; const righe = $$('.abb .r', el);
        righe.forEach((r, i) => { const v = $('select', r).value, k = v === s.coppie[i][1]; g += k; r.classList.remove('ok', 'ko'); r.classList.add(k ? 'ok' : 'ko'); });
        const fb = $('#fb', el);
        if (g === s.coppie.length) { ok = true; fb.className = 'fb ok'; fb.textContent = 'Tutti gli abbinamenti sono corretti.'; $('#ver', el).disabled = true; $$('select', el).forEach(x => x.disabled = true); }
        else { fb.className = 'fb ko'; fb.textContent = `${g} abbinamenti corretti su ${s.coppie.length}: occorre correggere quelli evidenziati in rosso.`; }
        aggiorna();
      };
      obbligo = { fatto: () => ok, testo: 'Completare correttamente tutti gli abbinamenti' };
    },
    verifica: (s, el) => {
      let ok = false;
      const disegna = () => {
        const dom = s.domande.map(d => { const o = shuffle(d[1].map((t, i) => [t, i])); return { q: d[0], o, k: o.findIndex(x => x[1] === d[2]), sp: d[3] }; });
        $('#ver-q', el).className = 'ver';
        $('#ver-q', el).innerHTML = dom.map((d, i) => `<div class="q"><p>${i + 1}. ${esc(d.q)}</p>${d.o.map((o, j) => `<label><input type="radio" name="q${i}" value="${j}"><span>${esc(o[0])}</span></label>`).join('')}<div class="sp">${esc(d.sp || '')}</div></div>`).join('');
        $('#ver-es', el).innerHTML = '';
        $('#ver', el).textContent = 'Conferma le risposte'; $('#ver', el).disabled = false;
        $('#ver', el).onclick = () => {
          const qq = $$('.ver .q', el), sc = dom.map((d, i) => { const r = $(`input[name=q${i}]:checked`, qq[i]); return r ? +r.value : -1; });
          if (sc.includes(-1)) { msg('Risposte incomplete', 'Prima della conferma occorre rispondere a tutte le domande.'); return; }
          let g = 0; dom.forEach((d, i) => { const labs = $$('label', qq[i]); labs[d.k].classList.add('ok'); if (sc[i] !== d.k) labs[sc[i]].classList.add('ko'); else g++; $$('input', qq[i]).forEach(x => x.disabled = true); });
          $('#ver-q', el).classList.add('corretta');
          ok = g >= s.soglia;
          $('#ver-es', el).innerHTML = `<div class="esito-box ${ok ? 'ok' : 'ko'}"><b>${g}/${dom.length}</b> ${ok ? 'Verifica superata: è possibile proseguire.' : 'Verifica non superata: occorre rivedere le spiegazioni e ripetere la prova.'}</div>`;
          if (!ok) { $('#ver', el).textContent = 'Ripeti la verifica'; $('#ver', el).onclick = disegna; } else $('#ver', el).disabled = true;
          if (SC.lms) { const n = +SC.get('cmi.interactions._count') || 0; SC.set(`cmi.interactions.${n}.id`, s.mod.id + '-verifica'); SC.set(`cmi.interactions.${n}.type`, 'performance'); SC.set(`cmi.interactions.${n}.result`, ok ? 'correct' : 'wrong'); SC.set(`cmi.interactions.${n}.student_response`, g + '/' + dom.length); SC.commit(); }
          aggiorna();
          $('#ver-es', el).scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        };
      };
      disegna();
      obbligo = { fatto: () => ok, testo: `Superamento della verifica (almeno ${s.soglia} risposte corrette)` };
    },
    testfinale: (s, el) => testFinale(el),
    esempio: (s, el) => {
      let n = 1; const bt = $('#es-av', el), lab = $('#es-n', el);
      const up = () => { lab.textContent = `Passaggi: ${n} / ${s.passi.length}`; if (n >= s.passi.length) { bt.disabled = true; bt.textContent = 'Esempio completato'; } aggiorna(); };
      bt.onclick = () => { const li = $(`.es-p[data-i="${n}"]`, el); if (li) { li.classList.add('aperto'); const sc = li.closest('.scroll'); if (sc) sc.scrollTo({ top: li.offsetTop - 20, behavior: 'smooth' }); } n++; up(); };
      up(); obbligo = { fatto: () => n >= s.passi.length, testo: 'Aprire tutti i passaggi dell’esempio' };
    },
    classifica: (s, el) => {
      let sel = null; const fatte = new Set(), fb = $('#fb', el), lab = $('#cl-n', el);
      const up = () => { lab.textContent = `Schede collocate: ${fatte.size} / ${s.schede.length}`; aggiorna(); };
      $$('.cl-sch', el).forEach(b => b.onclick = () => { if (b.disabled) return; $$('.cl-sch', el).forEach(x => x.classList.toggle('sel', x === b)); sel = b; fb.className = 'fb'; });
      $$('.cl-c', el).forEach(c => { const metti = () => {
        if (!sel) { fb.className = 'fb ko'; fb.textContent = 'Seleziona prima una scheda, poi la colonna.'; return; }
        const i = +sel.dataset.i, sc = s.schede[i], k = +c.dataset.k;
        if (sc[1] === k) { sel.classList.remove('sel'); sel.classList.add('ok'); sel.disabled = true; $('.cl-in', c).appendChild(sel); fatte.add(i); fb.className = 'fb ok'; fb.textContent = sc[3] || 'Corretto.'; sel = null; }
        else { const bk = sel; bk.classList.add('ko'); setTimeout(() => bk.classList.remove('ko'), 600); fb.className = 'fb ko'; fb.textContent = sc[2]; }
        up(); };
        c.onclick = metti; c.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); metti(); } }; });
      up(); obbligo = { fatto: () => fatte.size >= s.schede.length, testo: 'Collocare correttamente tutte le schede' };
    },
    scenario: (s, el) => {
      let k = 0, fine = false; const box = $('#sc-dec', el);
      const tappe = () => $$('.sc-tappe i', el).forEach((t, j) => { t.className = j < k ? 'ok' : j === k ? 'cur' : ''; });
      const mostra = () => {
        if (k >= s.decisioni.length) { fine = true; tappe(); box.innerHTML = `<div class="fb ok">${esc(s.chiusura)}</div>`; aggiorna(); return; }
        const d = s.decisioni[k]; tappe();
        box.innerHTML = `<p class="dom">Decisione ${k + 1} di ${s.decisioni.length} · ${esc(d.dom)}</p><div class="opz">${d.opz.map((o, i) => `<button data-i="${i}"><span class="lt">${L(i).toUpperCase()}</span><span>${esc(o[0])}</span></button>`).join('')}</div><div class="fb" id="sc-fb"></div>`;
        $$('.opz button', box).forEach(b => b.onclick = () => { const o = d.opz[b.dataset.i], f = $('#sc-fb', box);
          b.classList.add(o[1] ? 'ok' : 'ko'); f.className = 'fb ' + (o[1] ? 'ok' : 'ko'); f.textContent = o[2];
          if (o[1]) { $$('.opz button', box).forEach(x => x.disabled = true); const av = document.createElement('button'); av.className = 'btn prim sc-av'; av.textContent = k + 1 < s.decisioni.length ? 'Decisione successiva' : 'Concludi lo scenario'; av.onclick = () => { k++; mostra(); }; f.after(av); }
          else b.disabled = true;
          if (SC.lms) { const n = +SC.get('cmi.interactions._count') || 0; SC.set(`cmi.interactions.${n}.id`, `${s.mod.id}-${s.si}-d${k + 1}`); SC.set(`cmi.interactions.${n}.type`, 'choice'); SC.set(`cmi.interactions.${n}.student_response`, L(+b.dataset.i)); SC.set(`cmi.interactions.${n}.result`, o[1] ? 'correct' : 'wrong'); }
          aggiorna(); });
      };
      mostra(); obbligo = { fatto: () => fine, testo: 'Completare tutte le decisioni dello scenario' };
    },
    laboratorio: (s, el) => {
      const chiave = `astra-lb-${C.id}-${s.mod.id}-${s.si}`, box = $('#lb-c', el);
      let dati = { r: [], v: [], k: 0 }; try { dati = Object.assign(dati, JSON.parse(localStorage.getItem(chiave) || '{}')); } catch (e) {}
      const salva = () => { try { localStorage.setItem(chiave, JSON.stringify(dati)); } catch (e) {} };
      const fine = () => dati.k >= s.compiti.length;
      const tappe = () => $$('.sc-tappe i', el).forEach((t, j) => { t.className = j < dati.k ? 'ok' : j === dati.k ? 'cur' : ''; });
      const mostra = () => {
        tappe();
        if (fine()) { box.innerHTML = `<div class="fb ok">${esc(s.chiusura || 'Laboratorio completato. Le elaborazioni restano salvate su questo dispositivo; una sintesi è registrata nel tracciamento del corso.')}</div>` + s.compiti.map((c, j) => `<details class="lb-rev"><summary>Compito ${j + 1} · ${esc(c.q)}</summary><p class="lb-tuo">${esc(dati.r[j] || '')}</p><div class="lb-mod"><b>Soluzione di riferimento</b><p>${esc(c.modello)}</p></div></details>`).join(''); aggiorna(); return; }
        const k = dati.k, c = s.compiti[k], conf = !!dati.v[k], MINC = c.minc || 40;
        box.innerHTML = `<p class="dom">Compito ${k + 1} di ${s.compiti.length} · circa ${c.min || 5} minuti</p><p class="lb-q">${esc(c.q)}</p><label class="ap-campo"><textarea id="lb-t" maxlength="4000" rows="${c.min >= 10 ? 9 : 5}" placeholder="${esc(c.traccia || 'Scrivi qui la tua elaborazione')}"></textarea></label><div class="gr-avanz" id="lb-n"></div><div id="lb-m"></div>`;
        const t = $('#lb-t', box), n = $('#lb-n', box), m = $('#lb-m', box);
        t.value = dati.r[k] || '';
        const rivela = () => {
          t.readOnly = true;
          m.innerHTML = `<div class="lb-mod"><b>Soluzione di riferimento</b><p>${esc(c.modello)}</p>${c.criteri && c.criteri.length ? `<p class="lb-cr-t">Autovalutazione: spunta gli elementi presenti nella tua elaborazione</p><div class="lb-cr">${c.criteri.map((x, j) => `<label class="ap-v"><input type="checkbox" data-j="${j}"><span>${esc(x)}</span></label>`).join('')}</div>` : ''}</div>`;
          const av = document.createElement('button'); av.className = 'btn prim sc-av'; av.textContent = k + 1 < s.compiti.length ? 'Compito successivo' : 'Concludi il laboratorio';
          av.onclick = () => { const sp = $$('.lb-cr input', m).filter(x => x.checked).length;
            if (SC.lms) { const q = +SC.get('cmi.interactions._count') || 0; SC.set(`cmi.interactions.${q}.id`, `${s.mod.id}-${s.si}-lab${k + 1}`); SC.set(`cmi.interactions.${q}.type`, 'fill-in'); SC.set(`cmi.interactions.${q}.student_response`, (sp + '/' + ((c.criteri || []).length) + ' | ' + dati.r[k]).slice(0, 255)); SC.commit(); }
            dati.k++; salva(); mostra(); };
          m.appendChild(av);
        };
        const up = () => { dati.r[k] = t.value; salva(); const l = t.value.trim().length;
          n.innerHTML = conf ? '' : l >= MINC ? '<button class="btn sec" id="lb-v">Confronta con la soluzione di riferimento</button>' : `Scrivi la tua elaborazione (almeno ${MINC} caratteri), poi confrontala con la soluzione di riferimento.`;
          const v = $('#lb-v', n); if (v) v.onclick = () => { dati.v[k] = 1; salva(); n.innerHTML = ''; rivela(); }; };
        t.oninput = up; up(); if (conf) rivela();
      };
      mostra(); obbligo = { fatto: fine, testo: 'Completare tutti i compiti del laboratorio' };
    },
    applica: (s, el) => {
      const chiave = `astra-ap-${C.id}-${s.mod.id}-${s.si}`, t = $('#ap-t', el), lab = $('#ap-n', el), min = s.min || 3;
      let dati = {}; try { dati = JSON.parse(localStorage.getItem(chiave) || '{}'); } catch (e) { dati = {}; }
      $$('.ap-v input', el).forEach(c => { c.checked = !!(dati.v || []).includes(+c.dataset.i); });
      t.value = dati.t || '';
      const conta = () => $$('.ap-v input:checked', el).length, nessuna = () => $('.ap-v.nessuna input', el).checked;
      const ok = () => (conta() >= min || nessuna()) && t.value.trim().length >= 3;
      const up = () => { dati = { v: $$('.ap-v input:checked', el).map(c => +c.dataset.i), t: t.value }; try { localStorage.setItem(chiave, JSON.stringify(dati)); } catch (e) {}
        lab.textContent = ok() ? 'Attività completata: le risposte sono visibili al tutor.' : `Seleziona almeno ${min} voci (oppure «Nessuna») e scrivi almeno una riga.`; aggiorna(); };
      $$('.ap-v input', el).forEach(c => c.onchange = up); t.oninput = up;
      t.onblur = () => { if (SC.lms && ok()) { const n = +SC.get('cmi.interactions._count') || 0; SC.set(`cmi.interactions.${n}.id`, `${s.mod.id}-${s.si}-applica`); SC.set(`cmi.interactions.${n}.type`, 'fill-in'); SC.set(`cmi.interactions.${n}.student_response`, (dati.v.join(',') + ' | ' + t.value).slice(0, 255)); SC.commit(); } };
      up(); obbligo = { fatto: ok, testo: 'Completare la scheda sul proprio contesto' };
    }
  };

  /* ───────── test finale ───────── */
  const testFinale = el => {
    const T = C.testFinale, box = $('#tf', el);
    if (PROVA) { box.innerHTML = `<div class="info"><div class="big">${C.ore}</div><p>ore di durata del corso completo</p></div><div><p class="an vis" style="margin-top:0">La prova comprende l'introduzione e il primo modulo del corso, con la stessa voce narrante, le stesse esercitazioni e le stesse verifiche della versione completa. Nel corso completo seguono gli altri moduli, il test finale di apprendimento e il rilascio dell'attestato con codice univoco e QR di verifica.</p><p class="an vis">Il corso completo si attiva dalla scheda del corso sul sito, scegliendo la modalità e-learning.</p></div>`; return; }
    const tuttoFatto = S.slice(0, -1).every((x, i) => completo(i));
    const pannelloInfo = extra => `<div class="info"><div class="big">${T.domande}</div><p>domande estratte casualmente da una banca di ${T.banca.length} quesiti, con risposte in ordine casuale.</p><p>Soglia di superamento: <b style="color:#fff">${T.soglia}%</b> (almeno ${Math.ceil(T.domande * T.soglia / 100)} risposte corrette).</p><p>Tentativi disponibili: <b style="color:#fff">${Math.max(0, T.tentativi - st.tf.n)}</b> di ${T.tentativi}.</p>${extra || ''}</div>`;
    if (st.tf.ok) return fine(box);
    if (!tuttoFatto && !ANTEPRIMA) { box.innerHTML = pannelloInfo() + `<div class="dom"><p class="q">Il test finale si sblocca al completamento di tutte le schermate del corso.</p><p style="font-size:calc(2.2*var(--u));color:var(--testo-2)">L'indice consente di individuare le schermate non ancora completate.</p></div>`; return; }
    if (st.tf.n >= T.tentativi) { box.innerHTML = pannelloInfo() + `<div class="dom"><p class="q">I tentativi disponibili sono stati esauriti.</p><p style="font-size:calc(2.2*var(--u));color:var(--testo-2)">Per concordare la ripetizione del percorso contattare la segreteria del soggetto formatore.</p></div>`; return; }
    box.innerHTML = pannelloInfo() + `<div class="dom"><p class="q">Il test, una volta avviato, richiede la risposta a tutte le domande in sequenza.</p><div><button class="btn prim" id="tf-go">Avvia il test finale</button></div></div>`;
    $('#tf-go', el).onclick = () => {
      st.tf.n++; salva(true);
      const dom = shuffle(T.banca).slice(0, T.domande).map(d => { const o = shuffle(d[1].map((t, i) => [t, i])); return { q: d[0], o, k: o.findIndex(x => x[1] === d[2]) }; });
      const risp = []; let i = 0;
      const mostraQ = () => {
        const d = dom[i];
        box.innerHTML = pannelloInfo(`<p style="margin-top:auto">Domanda <b style="color:#fff">${i + 1}</b> di ${dom.length}</p>`) + `<div class="dom"><div class="prog"><i style="width:${100 * i / dom.length}%"></i></div><p class="q">${i + 1}. ${esc(d.q)}</p><div class="opz">${d.o.map((o, j) => `<button data-j="${j}"><span class="lt">${L(j).toUpperCase()}</span><span>${esc(o[0])}</span></button>`).join('')}</div></div>`;
        const vista = Date.now(); // un clic nei primi 400 ms appartiene alla domanda precedente
        $$('.opz button', box).forEach(b => b.onclick = () => { if (Date.now() - vista < 400) return; risp[i] = +b.dataset.j; i++; i < dom.length ? mostraQ() : esito(); });
      };
      const esito = () => {
        const g = dom.reduce((a, d, k) => a + (risp[k] === d.k), 0), perc = Math.round(100 * g / dom.length), ok = perc >= T.soglia;
        st.tf.best = Math.max(st.tf.best, perc); if (ok) { st.tf.ok = 1; st.d[S.length - 1] = 1; }
        if (SC.lms) {
          dom.forEach((d, k) => { const n = +SC.get('cmi.interactions._count') || 0; SC.set(`cmi.interactions.${n}.id`, 'TF' + st.tf.n + '-' + (k + 1)); SC.set(`cmi.interactions.${n}.type`, 'choice'); SC.set(`cmi.interactions.${n}.student_response`, L(risp[k])); SC.set(`cmi.interactions.${n}.correct_responses.0.pattern`, L(d.k)); SC.set(`cmi.interactions.${n}.result`, risp[k] === d.k ? 'correct' : 'wrong'); });
          SC.set('cmi.core.score.min', 0); SC.set('cmi.core.score.max', 100); SC.set('cmi.core.score.raw', st.tf.best);
          SC.set('cmi.core.lesson_status', ok ? 'passed' : (st.tf.n >= T.tentativi ? 'failed' : 'incomplete'));
        }
        salva(true); indice(); aggiorna();
        if (ok) return fine(box, perc);
        box.innerHTML = pannelloInfo() + `<div class="dom"><div class="esito-box ko"><b>${g}/${dom.length} · ${perc}%</b> Test non superato.</div><p style="font-size:calc(2.2*var(--u));color:var(--testo-2)">${st.tf.n < T.tentativi ? 'Occorre ripassare i contenuti mediante l\'indice e ripetere il test.' : 'I tentativi disponibili sono stati esauriti: è necessario rivolgersi al Responsabile del Progetto Formativo (RPF).'}</p>${st.tf.n < T.tentativi ? '<div><button class="btn prim" id="tf-rip">Ripeti il test</button></div>' : ''}</div>`;
        const r = $('#tf-rip', box); if (r) r.onclick = () => testFinale(el);
      };
      mostraQ();
    };
  };
  const CHIUSURA = C.chiusuraCorso || (C.id === 'LAV-GEN' ? 'La formazione generale costituisce credito formativo permanente. Il percorso prosegue con la formazione specifica sui rischi della mansione.' : '');
  const fine = (box, perc) => {
    box.parentNode.classList.remove('tf');
    box.className = 'corpo fine';
    box.innerHTML = `<div><h2 class="an vis">Corso completato</h2><p class="an vis">Il test finale è stato superato${perc ? ` con il <b>${perc}%</b> di risposte corrette` : ''}. ${SC.lms ? "L'esito è registrato dalla piattaforma. L'attestato è rilasciato dal soggetto formatore a conclusione dei controlli su frequenza e verifica finale." : 'Il corso è stato svolto fuori dalla piattaforma: frequenza ed esito non sono registrati.'}</p>${CHIUSURA ? `<p class="an vis">${esc(CHIUSURA)}</p>` : ''}</div>
      <div class="att an-s vis"><b style="color:var(--petrolio);font-size:calc(2.4*var(--u))">${esc(C.titolo)}</b><span style="color:var(--testo-3);font-size:calc(1.9*var(--u))">${C.ore} ore · ${esc(C.rif)}</span><span style="font-size:calc(1.9*var(--u));color:var(--testo-2)">Responsabile del Progetto Formativo (RPF)<br><b>dr. Jonathan D'Eugenio</b></span></div>`;
    if (SC.lms) { SC.set('cmi.core.lesson_status', 'passed'); SC.commit(); }
  };

  /* ───────── navigazione ───────── */
  let dir = 1;
  const vai = (i, d) => {
    if (i < 0 || i >= S.length) return;
    if (i > st.c && !completo(st.c) && !(i <= st.c + 1 && completo(st.c))) return;
    if (i > 0 && !completo(i - 1) && !completo(i)) return;
    dir = d || (i >= st.c ? 1 : -1);
    st.c = i; salva(false); disegna();
  };
  const disegna = () => {
    timersSch.forEach(clearTimeout); timersSch = []; zitto(); obbligo = null; narFine = !audio; narPausa = false; chiudiMicro(); if (VD.aperto) chiudiVideo();
    const s = S[st.c], vecchia = $('.schermata:not(.esce)', palco);
    const html = (R[s.t] || R.testo)(s);
    const tmp = document.createElement('div'); tmp.innerHTML = html; const nuova = tmp.firstElementChild;
    nuova.classList.add('entra'); if (dir < 0) nuova.classList.add('indietro');
    if (!nuova.classList.contains('full')) nuova.insertAdjacentHTML('beforeend', `<div class="piede-sl"><span>${esc(C.id)} · ${esc(C.titolo)}</span><span>© 2026 dr. Jonathan D'Eugenio</span><span>${st.c + 1} / ${S.length}</span></div><img class="logo-sl" src="loghi/astra.svg" alt="">`);
    const vv = VIDEO[chiave(s)] || [];
    if (s.appro || vv.length) nuova.insertAdjacentHTML('beforeend', `<div class="risorse">${vv.length ? `<button class="video-btn" id="b-video">${ICO_VIDEO} Video di approfondimento${vv.length > 1 ? ' (' + vv.length + ')' : ''}</button>` : ''}${s.appro ? `<button class="appro-btn" id="b-appro">${ico('FaBookOpen')} Approfondimento normativo</button>` : ''}</div>`);
    if (vv.length) $('#b-video', nuova).onclick = () => apriVideo(vv, 0);
    if (s.appro) nuova.insertAdjacentHTML('beforeend', `<div class="appro" id="appro"><button class="chiudi" aria-label="Chiudi">${ico('FaXmark')}</button><h3>Approfondimento</h3><p>${esc(s.appro)}</p></div>`);
    $$('.schermata.esce', palco).forEach(x => x.remove());
    if (vecchia) { vecchia.classList.add('esce'); setTimeout(() => vecchia.remove(), 300); }
    palco.appendChild(nuova);
    { const rs = $('.risorse', nuova); if (rs) { const fb = rs.querySelector('button'), u = fb ? parseFloat(getComputedStyle(fb).fontSize) / 1.9 : 0; nuova.classList.add('con-risorse'); if (u > 0) nuova.style.setProperty('--ris', 'calc(' + (rs.offsetWidth / u).toFixed(2) + ' * var(--u))'); } } // fascia del piè di slide riservata ai pulsanti delle risorse
    if (s.appro) { $('#b-appro', nuova).onclick = () => $('#appro', nuova).classList.add('aperto'); $('.appro .chiudi', nuova).onclick = () => $('#appro', nuova).classList.remove('aperto'); }
    if (B[s.t]) B[s.t](s, nuova);
    if (s.nar) parla(s.nar, completo(st.c) ? null : progRivela); else { narFine = true; sottotitolo(''); }
    if (completo(st.c)) $$('.an,.an-s', nuova).forEach(mostra); else avviaRivela();
    if (completo(st.c) && audio) narFine = true;
    $('#h-tit').textContent = s.mod.id === 'TF' ? C.titolo : s.mod.titolo;
    window.scrollTo(0, 0);
    statoNar(); aggiorna(); indice();
  };
  bAv.onclick = () => { if (completo(st.c)) vai(st.c + 1, 1); };
  bInd.onclick = () => vai(st.c - 1, -1);
  addEventListener('keydown', e => { if (VD.aperto || e.target.closest('select,input,textarea,video')) return; if (e.key === 'ArrowRight' && !bAv.disabled) bAv.click(); if (e.key === 'ArrowLeft' && !bInd.disabled) bInd.click(); });

  /* avvio: la narrazione richiede un gesto dell'utente */
  const avvio = document.createElement('div'); avvio.className = 'ov on';
  avvio.innerHTML = `<div class="box"><h3>${st.c > 0 ? 'Bentornati' : 'Benvenuti'}</h3><p>${st.c > 0 ? 'Il corso riprende dal punto in cui è stato interrotto.' : 'Il corso è accompagnato da una voce narrante, disattivabile in qualsiasi momento mediante il pulsante audio.'}</p>${SC.lms || ANTEPRIMA ? '' : '<p><b>Corso aperto fuori dalla piattaforma di apprendimento:</b> accessi, tempi ed esito del test non vengono registrati. Per ottenere l’attestato il corso va seguito dalla piattaforma.</p>'}<button class="btn prim" id="go">${st.c > 0 ? 'Riprendi il corso' : 'Inizia il corso'}</button></div>`;
  document.body.appendChild(avvio);
  $('#go').onclick = () => { avvio.remove(); ultimoInput = Date.now(); disegna(); };

  let chiuso = false;
  const chiudi = () => {
    if (chiuso) return; chiuso = true;
    salva(false);
    if (SC.lms) { const s = Math.round((Date.now() - t0) / 1000); SC.set('cmi.core.session_time', `${String(Math.floor(s / 3600)).padStart(4, '0')}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`); SC.set('cmi.core.exit', st.tf.ok ? '' : 'suspend'); SC.commit(); SC.fine(); }
  };
  addEventListener('pagehide', chiudi); addEventListener('beforeunload', chiudi);
  window.ASTRA_EL = ANTEPRIMA ? { S, st, TOT_SEC, vai, anteprima: true } : { anteprima: false, versione: 'rev. 22/12/2026' };
  }

  /* un corso può essere seguito in una sola finestra per volta: due finestre aperte insieme registrerebbero
     due accessi contemporanei e la seconda sovrascriverebbe l'avanzamento della prima */
  let partito = false;
  const parti = () => { if (partito) return; partito = true; lettore(); };
  const giaAperto = () => {
    document.body.insertAdjacentHTML('beforeend', '<div class="ov on" role="alertdialog" aria-labelledby="doppio-t"><div class="box"><h3 id="doppio-t">Corso già aperto in un’altra finestra</h3><p>Per l’esattezza dei tempi registrati il corso si segue in una sola finestra per volta. Chiudere l’altra finestra, poi premere Riprova.</p><button class="btn prim" id="doppio-r">Riprova</button></div></div>');
    document.getElementById('doppio-r').onclick = () => location.reload();
  };
  if (!window.CORSO || window.CORSO.prova || !navigator.locks || /[?&]anteprima/.test(location.search)) return parti();
  const chiedi = n => navigator.locks.request('astra-el-' + window.CORSO.id, { ifAvailable: true }, b => {
    if (b) { try { parti(); } catch (e) { setTimeout(() => { throw e; }); } return new Promise(() => {}); } // il blocco resta attivo fino alla chiusura della pagina
    if (n > 0) setTimeout(() => chiedi(n - 1), 250); else giaAperto();
  }).catch(parti);
  chiedi(6);
})();
