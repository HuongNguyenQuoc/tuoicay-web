import { useState } from 'react'
import { Link } from 'react-router'
import {
  type Analysis,
  type Detail,
  type Reading,
  type Preferences,
  useData,
  cropKeys,
  crops,
  cropOf,
  labels,
  disease,
  title,
  time,
  percent,
} from '../api/garden'
import { useGarden } from '../api/workspace'
import { usePhoto } from '../api/usePhoto'
import { api } from '../api/client'
import { Badge, Icon, Lcd, Toggle } from '../components/Ui'
import { photoAngle, recentLimit, useDashboardMotion } from '../components/useDashboardMotion'
import LeafScene from '../components/LeafScene'

function Sensors() {
  const { device, devices, online, live, choose, deviceError } = useGarden()
  const { data: r, error } = useData<Reading | null>(
    device ? '/api/devices/' + device.id + '/readings/latest' : '',
    live.telemetry,
    true,
  )
  const unit = (v: number | null | undefined, s: string) =>
    v == null ? '—' : v.toLocaleString('vi-VN') + s
  return (
    <section className="sensors wrap">
      {device ? (
        <>
          <div className="row">
            <strong className="num">{r?.soilFault ? 'Lỗi' : unit(r?.moisture, '%')}</strong>
            <div>
              <b>Độ ẩm đất</b>
              {devices.length > 1 ? (
                <select
                  aria-label="Thiết bị"
                  value={device.id}
                  onChange={(e) => choose(+e.target.value)}
                >
                  {devices.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              ) : (
                <small>{device.name}</small>
              )}
              <small>
                {online == null ? 'Chưa rõ trạng thái' : online ? 'Trực tuyến' : 'Ngoại tuyến'}
              </small>
            </div>
          </div>
          {[
            [unit(r?.temperature, '°C'), 'Nhiệt độ'],
            [unit(r?.airHumidity, '%'), 'Ẩm không khí'],
            [unit(r?.lux, ' lux'), 'Ánh sáng'],
            [r?.tankEmpty ? 'Cạn' : unit(r?.tankLevel, '%'), 'Bể nước'],
            [!r ? '—' : r.pump ? 'Đang bật' : 'Đang tắt', 'Bơm gốc'],
            [!r ? '—' : r.mistMode === 2 ? 'Tạm dừng' : r.mist ? 'Đang phun' : 'Đang tắt', 'Phun sương'],
          ].map(([value, label]) => (
            <div key={label}>
              <b className={value === 'Tạm dừng' || value === 'Cạn' ? 'caution' : ''}>{value}</b>
              <small>{label}</small>
            </div>
          ))}
          {r === null && <small>Chưa có dữ liệu cảm biến.</small>}
        </>
      ) : (
        <>
          <p>{deviceError || 'Chưa có thiết bị trong vườn.'}</p>
          <Link className="btn" to="/settings/device">
            Thiết bị vườn
          </Link>
        </>
      )}
      {device && (deviceError || error) && <p role="alert">{deviceError || error}</p>}
    </section>
  )
}
const levels = ['diseased', 'suspect', 'healthy'] as const
function Meter({ items }: { items: Analysis[] }) {
  return (
    <div className="meter">
      <div className="meter-fill">
        {levels.map((level) => (
          <i
            key={level}
            className={level}
            style={{ flex: items.filter((a) => a.level === level).length }}
          />
        ))}
      </div>
    </div>
  )
}
function Stats({ items }: { items: Analysis[] }) {
  const [crop, filter] = useState('')
  const [now] = useState(Date.now)
  const week = items.filter((a) => Date.parse(a.createdAt) >= now - 604800000)
  const rows = week.filter((a) => !crop || cropOf(a) === crop)
  const valid = rows.filter((a) => a.status === 'ok')
  return (
    <section className="panel stats">
      <div className="between">
        <h2>Thống kê 7 ngày qua</h2>
        <div className="chips">
          {['', ...cropKeys].map((k) => (
            <button key={k} aria-pressed={crop === k} onClick={() => filter(k)}>
              {crops[k as keyof typeof crops] || 'Tất cả'}
            </button>
          ))}
        </div>
      </div>
      <div className="totals">
        <div>
          <strong className="num">{rows.length}</strong>
          <small>lượt kiểm tra</small>
        </div>
        <div>
          <Meter items={valid} />
          <div className="split">
            {levels.map((k) => {
              const count = valid.filter((a) => a.level === k).length
              return (
                <div key={k} className={k}>
                  <b className="num">{count}</b> <small>{percent(count / (valid.length || 1))}</small>
                  <div>{labels[k]}</div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
      {cropKeys.map((key, i) => {
        if (crop && crop !== key) return null
        const group = valid.filter((a) => cropOf(a) === key)
        const sick = group.filter((a) => a.level === 'diseased')
        const counts = new Map<string, number>()
        for (const item of sick) {
          const name = disease(item)
          counts.set(name, (counts.get(name) ?? 0) + 1)
        }
        const common = [...counts].sort((a, b) => b[1] - a[1])[0]?.[0]
        return (
          <div className="stat-row" key={key}>
            <div className="row">
              <img alt="" src={'/design/stat' + i + '.png'} />
              <b>{crops[key]}</b>
            </div>
            <small>{group.length} lượt</small>
            <Meter items={group} />
            <small>
              {sick.length} bệnh, {group.filter((a) => a.level === 'suspect').length} nghi
            </small>
            <small>{common ? 'Hay gặp: ' + common : 'Chưa ghi nhận bệnh'}</small>
          </div>
        )
      })}
      {(items.length >= 50 || rows.length > valid.length) && (
        <small>
          {items.length >= 50 ? 'Dựa trên tối đa 50 lượt gần nhất. ' : ''}
          {rows.length > valid.length &&
            rows.length - valid.length + ' ảnh chưa đủ điều kiện chẩn đoán.'}
        </small>
      )}
    </section>
  )
}
function Schedule() {
  const { data, error } = useData<Preferences>('/api/settings')
  const [saved, set] = useState<Preferences>()
  const [pending, wait] = useState(false)
  const [msg, notify] = useState('')
  const prefs = saved ?? data
  async function update(change: Partial<Preferences>) {
    if (!prefs || pending) return
    wait(true)
    try {
      set(
        await api<Preferences>('/api/settings', {
          method: 'PUT',
          body: JSON.stringify({ ...prefs, ...change }),
        }),
      )
      notify('Đã lưu lịch. Máy chủ chưa tự chụp ảnh.')
    } catch (e) {
      notify((e as Error).message)
    } finally {
      wait(false)
    }
  }
  return (
    <section className="panel schedule">
      <div className="between">
        <h2>Kiểm tra tự động</h2>
        {prefs && (
          <Toggle
            label="Kiểm tra tự động"
            value={prefs.autoEnabled}
            onChange={(v) => update({ autoEnabled: v })}
          />
        )}
      </div>
      <div className="preset">
        <button
          disabled={!prefs || pending}
          aria-pressed={
            prefs?.scheduleMode === 'times' &&
            prefs.scheduleTimes.map((t) => t.slice(0, 5)).join() === '08:00,16:00'
          }
          onClick={() => update({ scheduleMode: 'times', scheduleTimes: ['08:00', '16:00'] })}
        >
          08:00 và 16:00
        </button>
        {[2, 30].map((n) => (
          <button
            key={n}
            disabled={!prefs || pending}
            aria-pressed={prefs?.scheduleMode === 'interval' && prefs.intervalMinutes === n}
            onClick={() => update({ scheduleMode: 'interval', intervalMinutes: n })}
          >
            Mỗi {n} phút
          </button>
        ))}
        <Link className="btn" to="/settings/schedule">
          Tùy chỉnh
        </Link>
      </div>
      <div className="between">
        <small>{msg || error || 'Chưa hỗ trợ tự chụp ảnh'}</small>
        <Link className="text-link" to="/analyze">
          Chạy ngay
        </Link>
      </div>
    </section>
  )
}
function Recent({ items }: { items: Analysis[] }) {
  const steps = items.length - 1
  return (
    <section
      className={'recent' + (steps ? ' multiple' : '')}
      style={
        steps ? { height: 'calc(100dvh + ' + (160 * steps) / (recentLimit - 1) + 'svh)' } : undefined
      }
      aria-labelledby="recent-title"
    >
      <div className="recent-stage">
        <div className="wrap between">
          <h2 id="recent-title">Hoạt động gần đây</h2>
          <Link className="text-link" to="/history">
            Xem tất cả
          </Link>
        </div>
        <div className="gallery">
          <div className="wheel">
            {items.map((a, i) => (
              <div
                className="shot"
                key={a.id}
                style={{ transform: 'rotateY(' + i * photoAngle + 'deg) translateZ(var(--radius))' }}
                onFocus={(e) => {
                  // Bring the link reached by Tab to the front, including back-facing cards.
                  if (
                    !steps ||
                    !e.target.matches(':focus-visible') ||
                    matchMedia('(prefers-reduced-motion: reduce)').matches
                  )
                    return
                  const section = e.currentTarget.closest<HTMLElement>('.recent')!
                  const distance = section.offsetHeight - section.firstElementChild!.clientHeight
                  window.scrollBy(0, section.getBoundingClientRect().top + (distance * i) / steps)
                }}
              >
                <PhotoCard a={a} compact />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
export function PhotoCard({ a, compact = false }: { a: Analysis; compact?: boolean }) {
  const { url, error } = usePhoto(a.id)
  return (
    <Link className={'photo' + (compact ? ' compact' : '')} to={'/analyses/' + a.id}>
      {url ? (
        <img alt="" src={url} />
      ) : (
        <div className="missing">{error ? 'Ảnh không khả dụng' : 'Đang tải…'}</div>
      )}
      <div className="photo-info">
        <div className="between">
          <Badge a={a} />
          {!compact && <small>{time(a.createdAt)}</small>}
        </div>
        <b>{title(a)}</b>
        <small>
          {compact
            ? time(a.createdAt)
            : a.status === 'ok'
              ? (a.diseaseProb != null
                  ? percent(a.level === 'healthy' ? 1 - a.diseaseProb : a.diseaseProb) + ', '
                  : '') + ['', 'phun bình thường', 'dừng phun', 'tăng phun'][a.mistMode]
              : 'Cần chụp lại ảnh'}
        </small>
      </div>
    </Link>
  )
}

export default function HomePage() {
  const { live } = useGarden()
  const items = useData<Analysis[]>('/api/analyses', live.analysis)
  const id = items.data?.[0]?.id
  const { data: a, error } = useData<Detail>(id ? '/api/analyses/' + id : '', live.command_ack)
  const recent = items.data?.slice(0, recentLimit) ?? []
  const main = useDashboardMotion(a?.id, recent.length)
  return (
    <main className="home" ref={main}>
      {a ? (
        <LeafScene a={a} key={a.id} />
      ) : (
        <div className="empty-hero">
          <div className="wrap">
            {items.error || error ? (
              <p role="alert">{items.error || error}</p>
            ) : items.data?.length === 0 ? (
              <>
                <h1>Kiểm tra sức khỏe lá</h1>
                <p>Chọn ảnh lá cà chua, khoai tây hoặc ớt chuông để bắt đầu.</p>
                <Link className="btn primary" to="/analyze">
                  Phân tích ảnh đầu tiên
                </Link>
              </>
            ) : (
              <p>Đang tải kết quả…</p>
            )}
          </div>
        </div>
      )}
      <Sensors />
      <div className="wrap">
        <div className="overview-pair">
          <div className="reveal">{items.data && <Stats items={items.data} />}</div>
          <div className="reveal">
            <Lcd a={a} />
          </div>
        </div>
        <div className="quick-grid">
          <section className="panel quick">
            <h2>Kiểm tra nhanh</h2>
            {[
              ['upload', 'Tải ảnh lên', 'JPG hoặc PNG'],
              ['camera', 'Chụp webcam', 'Camera máy tính'],
              ['image', 'Bộ ảnh mẫu', 'Chọn từ thư viện'],
            ].map(([icon, text, note]) => (
              <Link key={icon} to={'/analyze?source=' + icon}>
                <Icon name={icon} />
                <div>
                  <b>{text}</b>
                  <small>{note}</small>
                </div>
                <Icon name="right" />
              </Link>
            ))}
          </section>
          <Schedule />
        </div>
      </div>
      {recent.length > 0 && <Recent items={recent} />}
    </main>
  )
}
