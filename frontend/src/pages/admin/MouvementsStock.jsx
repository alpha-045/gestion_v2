import { useEffect, useMemo, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, Calendar, Search, X, FileDown, Info, ChevronRight } from "lucide-react";
import { CSVLink } from "react-csv";
import { useOutletContext } from "react-router-dom";
import { apiFetch } from "../../lib/api";
import "../../styles/mouvements-stock.css";

export default function MouvementsStock() {
  const outlet = useOutletContext() || {};
  const search = (outlet.search || "").toString();
  const setSearch =
    typeof outlet.setSearch === "function" ? outlet.setSearch : () => {};

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [filterType, setFilterType] = useState('all');
  const [filterPeriod, setFilterPeriod] = useState('all');
  const [selected, setSelected] = useState(null);

  async function loadAll() {
    setLoading(true);
    setError("");
    try {
      const res = await apiFetch("/api/mouvements_stock?per_page=1000");
      const data = Array.isArray(res?.data) ? res.data : res?.data?.data || [];
      setItems(data);
    } catch (e) {
      setError(e?.message || "Erreur lors du chargement des mouvements");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const now = new Date();
    
    return items.filter((m) => {
      // Search
      const articleNom = (m?.article?.nom || "").toLowerCase();
      const code = (m?.article?.code_article || "").toLowerCase();
      const matchSearch = !q || articleNom.includes(q) || code.includes(q);
      
      // Type Tab Filter
      let matchType = true;
      if (filterType === 'entree') matchType = m.type_mouvement === 'entree';
      else if (filterType === 'sortie') matchType = m.type_mouvement === 'sortie';
      else if (filterType === 'retour') matchType = m.motif === 'retour';
      else if (filterType === 'ajustement') matchType = m.motif === 'ajustement';
      
      // Period Filter
      let matchPeriod = true;
      const mDate = new Date(m.created_at);
      if (filterPeriod === 'today') {
        matchPeriod = mDate.toDateString() === now.toDateString();
      } else if (filterPeriod === 'yesterday') {
        const yesterday = new Date();
        yesterday.setDate(now.getDate() - 1);
        matchPeriod = mDate.toDateString() === yesterday.toDateString();
      } else if (filterPeriod === 'week') {
        const weekAgo = new Date();
        weekAgo.setDate(now.getDate() - 7);
        matchPeriod = mDate >= weekAgo;
      } else if (filterPeriod === 'month') {
        const monthAgo = new Date();
        monthAgo.setMonth(now.getMonth() - 1);
        matchPeriod = mDate >= monthAgo;
      }
      
      return matchSearch && matchType && matchPeriod;
    });
  }, [items, search, filterType, filterPeriod]);

  const grouped = useMemo(() => {
    const groups = {};
    filtered.forEach(m => {
      const date = new Date(m.created_at).toDateString();
      if (!groups[date]) groups[date] = [];
      groups[date].push(m);
    });
    return Object.entries(groups).sort((a, b) => new Date(b[0]) - new Date(a[0]));
  }, [filtered]);

  const stats = useMemo(() => {
    let entree = 0;
    let sortie = 0;
    for (const m of filtered) {
      if (m?.type_mouvement === "entree") entree += Number(m.quantite || 0);
      if (m?.type_mouvement === "sortie") sortie += Number(m.quantite || 0);
    }
    return { count: filtered.length, entree, sortie };
  }, [filtered]);

  return (
    <div className="content movements-page">
      <div className="movements-shell">
        <div className="movements-head">
          <div>
            <div className="movements-title">
              Historique des Mouvements — سجل التحركات
            </div>
            <div className="movements-subtitle">
              Historique complet des entrées et sorties de stock
            </div>
          </div>

          <div className="movements-head-actions">
            <button
              className="primary"
              type="button"
              onClick={loadAll}
              disabled={loading}
            >
              Actualiser
            </button>
          </div>
        </div>

        <div className="movements-toolbar">
          <div className="movements-toolbar-left">
            <div className="movements-search">
              <Search size={16} color="#94a3b8" />
              <input
                className="movements-search-input"
                placeholder="Rechercher (article, code)…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select
              className="movements-select"
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              style={{ minWidth: '150px' }}
            >
              <option value="all">Tous les types</option>
              <option value="entree">Entrée 🟢</option>
              <option value="sortie">Sortie 🔴</option>
              <option value="retour">Retour 🔵</option>
              <option value="ajustement">Ajustement 🟡</option>
            </select>

            <select
              className="movements-select"
              value={filterPeriod}
              onChange={(e) => setFilterPeriod(e.target.value)}
            >
              <option value="all">Toute la période</option>
              <option value="today">Aujourd'hui</option>
              <option value="yesterday">Hier</option>
              <option value="week">7 derniers jours</option>
              <option value="month">30 derniers jours</option>
            </select>
          </div>

          <div className="movements-toolbar-right">
            <button className="btn-ghost" style={{ marginRight: '10px' }}>
              <CSVLink 
                data={filtered.map(m => ({
                  ID: m.id,
                  Date: m.created_at,
                  Article: m.article?.nom,
                  Code: m.article?.code_article,
                  Type: m.type_mouvement,
                  Motif: m.motif,
                  Quantité: m.quantite,
                  Utilisateur: m.utilisateur?.nom,
                  Note: m.note
                }))}
                filename={`mouvements_${new Date().toISOString().split('T')[0]}.csv`}
                style={{ color: 'inherit', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '6px' }}
              >
                <FileDown size={16} /> Exporter
              </CSVLink>
            </button>
          </div>
        </div>

        {error ? <div className="movements-error">{error}</div> : null}

        {loading ? (
          <div className="movements-loading">
            <div className="movements-loading-spinner" />
            Chargement…
          </div>
        ) : (
          <div className="movements-body">
            <div className="movements-table-card">
              <div className="movements-table-wrap">
                <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
                  {grouped.map(([date, group]) => (
                    <div key={date}>
                      <div className="group-header">
                        <Calendar size={14} />
                        {new Date(date).toLocaleDateString('fr-FR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                      </div>
                      <table className="movements-table">
                        <thead>
                          <tr>
                            <th>Heure</th>
                            <th>Article</th>
                            <th>Motif</th>
                            <th>Quantité</th>
                            <th>Note</th>
                            <th style={{ width: '40px' }}></th>
                          </tr>
                        </thead>
                        <tbody>
                          {group.map((m) => (
                            <tr
                              key={m.id}
                              className={m.type_mouvement === "entree" ? "row-entree" : "row-sortie"}
                              onClick={() => setSelected(m)}
                              style={{ cursor: 'pointer' }}
                            >
                              <td>
                                <div className="date-sub">
                                  {new Date(m.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                                </div>
                              </td>
                              <td>
                                <div className="article-cell">
                                  <div className="article-nom">{m?.article?.nom}</div>
                                  <div className="article-code">{m?.article?.code_article}</div>
                                </div>
                              </td>
                              <td>
                                <span className={`badge-mouv ${m.type_mouvement === "entree" ? "mouv-in" : "mouv-out"}`}>
                                  {m.motif}
                                </span>
                              </td>
                              <td className="qty-cell">
                                <span className={m.type_mouvement === "entree" ? "text-success" : "text-danger"} style={{ fontWeight: 800 }}>
                                  {m.type_mouvement === "entree" ? "+" : "-"}
                                  {Number(m.quantite).toFixed(3)}
                                </span>
                              </td>
                              <td className="note-cell">
                                {m.note || <span className="text-muted">—</span>}
                              </td>
                              <td>
                                <ChevronRight size={16} color="#cbd5e1" />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
        <div className="movements-footer">
          <div className="stat-card">
            <div className="stat-card-label">Total Mouvements</div>
            <div className="stat-card-value">{stats.count}</div>
          </div>
          <div className="stat-card">
            <div className="stat-card-label" style={{ color: '#22c55e' }}>Total Entrées (+)</div>
            <div className="stat-card-value" style={{ color: '#22c55e' }}>{stats.entree.toFixed(3)}</div>
          </div>
          <div className="stat-card">
            <div className="stat-card-label" style={{ color: '#ef4444' }}>Total Sorties (-)</div>
            <div className="stat-card-value" style={{ color: '#ef4444' }}>{stats.sortie.toFixed(3)}</div>
          </div>
        </div>

        {selected && (
          <div className="modal-overlay" onClick={() => setSelected(null)}>
            <div className="modal" onClick={e => e.stopPropagation()} style={{ width: '450px' }}>
              <div className="modal-head">
                <div className="modal-title"><Info size={18} /> Détails du mouvement</div>
                <button className="modal-x" onClick={() => setSelected(null)}><X size={20} /></button>
              </div>
              <div className="modal-body">
                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                  <div className="detail-item">
                    <div className="detail-item-label">Article</div>
                    <div className="detail-item-value">{selected.article?.nom} ({selected.article?.code_article})</div>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                    <div className="detail-item">
                      <div className="detail-item-label">Type</div>
                      <div className="detail-item-value" style={{ color: selected.type_mouvement === 'entree' ? '#22c55e' : '#ef4444' }}>
                        {selected.type_mouvement.toUpperCase()}
                      </div>
                    </div>
                    <div className="detail-item">
                      <div className="detail-item-label">Motif</div>
                      <div className="detail-item-value">{selected.motif}</div>
                    </div>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                    <div className="detail-item">
                      <div className="detail-item-label">Quantité</div>
                      <div className="detail-item-value" style={{ fontSize: '18px' }}>{selected.quantite}</div>
                    </div>
                    <div className="detail-item">
                      <div className="detail-item-label">Utilisateur</div>
                      <div className="detail-item-value">{selected.utilisateur?.nom || 'Système'}</div>
                    </div>
                  </div>
                  {selected.fournisseur && (
                    <div className="detail-item">
                      <div className="detail-item-label">Fournisseur</div>
                      <div className="detail-item-value">{selected.fournisseur.nom}</div>
                    </div>
                  )}
                  <div className="detail-item">
                    <div className="detail-item-label">Date & Heure</div>
                    <div className="detail-item-value">{new Date(selected.created_at).toLocaleString()}</div>
                  </div>
                  <div className="detail-item">
                    <div className="detail-item-label">Note</div>
                    <div className="detail-note-box">
                      {selected.note || 'Aucune note'}
                    </div>
                  </div>
                </div>
              </div>
              <div className="modal-foot">
                <button className="btn-ghost" onClick={() => setSelected(null)}>Fermer</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
