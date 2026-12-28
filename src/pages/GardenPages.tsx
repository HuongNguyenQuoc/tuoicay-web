import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { api } from '../api/client'
import {
  type Analysis,
  type Detail,
  type Preferences,
  sourceOf,
  rememberSource,
  type Crop,
  crops,
  cropKeys,
  cropOf,
  labels,
  title,
  sources,
  useData,
} from '../api/garden'
import { useGarden } from '../api/workspace'
import { Icon, Unsupported } from '../components/Ui'
import { PhotoCard } from './HomePage'
import { Regions } from '../components/Regions'

const samples: [string, Crop, string][] = [
  ['potato', 'potato', 'Lateblight.jpg'],
  ['tomato', 'tomato', 'img_6635.jpg'],
  ['pepper', 'pepper', 'pepper_spot_02.jpg'],
  ['virus', 'tomato', 'tylcv_field_08.jpg'],
  ['mites', 'tomato', 'tomato_mite_12.jpg'],
  ['early', 'potato', 'potato_eb_06.jpg'],
]
const descriptions = [
  'Đốm vi khuẩn, đốm vòng, mốc sương, nấm mốc lá, khảm lá, Septoria, nhện đỏ, đốm mục tiêu, xoăn vàng lá',
  'Đốm vòng (bệnh sớm), mốc sương (bệnh muộn)',
  'Đốm vi khuẩn',
]
// A short, non-musical completion signal. Browser audio restrictions must not fail an upload.
function playSignal() {
  try {
    const ctx = new AudioContext()
    const tone = ctx.createOscillator()
    const level = ctx.createGain()
    level.gain.setValueAtTime(0.035, ctx.currentTime)
    level.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.18)
    tone.connect(level).connect(ctx.destination)
    tone.start()
    tone.stop(ctx.currentTime + 0.2)
    setTimeout(() => {
      void ctx.close()
    }, 450)
  } catch {
    /* Audio unavailable. */
  }
}
function Camera({ capture }: { capture: (f: File) => void }) {
  const video = useRef<HTMLVideoElement>(null)
  const [open, start] = useState(false)
  const [ready, setReady] = useState(false)
  const [error, report] = useState('')
  useEffect(() => {
    if (!open) return
    let done = false
    let stream: MediaStream | undefined
    async function init() {
      try {
        const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
        if (done) {
          s.getTracks().forEach((t) => t.stop())
          return
        }
        stream = s
        video.current!.srcObject = s
      } catch {
        if (!done) {
          report('Không mở được camera. Hãy kiểm tra quyền truy cập hoặc tải ảnh lên.')
          start(false)
        }
      }
    }
    void init()
    return () => {
      done = true
      stream?.getTracks().forEach((t) => t.stop())
    }
  }, [open])
  function snap() {
    const v = video.current!
    if (!v.videoWidth) return
    const canvas = document.createElement('canvas')
    canvas.width = v.videoWidth
    canvas.height = v.videoHeight
    canvas.getContext('2d')!.drawImage(v, 0, 0)
    canvas.toBlob(
      (blob) => {
        if (blob) capture(new File([blob], 'webcam.jpg', { type: 'image/jpeg' }))
      },
      'image/jpeg',
      0.92,
    )
  }
  return open ? (
    <div className="camera">
      <video ref={video} autoPlay playsInline muted onCanPlay={() => setReady(true)} />
      <button className="primary" disabled={!ready} onClick={snap}>
        <Icon name="snapshot" />
        Chụp ảnh
      </button>
    </div>
  ) : (
    <div className="drop-zone">
      <Icon name="cam" />
      <h2>Camera đang tắt</h2>
      <p>{error || 'Trình duyệt sẽ hỏi quyền dùng camera.'}</p>
      <button
        className="primary"
        onClick={() => {
          start(true)
          report('')
        }}
      >
        <Icon name="snapshot" />
        Mở webcam
      </button>
    </div>
  )
}
export function Analyze() {
  const [params] = useSearchParams()
  return <AnalyzeForm key={params.toString()} initial={params.get('source') || 'upload'} />
}
function AnalyzeForm({ initial }: { initial: string }) {
  const { devices, deviceError } = useGarden()
  const { data: prefs } = useData<Preferences>('/api/settings')
  const navigate = useNavigate()
  const fileInput = useRef<HTMLInputElement>(null)
  const [source, tab] = useState(['camera', 'image'].includes(initial) ? initial : 'upload')
  const [crop, filter] = useState('')
  const [device, send] = useState('')
  const [file, setFile] = useState<File>()
  const [url, preview] = useState('')
  const [sample, select] = useState(samples[0])
  const [busy, wait] = useState(false)
  const [result, complete] = useState<Detail>()
  const [error, report] = useState('')
  const selected = source === 'image' ? '/design/' + sample[0] + '.jpg' : url
  const filename = source === 'image' ? sample[2] : file?.name
  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url)
    },
    [url],
  )
  useEffect(() => {
    if (!result) return
    const timer = setTimeout(() => navigate('/analyses/' + result.id, { replace: true }), 950)
    return () => clearTimeout(timer)
  }, [result, navigate])
  function pick(f?: File) {
    const invalid = f && (!['image/jpeg', 'image/png'].includes(f.type) || !f.size || f.size > 10485760)
    report(invalid ? 'Chọn ảnh JPG hoặc PNG hợp lệ, tối đa 10 MB.' : '')
    setFile(invalid ? undefined : f)
    preview(!invalid && f ? URL.createObjectURL(f) : '')
  }
  async function submit() {
    if (!selected || busy) return
    wait(true)
    report('')
    try {
      const body = new FormData()
      if (source === 'image') {
        const res = await fetch(selected)
        if (!res.ok) throw Error('Không tải được ảnh mẫu.')
        body.append('image', await res.blob(), sample[2])
      } else body.append('image', file!)
      if (device) body.append('deviceId', device)
      const a = await api<Detail>('/api/analyses', { method: 'POST', body })
      rememberSource(a, source === 'camera' ? 'webcam' : source === 'image' ? 'sample' : 'upload')
      complete(a)
      if (
        prefs?.notifyBrowser &&
        (a.level === 'diseased' || a.level === 'suspect') &&
        'Notification' in window &&
        Notification.permission === 'granted'
      ) {
        try {
          new Notification('Trạm Vườn', { body: title(a) })
        } catch {
          /* The on-page result remains available on mobile. */
        }
      }
      if (prefs?.notifySound) playSignal()
    } catch (e) {
      report((e as Error).message)
      wait(false)
    }
  }
  const available = samples.filter((s) => !crop || s[1] === crop)
  if (busy)
    return (
      <main className="wrap page">
        <h1>{result ? 'Đã phân tích xong' : 'Đang phân tích ảnh'}</h1>
        <p>{filename}</p>
        <div className="columns">
          <div className="picture">
            <img src={selected} alt="Ảnh đang kiểm tra" />
            {result && <Regions a={result} />}
          </div>
          <div className="panel processing">
            <h1>{result ? '100%' : 'Đang xử lý…'}</h1>
            <progress value={result ? 1 : undefined} max={1} />
            {['Tìm từng chiếc lá', 'So với 15 lớp bệnh', 'Gửi kết quả ra vườn'].map((step, i) => (
              <div className="row" key={step}>
                <b>{i + 1}</b>
                <div>
                  {step}
                  <small>
                    {result
                      ? [
                          result.leavesFound + ' vùng lá được phát hiện',
                          result.status === 'ok' ? labels[result.level!] : labels[result.status],
                          device ? 'Xem phản hồi ở trang kết quả' : 'Chỉ phân tích ảnh',
                        ][i]
                      : [
                          'Xác định vùng lá',
                          'Đánh giá từng lá',
                          device ? 'Theo thiết bị đã chọn' : 'Không gửi lệnh',
                        ][i]}
                  </small>
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>
    )
  return (
    <main className="wrap page">
      <h1>Phân tích ảnh lá</h1>
      <p>Chọn cây, chọn ảnh, rồi bắt đầu.</p>
      <div className="columns">
        <div className="input-area">
          <h2>Loại cây trồng</h2>
          <div className="crop-picker">
            {['', ...cropKeys].map((k, i) => (
              <button
                key={k}
                aria-pressed={crop === k}
                onClick={() => {
                  filter(k)
                  select(samples.find((s) => s[1] === k) ?? samples[0])
                }}
              >
                {i > 0 && <img src={'/design/crop' + (i - 1) + '.png'} alt="" />}
                <span>
                  {crops[k as Crop] || 'Tự nhận diện'}
                  <small>{['Cả 15 lớp', '9 bệnh, khỏe', '2 bệnh, khỏe', '1 bệnh, khỏe'][i]}</small>
                </span>
              </button>
            ))}
          </div>
          {crop && <small>Chọn cây để lọc bộ ảnh mẫu. AI vẫn kiểm tra cả 15 lớp.</small>}
          <div className="between">
            <h2>Nguồn ảnh</h2>
            <div className="segments">
              {[
                ['upload', 'Tải ảnh lên'],
                ['camera', 'Webcam'],
                ['image', 'Bộ ảnh mẫu'],
              ].map(([id, name]) => (
                <button
                  key={id}
                  className={source === id ? 'active' : ''}
                  onClick={() => {
                    if (source !== id) {
                      pick()
                      tab(id)
                    }
                  }}
                >
                  {name}
                </button>
              ))}
            </div>
          </div>
          <input
            hidden
            type="file"
            name="image"
            ref={fileInput}
            accept="image/jpeg,image/png"
            onChange={(e) => {
              pick(e.target.files?.[0])
              e.target.value = ''
            }}
          />
          {source === 'image' ? (
            <div className="sample-grid">
              {available.map((s) => (
                <button key={s[0]} aria-pressed={sample === s} onClick={() => select(s)}>
                  <img src={'/design/' + s[0] + '.jpg'} alt="" />
                  {sample === s && <Icon name="selected" />}
                  <b>{crops[s[1]]}</b>
                  <small>{s[2]}</small>
                </button>
              ))}
            </div>
          ) : url ? (
            <div className="chosen">
              <img alt="Ảnh được chọn" src={url} />
              <div className="between">
                <b>{filename}</b>
                <button onClick={() => pick()}>
                  {source === 'camera' ? 'Chụp lại' : 'Chọn ảnh khác'}
                </button>
              </div>
            </div>
          ) : source === 'camera' ? (
            <Camera capture={pick} />
          ) : (
            <div
              className="drop-zone"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault()
                pick(e.dataTransfer.files[0])
              }}
            >
              <Icon name="drop" />
              <h2>Kéo ảnh lá cây vào đây</h2>
              <p>Nhận JPG hoặc PNG, tối đa 10 MB</p>
              <button onClick={() => fileInput.current?.click()}>
                <Icon name="browse" />
                Chọn tệp từ máy
              </button>
            </div>
          )}
        </div>
        <aside className="stack">
          <section className="panel preview">
            <h2>Ảnh sẽ kiểm tra</h2>
            {selected ? (
              <>
                <img alt="Xem trước" src={selected} />
                <b>{filename}</b>
              </>
            ) : (
              <div className="missing">
                <Icon name="placeholder" />
                Chưa chọn ảnh
              </div>
            )}
            {devices.length > 0 && (
              <>
                <select
                  aria-label="Thiết bị nhận lệnh"
                  value={device}
                  onChange={(e) => send(e.target.value)}
                >
                  <option value="">Chỉ phân tích ảnh</option>
                  {devices.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
                {device && <small>Sẽ gửi lệnh phun sương và nội dung LCD đến thiết bị này.</small>}
              </>
            )}
            {(deviceError || error) && <p role="alert">{error || deviceError}</p>}
            <button disabled={!selected} className="block primary" onClick={submit}>
              <Icon name="scan" />
              Bắt đầu phân tích
            </button>
          </section>
          <section className="panel diseases">
            <h2>Các bệnh nhận biết được</h2>
            {cropKeys.map((c, i) => (
              <div key={c}>
                <b>{crops[c]}</b>
                <p>{descriptions[i]}</p>
              </div>
            ))}
          </section>
        </aside>
      </div>
    </main>
  )
}

export function History() {
  const { live } = useGarden()
  const { data, error } = useData<Analysis[]>('/api/analyses', live.analysis)
  const [search, query] = useState('')
  const [level, filter] = useState('')
  const [crop, choose] = useState('')
  const [days, range] = useState(7)
  const [source, from] = useState('')
  const [limit, more] = useState(12)
  const [now] = useState(Date.now)
  const all =
    data?.filter(
      (a) =>
        (!days || Date.parse(a.createdAt) >= now - days * 86400000) &&
        (!source || sourceOf(a) === source) &&
        (!crop || cropOf(a) === crop) &&
        title(a).toLowerCase().includes(search.trim().toLowerCase()),
    ) ?? []
  const items = all.filter((a) => !level || a.level === level)
  return (
    <main className="page wrap">
      <div className="between">
        <div>
          <h1>Lịch sử phân tích</h1>
          <p>
            {data
              ? items.length +
                ' lượt' +
                (days ? ' trong ' + days + ' ngày' : '') +
                ', đang hiện ' +
                Math.min(items.length, limit) +
                ' kết quả'
              : 'Đang tải…'}
          </p>
        </div>
        <Unsupported title="Xóa toàn bộ lịch sử?">
          <Icon name="trash" /> Xóa lịch sử
        </Unsupported>
      </div>
      <div className="tools">
        <label>
          <Icon name="search" />
          <input
            type="search"
            placeholder="Tìm tên bệnh hoặc cây trồng"
            name="search"
            value={search}
            onChange={(e) => query(e.target.value)}
          />
        </label>
        <select aria-label="Thời gian" value={days} onChange={(e) => range(+e.target.value)}>
          {[7, 30, 90, 0].map((n) => (
            <option key={n} value={n}>
              {n ? n + ' ngày qua' : 'Mọi thời điểm'}
            </option>
          ))}
        </select>
        <select aria-label="Nguồn ảnh" value={source} onChange={(e) => from(e.target.value)}>
          <option value="">Mọi nguồn ảnh</option>
          {Object.entries(sources).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </div>
      <div className="between">
        <div className="chips">
          {(['', 'diseased', 'suspect', 'healthy'] as const).map((k) => (
            <button key={k} aria-pressed={level === k} onClick={() => filter(k)}>
              {k ? labels[k] : 'Tất cả'} {all.filter((a) => !k || a.level === k).length}
            </button>
          ))}
        </div>
        <div className="chips">
          {['', ...cropKeys].map((k) => (
            <button key={k} aria-pressed={crop === k} onClick={() => choose(k)}>
              {crops[k as Crop] || 'Mọi cây'}
            </button>
          ))}
        </div>
      </div>
      {data?.length === 50 && <small>Đang lọc trong 50 lần kiểm tra gần nhất.</small>}
      {error ? (
        <p role="alert">{error}</p>
      ) : data && !items.length ? (
        <div className="drop-zone">
          <h2>Không có kết quả</h2>
          <p>Thử thay đổi bộ lọc hoặc phân tích ảnh mới.</p>
        </div>
      ) : (
        <div className="history-grid">
          {items.slice(0, limit).map((a) => (
            <PhotoCard a={a} key={a.id} />
          ))}
        </div>
      )}
      {items.length > limit && (
        <button className="more" onClick={() => more(limit + 12)}>
          Tải thêm kết quả
        </button>
      )}
    </main>
  )
}
