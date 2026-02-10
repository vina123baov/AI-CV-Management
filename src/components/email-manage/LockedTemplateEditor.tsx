import { useEffect, useRef } from "react"

type Props = {
    value: string
    onChange: (html: string) => void
}

export function LockedTemplateEditor({ value, onChange }: Props) {
    const ref = useRef<HTMLDivElement>(null)
    const initialized = useRef(false)

    const highlight = (html: string) =>
        html.replace(/{{\s*[\w]+\s*}}/g, match =>
            `<span 
        contenteditable="false"
        data-var="true"
        style="
          background:#e5e7eb;
          padding:2px 6px;
          border-radius:4px;
          font-weight:600;
          color:#111827;
        "
      >${match}</span>`
        )

    useEffect(() => {
        if (!initialized.current && ref.current) {
            ref.current.innerHTML = highlight(value)
            initialized.current = true
        }
    }, [value])

    return (
        <div
            ref={ref}
            contentEditable
            className="border rounded-md p-3 min-h-[260px] text-sm focus:outline-none"
            suppressContentEditableWarning
            onInput={() => {
                if (!ref.current) return

                const html = ref.current.innerHTML

                const cleanHtml = html.replace(
                    /<span[^>]*data-var="true"[^>]*>(.*?)<\/span>/g,
                    "$1"
                )

                onChange(cleanHtml)
            }}
        />
    )
}
