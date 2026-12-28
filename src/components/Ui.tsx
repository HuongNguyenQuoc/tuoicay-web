import { useRef, type ReactNode } from 'react'
import { labels, type Detail, type Analysis } from '../api/garden'

export function Icon({ name }: { name: string }) {
  const path = '/design/' + name
  const paired = !['scan', 'cam', 'snapshot', 'whiteLogo', 'tick', 'selected'].includes(name)
  return (
    <span aria-hidden className={'icon icon-' + name}>
      <img alt="" className={paired ? 'day' : ''} src={path + '.svg'} />
      {paired && <img alt="" className="night" src={path + '-dark.svg'} />}
    </span>
  )
}
export function Unsupported({
  title,
  children,
  style = 'danger',
}: {
  title: string
  children: ReactNode
  style?: string
}) {
  const ref = useRef<HTMLDialogElement>(null)
  return (
    <>
      <button type="button" className={style} onClick={() => ref.current?.showModal()}>
        {children}
      </button>
      <dialog ref={ref} aria-label={title}>
        <h2>{title}</h2>
        <p>Tính năng này chưa được hỗ trợ. Dữ liệu của bạn được giữ nguyên.</p>
        <button type="button" onClick={() => ref.current?.close()}>
          Đóng
        </button>
      </dialog>
    </>
  )
}
export function Badge({ a }: { a: Analysis }) {
  const state = a.level ?? (a.status === 'ok' ? 'no_leaf' : a.status)
  return <span className={'badge ' + state}>{labels[state]}</span>
}
export function Lcd({ a, device = false }: { a?: Detail; device?: boolean }) {
  const ack = a?.commands?.find((c) => c.command.startsWith('AI:') && c.ackAt)
  return (
    <section className="panel lcd-card">
      <h2>{device ? 'Màn hình ngoài vườn' : 'Màn hình LCD ở vườn'}</h2>
      <div className={'lcd' + (device ? ' tilted' : '')}>
        <div>
          {a?.lcdLine1 || '---'}
          <br />
          {a?.lcdLine2 || '---'}
        </div>
      </div>
      <small>
        {ack?.ackAt ? (
          <>
            <Icon name="check" /> Thiết bị phản hồi lúc {new Date(ack.ackAt).toLocaleTimeString('vi-VN')}
          </>
        ) : !a ? (
          'Chưa có kết quả'
        ) : a.deviceId ? (
          'Chưa nhận phản hồi từ thiết bị'
        ) : (
          'Bản xem trước · Chưa gửi tới thiết bị'
        )}
      </small>
    </section>
  )
}
export function Toggle({
  label,
  value,
  onChange,
}: {
  label: string
  value: boolean
  onChange: (v: boolean) => void
}) {
  return (
    <button
      type="button"
      role="switch"
      className="toggle"
      aria-checked={value}
      aria-label={label}
      onClick={() => onChange(!value)}
    >
      {value && <Icon name={label === 'Khung nhận diện' ? 'boxToggle' : 'toggle'} />}
    </button>
  )
}
