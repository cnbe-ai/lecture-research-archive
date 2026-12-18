import { useMemo, useState } from 'react'
import Modal, { Field, inputClass } from './Modal.jsx'

const TAG_COLORS = [
  'bg-indigo-50 text-indigo-700 ring-indigo-200',
  'bg-emerald-50 text-emerald-700 ring-emerald-200',
  'bg-amber-50 text-amber-700 ring-amber-200',
  'bg-rose-50 text-rose-700 ring-rose-200',
  'bg-sky-50 text-sky-700 ring-sky-200',
  'bg-violet-50 text-violet-700 ring-violet-200',
]
const tagColor = (tag) => {
  let h = 0
  for (const ch of tag) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return TAG_COLORS[h % TAG_COLORS.length]
}

const emptyForm = { title: '', summary: '', tags: '', link: '', year: new Date().getFullYear(), type: '논문' }

export default function ResearchTab({ items, search, isAdmin, loading, onAdd, onUpdate, onDelete }) {
  const [selectedTag, setSelectedTag] = useState(null)
  const [editing, setEditing] = useState(null) // null | 'new' | item
  const [form, setForm] = useState(emptyForm)
  const [deleting, setDeleting] = useState(null)
  const [saving, setSaving] = useState(false)

  const allTags = useMemo(() => [...new Set(items.flatMap((i) => i.tags || []))].sort(), [items])

  const filtered = items.filter((i) => {
    const q = search.trim().toLowerCase()
    const tags = i.tags || []
    const matchSearch =
      !q ||
      (i.title || '').toLowerCase().includes(q) ||
      (i.summary || '').toLowerCase().includes(q) ||
      tags.some((t) => t.toLowerCase().includes(q.replace('#', '')))
    const matchTag = !selectedTag || tags.includes(selectedTag)
    return matchSearch && matchTag
  })

  const openNew = () => {
    setForm(emptyForm)
    setEditing('new')
  }
  const openEdit = (item) => {
    setForm({ ...item, tags: (item.tags || []).map((t) => '#' + t).join(' ') })
    setEditing(item)
  }

  const save = async (e) => {
    e.preventDefault()
    if (saving) return
    setSaving(true)
    try {
      const tags = form.tags
        .split(/[\s,]+/)
        .map((t) => t.replace(/^#/, '').trim())
        .filter(Boolean)
      const data = {
        title: form.title.trim(),
        summary: form.summary.trim(),
        type: form.type,
        year: Number(form.year) || '',
        tags,
        link: form.link.trim(),
      }
      if (editing === 'new') {
        await onAdd(data)
      } else {
        await onUpdate(editing.id, data)
      }
      setEditing(null)
    } finally {
      setSaving(false)
    }
  }

  const confirmDelete = async () => {
    if (!deleting || saving) return
    setSaving(true)
    try {
      await onDelete(deleting.id)
      setDeleting(null)
    } finally {
      setSaving(false)
    }
  }

  return (
    <section>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-sm font-medium text-slate-500">태그 필터</span>
          <button
            onClick={() => setSelectedTag(null)}
            className={`rounded-full px-3 py-1 text-sm font-medium transition ${
              !selectedTag ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100'
            }`}
          >
            전체
          </button>
          {allTags.map((tag) => (
            <button
              key={tag}
              onClick={() => setSelectedTag(tag === selectedTag ? null : tag)}
              className={`rounded-full px-3 py-1 text-sm font-medium transition ${
                selectedTag === tag
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100'
              }`}
            >
              #{tag}
            </button>
          ))}
        </div>
        {isAdmin && (
          <button
            onClick={openNew}
            className="shrink-0 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
          >
            ＋ 새 자료 추가
          </button>
        )}
      </div>

      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-56 animate-pulse rounded-2xl border border-slate-200 bg-white p-5" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-slate-200 py-16 text-center text-slate-400">
          {items.length === 0 ? '등록된 연구 자료가 아직 없습니다.' : '조건에 맞는 자료가 없습니다.'}
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => (
            <article
              key={item.id}
              className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg"
            >
              <div className="mb-2 flex items-center justify-between text-xs text-slate-400">
                <span className="rounded bg-slate-100 px-2 py-0.5 font-medium text-slate-600">{item.type}</span>
                <span>{item.year}</span>
              </div>
              <h3 className="mb-2 text-base font-bold leading-snug text-slate-900">{item.title}</h3>
              <p className="mb-4 line-clamp-4 flex-1 text-sm leading-relaxed text-slate-600">{item.summary}</p>
              <div className="mb-4 flex flex-wrap gap-1.5">
                {(item.tags || []).map((tag) => (
                  <button
                    key={tag}
                    onClick={() => setSelectedTag(tag)}
                    className={`rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ${tagColor(tag)}`}
                  >
                    #{tag}
                  </button>
                ))}
              </div>
              {(item.link || isAdmin) && (
                <div className="flex items-center gap-2 border-t border-slate-100 pt-4">
                  {item.link && (
                    <a
                      href={item.link}
                      target="_blank"
                      rel="noreferrer"
                      className="flex-1 rounded-lg bg-slate-900 px-3 py-2 text-center text-sm font-medium text-white transition hover:bg-slate-700"
                    >
                      🔗 자료 열기
                    </a>
                  )}
                  {isAdmin && (
                    <>
                      <button
                        onClick={() => openEdit(item)}
                        className="rounded-lg px-3 py-2 text-sm text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"
                      >
                        수정
                      </button>
                      <button
                        onClick={() => setDeleting(item)}
                        className="rounded-lg px-3 py-2 text-sm text-rose-600 ring-1 ring-rose-200 hover:bg-rose-50"
                      >
                        삭제
                      </button>
                    </>
                  )}
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      {isAdmin && editing && (
        <Modal title={editing === 'new' ? '새 연구 자료 추가' : '연구 자료 수정'} onClose={() => setEditing(null)}>
          <form onSubmit={save} className="space-y-4">
            <Field label="제목 *">
              <input required className={inputClass} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </Field>
            <Field label="요약">
              <textarea rows={4} className={inputClass} value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="자료 유형">
                <select className={inputClass} value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                  {['논문', '강의자료', '학회발표', '보고서', '기타'].map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </Field>
              <Field label="연도">
                <input type="number" className={inputClass} value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })} />
              </Field>
            </div>
            <Field label="태그 (띄어쓰기로 구분, 예: #물리교육 #AI융합)">
              <input className={inputClass} value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} />
            </Field>
            <Field label="외부 파일/논문 링크">
              <input type="url" placeholder="https://" className={inputClass} value={form.link} onChange={(e) => setForm({ ...form, link: e.target.value })} />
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

      {isAdmin && deleting && (
        <Modal title="자료 삭제" onClose={() => setDeleting(null)}>
          <p className="mb-6 text-sm text-slate-600">
            <b className="text-slate-900">“{deleting.title}”</b> 자료를 삭제할까요?
          </p>
          <div className="flex justify-end gap-2">
            <button onClick={() => setDeleting(null)} className="rounded-lg px-4 py-2 text-sm text-slate-600 hover:bg-slate-100">
              취소
            </button>
            <button
              onClick={confirmDelete}
              disabled={saving}
              className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
            >
              {saving ? '삭제 중...' : '삭제'}
            </button>
          </div>
        </Modal>
      )}
    </section>
  )
}
