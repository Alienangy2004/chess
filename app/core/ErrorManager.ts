// app/core/ErrorManager.ts
// Manejo centralizado de errores y notificaciones para todos los managers.

export type NotificationSeverity = 'info' | 'success' | 'warning' | 'error'

export interface AppNotification {
  id: string
  source: string
  message: string
  severity: NotificationSeverity
  timestamp: number
  details?: string
}

type NotificationListener = (notification: AppNotification) => void

export class ErrorManager {
  private listeners = new Set<NotificationListener>()
  private history: AppNotification[] = []
  private readonly maxHistory = 50

  public subscribe(listener: NotificationListener): () => void {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  public notify(
    source: string,
    message: string,
    severity: NotificationSeverity = 'info',
    details?: string
  ): AppNotification {
    const entry: AppNotification = {
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      source,
      message,
      severity,
      timestamp: Date.now(),
      details
    }
    this.history.unshift(entry)
    if (this.history.length > this.maxHistory) {
      this.history.pop()
    }
    for (const listener of this.listeners) {
      try {
        listener(entry)
      } catch {
        // Evitar cascadas de error en suscriptores
      }
    }
    return entry
  }

  public reportError(source: string, userMessage: string, err?: unknown): AppNotification {
    const details = err instanceof Error ? err.message : typeof err === 'string' ? err : undefined
    if (typeof console !== 'undefined') {
      console.error(`[${source}] ${userMessage}`, err ?? '')
    }
    return this.notify(source, userMessage, 'error', details)
  }

  public getHistory(): AppNotification[] {
    return [...this.history]
  }

  public clear(): void {
    this.history = []
  }
}
