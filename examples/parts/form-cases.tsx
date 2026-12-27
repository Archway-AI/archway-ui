import { useRef } from 'react'
import { SecretOnce } from '@archwayai/ui/ui'

export function FormCases() {
  const attempts = useRef(0)
  return (
    <SecretOnce
      reveal={async () => {
        if (++attempts.current === 1) throw new Error('Example load failed')
        return 'example-key'
      }}
    />
  )
}
