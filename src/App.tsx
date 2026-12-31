import React from 'react'
import { AppShell } from '@/components/layout/AppShell'
import { ToastProvider } from '@/components/ui/Toast'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { isRouteKey, type RouteKey } from '@/lib/routes'
import { clearDesignGuard, designGuard } from '@/lib/designGuard'
import { ComponentManagePage } from '@/pages/ComponentManagePage'
import { StyleSpecPage } from '@/pages/StyleSpecPage'
import { ThemePage } from '@/pages/ThemePage'
import { PageDesignPage } from '@/pages/PageDesignPage'
import { FormDesignPage } from '@/pages/FormDesignPage'
import { VersionPage } from '@/pages/VersionPage'

function readHash(): RouteKey {
  const hash = window.location.hash.replace(/^#\/?/, '')
  return isRouteKey(hash) ? hash : 'components'
}

function AppInner() {
  const [route, setRoute] = React.useState<RouteKey>(readHash)
  const [pendingRoute, setPendingRoute] = React.useState<RouteKey | null>(null)

  React.useEffect(() => {
    const onHashChange = () => {
      const next = readHash()
      if (next === route) return
      if (designGuard.dirty) {
        setPendingRoute(next)
        window.location.hash = `/${route}`
        return
      }
      setRoute(next)
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [route])

  React.useEffect(() => {
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!designGuard.dirty) return
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [])

  const applyRoute = (next: RouteKey) => {
    clearDesignGuard()
    setPendingRoute(null)
    setRoute(next)
    window.location.hash = `/${next}`
  }

  const navigate = (next: RouteKey) => {
    if (next === route) return
    if (designGuard.dirty) {
      setPendingRoute(next)
      return
    }
    applyRoute(next)
  }

  const handleSaveAndLeave = () => {
    designGuard.save?.()
    clearDesignGuard()
    if (pendingRoute) applyRoute(pendingRoute)
  }

  return (
    <>
      <AppShell route={route} onNavigate={navigate} fullBleed={route === 'pages' || route === 'forms'}>
        {route === 'components' && <ComponentManagePage />}
        {route === 'styles' && <StyleSpecPage />}
        {route === 'themes' && <ThemePage />}
        {route === 'pages' && <PageDesignPage />}
        {route === 'forms' && <FormDesignPage />}
        {route === 'versions' && <VersionPage />}
      </AppShell>

      <Modal
        open={!!pendingRoute}
        onClose={() => setPendingRoute(null)}
        width="sm"
        title="存在未保存的设计"
        description={designGuard.label ? `「${designGuard.label}」有未保存的修改，离开后将丢失。` : '当前设计有未保存的修改，离开后将丢失。'}
        footer={
          <>
            <Button variant="secondary" onClick={() => setPendingRoute(null)}>
              取消
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                clearDesignGuard()
                if (pendingRoute) applyRoute(pendingRoute)
              }}
            >
              放弃更改
            </Button>
            <Button variant="primary" onClick={handleSaveAndLeave}>
              保存并离开
            </Button>
          </>
        }
      >
        <div className="rounded-md border border-amber-100 bg-amber-50/60 px-3 py-2.5 text-[12px] leading-5 text-amber-800">
          建议先保存当前设计成果，再切换到其他模块。保存后可继续在「设计版本」中创建快照。
        </div>
      </Modal>
    </>
  )
}

export default function App() {
  return (
    <ToastProvider>
      <AppInner />
    </ToastProvider>
  )
}
