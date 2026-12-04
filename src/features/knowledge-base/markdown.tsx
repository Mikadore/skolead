import { Streamdown } from 'streamdown'

export function Markdown({ children }: { children: string }) {
  return (
    <div className="streamdown">
      <Streamdown mode="static" linkSafety={{ enabled: false }}>
        {children}
      </Streamdown>
    </div>
  )
}
