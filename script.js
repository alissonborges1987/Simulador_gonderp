const TARGET_EMAIL = 'erpgond@gmail.com';

const MODULES = [
  { id: 'financeiro', name: 'Financeiro & Contas', price: 79 },
  { id: 'open_finance', name: 'Open Finance & Conciliação', price: 69 },
  { id: 'faturamento', name: 'NF-e / NFS-e / NFC-e', price: 89 },
  { id: 'estoque', name: 'Estoque & Multi-WMS', price: 99 },
  { id: 'compras', name: 'Compras & Fornecedores', price: 59 },
  { id: 'vendas', name: 'CRM & Vendas', price: 69 },
  { id: 'contabil', name: 'Contábil & Fiscal', price: 99 },
  { id: 'pcp', name: 'PCP & Ordem de Produção', price: 149 },
  { id: 'mrp', name: 'MRP & Custos Industriais', price: 129 },
  { id: 'projetos', name: 'Projetos & Horas', price: 79 },
  { id: 'contratos', name: 'Contratos & Recorrência', price: 69 },
  { id: 'pdv', name: 'PDV & Frente de Caixa', price: 89 },
  { id: 'ecommerce', name: 'Hub E-commerce', price: 99 },
  { id: 'rh', name: 'RH & Ponto', price: 79 },
  { id: 'bi_ia', name: 'Copiloto IA & BI', price: 119 },
  { id: 'api_webhooks', name: 'API, Webhooks & Add-ons', price: 89 },
  { id: 'auditoria', name: 'Auditoria & Governança', price: 109 }
];

const state = {
  selectedModules: new Set(['financeiro', 'open_finance', 'faturamento', 'estoque', 'bi_ia']),
  macro: { cdiAnual: 11.5, usdBrl: 5.6 },
  lastCnpjData: null,
  lastCalc: { gond: 0, legado: 0, economia: 0, plano: 'Growth', banco: 'PostgreSQL Compartilhado' },
  lastOpenFinance: { horasSalvas: 0, ganhoOp: 0, rendimento: 0 }
};

const brl = (v) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });

// Tabs
document.querySelectorAll('.tab-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
    document.querySelectorAll('.panel').forEach((p) => p.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(`panel-${btn.dataset.tab}`).classList.add('active');
  });
});

// Modules
const modulesContainer = document.getElementById('modulesList');
function renderModules() {
  modulesContainer.innerHTML = '';
  MODULES.forEach((m) => {
    const label = document.createElement('label');
    label.className = 'module-item';
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = state.selectedModules.has(m.id);
    cb.addEventListener('change', () => {
      if (cb.checked) state.selectedModules.add(m.id);
      else state.selectedModules.delete(m.id);
      calcCosts();
    });
    label.appendChild(cb);
    label.appendChild(document.createTextNode(m.name));
    modulesContainer.appendChild(label);
  });
}

function syncLeadSummary() {
  const cnpj = document.getElementById('cnpjInput').value.trim() || 'Não informado';
  const porte = document.getElementById('porteSelect').selectedOptions[0].text;
  const seg = document.getElementById('segmentoSelect').selectedOptions[0].text;
  const modNames = MODULES.filter((m) => state.selectedModules.has(m.id)).map((m) => m.name).join(', ') || 'Nenhum';

  const resumo = [
    `CNPJ: ${cnpj}`,
    `Empresa: ${document.getElementById('empresaNome').textContent}`,
    `Porte: ${porte}`,
    `Segmento: ${seg}`,
    `Plano Sugerido: ${state.lastCalc.plano} (${state.lastCalc.banco})`,
    `Estimativa Gond ERP: ${state.lastCalc.gond === 0 ? 'Free (pré-Beta)' : brl(state.lastCalc.gond)} / mês`,
    `Média Legados: ${brl(state.lastCalc.legado)} / mês | Economia est.: ${brl(state.lastCalc.economia)} / mês`,
    `Módulos (${state.selectedModules.size}): ${modNames}`,
    `Open Finance + IA: ${state.lastOpenFinance.horasSalvas}h/mês salvas | Ganho est. ${brl(state.lastOpenFinance.ganhoOp)}`
  ].join(' | ');

  document.getElementById('hiddenResumo').value = resumo;
  document.getElementById('hiddenCnpj').value = cnpj;
  document.getElementById('hiddenPlano').value = state.lastCalc.plano;
  document.getElementById('resumoQtdModulos').textContent = `${state.selectedModules.size} módulos`;
  document.getElementById('resumoEconomia').textContent = `${brl(state.lastCalc.economia)}/mês`;
}

function calcCosts() {
  const porte = document.getElementById('porteSelect').value;
  const multUsuario = { mei: 1, pequena: 1.35, media: 2.4, enterprise: 4.5 }[porte] || 1.35;
  const modsSum = MODULES.filter((m) => state.selectedModules.has(m.id)).reduce((acc, m) => acc + m.price, 0);
  const isEnterprise = porte === 'enterprise' || state.selectedModules.size >= 13;
  const dbExtra = isEnterprise ? 690 : 0;

  const gond = state.selectedModules.size === 0 && porte === 'mei' ? 0 : Math.round(modsSum * 0.65 * multUsuario + dbExtra);
  const legado = Math.round((modsSum * 1.45 + 320) * multUsuario);
  const economia = Math.max(0, legado - gond);
  const banco = isEnterprise ? 'PostgreSQL Dedicado' : 'PostgreSQL Compartilhado';
  const plano = gond === 0 ? 'Free' : isEnterprise ? 'Enterprise' : porte === 'media' ? 'Scale / Pro' : 'Growth';

  state.lastCalc = { gond, legado, economia, plano, banco };

  document.getElementById('gondPreco').textContent = gond === 0 ? 'Free (pré-Beta)' : brl(gond);
  document.getElementById('legadoPreco').textContent = brl(legado);
  document.getElementById('economiaMensal').textContent = brl(economia);
  document.getElementById('bancoCusto').textContent = banco;
  document.getElementById('notaArquitetura').textContent = isEnterprise
    ? 'Recomendação: isolamento em banco dedicado (Enterprise) para alta concorrência e governança.'
    : 'Recomendação: PostgreSQL compartilhado com isolamento por tenant até escalar para o Enterprise.';
  document.getElementById('planoRecomendado').textContent = `Plano pré-Beta sugerido: ${plano}`;
  document.getElementById('empresaBanco').textContent = banco;

  syncLeadSummary();
}

function calcOpenFinance() {
  const fat = Number(document.getElementById('faturamentoInput').value) || 0;
  const contas = Number(document.getElementById('contasInput').value) || 0;
  const horas = Number(document.getElementById('horasInput').value) || 0;

  const horasSalvas = Math.round(horas * 0.68);
  const ganhoOp = Math.round(horasSalvas * 85 + contas * 1.4);
  const taxaMensal = (state.macro.cdiAnual / 100) / 12;
  const rendimento = Math.round(fat * 0.15 * taxaMensal);

  state.lastOpenFinance = { horasSalvas, ganhoOp, rendimento };

  document.getElementById('horasSalvas').textContent = `${horasSalvas}h`;
  document.getElementById('ganhoOperacional').textContent = brl(ganhoOp);
  document.getElementById('rendimentoCaixa').textContent = brl(rendimento);
  document.getElementById('taxaRef').textContent = `CDI ~${state.macro.cdiAnual.toFixed(1)}% a.a. · USD R$ ${state.macro.usdBrl.toFixed(2)}`;

  syncLeadSummary();
}

async function consultarCnpj() {
  const raw = document.getElementById('cnpjInput').value.replace(/\D/g, '');
  const statusEl = document.getElementById('apiStatus');
  if (raw.length !== 14) {
    statusEl.textContent = 'Informe um CNPJ válido com 14 dígitos.';
    return;
  }
  statusEl.textContent = 'Consultando API pública...';
  try {
    const res = await fetch(`https://brasilapi.com.br/api/cnpj/v1/${raw}`);
    if (!res.ok) throw new Error('Falha na consulta');
    const data = await res.json();
    state.lastCnpjData = data;
    document.getElementById('empresaNome').textContent = data.nome_fantasia || data.razao_social || 'Empresa';
    document.getElementById('empresaSituacao').textContent = `${data.descricao_situacao_cadastral || 'Ativa'} · ${data.uf || ''}`;
    document.getElementById('empresaCnae').textContent = data.cnae_fiscal_descricao || data.cnae_fiscal || '—';

    const cnaeTxt = (data.cnae_fiscal_descricao || '').toLowerCase();
    const segSelect = document.getElementById('segmentoSelect');
    if (cnaeTxt.includes('fabric') || cnaeTxt.includes('indústr') || cnaeTxt.includes('indust')) segSelect.value = 'industria';
    else if (cnaeTxt.includes('comérc') || cnaeTxt.includes('varej')) segSelect.value = 'varejo';
    else segSelect.value = 'servicos';

    applySegmentModules();
    statusEl.textContent = 'Dados carregados via BrasilAPI (cache local ativo).';
    localStorage.setItem('gond_last_cnpj', JSON.stringify({ raw, data }));
  } catch (err) {
    statusEl.textContent = 'API pública indisponível ou bloqueada por CORS; ajuste porte e segmento manualmente.';
  }
}

function applySegmentModules() {
  const seg = document.getElementById('segmentoSelect').value;
  const base = ['financeiro', 'open_finance', 'bi_ia'];
  if (seg === 'industria') base.push('faturamento', 'estoque', 'compras', 'pcp', 'mrp', 'auditoria');
  else if (seg === 'varejo') base.push('faturamento', 'estoque', 'pdv', 'ecommerce');
  else base.push('projetos', 'contratos', 'contabil');
  state.selectedModules = new Set(base);
  renderModules();
  calcCosts();
}

async function loadMacro() {
  try {
    const [taxasRes, fxRes] = await Promise.allSettled([
      fetch('https://brasilapi.com.br/api/taxas/v1'),
      fetch('https://economia.awesomeapi.com.br/json/last/USD-BRL')
    ]);
    if (taxasRes.status === 'fulfilled' && taxasRes.value.ok) {
      const taxas = await taxasRes.value.json();
      const cdi = taxas.find((t) => String(t.nome).toLowerCase().includes('cdi') || String(t.nome).toLowerCase().includes('selic'));
      if (cdi && typeof cdi.valor === 'number') state.macro.cdiAnual = cdi.valor;
    }
    if (fxRes.status === 'fulfilled' && fxRes.value.ok) {
      const fx = await fxRes.value.json();
      const bid = Number(fx?.USDBRL?.bid);
      if (bid > 0) state.macro.usdBrl = bid;
    }
  } catch (_) {}
  document.getElementById('macroStatus').textContent = `Indicadores: CDI/Taxa ~${state.macro.cdiAnual.toFixed(1)}% a.a. · USD R$ ${state.macro.usdBrl.toFixed(2)}`;
  calcOpenFinance();
}

// Lead submission -> FormSubmit AJAX to erpgond@gmail.com (+ mailto fallback)
document.getElementById('leadForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  syncLeadSummary();
  const btn = document.getElementById('leadSubmitBtn');
  const okBox = document.getElementById('leadSuccess');
  const errBox = document.getElementById('leadError');
  okBox.style.display = 'none';
  errBox.style.display = 'none';
  btn.disabled = true;
  btn.textContent = 'Enviando...';

  const formData = new FormData(e.target);
  try {
    const res = await fetch(`https://formsubmit.co/ajax/${TARGET_EMAIL}`, {
      method: 'POST',
      headers: { 'Accept': 'application/json' },
      body: formData
    });
    if (!res.ok) throw new Error('Falha no envio');
    okBox.textContent = `Diagnóstico enviado com sucesso para ${TARGET_EMAIL}! Em breve nossa equipe entra em contato.`;
    okBox.style.display = 'block';
    e.target.reset();
  } catch (_) {
    const subject = encodeURIComponent('Lead Pré-Beta — Simulador Gond ERP');
    const body = encodeURIComponent(
      `Nome: ${formData.get('nome')}\nE-mail: ${formData.get('email')}\nTelefone: ${formData.get('telefone')}\n\n${formData.get('resumo_simulacao')}\n\nObs: ${formData.get('mensagem') || ''}`
    );
    errBox.innerHTML = `Não foi possível enviar automaticamente pelo navegador. <a href="mailto:${TARGET_EMAIL}?subject=${subject}&body=${body}" style="color:#991B1B; text-decoration:underline; font-weight:700;">Clique aqui para abrir no seu e-mail (${TARGET_EMAIL})</a>.`;
    errBox.style.display = 'block';
  } finally {
    btn.disabled = false;
    btn.textContent = `Enviar diagnóstico para ${TARGET_EMAIL}`;
  }
});

document.getElementById('btnConsultarCnpj').addEventListener('click', consultarCnpj);
document.getElementById('segmentoSelect').addEventListener('change', applySegmentModules);
document.getElementById('porteSelect').addEventListener('change', calcCosts);
['faturamentoInput', 'contasInput', 'horasInput'].forEach((id) => {
  document.getElementById(id).addEventListener('input', calcOpenFinance);
});
document.getElementById('btnPresetBasico').addEventListener('click', () => {
  state.selectedModules = new Set(['financeiro', 'open_finance', 'faturamento']);
  renderModules(); calcCosts();
});
document.getElementById('btnPresetCompleto').addEventListener('click', () => {
  state.selectedModules = new Set(MODULES.map((m) => m.id));
  renderModules(); calcCosts();
});

// Init
renderModules();
calcCosts();
calcOpenFinance();
loadMacro();
