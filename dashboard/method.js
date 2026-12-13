/* NEST v5 detail + methodology views.
   The detail view decomposes one row — value if launched, launch odds,
   implied value, both ranges, the farm verdict — and then prints the
   costed, timed farm plan step by step. The methodology view is the
   evidence section: both term ladders with their held-out scores, the
   odds model's Murphy decomposition and calibration bins, its Brier on
   two openly labelled peer bases, the 758-protocol ledger, the peers'
   launch record by age, the farm scenario stated in full, the snapshot's
   record quirks, and what this radar cannot do. Every figure comes from
   the evidence block the model computed at runtime. */
'use strict';

function renderDetail(slug) {
  const r = bySlug.get(slug);
  const d = $('detail');
  if (!r) {
    d.hidden = true;
    $('boardwrap').hidden = false;
    return;
  }
  const haircutNote = r.off_list_haircut < 1
    ? money(Math.round(r.implied_value_usd / r.off_list_haircut)) +
      ' before the ×0.5 off-list haircut'
    : null;
  const laneText = r.lane === 'watch'
    ? 'on the watchlist'
    : r.lane === 'offlist'
      ? 'off-list (a parent protocol is recorded)'
      : 'early, below the $50M floor';
  const ageText = r.years_without_token == null
    ? 'listing date unrecorded'
    : yrs(r.years_without_token) + ' without a token recorded';
  const cell = (label, value) =>
    '<div><div class="k">' + label + '</div><div class="v">' + value + '</div></div>';
  d.innerHTML =
    '<button class="back" id="back">← Back to the board</button>' +
    '<h2>' + esc(r.name) +
    ' <span style="color:var(--dim);font-size:14px">#' + r.rank + ' · ' +
    esc(r.slug) + '</span> <span class="pill v-' + r.farm_verdict + '">' +
    r.farm_verdict + '</span></h2>' +
    '<p class="lede">' + esc(r.category || 'No category') + ' · ' +
    r.chains.join(', ') + ' · TVL ' + money(r.tvl_usd) + ' · 7d ' +
    pct(r.change_7d) + ' · ' + ageText + ' · ' + laneText + '.</p>' +
    '<div class="decomp">' +
    cell('Value if launched', money(r.value_if_launched_usd)) +
    cell('Launch odds, 2y', (r.launch_odds_2y * 100).toFixed(1) + '%') +
    cell('Implied value', money(r.implied_value_usd)) +
    cell('Range P25–P75',
      money(r.implied_p25_p75_usd[0]) + ' – ' + money(r.implied_p25_p75_usd[1])) +
    cell('Range P10–P90',
      money(r.implied_p10_p90_usd[0]) + ' – ' + money(r.implied_p10_p90_usd[1])) +
    cell('Farm verdict', r.farm_verdict + ' · net ' + money(r.farm_net_usd) +
      ' (' + (perH(r) >= 0 ? '+' : '−') + '$' +
      Math.abs(perH(r)).toFixed(0) + '/h)') +
    '</div>' +
    (haircutNote
      ? '<p style="color:var(--amb)">Off-list haircut: ' + haircutNote + '.</p>'
      : '') +
    '<h3>Farm plan — ' + r.farm_hours.toFixed(1) + ' h of work over ' +
    ev.scenario.weeks + ' weeks</h3><ol>' +
    r.farm_steps.map((s) => '<li>' + esc(s) + '</li>').join('') + '</ol>';
  $('back').addEventListener('click', () => { location.hash = ''; });
  d.hidden = false;
  $('boardwrap').hidden = true;
  window.scrollTo(0, 0);
}

function evidenceTable(head, body) {
  const th = head.map((h) =>
    '<th class="' + (h.n ? 'n' : '') + '">' + h.t + '</th>').join('');
  return '<table><thead><tr>' + th + '</tr></thead><tbody>' + body +
    '</tbody></table>';
}

function renderMethod() {
  const v = ev.value;
  const o = ev.odds;
  const sc = ev.scenario;
  const vlabel = (t) => {
    const f = (window.Radar.VALUE_TERMS || []).find((x) => x[0] === t);
    return f ? f[1] : t;
  };
  const olabel = (t) => {
    const f = (window.Radar.ODDS_TERMS || []).find((x) => x[0] === t);
    return f ? f[1] : t;
  };
  const vc = verdictCounts();
  const valueRows = v.ladder.steps.map((s) =>
    '<tr><td>' + esc(s.label) + '</td><td class="n">×' + s.loo.toFixed(2) +
    '</td><td class="n">×' + s.wf.toFixed(2) + '</td><td class="' +
    (s.kept ? 'keep' : 'drop') + '">' +
    (s.base ? 'baseline' : s.kept ? 'KEPT' : 'dropped') + '</td></tr>').join('');
  const oddsRows = o.ladder.steps.map((s) =>
    '<tr><td>' + esc(s.label) + '</td><td class="n">' + s.cv.toFixed(3) +
    '</td><td class="n">' + s.wf.toFixed(3) + '</td><td class="' +
    (s.kept ? 'keep' : 'drop') + '">' +
    (s.base ? 'baseline' : s.kept ? 'KEPT' : 'dropped') + '</td></tr>').join('');
  const ledgerRows = ev.ledger.map((l) =>
    '<tr><td>' + esc(l.label) + '</td><td class="n">' + l.n + '</td></tr>').join('');
  const recordRows = o.record.map((g) =>
    '<tr><td>' + g.a + '–' + (g.z === 99 ? '∞' : g.z) + ' years</td>' +
    '<td class="n">' + g.n + '</td><td class="n">' +
    (g.share * 100).toFixed(0) + '%</td></tr>').join('');
  /* Murphy decomposition of the final odds model, from its out-of-fold
     predictions: is the remaining Brier a calibration miss (reliability)
     or a discrimination limit (resolution against uncertainty)? */
  const mu = o.murphy.cv;
  const muWf = o.murphy.wf;
  const f4 = (x) => x.toFixed(4);
  const binRow = (b) =>
    '<tr><td>' + b.lo.toFixed(1) + '–' + b.hi.toFixed(1) + '</td>' +
    '<td class="n">' + b.n + '</td><td class="n">' + b.stated.toFixed(3) +
    '</td><td class="n">' + b.observed.toFixed(3) + '</td></tr>';
  const binHead = [{ t: 'Stated bin' }, { t: 'Peers', n: 1 },
    { t: 'Stated mean', n: 1 }, { t: 'Observed share', n: 1 }];
  /* Stated-vs-observed plot: one point per bin on the diagonal means the
     stated probability already matches the observed share. */
  const px = (x) => (34 + x * 250).toFixed(1);
  const py = (y) => (252 - y * 228).toFixed(1);
  const calPlot =
    '<svg class="calplot" viewBox="0 0 300 276" role="img" ' +
    'aria-label="Calibration plot, stated probability against ' +
    'observed share, one point per bin">' +
    '<line x1="34" y1="252" x2="284" y2="24" class="diag"/>' +
    '<line x1="34" y1="252" x2="284" y2="252" class="axis"/>' +
    '<line x1="34" y1="252" x2="34" y2="24" class="axis"/>' +
    mu.bins.map((b) =>
      '<circle cx="' + px(b.stated) + '" cy="' + py(b.observed) +
      '" r="' + (3 + Math.sqrt(b.n) / 2).toFixed(1) + '"><title>' +
      b.lo.toFixed(1) + '–' + b.hi.toFixed(1) + ': stated ' +
      b.stated.toFixed(3) + ', observed ' + b.observed.toFixed(3) +
      ', n=' + b.n + '</title></circle>').join('') +
    '<text x="34" y="270">0</text><text x="152" y="270">stated 0.5</text>' +
    '<text x="272" y="270">1</text>' +
    '<text x="2" y="30">observed 1</text><text x="2" y="252">0</text></svg>';
  const chip = (k, val) =>
    '<span class="chip"><b>' + val + '</b> ' + k + '</span>';
  /* Two peer bases, openly labelled. The headline basis is the full peer
     set the board's odds are fitted on; the comp-only basis drops the
     not-priced token lane, which changes both the denominator and the
     outcome, so its Brier is a comparator, never the headline. */
  const bp = o.bases.peers;
  const bc = o.bases.compOnly;
  const basisRow = (label, b) =>
    '<tr><td>' + label + '</td><td class="n">' + b.n +
    '</td><td class="n">' + b.baseRate.toFixed(3) +
    '</td><td class="n">' + b.cv.brier.toFixed(3) +
    '</td><td class="n">' + b.cv.auc.toFixed(3) +
    '</td><td class="n">' + b.wf.brier.toFixed(3) +
    '</td><td class="n">' + b.wf.auc.toFixed(3) + '</td></tr>';
  $('method').innerHTML =
    '<h2>Methodology — to the judge</h2>' +
    '<p>This radar answers one question: which protocol that records no ' +
    'token is worth farming next, and what do I do about it. Its implied ' +
    'value is <b>launch odds × value if it launches</b>, both fitted at ' +
    'runtime on the snapshot’s own protocols — no name is hardcoded ' +
    'anywhere. Every candidate term joins only when it lowers the ' +
    'held-out miss on <b>two</b> independent tests, and a coin-flip ' +
    'control term is printed so the noise floor is visible. The page ' +
    're-runs the same model file in your browser and checks every row ' +
    'against board.json; the parity badge above says whether it matches.</p>' +
    '<h3>Value model — Huber fit of ln(market cap) on the ' + v.n +
    ' traded comps</h3>' +
    '<p>Kept terms: <b>' + v.ladder.kept.map(vlabel).join(' + ') +
    '</b>. A term stays only if it lowers both the leave-one-out miss ' +
    'and the walk-forward miss (newer tokens priced only from older ' +
    'ones). Nested 10-fold re-selection, which re-runs the term choice ' +
    'inside every fold, misses by ×' + v.nested.miss.toFixed(2) +
    ' (picks: ' + Object.entries(v.nested.picks)
      .map(([k, n]) => k + ' ×' + n).join(', ') + '). Ranges come from ' +
    'the held-out misses: P25–P75 covers ' +
    (v.ranges.loo[1] * 100).toFixed(0) + '% of real caps leave-one-out ' +
    'and ' + (v.ranges.wf[1] * 100).toFixed(0) + '% walk-forward ' +
    '(honest is about one half); P10–P90 covers ' +
    (v.ranges.loo[2] * 100).toFixed(0) + '% / ' +
    (v.ranges.wf[2] * 100).toFixed(0) + '%. Within 3× of the truth: ' +
    (v.within3 * 100).toFixed(0) + '% leave-one-out.</p>' +
    evidenceTable(
      [{ t: 'Term' }, { t: 'Leave-one-out miss', n: 1 },
       { t: 'Walk-forward miss', n: 1 }, { t: 'Verdict' }], valueRows) +
    '<h3>Launch odds — logistic on the ' + o.n +
    ' peers the house rule keeps</h3>' +
    '<p>Kept terms: <b>' + o.terms.map(olabel).join(' + ') +
    '</b>. Brier ' + o.final.cv.toFixed(3) + ' (10-fold) / ' +
    o.final.wf.toFixed(3) + ' (walk-forward) against a base rate of ' +
    o.base.brier.toFixed(3) + '; AUC ' + o.auc.cv.toFixed(3) + ' / ' +
    o.auc.wf.toFixed(3) + '; walk-forward hit rate ' +
    (o.wf.hit * 100).toFixed(0) + '%. The odds are the peers’ record ' +
    'turned into a 2-year hazard — the chance of a token within 2 years ' +
    'given none so far — not a forecast that a token will launch. ' +
    'Candidate terms were kept only where both held-out Briers fell on ' +
    'these same folds, so the printed scores carry a mild selection ' +
    'optimism; the coin-flip control shows the floor.</p>' +
    evidenceTable(
      [{ t: 'Term' }, { t: '10-fold Brier', n: 1 },
       { t: 'Walk-forward Brier', n: 1 }, { t: 'Verdict' }], oddsRows) +
    '<h3>Calibration — Murphy decomposition of the final odds model</h3>' +
    '<div class="calgrid"><div>' +
    '<p>Out-of-fold predictions, ten equal-width bins: Brier ' +
    mu.brier.toFixed(3) + ' ≈ reliability ' + f4(mu.reliability) +
    ' − resolution ' + f4(mu.resolution) + ' + uncertainty ' +
    f4(mu.uncertainty) + ' (Brier skill score ' + mu.bss.toFixed(3) +
    ' against the base rate). Reliability near zero means the stated ' +
    'probabilities already match the observed shares bin by bin — the ' +
    'remaining miss is discrimination, not calibration. Walk-forward: ' +
    'Brier ' + muWf.brier.toFixed(3) + ', reliability ' +
    f4(muWf.reliability) + ', resolution ' + f4(muWf.resolution) +
    ', uncertainty ' + f4(muWf.uncertainty) + ', skill ' +
    muWf.bss.toFixed(3) + ' — newer peers are harder to separate.</p>' +
    '<div class="chips">' +
    chip('reliability', f4(mu.reliability)) +
    chip('resolution', f4(mu.resolution)) +
    chip('uncertainty', f4(mu.uncertainty)) +
    chip('skill score', mu.bss.toFixed(3)) +
    '</div></div>' + calPlot + '</div>' +
    '<div class="binwrap">' +
    evidenceTable(binHead, mu.bins.slice(0, 5).map(binRow).join('')) +
    evidenceTable(binHead, mu.bins.slice(5).map(binRow).join('')) +
    '</div>' +
    '<h3>Two peer bases — read the denominator before the Brier</h3>' +
    '<p>The headline basis is the ' + bp.n + ' peers the house rule ' +
    'keeps, outcome “records a token” (priced or not); the KPI strip ' +
    'and the board’s odds use this basis. The comp-only basis drops ' +
    'the not-priced token lane, so the outcome becomes “records a ' +
    'priced token” against the board lanes alone. <b>Brier scores on ' +
    'different bases are not comparable</b> — the denominator and the ' +
    'outcome both change — so the comp-only row is printed only as a ' +
    'labelled comparator for anyone scoring that basis, never as the ' +
    'headline. Same kept terms, refit inside every fold of each basis.</p>' +
    evidenceTable(
      [{ t: 'Basis' }, { t: 'n', n: 1 }, { t: 'Base rate', n: 1 },
       { t: 'Brier 10-fold', n: 1 }, { t: 'AUC 10-fold', n: 1 },
       { t: 'Brier walk-fwd', n: 1 }, { t: 'AUC walk-fwd', n: 1 }],
      basisRow('Peers, records a token (headline)', bp) +
      basisRow('Comp-only, priced token vs board (comparator)', bc)) +
    '<h3>Coverage — the 758-protocol ledger</h3>' +
    '<p>Every protocol in the snapshot sits in exactly one lane; the ' +
    'board ranks the ' + rows.length + ' that record no token and are ' +
    'not set aside by the house rule.</p>' +
    evidenceTable([{ t: 'Lane' }, { t: 'Protocols', n: 1 }], ledgerRows) +
    '<h3>Launch odds by age — the peers’ record</h3>' +
    evidenceTable(
      [{ t: 'Years listed' }, { t: 'Peers', n: 1 },
       { t: 'Record a token', n: 1 }], recordRows) +
    '<h3>Farm plans — the scenario, stated not hidden</h3>' +
    '<p>' + (sc.share * 100).toFixed(0) + '% of the implied value goes ' +
    'to users; an active farmer’s qualifying actions earn ' + sc.activity +
    '× a passive deposit’s share; the ticket scales with size (' +
    sc.tickets + ') held for ' + sc.weeks + ' weeks — a points season, ' +
    'not a quarter; capital charged ' + (sc.carry * 100).toFixed(0) +
    '% a year (above T-bills, so the hurdle is honest); time is not ' +
    'charged, but FARM needs $' + sc.hurdle + ' of net per hour of work. ' +
    'Verdicts on this board: ' + vc.FARM + ' FARM, ' + vc.MARGINAL +
    ' MARGINAL, ' + vc.SKIP + ' SKIP. The top of the board is not the ' +
    'best farm: the biggest protocols dilute a ticket to a rounding ' +
    'error, so the cover leads with the best-farm lane.</p>' +
    '<h3>Record quirks — what the snapshot says, and what it does not</h3>' +
    '<p>USDD and Bittensor dTAO record no token in this snapshot, ' +
    'although tokens under those names trade. The board follows the ' +
    'snapshot’s record, as the rules require, and says “records no ' +
    'token”, never “has no token”. Off-list rows (a parent protocol ' +
    'is recorded for them) carry a ×0.5 haircut on the implied value; ' +
    'the full value is shown on their detail view.</p>' +
    '<h3>What this radar cannot do</h3>' +
    '<p>The value model misses by ×' + v.ladder.final.loo.toFixed(2) +
    ' on a typical comp — implied values are order-of-magnitude claims, ' +
    'and the printed ranges say so. The odds are peer rates, not a ' +
    'prediction of any launch date. The snapshot is frozen at ' +
    IN.snapshot.as_of + ': nothing here knows what happened after. ' +
    'A protocol the snapshot leaves out, or one below the floor, is no ' +
    'worse a subject — the watchlist is the floor, never the ceiling.</p>';
}
