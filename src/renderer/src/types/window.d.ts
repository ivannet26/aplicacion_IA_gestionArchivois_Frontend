export {}

declare global {
  interface Window {
    windowControls: {
      minimize: () => void
      maximize: () => void
      close: () => void
    }
    authBridge?: {
      openExternalUrl: (url: string) => Promise<boolean>
      onOAuthCallback: (callback: (url: string) => void) => () => void
    }
  }
}
