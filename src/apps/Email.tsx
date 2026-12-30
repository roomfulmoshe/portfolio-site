import { useRef, useState } from 'react'
import { Mail, Copy, Check } from 'lucide-react'
import { profile } from '../content/portfolio'

export function CopyAddress() {
  const [message, set] = useState('')
  const input = useRef<HTMLInputElement>(null)
  return (
    <>
      <div className="address">
        <input
          ref={input}
          aria-label="Email address"
          value={profile.email}
          readOnly
          onFocus={(e) => e.target.select()}
        />
        <button
          aria-label="Copy email"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(profile.email)
              set('Copied')
            } catch {
              input.current?.focus()
              input.current?.select()
              set('Select and copy the address above.')
            }
          }}
        >
          {message === 'Copied' ? <Check /> : <Copy />}
        </button>
      </div>
      {message && (
        <p className="copy-status" role="status">
          {message}
        </p>
      )}
    </>
  )
}

export default function Email() {
  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')
  const [status, setStatus] = useState('')
  const [manual, setManual] = useState(false)
  const address = encodeURIComponent(profile.email)
  const title = encodeURIComponent(subject)
  const message = encodeURIComponent(body.replace(/\r?\n/g, '\r\n'))
  const native = 'mailto:' + profile.email + '?subject=' + title + '&body=' + message
  const gmail =
    'https://mail.google.com/mail/?view=cm&fs=1&to=' + address + '&su=' + title + '&body=' + message
  const outlook =
    'https://outlook.live.com/mail/0/deeplink/compose?to=' +
    address +
    '&subject=' +
    title +
    '&body=' +
    message
  const draft = ['To: ' + profile.email, 'Subject: ' + subject, '', body].join('\n')
  async function copyDraft() {
    try {
      await navigator.clipboard.writeText(draft)
      setStatus('Draft copied. Paste it into your email app.')
    } catch {
      setManual(true)
      setStatus('Select the draft below to copy it.')
    }
  }
  function resetFeedback() {
    setManual(false)
    setStatus('')
  }
  return (
    <>
      <h1>New message</h1>
      <div className="compose" onChange={resetFeedback}>
        <CopyAddress />
        <input
          aria-label="Subject"
          placeholder="Subject"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
        />
        <textarea
          aria-label="Message"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Write a message to Moshe…"
        />
      </div>
      <div className="draft-options">
        <h2>Open draft in</h2>
        <button onClick={copyDraft}>
          <Copy /> Copy draft
        </button>
      </div>
      <div className="mail-actions">
        <a href={gmail} target="_blank" rel="noopener noreferrer nofollow">
          <Mail aria-hidden="true" /> Gmail
        </a>
        <a href={outlook} target="_blank" rel="noopener noreferrer nofollow">
          <Mail aria-hidden="true" /> Outlook
        </a>
        <a
          href={native}
          onClick={() =>
            setStatus(
              'If your mail app didn’t open, choose Gmail or Outlook above, or copy your draft.',
            )
          }
        >
          <Mail aria-hidden="true" /> Mail app
        </a>
      </div>
      <p role="status">
        {status || 'Choose where to review and send your message. Your draft stays here.'}
      </p>
      {manual && (
        <textarea
          aria-label="Draft to copy"
          className="manual-draft"
          readOnly
          onFocus={(event) => event.target.select()}
          value={draft}
        />
      )}
    </>
  )
}
