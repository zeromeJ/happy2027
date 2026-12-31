import { useEffect, useRef, useState } from 'react'
import JSZip from 'jszip'
import './App.css'

type LayoutId = 'strip-horizontal' | 'strip-vertical' | 'grid-portrait' | 'grid-landscape'
type PatternId = 'solid' | 'dots' | 'check' | 'doodle' | 'argyle'
type FontStyleId = 'rounded' | 'modern' | 'mono' | 'handwritten'
type FaceMood = 'smile' | 'grin' | 'wink' | 'cool'

type Layout = {
  id: LayoutId
  title: string
  detail: string
  cols: number
  rows: number
  ratio: string
}

const layouts: Layout[] = [
  { id: 'strip-horizontal', title: '1 × 4', detail: '사진 3 : 4', cols: 4, rows: 1, ratio: '3 / 4' },
  { id: 'strip-vertical', title: '4 × 1', detail: '사진 4 : 3', cols: 1, rows: 4, ratio: '4 / 3' },
  { id: 'grid-portrait', title: '2 × 2', detail: '3 : 4 세로', cols: 2, rows: 2, ratio: '3 / 4' },
  { id: 'grid-landscape', title: '2 × 2', detail: '4 : 3 가로', cols: 2, rows: 2, ratio: '4 / 3' },
]

const patterns: { id: PatternId; label: string; sample: string }[] = [
  { id: 'solid', label: '심플', sample: 'plain' },
  { id: 'dots', label: '땡땡이', sample: 'dots' },
  { id: 'check', label: '체크', sample: 'check' },
  { id: 'doodle', label: '낙서', sample: 'doodle' },
  { id: 'argyle', label: '아가일', sample: 'argyle' },
]

const greetings = ['HAPPY 2027', '해피 2027', 'BYE 2026', '복 많이 받으세요!']
const maxGreetingLength = 24
const fontStyles: { id: FontStyleId; label: string; family: string; canvasFamily: string; sample: string }[] = [
  { id: 'rounded', label: '동글', family: "'Jua', sans-serif", canvasFamily: "'Jua', sans-serif", sample: '새해 복' },
  { id: 'modern', label: '모던', family: "'Space Grotesk', sans-serif", canvasFamily: "'Space Grotesk', sans-serif", sample: '2027!' },
  { id: 'mono', label: '모노', family: "'DM Mono', monospace", canvasFamily: "'DM Mono', monospace", sample: 'HNY 27' },
  { id: 'handwritten', label: '손글씨', family: "'Nanum Pen Script', cursive", canvasFamily: "'Nanum Pen Script', cursive", sample: '새해 인사' },
]
const palettes = [
  { name: '버터', color: '#f3e5a5', ink: '#352d2d' },
  { name: '블러시', color: '#edc7c8', ink: '#352d2d' },
  { name: '세이지', color: '#c6d4c1', ink: '#293631' },
  { name: '라일락', color: '#d2c6df', ink: '#352d40' },
  { name: '스카이', color: '#c5d9e6', ink: '#2b3640' },
  { name: '크림', color: '#f4eee2', ink: '#352d2d' },
  { name: '화이트', color: '#ffffff', ink: '#252525' },
  { name: '블랙', color: '#1d1d1d', ink: '#ffffff' },
]

const targetTime = new Date('2026-12-31T15:00:00Z').getTime()

function getTimeLeft() {
  return Math.max(0, targetTime - Date.now())
}

function FlatFace({ mood }: { mood: FaceMood }) {
  const fill = { smile: '#f0ce7d', grin: '#cbdcc7', wink: '#e9c4c2', cool: '#c6d9e3' }[mood]
  return (
    <svg className="flat-face" viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="32" cy="32" r="28" fill={fill} />
      {mood === 'cool' ? <>
        <rect x="13" y="23" width="17" height="12" rx="4" fill="#344039" />
        <rect x="34" y="23" width="17" height="12" rx="4" fill="#344039" />
        <path d="M30 28h4" stroke="#344039" strokeWidth="3" strokeLinecap="round" />
        <path d="M23 43q9 9 18 0" fill="none" stroke="#344039" strokeWidth="3" strokeLinecap="round" />
      </> : <>
        {mood === 'wink'
          ? <><circle cx="22" cy="27" r="2.7" fill="#344039" /><path d="M37 27q4 4 8 0" fill="none" stroke="#344039" strokeWidth="2.8" strokeLinecap="round" /></>
          : <><circle cx="22" cy="27" r="2.7" fill="#344039" /><circle cx="42" cy="27" r="2.7" fill="#344039" /></>}
        <circle cx="15" cy="37" r="3" fill="#df9d95" opacity=".55" />
        <circle cx="49" cy="37" r="3" fill="#df9d95" opacity=".55" />
        {mood === 'grin'
          ? <><path d="M21 39q11 17 22 0q-11 5-22 0" fill="#344039" /><path d="M25 42q7 3 14 0" stroke="#fffaf0" strokeWidth="2" strokeLinecap="round" /></>
          : <path d={mood === 'wink' ? 'M25 41q7 8 15 0' : 'M22 39q10 12 20 0'} fill="none" stroke="#344039" strokeWidth="3" strokeLinecap="round" />}
      </>}
    </svg>
  )
}

function App() {
  const [layoutId, setLayoutId] = useState<LayoutId>('strip-vertical')
  const [pattern, setPattern] = useState<PatternId>('doodle')
  const [paletteIndex, setPaletteIndex] = useState(0)
  const [greeting, setGreeting] = useState(greetings[0])
  const [fontStyle, setFontStyle] = useState<FontStyleId>('rounded')
  const [photos, setPhotos] = useState<string[]>([])
  const [cameraOn, setCameraOn] = useState(false)
  const [shooting, setShooting] = useState(false)
  const [shotCountdown, setShotCountdown] = useState<number | null>(null)
  const [secondsLeft, setSecondsLeft] = useState(getTimeLeft)
  const [newYearCelebrated, setNewYearCelebrated] = useState(getTimeLeft() === 0)
  const [celebrationMode, setCelebrationMode] = useState(getTimeLeft() === 0)
  const [cameraError, setCameraError] = useState('')
  const [downloadingPhotos, setDownloadingPhotos] = useState(false)
  const [mobileSave] = useState(isMobileDevice)
  const [preparedFrame, setPreparedFrame] = useState<{ photos: string[]; signature: string; blob: Blob } | null>(null)
  const [framePreparationFailed, setFramePreparationFailed] = useState(false)
  const [previewVisible, setPreviewVisible] = useState(false)
  const [countdownOpen, setCountdownOpen] = useState(false)
  const [openingCountdown, setOpeningCountdown] = useState(false)
  const videoRef = useRef<HTMLVideoElement>(null)
  const countdownVideoRef = useRef<HTMLVideoElement>(null)
  const photoFrameRef = useRef<HTMLDivElement>(null)
  const previewColumnRef = useRef<HTMLDivElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const shootTimerRef = useRef<number | undefined>(undefined)
  const layout = layouts.find((item) => item.id === layoutId) ?? layouts[1]
  const selectedPalette = palettes[paletteIndex]
  const selectedFont = fontStyles.find((font) => font.id === fontStyle) ?? fontStyles[0]
  const [photoRatioWidth, photoRatioHeight] = layout.ratio.split('/').map(Number)
  const cameraPreviewMaxWidth = Math.round(340 * photoRatioWidth / photoRatioHeight)
  const frameSignature = JSON.stringify([layoutId, pattern, paletteIndex, greeting, fontStyle])
  const mobileFrameReady = preparedFrame?.photos === photos && preparedFrame.signature === frameSignature
  const preparingMobileFrame = mobileSave && photos.length === 4 && !mobileFrameReady && !framePreparationFailed

  // Prepare the current design before the user taps Save: iOS/Android sharing
  // requires a user gesture, which asynchronous canvas export can otherwise lose.
  useEffect(() => {
    setPreparedFrame(null)
    setFramePreparationFailed(false)
    const frame = photoFrameRef.current
    if (!mobileSave || photos.length !== 4 || !frame) return
    let disposed = false
    let generation = 0
    let timer: number | undefined

    const prepare = () => {
      const version = ++generation
      setPreparedFrame(null)
      setFramePreparationFailed(false)
      if (timer !== undefined) window.clearTimeout(timer)
      timer = window.setTimeout(async () => {
        try {
          const images = Array.from(frame.querySelectorAll('img'))
          await Promise.all(images.map(async (image) => {
            if (image.complete && image.naturalWidth > 0) return
            await image.decode()
          }))
          const canvas = await renderPhotoFrame(frame, 4)
          const blob = await canvasToBlob(canvas)
          if (!disposed && version === generation) setPreparedFrame({ photos, signature: frameSignature, blob })
        } catch {
          if (!disposed && version === generation) {
            setFramePreparationFailed(true)
            setCameraError('저장용 이미지 준비에 실패했어요. 프레임 저장을 다시 눌러 주세요.')
          }
        }
      }, 260)
    }

    prepare()
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(prepare) : null
    observer?.observe(frame)
    return () => {
      disposed = true
      observer?.disconnect()
      if (timer !== undefined) window.clearTimeout(timer)
    }
  }, [mobileSave, photos, frameSignature])


  useEffect(() => {
    const timer = window.setInterval(() => {
      const left = getTimeLeft()
      setSecondsLeft(left)
      if (left === 0 && !newYearCelebrated) {
        setCelebrationMode(true)
        setNewYearCelebrated(true)
      }
    }, countdownOpen ? 50 : 1000)
    return () => window.clearInterval(timer)
  }, [countdownOpen, newYearCelebrated])

  useEffect(() => () => {
    streamRef.current?.getTracks().forEach((track) => track.stop())
    if (shootTimerRef.current) window.clearInterval(shootTimerRef.current)
  }, [])

  useEffect(() => {
    if (!cameraOn || !streamRef.current) return
    if (videoRef.current) videoRef.current.srcObject = streamRef.current
    if (countdownVideoRef.current) countdownVideoRef.current.srcObject = streamRef.current
  }, [cameraOn, countdownOpen])

  useEffect(() => {
    const preview = previewColumnRef.current
    if (!preview) return
    const observer = new IntersectionObserver(([entry]) => setPreviewVisible(entry.isIntersecting), {
      threshold: 0.2,
    })
    observer.observe(preview)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!countdownOpen) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') setCountdownOpen(false) }
    window.addEventListener('keydown', closeOnEscape)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', closeOnEscape)
    }
  }, [countdownOpen])

  const effectiveMilliseconds = secondsLeft
  const days = Math.floor(effectiveMilliseconds / 86_400_000)
  const hours = Math.floor((effectiveMilliseconds % 86_400_000) / 3_600_000)
  const minutes = Math.floor((effectiveMilliseconds % 3_600_000) / 60_000)
  const seconds = Math.floor((effectiveMilliseconds % 60_000) / 1000)
  const milliseconds = Math.floor((effectiveMilliseconds % 1000) / 10)
  const finalFiveSeconds = effectiveMilliseconds > 0 && effectiveMilliseconds <= 5000
  const countdownFinished = effectiveMilliseconds === 0

  async function startCamera() {
    setCameraError('')
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('이 브라우저에서 카메라를 사용할 수 없어요.')
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false })
      streamRef.current = stream
      if (videoRef.current) videoRef.current.srcObject = stream
      if (countdownVideoRef.current) countdownVideoRef.current.srcObject = stream
      setCameraOn(true)
      return true
    } catch {
      setCameraError('카메라를 켤 수 없어요. 브라우저 권한을 확인해 주세요.')
      return false
    }
  }

  async function openCountdown() {
    setCameraError('')
    if (cameraOn) {
      setCountdownOpen(true)
      return
    }
    setOpeningCountdown(true)
    const cameraAllowed = await startCamera()
    setOpeningCountdown(false)
    if (cameraAllowed) setCountdownOpen(true)
  }

  function capturePhoto(replaceIndex?: number) {
    const video = videoRef.current
    if (!video || video.readyState < 2) return
    // Capture exactly the same center crop shown by the live view. Read the
    // current DOM ratio rather than a stale timer closure when layouts change.
    const [ratioWidth, ratioHeight] = (video.dataset.photoRatio || '4 / 3').split('/').map(Number)
    const sourceWidth = video.videoWidth
    const sourceHeight = video.videoHeight
    if (!sourceWidth || !sourceHeight || !ratioWidth || !ratioHeight) return
    const ratio = ratioWidth / ratioHeight
    const cropWidth = Math.min(sourceWidth, sourceHeight * ratio)
    const cropHeight = Math.min(sourceHeight, sourceWidth / ratio)
    const cropX = (sourceWidth - cropWidth) / 2
    const cropY = (sourceHeight - cropHeight) / 2
    // Use exact integer multiples of the selected ratio, at native resolution.
    const unit = Math.floor(Math.min(sourceWidth / ratioWidth, sourceHeight / ratioHeight))
    if (unit < 1) return
    const canvas = document.createElement('canvas')
    canvas.width = unit * ratioWidth
    canvas.height = unit * ratioHeight
    const context = canvas.getContext('2d')
    if (!context) return
    context.translate(canvas.width, 0)
    context.scale(-1, 1)
    context.drawImage(video, cropX, cropY, cropWidth, cropHeight, 0, 0, canvas.width, canvas.height)
    const captured = canvas.toDataURL('image/jpeg', 0.92)
    setPhotos((current) => replaceIndex === undefined
      ? [...current.slice(0, 3), captured]
      : current.map((photo, index) => index === replaceIndex ? captured : photo))
  }

  function retakePhoto(index: number) {
    if (shooting || !cameraOn) return
    setShotCountdown(3)
    let remaining = 3
    shootTimerRef.current = window.setInterval(() => {
      remaining -= 1
      if (remaining <= 0) {
        capturePhoto(index)
        setShotCountdown(null)
        if (shootTimerRef.current) window.clearInterval(shootTimerRef.current)
        shootTimerRef.current = undefined
      } else setShotCountdown(remaining)
    }, 1000)
  }

  function startPhotoSession() {
    if (!cameraOn) {
      void startCamera()
      return
    }
    if (shooting) return
    setPhotos([])
    setShooting(true)
    let remaining = 12
    setShotCountdown(3)
    shootTimerRef.current = window.setInterval(() => {
      remaining -= 1
      if (remaining % 3 === 0) capturePhoto()
      if (remaining <= 0) {
        setShotCountdown(null)
        setShooting(false)
        if (shootTimerRef.current) window.clearInterval(shootTimerRef.current)
        shootTimerRef.current = undefined
      } else {
        setShotCountdown(remaining % 3 || 3)
      }
    }, 1000)
  }

  async function savePhotoFrame() {
    const frame = photoFrameRef.current
    if (!frame || photos.length < 4 || downloadingPhotos || preparingMobileFrame) return
    setDownloadingPhotos(true)
    setCameraError('')
    try {
      // On mobile the cached Blob is used without any await before navigator.share.
      // Desktop always takes the ordinary download path, even if Web Share exists.
      const filename = 'happy-2027-photo-frame.png'
      if (mobileSave && mobileFrameReady && preparedFrame) {
        const file = new File([preparedFrame.blob], addTimestampToFilename(filename), { type: 'image/png' })
        if (await saveImagesOnMobile([file])) return
        downloadBlob(preparedFrame.blob, filename)
        setCameraError('사진 저장 메뉴를 열 수 없어 PNG 파일로 다운로드했어요.')
        return
      }
      const canvas = await renderPhotoFrame(frame, 4)
      const frameBlob = await canvasToBlob(canvas)
      if (mobileSave) {
        // If preparation failed, keep the regenerated image ready for the next
        // tap rather than opening an expired share gesture on Safari.
        setPreparedFrame({ photos, signature: frameSignature, blob: frameBlob })
        setFramePreparationFailed(false)
        setCameraError('사진이 준비됐어요. 프레임 저장을 한 번 더 눌러 주세요.')
        return
      }
      downloadBlob(frameBlob, filename)
    } catch {
      setCameraError('프레임 저장에 실패했어요. 다시 시도해 주세요.')
    } finally {
      setDownloadingPhotos(false)
    }
  }

  async function downloadOriginalPhotos() {
    if (photos.length < 4 || downloadingPhotos) return
    setDownloadingPhotos(true)
    setCameraError('')
    try {
      if (mobileSave) {
        // Share four JPEG files themselves so the photo app can receive them.
        // A ZIP is only a fallback when the mobile OS cannot share/show images.
        const files = photos.map((photo, index) => dataUrlToPhotoFile(
          photo, addTimestampToFilename(`original-photo-${String(index + 1).padStart(2, '0')}.jpg`)
        ))
        if (await saveImagesOnMobile(files)) return
        setCameraError('사진 저장 메뉴를 열 수 없어 원본 ZIP 파일로 다운로드해요.')
      }
      const zip = new JSZip()
      photos.forEach((photo, index) => {
        const base64 = photo.substring(photo.indexOf(',') + 1)
        zip.file(`original-photo-${String(index + 1).padStart(2, '0')}.jpg`, base64, { base64: true })
      })
      const bundle = await zip.generateAsync({ type: 'blob' })
      downloadBlob(bundle, 'happy-2027-original-photos.zip')
    } catch {
      setCameraError('원본 사진을 저장하지 못했어요. 다시 시도해 주세요.')
    } finally {
      setDownloadingPhotos(false)
    }
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#top" aria-label="Happy 2027 홈"><span className="brand-stamp">H</span><span>HAPPY<br />NEW YEAR!</span></a>
        <div className="top-note"><span className="live-dot" /> NEW YEAR PHOTO CLUB <span className="top-note-star">✳</span> SEOUL · 2027</div>
        <button className="top-link" type="button" onClick={() => document.getElementById('photobooth')?.scrollIntoView({ behavior: 'smooth' })}>포토부스 바로가기 <span>↘</span></button>
      </header>

      <section className="hero-section" id="top">
        <div className="hero-copy">
          <span className="eyebrow"><span className="scribble-star">✳</span> THE LAST PARTY OF 2026</span>
          <h1>올해의 마지막,<br /><span>우리의 첫 장면.</span></h1>
          <p>2026의 끝과 2027의 시작을 한 장에.<br />프레임을 고르고, 우리다운 순간을 남겨요.</p>
          <button className="hero-cta" type="button" onClick={() => document.getElementById('photobooth')?.scrollIntoView({ behavior: 'smooth' })}>나만의 포토 프레임 만들기 <span>↗</span></button>
        </div>
        <div className="hero-art" aria-label="Happy 2027 포토 프레임 미리보기">
          <div className="orbit orbit-one" aria-hidden="true" /><div className="orbit orbit-two" aria-hidden="true" />
          <div className="hero-frame">
            <div className="hero-frame-heading">HAPPY<br /><b>2027!</b></div>
            <div className="hero-frame-photos" aria-label="플랫한 표정 일러스트 네 컷">
              {(['smile', 'grin', 'wink', 'cool'] as const).map((mood) => <div key={mood}><FlatFace mood={mood} /></div>)}
            </div>
            <div className="hero-frame-foot">SEOUL · 2027</div>
          </div>
        </div>
      </section>

      <section className="countdown-band" aria-label="2027 새해 카운트다운">
        <div className="countdown-label"><span className="countdown-live"><i /> LIVE COUNTDOWN</span><span className="countdown-sub">새해까지 남은 시간</span></div>
        <div className="countdown-numbers">
          <TimeUnit value={days} label="DAYS" /><b>:</b><TimeUnit value={hours} label="HRS" /><b>:</b><TimeUnit value={minutes} label="MIN" /><b>:</b><TimeUnit value={seconds} label="SEC" />
        </div>
        <div className="countdown-actions"><button className="countdown-open-button" type="button" onClick={() => void openCountdown()} disabled={openingCountdown}>{openingCountdown ? '카메라 확인 중…' : '새해 카운트다운하기'} <span>{openingCountdown ? '◌' : '↗'}</span></button>{cameraError && !countdownOpen && <p className="countdown-camera-error" role="alert">{cameraError}</p>}</div>
        <div className="countdown-wide-note"><span>2026 → 2027 <i>✳</i></span><span>카메라와 함께 새해를 맞이해요.</span></div>
        <div className="countdown-tape" aria-hidden="true"><span>GOODBYE 2026 ✳ HELLO 2027 ✳ MAKE A WISH ✳ GOODBYE 2026 ✳ HELLO 2027 ✳ MAKE A WISH ✳</span></div>
      </section>

      <section className="booth-section" id="photobooth">
        <div className="section-heading">
          <div><span className="eyebrow">✳ YOUR 2027 MEMORY MAKER</span><h2>포토부스 <span>열기</span></h2></div>
          <p>프레임부터 인사말까지,<br />오늘의 기분대로 골라봐요.</p>
        </div>
        <div className="booth-grid">
          <div className="controls-column">
            <div className="control-card layout-card">
              <div className="control-title"><span className="step-number">01</span><div><h3>프레임 모양</h3><p>어떤 비율로 간직할까요?</p></div><span className="control-doodle">⌁</span></div>
              <div className="layout-options">
                {layouts.map((option) => <button key={option.id} className={`layout-option ${layoutId === option.id ? 'selected' : ''}`} type="button" onClick={() => setLayoutId(option.id)} aria-pressed={layoutId === option.id}>
                  <span className={`layout-icon ${option.id}`}><i /><i /><i /><i /></span><span><b>{option.title}</b><small>{option.detail}</small></span>{layoutId === option.id && <span className="checkmark">✓</span>}
                </button>)}
              </div>
            </div>
            <div className="control-card design-card">
              <div className="control-title"><span className="step-number">02</span><div><h3>프레임 꾸미기</h3><p>컬러와 패턴을 골라봐요.</p></div><span className="control-doodle">✎</span></div>
              <div className="choice-label">배경 컬러 <span>{selectedPalette.name}</span></div>
              <div className="palette-options">{palettes.map((color, index) => <button key={color.name} type="button" aria-label={color.name} title={color.name} className={`palette-swatch ${index === paletteIndex ? 'active' : ''}`} style={{ background: color.color, color: color.ink }} onClick={() => setPaletteIndex(index)}>{index === paletteIndex && <span>✓</span>}</button>)}</div>
              <div className="choice-label pattern-label">패턴 <span>프레임 배경</span></div>
              <div className="pattern-options">{patterns.map((item) => <button key={item.id} type="button" className={`pattern-option ${pattern === item.id ? 'active' : ''}`} onClick={() => setPattern(item.id)} aria-pressed={pattern === item.id}><span className={`pattern-chip ${item.sample}`} />{item.label}</button>)}</div>
            </div>
            <div className="control-card greeting-card">
              <div className="control-title"><span className="step-number">03</span><div><h3>새해 인사</h3><p>프레임에 한마디 남기기.</p></div><span className="control-doodle">♡</span></div>
              <div className="greeting-options">{greetings.map((text) => <button key={text} type="button" className={greeting === text ? 'active' : ''} onClick={() => setGreeting(text)}>{text}<span>{greeting === text ? '✓' : '+'}</span></button>)}</div>
              <label className="custom-greeting-label" htmlFor="custom-greeting">직접 입력 <span>{greeting.length} / {maxGreetingLength}</span></label>
              <input id="custom-greeting" className="custom-greeting-input" type="text" value={greeting} maxLength={maxGreetingLength} placeholder="나만의 새해 문구를 입력해요" onChange={(event) => setGreeting(event.target.value)} />
              <div className="choice-label font-label">타이포 스타일 <span>문구 폰트</span></div>
              <div className="font-options">{fontStyles.map((font) => <button key={font.id} type="button" className={`font-option ${fontStyle === font.id ? 'active' : ''}`} onClick={() => setFontStyle(font.id)} aria-pressed={fontStyle === font.id}><span style={{ fontFamily: font.family }}>{font.sample}</span><small>{font.label}</small></button>)}</div>
            </div>
          </div>

          <div className="preview-column" id="photobooth-preview" ref={previewColumnRef}>
            <div className="preview-header"><span><i className="preview-dot" /> FRAME PREVIEW</span><div className="preview-header-actions"><span>NO. 2027 — 01</span><button className="preview-download-button" type="button" onClick={() => void savePhotoFrame()} disabled={photos.length < 4 || downloadingPhotos || preparingMobileFrame} aria-label="네컷 프레임 이미지 저장">{downloadingPhotos ? '저장 중…' : preparingMobileFrame ? '준비 중…' : '프레임 저장'} <span>{downloadingPhotos ? '◌' : '↓'}</span></button></div></div>
            <div className="frame-stage">
              <div ref={photoFrameRef} className={`photo-frame pattern-${pattern} layout-${layoutId}`} style={{ backgroundColor: selectedPalette.color, color: selectedPalette.ink }}>
                <div className="frame-topline">{pattern === 'doodle' ? 'NEW YEAR CLUB' : '✳ NEW YEAR CLUB ✳'}</div>
                <div className={`frame-greeting type-${fontStyle}`} style={{ fontFamily: selectedFont.family }}>{greeting || '새해 복 많이!'}</div>
                <div className="photo-grid" style={{ gridTemplateColumns: `repeat(${layout.cols}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${layout.rows}, auto)`, aspectRatio: 'auto' }}>
                  {Array.from({ length: 4 }, (_, index) => <div className={`photo-cell ${photos[index] ? 'has-photo' : ''}`} style={{ boxSizing: 'content-box', aspectRatio: layout.ratio }} key={index}>{photos[index] ? <img src={photos[index]} alt={`촬영한 사진 ${index + 1}`} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block', objectPosition: 'center' }} /> : <span>＋</span>}<small>0{index + 1}</small></div>)}
                </div>
                <div className="frame-bottomline"><span>BYE 2026, HI 2027!</span></div>
                <span className="frame-corner corner-tl">✳</span><span className="frame-corner corner-br">✦</span>
              </div>
            </div>
            <div className="camera-card">
              <div className="camera-view" style={{ width: '100%', maxWidth: cameraPreviewMaxWidth, height: 'auto', aspectRatio: layout.ratio, marginInline: 'auto', boxSizing: 'border-box' }}>
                {cameraOn ? <video ref={videoRef} autoPlay playsInline muted data-photo-ratio={layout.ratio} style={{ position: 'absolute', inset: 0, display: 'block', width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center' }} aria-label="셀프 카메라 미리보기" /> : <div className="camera-placeholder"><span className="camera-icon">◎</span><b>카메라를 켜고<br />새해의 얼굴을 남겨요</b><small>촬영한 사진은 이 브라우저 안에서만 사용돼요.</small></div>}
                <div className="camera-live-label"><i /> {cameraOn ? 'CAMERA READY' : 'PHOTO BOOTH'}</div>
                {shotCountdown !== null && <div className="shot-countdown">{shotCountdown}</div>}
                {cameraOn && <div className="shot-counter">{photos.length} / 4 SHOTS</div>}
              </div>
              <div className="camera-actions">
                {photos.length >= 4 && !shooting ? <>
                  <button className="original-download-button" type="button" onClick={() => void downloadOriginalPhotos()} disabled={downloadingPhotos}>{mobileSave ? '원본 4장 저장' : '원본 4장 다운로드'} <span>↓</span></button>
                </> : <button className="shutter-button" type="button" onClick={startPhotoSession} disabled={shooting}>{shooting ? '3초 간격으로 4컷 촬영 중…' : cameraOn ? '4컷 촬영 시작' : '카메라 켜고 시작하기'} <span>{shooting ? '…' : '●'}</span></button>}
                {photos.length > 0 && <button className="retake-button" type="button" onClick={() => setPhotos([])}>다시 찍기</button>}
              </div>
              {cameraError && <p className="camera-error" role="alert">{cameraError}</p>}
              {photos.length > 0 && photos.length < 4 && <p className="shoot-hint">3초 간격으로 네 장을 촬영해요. {4 - photos.length}장 남았어요!</p>}
              {photos.length > 0 && <div className="retake-list" aria-label="컷별 재촬영">{photos.map((photo, index) => <button type="button" key={`${index}-${photo.slice(-8)}`} onClick={() => retakePhoto(index)} disabled={!cameraOn || shotCountdown !== null} title={`${index + 1}번 사진 다시 찍기`}><img src={photo} alt={`${index + 1}번 컷`} style={{ aspectRatio: layout.ratio, objectPosition: 'center' }} /><span>↻ {index + 1}번 다시 찍기</span></button>)}</div>}
            </div>
            <div className="preview-note"><span>✳</span> 프레임 미리보기는 선택한 순간 바로 업데이트돼요.</div>
          </div>
        </div>
      </section>

      <footer className="footer"><div className="footer-stamp">HNY<br />2027</div><span>KEEP THE GOOD. LEAVE THE REST.</span><span>MADE WITH ♡ FOR YOUR NEW YEAR</span><button type="button" onClick={() => { setCelebrationMode(!celebrationMode); window.scrollTo({ top: 0, behavior: 'smooth' }) }}>{celebrationMode ? 'COUNTDOWN MODE ↗' : 'CELEBRATE NOW ↗'}</button></footer>
      {!previewVisible && <button className="mobile-preview-jump" type="button" onClick={() => document.getElementById('photobooth-preview')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>프리뷰 보러가기 <span>↑</span></button>}
      <div className={`mode-toast ${celebrationMode ? 'visible' : ''}`} aria-live="polite"><span>✦</span> 2027 IS HERE — MAKE A MEMORY! <button type="button" onClick={() => document.getElementById('photobooth')?.scrollIntoView({ behavior: 'smooth' })}>포토부스 열기 ↗</button></div>
      {countdownOpen && <div className={`countdown-studio ${cameraOn ? 'camera-active' : ''} ${finalFiveSeconds ? 'final-five' : ''} ${countdownFinished ? 'countdown-finished' : ''}`} role="dialog" aria-modal="true" aria-label="새해 카운트다운 스튜디오">
        {cameraOn && <video ref={countdownVideoRef} className="studio-live-video" autoPlay playsInline muted aria-label="카운트다운 카메라 미리보기" />}
        <div className="studio-vignette" />
        <button className="studio-close" type="button" onClick={() => setCountdownOpen(false)} aria-label="카운트다운 닫기">×</button>
        {countdownFinished ? <div className="celebration-stage" aria-live="assertive">
          <FireworksCanvas />
          <span className="celebration-kicker">THE WAIT IS OVER · SEOUL 00:00</span>
          <h2>HAPPY <span>2027</span></h2>
          <p>새해 복 많이 받으세요</p>
        </div> : <div className="studio-frame">
          <div className="studio-frame-edge" aria-hidden="true" />
          <div className="studio-frame-top"><span>HAPPY NEW YEAR CLUB</span><span><i /> SEOUL · 2027</span></div>
          <div className="studio-content"><span className="studio-kicker"><i /> YOUR CAMERA IS LIVE</span><p className="studio-overline">THE MOMENT WE’VE BEEN WAITING FOR</p><h2>안녕, 2027<span>!</span></h2><div className="studio-clock"><TimeUnit value={hours} label="HRS" /><b>:</b><TimeUnit value={minutes} label="MIN" /><b>:</b><TimeUnit value={seconds} label="SEC" /><b>:</b><TimeUnit value={milliseconds} label="MS" /></div><p className="studio-caption">소중한 사람들과 화면을 켜고 새해를 맞이해요.</p></div>
          <div className="studio-frame-bottom"><span>MAKE A WISH · KEEP THIS MOMENT</span><span>✳ 01 / 01</span></div>
        </div>}
        <div className="studio-marquee" aria-hidden="true"><div className="studio-marquee-track">{Array.from({ length: 16 }, (_, index) => <span key={index}>✳ MAKE A WISH　✳ HELLO 2027　</span>)}</div></div>
      </div>}
    </main>
  )
}

function TimeUnit({ value, label, digits = 2 }: { value: number; label: string; digits?: number }) {
  return <div className="time-unit"><span>{String(value).padStart(digits, '0')}</span><small>{label}</small></div>
}

function FireworksCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context) return

    type Particle = { x: number; y: number; vx: number; vy: number; life: number; maxLife: number; hue: number; size: number; gravity: number; drag: number }
    type Rocket = { x: number; y: number; targetY: number; speed: number; hue: number; trail: { x: number; y: number }[] }
    const particles: Particle[] = []
    const rockets: Rocket[] = []
    const confetti: Particle[] = []
    let animationFrame = 0
    let lastLaunch = 0
    let lastFrame = 0
    let width = 0
    let height = 0
    let pixelRatio = 1

    const resize = () => {
      pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5)
      width = canvas.clientWidth
      height = canvas.clientHeight
      canvas.width = Math.round(width * pixelRatio)
      canvas.height = Math.round(height * pixelRatio)
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
    }
    const burst = (x: number, y: number, hue: number) => {
      const count = 38 + Math.floor(Math.random() * 18)
      for (let index = 0; index < count; index += 1) {
        const angle = Math.random() * Math.PI * 2
        const speed = 1.1 + Math.random() * 5.2
        particles.push({
          x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
          life: 52 + Math.random() * 38, maxLife: 90, hue: hue + (Math.random() * 34 - 17),
          size: 1.1 + Math.random() * 2.3, gravity: .035 + Math.random() * .035, drag: .982,
        })
      }
      for (let index = 0; index < 10; index += 1) {
        const angle = (index / 10) * Math.PI * 2
        particles.push({ x, y, vx: Math.cos(angle) * (2.1 + Math.random()), vy: Math.sin(angle) * (2.1 + Math.random()), life: 38, maxLife: 38, hue: hue + 42, size: 1.2, gravity: .02, drag: .99 })
      }
    }

    resize()
    window.addEventListener('resize', resize)
    for (let index = 0; index < 64; index += 1) {
      confetti.push({ x: Math.random() * width, y: Math.random() * height, vx: (Math.random() - .5) * .8, vy: 1 + Math.random() * 2.4, life: Infinity, maxLife: 1, hue: Math.random() * 360, size: 2 + Math.random() * 4, gravity: .01, drag: .998 })
    }

    const animate = (time: number) => {
      if (time - lastFrame < 33) {
        animationFrame = window.requestAnimationFrame(animate)
        return
      }
      lastFrame = time
      context.clearRect(0, 0, width, height)
      if (time - lastLaunch > 470) {
        lastLaunch = time
        const x = width * (.12 + Math.random() * .76)
        rockets.push({ x, y: height + 12, targetY: height * (.13 + Math.random() * .48), speed: 5.8 + Math.random() * 2.1, hue: Math.random() * 360, trail: [] })
        if (Math.random() > .58) {
          const secondX = width * (.15 + Math.random() * .7)
          rockets.push({ x: secondX, y: height + 12, targetY: height * (.17 + Math.random() * .4), speed: 6 + Math.random() * 2, hue: Math.random() * 360, trail: [] })
        }
      }

      for (let index = rockets.length - 1; index >= 0; index -= 1) {
        const rocket = rockets[index]
        rocket.trail.push({ x: rocket.x, y: rocket.y })
        if (rocket.trail.length > 9) rocket.trail.shift()
        rocket.y -= rocket.speed
        context.beginPath()
        rocket.trail.forEach((point, trailIndex) => {
          if (trailIndex === 0) context.moveTo(point.x, point.y)
          else context.lineTo(point.x, point.y)
        })
        context.strokeStyle = `hsla(${rocket.hue}, 95%, 73%, .55)`
        context.lineWidth = 2
        context.stroke()
        context.beginPath()
        context.arc(rocket.x, rocket.y, 2.3, 0, Math.PI * 2)
        context.fillStyle = '#fff8dd'
        context.shadowBlur = 12
        context.shadowColor = `hsl(${rocket.hue}, 100%, 70%)`
        context.fill()
        context.shadowBlur = 0
        if (rocket.y <= rocket.targetY) {
          burst(rocket.x, rocket.y, rocket.hue)
          rockets.splice(index, 1)
        }
      }

      for (let index = particles.length - 1; index >= 0; index -= 1) {
        const particle = particles[index]
        particle.x += particle.vx
        particle.y += particle.vy
        particle.vx *= particle.drag
        particle.vy = particle.vy * particle.drag + particle.gravity
        particle.life -= 1
        const alpha = Math.max(0, particle.life / particle.maxLife)
        context.globalAlpha = alpha
        context.fillStyle = `hsl(${particle.hue}, 100%, ${58 + alpha * 28}%)`
        context.beginPath()
        context.arc(particle.x, particle.y, particle.size * alpha, 0, Math.PI * 2)
        context.fill()
        if (particle.life <= 0) particles.splice(index, 1)
      }
      context.globalAlpha = 1

      confetti.forEach((piece, index) => {
        piece.x += piece.vx + Math.sin(time / 650 + index) * .45
        piece.y += piece.vy
        if (piece.y > height + 10) { piece.y = -10; piece.x = Math.random() * width }
        context.save()
        context.translate(piece.x, piece.y)
        context.rotate(time / 700 + index)
        context.fillStyle = `hsla(${piece.hue}, 82%, 69%, .86)`
        context.fillRect(-piece.size / 2, -piece.size, piece.size, piece.size * 1.8)
        context.restore()
      })
      animationFrame = window.requestAnimationFrame(animate)
    }
    animationFrame = window.requestAnimationFrame(animate)
    return () => {
      window.cancelAnimationFrame(animationFrame)
      window.removeEventListener('resize', resize)
    }
  }, [])

  return <canvas ref={canvasRef} className="fireworks-canvas" aria-hidden="true" />
}

function isMobileDevice() {
  const phoneOrTablet = /Android|iPhone|iPad|iPod|Windows Phone|Mobile/i.test(navigator.userAgent)
  const desktopModeIPad = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1
  return phoneOrTablet || desktopModeIPad
}

function dataUrlToPhotoFile(dataUrl: string, filename: string) {
  const separator = dataUrl.indexOf(',')
  const mime = dataUrl.slice(5, separator).split(';')[0] || 'image/jpeg'
  const binary = atob(dataUrl.slice(separator + 1))
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return new File([bytes], filename, { type: mime })
}

// Used only when native file sharing is not available. The user can long-press
// a real image in the browser to select Save Image / Add to Photos.
function openMobilePhotoPreview(files: File[]) {
  const tab = window.open('', '_blank')
  if (!tab) return false
  const urls: string[] = []
  try {
    tab.opener = null
    const doc = tab.document
    doc.title = '사진 저장'
    const viewport = doc.createElement('meta')
    viewport.name = 'viewport'
    viewport.content = 'width=device-width, initial-scale=1'
    doc.head.appendChild(viewport)
    doc.documentElement.lang = 'ko'
    doc.body.style.cssText = 'margin:0;padding:20px;box-sizing:border-box;background:#f6f3ec;color:#313a34;font-family:system-ui,sans-serif;text-align:center'
    const message = doc.createElement('p')
    message.textContent = '사진을 길게 눌러 사진 저장 또는 이미지 저장을 선택해 주세요.'
    message.style.cssText = 'font-size:14px;line-height:1.6;margin:0 0 20px'
    doc.body.appendChild(message)
    files.forEach((file, index) => {
      const url = URL.createObjectURL(file)
      urls.push(url)
      const image = doc.createElement('img')
      image.src = url
      image.alt = `저장할 사진 ${index + 1}`
      image.style.cssText = 'display:block;max-width:100%;max-height:75vh;margin:0 auto 10px;object-fit:contain'
      doc.body.appendChild(image)
      const download = doc.createElement('a')
      download.href = url
      download.download = file.name
      download.textContent = '파일로 다운로드'
      download.style.cssText = 'display:inline-block;margin:0 auto 24px;color:#313a34'
      doc.body.appendChild(download)
    })
    const cleanup = window.setInterval(() => {
      if (tab.closed) {
        urls.forEach((url) => URL.revokeObjectURL(url))
        window.clearInterval(cleanup)
      }
    }, 1000)
    return true
  } catch {
    urls.forEach((url) => URL.revokeObjectURL(url))
    tab.close()
    return false
  }
}

async function saveImagesOnMobile(files: File[]) {
  try {
    if (typeof navigator.share === 'function' && navigator.canShare?.({ files })) {
      // Pass image files only (not title/text or a ZIP) to the native photo share sheet.
      await navigator.share({ files })
      return true
    }
  } catch (error) {
    // Closing the system share sheet is intentional, not a download failure.
    if (error instanceof DOMException && error.name === 'AbortError') return true
  }
  return openMobilePhotoPreview(files)
}

function canvasToBlob(canvas: HTMLCanvasElement) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('프레임 이미지 저장에 실패했어요.')), 'image/png')
  })
}

function drawCover(context: CanvasRenderingContext2D, image: HTMLImageElement, x: number, y: number, width: number, height: number) {
  const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight)
  const cropWidth = width / scale
  const cropHeight = height / scale
  context.drawImage(image, (image.naturalWidth - cropWidth) / 2, (image.naturalHeight - cropHeight) / 2, cropWidth, cropHeight, x, y, width, height)
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.download = addTimestampToFilename(filename)
  link.href = url
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

function addTimestampToFilename(filename: string) {
  const now = new Date()
  const pad = (value: number) => String(value).padStart(2, '0')
  const timestamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}`
  const extensionIndex = filename.lastIndexOf('.')
  if (extensionIndex < 0) return `${filename}_${timestamp}`
  return `${filename.slice(0, extensionIndex)}_${timestamp}${filename.slice(extensionIndex)}`
}

async function renderPhotoFrame(frame: HTMLDivElement, scale: number) {
  await document.fonts.ready
  await Promise.all(Array.from(frame.querySelectorAll('img')).map(async (image) => {
    if (!image.complete || !image.naturalWidth) await image.decode()
  }))
  const bounds = frame.getBoundingClientRect()
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(bounds.width * scale)
  canvas.height = Math.ceil(bounds.height * scale)
  const context = canvas.getContext('2d')
  if (!context) throw new Error('이미지를 만들 수 없어요.')
  context.scale(scale, scale)
  context.imageSmoothingEnabled = true
  context.imageSmoothingQuality = 'high'

  const rootStyle = getComputedStyle(frame)
  context.fillStyle = rootStyle.backgroundColor
  context.fillRect(0, 0, bounds.width, bounds.height)
  drawPreviewPattern(context, frame, bounds)

  context.strokeStyle = rootStyle.borderColor
  context.lineWidth = Math.max(1, Number.parseFloat(rootStyle.borderTopWidth) || 1)
  context.strokeRect(context.lineWidth / 2, context.lineWidth / 2, bounds.width - context.lineWidth, bounds.height - context.lineWidth)

  const topLine = frame.querySelector<HTMLElement>('.frame-topline')
  const greeting = frame.querySelector<HTMLElement>('.frame-greeting')
  const footer = frame.querySelector<HTMLElement>('.frame-bottomline')
  if (topLine) drawPreviewText(context, topLine, bounds)
  if (greeting) drawPreviewText(context, greeting, bounds)

  const cells = Array.from(frame.querySelectorAll<HTMLElement>('.photo-cell'))
  for (const cell of cells) {
    const cellBounds = cell.getBoundingClientRect()
    const x = cellBounds.left - bounds.left
    const y = cellBounds.top - bounds.top
    const cellStyle = getComputedStyle(cell)
    const imageElement = cell.querySelector('img')
    context.fillStyle = cellStyle.backgroundColor
    context.fillRect(x, y, cellBounds.width, cellBounds.height)
    if (imageElement?.complete && imageElement.naturalWidth > 0) {
      const imageBounds = imageElement.getBoundingClientRect()
      drawCover(context, imageElement, imageBounds.left - bounds.left, imageBounds.top - bounds.top, imageBounds.width, imageBounds.height)
    } else {
      const placeholder = cell.querySelector<HTMLElement>(':scope > span')
      if (placeholder) drawPreviewText(context, placeholder, bounds)
    }
    const borderWidth = Number.parseFloat(cellStyle.borderTopWidth) || 0
    if (frame.classList.contains('pattern-doodle')) {
      context.save()
      context.strokeStyle = rootStyle.color
      context.globalAlpha = 0.82
      context.lineWidth = 1
      context.setLineDash([1.5, 4])
      context.strokeRect(x + 1, y + 1, cellBounds.width - 2, cellBounds.height - 2)
      context.restore()
    } else if (borderWidth > 0 && cellStyle.borderTopColor !== 'rgba(0, 0, 0, 0)') {
      context.strokeStyle = cellStyle.borderTopColor
      context.lineWidth = borderWidth
      context.strokeRect(x + borderWidth / 2, y + borderWidth / 2, cellBounds.width - borderWidth, cellBounds.height - borderWidth)
    }
  }
  if (footer) drawPreviewText(context, footer, bounds)
  return canvas
}

function drawPreviewText(context: CanvasRenderingContext2D, element: HTMLElement, frameBounds: DOMRect) {
  const bounds = element.getBoundingClientRect()
  const style = getComputedStyle(element)
  const text = element.innerText.trim()
  if (!text) return
  context.save()
  context.globalAlpha = Number.parseFloat(style.opacity) || 1
  context.fillStyle = style.color
  context.font = `${style.fontStyle} ${style.fontVariant} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
  context.textAlign = style.textAlign === 'start' ? 'left' : style.textAlign === 'end' ? 'right' : (style.textAlign as CanvasTextAlign)
  context.textBaseline = 'middle'
  const left = bounds.left - frameBounds.left
  const top = bounds.top - frameBounds.top
  const maxWidth = Math.max(1, bounds.width - Number.parseFloat(style.paddingLeft) - Number.parseFloat(style.paddingRight))
  const lineHeight = Number.parseFloat(style.lineHeight) || Number.parseFloat(style.fontSize) * 1.2
  const lines = wrapPreviewText(context, text, maxWidth)
  const textX = context.textAlign === 'left' ? left : context.textAlign === 'right' ? left + bounds.width : left + bounds.width / 2
  const alignment = context.textAlign
  const textY = top + bounds.height / 2 - ((lines.length - 1) * lineHeight) / 2
  context.beginPath()
  context.rect(left, top, bounds.width, bounds.height)
  context.clip()
  lines.forEach((line, index) => drawPreviewLine(context, line, textX, textY + index * lineHeight, alignment, style))
  context.restore()
}

function drawPreviewLine(context: CanvasRenderingContext2D, line: string, anchorX: number, y: number, alignment: CanvasTextAlign, style: CSSStyleDeclaration) {
  context.font = `${style.fontStyle} ${style.fontVariant} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
  context.textAlign = alignment
  context.lineJoin = 'round'
  context.lineWidth = 0.18
  context.strokeStyle = style.color
  context.strokeText(line, anchorX, y)
  context.fillText(line, anchorX, y)
}

function wrapPreviewText(context: CanvasRenderingContext2D, text: string, maxWidth: number) {
  const explicitLines = text.split('\n')
  return explicitLines.flatMap((line) => {
    const wrapped: string[] = []
    let current = ''
    for (const character of Array.from(line)) {
      const next = current + character
      if (current && context.measureText(next).width > maxWidth) {
        wrapped.push(current)
        current = character
      } else current = next
    }
    if (current || wrapped.length === 0) wrapped.push(current)
    return wrapped
  })
}

function drawPreviewPattern(context: CanvasRenderingContext2D, frame: HTMLElement, bounds: DOMRect) {
  const color = getComputedStyle(frame).color
  context.save()
  context.strokeStyle = color
  context.fillStyle = color
  context.globalAlpha = frame.classList.contains('pattern-doodle') ? 0 : 0.13
  if (frame.classList.contains('pattern-dots')) {
    for (let x = 4; x < bounds.width; x += 18) for (let y = 4; y < bounds.height; y += 18) {
      context.beginPath()
      context.arc(x, y, 0.8, 0, Math.PI * 2)
      context.fill()
    }
  } else if (frame.classList.contains('pattern-check')) {
    const size = 14
    for (let x = -size; x < bounds.width + size; x += size * 2) for (let y = -size; y < bounds.height + size; y += size * 2) {
      context.save()
      context.translate(x + size / 2, y + size / 2)
      context.rotate(Math.PI / 4)
      context.fillRect(-size / 2, -size / 2, size, size)
      context.restore()
    }
  } else if (frame.classList.contains('pattern-argyle')) {
    context.lineWidth = 1
    for (let x = -bounds.height; x < bounds.width + bounds.height; x += 32) {
      context.beginPath()
      context.moveTo(x, 0)
      context.lineTo(x + bounds.height, bounds.height)
      context.moveTo(x, 0)
      context.lineTo(x - bounds.height, bounds.height)
      context.stroke()
    }
  }
  context.restore()
}

export default App
