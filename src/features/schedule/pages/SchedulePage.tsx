import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { Icon, Button, NameCell } from '../../../components/ui'
import type { Area, User, WorkType, ScheduleEntry } from '../../../types'
import userService from '../../usuarios/services/userService'
import areaService from '../../usuarios/services/areaService'
import scheduleService from '../services/scheduleService'
import workTypeService from '../services/workTypeService'
import { useAuth } from '../../../context/AuthContext'

const MES_NOMBRES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']

type ScheduleMap = Record<string, ScheduleEntry>

function buildScheduleMap(entries: ScheduleEntry[]): ScheduleMap {
  const map: ScheduleMap = {}
  entries.forEach((e) => {
    const start = new Date(e.startDate)
    const end = new Date(e.endDate)
    const cur = new Date(start)
    while (cur <= end) {
      const key = `${cur.getMonth()}-${cur.getFullYear()}-${cur.getDate()}-${e.userId}`
      map[key] = e
      cur.setDate(cur.getDate() + 1)
    }
  })
  return map
}

// ── Work Types Management Modal ──────────────────────────────────────────────

interface WorkTypesModalProps {
  workTypes: WorkType[]
  onClose: () => void
  onSaved: () => void
}

const WorkTypesModal: React.FC<WorkTypesModalProps> = ({ workTypes, onClose, onSaved }) => {
  const [editingCode, setEditingCode] = useState<string | null>(null)
  const [code, setCode] = useState('')
  const [label, setLabel] = useState('')
  const [color, setColor] = useState('#2563EB')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null)

  const resetForm = () => {
    setCode(''); setLabel(''); setColor('#2563EB'); setEditingCode(null); setError(null)
  }

  const handleEdit = (wt: WorkType) => {
    setEditingCode(wt.code)
    setCode(wt.code)
    setLabel(wt.label)
    setColor(wt.color)
    setError(null)
  }

  const handleSave = async () => {
    if (!code || !label || !color) { setError('Completa todos los campos.'); return }
    setLoading(true)
    setError(null)
    try {
      if (editingCode) {
        await workTypeService.update(editingCode, { label, color })
      } else {
        await workTypeService.create({ code: code.toUpperCase(), label, color })
      }
      onSaved()
      resetForm()
    } catch {
      setError('Error al guardar el tipo de actividad.')
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (wtCode: string) => {
    setLoading(true)
    setError(null)
    try {
      await workTypeService.delete(wtCode)
      onSaved()
      setConfirmDelete(null)
    } catch {
      setError('Error al eliminar el tipo de actividad.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <div className="modal-overlay" onClick={onClose} />
      <div
        className="modal"
        style={{ position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', zIndex: 51, margin: 0, minWidth: 480, maxWidth: 580, width: '90vw' }}
      >
        <div className="modal__header">
          <h2 className="modal__title">Gestionar tipos de actividad</h2>
          <button className="btn btn--ghost btn--icon" onClick={onClose}><Icon name="close" size={18} /></button>
        </div>
        <div className="modal__body" style={{ padding: 0 }}>
          {error && (
            <div style={{ margin: '12px 20px 0', padding: '10px 14px', background: 'var(--danger-soft)', border: '1px solid var(--danger-border)', borderRadius: 'var(--radius-sm)', fontSize: 'var(--fs-sm)', color: 'var(--danger)' }}>
              {error}
            </div>
          )}

          {/* Tabla de tipos existentes */}
          <div style={{ overflowX: 'auto' }}>
            <table className="tbl">
              <thead>
                <tr>
                  <th style={{ width: 70 }}>Código</th>
                  <th>Descripción</th>
                  <th style={{ width: 130 }}>Color</th>
                  <th style={{ width: 80, textAlign: 'right' }}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {workTypes.length === 0 ? (
                  <tr>
                    <td colSpan={4} style={{ textAlign: 'center', color: 'var(--fg-muted)', padding: '20px 0' }}>
                      No hay tipos configurados.
                    </td>
                  </tr>
                ) : workTypes.map((wt) => (
                  <tr key={wt.code}>
                    <td>
                      <span className="mono" style={{ fontWeight: 700, fontSize: 12 }}>{wt.code}</span>
                    </td>
                    <td>{wt.label}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span style={{ width: 16, height: 16, borderRadius: 3, background: wt.color, border: '1px solid var(--border)', flexShrink: 0 }} />
                        <span className="mono" style={{ fontSize: 11, color: 'var(--fg-2)' }}>{wt.color.toUpperCase()}</span>
                      </div>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'flex', gap: 4, justifyContent: 'flex-end' }}>
                        <button className="btn btn--ghost btn--icon" onClick={() => handleEdit(wt)} title="Editar">
                          <Icon name="edit" size={14} />
                        </button>
                        <button
                          className="btn btn--ghost btn--icon"
                          onClick={() => setConfirmDelete(wt.code)}
                          title="Eliminar"
                          style={{ color: 'var(--danger)' }}
                        >
                          <Icon name="trash" size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Formulario nuevo/editar */}
          <div style={{ padding: '16px 20px', borderTop: '1px solid var(--border)', background: 'var(--surface-2)' }}>
            <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 600, color: 'var(--fg-2)', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 10 }}>
              {editingCode ? 'Editar tipo' : 'Nuevo tipo'}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '80px 1fr 90px', gap: 10 }}>
              <div className="field">
                <label className="field__label">Código</label>
                <input
                  className="input"
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  maxLength={6}
                  placeholder="TRA"
                  disabled={!!editingCode}
                />
              </div>
              <div className="field">
                <label className="field__label">Descripción</label>
                <input
                  className="input"
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  placeholder="Ej. Trabajo en campo"
                />
              </div>
              <div className="field">
                <label className="field__label">Color</label>
                <input
                  className="input"
                  type="color"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  style={{ padding: '2px 4px', height: 36, cursor: 'pointer' }}
                />
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
              <button className="btn btn--primary" onClick={handleSave} disabled={loading}>
                {loading ? 'Guardando…' : editingCode ? 'Actualizar' : 'Agregar'}
              </button>
              {editingCode && (
                <button className="btn" onClick={resetForm}>Cancelar</button>
              )}
            </div>
          </div>
        </div>
        <div className="modal__footer">
          <button className="btn" onClick={onClose}>Cerrar</button>
        </div>
      </div>

      {/* Confirmación de eliminación */}
      {confirmDelete && (
        <>
          <div className="modal-overlay" style={{ zIndex: 52 }} onClick={() => setConfirmDelete(null)} />
          <div
            className="modal"
            style={{ position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', zIndex: 53, margin: 0, maxWidth: 360 }}
          >
            <div className="modal__header">
              <h2 className="modal__title">Eliminar tipo</h2>
            </div>
            <div className="modal__body">
              <p style={{ fontSize: 'var(--fs-sm)', color: 'var(--fg-2)', margin: 0 }}>
                ¿Seguro que deseas eliminar el tipo <strong>{confirmDelete}</strong>? Esta acción no se puede deshacer.
              </p>
            </div>
            <div className="modal__footer">
              <button className="btn" onClick={() => setConfirmDelete(null)}>Cancelar</button>
              <button className="btn btn--danger" onClick={() => handleDelete(confirmDelete)} disabled={loading}>
                Eliminar
              </button>
            </div>
          </div>
        </>
      )}
    </>
  )
}

// ── Assignment modal ─────────────────────────────────────────────────────────

interface AssignModalProps {
  users: User[]
  workTypes: WorkType[]
  year: number
  month: number
  preUserId?: string
  preDay?: number
  existingEntry?: ScheduleEntry
  areaId?: string
  onClose: () => void
  onSaved: () => void
}

const AssignModal: React.FC<AssignModalProps> = ({
  users, workTypes, year, month, preUserId, preDay, existingEntry, areaId, onClose, onSaved,
}) => {
  const [userId, setUserId] = useState(preUserId ?? existingEntry?.userId ?? '')
  const [workTypeCode, setWorkTypeCode] = useState(existingEntry?.workTypeCode ?? workTypes[0]?.code ?? '')
  const [startDay, setStartDay] = useState(
    preDay ?? (existingEntry ? new Date(existingEntry.startDate).getDate() : 1)
  )
  const [endDay, setEndDay] = useState(
    preDay ?? (existingEntry ? new Date(existingEntry.endDate).getDate() : 1)
  )
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const daysInMonth = new Date(year, month + 1, 0).getDate()

  const handleSave = async () => {
    if (!userId || !workTypeCode) { setError('Completa todos los campos.'); return }
    if (startDay > endDay) { setError('El día inicio no puede ser mayor al día fin.'); return }
    setLoading(true)
    setError(null)
    try {
      const payload = {
        userId,
        workTypeCode: workTypeCode.toUpperCase(),
        areaId: areaId ?? '',
        startDate: new Date(year, month, startDay).toISOString(),
        endDate: new Date(year, month, endDay).toISOString(),
        month,
        year,
      }
      if (existingEntry?._id) {
        await scheduleService.update(existingEntry._id, payload)
      } else {
        await scheduleService.create(payload)
      }
      onSaved()
      onClose()
    } catch {
      setError('Error al guardar la actividad.')
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async () => {
    if (!existingEntry?._id) return
    setLoading(true)
    try {
      await scheduleService.delete(existingEntry._id)
      onSaved()
      onClose()
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <div className="modal-overlay" onClick={onClose} />
      <div className="modal" style={{ position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', zIndex: 51, margin: 0 }}>
        <div className="modal__header">
          <h2 className="modal__title">{existingEntry ? 'Editar asignación' : 'Asignar trabajo'}</h2>
          <button className="btn btn--ghost btn--icon" onClick={onClose}><Icon name="close" size={18} /></button>
        </div>
        <div className="modal__body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {error && (
            <div style={{ padding: '10px 14px', background: 'var(--danger-soft)', border: '1px solid var(--danger-border)', borderRadius: 'var(--radius-sm)', fontSize: 'var(--fs-sm)', color: 'var(--danger)' }}>
              {error}
            </div>
          )}
          <div className="field">
            <label className="field__label">Empleado</label>
            <select className="select" value={userId} onChange={(e) => setUserId(e.target.value)} disabled={!!preUserId}>
              <option value="">Seleccionar empleado…</option>
              {users.map((u) => <option key={u._id} value={u._id}>{u.name} {u.lname}</option>)}
            </select>
          </div>
          <div className="field">
            <label className="field__label">Tipo de trabajo</label>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {workTypes.map((wt) => (
                <button
                  key={wt.code}
                  type="button"
                  className={`filter-chip${workTypeCode === wt.code ? ' filter-chip--active' : ''}`}
                  onClick={() => setWorkTypeCode(wt.code)}
                  style={{ justifyContent: 'flex-start' }}
                >
                  <span style={{ width: 10, height: 10, borderRadius: 2, background: wt.color, flexShrink: 0 }} />
                  <span className="mono" style={{ fontSize: 11, fontWeight: 700, minWidth: 28 }}>{wt.code}</span>
                  <span style={{ color: 'var(--fg-2)' }}>{wt.label}</span>
                </button>
              ))}
              {workTypes.length === 0 && (
                <div style={{ fontSize: 'var(--fs-sm)', color: 'var(--fg-muted)' }}>No hay tipos de trabajo configurados.</div>
              )}
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="field">
              <label className="field__label">Día inicio</label>
              <input className="input" type="number" min={1} max={daysInMonth} value={startDay}
                onChange={(e) => { setStartDay(+e.target.value); if (+e.target.value > endDay) setEndDay(+e.target.value) }} />
            </div>
            <div className="field">
              <label className="field__label">Día fin</label>
              <input className="input" type="number" min={startDay} max={daysInMonth} value={endDay}
                onChange={(e) => setEndDay(+e.target.value)} />
              <div className="field__hint">Desde {startDay} hasta {endDay}</div>
            </div>
          </div>
        </div>
        <div className="modal__footer">
          {existingEntry?._id && (
            <button className="btn btn--danger" onClick={handleDelete} disabled={loading}>Eliminar</button>
          )}
          <button className="btn" onClick={onClose}>Cancelar</button>
          <button className="btn btn--primary" onClick={handleSave} disabled={loading || workTypes.length === 0}>
            {loading ? 'Guardando…' : existingEntry ? 'Actualizar' : 'Guardar'}
          </button>
        </div>
      </div>
    </>
  )
}

// ── Main page ────────────────────────────────────────────────────────────────

type ViewMode = 'mes' | 'semana' | 'dia'

export const SchedulePage: React.FC = () => {
  const { user: authUser } = useAuth()
  const now = new Date()
  const [year, setYear] = useState(now.getFullYear())
  const [month, setMonth] = useState(now.getMonth())
  const [users, setUsers] = useState<User[]>([])
  const [areas, setAreas] = useState<Area[]>([])
  const [selectedAreaId, setSelectedAreaId] = useState<string | undefined>(undefined)
  const [entries, setEntries] = useState<ScheduleEntry[]>([])
  const [workTypes, setWorkTypes] = useState<WorkType[]>([])
  const [loading, setLoading] = useState(true)
  const [view, setView] = useState<ViewMode>('mes')
  const [modal, setModal] = useState<{ preUserId?: string; preDay?: number; existingEntry?: ScheduleEntry } | null>(null)
  const [showWorkTypesModal, setShowWorkTypesModal] = useState(false)
  const [search, setSearch] = useState('')

  // Inicializar área seleccionada con el área del usuario autenticado
  useEffect(() => {
    const defaultArea = authUser?.areas?.[0]?._id
    if (defaultArea && !selectedAreaId) {
      setSelectedAreaId(defaultArea)
    }
  }, [authUser])

  // Cargar lista de áreas disponibles
  useEffect(() => {
    areaService.getAll().then(setAreas)
  }, [])

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [u, e, wt] = await Promise.all([
        userService.getAll(),
        scheduleService.getByMonth(year, month, selectedAreaId),
        workTypeService.getAll(),
      ])
      setUsers(u)
      setEntries(e)
      setWorkTypes(wt)
    } finally {
      setLoading(false)
    }
  }, [year, month, selectedAreaId])

  useEffect(() => { load() }, [load])

  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1)

  // Filtrar usuarios por área seleccionada y por búsqueda de texto
  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      const matchesSearch = !search || `${u.name} ${u.lname}`.toLowerCase().includes(search.toLowerCase())
      const matchesArea = !selectedAreaId || u.areas?.some((a) => a._id === selectedAreaId)
      return matchesSearch && matchesArea
    })
  }, [users, search, selectedAreaId])

  const prevMonth = () => { if (month === 0) { setMonth(11); setYear((y) => y - 1) } else setMonth((m) => m - 1) }
  const nextMonth = () => { if (month === 11) { setMonth(0); setYear((y) => y + 1) } else setMonth((m) => m + 1) }

  const scheduleMap = useMemo(() => buildScheduleMap(entries), [entries])
  const workTypeMap = useMemo(
    () => Object.fromEntries(workTypes.map((wt) => [wt.code, wt])),
    [workTypes]
  )

  const getEntry = (userId: string, day: number) =>
    scheduleMap[`${month}-${year}-${day}-${userId}`] ?? null

  const handleCellClick = (u: User, day: number, isWk: boolean) => {
    if (isWk) return
    const existing = getEntry(u._id, day) ?? undefined
    setModal({ preUserId: u._id, preDay: day, existingEntry: existing })
  }

  const handleWorkTypesSaved = async () => {
    const wt = await workTypeService.getAll()
    setWorkTypes(wt)
  }

  return (
    <div className="page">
      <div className="page__header">
        <div>
          <h1 className="page__title">Control de actividades</h1>
          <div className="page__desc">Calendario mensual — {MES_NOMBRES[month]} {year}</div>
        </div>
        <div className="page__actions">
          {/* Navegación de mes */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 4, border: '1px solid var(--border-strong)', borderRadius: 'var(--radius-sm)', padding: 2 }}>
            <button className="btn btn--ghost btn--icon" onClick={prevMonth}>
              <Icon name="chevron" size={14} style={{ transform: 'rotate(180deg)' }} />
            </button>
            <span style={{ fontSize: 'var(--fs-sm)', fontWeight: 500, padding: '0 8px', minWidth: 120, textAlign: 'center' }}>
              {MES_NOMBRES[month]} {year}
            </span>
            <button className="btn btn--ghost btn--icon" onClick={nextMonth}>
              <Icon name="chevron" size={14} />
            </button>
          </div>

          {/* Selector de área */}
          <select
            className="select"
            value={selectedAreaId ?? ''}
            onChange={(e) => setSelectedAreaId(e.target.value || undefined)}
            style={{ minWidth: 160 }}
          >
            <option value="">Todas las áreas</option>
            {areas.map((a) => (
              <option key={a._id} value={a._id}>{a.name}</option>
            ))}
          </select>

          <div className="segmented">
            {(['dia', 'semana', 'mes'] as ViewMode[]).map((v) => (
              <button key={v} className={`segmented__item${view === v ? ' segmented__item--active' : ''}`} onClick={() => setView(v)}>
                {v.charAt(0).toUpperCase() + v.slice(1)}
              </button>
            ))}
          </div>
          <Button kind="ghost" icon="settings" onClick={() => setShowWorkTypesModal(true)}>Actividades</Button>
          <Button kind="primary" icon="plus" onClick={() => setModal({})}>Asignar</Button>
        </div>
      </div>

      <div className="card">
        <div className="card__header">
          <h3 className="card__title">
            Personal — {filteredUsers.length} empleado{filteredUsers.length !== 1 ? 's' : ''}
            {selectedAreaId && areas.find((a) => a._id === selectedAreaId) && (
              <span style={{ fontWeight: 400, color: 'var(--fg-2)', marginLeft: 6 }}>
                · {areas.find((a) => a._id === selectedAreaId)!.name}
              </span>
            )}
          </h3>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
            <div className="filter-bar__search" style={{ minWidth: 200 }}>
              <Icon name="search" size={13} className="muted" />
              <input
                placeholder="Filtrar empleados…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{ background: 'none', border: 0, outline: 'none', width: '100%', fontSize: 'var(--fs-sm)', color: 'var(--fg)' }}
              />
            </div>
            {workTypes.map((wt) => (
              <div key={wt.code} style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 'var(--fs-xs)', color: 'var(--fg-2)' }}>
                <span style={{ width: 12, height: 12, borderRadius: 3, background: wt.color, opacity: 0.85 }} />
                <span className="mono" style={{ fontWeight: 600 }}>{wt.code}</span>
                <span>{wt.label}</span>
              </div>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="empty">Cargando datos…</div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="tbl" style={{ minWidth: view === 'mes' ? 1200 : 800 }}>
              <thead>
                <tr>
                  <th style={{ width: 220, position: 'sticky', left: 0, background: 'var(--surface-2)', zIndex: 1 }}>Empleado</th>
                  {days.map((d) => {
                    const wd = new Date(year, month, d).getDay()
                    const isWk = wd === 0 || wd === 6
                    const isToday = year === now.getFullYear() && month === now.getMonth() && d === now.getDate()
                    return (
                      <th key={d} style={{
                        minWidth: 36, textAlign: 'center', padding: '8px 4px',
                        background: isToday ? 'var(--accent-soft)' : isWk ? 'oklch(0.97 0.005 250)' : undefined,
                        color: isToday ? 'var(--accent)' : undefined,
                      }}>
                        <div style={{ fontSize: 10, color: isToday ? 'var(--accent)' : 'var(--fg-faint)', fontWeight: 500 }}>
                          {['D', 'L', 'M', 'X', 'J', 'V', 'S'][wd]}
                        </div>
                        <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 600 }}>{d}</div>
                      </th>
                    )
                  })}
                </tr>
              </thead>
              <tbody>
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan={days.length + 1} style={{ textAlign: 'center', color: 'var(--fg-muted)', padding: '32px 0' }}>
                      No hay empleados en esta área.
                    </td>
                  </tr>
                ) : filteredUsers.map((u, ui) => (
                  <tr key={u._id}>
                    <td style={{ position: 'sticky', left: 0, background: 'var(--surface)', zIndex: 1 }}>
                      <NameCell name={`${u.name} ${u.lname}`} sub={u.position} avatarIdx={ui} />
                    </td>
                    {days.map((d) => {
                      const wd = new Date(year, month, d).getDay()
                      const isWk = wd === 0 || wd === 6
                      const entry = getEntry(u._id, d)
                      const wt = entry ? workTypeMap[entry.workTypeCode] : null
                      return (
                        <td key={d} style={{ padding: 2, textAlign: 'center', background: isWk ? 'oklch(0.97 0.005 250)' : undefined }}>
                          {!isWk && (
                            <div
                              title={wt ? `${wt.code} — ${wt.label}` : 'Clic para asignar'}
                              style={{
                                background: wt ? wt.color : 'transparent',
                                color: wt ? 'white' : 'var(--fg-faint)',
                                fontFamily: 'Geist Mono',
                                fontSize: 10,
                                fontWeight: 700,
                                padding: '4px 0',
                                borderRadius: 3,
                                opacity: wt ? 0.9 : 1,
                                cursor: 'pointer',
                                minHeight: 22,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                              }}
                              onClick={() => handleCellClick(u, d, isWk)}
                            >
                              {wt ? wt.code : <span style={{ fontSize: 8, opacity: 0.4 }}>+</span>}
                            </div>
                          )}
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal de asignación */}
      {modal !== null && (
        <AssignModal
          users={filteredUsers}
          workTypes={workTypes}
          year={year}
          month={month}
          preUserId={modal.preUserId}
          preDay={modal.preDay}
          existingEntry={modal.existingEntry}
          areaId={selectedAreaId}
          onClose={() => setModal(null)}
          onSaved={load}
        />
      )}

      {/* Modal de gestión de tipos de actividad */}
      {showWorkTypesModal && (
        <WorkTypesModal
          workTypes={workTypes}
          onClose={() => setShowWorkTypesModal(false)}
          onSaved={handleWorkTypesSaved}
        />
      )}
    </div>
  )
}
