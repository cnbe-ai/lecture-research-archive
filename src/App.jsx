import { useEffect, useState } from 'react'
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth'
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore'
import Header from './components/Header.jsx'
import ResearchTab from './components/ResearchTab.jsx'
import IdeasTab from './components/IdeasTab.jsx'
import AiSettingsModal from './components/AiSettingsModal.jsx'
import { ADMIN_EMAIL, auth, db, googleProvider } from './firebase.js'
import { sampleIdeas, sampleResearch } from './data/sampleData.js'
import { getGeminiApiKey } from './utils/gemini.js'

export default function App() {
  const [activeTab, setActiveTab] = useState('research')
  const [search, setSearch] = useState('')
  const [user, setUser] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [research, setResearch] = useState([])
  const [ideas, setIdeas] = useState([])
  const [dataLoading, setDataLoading] = useState(true)
  const [seeding, setSeeding] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [aiModalOpen, setAiModalOpen] = useState(false)
  const [hasApiKey, setHasApiKey] = useState(() => Boolean(getGeminiApiKey()))

  const isAdmin = Boolean(user?.email && user.email.toLowerCase() === ADMIN_EMAIL.toLowerCase())

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser)
      setAuthLoading(false)
    })
    return unsub
  }, [])

  useEffect(() => {
    const qResearch = query(collection(db, 'research'), orderBy('createdAt', 'desc'))
    const qIdeas = query(collection(db, 'ideas'), orderBy('createdAt', 'desc'))

    let researchReady = false
    let ideasReady = false
    const checkDone = () => {
      if (researchReady && ideasReady) setDataLoading(false)
    }

    const unsubResearch = onSnapshot(
      qResearch,
      (snap) => {
        setResearch(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
        researchReady = true
        checkDone()
      },
      (err) => {
        setErrorMsg(`연구 자료를 불러오지 못했습니다: ${err.message}`)
        setDataLoading(false)
      },
    )

    const unsubIdeas = onSnapshot(
      qIdeas,
      (snap) => {
        setIdeas(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
        ideasReady = true
        checkDone()
      },
      (err) => {
        setErrorMsg(`아이디어를 불러오지 못했습니다: ${err.message}`)
        setDataLoading(false)
      },
    )

    return () => {
      unsubResearch()
      unsubIdeas()
    }
  }, [])

  const handleLogin = async () => {
    setErrorMsg('')
    try {
      await signInWithPopup(auth, googleProvider)
    } catch (err) {
      if (err.code !== 'auth/popup-closed-by-user') {
        setErrorMsg(`로그인 중 오류가 발생했습니다: ${err.message}`)
      }
    }
  }

  const handleLogout = async () => {
    setErrorMsg('')
    await signOut(auth)
  }

  const addItem = (colName) => async (data) => {
    await addDoc(collection(db, colName), { ...data, createdAt: serverTimestamp() })
  }
  const updateItem = (colName) => async (id, data) => {
    await updateDoc(doc(db, colName, id), data)
  }
  const deleteItem = (colName) => async (id) => {
    await deleteDoc(doc(db, colName, id))
  }

  const seedSamples = async () => {
    if (seeding || !isAdmin) return
    setSeeding(true)
    setErrorMsg('')
    try {
      for (const item of sampleResearch) {
        const { id: _ignore, ...rest } = item
        await addDoc(collection(db, 'research'), { ...rest, createdAt: serverTimestamp() })
      }
      for (const item of sampleIdeas) {
        const { id: _ignore, ...rest } = item
        await addDoc(collection(db, 'ideas'), { ...rest, createdAt: serverTimestamp() })
      }
    } catch (err) {
      setErrorMsg(`샘플 데이터 저장 실패: ${err.message}`)
    } finally {
      setSeeding(false)
    }
  }

  return (
    <div className="min-h-screen">
      <Header
        activeTab={activeTab}
        onTabChange={setActiveTab}
        search={search}
        onSearchChange={setSearch}
        counts={{ research: research.length, ideas: ideas.length }}
        user={user}
        isAdmin={isAdmin}
        authLoading={authLoading}
        onLogin={handleLogin}
        onLogout={handleLogout}
        hasApiKey={hasApiKey}
        onOpenAiSettings={() => setAiModalOpen(true)}
      />

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        {errorMsg && (
          <div className="mb-6 flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            <span>{errorMsg}</span>
            <button onClick={() => setErrorMsg('')} className="ml-4 text-xs font-semibold underline">
              닫기
            </button>
          </div>
        )}

        {user && !isAdmin && (
          <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            현재 <b>{user.email}</b> 계정으로 로그인되어 있습니다. 관리자 계정만 자료를 추가·수정·삭제할 수 있습니다.
          </div>
        )}

        {isAdmin && !dataLoading && research.length === 0 && ideas.length === 0 && (
          <div className="mb-6 flex flex-col items-start justify-between gap-3 rounded-2xl border border-indigo-200 bg-indigo-50 p-5 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-sm font-bold text-indigo-900">데이터베이스가 비어 있습니다</h2>
              <p className="text-xs text-indigo-700">
                연습용 샘플 데이터(연구 자료 5건, 아이디어 5건)를 한 번에 채워 넣으시겠어요?
              </p>
            </div>
            <button
              onClick={seedSamples}
              disabled={seeding}
              className="shrink-0 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"
            >
              {seeding ? '저장 중...' : '📦 샘플 데이터 한 번에 채우기'}
            </button>
          </div>
        )}

        {activeTab === 'research' ? (
          <ResearchTab
            items={research}
            search={search}
            isAdmin={isAdmin}
            loading={dataLoading}
            onAdd={addItem('research')}
            onUpdate={updateItem('research')}
            onDelete={deleteItem('research')}
          />
        ) : (
          <IdeasTab
            items={ideas}
            researchItems={research}
            search={search}
            isAdmin={isAdmin}
            loading={dataLoading}
            hasApiKey={hasApiKey}
            onOpenAiSettings={() => setAiModalOpen(true)}
            onAdd={addItem('ideas')}
            onUpdate={updateItem('ideas')}
            onDelete={deleteItem('ideas')}
          />
        )}
      </main>

      {isAdmin && aiModalOpen && (
        <AiSettingsModal onClose={() => setAiModalOpen(false)} onSaved={(saved) => setHasApiKey(saved)} />
      )}

      <footer className="border-t border-slate-200 py-6 text-center text-xs text-slate-400">
        © 2026 강의·연구 아카이브 · Firebase & Gemini AI 연동
      </footer>
    </div>
  )
}
