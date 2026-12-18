export default function Header({
  activeTab,
  onTabChange,
  search,
  onSearchChange,
  counts,
  user,
  isAdmin,
  authLoading,
  onLogin,
  onLogout,
  hasApiKey,
  onOpenAiSettings,
}) {
  const tabs = [
    { key: 'research', label: '연구 자료', icon: '📚', count: counts.research },
    { key: 'ideas', label: '콘텐츠 아이디어·초고', icon: '💡', count: counts.ideas },
  ]

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col gap-4 py-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-sky-500 text-xl text-white shadow-md">
              ⚛
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                강의·연구 아카이브 & 아이디어 노트
              </h1>
              <p className="text-sm text-slate-500">물리교육 · AI융합 · 영재교육 연구와 콘텐츠를 한곳에</p>
            </div>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="relative w-full sm:w-60">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">🔍</span>
              <input
                type="search"
                value={search}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="제목, 내용, 태그로 검색"
                className="w-full rounded-full border border-slate-300 bg-slate-50 py-2 pl-9 pr-4 text-sm outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {isAdmin && (
                <button
                  onClick={onOpenAiSettings}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
                  title="Gemini API 키 설정"
                >
                  <span className={`h-2 w-2 rounded-full ${hasApiKey ? 'bg-emerald-500' : 'bg-amber-400'}`} />
                  <span>✨ AI 설정</span>
                </button>
              )}

              {authLoading ? (
                <div className="h-9 w-32 animate-pulse rounded-full bg-slate-100" />
              ) : user ? (
                <div className="flex items-center justify-between gap-2 rounded-full border border-slate-200 bg-slate-50 py-1 pl-3 pr-1.5 sm:justify-start">
                  <div className="flex items-center gap-1.5 text-xs">
                    <span
                      className={`rounded-full px-2 py-0.5 font-semibold ${
                        isAdmin ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {isAdmin ? '관리자' : '읽기 전용'}
                    </span>
                    <span className="max-w-[120px] truncate font-medium text-slate-700" title={user.email}>
                      {user.email}
                    </span>
                  </div>
                  <button
                    onClick={onLogout}
                    className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-700 shadow-sm ring-1 ring-slate-200 transition hover:bg-slate-100"
                  >
                    로그아웃
                  </button>
                </div>
              ) : (
                <button
                  onClick={onLogin}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-slate-700"
                >
                  <span>🔐</span>
                  <span>관리자 Google 로그인</span>
                </button>
              )}
            </div>
          </div>
        </div>

        <nav className="-mb-px flex gap-1">
          {tabs.map((t) => (
            <button
              key={t.key}
              onClick={() => onTabChange(t.key)}
              className={`flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition ${
                activeTab === t.key
                  ? 'border-indigo-600 text-indigo-700'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <span>{t.icon}</span>
              {t.label}
              <span
                className={`rounded-full px-2 py-0.5 text-xs ${
                  activeTab === t.key ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-100 text-slate-500'
                }`}
              >
                {t.count}
              </span>
            </button>
          ))}
        </nav>
      </div>
    </header>
  )
}
