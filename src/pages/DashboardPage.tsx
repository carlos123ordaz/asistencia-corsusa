import React, { useCallback, useEffect, useState } from 'react'
import { Icon, Badge, SeveridadBadge, EstadoIncidenciaBadge, Button } from '../components/ui'
import type { Incidencia, Sede } from '../types'
import incidenciasService from '../features/incidencias/services/incidenciasService'
import sedeService from '../features/sedes/services/sedeService'
import userService from '../features/usuarios/services/userService'
import { useAuth } from '../context/AuthContext'
import type { PageId } from '../types'

interface DashboardProps {
  onNav: (id: PageId) => void
}

export const DashboardPage: React.FC<DashboardProps> = ({ onNav }) => {
  const { user } = useAuth()
  const [incidencias, setIncidencias] = useState<Incidencia[]>([])
  const [sedes, setSedes] = useState<Sede[]>([])
  const [userCount, setUserCount] = useState(0)
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [incResult, s, u] = await Promise.all([
        incidenciasService.getAll(),
        sedeService.getAll(),
        userService.getAll(),
      ])
      setIncidencias(incResult.data)
      setSedes(s)
      setUserCount(u.length)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const now = new Date()
  const greeting = now.getHours() < 12 ? 'Buenos días' : now.getHours() < 18 ? 'Buenas tardes' : 'Buenas noches'
  const dateStr = now.toLocaleDateString('es', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' })

  const abiertas = incidencias.filter((i) => i.estado === 'pendiente' || i.estado === 'en-proceso').length
  const criticas = incidencias.filter((i) => i.severidad === 'Crítico' && i.estado !== 'cerrado').length
  const activasSedes = sedes.filter((s) => s.activa).length

  return (
    <div className="page">
      <div className="page__header">
        <div>
          <h1 className="page__title">{greeting}{user ? `, ${user.name}` : ''}</h1>
          <div className="page__desc">
            Estado operativo de Corsusa — <span style={{ textTransform: 'capitalize' }}>{dateStr}</span>
          </div>
        </div>
      </div>

      <div className="kpi-grid">
        <div className="kpi" style={{ cursor: 'pointer' }} onClick={() => onNav('asistencia')}>
          <div className="kpi__label">Personal activo</div>
          <div className="kpi__value tnum">{userCount}</div>
          <div className="kpi__delta kpi__delta--up">
            <Icon name="arrow" size={12} /> Ver asistencia
          </div>
        </div>
        <div className="kpi" style={{ cursor: 'pointer' }} onClick={() => onNav('incidencias')}>
          <div className="kpi__label">Incidencias abiertas</div>
          <div className="kpi__value tnum" style={abiertas > 0 ? { color: 'var(--warning)' } : {}}>{abiertas}</div>
          <div className="kpi__delta">{criticas > 0 ? <span style={{ color: 'var(--danger)' }}>{criticas} críticas activas</span> : 'Sin incidencias críticas'}</div>
        </div>
        <div className="kpi" style={{ cursor: 'pointer' }} onClick={() => onNav('sedes')}>
          <div className="kpi__label">Sedes activas</div>
          <div className="kpi__value tnum">{activasSedes}<span style={{ color: 'var(--fg-faint)', fontSize: 'var(--fs-lg)', fontWeight: 400 }}> / {sedes.length}</span></div>
          <div className="kpi__delta">Cobertura nacional</div>
        </div>
        <div className="kpi">
          <div className="kpi__label">Horas trabajadas hoy</div>
          <div className="kpi__value tnum">—<span style={{ color: 'var(--fg-faint)', fontSize: 'var(--fs-lg)', fontWeight: 400 }}> h</span></div>
          <div className="kpi__delta">Conecta la API de asistencia</div>
        </div>
      </div>

      <div className="split">
        <div className="card">
          <div className="card__header">
            <h3 className="card__title">Incidencias recientes</h3>
            <Button kind="ghost" size="sm" onClick={() => onNav('incidencias')}>
              Ver todas <Icon name="chevron" size={12} />
            </Button>
          </div>
          {loading ? (
            <div className="empty">Cargando…</div>
          ) : incidencias.length === 0 ? (
            <div className="empty">No hay incidencias registradas.</div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table className="tbl">
                <thead>
                  <tr><th>Incidencia</th><th>Sede</th><th>Severidad</th><th>Estado</th></tr>
                </thead>
                <tbody>
                  {incidencias.slice(0, 5).map((i) => (
                    <tr key={i._id} onClick={() => onNav('incidencias')}>
                      <td>
                        <div className="name-cell__name">{i.titulo}</div>
                        <div className="name-cell__sub mono">{i._id.slice(-8)}</div>
                      </td>
                      <td><div style={{ fontSize: 'var(--fs-sm)' }}>{i.sedeNombre ?? '—'}</div></td>
                      <td><SeveridadBadge severidad={i.severidad} /></td>
                      <td><EstadoIncidenciaBadge estado={i.estado} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card">
          <div className="card__header">
            <h3 className="card__title">Sedes — cobertura</h3>
            <Button kind="ghost" size="sm" onClick={() => onNav('sedes')}>
              Ver mapa <Icon name="chevron" size={12} />
            </Button>
          </div>
          <div className="card__body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {loading ? (
              <div className="empty" style={{ padding: '20px' }}>Cargando…</div>
            ) : sedes.slice(0, 6).map((s) => (
              <div key={s._id} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div className="site-item__icon" style={{ width: 32, height: 32, flexShrink: 0 }}>
                  <Icon name="pin" size={14} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.nombre}</div>
                  <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--fg-muted)' }}>{s.radio}m de radio</div>
                </div>
                <Badge kind={s.activa ? 'success' : 'neutral'} dot={s.activa}>{s.activa ? 'OK' : 'Off'}</Badge>
              </div>
            ))}
            {!loading && sedes.length === 0 && <div className="empty" style={{ padding: '20px' }}>Sin sedes registradas.</div>}
          </div>
        </div>
      </div>
    </div>
  )
}
