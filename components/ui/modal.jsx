'use client'

import { useEffect, useRef } from 'react'

// Popup dengan <dialog> bawaan browser: kunci fokus, tombol Esc, dan lapisan paling atas sudah termasuk.
// Scroll halaman di belakangnya dikunci lewat CSS (globals.css).
// Margin posisi di className pakai "!" supaya tidak tertimpa space-y dari pembungkusnya.
export function Modal({ label, onClose, dismissible = true, role, className = '', children }) {
  const ref = useRef(null)

  useEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    dialog.querySelector('[data-autofocus]')?.focus()
    return () => dialog.close()
  }, [])

  return (
    <dialog
      ref={ref}
      role={role}
      aria-label={label}
      onCancel={(e) => {
        e.preventDefault()
        if (dismissible) onClose()
      }}
      // Esc dua kali menutup dialog walau dicegah: samakan state React.
      onClose={() => { if (ref.current && !ref.current.open) onClose() }}
      onClick={(e) => { if (e.target === e.currentTarget && dismissible) onClose() }}
      className={`overflow-hidden backdrop:bg-black/50 backdrop:backdrop-blur-sm ${className}`}
    >
      {children}
    </dialog>
  )
}
