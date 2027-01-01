import { useRef, useState } from 'react'
import emailjs from '@emailjs/browser'
import { ExternalLink, Mail, X } from 'lucide-react'
import { BrandLogo } from './BrandLogo.jsx'
import { Diamond } from './Doodles.jsx'

/**
 * Contact & Credits modal styled in Reading Wrapped's sticker aesthetic.
 * Sends messages directly via EmailJS using Vite environment variables:
 *   VITE_EMAILJS_SERVICE_ID
 *   VITE_EMAILJS_TEMPLATE_ID
 *   VITE_EMAILJS_PUBLIC_KEY
 */
export function ContactModal({ onClose }) {
  const formRef = useRef(null)
  const [sending, setSending] = useState(false)
  const [status, setStatus] = useState(null) // { type: 'success' | 'error', text: string }

  const serviceId = import.meta.env.VITE_EMAILJS_SERVICE_ID
  const templateId = import.meta.env.VITE_EMAILJS_TEMPLATE_ID
  const publicKey = import.meta.env.VITE_EMAILJS_PUBLIC_KEY

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!formRef.current || sending) return

    if (!serviceId || !templateId || !publicKey) {
      setStatus({
        type: 'error',
        text: 'EmailJS keys are not configured yet. Add VITE_EMAILJS_SERVICE_ID, VITE_EMAILJS_TEMPLATE_ID, and VITE_EMAILJS_PUBLIC_KEY to your .env file.',
      })
      return
    }

    setSending(true)
    setStatus(null)
    try {
      await emailjs.sendForm(serviceId, templateId, formRef.current, { publicKey })
      setStatus({ type: 'success', text: 'Message sent! Thanks for reaching out.' })
      formRef.current.reset()
    } catch {
      setStatus({
        type: 'error',
        text: 'Could not send message right now. Please try again or reach out via manasviwalia.com.',
      })
    } finally {
      setSending(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Contact and credits"
    >
      <div
        className="relative w-full max-w-lg rounded-[30px] bg-[#fffaf2] border-4 border-white p-6 sm:p-8 shadow-2xl my-auto animate-pop-in"
        onClick={(e) => e.stopPropagation()}
      >
        <Diamond color="var(--rw-sun)" size={14} className="absolute top-6 left-6" />

        <button
          type="button"
          onClick={onClose}
          aria-label="Close contact dialog"
          className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white border border-[var(--rw-ink)]/10 flex items-center justify-center text-[var(--rw-ink)] hover:bg-[var(--rw-accent)] hover:text-white transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex flex-col items-center text-center">
          <BrandLogo compact transparent />
          <h2
            className="font-display font-bold text-3xl mt-1"
            style={{ color: 'var(--rw-primary)' }}
          >
            Contact &amp; Credits
          </h2>
          <p className="text-xs sm:text-sm font-medium text-[var(--rw-ink-muted)] mt-2 leading-relaxed max-w-sm">
            I do not claim ownership of any third-party audio, book covers, or external metadata used here. If you are a creator and see your work featured, or if you spot a bug or licensing issue, please reach out below.
          </p>
        </div>

        {/* Social links */}
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <a
            href="https://manasviwalia.com"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-display font-bold text-white shadow-sm hover:-translate-y-0.5 transition-transform"
            style={{ backgroundColor: 'var(--rw-primary)' }}
          >
            <ExternalLink className="w-3 h-3" />
            manasviwalia.com
          </a>
          <a
            href="https://www.linkedin.com/in/manasvi-walia-9516442a8/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-[var(--rw-ink)]/12 text-xs font-display font-bold text-[var(--rw-ink)] hover:border-[var(--rw-primary)]/40 transition-colors"
          >
            LinkedIn
          </a>
          <a
            href="https://github.com/manasviwalia2812/readwrapped-frontend"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-[var(--rw-ink)]/12 text-xs font-display font-bold text-[var(--rw-ink)] hover:border-[var(--rw-primary)]/40 transition-colors"
          >
            GitHub
          </a>
        </div>

        {status && (
          <p
            className={`mt-4 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-center ${
              status.type === 'success'
                ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                : 'bg-rose-100 text-rose-800 border border-rose-200'
            }`}
          >
            {status.text}
          </p>
        )}

        <form ref={formRef} onSubmit={handleSubmit} className="mt-5 space-y-3">
          <input
            type="text"
            name="name"
            placeholder="Your name"
            required
            className="w-full rounded-xl bg-white border border-[var(--rw-ink)]/12 px-4 py-2.5 text-sm text-[var(--rw-ink)] outline-none focus:border-[var(--rw-primary)]"
          />
          <input
            type="email"
            name="email"
            placeholder="Your email"
            required
            className="w-full rounded-xl bg-white border border-[var(--rw-ink)]/12 px-4 py-2.5 text-sm text-[var(--rw-ink)] outline-none focus:border-[var(--rw-primary)]"
          />
          <textarea
            name="message"
            rows="3"
            placeholder="Your message, credit request, or feedback…"
            required
            className="w-full rounded-xl bg-white border border-[var(--rw-ink)]/12 px-4 py-2.5 text-sm text-[var(--rw-ink)] outline-none focus:border-[var(--rw-primary)] resize-none"
          />
          <button
            type="submit"
            disabled={sending}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full font-display font-bold text-sm text-white shadow-md cursor-pointer disabled:opacity-60 hover:opacity-95 transition-opacity"
            style={{ backgroundColor: 'var(--rw-accent)' }}
          >
            <Mail className="w-4 h-4" />
            {sending ? 'Sending…' : 'Send message'}
          </button>
        </form>
      </div>
    </div>
  )
}
