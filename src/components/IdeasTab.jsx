import { useState } from 'react'
import Modal, { Field, inputClass } from './Modal.jsx'
import { IDEA_STATUSES, IDEA_TYPES } from '../data/sampleData.js'
import { AI_FORMAT_OPTIONS, generateIdeaWithGemini, getGeminiApiKey } from '../utils/gemini.js'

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
const emptyForm = { title: '', type: '강의안', status: '아이디어', memo: '', tags: '' }

export default function IdeasTab({
  items,
  researchItems,
  search,
  isAdmin,
  loading,
  hasApiKey,
  onOpenAiSettings,
  onAdd,
  onUpdate,
  onDelete,
}) {
  const [typeFilter, setTypeFilter] = useState('전체')
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)

  // AI 생성 패널 상태
  const [aiTopic, setAiTopic] = useState('')
  const [aiFormat, setAiFormat] = useState(AI_FORMAT_OPTIONS[0].label)
  const [aiRefId, setAiRefId] = useState('')
  const [aiGenerating, setAiGenerating] = useState(false)
  const [aiError, setAiError] = useState('')
  const [aiDraft, setAiDraft] = useState(null) // { title, memo, tags, type, status }
  const [aiSaving, setAiSaving] = useState(false)

  const q = search.trim().toLowerCase()
  const filtered = items.filter(
    (i) =>
      (typeFilter === '전체' || i.type === typeFilter) &&
      (!q ||
        (i.title || '').toLowerCase().includes(q) ||
        (i.memo || '').toLowerCase().includes(q) ||
        (i.tags || []).some((t) => t.toLowerCase().includes(q.replace('#', '')))),
  )

  const openNew = (status = '아이디어') => {
    setForm({ ...emptyForm, status })
    setEditing('new')
  }
  const openEdit = (item) => {
    setForm({
      title: item.title,
      type: item.type,
      status: item.status,
      memo: item.memo || '',
      tags: (item.tags || []).map((t) => '#' + t).join(' '),
    })
    setEditing(item)
  }

  const save = async (e) => {
    e.preventDefault()
    if (saving) return
    setSaving(true)
    try {
      const tags = (form.tags || '')
        .split(/[\s,]+/)
        .map((t) => t.replace(/^#/, '').trim())
        .filter(Boolean)
      const data = {
        title: form.title.trim(),
        type: form.type,
        status: form.status,
        memo: form.memo.trim(),
        tags,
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

  const handleGenerateAi = async (e) => {
    e.preventDefault()
    if (aiGenerating) return
    if (!aiTopic.trim()) {
      setAiError('주제 또는 핵심 키워드를 입력해 주세요.')
      return
    }
    setAiError('')
    setAiGenerating(true)
    try {
      const apiKey = getGeminiApiKey()
      const referenceItem = researchItems.find((r) => r.id === aiRefId) || null
      const option = AI_FORMAT_OPTIONS.find((o) => o.label === aiFormat) || AI_FORMAT_OPTIONS[0]
      const generated = await generateIdeaWithGemini({
        apiKey,
        topic: aiTopic,
        formatLabel: option.label,
        referenceItem,
      })
      setAiDraft({
        title: generated.title,
        memo: generated.memo,
        tags: generated.tags,
        type: option.ideaType,
        status: option.defaultStatus,
      })
    } catch (err) {
      setAiError(err.message || 'AI 생성 중 오류가 발생했습니다.')
    } finally {
      setAiGenerating(false)
    }
  }

  const handleSaveAiDraft = async () => {
    if (!aiDraft || aiSaving) return
    setAiSaving(true)
    setAiError('')
    try {
      await onAdd({
        title: aiDraft.title.trim(),
        memo: aiDraft.memo.trim(),
        tags: aiDraft.tags || [],
        type: aiDraft.type,
        status: aiDraft.status,
        updatedAt: today(),
      })
      setAiDraft(null)
      setAiTopic('')
      setAiRefId('')
    } catch (err) {
      setAiError(`저장 중 오류가 발생했습니다: ${err.message}`)
    } finally {
      setAiSaving(false)
    }
  }

  return (
    <section>
      {isAdmin && (
        <div className="mb-7 rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-50/80 via-white to-sky-50/70 p-5 shadow-sm">
          <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                <span>✨ AI 아이디어·초고 자동 생성</span>
                <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
                  gemini-3.5-flash-lite
                </span>
              </h2>
              <p className="text-xs text-slate-500">
                주제나 기존 연구 자료를 바탕으로 초안을 만들고 버튼 한 번으로 Firestore에 저장하세요.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenAiSettings}
              className="self-start rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
            >
              {hasApiKey ? '🔑 API 키 변경' : '🔑 API 키 먼저 입력하기'}
            </button>
          </div>

          <form onSubmit={handleGenerateAi} className="grid gap-3 md:grid-cols-12">
            <div className="md:col-span-5">
              <label className="mb-1 block text-xs font-semibold text-slate-600">주제 또는 핵심 키워드 *</label>
              <input
                type="text"
                value={aiTopic}
                onChange={(e) => setAiTopic(e.target.value)}
                placeholder="예: 고교 물리 관성력 오개념 교정 AI 챗봇 활동"
                className={inputClass + ' bg-white'}
              />
            </div>
            <div className="md:col-span-3">
              <label className="mb-1 block text-xs font-semibold text-slate-600">생성 유형</label>
              <select
                value={aiFormat}
                onChange={(e) => setAiFormat(e.target.value)}
                className={inputClass + ' bg-white'}
              >
                {AI_FORMAT_OPTIONS.map((o) => (
                  <option key={o.label} value={o.label}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-4">
              <label className="mb-1 block text-xs font-semibold text-slate-600">참고할 기존 연구 자료 (선택)</label>
              <select
                value={aiRefId}
                onChange={(e) => setAiRefId(e.target.value)}
                className={inputClass + ' bg-white'}
              >
                <option value="">선택 안 함</option>
                {researchItems.map((r) => (
                  <option key={r.id} value={r.id}>
                    [{r.type}] {r.title}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center justify-end gap-3 md:col-span-12">
              <button
                type="submit"
                disabled={aiGenerating}
                className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60"
              >
                {aiGenerating ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    <span>AI가 초고를 작성하고 있습니다...</span>
                  </>
                ) : (
                  <span>✨ AI로 생성하기</span>
                )}
              </button>
            </div>
          </form>

          {aiError && (
            <div className="mt-4 flex flex-col gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 sm:flex-row sm:items-center sm:justify-between">
              <span>⚠️ {aiError}</span>
              <button
                type="button"
                onClick={onOpenAiSettings}
                className="self-start rounded-lg bg-white px-3 py-1 text-xs font-semibold text-rose-700 ring-1 ring-rose-200 hover:bg-rose-100"
              >
                AI 설정 열기
              </button>
            </div>
          )}

          {aiDraft && (
            <div className="mt-5 rounded-xl border border-indigo-200 bg-white p-4 shadow-sm">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <span className="text-xs font-bold text-indigo-700">📝 생성된 초고 미리보기 (저장 전 수정 가능)</span>
                <div className="flex items-center gap-2">
                  <select
                    value={aiDraft.status}
                    onChange={(e) => setAiDraft({ ...aiDraft, status: e.target.value })}
                    className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700"
                  >
                    <option value="아이디어">상태: 아이디어</option>
                    <option value="초고 작성중">상태: 초고 작성중</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => setAiDraft(null)}
                    className="rounded-lg px-2.5 py-1 text-xs text-slate-500 hover:bg-slate-100"
                  >
                    버리기
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                <input
                  type="text"
                  value={aiDraft.title}
                  onChange={(e) => setAiDraft({ ...aiDraft, title: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-bold text-slate-900 outline-none focus:border-indigo-500"
                />
                <textarea
                  rows={6}
                  value={aiDraft.memo}
                  onChange={(e) => setAiDraft({ ...aiDraft, memo: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs leading-relaxed text-slate-700 outline-none focus:border-indigo-500"
                />
                {aiDraft.tags?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {aiDraft.tags.map((t) => (
                      <span key={t} className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
                        #{t}
                      </span>
                    ))}
                  </div>
                )}
                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    onClick={handleSaveAiDraft}
                    disabled={aiSaving}
                    className="rounded-lg bg-emerald-600 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-50"
                  >
                    {aiSaving ? '저장 중...' : '💾 Firestore에 바로 저장'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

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
                      {item.tags?.length > 0 && (
                        <div className="mb-3 flex flex-wrap gap-1">
                          {item.tags.map((t) => (
                            <span key={t} className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                              #{t}
                            </span>
                          ))}
                        </div>
                      )}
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
            <Field label="태그 (띄어쓰기로 구분)">
              <input className={inputClass} placeholder="#물리교육 #AI융합" value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} />
            </Field>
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
