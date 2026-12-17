const EXEMPLO = JSON.parse(document.getElementById('viagem').textContent);
let V, dest, poi, sess, sessOfDest;
const $ = s => document.querySelector(s);
const E = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const C = s => /^#[0-9a-f]{6}$/i.test(s) ? s : '#233a6e';
function setTrip(v) {
  V = v;
  dest = Object.fromEntries(V.destinos.map(d => [d.id, d]));
  poi = Object.fromEntries(V.pontos.map(p => [p.id, p]));
  sess = Object.fromEntries(V.sessoes.map(s => [s.id, s]));
  sessOfDest = Object.fromEntries(V.sessoes.filter(s => s.ref).map(s => [s.ref, s.id]));
  $('#brand').textContent = V.meta.titulo;
}
const AIR = {HND: {lat: 35.5494, lng: 139.7798, nome: 'Haneda'}, NRT: {lat: 35.772, lng: 140.3929, nome: 'Narita'}};
const aero = c => { const a = V.trajeto?.aeroportos?.[c]; return a ? {...a.coordenadas, nome: a.nome} : AIR[c]; };
const where = id => id.startsWith('aeroporto:') ? aero(id.slice(10)) : dest[id] && {...dest[id].coordenadas, nome: dest[id].nome};
const GROUPS = [
  {id: 'compras', nome: 'Compras', cor: '#e0401f', cats: ['compras_luxo','compras_casual','tenis','oculos','eletronicos','anime']},
  {id: 'comida', nome: 'Comida e bares', cor: '#c77800', cats: ['gastronomia','mercado','bar']},
  {id: 'noite', nome: 'Vida noturna', cor: '#4b3fc4', cats: ['vida_noturna']},
  {id: 'locais', nome: 'Lugares', cor: '#0d7680', cats: ['templo_santuario','cultura','museu','bairro','mirante','natureza','onsen','experiencia']}];
const grp = c => GROUPS.find(g => g.cats.includes(c)) || GROUPS[3];
const CAT = {compras_luxo:'Luxo',compras_casual:'Roupas',tenis:'Tênis',oculos:'Óculos',eletronicos:'Eletrônicos',anime:'Anime',gastronomia:'Comida',mercado:'Mercado',bar:'Bar',vida_noturna:'Noite',templo_santuario:'Templo',cultura:'Cultura',museu:'Museu',bairro:'Bairro',mirante:'Mirante',natureza:'Natureza',onsen:'Onsen',experiencia:'Experiência'};
const MEIO = {trem:'trem',shinkansen:'shinkansen',onibus:'ônibus',metro:'metrô',a_pe:'a pé',taxi:'táxi',barco:'barco',teleferico:'teleférico',aviao:'avião',carro:'carro'};
const INT = {leve: 1, moderado: 2, intenso: 3};
const ymd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
const fdate = (s, o) => ymd(s).toLocaleDateString('pt-BR', {timeZone: 'UTC', ...o});
const dm = s => fdate(s, {day: 'numeric', month: 'short'}).replace('.', '');
const wd = s => fdate(s, {weekday: 'short'}).replace('.', '');
const fmt = (n, m, o = {}) => { try { return new Intl.NumberFormat('pt-BR', {style: 'currency', currency: m || 'USD', currencyDisplay: 'narrowSymbol', maximumFractionDigits: 0, ...o}).format(n); } catch { return Math.round(n).toLocaleString('pt-BR') + ' ' + E(m); } };
const money = (n, m) => fmt(n, m);
const moedaDaViagem = () => V.custos?.moeda || V.hospedagens?.[0]?.opcoes?.[0]?.diaria?.moeda || V.trajeto?.trechos?.[0]?.opcoes?.[0]?.custo?.moeda || 'USD';
const simbolo = () => { try { return new Intl.NumberFormat('pt-BR', {style: 'currency', currency: moedaDaViagem(), currencyDisplay: 'narrowSymbol'}).formatToParts(0).find(x => x.type === 'currency').value; } catch { return '$'; } };
const moneyK = (n, m) => fmt(n, m, n >= 1e4 ? {notation: 'compact', maximumFractionDigits: n >= 1e6 ? 2 : 0} : {});
const dur = m => m >= 60 ? Math.floor(m / 60) + 'h' + (m % 60 ? String(m % 60).padStart(2, '0') : '') : m + ' min';
const fonte = f => f && !f.verificado ? 'estimativa não verificada' : 'verificado';

/* Mapa: contorno do mundo (Natural Earth, gerado por scripts/gerar_contornos.py) carregado dos arquivos do próprio app.
   Projeção equirretangular com escala cos(lat0) por mapa: boa para regiões e cidades. */
const K = 100;
const GEO = {};
function decodeGeo(g) {
  return g.p.map(([x0, y0, x1, y1, aneis]) => ({b: [x0, y0, x1, y1], rings: aneis.map(r => {
    const pts = []; let x = 0, y = 0;
    for (let i = 0; i < r.length; i += 2) { x += r[i]; y += r[i + 1]; pts.push([x / g.q, y / g.q]); }
    return pts;
  })}));
}
function carregarGeo(nivel) {
  const k = 'p' + nivel;
  const embutido = document.getElementById('geo-' + nivel);
  if (!GEO[k]) GEO[k] = (embutido ? Promise.resolve(JSON.parse(embutido.textContent)) : fetch(nivel === 'd' ? 'geo/contorno-detalhe.json' : 'geo/contorno-media.json').then(r => r.ok ? r.json() : null))
    .then(t => t && decodeGeo(t)).catch(() => null)
    .then(x => { GEO[nivel] = x; if (x) requestAnimationFrame(pintar); return x; });
  return GEO[k];
}
function terra(polys, [x, y, w, h, lat0]) {
  const c = Math.cos(lat0 * Math.PI / 180), mx = w * .25, my = h * .25;
  const L0 = (x - mx) / (K * c), L1 = (x + w + mx) / (K * c), A1 = -(y - my) / K, A0 = -(y + h + my) / K;
  const tol = w / 500;
  let d = '';
  for (const p of polys) {
    if (p.b[2] < L0 || p.b[0] > L1 || p.b[3] < A0 || p.b[1] > A1) continue;
    for (const r of p.rings) {
      let s = '', lx = 1e9, ly = 1e9, n = 0;
      for (const [lng, lat] of r) {
        const px = Math.min(Math.max(lng * K * c, x - mx), x + w + mx), py = Math.min(Math.max(-lat * K, y - my), y + h + my);
        if (Math.abs(px - lx) + Math.abs(py - ly) < tol) continue;
        s += (n++ ? 'L' : 'M') + px.toFixed(2) + ' ' + py.toFixed(2); lx = px; ly = py;
      }
      if (n > 2) d += s + 'Z';
    }
  }
  return d;
}
function pintar() {
  for (const g of document.querySelectorAll('svg.map g[data-v]')) {
    const v = g.dataset.v.split(',').map(Number), span = v[2] / (K * Math.cos(v[4] * Math.PI / 180));
    const quer = span < 6 ? 'd' : 'm';
    if (g.dataset.ok === quer) continue;
    const polys = GEO[quer] || (quer === 'd' && g.dataset.ok !== 'm' ? GEO.m : null);
    if (GEO[quer] === undefined) carregarGeo(quer);
    if (!polys) continue;
    g.innerHTML = `<path class="land" d="${terra(polys, v)}" style="stroke-width:${v[2] / 400}"/>`;
    g.dataset.ok = GEO[quer] ? quer : 'm';
  }
}
function map({pts, lines = [], pad = 0.18, min = 0.12, labels = true}) {
  const lat0 = pts.reduce((s, p) => s + p.lat, 0) / pts.length, c = Math.cos(lat0 * Math.PI / 180);
  const proj = (lat, lng) => [lng * K * c, -lat * K];
  const xy = pts.map(p => proj(p.lat, p.lng));
  const [x0, y0, x1, y1] = [Math.min(...xy.map(p => p[0])), Math.min(...xy.map(p => p[1])), Math.max(...xy.map(p => p[0])), Math.max(...xy.map(p => p[1]))];
  let w = Math.max(x1 - x0, min * K), h = Math.max(y1 - y0, min * K * .7);
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  if (w / h < 1.25) w = h * 1.25;
  w *= 1 + pad * 2; h *= 1 + pad * 2;
  const vb = [cx - w / 2, cy - h / 2, w, h];
  const u = w / 100;
  const ln = lines.map(l => {
    const a = proj(l.a.lat, l.a.lng), b = proj(l.b.lat, l.b.lng);
    const mx = (a[0] + b[0]) / 2 - (b[1] - a[1]) * .15, my = (a[1] + b[1]) / 2 + (b[0] - a[0]) * .15;
    return `<path d="M${a[0]} ${a[1]}Q${mx} ${my} ${b[0]} ${b[1]}" fill="none" stroke="${C(l.cor)}" stroke-width="${u * .6}" stroke-linecap="round" ${l.dash ? `stroke-dasharray="${u} ${u}"` : ''}/>`;
  }).join('');
  const dots = pts.map((p, i) => {
    const [x, y] = xy[i], r = u * (p.r || 1.6);
    const inner = `<circle cx="${x}" cy="${y}" r="${r}" fill="${C(p.cor)}" stroke="var(--bg)" stroke-width="${u * .4}"/>` +
      (p.n ? `<text x="${x}" y="${y + r * .38}" text-anchor="middle" style="font-size:${r * 1.1}px;fill:#fff;stroke:none">${E(p.n)}</text>` : '') +
      (labels && p.label ? `<text x="${x + r + u * .8}" y="${y + u * .6}" style="font-size:${u * 2.6}px;stroke-width:${u * .5}px">${E(p.label)}</text>` : '');
    return p.href ? `<a href="${E(p.href)}" aria-label="${E(p.label || p.title || '')}"><title>${E(p.title || p.label || '')}</title>${inner}</a>` : `<g><title>${E(p.title || p.label || '')}</title>${inner}</g>`;
  }).join('');
  return `<svg class="map" viewBox="${vb.join(' ')}" role="img" aria-label="Mapa"><g data-v="${[...vb, lat0].join(',')}"></g>${ln}${dots}</svg>`;
}
/* Links para ruas e rotas fora do app */
const cidadeDe = d => d ? d.nome.replace(/ \(.*\)/, '') : '';
const gmLugar = p => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent([p.nome, p.bairro, cidadeDe(dest[p.destino])].filter(Boolean).join(', '));
function gmRota(d, ps) {
  if (!ps.length) return '';
  const q = p => [p.nome, cidadeDe(d)].join(', ');
  const o = [d.base.nome, cidadeDe(d)].join(', '), fim = ps[ps.length - 1], meio = ps.slice(0, -1).slice(0, 8);
  return 'https://www.google.com/maps/dir/?api=1&travelmode=transit&origin=' + encodeURIComponent(o) + '&destination=' + encodeURIComponent(q(fim)) + (meio.length ? '&waypoints=' + encodeURIComponent(meio.map(q).join('|')) : '');
}

function card(s) {
  const d = s.ref && dest[s.ref];
  const cor = d ? d.cor : {visao_geral: '#1c1b1f', rota: '#e0401f', calendario: '#233a6e', hospedagem: '#6b4f3a', custos: '#0d7680'}[s.tipo];
  const tag = d ? `${d.noites} noites` : {visao_geral: 'Comece aqui', rota: `${V.trajeto.trechos.length} trechos`, calendario: `${V.dias.length} dias`, hospedagem: `${V.hospedagens.length} bases`, custos: V.custos ? moneyK(V.custos.total.min, V.custos.moeda) + ' a ' + moneyK(V.custos.total.max, V.custos.moeda) : 'Estimativa'}[s.tipo];
  const on = true;
  return `<a class="card${on ? '' : ' off'}" href="#${E(s.id)}" ${on ? '' : 'aria-disabled="true" tabindex="-1"'} style="--c:${C(cor)}"><div class="sw"><small>${E(tag)}</small></div><div class="bd"><h3>${E(s.titulo)}</h3><span class="mute small">${E(s.subtitulo || '')}</span><span class="go">${on ? 'Abrir' : 'Gerando…'}</span></div></a>`;
}

function home() {
  const seen = new Set();
  const pts = V.destinos.map(d => { const l = d.nome.replace(/ \(.*\)/, ''); const first = !seen.has(l); seen.add(l); return {...d.coordenadas, cor: d.cor, label: first ? l : '', title: d.nome, href: '#' + (sessOfDest[d.id] || ''), r: first ? 2.2 : 1.6}; });
  const lines = V.trajeto.trechos.map(t => ({a: where(t.de), b: where(t.para), cor: t.para.startsWith('aeroporto') || t.de.startsWith('aeroporto') ? '#888888' : '#e0401f', dash: t.de.startsWith('aeroporto') || t.para.startsWith('aeroporto')})).filter(l => l.a && l.b);
  const longas = V.dias.filter(d => d.noite_longa).length;
  const p = V.perfil.datas;
  return `<section class="band"><div class="wrap hero">
    <div><p class="mute">${dm(p.chegada)} a ${dm(p.partida)} de ${ymd(p.partida).getUTCFullYear()}</p><h1>${E(V.meta.titulo)}</h1><p style="font-size:18px">${E(V.meta.subtitulo || '')}</p><div class="actions"><a class="btn" href="#agentes">Como os agentes montaram</a></div><div class="facts"><div><b>${p.dias}</b><span>dias</span></div><div><b>${V.destinos.length}</b><span>bases</span></div><div><b>${V.pontos.length}</b><span>lugares</span></div><div><b>${longas}</b><span>noites longas</span></div></div></div>
    <div>${map({pts, lines, pad: .3, labels: true})}<p class="mute small">Toque numa cidade para abrir.</p></div>
  </div></section>
  <section class="band" style="padding-top:0"><div class="wrap cards">${V.sessoes.map(card).join('')}</div></section>`;
}

function head(t, sub, cor, extra = '') {
  return `<section class="band head" style="--c:${C(cor)}"><div class="wrap"><p class="mute">${E(sub)}</p><h1>${E(t)}</h1>${extra}</div></section>`;
}

function visao() {
  const P = V.perfil;
  const fases = ['Entende o pedido', 'Rota e lugares', 'Roteiro dia a dia', 'Hospedagem e custos'];
  return head('Por que este roteiro', 'Objetivos, ritmo e premissas', '#1c1b1f', `<p style="font-size:18px;margin-top:14px">${E(P.viajantes.adultos)} adultos · ritmo ${E(P.ritmo.tipo)} · orçamento ${E(P.orcamento?.nivel || 'não informado')}</p>`) +
  `<section class="band"><div class="wrap grid2">
    <div><h2>Objetivos</h2><div class="leg" style="margin-top:16px">${P.objetivos.map(o => `<div class="t"><header><h3>${E(o.descricao)}</h3><span class="mute small">${o.peso === 3 ? 'essencial' : o.peso === 2 ? 'importante' : 'desejável'}${o.quando ? ' · ' + E(o.quando) : ''}</span></header><div class="w"><i style="width:${o.peso / 3 * 100}%"></i></div></div>`).join('')}</div></div>
    <div><h2>Ritmo</h2><ul class="plain">${P.ritmo.regras.map(r => `<li>${E(r)}</li>`).join('')}</ul>
    <h2 class="sec" style="margin-bottom:8px">O que foi assumido</h2><ul class="plain">${P.premissas.map(r => `<li>${E(r)}</li>`).join('')}</ul></div>
  </div>
  <div class="wrap sec"><h2>Como foi montado</h2><p><a class="btn" href="#agentes">Ver o histórico dos agentes</a></p><div class="steps">${fases.map((f, i) => {
    const g = V.meta.geracao.filter(x => x.fase === i);
    return `<div class="step"><small>Fase ${i}</small><h3>${f}</h3><p class="mute small">${E(g.map(x => x.agente).filter((x, j, a) => a.indexOf(x) === j).join(', '))}</p></div>`;
  }).join('')}</div></div></section>`;
}

function rota() {
  const T = V.trajeto;
  const vistos = new Set();
  const pts = V.destinos.map(d => { const l = d.nome.replace(/ \(.*\)/, ''), novo = !vistos.has(l); vistos.add(l); return {...d.coordenadas, cor: d.cor, label: novo ? l : '', title: d.nome, href: '#' + sessOfDest[d.id], r: novo ? 2 : 1.5}; });
  const airs = [...new Set(T.trechos.flatMap(t => [t.de, t.para]).filter(x => x.startsWith('aeroporto:') && aero(x.slice(10))))].map(a => ({...aero(a.slice(10)), cor: '#888888', label: aero(a.slice(10)).nome, r: 1.4}));
  const lines = T.trechos.map(t => ({a: where(t.de), b: where(t.para), cor: '#e0401f', dash: t.de.includes(':') || t.para.includes(':')})).filter(l => l.a && l.b);
  const nm = id => (where(id) || {nome: id}).nome;
  return head('O caminho', T.resumo, '#e0401f') + `<section class="band"><div class="wrap grid2">
    <div>${map({pts: [...pts, ...airs], lines, pad: .25})}</div>
    <div class="leg">${T.trechos.map(t => {
      const r = t.opcoes.find(o => o.recomendada) || t.opcoes[0];
      const outras = t.opcoes.filter(o => o !== r);
      return `<div class="t"><header><h3>${E(nm(t.de))} → ${E(nm(t.para))}</h3><span class="mute small">${wd(t.data)}, ${dm(t.data)}</span></header>
      <p><b>${E(r.servico)}</b></p><p class="mute small">${dur(r.duracao_min)} · ${money(r.custo.valor, r.custo.moeda)} por ${E(r.custo.por || 'pessoa')}${r.observacao ? ' · ' + E(r.observacao) : ''}</p>
      ${outras.length ? `<details><summary>Outras opções (${outras.length})</summary>${outras.map(o => `<p class="small">${E(o.servico)}: ${dur(o.duracao_min)}, ${money(o.custo.valor, o.custo.moeda)}${o.observacao ? '. ' + E(o.observacao) : ''}</p>`).join('')}</details>` : ''}</div>`;
    }).join('')}</div></div>
    <div class="wrap sec"><h2>Passes</h2><div class="leg">${(T.passes || []).map(p => `<div class="t"><header><h3>${E(p.nome)}</h3><span class="${p.recomendado ? 'rec' : 'mute small'}">${p.recomendado ? 'Vale a pena' : 'Não compensa'}${p.custo ? ' · ' + money(p.custo.valor, p.custo.moeda) : ''}</span></header><p class="small">${E(p.motivo)}</p></div>`).join('')}</div>
    <p class="note">Preços e horários são estimativas não verificadas; confira perto da viagem.</p></div></section>`;
}

function destino(s) {
  const d = dest[s.ref]; if (!d) return notFound();
  const ps = V.pontos.filter(p => p.destino === d.id);
  const ds = V.dias.filter(x => x.destino === d.id);
  const b = d.base;
  const st = {proposta: 'proposta', confirmada: 'confirmada pelo roteiro', ajustada: 'ajustada pelo roteiro'}[b.status];
  return head(d.nome, `${dm(d.periodo.inicio)} a ${dm(d.periodo.fim)} · ${d.noites} noites`, d.cor,
    `<p style="font-size:18px;margin-top:14px">${E(d.motivo)}</p><div class="chips">${d.clima ? `<span class="chip">${E(d.clima)}</span>` : ''}${(d.sazonal || []).map(x => `<span class="chip">${E(x)}</span>`).join('')}</div>`) +
  `<section class="band"><div class="wrap grid2">
    <div><h2>Base: ${E(b.nome)}</h2><p class="mute small">Base ${E(st)}</p><p>${E(b.motivo)}</p>${(b.alternativas || []).map(a => `<p class="small"><b>${E(a.nome)}:</b> ${E(a.quando_escolher)}</p>`).join('')}</div>
    <div><h2>Dias aqui</h2><div class="days" style="margin-top:16px">${ds.map(x => `<a class="day" href="#dia-${x.numero}" style="--c:${C(d.cor)}"><span class="mute small">Dia ${x.numero} · ${wd(x.data)}, ${dm(x.data)}</span><b>${E(x.titulo)}</b><span class="small mute">${E(x.intensidade)}${x.noite_longa ? ' · noite longa' : ''}</span></a>`).join('')}</div></div>
  </div>
  <div class="wrap sec"><h2>Lugares</h2><div class="filters" id="flt">${['todos', ...GROUPS.filter(g => ps.some(p => grp(p.categoria) === g)).map(g => g.id)].map((g, i) => `<button type="button" data-g="${g}" aria-pressed="${i === 0}">${g === 'todos' ? 'Todos' : GROUPS.find(x => x.id === g).nome}</button>`).join('')}</div>
  <div class="grid2"><div id="pmap"></div><ol class="list" id="plist"></ol></div></div>
</section>`;
}

function destPois(d, g) {
  const ps = V.pontos.filter(p => p.destino === d.id);
  const show = ps.map((p, i) => ({p, n: i + 1})).filter(x => g === 'todos' || grp(x.p.categoria).id === g);
  $('#pmap').innerHTML = map({pts: [{...d.base.coordenadas, cor: '#1c1b1f', label: 'Base', r: 1.8}, ...show.map(x => ({...x.p.coordenadas, cor: grp(x.p.categoria).cor, n: x.n, title: x.p.nome, href: '#p-' + x.p.id, r: 2.8}))], pad: .12, min: .03});
  $('#plist').innerHTML = show.map(x => poiItem(x.p, x.n)).join('');
  pintar();
}
function poiItem(p, n) {
  const g = grp(p.categoria);
  return `<li id="p-${E(p.id)}"><span class="num" style="background:${g.cor}">${n}</span><div class="poi-d"><h3>${E(p.nome)}</h3><span class="mute small">${E(CAT[p.categoria] || p.categoria)} · ${E(p.bairro || '')} · ${dur(p.duracao_min)}${p.preco != null ? ' · ' + (p.preco ? simbolo().repeat(p.preco) : 'grátis') : ''}${p.horario ? ' · ' + E(p.horario) : ''}</span><p>${E(p.por_que)}</p>${p.dica ? `<p class="small"><b>Dica:</b> ${E(p.dica)}</p>` : ''}<p class="small src"><a href="${E(gmLugar(p))}" rel="noopener">Abrir no Google Maps</a>${p.fonte?.url ? ` · <a href="${E(p.fonte.url)}" rel="noopener">Fonte</a>` : ''}</p></div></li>`;
}

function dia(n) {
  const x = V.dias.find(d => d.numero === n); if (!x) return notFound();
  const d = dest[x.destino];
  const ps = x.atividades.filter(a => a.ponto && poi[a.ponto]).map(a => poi[a.ponto]).filter((p, i, a) => a.indexOf(p) === i);
  const lines = ps.slice(1).map((p, i) => ({a: ps[i].coordenadas, b: p.coordenadas, cor: d.cor}));
  const prev = V.dias.find(y => y.numero === n - 1), next = V.dias.find(y => y.numero === n + 1);
  return head(x.titulo, `Dia ${x.numero} de ${V.dias.length} · ${fdate(x.data, {weekday: 'long', day: 'numeric', month: 'long'})} · ${d.nome}`, d.cor,
    `<div class="chips"><span class="chip">Início ${E(x.inicio)}</span><span class="chip">Dia ${E(x.intensidade)}</span><span class="chip">${x.noite_longa ? 'Noite longa' : 'Noite tranquila'}</span></div>${x.ritmo ? `<p style="margin-top:14px">${E(x.ritmo)}</p>` : ''}`) +
  `<section class="band"><div class="wrap grid2">
    <ol class="tl">${x.atividades.map(a => {
      const p = a.ponto && poi[a.ponto];
      return `<li><span class="h">${E(a.hora)}</span><div>${a.deslocamento ? `<div class="mv">${E(MEIO[a.deslocamento.meio] || a.deslocamento.meio)}, ${dur(a.deslocamento.duracao_min)}</div>` : ''}<h3>${E(a.titulo)}</h3>${a.duracao_min ? `<span class="mute small">${dur(a.duracao_min)}</span>` : ''}${p ? `<p class="small">${E(p.por_que)} <a href="#${E(sessOfDest[p.destino])}">Ver em ${E(d.nome.replace(/ \(.*\)/, ''))}</a></p>${p.dica ? `<p class="small"><b>Dica:</b> ${E(p.dica)}</p>` : ''}` : ''}${a.nota ? `<p class="small mute">${E(a.nota)}</p>` : ''}</div></li>`;
    }).join('')}</ol>
    <div>${ps.length ? map({pts: [{...d.base.coordenadas, cor: '#1c1b1f', label: 'Base', r: 1.6}, ...ps.map((p, i) => ({...p.coordenadas, cor: d.cor, n: i + 1, title: p.nome, r: 3}))], lines, pad: .15, min: .03}) + `<ol class="small" style="padding-left:1.4em">${ps.map(p => `<li>${E(p.nome)}</li>`).join('')}</ol><p class="src"><a class="btn" href="${E(gmRota(d, ps))}" rel="noopener">Rota do dia no Google Maps</a></p>` : ''}</div>
  </div>
  <div class="wrap nav2">${prev ? `<a class="btn" href="#dia-${prev.numero}">← Dia ${prev.numero}</a>` : '<span></span>'}<a class="btn" href="#calendario">Calendário</a>${next ? `<a class="btn" href="#dia-${next.numero}">Dia ${next.numero} →</a>` : '<span></span>'}</div></section>`;
}

function calendario() {
  return head('Dia a dia', 'Altura da barra = intensidade do dia · círculo = noite longa', '#233a6e') +
  `<section class="band"><div class="wrap"><div class="cal">${V.dias.map(x => `<a href="#dia-${x.numero}" style="--c:${C(dest[x.destino].cor)}" aria-label="Dia ${x.numero}: ${E(x.titulo)}"><span class="moon ${x.noite_longa ? '' : 'off'}"></span><span class="bar" style="height:${INT[x.intensidade] * 34}px"></span><b>${ymd(x.data).getUTCDate()}</b><span class="mute">${wd(x.data)}</span></a>`).join('')}</div>
  <div class="chips">${V.destinos.map(d => `<span class="chip"><span class="dot" style="background:${C(d.cor)}"></span>${E(d.nome)}</span>`).join('')}</div>
  <div class="days sec">${V.dias.map(x => `<a class="day" href="#dia-${x.numero}" style="--c:${C(dest[x.destino].cor)}"><span class="mute small">Dia ${x.numero} · ${wd(x.data)}, ${dm(x.data)} · início ${E(x.inicio)}</span><b>${E(x.titulo)}</b><span class="small mute">${E(x.intensidade)}${x.noite_longa ? ' · noite longa' : ''}</span></a>`).join('')}</div></div></section>`;
}

function hospedagem() {
  return head('Onde ficar', 'Diária por quarto, estimativa não verificada', '#6b4f3a') +
  `<section class="band"><div class="wrap stays">${V.hospedagens.map(h => {
    const d = dest[h.destino];
    return `<div class="stay" style="--c:${C(d.cor)}"><h2 style="font-size:26px">${E(d.nome)}</h2><p class="mute small">${h.check_in ? dm(h.check_in) + ' a ' + dm(h.check_out) + ' · ' : ''}${h.noites} noites · base ${E(d.base.nome)}</p>
    ${h.opcoes.map(o => `<div class="opt"><div><h3>${E(o.nome)}</h3><span class="mute small">${E(o.tipo.replace('_', ' '))} · ${E(o.faixa)}${o.bairro ? ' · ' + E(o.bairro) : ''}</span>${o.recomendada ? ' <span class="rec">Recomendada</span>' : ''}<p class="small">${E(o.motivo)}</p></div><div class="pr">${money(o.diaria.valor, o.diaria.moeda)}<div class="mute small">por noite</div></div></div>`).join('')}</div>`;
  }).join('')}</div></section>`;
}

function custos() {
  const K = V.custos, max = Math.max(1, ...K.itens.map(i => i.max));
  const NM = {transporte_entre_cidades: 'Trens e ônibus entre cidades', transporte_local: 'Transporte local', hospedagem: 'Hospedagem', alimentacao: 'Alimentação', atracoes: 'Atrações', vida_noturna: 'Vida noturna', compras: 'Compras', outros: 'Outros'};
  const its = [...K.itens].sort((a, b) => b.max - a.max);
  return head('Quanto custa', K.total.escopo, '#0d7680', `<p class="big" style="margin-top:16px">${moneyK(K.total.min, K.moeda)} a ${moneyK(K.total.max, K.moeda)}</p>`) +
  `<section class="band"><div class="wrap"><div class="rows">${its.map(i => `<div class="row"><div><b>${E(i.descricao)}</b><div class="mute small">${E(NM[i.categoria] || i.categoria)}</div></div><div class="trk"><span class="rg lo" style="left:0;width:${i.min / max * 100}%"></span><span class="rg" style="left:${i.min / max * 100}%;width:${(i.max - i.min) / max * 100}%"></span></div><div class="v">${moneyK(i.min, K.moeda)} a ${moneyK(i.max, K.moeda)}</div></div>`).join('')}</div>
  <details class="sec"><summary>Como cada valor foi calculado</summary><ul class="plain">${K.itens.map(i => `<li><b>${E(i.descricao)}:</b> ${E(i.base)}</li>`).join('')}</ul></details>
  <ul class="plain sec">${K.observacoes.map(o => `<li>${E(o)}</li>`).join('')}</ul></div></section>`;
}


const ST_NOME = {ok: 'pronto', parcial: 'parcial', erro: 'falhou', pendente: 'pendente'};
function nomeAgente(g) {
  const ref = String(g.secoes[0] || '').split(':')[1], dn = ref && dest[ref]?.nome;
  return {orquestrador: g.fase === 0 ? 'Orquestrador: entender o pedido, destinos e bases' : 'Orquestrador: montagem final', rota: 'Rota entre as bases', pontos: `Lugares em ${dn || ref}`, roteiro: `Roteiro de ${dn || ref}`, hospedagem: 'Hospedagens', custos: 'Custos', manual: 'Feito à mão'}[g.agente] || g.agente;
}
function agentesPag() {
  const G = V.meta.geracao || [];
  const fases = ['Fase 0 · entender o pedido', 'Fase 1 · rota e lugares', 'Fase 2 · roteiro', 'Fase 3 · hospedagem, custos e montagem'];
  return head('Histórico dos agentes', `Gerado em ${new Date(V.meta.gerado_em).toLocaleString('pt-BR', {dateStyle: 'short', timeStyle: 'short'})}`, '#1c1b1f',
    `<p style="margin-top:14px">“${E(V.meta.prompt_original)}”</p>`) +
  `<section class="band"><div class="wrap">${fases.map((f, i) => { const L = G.filter(g => g.fase === i); return L.length ? `<h2 class="sec" style="font-size:24px">${f}</h2><ol class="prog" style="margin-top:12px">${L.map(g => `<li class="${E(g.status)}"><span class="st"></span><div><b>${E(nomeAgente(g))}</b>${g.observacao ? `<div class="small mute">${E(g.observacao)}</div>` : ''}</div><span class="small mute">${E(ST_NOME[g.status] || g.status)}</span></li>`).join('')}</ol>` : ''; }).join('')}
  ${G.some(g => g.agente === 'manual' || /à mão/.test(g.observacao || '')) ? '<p class="note">Esta viagem é o exemplo montado à mão: o histórico simula o que cada agente faria.</p>' : ''}</div></section>`;
}

function notFound() { return `<section class="band"><div class="wrap"><h2>Página não encontrada</h2><p><a href="#">Voltar à capa</a></p></div></section>`; }


function route() {
  const h = decodeURIComponent(location.hash.slice(1));
  let html, trail = [], after;
  if (!h) html = home();
  else if (h === 'agentes') { html = agentesPag(); trail = [['visao-geral', sess['visao-geral']?.titulo || 'Por que este roteiro'], [h, 'Agentes']]; }
  else if (/^dia-\d+$/.test(h)) { const n = +h.slice(4); html = dia(n); const x = V.dias.find(d => d.numero === n); if (x) { const sid = sessOfDest[x.destino]; trail = [[sid, sess[sid].titulo], [h, `Dia ${n}`]]; } }
  else if (sess[h]) {
    const s = sess[h]; trail = [[h, s.titulo]];
    html = {visao_geral: visao, rota, calendario, hospedagem, custos}[s.tipo]?.() ?? (s.tipo === 'destino' ? destino(s) : notFound());
    if (s.tipo === 'destino' && dest[s.ref]) after = () => {
      const d = dest[s.ref]; destPois(d, 'todos');
      $('#flt').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; document.querySelectorAll('#flt button').forEach(x => x.setAttribute('aria-pressed', x === b)); destPois(d, b.dataset.g); });
    };
  } else if (h.startsWith('p-') && poi[h.slice(2)]) {
    if (document.getElementById(h)) return;
    const p = poi[h.slice(2)]; location.replace('#' + sessOfDest[p.destino]);
    return setTimeout(() => document.getElementById(h)?.scrollIntoView(), 50);
  }
  else html = notFound();
  const app = $('#app');
  app.innerHTML = html; app.style.animation = 'none'; void app.offsetWidth; app.style.animation = '';
  const crumb = $('#crumb'); crumb.querySelectorAll(':scope > :not(.home)').forEach(x => x.remove());
  for (const [id, t] of trail) { const sp = document.createElement('span'); sp.className = 'sep'; sp.textContent = '›'; const a = document.createElement('a'); a.href = '#' + id; a.textContent = t; crumb.append(sp, a); }
  const back = $('#back'), par = trail.length > 1 ? trail[trail.length - 2] : ['', 'Capa'];
  back.hidden = !h; back.href = '#' + par[0]; $('#backl').textContent = par[1].length > 22 ? 'Voltar' : par[1];
  if (after) after();
  pintar();
  window.scrollTo(0, 0);
}
setTrip(EXEMPLO);
carregarGeo('m');
window.addEventListener('hashchange', route);
route();
