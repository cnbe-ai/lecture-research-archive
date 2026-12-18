import { useState } from 'react'
import Modal, { Field, inputClass } from './Modal.jsx'
import { clearGeminiApiKey, getGeminiApiKey, setGeminiApiKey } from '../utils/gemini.js'

export default function AiSettingsModal({ onClose, onSaved }) {
  const [keyInput, setKeyInput] = useState(() => getGeminiApiKey())
  const [showKey, setShowKey] = useState(false)
  const [notice, setNotice] = useState('')

  const handleSave = (e) => {
    e.preventDefault()
    if (!keyInput.trim()) {
      setNotice('API 키를 입력해 주세요.')
      return
    }
    setGeminiApiKey(keyInput)
    onSaved(true)
    onClose()
  }

  const handleClear = () => {
    clearGeminiApiKey()
    setKeyInput('')
    onSaved(false)
    setNotice('저장된 API 키를 브라우저에서 삭제했습니다.')
  }

  return (
    <Modal title="✨ Gemini AI 설정 (관리자 전용)" onClose={onClose}>
      <div className="mb-4 rounded-xl border border-indigo-100 bg-indigo-50/70 p-3.5 text-xs leading-relaxed text-indigo-900">
        <p className="mb-1 font-bold">🔑 무료 Gemini API 키 발급 방법</p>
        <ol className="list-inside list-decimal space-y-0.5 text-indigo-800">
          <li>
            <a
              href="https://aistudio.google.com/apikey"
              target="_blank"
              rel="noreferrer"
              className="font-semibold underline hover:text-indigo-600"
            >
              Google AI Studio (aistudio.google.com)
            </a>
            에 구글 계정으로 로그인합니다.
          </li>
          <li>
            <b>Create API key</b> 버튼을 눌러 새 키를 만들고 복사합니다.
          </li>
          <li>아래 입력 칸에 붙여넣고 <b>저장</b>을 누르세요.</li>
        </ol>
        <p className="mt-2 text-[11px] text-indigo-700">
          🔒 입력한 키는 교수님의 <b>현재 브라우저(localStorage)</b>에만 저장되며, GitHub나 서버로 전송되지 않습니다.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-4">
        <Field label="Gemini API 키">
          <div className="flex gap-2">
            <input
              type={showKey ? 'text' : 'password'}
              value={keyInput}
              onChange={(e) => {
                setKeyInput(e.target.value)
                setNotice('')
              }}
              placeholder="AIzaSy... 로 시작하는 키 붙여넣기"
              className={inputClass}
              autoComplete="off"
            />
            <button
              type="button"
              onClick={() => setShowKey((v) => !v)}
              className="shrink-0 rounded-lg border border-slate-300 px-3 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              {showKey ? '숨기기' : '보기'}
            </button>
          </div>
        </Field>

        {notice && <p className="text-xs font-medium text-indigo-700">{notice}</p>}

        <div className="flex items-center justify-between pt-2">
          <button
            type="button"
            onClick={handleClear}
            className="rounded-lg px-3 py-2 text-xs font-semibold text-rose-600 ring-1 ring-rose-200 hover:bg-rose-50"
          >
            키 삭제
          </button>
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="rounded-lg px-4 py-2 text-sm text-slate-600 hover:bg-slate-100">
              닫기
            </button>
            <button type="submit" className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700">
              저장
            </button>
          </div>
        </div>
      </form>
    </Modal>
  )
}
