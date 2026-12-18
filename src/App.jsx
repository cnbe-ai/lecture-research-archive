import { useState } from 'react'
import Header from './components/Header.jsx'
import ResearchTab from './components/ResearchTab.jsx'
import IdeasTab from './components/IdeasTab.jsx'
import { sampleResearch, sampleIdeas } from './data/sampleData.js'

export default function App() {
  const [activeTab, setActiveTab] = useState('research')
  const [search, setSearch] = useState('')
  const [research, setResearch] = useState(sampleResearch)
  const [ideas, setIdeas] = useState(sampleIdeas)

  return (
    <div className="min-h-screen">
      <Header
        activeTab={activeTab}
        onTabChange={setActiveTab}
        search={search}
        onSearchChange={setSearch}
        counts={{ research: research.length, ideas: ideas.length }}
      />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        {activeTab === 'research' ? (
          <ResearchTab items={research} setItems={setResearch} search={search} />
        ) : (
          <IdeasTab items={ideas} setItems={setIdeas} search={search} />
        )}
      </main>
      <footer className="border-t border-slate-200 py-6 text-center text-xs text-slate-400">
        © 2026 강의·연구 아카이브 · 샘플 데이터로 동작하는 1차 버전입니다 (새로고침 시 초기화)
      </footer>
    </div>
  )
}
