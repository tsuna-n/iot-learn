import { Fragment, type ReactNode } from 'react'

/**
 * Safely renders trusted lesson inline markup (`<code>`, `<b>`, `<br />`) into React nodes
 * without using dangerouslySetInnerHTML.
 */
export function renderRichText(text: string): ReactNode[] {
  const parts = text.split(/(<code>[\s\S]*?<\/code>|<b>[\s\S]*?<\/b>|<br\s*\/?>)/gi)
  return parts.map((seg, idx) => {
    if (!seg) return null
    if (/^<br\s*\/?>$/i.test(seg)) {
      return <br key={idx} />
    }
    const codeMatch = /^<code>([\s\S]*?)<\/code>$/i.exec(seg)
    if (codeMatch) {
      return <code key={idx}>{codeMatch[1]}</code>
    }
    const boldMatch = /^<b>([\s\S]*?)<\/b>$/i.exec(seg)
    if (boldMatch) {
      return <strong key={idx}>{boldMatch[1]}</strong>
    }
    return <Fragment key={idx}>{seg}</Fragment>
  })
}

export function stripHtmlTags(text: string): string {
  return text.replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, '')
}
