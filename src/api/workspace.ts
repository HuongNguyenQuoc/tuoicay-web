import { useOutletContext } from 'react-router'
import type { useTheme } from '../theme'
import type { Device, useEvents } from './garden'

export const sections = {
  appearance: 'Giao diện',
  device: 'Thiết bị vườn',
  crops: 'Cây trồng',
  schedule: 'Lịch tự động',
  thresholds: 'Ngưỡng cảnh báo',
  notifications: 'Thông báo',
  account: 'Tài khoản',
}
export type Section = keyof typeof sections
export const sectionKeys = Object.keys(sections) as Section[]
export interface Workspace extends ReturnType<typeof useTheme> {
  live: ReturnType<typeof useEvents>
  devices: Device[]
  device?: Device
  choose: (id: number) => void
  refresh: () => void
  deviceError?: string
  online?: boolean | null
}
export const useGarden = () => useOutletContext<Workspace>()
