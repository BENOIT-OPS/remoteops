import * as React from 'react'

/** Impulsion lente pour animations type « temps réel » (UI uniquement). */
export function useRealtimePulse() {
  const [beat, setBeat] = React.useState(0)
  React.useEffect(() => {
    const id = window.setInterval(() => setBeat((b) => (b + 1) % 1000), 2600)
    return () => window.clearInterval(id)
  }, [])
  return beat
}
