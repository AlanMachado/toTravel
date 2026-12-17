/* ===== Agentes: orquestrador (fase 0) e especialistas (fases 1 a 3) =====
   Cada agente é uma chamada ao Claude (capacidade "sample" do artifact) que devolve
   só a sua seção do documento da viagem. O código normaliza, valida e, se houver erro,
   devolve os problemas ao agente para uma única nova tentativa. */
const SCHEMA = JSON.parse(document.getElementById('schema').textContent);
const PALETA = ['#E4572E', '#7A5195', '#2E86AB', '#3BB273', '#F18F01', '#C2185B', '#00897B', '#6D4C41', '#3949AB', '#7CB342'];
const CATEGORIAS = SCHEMA.$defs.categoria.enum;
const slug = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48) || 'x';
const addDias = (s, n) => { const d = ymd(s); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const entre = (a, b) => Math.round((ymd(b) - ymd(a)) / 864e5);
const isData = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(ymd(s));
const isHora = s => typeof s === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
const isCoord = c => c && typeof c.lat === 'number' && typeof c.lng === 'number' && Math.abs(c.lat) <= 90 && Math.abs(c.lng) <= 180;
const longe = (a, b, max) => Math.abs(a.lat - b.lat) > max || Math.abs(a.lng - b.lng) > max;
const unico = (id, usados) => { let x = id, i = 2; while (usados.has(x)) x = `${id}-${i++}`; usados.add(x); return x; };
const secao = nome => JSON.stringify({secao: SCHEMA.properties[nome], $defs: SCHEMA.$defs});
const INICIO_MIN = '11:00';
let WEB = false;

const papel = (nome, tarefa) => `Você é o agente "${nome}" do toTravel, um planejador de viagens feito de vários agentes. ${tarefa}
Escreva todos os textos em português do Brasil, de forma direta. Responda somente com um objeto JSON válido, sem texto antes ou depois.`;
const fonteTxt = () => WEB
  ? 'Pesquise na web para usar dados atuais (preços, horários, lugares que ainda existem). Em cada "fonte" use {"tipo":"web","verificado":true,"url":"<página consultada>"} quando confirmou na web, ou {"tipo":"modelo","verificado":false} quando não.'
  : 'Em cada "fonte" use {"tipo":"modelo","verificado":false}.';
const fonteOk = f => (f && ['web', 'modelo', 'api', 'manual'].includes(f.tipo))
  ? {tipo: f.tipo, verificado: !!f.verificado && f.tipo !== 'modelo', ...(typeof f.url === 'string' && /^https:\/\//.test(f.url) ? {url: f.url} : {})}
  : {tipo: 'modelo', verificado: false};

/* ---------- chamada com validação e uma nova tentativa ---------- */
async function perguntar(st, prompt, {web = false, tier = 'default', fix}) {
  const sample = await use('sample');
  if (!sample) throw new Error('O app não conseguiu falar com o Claude nesta visualização.');
  let erros = [], anterior = null;
  for (let t = 0; t < 2; t++) {
    const p = t === 0 ? prompt : `${prompt}\n\nSua resposta anterior foi:\n${String(anterior).slice(0, 24000)}\n\nEla tem estes problemas:\n- ${erros.join('\n- ')}\nDevolva o JSON completo, corrigido.`;
    status(st, 'rodando', t ? 'corrigindo a resposta' : web && WEB ? 'pesquisando na web' : 'pensando');
    let v;
    try {
      v = await sample.json(p, {modelTier: tier, signal: GEN.ctrl.signal, ...(web && WEB ? {webSearch: true} : {})});
    } catch (e) {
      if (GEN.ctrl.signal.aborted) throw new Error('Geração cancelada.');
      if (e && (e.code === 'rate_limited' || e.code === 'not_granted')) throw new Error(e.code === 'rate_limited' ? 'Limite de uso do Claude atingido. Tente de novo em alguns minutos.' : 'O app não tem permissão para chamar o Claude.');
      erros = ['a resposta não era um JSON válido']; anterior = e && e.text || ''; continue;
    }
    const r = fix(v);
    if (!r.erros.length) { status(st, 'ok', t ? 'corrigido na 2ª tentativa' : ''); return r.valor; }
    erros = r.erros.slice(0, 12); anterior = JSON.stringify(v);
  }
  status(st, 'erro', erros.join('; '));
  const e = new Error(erros.join('; ')); e.erros = erros; throw e;
}

/* ---------- fase 0: orquestrador ---------- */
function fixPlano(v) {
  const erros = [];
  if (!v || typeof v !== 'object') return {erros: ['resposta vazia']};
  const P = v.perfil || {}, D = Array.isArray(v.destinos) ? v.destinos : [];
  const dt = P.datas || {};
  if (!isData(dt.chegada) || !isData(dt.partida)) erros.push('perfil.datas.chegada e partida devem ser datas YYYY-MM-DD');
  else if (entre(dt.chegada, dt.partida) < 1) erros.push('a partida deve ser depois da chegada');
  if (!D.length) erros.push('nenhum destino');
  if (!Array.isArray(P.objetivos) || !P.objetivos.length) erros.push('perfil.objetivos vazio');
  if (erros.length) return {erros};
  const objIds = new Set();
  const objetivos = P.objetivos.map(o => ({id: unico(slug(o.id || o.descricao), objIds), descricao: String(o.descricao || o.id), peso: Math.min(3, Math.max(1, +o.peso || 2)),
    categorias: (o.categorias || []).filter(c => CATEGORIAS.includes(c)), ...(o.quando ? {quando: String(o.quando)} : {})}));
  const ids = new Set(); let fim = dt.chegada;
  const destinos = D.map((d, i) => {
    const per = d.periodo || {};
    if (!isData(per.inicio) || !isData(per.fim)) erros.push(`destino ${i + 1}: período inválido`);
    else {
      if (per.inicio !== fim) erros.push(`destino "${d.nome}" começa em ${per.inicio}, mas deveria começar em ${fim} (dia em que o anterior termina)`);
      if (entre(per.inicio, per.fim) < 0) erros.push(`destino "${d.nome}" termina antes de começar`);
      fim = per.fim;
    }
    if (!isCoord(d.coordenadas)) erros.push(`destino "${d.nome}": coordenadas inválidas`);
    if (!d.base || !d.base.nome || !isCoord(d.base.coordenadas)) erros.push(`destino "${d.nome}": base sem nome ou coordenadas`);
    else if (isCoord(d.coordenadas) && longe(d.base.coordenadas, d.coordenadas, 1)) erros.push(`destino "${d.nome}": base longe demais do destino`);
    return {id: unico(slug(d.id || d.nome), ids), nome: String(d.nome || 'Destino'), tipo: ['cidade', 'regiao', 'bairro'].includes(d.tipo) ? d.tipo : 'cidade',
      ...(d.pais ? {pais: String(d.pais)} : {}), coordenadas: d.coordenadas, periodo: {inicio: per.inicio, fim: per.fim},
      noites: isData(per.inicio) && isData(per.fim) ? entre(per.inicio, per.fim) : 0, motivo: String(d.motivo || ''),
      objetivos: (d.objetivos || []).map(slug).filter(x => objIds.has(x)),
      base: {nome: String(d.base?.nome || ''), coordenadas: d.base?.coordenadas, motivo: String(d.base?.motivo || ''), status: 'proposta',
        alternativas: (d.base?.alternativas || []).filter(a => a && a.nome).map(a => ({nome: String(a.nome), quando_escolher: String(a.quando_escolher || '')}))},
      ...(d.clima ? {clima: String(d.clima)} : {}), sazonal: (d.sazonal || []).map(String), cor: PALETA[i % PALETA.length], imagem_query: String(d.imagem_query || d.nome || ''),
      ...(d.postal?.titulo ? {postal: {titulo: String(d.postal.titulo), silhueta: ['torre','templo','pagode','montanha','arranha_ceu','castelo','catedral','ponte','generico'].includes(d.postal.silhueta) ? d.postal.silhueta : 'generico', ...(isCoord(d.postal.coordenadas) ? {coordenadas: d.postal.coordenadas} : {})}} : {})};
  });
  if (fim !== dt.partida) erros.push(`o último destino termina em ${fim}, mas a partida é ${dt.partida}`);
  if (erros.length) return {erros};
  const noites = entre(dt.chegada, dt.partida);
  return {erros, valor: {
    meta: {titulo: String(v.meta?.titulo || 'Nova viagem').slice(0, 60), subtitulo: String(v.meta?.subtitulo || '')},
    perfil: {datas: {chegada: dt.chegada, partida: dt.partida, dias: noites + 1, noites},
      viajantes: {adultos: Math.max(1, +P.viajantes?.adultos || 1), ...(P.viajantes?.criancas ? {criancas: +P.viajantes.criancas} : {}), ...(P.viajantes?.observacao ? {observacao: String(P.viajantes.observacao)} : {})},
      objetivos, ritmo: {tipo: ['leve', 'equilibrado', 'intenso'].includes(P.ritmo?.tipo) ? P.ritmo.tipo : 'equilibrado', regras: (P.ritmo?.regras || []).map(String)},
      ...(P.orcamento?.nivel ? {orcamento: {nivel: ['economico', 'medio', 'confortavel', 'luxo'].includes(P.orcamento.nivel) ? P.orcamento.nivel : 'medio'}} : {}),
      premissas: (P.premissas || []).map(String)},
    destinos}};
}
const promptPlano = pedido => papel('orquestrador', 'Você recebe o pedido do viajante, entende os objetivos e planeja a viagem em alto nível. Outros agentes vão detalhar rota, lugares, roteiro, hospedagem e custos a partir do que você decidir.') + `
Hoje é ${new Date().toLocaleDateString('en-CA')}.
Pedido do viajante:
"""${pedido}"""

O que fazer:
- Extraia datas (YYYY-MM-DD; se faltar o ano, use a próxima ocorrência futura), viajantes, objetivos com peso de 1 a 3 e categorias, o ritmo como regras concretas para o agente de roteiro, e o orçamento.
- Escolha os destinos (cidades ou regiões) na ordem que evita idas e voltas, distribua as noites e, para cada um, escolha a base ideal (bairro ou cidade) justificada pelos objetivos e pela logística, com alternativas. Uma cidade pode aparecer duas vezes se fizer sentido (por exemplo, voltar à cidade do aeroporto no fim).
- Para cada destino, o cartão postal em "postal": o ponto principal mais reconhecível (titulo), a silhueta que melhor o desenha e as coordenadas dele.
- Os destinos são contíguos: o primeiro começa na chegada, cada um começa no dia em que o anterior termina e o último termina na partida.
- Quando o pedido não disser algo, decida e registre em "premissas". Não faça perguntas.

Formato da resposta:
{"meta":{"titulo":"título curto da viagem","subtitulo":"uma frase"},"perfil":{...},"destinos":[{... sem o campo "cor"}]}
Schema do perfil e dos destinos:
${JSON.stringify({perfil: SCHEMA.properties.perfil, destinos: SCHEMA.properties.destinos, $defs: SCHEMA.$defs})}`;

/* ---------- fase 1: rota ---------- */
const resumoDest = T => T.destinos.map(d => ({id: d.id, nome: d.nome, periodo: d.periodo, noites: d.noites, base: d.base.nome, coordenadas: d.base.coordenadas}));
function fixRota(v, T) {
  const erros = [], tr = v?.trajeto || v;
  if (!tr || !Array.isArray(tr.trechos)) return {erros: ['falta "trechos"']};
  const ok = new Set(T.destinos.map(d => d.id)), ids = new Set();
  const trechos = tr.trechos.map((t, i) => {
    for (const k of ['de', 'para']) if (!(ok.has(t[k]) || /^aeroporto:[A-Z]{3}$/.test(t[k] || ''))) erros.push(`trecho ${i + 1}: "${k}" deve ser um id de destino ou aeroporto:IATA (recebido "${t[k]}")`);
    if (!isData(t.data)) erros.push(`trecho ${i + 1}: data inválida`);
    if (!Array.isArray(t.opcoes) || !t.opcoes.length) erros.push(`trecho ${i + 1}: sem opções`);
    const opcoes = (t.opcoes || []).map(o => ({meio: SCHEMA.properties.trajeto.properties.trechos.items.properties.opcoes.items.properties.meio.enum.includes(o.meio) ? o.meio : 'trem',
      servico: String(o.servico || ''), duracao_min: Math.max(0, Math.round(+o.duracao_min || 0)), custo: {valor: Math.max(0, +o.custo?.valor || 0), moeda: /^[A-Z]{3}$/.test(o.custo?.moeda || '') ? o.custo.moeda : 'USD', por: ['pessoa', 'grupo', 'quarto'].includes(o.custo?.por) ? o.custo.por : 'pessoa'},
      recomendada: !!o.recomendada, ...(o.observacao ? {observacao: String(o.observacao)} : {}), fonte: fonteOk(o.fonte)}));
    const r = opcoes.findIndex(o => o.recomendada); opcoes.forEach((o, j) => o.recomendada = j === (r < 0 ? 0 : r));
    return {id: unico('t-' + slug(t.id || `${t.de}-${t.para}`), ids), de: t.de, para: t.para, data: t.data, opcoes};
  });
  for (let i = 1; i < T.destinos.length; i++) {
    const a = T.destinos[i - 1], b = T.destinos[i];
    if (a.base.nome !== b.base.nome && !trechos.some(t => t.de === a.id && t.para === b.id)) erros.push(`falta o trecho de "${a.id}" para "${b.id}" em ${b.periodo.inicio}`);
  }
  const passes = (tr.passes || []).filter(p => p && p.nome).map(p => ({nome: String(p.nome), ...(p.custo ? {custo: {valor: +p.custo.valor || 0, moeda: /^[A-Z]{3}$/.test(p.custo.moeda || '') ? p.custo.moeda : 'USD', por: 'pessoa'}} : {}), recomendado: !!p.recomendado, motivo: String(p.motivo || '')}));
  const aeroportos = {};
  for (const [c, x] of Object.entries(tr.aeroportos || {})) if (/^[A-Z]{3}$/.test(c) && x && isCoord(x.coordenadas)) aeroportos[c] = {nome: String(x.nome || c), coordenadas: x.coordenadas};
  for (const t of trechos) for (const k of ['de', 'para']) if (t[k].startsWith('aeroporto:') && !aeroportos[t[k].slice(10)]) erros.push(`inclua em "aeroportos" o ${t[k].slice(10)} com nome e coordenadas`);
  return {erros, valor: {resumo: String(tr.resumo || ''), aeroportos, passes, trechos}};
}
const promptRota = T => papel('rota', 'Você monta os deslocamentos entre as bases da viagem.') + `
Datas: chegada ${T.perfil.datas.chegada}, partida ${T.perfil.datas.partida}. Viajantes: ${JSON.stringify(T.perfil.viajantes)}.
Destinos, em ordem: ${JSON.stringify(resumoDest(T))}
O que fazer:
- Um trecho do aeroporto de chegada até a primeira base (data da chegada), um entre cada par de destinos consecutivos (na data de início do seguinte) e um da última base ao aeroporto (data da partida). Escolha os aeroportos mais prováveis, use "aeroporto:<IATA>" e inclua cada um em "aeroportos" com nome e coordenadas.
- Para cada trecho, 1 a 3 opções com serviço, duração em minutos e preço atual por pessoa na moeda local; marque exatamente uma como recomendada.
- Avalie passes de transporte e diga se compensam.
- ${fonteTxt()}
Formato: o objeto "trajeto" abaixo, com "de" e "para" usando os ids dos destinos.
${secao('trajeto')}`;

/* ---------- fase 1: pontos (um agente por destino) ---------- */
function fixPontos(v, T, d, usados) {
  const erros = [], L = Array.isArray(v?.pontos) ? v.pontos : Array.isArray(v) ? v : [];
  if (L.length < 5) erros.push(`só ${L.length} lugares; traga de 10 a 18`);
  const objIds = new Set(T.perfil.objetivos.map(o => o.id)), loc = new Set(usados);
  const pontos = L.map((p, i) => {
    if (!CATEGORIAS.includes(p.categoria)) erros.push(`lugar "${p.nome}": categoria "${p.categoria}" não existe`);
    if (!isCoord(p.coordenadas)) erros.push(`lugar "${p.nome}": coordenadas inválidas`);
    else if (longe(p.coordenadas, d.base.coordenadas, 1.2)) erros.push(`lugar "${p.nome}": coordenadas longe de ${d.nome}`);
    return {id: unico(slug(p.id || p.nome), loc), destino: d.id, nome: String(p.nome || `Lugar ${i + 1}`), ...(p.nome_local ? {nome_local: String(p.nome_local)} : {}),
      categoria: p.categoria, objetivos: (p.objetivos || []).map(slug).filter(x => objIds.has(x)), bairro: String(p.bairro || ''), coordenadas: p.coordenadas,
      ...(p.horario ? {horario: String(p.horario)} : {}), duracao_min: Math.max(0, Math.round(+p.duracao_min || 60)), preco: Math.min(4, Math.max(0, Math.round(+p.preco || 0))),
      por_que: String(p.por_que || ''), ...(p.dica ? {dica: String(p.dica)} : {}), fonte: fonteOk(p.fonte)};
  });
  if (!erros.length) pontos.forEach(p => usados.add(p.id));
  return {erros, valor: pontos};
}
const promptPontos = (T, d) => papel(`pontos: ${d.nome}`, `Você escolhe os lugares de ${d.nome} que valem a visita para esta viagem.`) + `
Objetivos do viajante: ${JSON.stringify(T.perfil.objetivos)}
Destino: ${JSON.stringify({id: d.id, nome: d.nome, periodo: d.periodo, noites: d.noites, base: d.base.nome, coordenadas_da_base: d.base.coordenadas, motivo: d.motivo})}
Orçamento: ${T.perfil.orcamento?.nivel || 'não informado'}.
O que fazer:
- Liste de 10 a 18 lugares concretos (com nome próprio) em ${d.nome} e arredores, priorizando objetivos de peso alto e respeitando o "quando" de cada objetivo. Inclua restaurantes e bares específicos quando comida ou vida noturna forem objetivos.
- Coordenadas reais de cada lugar, duração sugerida da visita, faixa de preço (0 grátis a 4 muito caro), horário quando importa, por que entrou e uma dica prática.
- ${fonteTxt()}
Formato: {"pontos":[...]}, cada item no schema abaixo (o campo "destino" pode ser omitido).
${secao('pontos')}`;

/* ---------- fase 2: roteiro (um agente por destino) ---------- */
function diasDo(T, k) {
  const d = T.destinos[k], ultimo = k === T.destinos.length - 1;
  const n = entre(d.periodo.inicio, d.periodo.fim) + (ultimo ? 1 : 0);
  return Array.from({length: Math.max(n, 0)}, (_, i) => addDias(d.periodo.inicio, i));
}
function trechoDoDia(T, data, destId) {
  return (T.trajeto.trechos || []).find(t => t.data === data && (t.para === destId || t.de === destId));
}
function fixRoteiro(v, T, k, baseFixa) {
  const erros = [], d = T.destinos[k], datas = diasDo(T, k);
  const L = Array.isArray(v?.dias) ? v.dias : [];
  const pts = new Set(T.pontos.filter(p => p.destino === d.id).map(p => p.id));
  if (L.length !== datas.length) erros.push(`esperados ${datas.length} dias (${datas.join(', ')}), vieram ${L.length}`);
  const ult = T.perfil.datas.partida;
  const dias = datas.map((data, i) => {
    const x = L.find(y => y.data === data) || L[i] || {};
    if (x.data && x.data !== data) erros.push(`dia ${i + 1} deveria ser ${data}`);
    if (!isHora(x.inicio)) erros.push(`${data}: "inicio" deve ser HH:MM`);
    const atividades = (x.atividades || []).filter(a => a && isHora(a.hora)).sort((a, b) => a.hora.localeCompare(b.hora)).map(a => ({hora: a.hora, titulo: String(a.titulo || ''),
      ...(a.ponto && pts.has(a.ponto) ? {ponto: a.ponto} : {}), ...(a.duracao_min ? {duracao_min: Math.max(0, Math.round(+a.duracao_min))} : {}),
      ...(a.deslocamento && a.deslocamento.meio ? {deslocamento: {meio: SCHEMA.properties.dias.items.properties.atividades.items.properties.deslocamento.properties.meio.enum.includes(a.deslocamento.meio) ? a.deslocamento.meio : 'metro', duracao_min: Math.max(0, Math.round(+a.deslocamento.duracao_min || 0))}} : {}),
      ...(a.nota ? {nota: String(a.nota)} : {})}));
    if (!atividades.length) erros.push(`${data}: sem atividades`);
    const tr = trechoDoDia(T, data, d.id);
    return {data, numero: 0, destino: d.id, titulo: String(x.titulo || `Dia em ${d.nome}`), ...(x.resumo ? {resumo: String(x.resumo)} : {}),
      intensidade: ['leve', 'moderado', 'intenso'].includes(x.intensidade) ? x.intensidade : 'moderado', inicio: isHora(x.inicio) ? x.inicio : '09:00',
      noite_longa: !!x.noite_longa, ...(tr ? {trecho: tr.id} : {}), atividades, ...(x.ritmo ? {ritmo: String(x.ritmo)} : {})};
  });
  let seguidas = 0;
  dias.forEach((x, i) => {
    if (i > 0 && dias[i - 1].noite_longa && x.inicio < INICIO_MIN) erros.push(`${x.data}: começa ${x.inicio} depois de noite longa (mínimo ${INICIO_MIN})`);
    seguidas = x.noite_longa ? seguidas + 1 : 0;
    if (seguidas > 2) erros.push(`${x.data}: mais de duas noites longas seguidas`);
    const amanha = addDias(x.data, 1);
    if (x.noite_longa && (i === dias.length - 1 || x.data === ult || amanha === ult)) erros.push(`${x.data}: noite longa na véspera de deslocamento ou na partida`);
  });
  const b = v?.base;
  if (baseFixa) {
    if (!b || !isCoord(b.coordenadas)) erros.push(`informe as coordenadas da base "${baseFixa}"`);
    else if (longe(b.coordenadas, d.coordenadas, 1)) erros.push(`as coordenadas da base "${baseFixa}" estão longe de ${d.nome}`);
    if (erros.length) return {erros};
    return {erros, valor: {dias, base: {nome: baseFixa, coordenadas: b.coordenadas, motivo: String(b.motivo || 'Escolhida pelo viajante.'), status: 'ajustada',
      alternativas: [{nome: d.base.nome, quando_escolher: 'Base anterior, sugerida pelos agentes.'}]}}};
  }
  const base = b && b.nome && isCoord(b.coordenadas) && !longe(b.coordenadas, d.coordenadas, 1)
    ? {...d.base, nome: String(b.nome), coordenadas: b.coordenadas, motivo: String(b.motivo || d.base.motivo), status: b.nome === d.base.nome ? 'confirmada' : 'ajustada', alternativas: (b.alternativas || d.base.alternativas || []).filter(a => a && a.nome).map(a => ({nome: String(a.nome), quando_escolher: String(a.quando_escolher || '')}))}
    : {...d.base, status: 'confirmada'};
  return {erros, valor: {dias, base}};
}
const promptRoteiro = (T, k, extra = '', baseFixa = '') => {
  const d = T.destinos[k], datas = diasDo(T, k);
  const ps = T.pontos.filter(p => p.destino === d.id).map(p => ({id: p.id, nome: p.nome, categoria: p.categoria, bairro: p.bairro, coordenadas: p.coordenadas, duracao_min: p.duracao_min, horario: p.horario}));
  const chegando = trechoDoDia(T, datas[0], d.id), ult = k === T.destinos.length - 1;
  const rec = t => t && {de: t.de, para: t.para, ...t.opcoes.find(o => o.recomendada)};
  return papel(`roteiro: ${d.nome}`, `Você organiza os dias em ${d.nome}, hora a hora, e confirma ou ajusta a base.`) + `
Objetivos: ${JSON.stringify(T.perfil.objetivos)}
Ritmo pedido: ${JSON.stringify(T.perfil.ritmo)}
${baseFixa ? `Base escolhida pelo viajante (use exatamente esta, informe as coordenadas dela e explique no "motivo" como o roteiro se organiza a partir dela): ${baseFixa}` : `Base proposta: ${JSON.stringify(d.base)}`}
${extra ? `Pedido do viajante para estes dias (prioridade alta, desde que respeite as regras): ${extra}` : ''}
Dias que você planeja (exatamente estes): ${datas.map(x => `${x} (${wd(x)})`).join(', ')}
${chegando ? `No primeiro dia há deslocamento: ${JSON.stringify(rec(chegando))}` : ''}
${ult ? `O último dia (${T.perfil.datas.partida}) é a partida: ${JSON.stringify(rec(trechoDoDia(T, T.perfil.datas.partida, d.id)) || 'ir ao aeroporto')}` : `Depois do último dia, a viagem segue para ${T.destinos[k + 1].nome}.`}
Lugares disponíveis (use os ids em "ponto"): ${JSON.stringify(ps)}
Regras obrigatórias:
- Depois de um dia com "noite_longa": true, o dia seguinte começa às ${INICIO_MIN} ou mais tarde.
- No máximo duas noites longas seguidas.
- Nenhuma noite longa no último dia deste destino nem na véspera da partida.
- Agrupe lugares próximos no mesmo dia, respeite horários de funcionamento e inclua deslocamentos realistas entre atividades.
- Se os lugares mostrarem uma base melhor que a proposta, ajuste a base e explique no "motivo".
Formato: {"base":{nome, coordenadas, motivo, alternativas},"dias":[{data, titulo, resumo, intensidade, inicio, noite_longa, atividades, ritmo}]}
Schema de cada dia:
${JSON.stringify({dia: SCHEMA.properties.dias.items, $defs: SCHEMA.$defs})}`;
};

/* ---------- fase 3: hospedagem e custos ---------- */
function fixHosp(v, T, alvo = T.destinos) {
  const erros = [], L = Array.isArray(v?.hospedagens) ? v.hospedagens : [];
  const hospedagens = alvo.map(d => {
    const h = L.find(x => x.destino === d.id);
    if (!h || !Array.isArray(h.opcoes) || !h.opcoes.length) { erros.push(`faltam opções para "${d.id}"`); return null; }
    const opcoes = h.opcoes.map(o => ({nome: String(o.nome || ''), tipo: ['hotel', 'ryokan', 'business_hotel', 'hostel', 'apartamento', 'capsula'].includes(o.tipo) ? o.tipo : 'hotel',
      faixa: ['economico', 'medio', 'confortavel', 'luxo'].includes(o.faixa) ? o.faixa : 'medio', ...(o.bairro ? {bairro: String(o.bairro)} : {}), ...(isCoord(o.coordenadas) ? {coordenadas: o.coordenadas} : {}),
      diaria: {valor: Math.max(0, +o.diaria?.valor || 0), moeda: /^[A-Z]{3}$/.test(o.diaria?.moeda || '') ? o.diaria.moeda : 'USD', por: 'quarto'}, motivo: String(o.motivo || ''), recomendada: !!o.recomendada, fonte: fonteOk(o.fonte)}));
    const r = opcoes.findIndex(o => o.recomendada); opcoes.forEach((o, j) => o.recomendada = j === (r < 0 ? 0 : r));
    return {destino: d.id, check_in: d.periodo.inicio, check_out: d.periodo.fim, noites: d.noites, opcoes};
  });
  return {erros, valor: hospedagens.filter(Boolean)};
}
const promptHosp = (T, alvo = T.destinos) => papel('hospedagem', 'Você sugere onde ficar em cada base, perto de onde os dias acontecem.') + `
Viajantes: ${JSON.stringify(T.perfil.viajantes)}. Orçamento: ${T.perfil.orcamento?.nivel || 'não informado'}.
Destinos, bases e lugares mais visitados:
${JSON.stringify(alvo.map(d => ({id: d.id, nome: d.nome, check_in: d.periodo.inicio, check_out: d.periodo.fim, noites: d.noites, base: d.base, noites_longas: T.dias.filter(x => x.destino === d.id && x.noite_longa).length,
    lugares: [...new Set(T.dias.filter(x => x.destino === d.id).flatMap(x => x.atividades.map(a => a.ponto)).filter(Boolean))].slice(0, 8).map(id => T.pontos.find(p => p.id === id)?.nome)})))}
O que fazer: 2 ou 3 hospedagens reais por destino, na base ou perto dela, com diária atual por quarto na moeda local, faixa, motivo ligado ao roteiro (perto das noites longas, da estação de saída etc.) e exatamente uma recomendada.
- ${fonteTxt()}
Formato: {"hospedagens":[{"destino":"<id>","opcoes":[...]}]}
${secao('hospedagens')}`;

function fixCustos(v, T) {
  const erros = [], itens = (v?.itens || []).map(i => {
    let a = Math.max(0, +i.min || 0), b = Math.max(0, +i.max || 0); if (a > b) [a, b] = [b, a];
    return {categoria: SCHEMA.properties.custos.properties.itens.items.properties.categoria.enum.includes(i.categoria) ? i.categoria : 'outros', descricao: String(i.descricao || ''),
      ...(i.destino && T.destinos.some(d => d.id === i.destino) ? {destino: i.destino} : {}), min: Math.round(a), max: Math.round(b), base: String(i.base || '')};
  });
  if (itens.length < 3) erros.push('traga pelo menos 3 itens de custo');
  if (!/^[A-Z]{3}$/.test(v?.moeda || '')) erros.push('moeda deve ser um código ISO de 3 letras');
  const cambio = v?.cambio && /^[A-Z]{3}$/.test(v.cambio.para || '') && +v.cambio.taxa > 0 ? {para: v.cambio.para, taxa: +v.cambio.taxa, referencia: String(v.cambio.referencia || '')} : undefined;
  return {erros, valor: {moeda: v?.moeda, ...(cambio ? {cambio} : {}), itens,
    total: {min: itens.reduce((s, i) => s + i.min, 0), max: itens.reduce((s, i) => s + i.max, 0), escopo: String(v?.total?.escopo || `Para ${T.perfil.viajantes.adultos} pessoa(s), sem voos internacionais e compras.`)},
    observacoes: (v?.observacoes || []).map(String)}};
}
const promptCustos = T => papel('custos', 'Você estima quanto a viagem vai custar, em faixas.') + `
Viajantes: ${JSON.stringify(T.perfil.viajantes)}. Dias: ${T.perfil.datas.dias}. Noites longas: ${T.dias.filter(x => x.noite_longa).length}. Orçamento: ${T.perfil.orcamento?.nivel || 'não informado'}.
Trechos (opção recomendada): ${JSON.stringify(T.trajeto.trechos.map(t => ({de: t.de, para: t.para, ...(({servico, custo}) => ({servico, custo}))(t.opcoes.find(o => o.recomendada))})))}
Hospedagens (noites e diárias das opções): ${JSON.stringify(T.hospedagens.map(h => ({destino: h.destino, noites: h.noites, diarias: h.opcoes.map(o => o.diaria.valor), moeda: h.opcoes[0]?.diaria.moeda})))}
Atrações pagas no roteiro: ${JSON.stringify(T.pontos.filter(p => p.preco > 0 && T.dias.some(x => x.atividades.some(a => a.ponto === p.id))).map(p => ({nome: p.nome, preco: p.preco})).slice(0, 40))}
O que fazer: estime em moeda local (a mesma das hospedagens) itens por categoria com mínimo e máximo para o grupo todo, explicando a base de cálculo. Use os números acima para transporte e hospedagem. Não estime compras. Se fizer sentido, informe o câmbio aproximado para BRL em "cambio".
Formato: o objeto "custos" abaixo (o total é calculado pelo app).
${secao('custos')}`;

/* ---------- montagem final ---------- */
function sessoesDe(T) {
  return [{id: 'visao-geral', titulo: 'Por que este roteiro', subtitulo: 'Objetivos, ritmo e premissas', tipo: 'visao_geral'},
    {id: 'rota', titulo: 'O caminho', subtitulo: `${T.destinos.length} bases`, tipo: 'rota'},
    ...T.destinos.map(d => ({id: 's-' + d.id, titulo: d.nome, subtitulo: `${dm(d.periodo.inicio)} a ${dm(d.periodo.fim)} · ${d.base.nome}`, tipo: 'destino', ref: d.id})),
    {id: 'calendario', titulo: 'Dia a dia', subtitulo: `${T.perfil.datas.dias} dias e o ritmo das noites`, tipo: 'calendario'},
    {id: 'hospedagem', titulo: 'Onde ficar', tipo: 'hospedagem'},
    {id: 'custos', titulo: 'Quanto custa', subtitulo: 'Estimativa em faixas', tipo: 'custos'}];
}
function vazio(plano, pedido) {
  return {meta: {id: 'v-' + Date.now().toString(36), titulo: plano.meta.titulo, subtitulo: plano.meta.subtitulo, versao_schema: '0.1.0', idioma: 'pt-BR', prompt_original: pedido, gerado_em: new Date().toISOString(), geracao: []},
    perfil: plano.perfil, destinos: plano.destinos, trajeto: {resumo: '', passes: [], trechos: []}, pontos: [], dias: [], hospedagens: [], custos: null, sessoes: sessoesDe(plano)};
}

/* ---------- estado da geração ---------- */
const GEN = {rodando: false, passos: [], trip: null, erro: '', ctrl: new AbortController(), pedido: '', prontas: new Set()};
function passo(id, nome, fase) { GEN.passos.push({id, nome, fase, status: 'pendente', nota: ''}); }
function status(id, s, nota = '') {
  const p = GEN.passos.find(x => x.id === id); if (!p) return;
  if (s === 'rodando' && !p.t0) p.t0 = Date.now();
  if (s !== 'rodando' && s !== 'pendente') p.t1 = Date.now();
  p.status = s; p.nota = nota; desenharProgresso();
}
async function emLotes(tarefas, n = 3) {
  const fila = [...tarefas], ativos = [];
  const roda = async () => { while (fila.length) await fila.shift()(); };
  for (let i = 0; i < n; i++) ativos.push(roda());
  await Promise.all(ativos);
}
const seg = ms => ms >= 60000 ? `${Math.floor(ms / 60000)} min ${Math.round(ms % 60000 / 1000)} s` : `${Math.round(ms / 1000)} s`;
function registrar(T, agente, fase, secoes, st, obs) {
  const pid = {orquestrador: fase === 0 ? 'plano' : '', rota: 'rota', hospedagem: 'hosp', custos: 'custos'}[agente] ?? `${agente}-${String(secoes[0]).split(':')[1]}`;
  const p = GEN.passos.find(x => x.id === pid);
  const partes = [obs, p && p.nota && p.nota !== obs ? p.nota : '', p && p.t0 ? 'levou ' + seg((p.t1 || Date.now()) - p.t0) : ''].filter(Boolean);
  if (agente === 'orquestrador' && fase === 3 && GEN.t0) partes.push('geração completa em ' + seg(Date.now() - GEN.t0));
  T.meta.geracao.push({agente, fase, secoes, status: st, ...(partes.length ? {observacao: partes.join(' · ').slice(0, 400)} : {})});
}

async function gerar(pedido) {
  Object.assign(GEN, {rodando: true, passos: [], trip: null, erro: '', ctrl: new AbortController(), pedido, prontas: new Set(), t0: Date.now(), ajuste: null});
  const sample = await use('sample');
  WEB = !!(sample && (await sample.limits?.())?.webSearch);
  passo('plano', 'Orquestrador: entender o pedido e escolher destinos e bases', 0);
  desenharProgresso();
  try {
    const plano = await perguntar('plano', promptPlano(pedido), {tier: 'complex', fix: fixPlano});
    const T = GEN.trip = vazio(plano, pedido);
    registrar(T, 'orquestrador', 0, ['perfil', 'destinos'], 'ok');
    GEN.prontas.add('visao-geral');
    passo('rota', 'Rota entre as bases', 1);
    T.destinos.forEach(d => passo('pontos-' + d.id, `Lugares em ${d.nome}`, 1));
    T.destinos.forEach(d => passo('roteiro-' + d.id, `Roteiro de ${d.nome}`, 2));
    passo('hosp', 'Hospedagens', 3); passo('custos', 'Custos', 3);
    desenharProgresso();

    const usados = new Set();
    const pontosPor = {};
    await emLotes([
      async () => {
        try { T.trajeto = await perguntar('rota', promptRota(T), {web: true, fix: v => fixRota(v, T)}); registrar(T, 'rota', 1, ['trajeto'], 'ok'); GEN.prontas.add('rota'); }
        catch (e) { if (GEN.ctrl.signal.aborted) throw e; status('rota', 'erro', e.message); registrar(T, 'rota', 1, ['trajeto'], 'erro', e.message); }
      },
      ...T.destinos.map(d => async () => {
        try { pontosPor[d.id] = await perguntar('pontos-' + d.id, promptPontos(T, d), {web: true, fix: v => fixPontos(v, T, d, usados)}); registrar(T, 'pontos', 1, ['pontos:' + d.id], 'ok'); }
        catch (e) { if (GEN.ctrl.signal.aborted) throw e; pontosPor[d.id] = []; status('pontos-' + d.id, 'erro', e.message); registrar(T, 'pontos', 1, ['pontos:' + d.id], 'erro', e.message); }
      })]);
    T.pontos = T.destinos.flatMap(d => pontosPor[d.id] || []);
    desenharProgresso();

    const diasPor = {};
    await emLotes(T.destinos.map((d, k) => async () => {
      try {
        const r = await perguntar('roteiro-' + d.id, promptRoteiro(T, k), {fix: v => fixRoteiro(v, T, k)});
        diasPor[d.id] = r.dias; d.base = r.base; T.sessoes = sessoesDe(T); registrar(T, 'roteiro', 2, ['dias:' + d.id, 'destinos.base'], 'ok');
      } catch (e) {
        if (GEN.ctrl.signal.aborted) throw e;
        diasPor[d.id] = diasDo(T, k).map(data => ({data, numero: 0, destino: d.id, titulo: 'Dia livre', intensidade: 'leve', inicio: '10:00', noite_longa: false, atividades: [{hora: '10:00', titulo: 'Dia livre (o agente de roteiro não conseguiu planejar)'}]}));
        status('roteiro-' + d.id, 'parcial', e.message); registrar(T, 'roteiro', 2, ['dias:' + d.id], 'parcial', e.message);
      }
      T.dias = T.destinos.flatMap(x => diasPor[x.id] || []).map(x => ({...x, numero: entre(T.perfil.datas.chegada, x.data) + 1}));
      GEN.prontas.add('s-' + d.id); desenharProgresso();
    }));
    T.sessoes = sessoesDe(T);
    GEN.prontas.add('calendario');

    try { T.hospedagens = await perguntar('hosp', promptHosp(T), {web: true, fix: v => fixHosp(v, T)}); registrar(T, 'hospedagem', 3, ['hospedagens'], 'ok'); GEN.prontas.add('hospedagem'); }
    catch (e) { if (GEN.ctrl.signal.aborted) throw e; status('hosp', 'erro', e.message); registrar(T, 'hospedagem', 3, ['hospedagens'], 'erro', e.message); }
    try { T.custos = await perguntar('custos', promptCustos(T), {fix: v => fixCustos(v, T)}); registrar(T, 'custos', 3, ['custos'], 'ok'); GEN.prontas.add('custos'); }
    catch (e) { if (GEN.ctrl.signal.aborted) throw e; status('custos', 'erro', e.message); registrar(T, 'custos', 3, ['custos'], 'erro', e.message); }
    if (!T.custos) T.custos = {moeda: 'USD', itens: [], total: {min: 0, max: 0, escopo: 'Não estimado.'}, observacoes: ['O agente de custos não conseguiu estimar.']};
    registrar(T, 'orquestrador', 3, ['sessoes'], 'ok', 'Montagem final.');
    T.meta.gerado_em = new Date().toISOString();
    GEN.rodando = false;
    await salvarViagem(T);
    return T;
  } catch (e) {
    GEN.rodando = false; GEN.erro = e.message || String(e);
    GEN.passos.filter(p => p.status === 'rodando' || p.status === 'pendente').forEach(p => p.status = 'pendente');
    desenharProgresso();
    return null;
  }
}

/* ---------- regeração parcial ---------- */
function religarTrechos(T) {
  for (const x of T.dias) { const t = trechoDoDia(T, x.data, x.destino); if (t) x.trecho = t.id; else delete x.trecho; }
}
function fixTroca(v, T, k) {
  const d0 = T.destinos[k], d = v?.destino || v, erros = [];
  if (!d || !d.nome) return {erros: ['falta o destino']};
  if (!isCoord(d.coordenadas)) erros.push('coordenadas do destino inválidas');
  if (!d.base || !d.base.nome || !isCoord(d.base.coordenadas)) erros.push('base sem nome ou coordenadas');
  else if (isCoord(d.coordenadas) && longe(d.base.coordenadas, d.coordenadas, 1)) erros.push('base longe demais do destino');
  if (erros.length) return {erros};
  const ids = new Set(T.destinos.filter((_, i) => i !== k).map(x => x.id));
  const objIds = new Set(T.perfil.objetivos.map(o => o.id));
  return {erros, valor: {id: unico(slug(d.nome), ids), nome: String(d.nome), tipo: ['cidade', 'regiao', 'bairro'].includes(d.tipo) ? d.tipo : 'cidade', ...(d.pais ? {pais: String(d.pais)} : {}),
    coordenadas: d.coordenadas, periodo: {...d0.periodo}, noites: d0.noites, motivo: String(d.motivo || ''), objetivos: (d.objetivos || []).map(slug).filter(x => objIds.has(x)),
    base: {nome: String(d.base.nome), coordenadas: d.base.coordenadas, motivo: String(d.base.motivo || ''), status: 'proposta', alternativas: (d.base.alternativas || []).filter(x => x && x.nome).map(x => ({nome: String(x.nome), quando_escolher: String(x.quando_escolher || '')}))},
    ...(d.clima ? {clima: String(d.clima)} : {}), sazonal: (d.sazonal || []).map(String), cor: d0.cor, imagem_query: String(d.nome)}};
}
const promptTroca = (T, k, pedido) => papel('orquestrador', 'O viajante quer trocar um destino da viagem já planejada. Você define o novo destino, no mesmo período.') + `
Objetivos: ${JSON.stringify(T.perfil.objetivos)}
Viagem atual, em ordem: ${JSON.stringify(resumoDest(T))}
Destino que sai: ${T.destinos[k].nome} (${T.destinos[k].periodo.inicio} a ${T.destinos[k].periodo.fim}, ${T.destinos[k].noites} noites).
Pedido do viajante: "${pedido}"
Escolha o novo destino conforme o pedido, com base ideal justificada pelos objetivos e pela logística entre o destino anterior e o seguinte.
Formato: {"destino": {...}} com nome, tipo, pais, coordenadas, motivo, objetivos, base {nome, coordenadas, motivo, alternativas}, clima, sazonal. O período é mantido pelo app.
Schema: ${JSON.stringify({destino: SCHEMA.properties.destinos.items, $defs: SCHEMA.$defs})}`;

/* tipo: 'base' | 'cidade' | 'dias'. Roda só os agentes afetados numa cópia da viagem; se algo falhar, a original fica intacta. */
async function ajustar(tipo, destId, texto) {
  const original = V, T = JSON.parse(JSON.stringify(V));
  const k = T.destinos.findIndex(d => d.id === destId);
  if (k < 0 || !texto.trim()) return null;
  const nome0 = T.destinos[k].nome;
  const rotulo = {base: `Trocar a base de ${nome0} para "${texto}"`, cidade: `Trocar ${nome0}: "${texto}"`, dias: `Refazer os dias em ${nome0}: "${texto}"`}[tipo];
  Object.assign(GEN, {rodando: true, passos: [], trip: T, erro: '', ctrl: new AbortController(), pedido: rotulo, prontas: new Set(T.sessoes.map(s => s.id)), t0: Date.now(), ajuste: [tipo, destId, texto]});
  const sample = await use('sample');
  WEB = !!(sample && (await sample.limits?.())?.webSearch);
  const nota = `Ajuste: ${rotulo}`;
  const did = () => T.destinos[k].id;
  try {
    if (tipo === 'cidade') { passo('plano', `Orquestrador: escolher o destino no lugar de ${nome0}`, 0); passo('rota', 'Rota entre as bases', 1); passo('pontos-novo', 'Lugares no novo destino', 1); }
    passo('roteiro-aj', tipo === 'dias' ? `Roteiro de ${nome0}` : 'Roteiro do destino ajustado', 2);
    if (tipo !== 'dias') passo('hosp', 'Hospedagens do destino ajustado', 3);
    passo('custos', 'Custos', 3);
    ['s-' + destId, 'calendario', 'custos', ...(tipo !== 'dias' ? ['hospedagem'] : []), ...(tipo === 'cidade' ? ['rota'] : [])].forEach(x => GEN.prontas.delete(x));
    desenharProgresso();
    const reg = (agente, fase, secoes, pid) => { const p = GEN.passos.find(x => x.id === pid); T.meta.geracao.push({agente, fase, secoes, status: 'ok', observacao: [nota, p?.nota, p?.t0 ? 'levou ' + seg((p.t1 || Date.now()) - p.t0) : ''].filter(Boolean).join(' · ').slice(0, 400)}); };

    if (tipo === 'cidade') {
      const novo = await perguntar('plano', promptTroca(T, k, texto), {tier: 'complex', fix: v => fixTroca(v, T, k)});
      T.pontos = T.pontos.filter(p => p.destino !== destId);
      T.dias = T.dias.filter(x => x.destino !== destId);
      T.hospedagens = T.hospedagens.filter(h => h.destino !== destId);
      T.destinos[k] = novo; T.sessoes = sessoesDe(T); reg('orquestrador', 0, ['destinos:' + novo.id], 'plano');
      const [tr, ps] = await Promise.all([
        perguntar('rota', promptRota(T), {web: true, fix: v => fixRota(v, T)}),
        perguntar('pontos-novo', promptPontos(T, novo), {web: true, fix: v => fixPontos(v, T, novo, new Set(T.pontos.map(p => p.id)))})]);
      T.trajeto = tr; T.pontos = [...T.pontos, ...ps]; religarTrechos(T);
      reg('rota', 1, ['trajeto'], 'rota'); reg('pontos', 1, ['pontos:' + novo.id], 'pontos-novo'); GEN.prontas.add('rota');
    }
    const r = await perguntar('roteiro-aj', promptRoteiro(T, k, tipo === 'dias' ? texto : '', tipo === 'base' ? texto : ''), {fix: v => fixRoteiro(v, T, k, tipo === 'base' ? texto : '')});
    T.destinos[k].base = r.base;
    T.dias = [...T.dias.filter(x => x.destino !== did()), ...r.dias].sort((a, b) => a.data.localeCompare(b.data)).map(x => ({...x, numero: entre(T.perfil.datas.chegada, x.data) + 1}));
    T.sessoes = sessoesDe(T); reg('roteiro', 2, ['dias:' + did(), 'destinos.base'], 'roteiro-aj');
    GEN.prontas.add('s-' + did()); GEN.prontas.add('calendario'); desenharProgresso();
    if (tipo !== 'dias') {
      const hs = await perguntar('hosp', promptHosp(T, [T.destinos[k]]), {web: true, fix: v => fixHosp(v, T, [T.destinos[k]])});
      T.hospedagens = T.destinos.map(d => d.id === did() ? hs[0] : T.hospedagens.find(h => h.destino === d.id)).filter(Boolean);
      reg('hospedagem', 3, ['hospedagens:' + did()], 'hosp'); GEN.prontas.add('hospedagem');
    }
    T.custos = await perguntar('custos', promptCustos(T), {fix: v => fixCustos(v, T)}); reg('custos', 3, ['custos'], 'custos');
    GEN.prontas.add('custos');
    if (T.meta.id === EXEMPLO.meta.id) { T.meta.id = 'v-' + Date.now().toString(36); T.meta.titulo = (T.meta.titulo + ' (ajustada)').slice(0, 60); }
    T.meta.gerado_em = new Date().toISOString();
    GEN.rodando = false;
    await salvarViagem(T);
    return T;
  } catch (e) {
    const f = GEN.passos.find(x => x.status === 'erro'); GEN.rodando = false; GEN.erro = (f ? `${f.nome} falhou: ` : '') + (e.message || String(e)) + '. A viagem original não foi alterada.'; GEN.trip = null;
    if (V === T) setTrip(original);
    desenharProgresso();
    return null;
  }
}
