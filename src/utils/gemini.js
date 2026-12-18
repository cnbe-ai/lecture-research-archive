const GEMINI_STORAGE_KEY = 'lecture_archive_gemini_api_key'
const GEMINI_MODEL = 'gemini-3.5-flash-lite'
const GEMINI_ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`

export function getGeminiApiKey() {
  try {
    return localStorage.getItem(GEMINI_STORAGE_KEY) || ''
  } catch {
    return ''
  }
}

export function setGeminiApiKey(key) {
  localStorage.setItem(GEMINI_STORAGE_KEY, key.trim())
}

export function clearGeminiApiKey() {
  localStorage.removeItem(GEMINI_STORAGE_KEY)
}

export const AI_FORMAT_OPTIONS = [
  { label: '강의안 개요', ideaType: '강의안', defaultStatus: '초고 작성중' },
  { label: '유튜브/숏츠 기획', ideaType: '유튜브', defaultStatus: '아이디어' },
  { label: '연구 에세이 초고', ideaType: '논문 초고', defaultStatus: '초고 작성중' },
]

function parseGeminiJson(text) {
  const cleaned = text
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim()
  return JSON.parse(cleaned)
}

export async function generateIdeaWithGemini({ apiKey, topic, formatLabel, referenceItem }) {
  const trimmedKey = (apiKey || '').trim()
  if (!trimmedKey) {
    throw new Error('Gemini API 키가 설정되어 있지 않습니다. 먼저 상단의 "AI 설정"에서 API 키를 입력해 주세요.')
  }

  const refBlock = referenceItem
    ? `\n[참고할 기존 연구 자료]\n- 제목: ${referenceItem.title}\n- 유형: ${referenceItem.type}\n- 요약: ${referenceItem.summary || '없음'}\n- 태그: ${(referenceItem.tags || []).join(', ')}`
    : ''

  const prompt = `당신은 물리교육과 교수의 강의·연구·콘텐츠 기획을 돕는 전문 어시스턴트입니다.
아래 요청에 맞춰 한국어로 실용적이고 구조화된 초고를 작성해 주세요.

[요청 정보]
- 생성 유형: ${formatLabel}
- 주제/핵심 키워드: ${topic.trim()}${refBlock}

[출력 형식]
반드시 아래 JSON 형식으로만 응답하세요. 마크다운 코드블록 없이 순수 JSON만 출력하세요.
{
  "title": "눈에 띄고 명확한 제목 (40자 이내)",
  "memo": "구조화된 본문/개요 (소제목과 글머리 기호를 사용해 바로 활용할 수 있게 300~600자 내외로 작성)",
  "tags": ["핵심태그1", "핵심태그2", "핵심태그3"]
}`

  let response
  try {
    response = await fetch(`${GEMINI_ENDPOINT}?key=${encodeURIComponent(trimmedKey)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.7,
          responseMimeType: 'application/json',
        },
      }),
    })
  } catch {
    throw new Error('인터넷 연결이 원활하지 않거나 Gemini 서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.')
  }

  if (!response.ok) {
    const errBody = await response.json().catch(() => ({}))
    const rawMsg = (errBody?.error?.message || '').toLowerCase()

    if (response.status === 400 && (rawMsg.includes('api key') || rawMsg.includes('key'))) {
      throw new Error('입력하신 Gemini API 키가 올바르지 않습니다. "AI 설정"에서 키를 다시 확인해 주세요.')
    }
    if (response.status === 401 || response.status === 403) {
      throw new Error('Gemini API 키 인증에 실패했습니다. 키가 만료되었거나 권한이 없는지 확인해 주세요.')
    }
    if (response.status === 429) {
      throw new Error('Gemini 무료 사용 한도(요청 횟수)를 잠시 초과했습니다. 1분 정도 뒤에 다시 시도해 주세요.')
    }
    if (response.status === 404) {
      throw new Error(`AI 모델(${GEMINI_MODEL})을 불러올 수 없습니다. API 키와 Google AI Studio 설정을 확인해 주세요.`)
    }
    throw new Error('AI 생성 요청 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.')
  }

  const result = await response.json()
  const rawText = result?.candidates?.[0]?.content?.parts?.[0]?.text || ''
  if (!rawText) {
    throw new Error('AI가 응답을 생성하지 못했습니다. 주제를 조금 다르게 입력해 다시 시도해 주세요.')
  }

  try {
    const parsed = parseGeminiJson(rawText)
    return {
      title: String(parsed.title || topic).trim(),
      memo: String(parsed.memo || rawText).trim(),
      tags: Array.isArray(parsed.tags)
        ? parsed.tags.map((t) => String(t).replace(/^#/, '').trim()).filter(Boolean).slice(0, 5)
        : [],
    }
  } catch {
    return {
      title: topic.trim(),
      memo: rawText.trim(),
      tags: [],
    }
  }
}
