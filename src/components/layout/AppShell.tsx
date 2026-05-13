import React from 'react'
import { Sidebar } from './Sidebar'
import { Topbar } from './Topbar'
import type { PageId } from '../../types'

interface AppShellProps {
  page: PageId
  onNav: (id: PageId) => void
  title: string
  sub?: string | null
  children: React.ReactNode
}

export const AppShell: React.FC<AppShellProps> = ({ page, onNav, title, sub, children }) => (
  <div className="app">
    <Sidebar active={page} onNav={onNav} />
    <main className="main">
      <Topbar title={title} sub={sub} />
      {children}
    </main>
  </div>
)
