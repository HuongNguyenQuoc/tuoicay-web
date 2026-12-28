import { Link } from 'react-router'
import { type Detail, percent, score, cropOf, crops, disease, mist } from '../api/garden'
import { usePhoto } from '../api/usePhoto'
import { Badge } from './Ui'
import { Regions } from './Regions'

function Headline({ a }: { a: Detail }) {
  const crop = cropOf(a)
  if (!crop || a.status !== 'ok') return <>{disease(a)}</>
  const name = disease(a).split(' (')[0]
  return (
    <>
      {crops[crop]}
      <br />
      {a.level === 'healthy'
        ? 'khỏe mạnh'
        : (a.level === 'suspect' ? 'nghi bị ' : 'bị ') + name.charAt(0).toLowerCase() + name.slice(1)}
    </>
  )
}

export default function LeafScene({ a }: { a: Detail }) {
  const { url, error } = usePhoto(a.id)
  const suspect = a.leaves.filter((l) => l.level === 'suspect').length
  const diseased = a.leaves.filter((l) => l.level === 'diseased').length
  return (
    <section className="scroll-scene">
      <div className="sticky-stage">
        <div className="wrap intro">
          <div className="row">
            <Badge a={a} />
          </div>
          <h1>
            <Headline a={a} />
          </h1>
          <p>
            {a.status === 'ok' ? (
              <>
                Phát hiện {a.leavesFound} vùng lá, đã phân tích {a.leaves.length} vùng.
                {diseased > 0 && ` ${diseased} vùng có bệnh.`}
                {suspect > 0 && ` ${suspect} vùng nghi bệnh.`} Độ tin cậy{' '}
                {score(a) == null ? '—' : percent(score(a)!)}.{' '}
                {a.commands?.some((c) => c.command.startsWith('MIST:') && c.ackAt)
                  ? 'Thiết bị đã phản hồi'
                  : 'Đề xuất'}{' '}
                · {mist[a.mistMode].toLowerCase()}.
              </>
            ) : (
              'Hãy chụp lại ảnh lá trong điều kiện đủ sáng.'
            )}
          </p>
          <div className="row">
            <Link className="btn primary" to={'/analyses/' + a.id}>
              Xem chi tiết
            </Link>
            <Link className="btn" to="/analyze">
              Phân tích ảnh mới
            </Link>
          </div>
        </div>
        <div className="floating">
          {url ? (
            <div
              className="plane"
              style={{
                aspectRatio: a.width + '/' + a.height,
                maxWidth: 'calc(75svh * ' + a.width / a.height + ')',
              }}
            >
              <img className="original" src={url} alt="Ảnh phân tích gần nhất" />
              <Regions key={a.id} a={a} url={url} />
            </div>
          ) : (
            <p>{error ? 'Không tải được ảnh' : 'Đang tải ảnh…'}</p>
          )}
        </div>
      </div>
    </section>
  )
}
