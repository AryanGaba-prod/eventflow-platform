import { useState } from 'react';
import {
  CheckCircle2,
  Download,
  Calendar,
  Clock,
  MapPin,
  Ticket,
  Mail,
  ArrowLeft,
  Printer,
} from 'lucide-react';
import toast from 'react-hot-toast';

export default function TicketConfirmationCard({ registration, onRegisterAnother }) {
  const [downloading, setDownloading] = useState(false);

  if (!registration) return null;

  const { event } = registration;
  const formattedDate = event?.date
    ? new Date(event.date).toLocaleDateString('en-IN', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : 'TBA';

  const venueLabel =
    event?.mode === 'online' ? 'Online Event' : event?.venue || 'Venue TBA';

  const handleDownloadTicket = () => {
    if (!registration.qrCodeDataUrl) {
      toast.error('QR code is unavailable for download.');
      return;
    }

    setDownloading(true);
    const canvas = document.createElement('canvas');
    const width = 900;
    const height = 420;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');

    // Card Background
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);

    // Top Indigo Header Bar
    ctx.fillStyle = '#4f46e5';
    ctx.fillRect(0, 0, width, 96);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px Inter, Arial, sans-serif';
    ctx.fillText((event?.title || 'Event Pass').slice(0, 46), 36, 52);

    ctx.fillStyle = '#e0e7ff';
    ctx.font = '600 14px Inter, Arial, sans-serif';
    ctx.fillText('OFFICIAL ENTRY PASS  •  EVENTFLOW', 36, 78);

    // Subtle Outer Border
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, width - 2, height - 2);

    // Dashed Perforation Divider
    ctx.setLineDash([8, 6]);
    ctx.strokeStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.moveTo(610, 112);
    ctx.lineTo(610, height - 24);
    ctx.stroke();
    ctx.setLineDash([]);

    // Left Side: Attendee & Event Details
    const drawField = (label, value, x, y) => {
      ctx.fillStyle = '#64748b';
      ctx.font = '600 12px Inter, Arial, sans-serif';
      ctx.fillText(label.toUpperCase(), x, y);

      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 18px Inter, Arial, sans-serif';
      ctx.fillText(String(value || '—').slice(0, 42), x, y + 24);
    };

    drawField('Attendee', registration.participantName, 36, 140);
    drawField('Ticket Category', registration.ticketCategoryName, 340, 140);
    drawField('Registration ID', registration.registrationId, 36, 215);
    drawField('Email', registration.participantEmail, 340, 215);
    drawField('Date & Time', `${formattedDate} (${event?.startTime || ''} - ${event?.endTime || ''})`, 36, 290);
    drawField('Location', venueLabel, 36, 360);

    // Right Side: QR Code
    const qrImg = new Image();
    qrImg.onload = () => {
      ctx.drawImage(qrImg, 650, 128, 210, 210);
      ctx.fillStyle = '#475569';
      ctx.font = '600 13px Inter, Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('SCAN AT CHECK-IN', 755, 364);
      ctx.fillStyle = '#4f46e5';
      ctx.font = 'bold 14px monospace';
      ctx.fillText(registration.registrationId, 755, 386);

      const link = document.createElement('a');
      link.download = `${registration.registrationId}-ticket.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();

      setDownloading(false);
      toast.success('Ticket downloaded!');
    };
    qrImg.onerror = () => {
      setDownloading(false);
      toast.error('Could not generate ticket image.');
    };
    qrImg.src = registration.qrCodeDataUrl;
  };

  return (
    <div className="min-h-screen bg-slate-50 py-12 px-4 sm:px-6 flex items-center justify-center">
      <div className="w-full max-w-2xl space-y-6">
        {/* Confirmation Banner */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="bg-emerald-600 text-white p-6 sm:p-8 text-center">
            <div className="w-14 h-14 rounded-full bg-white/15 mx-auto flex items-center justify-center mb-3">
              <CheckCircle2 className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold">Registration Confirmed!</h1>
            <p className="text-sm text-emerald-100 mt-1.5">
              We have sent a confirmation email with your pass to{' '}
              <span className="font-semibold text-white">{registration.participantEmail}</span>.
            </p>
          </div>

          {/* Ticket Body */}
          <div className="p-6 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-7 space-y-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Event
                </p>
                <h2 className="text-xl font-bold text-slate-900 mt-0.5">{event?.title}</h2>
              </div>

              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                  <p className="text-[11px] font-semibold text-slate-400 uppercase">Registration ID</p>
                  <p className="font-mono font-bold text-indigo-700 mt-0.5">
                    {registration.registrationId}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                  <p className="text-[11px] font-semibold text-slate-400 uppercase">Ticket Tier</p>
                  <p className="font-bold text-slate-900 mt-0.5 inline-flex items-center gap-1">
                    <Ticket className="w-3.5 h-3.5 text-indigo-600" />
                    {registration.ticketCategoryName}
                  </p>
                </div>
              </div>

              <div className="space-y-2 text-sm text-slate-600 pt-1">
                <p className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-slate-400 shrink-0" />
                  <span className="font-medium text-slate-800">{registration.participantName}</span>
                </p>
                <p className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
                  <span>{formattedDate}</span>
                </p>
                <p className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-slate-400 shrink-0" />
                  <span>
                    {event?.startTime} – {event?.endTime}
                  </span>
                </p>
                <p className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
                  <span>{venueLabel}</span>
                </p>
              </div>
            </div>

            {/* QR Code Block */}
            <div className="md:col-span-5 flex flex-col items-center justify-center p-4 rounded-2xl bg-slate-50 border border-dashed border-slate-300">
              {registration.qrCodeDataUrl ? (
                <>
                  <img
                    src={registration.qrCodeDataUrl}
                    alt="Ticket QR Code"
                    className="w-44 h-44 rounded-lg bg-white p-2 border border-slate-200"
                  />
                  <p className="text-[11px] font-semibold text-slate-500 uppercase mt-2.5">
                    Present QR at Venue Entry
                  </p>
                </>
              ) : (
                <p className="text-xs text-slate-400">QR Code unavailable</p>
              )}
            </div>
          </div>

          {/* Actions Footer */}
          <div className="px-6 sm:px-8 py-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={onRegisterAnother}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
            >
              <ArrowLeft className="w-4 h-4" /> Back to Event Page
            </button>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700"
              >
                <Printer className="w-4 h-4" /> Print
              </button>
              <button
                type="button"
                disabled={downloading}
                onClick={handleDownloadTicket}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-xs font-semibold text-white shadow-xs"
              >
                <Download className="w-4 h-4" />
                {downloading ? 'Generating...' : 'Download QR Ticket'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}