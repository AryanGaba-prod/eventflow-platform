import { uploadToCloudinary } from '../config/cloudinary.js';

export const sendRegistrationEmail = async ({
  to,
  participantName,
  event,
  registrationId,
  ticketCategoryName,
  qrCodeDataUrl,
}) => {
  try {
    const apiKey = process.env.SMTP_PASS;
    const senderEmail = process.env.EMAIL_FROM;

    if (!apiKey || !senderEmail) {
      console.warn('BREVO_API_KEY / EMAIL_FROM not set. Skipping email delivery.');
      return false;
    }

    const eventDate = new Date(event.date).toLocaleDateString('en-IN', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });

    let qrImgSrc = '';
    const attachment = [];

    if (qrCodeDataUrl) {
      const base64Data = qrCodeDataUrl.replace(/^data:image\/png;base64,/, '');
      const qrBuffer = Buffer.from(base64Data, 'base64');

      // Upload QR to Cloudinary so every email client renders it cleanly
      try {
        const uploaded = await uploadToCloudinary(qrBuffer, {
          folder: 'eventflow/ticket-qrs',
          resourceType: 'image',
        });
        qrImgSrc = uploaded.secure_url;
      } catch (uploadErr) {
        console.warn('Cloudinary QR upload failed, falling back to data URL:', uploadErr.message);
        qrImgSrc = qrCodeDataUrl;
      }

      // Attach as a downloadable PNG file (Brevo expects base64 string)
      attachment.push({
        name: `${registrationId}-ticket-qr.png`,
        content: base64Data,
      });
    }

    const htmlContent = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #1f2937;">
        <div style="background: #4f46e5; padding: 24px; border-radius: 12px 12px 0 0; color: #ffffff;">
          <h2 style="margin: 0;">Registration Confirmed</h2>
          <p style="margin: 6px 0 0; opacity: 0.9;">${event.title}</p>
        </div>
        <div style="border: 1px solid #e5e7eb; border-top: none; padding: 24px; border-radius: 0 0 12px 12px; background: #ffffff;">
          <p>Hi <strong>${participantName}</strong>,</p>
          <p>Your spot for <strong>${event.title}</strong> is confirmed. Here are your ticket details:</p>
          <table style="width: 100%; border-collapse: collapse; margin: 16px 0;">
            <tr><td style="padding: 8px 0; color: #6b7280;">Registration ID</td><td style="padding: 8px 0; font-weight: bold;">${registrationId}</td></tr>
            <tr><td style="padding: 8px 0; color: #6b7280;">Ticket Category</td><td style="padding: 8px 0; font-weight: bold;">${ticketCategoryName}</td></tr>
            <tr><td style="padding: 8px 0; color: #6b7280;">Date</td><td style="padding: 8px 0;">${eventDate}</td></tr>
            <tr><td style="padding: 8px 0; color: #6b7280;">Time</td><td style="padding: 8px 0;">${event.startTime} - ${event.endTime}</td></tr>
            <tr><td style="padding: 8px 0; color: #6b7280;">Mode / Venue</td><td style="padding: 8px 0;">${event.mode === 'online' ? 'Online' : event.venue || 'TBA'}</td></tr>
          </table>
          ${
            qrImgSrc
              ? `<div style="text-align: center; margin: 24px 0; padding: 16px; background: #f8fafc; border-radius: 10px;">
                  <p style="font-size: 13px; color: #6b7280; margin: 0 0 12px;">Show this QR code at check-in:</p>
                  <img src="${qrImgSrc}" alt="Ticket QR Code" width="180" height="180" style="display: block; margin: 0 auto; width: 180px; height: 180px; border: 1px solid #e5e7eb; border-radius: 8px; background: #ffffff; padding: 6px;" />
                </div>`
              : ''
          }
          <p style="font-size: 12px; color: #9ca3af; margin-top: 24px;">Sent via EventFlow Platform</p>
        </div>
      </div>
    `;

    const payload = {
      sender: {
        name: 'EventFlow',
        email: senderEmail.replace(/^"|"$/g, ''),
      },
      to: [{ email: to, name: participantName }],
      subject: `Ticket Confirmed: ${event.title} (${registrationId})`,
      htmlContent,
    };

    if (attachment.length > 0) {
      payload.attachment = attachment;
    }

    const response = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'content-type': 'application/json',
        'api-key': apiKey,
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Brevo API error (${response.status}): ${errorText}`);
    }

    return true;
  } catch (err) {
    console.error('Failed to send confirmation email:', err.message);
    return false;
  }
};