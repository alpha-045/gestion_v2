import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { FolderTree, Pencil, Plus, Trash2, X } from 'lucide-react'
import { apiFetch } from '../../lib/api'
import Alert from '../../components/Alert'
import '../../styles/categories.css'

const COUNT_KEY = 'gs_category_count'

function getMap(key) {
  const raw = localStorage.getItem(key)
  if (!raw) return {}
  try {
    return JSON.parse(raw)
  } catch {
    return {}
  }
}

function setMap(key, value) {
  localStorage.setItem(key, JSON.stringify(value))
}

function CategoryModal({ open, mode = 'create', initialValues, onClose, onSubmit }) {
  const [nameAr, setNameAr] = useState(() => initialValues?.name_ar ?? '')
  const [nameFr, setNameFr] = useState(() => initialValues?.name_fr ?? '')
  const [file, setFile] = useState(null)

  if (!open) return null

  function submit(e) {
    e.preventDefault()
    if (!(nameAr.trim() || nameFr.trim())) return
    if (mode !== 'edit' && !file) return
    onSubmit({ 
      name_ar: nameAr.trim(),
      name_fr: nameFr.trim(),
      file 
    })
  }

  return (
    <div className="modal-overlay" onMouseDown={onClose}>
      <div className="modal" onMouseDown={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div className="modal-title">{mode === 'edit' ? 'Modifier une Famille de Catégories' : 'Ajouter une Famille de Catégories'}</div>
          <button className="modal-x" type="button" onClick={onClose} aria-label="Fermer">
            <X size={18} />
          </button>
        </div>
        <form className="modal-body" onSubmit={submit}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
           
            <label className="form-label">
              Nom (Français)
              <input className="form-input" value={nameFr} onChange={(e) => setNameFr(e.target.value)} placeholder="Ex: Epicerie" />
            </label>
             <label className="form-label">
              Nom (Arabe)
              <input className="form-input" value={nameAr} onChange={(e) => setNameAr(e.target.value)} placeholder=" مثال :بقالة" dir="rtl" />
            </label>
          </div>
          {mode === 'edit' && initialValues?.image ? (
            <div className="cat-image-preview">
              <img src={initialValues.image} alt={initialValues.nom || 'Catégorie'} />
            </div>
          ) : null}
          <label className="form-label">
            Image
            <input className="form-input" type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] || null)} />
          </label>
          <div className="modal-foot">
            <button className="btn-ghost" type="button" onClick={onClose}>
              Annuler
            </button>
            <button className="btn-primary" type="submit" disabled={!(nameAr.trim() || nameFr.trim()) || (mode !== 'edit' && !file)}>
              {mode === 'edit' ? 'Enregistrer' : 'Ajouter'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default function Categories() {
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [editing, setEditing] = useState(null)

  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const errTimerRef = useRef(null)

  function showTempError(message) {
    const msg = (message || '').toString()
    if (!msg) return
    setError(msg)
    if (errTimerRef.current) window.clearTimeout(errTimerRef.current)
    errTimerRef.current = window.setTimeout(() => setError(''), 3800)
  }

  async function load() {
    setError('')
    setLoading(true)
    try {
      const res = await apiFetch('/api/categories?per_page=1000')
      const items = Array.isArray(res?.data) ? res.data : res?.data?.data || []

      const countMap = getMap(COUNT_KEY)

      const nextCount = { ...countMap }

      for (const c of items) {
        if (nextCount[c.id] == null) nextCount[c.id] = Math.floor(Math.random() * 70) + 5
      }

      setMap(COUNT_KEY, nextCount)

      setCategories(
        items.map((c) => ({
          id: c.id,
          nom: c.nom,
          name_ar: c.name_ar,
          name_fr: c.name_fr,
          image: c.image || null,
          produits: nextCount[c.id],
        }))
      )
    } catch (e) {
      setError(e?.message || 'Erreur')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  useEffect(() => {
    return () => {
      if (errTimerRef.current) window.clearTimeout(errTimerRef.current)
    }
  }, [])

  const totals = useMemo(() => {
    const totalCategories = categories.length
    const totalProduits = categories.reduce((sum, c) => sum + c.produits, 0)
    return { totalCategories, totalProduits }
  }, [categories])

  async function addCategory(values) {
    const form = new FormData()
    form.append('name_ar', values.name_ar)
    form.append('name_fr', values.name_fr)
    form.append('description', '')
    form.append('image', values.file)

    const countMap = getMap(COUNT_KEY)
    setMap(COUNT_KEY, countMap)

    setOpen(false)
    await apiFetch('/api/categories', {
      method: 'POST',
      body: form,
    })
    await load()
  }

  async function updateCategory(values) {
    if (!editing?.id) return
    try {
      const form = new FormData()
      form.append('_method', 'PUT')
      form.append('name_ar', values.name_ar)
      form.append('name_fr', values.name_fr)
      form.append('description', '')
      if (values.file) form.append('image', values.file)

      await apiFetch(`/api/categories/${editing.id}`, {
        method: 'POST',
        body: form,
      })

      setEditOpen(false)
      setEditing(null)
      await load()
    } catch (e) {
      showTempError(e?.message || 'Erreur')
    }
  }

  async function deleteCategory(cat) {
    try {
      await apiFetch(`/api/categories/${cat.id}`, { method: 'DELETE' })
      await load()
    } catch (e) {
      showTempError(e?.message || 'Erreur')
    }
  }

  return (
    <section className="content">
      <div className="page-head">
        <div>
          <div className="page-title page-title-xl">Familles de Catégories</div>
          <div className="page-subtitle">Organiser les produits par familles de catégories</div>
        </div>
        <button className="primary primary-pill" type="button" onClick={() => setOpen(true)}>
          <Plus size={16} />
          Ajouter Famille de Catégories
        </button>
      </div>

      <Alert type="error" message={error} />

      <div className="cat-grid">
      
        {loading ? <div className="products-empty">Loading…</div> : null}
        {!loading &&
          categories.map((c) => (
          <div key={c.id} className="cat-card" onClick={() => navigate(`/admin/categories/${c.id}`)} role="button" tabIndex={0}>
            <div className="cat-top">
              <div className="cat-ico">
                {c.image ? <img className="cat-img" src={c.image} alt={c.nom} /> : <div className="cat-img-fallback">{(c.nom || '?')[0]}</div>}
              </div>
              <div>
                <div className="cat-name">{c.nom}</div>
                {(c.name_ar || c.name_fr) && (
                  <div style={{ fontSize: '11px', color: '#64748b' }}>
                    {c.name_fr} {c.name_ar && `| ${c.name_ar}`}
                  </div>
                )}
                <div className="cat-count">{c.produits} produits</div>
              </div>
            </div>

            <div className="cat-actions" onClick={(e) => e.stopPropagation()}>
              <button
                className="cat-btn"
                type="button"
                onClick={() => {
                  setEditing(c)
                  setEditOpen(true)
                }}
              >
                <Pencil size={16} />
                Modifier
              </button>
              <button
                className="cat-icon-btn"
                type="button"
                onClick={() => navigate(`/admin/categories/${c.id}`)}
                aria-label="Catégories"
              >
                <FolderTree size={16} />
              </button>
              <button className="cat-icon-btn cat-icon-btn-danger" type="button" onClick={() => deleteCategory(c)} aria-label="Supprimer">
                <Trash2 size={16} />
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="cat-stats">
        <div>
          <div className="cat-stats-label">Total Familles de Catégories</div>
          <div className="cat-stats-value">{totals.totalCategories}</div>
        </div>
        <div className="cat-stats-right">
          <div className="cat-stats-label">Total Produits</div>
          <div className="cat-stats-value">{totals.totalProduits}</div>
        </div>
      </div>

      <CategoryModal key={`create-${open ? '1' : '0'}`} open={open} mode="create" onClose={() => setOpen(false)} onSubmit={addCategory} />
      <CategoryModal
        key={`edit-${editOpen ? editing?.id || 'x' : '0'}`}
        open={editOpen}
        mode="edit"
        initialValues={editing}
        onClose={() => {
          setEditOpen(false)
          setEditing(null)
        }}
        onSubmit={updateCategory}
      />
    </section>
  )
}
