import { initializeApp } from 'firebase/app'
import { getAuth, GoogleAuthProvider } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'

// 관리자 구글 계정 이메일 (이 계정으로 로그인했을 때만 추가·수정·삭제 가능)
export const ADMIN_EMAIL = 'cnbe70@gmail.com'

const firebaseConfig = {
  apiKey: 'AIzaSyBWeM60NWtLHu2DchIQZis0-lRg5UYrBHM',
  authDomain: 'lecture-research-archive.firebaseapp.com',
  projectId: 'lecture-research-archive',
  storageBucket: 'lecture-research-archive.firebasestorage.app',
  messagingSenderId: '541554086099',
  appId: '1:541554086099:web:2d8e6188594bcbebb14426',
}

const app = initializeApp(firebaseConfig)

export const auth = getAuth(app)
export const googleProvider = new GoogleAuthProvider()
export const db = getFirestore(app)
