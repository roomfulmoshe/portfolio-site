import { useRef, useEffect, type ReactNode } from 'react'
export default function Dialog({
  title,
  close,
  children,
}: {
  title: string
  close: () => void
  children: ReactNode
}) {
  const node = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = node.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog
      aria-label={title}
      ref={node}
      onCancel={close}
      onClick={(e) => {
        if (e.target === node.current) close()
      }}
    >
      <div>
        <h2>{title}</h2>
        {children}
      </div>
    </dialog>
  )
}
