import { useRef, useState } from 'react'
import { Link, useParams, useNavigate } from 'react-router'
import { api, request } from '../api/client'
import {
  labels,
  type Level,
  leafName,
  sourceOf,
  rememberSource,
  time,
  mist,
  diagnosisPercent,
  score,
  title,
  percent,
  sources,
  useData,
  type Detail,
} from '../api/garden'
import { useGarden } from '../api/workspace'
import { usePhoto } from '../api/usePhoto'
import { Badge, Icon, Lcd, Toggle, Unsupported } from '../components/Ui'
import { Regions } from '../components/Regions'

export default function ResultPage() {
  const { id } = useParams()
  const { live } = useGarden()
  const { data, error } = useData<Detail>(
    /^\d+$/.test(id ?? '') ? '/api/analyses/' + id : '',
    live.command_ack,
  )
  if (!/^\d+$/.test(id ?? ''))
    return (
      <main className="page wrap">
        Mã kết quả không hợp lệ. <Link to="/history">Về lịch sử</Link>
      </main>
    )
  return (
    <main className="page wrap">
      <Link to="/history" className="row back">
        <Icon name="back" />
        Về lịch sử
      </Link>
      {data ? <Result key={data.id} a={data} /> : <p>{error || 'Đang tải kết quả…'}</p>}
    </main>
  )
}
function Result({ a }: { a: Detail }) {
  const navigate = useNavigate()
  const { url, error, extension } = usePhoto(a.id)
  const [show, toggle] = useState(true)
  const [filter, setFilter] = useState<Level>()
  const list = useRef<HTMLDivElement>(null)
  const picture = useRef<HTMLDivElement>(null)
  const [active, focus] = useState<number>()
  const [busy, wait] = useState(false)
  const [message, report] = useState('')

  function focusFromImage(index?: number) {
    focus(index)
    const container = list.current
    const row = container?.querySelector<HTMLElement>('[data-index="' + index + '"]')
    if (!row || !container) return
    const delta = row.getBoundingClientRect().top - container.getBoundingClientRect().top
    if (delta < 0 || delta + row.offsetHeight > container.clientHeight)
      container.scrollTop += delta - (container.clientHeight - row.offsetHeight) / 2
  }

  const confidence = diagnosisPercent(a)
  const valid = a.status === 'ok'
  const ack = a.commands?.find((c) => c.command.startsWith('MIST:'))
  const advice = !valid
    ? 'Chụp lại ảnh trong ánh sáng tự nhiên, giữ rõ bề mặt lá.'
    : a.level === 'healthy'
      ? 'Tiếp tục theo dõi lá định kỳ.'
      : a.advice || 'Kiểm tra các vùng được đánh dấu trên ảnh.\nChụp thêm ảnh rõ nét để đối chiếu.'
  async function retry() {
    wait(true)
    try {
      const res = await request('/api/analyses/' + a.id + '/image')
      const blob = await res.blob()
      const body = new FormData()
      body.append('image', blob, 'leaf.' + (blob.type === 'image/png' ? 'png' : 'jpg'))
      const result = await api<Detail>('/api/analyses', { method: 'POST', body })
      rememberSource(result, sourceOf(a))
      navigate('/analyses/' + result.id)
    } catch (e) {
      report((e as Error).message)
    } finally {
      wait(false)
    }
  }
  return (
    <>
      <div className="between result-heading">
        <div>
          <h1>{title(a).replace(' – ', ': ')}</h1>
          <p>
            {time(a.createdAt, true)} · Nguồn: {sources[sourceOf(a)] || a.source}
          </p>
        </div>
        <div className="row">
          {url && (
            <a className="btn" href={url} download={'tram-vuon-' + a.id + '.' + extension}>
              <Icon name="download" />
              Ảnh gốc
            </a>
          )}
          <button
            title="Chỉ phân tích ảnh, không gửi lệnh tới thiết bị"
            disabled={busy || !url}
            onClick={retry}
          >
            <Icon name="retry" />
            {busy ? 'Đang phân tích…' : 'Phân tích lại'}
          </button>
          <Unsupported title="Xóa kết quả này?">
            <Icon name="trash" />
            Xóa
          </Unsupported>
        </div>
      </div>
      {message && <p role="alert">{message}</p>}
      <div className="columns">
        <section>
          <div className="picture" ref={picture}>
            {url ? (
              <>
                <img className="original" src={url} alt={title(a)} />
                {show && <Regions a={a} filter={filter} active={active} focus={focusFromImage} />}
              </>
            ) : (
              <p>{error ? 'Không tải được ảnh' : 'Đang tải ảnh…'}</p>
            )}
          </div>
          <div className="between metadata">
            <div className="row">
              <b>Ảnh #{a.id}</b>
              <small>
                {a.width} × {a.height}
              </small>
              <small>Độ sáng {Math.round(a.brightness)}/255</small>
              <small>{a.durationMs} ms</small>
            </div>
            {!!a.leaves.length && (
              <div className="row">
                Khung nhận diện
                <Toggle
                  label="Khung nhận diện"
                  value={show}
                  onChange={(value) => {
                    focus(undefined)
                    toggle(value)
                  }}
                />
              </div>
            )}
          </div>
          {valid && (
            <>
              <div className="between">
                <h3>Phát hiện {a.leavesFound} vùng lá</h3>
                <small>Đã phân tích {a.leaves.length} vùng</small>
              </div>
              <div className="chips leaf-filters" role="group" aria-label="Lọc vùng lá">
                {([undefined, 'healthy', 'suspect', 'diseased'] as const).map((level) => {
                  const count = level
                    ? a.leaves.filter((l) => l.level === level).length
                    : a.leaves.length
                  return (
                    <button
                      key={level ?? 'all'}
                      aria-pressed={filter === level}
                      disabled={!count}
                      onClick={() => {
                        focus(undefined)
                        setFilter(level)
                        if (list.current) list.current.scrollTop = 0
                      }}
                    >
                      {level ? labels[level] : 'Tất cả'} ({count})
                    </button>
                  )
                })}
              </div>
              <div className="leaf-list" ref={list}>
                {a.leaves.map((l, i) =>
                  !filter || filter === l.level ? (
                    <button
                      className={'leaf-row ' + l.level}
                      key={l.leafIndex}
                      data-index={i}
                      onPointerMove={(e) => {
                        if (e.pointerType !== 'touch' && active !== i) focus(i)
                      }}
                      onPointerLeave={(e) => {
                        if (
                          e.pointerType !== 'touch' &&
                          active === i &&
                          document.activeElement !== e.currentTarget
                        )
                          focus(undefined)
                      }}
                      onFocus={() => focus(i)}
                      onBlur={() => focus(undefined)}
                      onClick={(e) => {
                        // Scrolling to the photo can move another row under a stationary mouse.
                        e.currentTarget.focus({ preventScroll: true })
                        toggle(true)
                        focus(i)
                        picture.current?.scrollIntoView({ block: 'nearest' })
                      }}
                      data-active={active === i}
                    >
                      <span>Vùng {l.leafIndex + 1}</span>
                      <span>{leafName(l)}</span>
                      <div className="track">
                        <div style={{ width: percent(score(l)!) }} />
                      </div>
                      <b>{percent(score(l)!)}</b>
                    </button>
                  ) : null,
                )}
              </div>
            </>
          )}
        </section>
        <aside className="stack">
          <section className={'panel diagnosis ' + a.level}>
            <div className="between">
              <h2>Chẩn đoán</h2>
              <Badge a={a} />
            </div>
            {confidence != null && (
              <>
                <div className="row">
                  <strong className="num">{confidence}</strong>
                  <small>độ tin cậy</small>
                </div>
                <div className="track">
                  <div style={{ width: confidence }} />
                </div>
              </>
            )}
            <p>{valid ? title(a) : 'Ảnh chưa đủ điều kiện để chẩn đoán.'}</p>
          </section>
          <section className="panel">
            <div className="between">
              <h2 className="row">
                <Icon name="mist" />
                {valid ? mist[a.mistMode] : 'Chưa có kết luận'}
              </h2>
              {valid && <small>Chế độ {a.mistMode}</small>}
            </div>
            <p>
              {ack
                ? ack.ackText
                  ? 'Phản hồi từ thiết bị: ' + ack.ackText
                  : 'Chưa nhận phản hồi từ thiết bị.'
                : 'Không có lệnh phun sương được ghi nhận.'}
            </p>
          </section>
          <section className="panel">
            <h2>Nên làm gì tiếp</h2>
            <ol>
              {advice
                .split(/\n+/)
                .filter(Boolean)
                .map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
            </ol>
          </section>
          <Lcd a={a} />
        </aside>
      </div>
    </>
  )
}
