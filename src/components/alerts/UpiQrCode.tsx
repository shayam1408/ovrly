import { QRCodeSVG } from 'qrcode.react'

export interface UpiQrCodeProps {
  upiId: string
  creatorHandle: string
  amountInr?: number
  size?: number
  className?: string
}

function buildUpiPaymentUri(
  upiId: string,
  creatorHandle: string,
  amountInr?: number,
): string {
  const safeUpiId = upiId.trim() || 'creator@okaxis'
  const safeHandle = creatorHandle.trim() || 'ovrly.creator'
  const baseUri = `upi://pay?pa=${encodeURIComponent(safeUpiId)}&pn=${encodeURIComponent(safeHandle)}&cu=INR`
  if (typeof amountInr === 'number' && Number.isFinite(amountInr) && amountInr > 0) {
    return `${baseUri}&am=${Math.round(amountInr)}`
  }
  return baseUri
}

export function UpiQrCode({
  upiId,
  creatorHandle,
  amountInr,
  size = 164,
  className = '',
}: UpiQrCodeProps) {
  const safeUpiId = upiId.trim() || 'creator@okaxis'
  const safeHandle = creatorHandle.trim() || 'ovrly.creator'
  const upiUri = buildUpiPaymentUri(safeUpiId, safeHandle, amountInr)

  return (
    <div
      className={`inline-flex max-w-full flex-col items-center rounded-2xl border border-white/15 bg-[#050507] p-3 shadow-[0_0_36px_-14px_rgba(204,255,0,0.35)] ${className}`}
    >
      {/* Top frame header */}
      <div className="mb-2 flex w-full items-center justify-between gap-2 px-0.5">
        <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#CCFF00]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#CCFF00]" />
          <span>UPI Scan &amp; Pay</span>
        </span>
        {amountInr && amountInr > 0 ? (
          <span className="rounded bg-[#CCFF00]/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#CCFF00]">
            ₹{Math.round(amountInr)}
          </span>
        ) : (
          <span className="font-mono text-[10px] text-[#8E8E98]">INR</span>
        )}
      </div>

      {/* High-contrast white quiet zone for universal UPI camera scanning */}
      <div className="flex items-center justify-center rounded-xl bg-white p-2.5 ring-1 ring-white/80">
        <QRCodeSVG
          value={upiUri}
          size={size}
          level="M"
          bgColor="#FFFFFF"
          fgColor="#050507"
          marginSize={1}
          title={`UPI QR Code for ${safeHandle} (${safeUpiId})`}
          className="block h-auto max-w-full"
        />
      </div>

      {/* VPA footer */}
      <div className="mt-2.5 flex w-full min-w-0 items-center justify-between gap-2 border-t border-white/[0.08] pt-2">
        <span className="truncate font-mono text-[11px] text-[#F4F4F5]">
          {safeUpiId}
        </span>
        <span className="shrink-0 font-mono text-[9px] uppercase tracking-wider text-[#8E8E98]">
          0% Fee
        </span>
      </div>
    </div>
  )
}
