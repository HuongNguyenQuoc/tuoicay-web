import { useEffect, useState } from 'react'
import { api, request, ApiError } from './client'

export type Level = 'healthy' | 'suspect' | 'diseased'
export interface Leaf {
  leafIndex: number
  x1: number
  y1: number
  x2: number
  y2: number
  level: Level
  diseaseClass: string
  diseaseProb: number
  diseaseClassProb: number
}
export interface Analysis {
  source: string
  diseaseClass?: string
  diseaseClassProb?: number
  brightness: number
  durationMs: number
  id: number
  createdAt: string
  deviceId?: number
  status: 'ok' | 'too_dark' | 'no_leaf'
  level?: Level
  diseaseName?: string
  healthyClass?: string
  diseaseProb?: number
  advice?: string
  lcdLine1: string
  lcdLine2: string
  mistMode: number
  width: number
  height: number
  leavesFound: number
}
export interface Detail extends Analysis {
  leaves: Leaf[]
  commands: { id: number; command: string; ackText?: string; ackAt?: string }[]
}
export interface Device {
  mqttHost: string
  mqttPort: number
  topicPrefix: string
  lastSeenAt?: string
  id: number
  name: string
}
export interface Reading {
  recordedAt: string
  soilFault: boolean
  moisture: number
  airHumidity: number | null
  temperature: number | null
  lux: number
  tankLevel: number | null
  tankEmpty: boolean
  pump: boolean
  mist: boolean
  mistMode: number
}
export const labels = {
  healthy: 'Khỏe mạnh',
  suspect: 'Nghi bệnh',
  diseased: 'Có bệnh',
  too_dark: 'Ảnh thiếu sáng',
  no_leaf: 'Không thấy lá',
}
export const mist = ['', 'Phun bình thường', 'Tạm dừng phun', 'Tăng cường phun']
export const dateText = (time: string) =>
  new Date(time).toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
export const percent = (p: number) => Math.round(p * 100) + '%'
export function title(a: Analysis) {
  if (a.status !== 'ok') return labels[a.status]
  if (a.level === 'healthy') {
    const crop = (
      { Tomato: 'Cà chua', Potato: 'Khoai tây', Pepper: 'Ớt chuông' } as Record<string, string>
    )[a.healthyClass?.split('_')[0] ?? '']
    return crop ? crop + ' khỏe mạnh' : 'Lá khỏe mạnh'
  }
  return a.diseaseName ?? 'Chưa xác định'
}

// Keep the last snapshot visible during live updates, never across resource IDs.
export function useData<T>(
  path: string,
  revision = 0,
  allowMissing = false,
): { data?: T; error?: string } {
  const [result, set] = useState<{ path: string; data?: T; error?: string }>()
  useEffect(() => {
    if (!path) return
    const controller = new AbortController()
    api<T>(path, { signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) set({ path, data })
      })
      .catch((error) => {
        if (controller.signal.aborted) return
        if (allowMissing && error instanceof ApiError && error.status === 404)
          set({ path, data: null as T })
        else set({ path, error: error.message })
      })
    return () => controller.abort()
  }, [path, revision, allowMissing])
  return result?.path === path ? result : {}
}

export function useEvents() {
  const [updates, set] = useState({ analysis: 0, command_ack: 0, status: 0, telemetry: 0 })
  const [offline, mark] = useState(false)
  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    let retry: number
    async function listen() {
      try {
        const res = await request('/api/stream', { signal, headers: { Accept: 'text/event-stream' } })
        const reader = res.body!.pipeThrough(new TextDecoderStream()).getReader()
        mark(false)
        set((u) => ({
          analysis: u.analysis + 1,
          command_ack: u.command_ack + 1,
          status: u.status + 1,
          telemetry: u.telemetry + 1,
        }))
        let buffer = ''
        while (!signal.aborted) {
          const { done, value } = await reader.read()
          if (done) break
          const blocks = (buffer + value).split(/\r?\n\r?\n/)
          buffer = blocks.pop()!
          for (const block of blocks) {
            const event = block.match(
              /^event:\s*(analysis|command_ack|status|telemetry)\s*$/m,
            )?.[1] as keyof typeof updates
            if (event) set((u) => ({ ...u, [event]: u[event] + 1 }))
          }
        }
      } catch {
        /* Reconnect after transport failures. */
      }
      if (!signal.aborted) {
        mark(true)
        retry = window.setTimeout(listen, 5000)
      }
    }
    void listen()
    return () => {
      controller.abort()
      clearTimeout(retry)
    }
  }, [])
  return { ...updates, offline }
}

export const crops = { tomato: 'Cà chua', potato: 'Khoai tây', pepper: 'Ớt chuông' }
export type Crop = keyof typeof crops
export const cropKeys = Object.keys(crops) as Crop[]
export const sources: Record<string, string> = {
  upload: 'Tải ảnh lên',
  webcam: 'Webcam',
  sample: 'Ảnh mẫu',
  schedule: 'Lịch tự động',
}
export interface Preferences {
  autoEnabled: boolean
  scheduleMode: 'times' | 'interval'
  scheduleTimes: string[]
  intervalMinutes: number
  cropsEnabled: Crop[]
  diseaseThreshold: number
  suspectThreshold: number
  minVotes: number
  darkMaxBrightness: number
  notifySound: boolean
  notifyBrowser: boolean
  notifyEmail: boolean
  emailTime: string
}
export function cropOf(a: Analysis) {
  const code = a.level === 'healthy' ? a.healthyClass : a.diseaseClass
  return cropKeys.find(
    (k) =>
      code?.toLowerCase().startsWith(k + '_') ||
      (!code && a.level !== 'healthy' && a.diseaseName?.startsWith(crops[k])),
  )
}
export function disease(a: Analysis) {
  return title(a)
    .split(/\s+[–—-]\s+/)
    .pop()!
}
export function score(a: Analysis | Leaf) {
  if (a.diseaseProb == null) return undefined
  return a.level === 'healthy' ? 1 - a.diseaseProb : a.diseaseProb
}
export function diagnosisPercent(a: Analysis) {
  if (a.status !== 'ok') return undefined
  // Reuse the whole percentage saved for the LCD, including historical results.
  const lcdPercent = a.lcdLine1?.match(/\b(?:100|\d{1,2})%/)?.[0]
  if (lcdPercent) return lcdPercent
  const value = score(a)
  return value == null ? undefined : Math.floor(value * 100) + '%'
}
export function time(iso: string, year = false) {
  const date = new Date(iso)
  return (
    date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) +
    ', ' +
    date.toLocaleDateString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      ...(year ? { year: 'numeric' } : {}),
    })
  )
}

const names: Record<string, string> = {
  Bacterial_spot: 'Đốm vi khuẩn',
  Early_blight: 'Đốm vòng',
  Late_blight: 'Mốc sương',
  Leaf_Mold: 'Nấm mốc lá',
  Mosaic: 'Virus khảm lá',
  Septoria: 'Đốm lá Septoria',
  Spider_mites: 'Nhện đỏ',
  Target_Spot: 'Đốm mục tiêu',
  Yellow_Curl: 'Virus xoăn vàng lá',
}
export function leafName(l: Leaf) {
  return l.level === 'healthy'
    ? 'Khỏe mạnh'
    : (names[l.diseaseClass?.replace(/^[^_]+_/, '')] ?? 'Chưa xác định')
}

// POST /analyses currently reports every multipart image as "upload".
// Keep only the origin for this browser tab, never the image or credentials.
function sourceKey(a: Analysis) {
  return 'tramvuon-source:' + a.id + ':' + a.createdAt
}
export function rememberSource(a: Analysis, source: string) {
  if (source !== 'upload') {
    try {
      sessionStorage.setItem(sourceKey(a), source)
    } catch {
      /* Use server metadata. */
    }
  }
}
export function sourceOf(a: Analysis) {
  if (a.source !== 'upload') return a.source
  try {
    return sessionStorage.getItem(sourceKey(a)) || a.source
  } catch {
    return a.source
  }
}
