import { useState, type FormEvent } from 'react'
import { Link, Navigate, useParams } from 'react-router'
import { useAuth } from '../auth/useAuth'
import { api } from '../api/client'
import {
  type Preferences,
  type Device,
  type Detail,
  type Analysis,
  useData,
  cropKeys,
  crops,
  percent,
  dateText,
} from '../api/garden'
import { useGarden, sections, sectionKeys, type Section } from '../api/workspace'
import { Toggle, Icon, Lcd, Unsupported } from '../components/Ui'

const intro = {
  appearance: '',
  device: 'Kiểm tra mạch Pico W ngoài vườn và mở khóa máy bơm từ xa.',
  crops: 'Bật những cây bạn đang trồng để theo dõi trong vườn.',
  schedule: 'Hệ thống sẽ dùng lịch bạn đã lưu khi dịch vụ tự chụp ảnh được hỗ trợ.',
  thresholds: 'Quyết định khi nào một chiếc lá bị coi là có bệnh.',
  notifications: 'Chọn cách bạn muốn nhận tin khi có kết quả.',
  account: 'Mật khẩu, đăng xuất và dữ liệu của bạn.',
}
export default function Settings() {
  const { section } = useParams()
  const key = section as Section
  const { device } = useGarden()
  const { data, error } = useData<Preferences>('/api/settings')
  if (!sectionKeys.includes(key)) return <Navigate to="/settings/appearance" replace />
  return data ? (
    <Editor key={key + '-' + device?.id} section={key} defaults={data} device={device} />
  ) : (
    <main className="wrap page">{error || 'Đang tải cài đặt…'}</main>
  )
}
function Editor({
  section,
  defaults,
  device,
}: {
  section: Section
  defaults: Preferences
  device?: Device
}) {
  const { refresh, theme, toggle } = useGarden()
  const { session, logout } = useAuth()
  const [saved, keep] = useState(defaults)
  const [p, set] = useState(saved)
  const [deviceName, setDeviceName] = useState(device?.name ?? '')
  const [name, rename] = useState(deviceName)
  const [busy, wait] = useState(false)
  const [msg, notify] = useState('')
  const [error, report] = useState('')
  const index = sectionKeys.indexOf(section)
  const editable =
    section !== 'appearance' && section !== 'account' && (section !== 'device' || !!device)
  function change(fields: Partial<Preferences>) {
    set({ ...p, ...fields })
    notify('')
    report('')
  }
  async function save(e: FormEvent) {
    e.preventDefault()
    report('')
    notify('')
    if (!p.cropsEnabled.length) return report('Chọn ít nhất một loại cây.')
    if (p.suspectThreshold >= p.diseaseThreshold)
      return report('Ngưỡng nghi bệnh phải thấp hơn ngưỡng có bệnh.')
    wait(true)
    try {
      if (section === 'device' && device) {
        const { mqttHost, mqttPort, topicPrefix } = device
        await api('/api/devices/' + device.id, {
          method: 'PUT',
          body: JSON.stringify({ name: name.trim(), mqttHost, mqttPort, topicPrefix }),
        })
        setDeviceName(name.trim())
        refresh()
      } else {
        const next = await api<Preferences>('/api/settings', { method: 'PUT', body: JSON.stringify(p) })
        keep(next)
        set(next)
      }
      notify('Đã lưu cài đặt.')
    } catch (e) {
      report((e as Error).message)
    } finally {
      wait(false)
    }
  }
  return (
    <main className="wrap">
      <form className="preferences" onSubmit={save}>
        <div className="pref-heading">
          <b>Cài đặt</b>
          <h1>{sections[section]}</h1>
          <p>{intro[section]}</p>
          {editable && (
            <div className="row">
              <button className="primary" disabled={busy}>
                Lưu cài đặt
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  set(saved)
                  rename(deviceName)
                  report('')
                  notify('Đã hoàn tác thay đổi.')
                }}
              >
                Hủy thay đổi
              </button>
            </div>
          )}
          {msg && <p role="status">{msg}</p>}
          {error && <p role="alert">{error}</p>}
        </div>
        <div className="stack">
          {section === 'appearance' && (
            <div className="pair">
              {(['light', 'dark'] as const).map((key, i) => (
                <button
                  type="button"
                  className="theme-card"
                  aria-pressed={theme === key}
                  key={key}
                  onClick={() => {
                    if (theme !== key) toggle()
                  }}
                >
                  <div className={'mini ' + key}>
                    <div>
                      <i />
                      <i />
                      <i />
                      <i />
                      <img alt="" src="/design/potato.jpg" />
                    </div>
                  </div>
                  <h2>{i ? 'Tối' : 'Sáng'}</h2>
                  <small>{theme === key ? 'Đang dùng' : 'Bấm để đổi'}</small>
                </button>
              ))}
            </div>
          )}
          {section === 'device' && <DevicePanel name={name} rename={rename} />}
          {section === 'crops' && (
            <div className="split crops">
              {cropKeys.map((key, i) => (
                <section className="panel" key={key}>
                  <img alt="" src={'/design/setting' + i + '.jpg'} />
                  <h3>{crops[key]}</h3>
                  <small>{['9 loại bệnh và lá khỏe', 'Đốm vòng, mốc sương', 'Đốm vi khuẩn'][i]}</small>
                  <div className="between">
                    Theo dõi
                    <Toggle
                      label={crops[key]}
                      value={p.cropsEnabled.includes(key)}
                      onChange={(v) =>
                        change({
                          cropsEnabled: v
                            ? [...p.cropsEnabled, key]
                            : p.cropsEnabled.filter((x) => x !== key),
                        })
                      }
                    />
                  </div>
                </section>
              ))}
            </div>
          )}
          {section === 'schedule' && <Schedule p={p} change={change} />}
          {section === 'thresholds' && (
            <>
              <div className="panel stack">
                <div className="scale">
                  {(['healthy', 'suspect', 'diseased'] as const).map((k, i) => (
                    <div
                      key={k}
                      className={k}
                      style={{
                        flex: [
                          p.suspectThreshold,
                          Math.max(0.01, p.diseaseThreshold - p.suspectThreshold),
                          1 - p.diseaseThreshold,
                        ][i],
                      }}
                    >
                      <b>{['Khỏe mạnh', 'Nghi bệnh', 'Bệnh'][i]}</b>
                      <small>
                        {
                          [
                            'Dưới ' + percent(p.suspectThreshold),
                            percent(p.suspectThreshold) + ' đến ' + percent(p.diseaseThreshold),
                            'Từ ' + percent(p.diseaseThreshold),
                          ][i]
                        }
                      </small>
                    </div>
                  ))}
                </div>
                {(['diseaseThreshold', 'suspectThreshold'] as const).map((field, i) => (
                  <label key={field} className={i ? 'suspect' : 'diseased'}>
                    <div className="between">
                      {i ? 'Cảnh báo nghi ngờ từ' : 'Kết luận có bệnh từ'}
                      <b className="num">{percent(p[field])}</b>
                    </div>
                    <input
                      type="range"
                      min={i ? 40 : 70}
                      max={i ? 85 : 98}
                      value={Math.round(p[field] * 100)}
                      onChange={(e) => change({ [field]: +e.target.value / 100 })}
                    />
                  </label>
                ))}
              </div>
              <div className="panel pair">
                <label className="field">
                  Số lá tối thiểu cùng kết luận
                  <input
                    required
                    type="number"
                    min={1}
                    max={6}
                    value={p.minVotes}
                    onChange={(e) => change({ minVotes: +e.target.value })}
                  />
                </label>
                <label className="field">
                  Độ sáng tối thiểu (0–255)
                  <input
                    type="number"
                    required
                    min={10}
                    max={100}
                    value={p.darkMaxBrightness}
                    onChange={(e) => change({ darkMaxBrightness: +e.target.value })}
                  />
                </label>
              </div>
            </>
          )}
          {section === 'notifications' && (
            <section className="panel stack">
              {(['notifySound', 'notifyBrowser', 'notifyEmail'] as const).map((k, i) => {
                const label = ['Âm báo', 'Thông báo trình duyệt', 'Email cuối ngày'][i]
                return (
                  <div className="between" key={k}>
                    <div>
                      <h3>{label}</h3>
                      <small>
                        {
                          [
                            'Phát tiếng khi kiểm tra xong',
                            'Khi có bệnh hoặc nghi bệnh',
                            'Chưa hỗ trợ gửi tự động',
                          ][i]
                        }
                      </small>
                    </div>
                    <Toggle
                      label={label}
                      value={p[k]}
                      onChange={async (v) => {
                        if (
                          k === 'notifyBrowser' &&
                          v &&
                          (!('Notification' in window) ||
                            (await Notification.requestPermission()) !== 'granted')
                        ) {
                          report('Trình duyệt chưa cấp quyền thông báo.')
                          return
                        }
                        change({ [k]: v })
                      }}
                    />
                  </div>
                )
              })}
              {p.notifyEmail && (
                <label className="field">
                  Giờ nhận báo cáo
                  <input
                    type="time"
                    required
                    value={p.emailTime.slice(0, 5)}
                    onChange={(e) => change({ emailTime: e.target.value })}
                  />
                </label>
              )}
            </section>
          )}
          {section === 'account' && (
            <section className="panel stack">
              <div className="between">
                <div>
                  <h3>{session?.gardenName}</h3>
                  <small>{session?.email}</small>
                </div>
                <div className="row">
                  <Unsupported style="btn" title="Đổi mật khẩu">
                    Đổi mật khẩu
                  </Unsupported>
                  <button type="button" onClick={logout}>
                    Đăng xuất
                  </button>
                </div>
              </div>
              <div className="between">
                <div>
                  <b className="red">Xóa toàn bộ lịch sử phân tích</b>
                  <p>Ảnh và kết quả sẽ bị xóa vĩnh viễn.</p>
                </div>
                <Unsupported title="Xóa toàn bộ lịch sử?">Xóa lịch sử</Unsupported>
              </div>
            </section>
          )}
          <div className="pair pager">
            {[index - 1, index + 1].map((n, i) =>
              sectionKeys[n] ? (
                <Link key={n} to={'/settings/' + sectionKeys[n]}>
                  <small>{i ? 'Phần tiếp theo' : 'Phần trước'}</small>
                  <b>{sections[sectionKeys[n]]}</b>
                </Link>
              ) : (
                <span key={n} />
              ),
            )}
          </div>
        </div>
      </form>
    </main>
  )
}

function Schedule({ p, change }: { p: Preferences; change: (fields: Partial<Preferences>) => void }) {
  const [custom, show] = useState(false)
  const standard =
    p.scheduleMode === 'times'
      ? p.scheduleTimes.map((t) => t.slice(0, 5)).join() === '08:00,16:00'
      : [2, 30].includes(p.intervalMinutes)
  return (
    <>
      <section className="panel">
        <div className="between">
          <div>
            <h3>Tự động kiểm tra</h3>
            <small>
              {p.scheduleMode === 'times'
                ? p.scheduleTimes.map((t) => t.slice(0, 5)).join(' và ') + ' mỗi ngày'
                : 'Mỗi ' + p.intervalMinutes + ' phút'}
            </small>
          </div>
          <Toggle
            label="Tự động kiểm tra"
            value={p.autoEnabled}
            onChange={(v) => change({ autoEnabled: v })}
          />
        </div>
        {p.scheduleMode === 'times' && (
          <div className="timeline">
            {p.scheduleTimes.map((t, i) => (
              <b key={i} style={{ left: (+t.slice(0, 2) * 60 + +t.slice(3, 5)) / 14.4 + '%' }}>
                {t.slice(0, 5)}
              </b>
            ))}
          </div>
        )}
        <small>Hiện chỉ lưu lịch. Máy chủ chưa tự chụp ảnh.</small>
      </section>
      <section className="panel">
        <h2>Tần suất</h2>
        <div className="preset">
          <button
            type="button"
            aria-pressed={!custom && standard && p.scheduleMode === 'times'}
            onClick={() => {
              show(false)
              change({ scheduleMode: 'times', scheduleTimes: ['08:00', '16:00'] })
            }}
          >
            08:00 và 16:00
          </button>
          {[2, 30].map((n) => (
            <button
              type="button"
              key={n}
              aria-pressed={!custom && p.scheduleMode === 'interval' && p.intervalMinutes === n}
              onClick={() => {
                show(false)
                change({ scheduleMode: 'interval', intervalMinutes: n })
              }}
            >
              Mỗi {n} phút
            </button>
          ))}
          <button type="button" aria-pressed={custom || !standard} onClick={() => show(true)}>
            Tùy chỉnh
          </button>
        </div>
        {(custom || !standard) && (
          <div className="row">
            <select
              aria-label="Kiểu lịch"
              value={p.scheduleMode}
              onChange={(e) => change({ scheduleMode: e.target.value as Preferences['scheduleMode'] })}
            >
              <option value="interval">Chu kỳ (phút)</option>
              <option value="times">Theo giờ</option>
            </select>
            {p.scheduleMode === 'interval' ? (
              <input
                type="number"
                aria-label="Số phút"
                required
                min={1}
                max={1440}
                value={p.intervalMinutes}
                onChange={(e) => change({ intervalMinutes: +e.target.value })}
              />
            ) : (
              p.scheduleTimes.map((t, i) => (
                <input
                  key={i}
                  type="time"
                  aria-label={'Giờ ' + (i + 1)}
                  required
                  value={t.slice(0, 5)}
                  onChange={(e) =>
                    change({
                      scheduleTimes: p.scheduleTimes.map((v, j) => (i === j ? e.target.value : v)),
                    })
                  }
                />
              ))
            )}
          </div>
        )}
      </section>
    </>
  )
}
function DevicePanel({ name, rename }: { name: string; rename: (s: string) => void }) {
  const { device, devices, choose, deviceError, online, refresh, live } = useGarden()
  const [msg, notify] = useState('')
  const [busy, wait] = useState(false)
  const [command, setCommand] = useState<number>()
  const path = device ? '/api/devices/' + device.id : ''
  const commands = useData<Detail['commands']>(command ? path + '/commands' : '', live.command_ack)
  const response = commands.data?.find((c) => c.id === command)
  const list = useData<Analysis[]>(device ? '/api/analyses?deviceId=' + device.id : '', live.analysis)
  const last = useData<Detail>(
    list.data?.length ? '/api/analyses/' + list.data[0].id : '',
    live.command_ack,
  )
  async function action(unlock: boolean) {
    if (unlock && !window.confirm('Gửi lệnh mở khóa bơm tới ' + name + '?')) return
    wait(true)
    try {
      if (unlock) {
        const r = await api<{ id: number; ackText?: string }>(path + '/commands', {
          method: 'POST',
          body: JSON.stringify({ command: 'UNLOCK' }),
        })
        setCommand(r.id)
        notify(r.ackText || 'Đã gửi lệnh mở khóa bơm. Chưa có xác nhận.')
      } else {
        setCommand(undefined)
        const s = await api<{ online: boolean | null }>(path + '/status')
        notify(
          s.online == null
            ? 'Chưa rõ trạng thái'
            : s.online
              ? 'Thiết bị trực tuyến'
              : 'Thiết bị ngoại tuyến',
        )
        refresh()
      }
    } catch (e) {
      notify((e as Error).message)
    } finally {
      wait(false)
    }
  }
  if (!device)
    return <p className="panel">{deviceError || 'Chưa có thiết bị được liên kết với vườn.'}</p>
  return (
    <>
      <section className="panel stack">
        <div className="between">
          <div>
            <h3>Raspberry Pi Pico W</h3>
            <small>
              {device.lastSeenAt ? 'Cập nhật ' + dateText(device.lastSeenAt) : 'Chưa nhận dữ liệu'}
            </small>
          </div>
          {devices.length > 1 && (
            <select
              aria-label="Chọn thiết bị"
              value={device.id}
              onChange={(e) => choose(+e.target.value)}
            >
              {devices.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          )}
          <b>{online == null ? 'Chưa rõ trạng thái' : online ? 'Trực tuyến' : 'Ngoại tuyến'}</b>
        </div>
        <div className="pair">
          <label className="field">
            Tên thiết bị
            <input required maxLength={100} value={name} onChange={(e) => rename(e.target.value)} />
          </label>
          <label className="field">
            Mã thiết bị
            <input readOnly value={device.topicPrefix.split('/').pop()} />
          </label>
          <label className="field">
            MQTT broker
            <input readOnly value={device.mqttHost + ':' + device.mqttPort} />
          </label>
          <label className="field">
            Topic
            <input readOnly value={device.topicPrefix} />
          </label>
        </div>
        <div className="row">
          <button type="button" disabled={busy} onClick={() => action(false)}>
            <Icon name="wifi" />
            Kiểm tra kết nối
          </button>
          <button type="button" disabled={busy} onClick={() => action(true)}>
            <Icon name="unlock" />
            Mở khóa bơm
          </button>
        </div>
        {msg && <p role="status">{response?.ackText || msg}</p>}
      </section>
      <Lcd device a={last.data} />
    </>
  )
}
