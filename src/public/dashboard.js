/**
 * Lógica do Dashboard de Administração — Lisbon Whisper.
 * Consome todos os endpoints REST da API com autenticação Bearer JWT.
 */

const TOKEN_KEY = 'lw_admin_token';
const USER_KEY = 'lw_admin_user';

const state = {
    token: sessionStorage.getItem(TOKEN_KEY),
    user: null,
    section: 'overview',
    cache: {
        tipos: [],
        roteiros: [],
        pontos: [],
        guias: [],
        reservas: [],
        avaliacoes: [],
        users: [],
    },
};

const SECTION_TITLES = {
    overview: 'Visão Geral',
    roteiros: 'Gestão de Roteiros',
    tipos: 'Tipos de Roteiro',
    pontos: 'Pontos de Interesse',
    guias: 'Gestão de Guias',
    reservas: 'Gestão de Reservas',
    avaliacoes: 'Moderação de Avaliações',
    users: 'Gestão de Utilizadores',
};

const viewContainer = document.getElementById('viewContainer');
const pageTitle = document.getElementById('pageTitle');
const sidebar = document.getElementById('sidebar');
const modalBackdrop = document.getElementById('modalBackdrop');
const modalTitle = document.getElementById('modalTitle');
const modalBody = document.getElementById('modalBody');
const modalFooter = document.getElementById('modalFooter');
const toastContainer = document.getElementById('toastContainer');

// -----------------------------------------------------------------------------
// Utilitários
// -----------------------------------------------------------------------------
function escapeHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function toast(mensagem, tipo = 'info') {
    const el = document.createElement('div');
    el.className = `toast ${tipo}`;
    el.textContent = mensagem;
    toastContainer.appendChild(el);
    setTimeout(() => el.remove(), 3500);
}

function formatDateTime(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleString('pt-PT', { dateStyle: 'short', timeStyle: 'short' });
}

function toDatetimeLocal(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function roleBadge(role) {
    if (role === 1) return '<span class="badge badge-admin">Admin</span>';
    if (role === 2) return '<span class="badge badge-guia">Guia</span>';
    if (role === 0) return '<span class="badge badge-cliente">Cliente</span>';
    return `<span class="badge badge-cliente">Role ${escapeHtml(role)}</span>`;
}

function logout() {
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(USER_KEY);
    window.location.replace('login.html');
}

async function apiFetch(url, options = {}) {
    const headers = {
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...(state.token ? { Authorization: `Bearer ${state.token}` } : {}),
        ...(options.headers || {}),
    };

    const res = await fetch(url, { ...options, headers });

    if (res.status === 401) {
        logout();
        throw new Error('Sessão expirada.');
    }

    if (res.status === 204) return null;

    const dados = await res.json().catch(() => ({}));
    if (!res.ok) {
        const detalhe = Array.isArray(dados.detalhes) && dados.detalhes.length
            ? ` (${dados.detalhes.map((d) => d.mensagem).join('; ')})`
            : '';
        throw new Error((dados.erro || 'Erro ao comunicar com a API.') + detalhe);
    }
    return dados;
}

// -----------------------------------------------------------------------------
// Modal Reutilizável
// -----------------------------------------------------------------------------
function openModal({ title, bodyHtml, footerHtml }) {
    modalTitle.textContent = title;
    modalBody.innerHTML = bodyHtml;
    modalFooter.innerHTML = footerHtml || '';
    modalBackdrop.classList.add('open');
}

function closeModal() {
    modalBackdrop.classList.remove('open');
}

document.getElementById('modalClose').addEventListener('click', closeModal);
modalBackdrop.addEventListener('click', (e) => {
    if (e.target === modalBackdrop) closeModal();
});

// -----------------------------------------------------------------------------
// Arranque & Verificação de Sessão Admin
// -----------------------------------------------------------------------------
async function init() {
    if (!state.token) {
        logout();
        return;
    }

    try {
        const { utilizador } = await apiFetch('/api/auth/me');
        if (!utilizador || utilizador.role !== 1) {
            logout();
            return;
        }
        state.user = utilizador;
        document.getElementById('adminName').textContent = utilizador.nome;
        document.getElementById('adminEmail').textContent = utilizador.email;
        document.body.classList.remove('auth-checking');
    } catch {
        logout();
        return;
    }

    checkHealth();
    renderSection('overview');
}

async function checkHealth() {
    const badge = document.getElementById('healthBadge');
    const text = document.getElementById('healthText');
    try {
        const res = await fetch('/api/health');
        const dados = await res.json();
        if (res.ok && dados.conectado) {
            badge.className = 'status-pill ok';
            text.textContent = 'MySQL Online';
        } else {
            badge.className = 'status-pill err';
            text.textContent = 'MySQL Offline';
        }
    } catch {
        badge.className = 'status-pill err';
        text.textContent = 'API Offline';
    }
}

// Navegação na sidebar
document.querySelectorAll('.nav-item[data-section]').forEach((btn) => {
    btn.addEventListener('click', () => {
        sidebar.classList.remove('open');
        renderSection(btn.dataset.section);
    });
});

document.getElementById('menuToggle').addEventListener('click', () => {
    sidebar.classList.toggle('open');
});

document.getElementById('profileBtn').addEventListener('click', () => {
    sidebar.classList.remove('open');
    openMyProfileModal();
});
document.getElementById('logoutBtn').addEventListener('click', logout);
document.getElementById('refreshBtn').addEventListener('click', () => {
    checkHealth();
    renderSection(state.section);
});

async function renderSection(section) {
    state.section = section;
    pageTitle.textContent = SECTION_TITLES[section] || 'Dashboard';

    document.querySelectorAll('.nav-item[data-section]').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.section === section);
    });

    viewContainer.innerHTML = '<div class="empty-state">A carregar...</div>';

    try {
        switch (section) {
            case 'overview':
                await renderOverview();
                break;
            case 'roteiros':
                await renderRoteiros();
                break;
            case 'tipos':
                await renderTipos();
                break;
            case 'pontos':
                await renderPontos();
                break;
            case 'guias':
                await renderGuias();
                break;
            case 'reservas':
                await renderReservas();
                break;
            case 'avaliacoes':
                await renderAvaliacoes();
                break;
            case 'users':
                await renderUsers();
                break;
        }
    } catch (err) {
        viewContainer.innerHTML = `<div class="card"><div class="card-body"><div class="alert error show">${escapeHtml(err.message)}</div></div></div>`;
    }
}

// =============================================================================
// 1. VISÃO GERAL
// =============================================================================
async function renderOverview() {
    const stats = await apiFetch('/api/dashboard/stats');
    const k = stats.kpis;
    const maxTipo = Math.max(1, ...stats.distribuicaoPorTipo.map((t) => t.total));

    viewContainer.innerHTML = `
        <section class="kpi-grid">
            <div class="kpi-card highlight">
                <div class="kpi-label">Avaliação Média</div>
                <div class="kpi-value">★ ${k.mediaAvaliacaoGlobal} / 10</div>
                <div class="kpi-sub">${k.totalAvaliacoes} avaliações registadas</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-label">Roteiros</div>
                <div class="kpi-value">${k.totalRoteiros}</div>
                <div class="kpi-sub">${k.totalTipos} categorias ativas</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-label">Pontos de Interesse</div>
                <div class="kpi-value">${k.totalPontos}</div>
                <div class="kpi-sub">Georreferenciados em Lisboa</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-label">Guias Turísticos</div>
                <div class="kpi-value">${k.totalGuias}</div>
                <div class="kpi-sub">Prontos para visitas</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-label">Reservas</div>
                <div class="kpi-value">${k.totalReservas}</div>
                <div class="kpi-sub">Marcações registadas</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-label">Utilizadores</div>
                <div class="kpi-value">${k.totalUsers}</div>
                <div class="kpi-sub">Contas na plataforma</div>
            </div>
        </section>

        <section class="two-col-grid">
            <div class="card">
                <div class="card-header"><h2>Roteiros por Categoria</h2></div>
                <div class="card-body">
                    <div class="bar-list">
                        ${stats.distribuicaoPorTipo
                            .map(
                                (t) => `
                            <div>
                                <div class="bar-row-top">
                                    <strong>${escapeHtml(t.nome)}</strong>
                                    <span>${t.total} roteiros</span>
                                </div>
                                <div class="bar-track">
                                    <div class="bar-fill" style="width:${Math.round((t.total / maxTipo) * 100)}%"></div>
                                </div>
                            </div>`
                            )
                            .join('')}
                    </div>
                </div>
            </div>

            <div class="card">
                <div class="card-header"><h2>Top Roteiros Melhor Avaliados</h2></div>
                <div class="table-wrap">
                    <table>
                        <thead><tr><th>Roteiro</th><th>Categoria</th><th>Média</th><th>Notas</th></tr></thead>
                        <tbody>
                            ${stats.topRoteiros
                                .map(
                                    (r) => `
                                <tr>
                                    <td><strong>${escapeHtml(r.nome)}</strong></td>
                                    <td>${escapeHtml(r.tipo)}</td>
                                    <td><span class="badge badge-score">★ ${r.media_avaliacao}</span></td>
                                    <td>${r.total_avaliacoes}</td>
                                </tr>`
                                )
                                .join('')}
                        </tbody>
                    </table>
                </div>
            </div>
        </section>

        <section class="two-col-grid">
            <div class="card">
                <div class="card-header"><h2>Últimas Reservas</h2></div>
                <div class="table-wrap">
                    <table>
                        <thead><tr><th>Cliente</th><th>Roteiro</th><th>Guia</th><th>Início</th></tr></thead>
                        <tbody>
                            ${stats.ultimasReservas.length
                                ? stats.ultimasReservas
                                      .map(
                                          (r) => `
                                    <tr>
                                        <td>${escapeHtml(r.users?.nome)}</td>
                                        <td>${escapeHtml(r.roteiros?.nome)}</td>
                                        <td>${escapeHtml(r.guias?.nome)}</td>
                                        <td>${formatDateTime(r.data_inicio)}</td>
                                    </tr>`
                                      )
                                      .join('')
                                : '<tr><td colspan="4" class="empty-state">Sem reservas registadas.</td></tr>'}
                        </tbody>
                    </table>
                </div>
            </div>

            <div class="card">
                <div class="card-header"><h2>Últimas Avaliações</h2></div>
                <div class="table-wrap">
                    <table>
                        <thead><tr><th>Utilizador</th><th>Roteiro</th><th>Nota</th><th>Comentário</th></tr></thead>
                        <tbody>
                            ${stats.ultimasAvaliacoes
                                .map(
                                    (a) => `
                                <tr>
                                    <td>${escapeHtml(a.users?.nome)}</td>
                                    <td>${escapeHtml(a.roteiros?.nome)}</td>
                                    <td><span class="badge badge-score">${a.avaliacao_roteiro}/10</span></td>
                                    <td>${escapeHtml(a.comentario || '—')}</td>
                                </tr>`
                                )
                                .join('')}
                        </tbody>
                    </table>
                </div>
            </div>
        </section>
    `;
}

// =============================================================================
// 2. ROTEIROS (+ Gestão de Paragens Ordenadas)
// =============================================================================
async function renderRoteiros() {
    const [roteiros, tipos] = await Promise.all([
        apiFetch('/api/roteiros'),
        apiFetch('/api/tipos-roteiro'),
    ]);
    state.cache.roteiros = roteiros;
    state.cache.tipos = tipos;

    viewContainer.innerHTML = `
        <div class="card">
            <div class="card-header">
                <h2>Roteiros (${roteiros.length})</h2>
                <div class="toolbar">
                    <input id="searchRoteiro" type="search" placeholder="Pesquisar roteiro..." />
                    <select id="filterTipo">
                        <option value="">Todas as categorias</option>
                        ${tipos.map((t) => `<option value="${t.id}">${escapeHtml(t.nome)}</option>`).join('')}
                    </select>
                    <button id="btnNovoRoteiro" class="btn btn-accent">+ Novo Roteiro</button>
                </div>
            </div>
            <div class="table-wrap">
                <table>
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>Nome</th>
                            <th>Categoria</th>
                            <th>Paragens</th>
                            <th>Média</th>
                            <th>Imagem</th>
                            <th>Ações</th>
                        </tr>
                    </thead>
                    <tbody id="roteirosTbody"></tbody>
                </table>
            </div>
        </div>
    `;

    const paint = () => {
        const q = document.getElementById('searchRoteiro').value.toLowerCase();
        const tipo = document.getElementById('filterTipo').value;
        const filtrados = state.cache.roteiros.filter((r) => {
            const matchQ = !q || r.nome.toLowerCase().includes(q);
            const matchT = !tipo || String(r.id_tipo_roteiro) === tipo;
            return matchQ && matchT;
        });

        const tbody = document.getElementById('roteirosTbody');
        tbody.innerHTML = filtrados.length
            ? filtrados
                  .map(
                      (r) => `
                <tr>
                    <td>#${r.id}</td>
                    <td><strong>${escapeHtml(r.nome)}</strong></td>
                    <td>${escapeHtml(r.tipo_roteiros?.nome)}</td>
                    <td><span class="badge badge-guia">${r.total_pontos ?? 0} pontos</span></td>
                    <td>${r.media_avaliacao !== null ? `<span class="badge badge-score">★ ${r.media_avaliacao} (${r.total_avaliacoes})</span>` : '—'}</td>
                    <td>${escapeHtml(r.picPath || '—')}</td>
                    <td class="actions-cell">
                        <button class="btn btn-secondary btn-sm" data-stops="${r.id}">📍 Paragens</button>
                        <button class="btn btn-secondary btn-sm" data-edit="${r.id}">Editar</button>
                        <button class="btn btn-danger btn-sm" data-del="${r.id}">Eliminar</button>
                    </td>
                </tr>`
                  )
                  .join('')
            : '<tr><td colspan="7" class="empty-state">Nenhum roteiro encontrado.</td></tr>';

        tbody.querySelectorAll('[data-stops]').forEach((b) =>
            b.addEventListener('click', () => openRoteiroStopsModal(Number(b.dataset.stops)))
        );
        tbody.querySelectorAll('[data-edit]').forEach((b) =>
            b.addEventListener('click', () => {
                const item = state.cache.roteiros.find((x) => x.id === Number(b.dataset.edit));
                openRoteiroFormModal(item);
            })
        );
        tbody.querySelectorAll('[data-del]').forEach((b) =>
            b.addEventListener('click', async () => {
                if (!confirm('Tens a certeza que queres eliminar este roteiro?')) return;
                try {
                    await apiFetch(`/api/roteiros/${b.dataset.del}`, { method: 'DELETE' });
                    toast('Roteiro eliminado.', 'success');
                    renderRoteiros();
                } catch (err) {
                    toast(err.message, 'error');
                }
            })
        );
    };

    document.getElementById('searchRoteiro').addEventListener('input', paint);
    document.getElementById('filterTipo').addEventListener('change', paint);
    document.getElementById('btnNovoRoteiro').addEventListener('click', () => openRoteiroFormModal(null));
    paint();
}

async function openRoteiroFormModal(roteiro) {
    const isEdit = Boolean(roteiro);

    // Garante que a lista de pontos está carregada para o seletor
    const [pontos, detalhe] = await Promise.all([
        state.cache.pontos.length ? Promise.resolve(state.cache.pontos) : apiFetch('/api/pontos'),
        isEdit ? apiFetch(`/api/roteiros/${roteiro.id}`) : Promise.resolve(null),
    ]);
    state.cache.pontos = pontos;

    if (pontos.length < 2) {
        toast('Precisas de ter pelo menos 2 pontos de interesse criados antes de criar um roteiro.', 'error');
        return;
    }

    // Estado local dos pontos selecionados (mínimo obrigatório: 2 — Inicial e Final)
    let selectedPoints = isEdit && detalhe?.roteiro_pontos?.length >= 2
        ? detalhe.roteiro_pontos.map((rp) => Number(rp.id_ponto))
        : [pontos[0].id, pontos[1].id];

    openModal({
        title: isEdit ? `Editar Roteiro #${roteiro.id}` : 'Novo Roteiro',
        bodyHtml: `
            <form id="roteiroForm">
                <div class="form-group">
                    <label for="rNome">Nome do Roteiro</label>
                    <input id="rNome" required value="${escapeHtml(roteiro?.nome || '')}" />
                </div>
                <div class="form-group">
                    <label for="rTipo">Tipo de Roteiro</label>
                    <select id="rTipo" required>
                        ${state.cache.tipos
                            .map(
                                (t) =>
                                    `<option value="${t.id}" ${roteiro?.id_tipo_roteiro === t.id ? 'selected' : ''}>${escapeHtml(t.nome)}</option>`
                            )
                            .join('')}
                    </select>
                </div>
                <div class="form-group">
                    <label for="rPic">Ficheiro/URL de Imagem (opcional)</label>
                    <input id="rPic" placeholder="ex.: 27.jpg" value="${escapeHtml(roteiro?.picPath || '')}" />
                </div>

                <div class="points-builder">
                    <div class="points-builder-header">
                        <strong>Pontos do Roteiro</strong>
                        <button type="button" id="btnAddMorePoint" class="btn btn-accent btn-sm">+ Mais Pontos</button>
                    </div>
                    <p class="points-builder-hint">
                        Mínimo obrigatório: <strong>2 pontos</strong> (1.º = Ponto Inicial, último = Ponto Final). Não repitas o mesmo ponto.
                    </p>
                    <div id="pointsPickerList"></div>
                </div>
            </form>
        `,
        footerHtml: `
            <button class="btn btn-secondary" id="cancelModal">Cancelar</button>
            <button class="btn btn-primary" id="saveRoteiro">${isEdit ? 'Guardar' : 'Criar Roteiro'}</button>
        `,
    });

    const pointsListEl = document.getElementById('pointsPickerList');

    const renderPointRows = () => {
        const total = selectedPoints.length;
        const canRemove = total > 2;

        pointsListEl.innerHTML = selectedPoints
            .map((pontoId, idx) => {
                let badgeHtml = `<span class="badge badge-guia point-role-tag">Paragem #${idx + 1}</span>`;
                if (idx === 0) {
                    badgeHtml = '<span class="badge badge-green point-role-tag">Inicial</span>';
                } else if (idx === total - 1) {
                    badgeHtml = '<span class="badge badge-score point-role-tag">Final</span>';
                }

                const optionsHtml = pontos
                    .map(
                        (p) =>
                            `<option value="${p.id}" ${Number(pontoId) === p.id ? 'selected' : ''}>#${p.id} — ${escapeHtml(p.nome)}</option>`
                    )
                    .join('');

                return `
                    <div class="point-picker-row">
                        ${badgeHtml}
                        <select data-point-idx="${idx}" aria-label="Ponto ${idx + 1}">
                            ${optionsHtml}
                        </select>
                        ${
                            canRemove
                                ? `<button type="button" class="btn btn-danger btn-sm" data-remove-idx="${idx}" title="Remover ponto">✕</button>`
                                : ''
                        }
                    </div>
                `;
            })
            .join('');

        pointsListEl.querySelectorAll('select[data-point-idx]').forEach((sel) => {
            sel.addEventListener('change', () => {
                selectedPoints[Number(sel.dataset.pointIdx)] = Number(sel.value);
            });
        });

        pointsListEl.querySelectorAll('button[data-remove-idx]').forEach((btn) => {
            btn.addEventListener('click', () => {
                if (selectedPoints.length <= 2) {
                    toast('Um roteiro tem de ter pelo menos 2 pontos (inicial e final).', 'error');
                    return;
                }
                selectedPoints.splice(Number(btn.dataset.removeIdx), 1);
                renderPointRows();
            });
        });
    };

    // Botão "+ Mais Pontos": insere uma paragem intermédia antes do Ponto Final
    document.getElementById('btnAddMorePoint').addEventListener('click', () => {
        const used = new Set(selectedPoints);
        const proximoLivre = pontos.find((p) => !used.has(p.id));
        if (!proximoLivre) {
            toast('Todos os pontos disponíveis já foram adicionados a este roteiro.', 'error');
            return;
        }
        // Insere imediatamente antes do último elemento (mantendo o Ponto Final no fim)
        selectedPoints.splice(selectedPoints.length - 1, 0, proximoLivre.id);
        renderPointRows();
    });

    renderPointRows();

    document.getElementById('cancelModal').addEventListener('click', closeModal);
    document.getElementById('saveRoteiro').addEventListener('click', async () => {
        const nome = document.getElementById('rNome').value.trim();
        if (nome.length < 2) {
            toast('Indica o nome do roteiro (mín. 2 caracteres).', 'error');
            return;
        }
        if (selectedPoints.length < 2) {
            toast('Um roteiro tem de ter pelo menos 2 pontos (ponto inicial e ponto final).', 'error');
            return;
        }
        if (new Set(selectedPoints).size !== selectedPoints.length) {
            toast('Não podes repetir o mesmo ponto no roteiro. Seleciona pontos diferentes.', 'error');
            return;
        }

        const payload = {
            nome,
            id_tipo_roteiro: Number(document.getElementById('rTipo').value),
            picPath: document.getElementById('rPic').value.trim() || null,
            pontosIds: selectedPoints,
        };
        try {
            await apiFetch(isEdit ? `/api/roteiros/${roteiro.id}` : '/api/roteiros', {
                method: isEdit ? 'PUT' : 'POST',
                body: JSON.stringify(payload),
            });
            closeModal();
            toast(isEdit ? 'Roteiro atualizado!' : 'Roteiro criado com os pontos selecionados!', 'success');
            renderRoteiros();
        } catch (err) {
            toast(err.message, 'error');
        }
    });
}

async function openRoteiroStopsModal(roteiroId) {
    const [detalhe, pontos] = await Promise.all([
        apiFetch(`/api/roteiros/${roteiroId}`),
        state.cache.pontos.length ? Promise.resolve(state.cache.pontos) : apiFetch('/api/pontos'),
    ]);
    state.cache.pontos = pontos;

    const paragens = detalhe.roteiro_pontos || [];
    const podeRemover = paragens.length > 2;

    openModal({
        title: `Paragens — ${detalhe.nome}`,
        bodyHtml: `
            <p class="points-builder-hint">
                Um roteiro mantém sempre pelo menos <strong>2 pontos</strong> (Inicial e Final).
            </p>
            <ul class="stops-list">
                ${paragens.length
                    ? paragens
                          .map((rp, idx) => {
                              const tag =
                                  idx === 0
                                      ? '<span class="badge badge-green">Inicial</span> '
                                      : idx === paragens.length - 1
                                        ? '<span class="badge badge-score">Final</span> '
                                        : '';
                              return `
                        <li>
                            <span>${tag}<strong>#${rp.ordem}</strong> · ${escapeHtml(rp.pontos?.nome)}</span>
                            <button class="btn btn-danger btn-sm" data-rm-stop="${rp.id}" ${podeRemover ? '' : 'disabled title="Mínimo obrigatório de 2 pontos"'}>Remover</button>
                        </li>`;
                          })
                          .join('')
                    : '<li class="empty-state">Este roteiro ainda não tem paragens associadas.</li>'}
            </ul>
            <div class="form-row">
                <div class="form-group">
                    <label for="addPontoSelect">Adicionar Ponto de Interesse</label>
                    <select id="addPontoSelect">
                        ${pontos.map((p) => `<option value="${p.id}">#${p.id} — ${escapeHtml(p.nome)}</option>`).join('')}
                    </select>
                </div>
                <div class="form-group">
                    <label for="addPontoOrdem">Ordem (opcional)</label>
                    <input id="addPontoOrdem" type="number" min="1" placeholder="Automática" />
                </div>
            </div>
            <button id="btnAddStop" class="btn btn-accent btn-sm">+ Mais Pontos</button>
        `,
        footerHtml: '<button class="btn btn-secondary" id="closeStops">Fechar</button>',
    });

    document.getElementById('closeStops').addEventListener('click', () => {
        closeModal();
        renderRoteiros();
    });

    modalBody.querySelectorAll('[data-rm-stop]').forEach((btn) => {
        btn.addEventListener('click', async () => {
            try {
                await apiFetch(`/api/roteiros/${roteiroId}/pontos/${btn.dataset.rmStop}`, { method: 'DELETE' });
                toast('Paragem removida.', 'success');
                openRoteiroStopsModal(roteiroId);
            } catch (err) {
                toast(err.message, 'error');
            }
        });
    });

    document.getElementById('btnAddStop').addEventListener('click', async () => {
        const id_ponto = Number(document.getElementById('addPontoSelect').value);
        const ordemRaw = document.getElementById('addPontoOrdem').value;
        const payload = { id_ponto, ...(ordemRaw ? { ordem: Number(ordemRaw) } : {}) };
        try {
            await apiFetch(`/api/roteiros/${roteiroId}/pontos`, {
                method: 'POST',
                body: JSON.stringify(payload),
            });
            toast('Paragem adicionada!', 'success');
            openRoteiroStopsModal(roteiroId);
        } catch (err) {
            toast(err.message, 'error');
        }
    });
}

// =============================================================================
// 3. TIPOS DE ROTEIRO
// =============================================================================
async function renderTipos() {
    const tipos = await apiFetch('/api/tipos-roteiro');
    state.cache.tipos = tipos;

    viewContainer.innerHTML = `
        <div class="card">
            <div class="card-header">
                <h2>Tipos de Roteiro (${tipos.length})</h2>
                <button id="btnNovoTipo" class="btn btn-accent">+ Novo Tipo</button>
            </div>
            <div class="table-wrap">
                <table>
                    <thead><tr><th>ID</th><th>Nome</th><th>Imagem</th><th>Roteiros</th><th>Ações</th></tr></thead>
                    <tbody>
                        ${tipos
                            .map(
                                (t) => `
                            <tr>
                                <td>#${t.id}</td>
                                <td><strong>${escapeHtml(t.nome)}</strong></td>
                                <td>${escapeHtml(t.picPath || '—')}</td>
                                <td><span class="badge badge-guia">${t._count?.roteiros ?? 0}</span></td>
                                <td class="actions-cell">
                                    <button class="btn btn-secondary btn-sm" data-edit-tipo="${t.id}">Editar</button>
                                    <button class="btn btn-danger btn-sm" data-del-tipo="${t.id}">Eliminar</button>
                                </td>
                            </tr>`
                            )
                            .join('')}
                    </tbody>
                </table>
            </div>
        </div>
    `;

    document.getElementById('btnNovoTipo').addEventListener('click', () => openTipoModal(null));
    viewContainer.querySelectorAll('[data-edit-tipo]').forEach((b) =>
        b.addEventListener('click', () => {
            openTipoModal(tipos.find((x) => x.id === Number(b.dataset.editTipo)));
        })
    );
    viewContainer.querySelectorAll('[data-del-tipo]').forEach((b) =>
        b.addEventListener('click', async () => {
            if (!confirm('Eliminar este tipo de roteiro?')) return;
            try {
                await apiFetch(`/api/tipos-roteiro/${b.dataset.delTipo}`, { method: 'DELETE' });
                toast('Tipo eliminado.', 'success');
                renderTipos();
            } catch (err) {
                toast(err.message, 'error');
            }
        })
    );
}

function openTipoModal(tipo) {
    const isEdit = Boolean(tipo);
    openModal({
        title: isEdit ? `Editar Tipo #${tipo.id}` : 'Novo Tipo de Roteiro',
        bodyHtml: `
            <div class="form-group">
                <label for="tNome">Nome</label>
                <input id="tNome" required value="${escapeHtml(tipo?.nome || '')}" />
            </div>
            <div class="form-group">
                <label for="tPic">Imagem (opcional)</label>
                <input id="tPic" placeholder="ex.: 7.png" value="${escapeHtml(tipo?.picPath || '')}" />
            </div>
        `,
        footerHtml: `
            <button class="btn btn-secondary" id="cancelModal">Cancelar</button>
            <button class="btn btn-primary" id="saveTipo">${isEdit ? 'Guardar' : 'Criar'}</button>
        `,
    });
    document.getElementById('cancelModal').addEventListener('click', closeModal);
    document.getElementById('saveTipo').addEventListener('click', async () => {
        const payload = {
            nome: document.getElementById('tNome').value.trim(),
            picPath: document.getElementById('tPic').value.trim() || null,
        };
        try {
            await apiFetch(isEdit ? `/api/tipos-roteiro/${tipo.id}` : '/api/tipos-roteiro', {
                method: isEdit ? 'PUT' : 'POST',
                body: JSON.stringify(payload),
            });
            closeModal();
            toast(isEdit ? 'Tipo atualizado!' : 'Tipo criado!', 'success');
            renderTipos();
        } catch (err) {
            toast(err.message, 'error');
        }
    });
}

// =============================================================================
// 4. PONTOS DE INTERESSE
// =============================================================================
async function renderPontos() {
    const pontos = await apiFetch('/api/pontos');
    state.cache.pontos = pontos;

    viewContainer.innerHTML = `
        <div class="card">
            <div class="card-header">
                <h2>Pontos de Interesse (${pontos.length})</h2>
                <div class="toolbar">
                    <input id="searchPonto" type="search" placeholder="Pesquisar ponto..." />
                    <button id="btnNovoPonto" class="btn btn-accent">+ Novo Ponto</button>
                </div>
            </div>
            <div class="table-wrap">
                <table>
                    <thead><tr><th>ID</th><th>Nome</th><th>Coordenadas (Lat, Lng)</th><th>Marcadores</th><th>Ações</th></tr></thead>
                    <tbody id="pontosTbody"></tbody>
                </table>
            </div>
        </div>
    `;

    const paint = () => {
        const q = document.getElementById('searchPonto').value.toLowerCase();
        const filtrados = pontos.filter((p) => !q || p.nome.toLowerCase().includes(q));
        const tbody = document.getElementById('pontosTbody');
        tbody.innerHTML = filtrados.slice(0, 150).map((p) => `
            <tr>
                <td>#${p.id}</td>
                <td><strong>${escapeHtml(p.nome)}</strong></td>
                <td><code>${escapeHtml(p.latitude)}, ${escapeHtml(p.longitude)}</code></td>
                <td>
                    ${p.ponto_inicial ? '<span class="badge badge-green">Inicial</span> ' : ''}
                    ${p.ponto_final ? '<span class="badge badge-score">Final</span>' : ''}
                    ${!p.ponto_inicial && !p.ponto_final ? '<span class="badge badge-cliente">Intermédio</span>' : ''}
                </td>
                <td class="actions-cell">
                    <button class="btn btn-secondary btn-sm" data-edit-ponto="${p.id}">Editar</button>
                    <button class="btn btn-danger btn-sm" data-del-ponto="${p.id}">Eliminar</button>
                </td>
            </tr>`).join('');

        tbody.querySelectorAll('[data-edit-ponto]').forEach((b) =>
            b.addEventListener('click', () => openPontoModal(pontos.find((x) => x.id === Number(b.dataset.editPonto))))
        );
        tbody.querySelectorAll('[data-del-ponto]').forEach((b) =>
            b.addEventListener('click', async () => {
                if (!confirm('Eliminar este ponto de interesse?')) return;
                try {
                    await apiFetch(`/api/pontos/${b.dataset.delPonto}`, { method: 'DELETE' });
                    toast('Ponto eliminado.', 'success');
                    renderPontos();
                } catch (err) {
                    toast(err.message, 'error');
                }
            })
        );
    };

    document.getElementById('searchPonto').addEventListener('input', paint);
    document.getElementById('btnNovoPonto').addEventListener('click', () => openPontoModal(null));
    paint();
}

function openPontoModal(ponto) {
    const isEdit = Boolean(ponto);
    openModal({
        title: isEdit ? `Editar Ponto #${ponto.id}` : 'Novo Ponto de Interesse',
        bodyHtml: `
            <div class="form-group">
                <label for="pNome">Nome</label>
                <input id="pNome" required value="${escapeHtml(ponto?.nome || '')}" />
            </div>
            <div class="form-row">
                <div class="form-group">
                    <label for="pLat">Latitude</label>
                    <input id="pLat" type="number" step="0.000001" required value="${escapeHtml(ponto?.latitude ?? '38.711720')}" />
                </div>
                <div class="form-group">
                    <label for="pLng">Longitude</label>
                    <input id="pLng" type="number" step="0.000001" required value="${escapeHtml(ponto?.longitude ?? '-9.130360')}" />
                </div>
            </div>
            <div class="checkbox-row">
                <label><input id="pIni" type="checkbox" ${ponto?.ponto_inicial ? 'checked' : ''} /> Ponto Inicial</label>
                <label><input id="pFim" type="checkbox" ${ponto?.ponto_final ? 'checked' : ''} /> Ponto Final</label>
            </div>
        `,
        footerHtml: `
            <button class="btn btn-secondary" id="cancelModal">Cancelar</button>
            <button class="btn btn-primary" id="savePonto">${isEdit ? 'Guardar' : 'Criar'}</button>
        `,
    });
    document.getElementById('cancelModal').addEventListener('click', closeModal);
    document.getElementById('savePonto').addEventListener('click', async () => {
        const payload = {
            nome: document.getElementById('pNome').value.trim(),
            latitude: Number(document.getElementById('pLat').value),
            longitude: Number(document.getElementById('pLng').value),
            ponto_inicial: document.getElementById('pIni').checked,
            ponto_final: document.getElementById('pFim').checked,
        };
        try {
            await apiFetch(isEdit ? `/api/pontos/${ponto.id}` : '/api/pontos', {
                method: isEdit ? 'PUT' : 'POST',
                body: JSON.stringify(payload),
            });
            closeModal();
            toast(isEdit ? 'Ponto atualizado!' : 'Ponto criado!', 'success');
            renderPontos();
        } catch (err) {
            toast(err.message, 'error');
        }
    });
}

// =============================================================================
// 5. GUIAS
// =============================================================================
async function renderGuias() {
    const guias = await apiFetch('/api/guias');
    state.cache.guias = guias;

    viewContainer.innerHTML = `
        <div class="card">
            <div class="card-header">
                <h2>Guias Turísticos (${guias.length})</h2>
                <button id="btnNovoGuia" class="btn btn-accent">+ Novo Guia</button>
            </div>
            <div class="table-wrap">
                <table>
                    <thead><tr><th>ID</th><th>Nome</th><th>Email</th><th>Contacto</th><th>Idiomas</th><th>Reservas</th><th>Ações</th></tr></thead>
                    <tbody>
                        ${guias
                            .map(
                                (g) => `
                            <tr>
                                <td>#${g.id}</td>
                                <td><strong>${escapeHtml(g.nome)}</strong></td>
                                <td>${escapeHtml(g.email)}</td>
                                <td>${escapeHtml(g.contacto)}</td>
                                <td>${escapeHtml(g.idiomasFalados)}</td>
                                <td><span class="badge badge-guia">${g._count?.roteiro_compras ?? 0}</span></td>
                                <td class="actions-cell">
                                    <button class="btn btn-secondary btn-sm" data-edit-guia="${g.id}">Editar</button>
                                    <button class="btn btn-danger btn-sm" data-del-guia="${g.id}">Eliminar</button>
                                </td>
                            </tr>`
                            )
                            .join('')}
                    </tbody>
                </table>
            </div>
        </div>
    `;

    document.getElementById('btnNovoGuia').addEventListener('click', () => openGuiaModal(null));
    viewContainer.querySelectorAll('[data-edit-guia]').forEach((b) =>
        b.addEventListener('click', () => openGuiaModal(guias.find((x) => x.id === Number(b.dataset.editGuia))))
    );
    viewContainer.querySelectorAll('[data-del-guia]').forEach((b) =>
        b.addEventListener('click', async () => {
            if (!confirm('Eliminar este guia?')) return;
            try {
                await apiFetch(`/api/guias/${b.dataset.delGuia}`, { method: 'DELETE' });
                toast('Guia eliminado.', 'success');
                renderGuias();
            } catch (err) {
                toast(err.message, 'error');
            }
        })
    );
}

function openGuiaModal(guia) {
    const isEdit = Boolean(guia);
    openModal({
        title: isEdit ? `Editar Guia #${guia.id}` : 'Novo Guia Turístico',
        bodyHtml: `
            <div class="form-group">
                <label for="gNome">Nome</label>
                <input id="gNome" required value="${escapeHtml(guia?.nome || '')}" />
            </div>
            <div class="form-row">
                <div class="form-group">
                    <label for="gEmail">Email</label>
                    <input id="gEmail" type="email" required value="${escapeHtml(guia?.email || '')}" />
                </div>
                <div class="form-group">
                    <label for="gContacto">Contacto</label>
                    <input id="gContacto" required value="${escapeHtml(guia?.contacto || '')}" />
                </div>
            </div>
            <div class="form-group">
                <label for="gIdiomas">Idiomas Falados</label>
                <input id="gIdiomas" placeholder="português; inglês; espanhol" required value="${escapeHtml(guia?.idiomasFalados || '')}" />
            </div>
        `,
        footerHtml: `
            <button class="btn btn-secondary" id="cancelModal">Cancelar</button>
            <button class="btn btn-primary" id="saveGuia">${isEdit ? 'Guardar' : 'Criar'}</button>
        `,
    });
    document.getElementById('cancelModal').addEventListener('click', closeModal);
    document.getElementById('saveGuia').addEventListener('click', async () => {
        const payload = {
            nome: document.getElementById('gNome').value.trim(),
            email: document.getElementById('gEmail').value.trim(),
            contacto: document.getElementById('gContacto').value.trim(),
            idiomasFalados: document.getElementById('gIdiomas').value.trim(),
        };
        try {
            await apiFetch(isEdit ? `/api/guias/${guia.id}` : '/api/guias', {
                method: isEdit ? 'PUT' : 'POST',
                body: JSON.stringify(payload),
            });
            closeModal();
            toast(isEdit ? 'Guia atualizado!' : 'Guia criado!', 'success');
            renderGuias();
        } catch (err) {
            toast(err.message, 'error');
        }
    });
}

// =============================================================================
// 6. RESERVAS
// =============================================================================
async function renderReservas() {
    const [reservas, users, guias, roteiros] = await Promise.all([
        apiFetch('/api/reservas'),
        apiFetch('/api/users'),
        apiFetch('/api/guias'),
        apiFetch('/api/roteiros'),
    ]);
    state.cache.reservas = reservas;
    state.cache.users = users;
    state.cache.guias = guias;
    state.cache.roteiros = roteiros;

    viewContainer.innerHTML = `
        <div class="card">
            <div class="card-header">
                <h2>Reservas (${reservas.length})</h2>
                <button id="btnNovaReserva" class="btn btn-accent">+ Nova Reserva</button>
            </div>
            <div class="table-wrap">
                <table>
                    <thead><tr><th>ID</th><th>Cliente</th><th>Roteiro</th><th>Guia</th><th>Início → Fim</th><th>Pessoas</th><th>Observações</th><th>Ações</th></tr></thead>
                    <tbody>
                        ${reservas.length
                            ? reservas
                                  .map(
                                      (r) => `
                                <tr>
                                    <td>#${r.id}</td>
                                    <td><strong>${escapeHtml(r.users?.nome)}</strong></td>
                                    <td>${escapeHtml(r.roteiros?.nome)}</td>
                                    <td>${escapeHtml(r.guias?.nome)}</td>
                                    <td>${formatDateTime(r.data_inicio)}<br /><small style="color:var(--text-muted)">${formatDateTime(r.data_fim)}</small></td>
                                    <td><span class="badge badge-guia">${r.n_pessoas}</span></td>
                                    <td>${escapeHtml(r.observacoes || '—')}</td>
                                    <td class="actions-cell">
                                        <button class="btn btn-secondary btn-sm" data-edit-res="${r.id}">Editar</button>
                                        <button class="btn btn-danger btn-sm" data-del-res="${r.id}">Eliminar</button>
                                    </td>
                                </tr>`
                                  )
                                  .join('')
                            : '<tr><td colspan="8" class="empty-state">Nenhuma reserva encontrada.</td></tr>'}
                    </tbody>
                </table>
            </div>
        </div>
    `;

    document.getElementById('btnNovaReserva').addEventListener('click', () => openReservaModal(null));
    viewContainer.querySelectorAll('[data-edit-res]').forEach((b) =>
        b.addEventListener('click', () => openReservaModal(reservas.find((x) => x.id === Number(b.dataset.editRes))))
    );
    viewContainer.querySelectorAll('[data-del-res]').forEach((b) =>
        b.addEventListener('click', async () => {
            if (!confirm('Eliminar esta reserva?')) return;
            try {
                await apiFetch(`/api/reservas/${b.dataset.delRes}`, { method: 'DELETE' });
                toast('Reserva eliminada.', 'success');
                renderReservas();
            } catch (err) {
                toast(err.message, 'error');
            }
        })
    );
}

function openReservaModal(reserva) {
    const isEdit = Boolean(reserva);
    openModal({
        title: isEdit ? `Editar Reserva #${reserva.id}` : 'Nova Reserva',
        bodyHtml: `
            <div class="form-group">
                <label for="resUser">Cliente</label>
                <select id="resUser">
                    ${state.cache.users.map((u) => `<option value="${u.id}" ${reserva?.id_users === u.id ? 'selected' : ''}>${escapeHtml(u.nome)} (${escapeHtml(u.email)})</option>`).join('')}
                </select>
            </div>
            <div class="form-row">
                <div class="form-group">
                    <label for="resRoteiro">Roteiro</label>
                    <select id="resRoteiro">
                        ${state.cache.roteiros.map((r) => `<option value="${r.id}" ${reserva?.id_roteiro === r.id ? 'selected' : ''}>${escapeHtml(r.nome)}</option>`).join('')}
                    </select>
                </div>
                <div class="form-group">
                    <label for="resGuia">Guia</label>
                    <select id="resGuia">
                        ${state.cache.guias.map((g) => `<option value="${g.id}" ${reserva?.id_guia === g.id ? 'selected' : ''}>${escapeHtml(g.nome)}</option>`).join('')}
                    </select>
                </div>
            </div>
            <div class="form-row">
                <div class="form-group">
                    <label for="resInicio">Data de Início</label>
                    <input id="resInicio" type="datetime-local" value="${toDatetimeLocal(reserva?.data_inicio)}" required />
                </div>
                <div class="form-group">
                    <label for="resFim">Data de Fim</label>
                    <input id="resFim" type="datetime-local" value="${toDatetimeLocal(reserva?.data_fim)}" required />
                </div>
            </div>
            <div class="form-row">
                <div class="form-group">
                    <label for="resPessoas">N.º de Pessoas</label>
                    <input id="resPessoas" type="number" min="1" max="100" value="${reserva?.n_pessoas ?? 2}" required />
                </div>
                <div class="form-group">
                    <label for="resObs">Observações</label>
                    <input id="resObs" value="${escapeHtml(reserva?.observacoes || '')}" />
                </div>
            </div>
        `,
        footerHtml: `
            <button class="btn btn-secondary" id="cancelModal">Cancelar</button>
            <button class="btn btn-primary" id="saveReserva">${isEdit ? 'Guardar' : 'Criar Reserva'}</button>
        `,
    });
    document.getElementById('cancelModal').addEventListener('click', closeModal);
    document.getElementById('saveReserva').addEventListener('click', async () => {
        const payload = {
            id_users: Number(document.getElementById('resUser').value),
            id_roteiro: Number(document.getElementById('resRoteiro').value),
            id_guia: Number(document.getElementById('resGuia').value),
            data_inicio: document.getElementById('resInicio').value,
            data_fim: document.getElementById('resFim').value,
            n_pessoas: Number(document.getElementById('resPessoas').value),
            observacoes: document.getElementById('resObs').value.trim() || null,
        };
        try {
            await apiFetch(isEdit ? `/api/reservas/${reserva.id}` : '/api/reservas', {
                method: isEdit ? 'PUT' : 'POST',
                body: JSON.stringify(payload),
            });
            closeModal();
            toast(isEdit ? 'Reserva atualizada!' : 'Reserva criada!', 'success');
            renderReservas();
        } catch (err) {
            toast(err.message, 'error');
        }
    });
}

// =============================================================================
// 7. AVALIAÇÕES (Moderação)
// =============================================================================
async function renderAvaliacoes() {
    const [avaliacoes, roteiros] = await Promise.all([
        apiFetch('/api/avaliacoes'),
        apiFetch('/api/roteiros'),
    ]);
    state.cache.avaliacoes = avaliacoes;
    state.cache.roteiros = roteiros;

    viewContainer.innerHTML = `
        <div class="card">
            <div class="card-header">
                <h2>Avaliações (${avaliacoes.length})</h2>
                <div class="toolbar">
                    <select id="filterAvRoteiro">
                        <option value="">Todos os roteiros</option>
                        ${roteiros.map((r) => `<option value="${r.id}">${escapeHtml(r.nome)}</option>`).join('')}
                    </select>
                </div>
            </div>
            <div class="table-wrap">
                <table>
                    <thead><tr><th>ID</th><th>Utilizador</th><th>Roteiro</th><th>Nota</th><th>Comentário</th><th>Ações</th></tr></thead>
                    <tbody id="avTbody"></tbody>
                </table>
            </div>
        </div>
    `;

    const paint = () => {
        const roteiroId = document.getElementById('filterAvRoteiro').value;
        const filtradas = avaliacoes.filter((a) => !roteiroId || String(a.id_roteiro) === roteiroId);
        const tbody = document.getElementById('avTbody');
        tbody.innerHTML = filtradas.slice(0, 150).map((a) => `
            <tr>
                <td>#${a.id}</td>
                <td><strong>${escapeHtml(a.users?.nome)}</strong></td>
                <td>${escapeHtml(a.roteiros?.nome)}</td>
                <td><span class="badge badge-score">★ ${a.avaliacao_roteiro}/10</span></td>
                <td>${escapeHtml(a.comentario || '—')}</td>
                <td class="actions-cell">
                    <button class="btn btn-danger btn-sm" data-del-av="${a.id}">Eliminar</button>
                </td>
            </tr>`).join('');

        tbody.querySelectorAll('[data-del-av]').forEach((b) =>
            b.addEventListener('click', async () => {
                if (!confirm('Eliminar esta avaliação?')) return;
                try {
                    await apiFetch(`/api/avaliacoes/${b.dataset.delAv}`, { method: 'DELETE' });
                    toast('Avaliação eliminada.', 'success');
                    renderAvaliacoes();
                } catch (err) {
                    toast(err.message, 'error');
                }
            })
        );
    };

    document.getElementById('filterAvRoteiro').addEventListener('change', paint);
    paint();
}

// =============================================================================
// 8. UTILIZADORES
// =============================================================================
async function renderUsers() {
    const users = await apiFetch('/api/users');
    state.cache.users = users;

    viewContainer.innerHTML = `
        <div class="card">
            <div class="card-header">
                <h2>Utilizadores (${users.length})</h2>
                <div class="toolbar">
                    <input id="searchUser" type="search" placeholder="Nome, email ou contacto..." />
                    <select id="filterRole">
                        <option value="">Todos os perfis</option>
                        <option value="1">Administrador</option>
                        <option value="2">Guia</option>
                        <option value="0">Cliente</option>
                    </select>
                    <button id="btnNovoUser" class="btn btn-accent">+ Novo Utilizador</button>
                </div>
            </div>
            <div class="table-wrap">
                <table>
                    <thead><tr><th>ID</th><th>Nome</th><th>Email</th><th>Contacto</th><th>Perfil</th><th>Atividade</th><th>Ações</th></tr></thead>
                    <tbody id="usersTbody"></tbody>
                </table>
            </div>
        </div>
    `;

    const paint = () => {
        const q = document.getElementById('searchUser').value.toLowerCase();
        const role = document.getElementById('filterRole').value;
        const filtrados = users.filter((u) => {
            const matchQ =
                !q ||
                u.nome.toLowerCase().includes(q) ||
                u.email.toLowerCase().includes(q) ||
                u.contacto.toLowerCase().includes(q);
            const matchR = role === '' || String(u.role) === role;
            return matchQ && matchR;
        });

        const tbody = document.getElementById('usersTbody');
        tbody.innerHTML = filtrados
            .map(
                (u) => `
            <tr>
                <td>#${u.id}</td>
                <td><strong>${escapeHtml(u.nome)}</strong></td>
                <td>${escapeHtml(u.email)}</td>
                <td>${escapeHtml(u.contacto)}</td>
                <td>${roleBadge(u.role)}</td>
                <td><small>${u._count?.roteiro_compras ?? 0} res. · ${u._count?.avaliacoes ?? 0} aval.</small></td>
                <td class="actions-cell">
                    <button class="btn btn-secondary btn-sm" data-edit-user="${u.id}">Editar</button>
                    ${u.id !== state.user.id ? `<button class="btn btn-danger btn-sm" data-del-user="${u.id}">Eliminar</button>` : ''}
                </td>
            </tr>`
            )
            .join('');

        tbody.querySelectorAll('[data-edit-user]').forEach((b) =>
            b.addEventListener('click', () => openUserModal(users.find((x) => x.id === Number(b.dataset.editUser))))
        );
        tbody.querySelectorAll('[data-del-user]').forEach((b) =>
            b.addEventListener('click', async () => {
                if (!confirm('Eliminar este utilizador? Todas as suas reservas e avaliações também serão apagadas.')) return;
                try {
                    await apiFetch(`/api/users/${b.dataset.delUser}`, { method: 'DELETE' });
                    toast('Utilizador eliminado.', 'success');
                    renderUsers();
                } catch (err) {
                    toast(err.message, 'error');
                }
            })
        );
    };

    document.getElementById('searchUser').addEventListener('input', paint);
    document.getElementById('filterRole').addEventListener('change', paint);
    document.getElementById('btnNovoUser').addEventListener('click', () => openUserModal(null));
    paint();
}

function openUserModal(user) {
    const isEdit = Boolean(user);
    openModal({
        title: isEdit ? `Editar Utilizador #${user.id}` : 'Novo Utilizador',
        bodyHtml: `
            <div class="form-group">
                <label for="uNome">Nome</label>
                <input id="uNome" required value="${escapeHtml(user?.nome || '')}" />
            </div>
            <div class="form-row">
                <div class="form-group">
                    <label for="uEmail">Email</label>
                    <input id="uEmail" type="email" required value="${escapeHtml(user?.email || '')}" />
                </div>
                <div class="form-group">
                    <label for="uContacto">Contacto</label>
                    <input id="uContacto" required value="${escapeHtml(user?.contacto || '')}" />
                </div>
            </div>
            <div class="form-row">
                <div class="form-group">
                    <label for="uRole">Perfil</label>
                    <select id="uRole">
                        <option value="0" ${(user?.role ?? 0) === 0 ? 'selected' : ''}>0 — Cliente</option>
                        <option value="1" ${user?.role === 1 ? 'selected' : ''}>1 — Administrador</option>
                        <option value="2" ${user?.role === 2 ? 'selected' : ''}>2 — Guia</option>
                    </select>
                </div>
                <div class="form-group">
                    <label for="uPass">${isEdit ? 'Nova Password (opcional)' : 'Password'}</label>
                    <input id="uPass" type="password" ${isEdit ? '' : 'required'} placeholder="${isEdit ? 'Deixar vazio para manter' : 'Mín. 4 caracteres'}" />
                </div>
            </div>
        `,
        footerHtml: `
            <button class="btn btn-secondary" id="cancelModal">Cancelar</button>
            <button class="btn btn-primary" id="saveUser">${isEdit ? 'Guardar' : 'Criar'}</button>
        `,
    });
    document.getElementById('cancelModal').addEventListener('click', closeModal);
    document.getElementById('saveUser').addEventListener('click', async () => {
        const password = document.getElementById('uPass').value;
        const payload = {
            nome: document.getElementById('uNome').value.trim(),
            email: document.getElementById('uEmail').value.trim(),
            contacto: document.getElementById('uContacto').value.trim(),
            role: Number(document.getElementById('uRole').value),
            ...(password ? { password } : {}),
        };
        try {
            const salvo = await apiFetch(isEdit ? `/api/users/${user.id}` : '/api/users', {
                method: isEdit ? 'PUT' : 'POST',
                body: JSON.stringify(payload),
            });
            if (isEdit && user.id === state.user.id && salvo) {
                state.user = { ...state.user, ...salvo };
                sessionStorage.setItem(USER_KEY, JSON.stringify(state.user));
                document.getElementById('adminName').textContent = state.user.nome;
                document.getElementById('adminEmail').textContent = state.user.email;
            }
            closeModal();
            toast(isEdit ? 'Utilizador atualizado!' : 'Utilizador criado!', 'success');
            renderUsers();
        } catch (err) {
            toast(err.message, 'error');
        }
    });
}

// =============================================================================
// 9. O MEU PERFIL — Alterar dados do utilizador autenticado (PUT /api/auth/me)
// =============================================================================
async function openMyProfileModal() {
    let perfil = state.user;
    try {
        const res = await apiFetch('/api/auth/me');
        if (res?.utilizador) perfil = res.utilizador;
    } catch {
        // usa estado atual em caso de falha temporária
    }

    openModal({
        title: 'O Meu Perfil — Alterar Dados',
        bodyHtml: `
            <div class="form-group">
                <label for="meNome">Nome</label>
                <input id="meNome" required value="${escapeHtml(perfil?.nome || '')}" />
            </div>
            <div class="form-row">
                <div class="form-group">
                    <label for="meEmail">Email</label>
                    <input id="meEmail" type="email" required value="${escapeHtml(perfil?.email || '')}" />
                </div>
                <div class="form-group">
                    <label for="meContacto">Contacto</label>
                    <input id="meContacto" required value="${escapeHtml(perfil?.contacto || '')}" />
                </div>
            </div>

            <div class="points-builder">
                <div class="points-builder-header">
                    <strong>Alterar Palavra-passe (opcional)</strong>
                </div>
                <p class="points-builder-hint">
                    Deixa estes campos vazios se quiseres manter a palavra-passe atual.
                </p>
                <div class="form-group">
                    <label for="mePassAtual">Palavra-passe Atual</label>
                    <input id="mePassAtual" type="password" autocomplete="current-password" placeholder="Obrigatória para alterar a password" />
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label for="mePassNova">Nova Palavra-passe</label>
                        <input id="mePassNova" type="password" autocomplete="new-password" placeholder="Mín. 4 caracteres" />
                    </div>
                    <div class="form-group">
                        <label for="mePassConf">Confirmar Nova</label>
                        <input id="mePassConf" type="password" autocomplete="new-password" placeholder="Repete a nova password" />
                    </div>
                </div>
            </div>
        `,
        footerHtml: `
            <button class="btn btn-secondary" id="cancelModal">Cancelar</button>
            <button class="btn btn-primary" id="saveMyProfile">Guardar Alterações</button>
        `,
    });

    document.getElementById('cancelModal').addEventListener('click', closeModal);
    document.getElementById('saveMyProfile').addEventListener('click', async () => {
        const nome = document.getElementById('meNome').value.trim();
        const email = document.getElementById('meEmail').value.trim();
        const contacto = document.getElementById('meContacto').value.trim();
        const passwordAtual = document.getElementById('mePassAtual').value;
        const novaPassword = document.getElementById('mePassNova').value;
        const confPassword = document.getElementById('mePassConf').value;

        if (!nome || !email || !contacto) {
            toast('Nome, email e contacto são obrigatórios.', 'error');
            return;
        }

        if (novaPassword || confPassword) {
            if (!passwordAtual) {
                toast('Indica a palavra-passe atual para poderes alterá-la.', 'error');
                return;
            }
            if (novaPassword !== confPassword) {
                toast('A nova palavra-passe e a confirmação não coincidem.', 'error');
                return;
            }
        }

        const payload = {
            nome,
            email,
            contacto,
            ...(novaPassword ? { passwordAtual, novaPassword } : {}),
        };

        try {
            const dados = await apiFetch('/api/auth/me', {
                method: 'PUT',
                body: JSON.stringify(payload),
            });

            if (dados?.token) {
                state.token = dados.token;
                sessionStorage.setItem(TOKEN_KEY, dados.token);
            }
            if (dados?.utilizador) {
                state.user = dados.utilizador;
                sessionStorage.setItem(USER_KEY, JSON.stringify(dados.utilizador));
                document.getElementById('adminName').textContent = dados.utilizador.nome;
                document.getElementById('adminEmail').textContent = dados.utilizador.email;
            }

            closeModal();
            toast('Os teus dados foram atualizados com sucesso!', 'success');
            if (state.section === 'users') renderUsers();
        } catch (err) {
            toast(err.message, 'error');
        }
    });
}

init();
