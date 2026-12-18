import { useState } from 'react'
import Modal, { Field, inputClass } from './Modal.jsx'
import { IDEA_STATUSES, IDEA_TYPES } from '../data/sampleData.js'

const STATUS_STYLE = {
  아이디어: { dot: 'bg-amber-400', head: 'bg-amber-50 text-amber-800', icon: '💭' },
  '초고 작성중': { dot: 'bg-sky-500', head: 'bg-sky-50 text-sky-800', icon: '✍️' },
  완료: { dot: 'bg-emerald-500', head: 'bg-emerald-50 text-emerald-800', icon: '✅' },
}
const TYPE_STYLE = {
  강의안: 'bg-indigo-100 text-indigo-700',
  유튜브: 'bg-rose-100 text-rose-700',
  '논문 초고': 'bg-violet-100 text-violet-700',
}

const today = () => new Date().toISOString().slice(0, 10)
const emptyForm = { title: '', type: '강의안', status: '아이디어', memo: '' }

export default function IdeasTab({ items, search, isAdmin, loading, onAdd, onUpdate, onDelete }) {
  const [typeFilter, setTypeFilter] = useState('전체')
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)

  const q = search.trim().toLowerCase()
  const filtered = items.filter(
    (i) =>
      (typeFilter === '전체' || i.type === typeFilter) &&
      (!q || (i.title || '').toLowerCase().includes(q) || (i.memo || '').toLowerCase().includes(q)),
  )

  const openNew = (status = '아이디어') => {
    setForm({ ...emptyForm, status })
    setEditing('new')
  }
  const openEdit = (item) => {
    setForm({ title: item.title, type: item.type, status: item.status, memo: item.memo || '' })
    setEditing(item)
  }

  const save = async (e) => {
    e.preventDefault()
    if (saving) return
    setSaving(true)
    try {
      const data = {
        title: form.title.trim(),
        type: form.type,
        status: form.status,
        memo: form.memo.trim(),
        updatedAt: today(),
      }
      if (editing === 'new') await onAdd(data)
      else await onUpdate(editing.id, data)
      setEditing(null)
    } finally {
      setSaving(false)
    }
  }

  const moveStatus = async (item, dir) => {
    const idx = IDEA_STATUSES.indexOf(item.status) + dir
    if (idx < 0 || idx >= IDEA_STATUSES.length) return
    await onUpdate(item.id, { status: IDEA_STATUSES[idx], updatedAt: today() })
  }

  const remove = async (item) => {
    if (window.confirm(`“${item.title}”을(를) 삭제할까요?`)) {
      await onDelete(item.id)
    }
  }

  return (
    <section>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {['전체', ...IDEA_TYPES].map((t) => (
            <button
              key={t}
              onClick={() => setTypeFilter(t)}
              className={`rounded-full px-3 py-1 text-sm font-medium transition ${
                typeFilter === t ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
        {isAdmin && (
          <button
            onClick={() => openNew()}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
          >
            ＋ 새 아이디어 작성
          </button>
        )}
      </div>

      {loading ? (
        <div className="grid gap-5 md:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-slate-100/60" />
          ))}
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-3">
          {IDEA_STATUSES.map((status) => {
            const col = filtered.filter((i) => i.status === status)
            const s = STATUS_STYLE[status]
            return (
              <div key={status} className="flex flex-col rounded-2xl border border-slate-200 bg-slate-100/60">
                <div className={`flex items-center justify-between rounded-t-2xl px-4 py-3 ${s.head}`}>
                  <span className="flex items-center gap-2 text-sm font-bold">
                    <span className={`h-2.5 w-2.5 rounded-full ${s.dot}`} />
                    {s.icon} {status}
                  </span>
                  <span className="rounded-full bg-white/70 px-2 text-xs font-semibold">{col.length}</span>
                </div>
                <div className="flex flex-1 flex-col gap-3 p-3">
                  {col.length === 0 && !isAdmin && (
                    <div className="py-8 text-center text-xs text-slate-400">등록된 항목이 없습니다.</div>
                  )}
                  {col.map((item) => (
                    <div key={item.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:shadow-md">
                      <div className="mb-2 flex items-center justify-between">
                        <span className={`rounded px-2 py-0.5 text-xs font-semibold ${TYPE_STYLE[item.type] || 'bg-slate-100 text-slate-700'}`}>
                          {item.type}
                        </span>
                        <span className="text-xs text-slate-400">{item.updatedAt}</span>
                      </div>
                      <h4 className="mb-1.5 text-sm font-bold leading-snug text-slate-900">{item.title}</h4>
                      {item.memo && <p className="mb-3 whitespace-pre-line text-xs leading-relaxed text-slate-600">{item.memo}</p>}
                      {isAdmin && (
                        <div className="flex items-center justify-between border-t border-slate-100 pt-2">
                          <div className="flex gap-1">
                            <button
                              disabled={status === IDEA_STATUSES[0]}
                              onClick={() => moveStatus(item, -1)}
                              className="rounded px-2 py-1 text-xs text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                              title="이전 단계로"
                            >
                              ◀
                            </button>
                            <button
                              disabled={status === IDEA_STATUSES[IDEA_STATUSES.length - 1]}
                              onClick={() => moveStatus(item, 1)}
                              className="rounded px-2 py-1 text-xs text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                              title="다음 단계로"
                            >
                              ▶
                            </button>
                          </div>
                          <div className="flex gap-1">
                            <button onClick={() => openEdit(item)} className="rounded px-2 py-1 text-xs text-slate-600 hover:bg-slate-100">
                              수정
                            </button>
                            <button onClick={() => remove(item)} className="rounded px-2 py-1 text-xs text-rose-600 hover:bg-rose-50">
                              삭제
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                  {isAdmin && (
                    <button
                      onClick={() => openNew(status)}
                      className="rounded-xl border-2 border-dashed border-slate-300 py-2 text-sm text-slate-400 transition hover:border-indigo-300 hover:text-indigo-600"
                    >
                      ＋ 추가
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {isAdmin && editing && (
        <Modal title={editing === 'new' ? '새 콘텐츠 아이디어' : '아이디어·초고 수정'} onClose={() => setEditing(null)}>
          <form onSubmit={save} className="space-y-4">
            <Field label="제목 *">
              <input required className={inputClass} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="콘텐츠 종류">
                <select className={inputClass} value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                  {IDEA_TYPES.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </Field>
              <Field label="진행 상태">
                <select className={inputClass} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                  {IDEA_STATUSES.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </Field>
            </div>
            <Field label="메모 · 초고 내용">
              <textarea rows={8} className={inputClass} value={form.memo} onChange={(e) => setForm({ ...form, memo: e.target.value })} />
            </Field>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditing(null)} className="rounded-lg px-4 py-2 text-sm text-slate-600 hover:bg-slate-100">
                취소
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {saving ? '저장 중...' : '저장'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </section>
  )
}
