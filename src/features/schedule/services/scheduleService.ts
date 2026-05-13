import api from '../../../config/api'
import type { ScheduleEntry } from '../../../types'

const scheduleService = {
  // month is 0-indexed (same as JS Date.getMonth())
  getByMonth: (year: number, month: number, areaId?: string) => {
    const url = areaId
      ? `/assignments/month/${month}/${year}/${areaId}`
      : `/assignments/month/${month}/${year}`
    return api.get(url).then((r) => {
      const d = r.data
      return (Array.isArray(d) ? d : (d.data ?? d.assignments ?? [])) as ScheduleEntry[]
    })
  },

  create: (data: Omit<ScheduleEntry, '_id'>) =>
    api.post('/assignments', data).then((r) => ((r.data as any).data ?? r.data) as ScheduleEntry),

  update: (id: string, data: Partial<ScheduleEntry>) =>
    api.put(`/assignments/${id}`, data).then((r) => ((r.data as any).data ?? r.data) as ScheduleEntry),

  delete: (id: string) => api.delete(`/assignments/${id}`),

  deleteByUserAndMonth: (userId: string, month: number, year: number) =>
    api.delete(`/assignments/user/${userId}/${month}/${year}`),
}

export default scheduleService
