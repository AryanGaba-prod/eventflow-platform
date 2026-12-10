import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useAuthStore } from '../store/useAuthStore';
import DashboardLayout from '../components/DashboardLayout';
import {
  Check,
  Upload,
  Plus,
  Trash2,
  Loader2,
  ArrowRight,
  ArrowLeft,
  Image as ImageIcon,
} from 'lucide-react';
import toast from 'react-hot-toast';

const STEPS = ['Basic Details', 'Schedule & Venue', 'Media & Branding', 'Tickets & Capacity'];

export default function CreateEventPage() {
  const navigate = useNavigate();
  const org = useAuthStore((s) => s.org);

  const [step, setStep] = useState(0);
  const [uploadingField, setUploadingField] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'Tech & Hackathon',
    date: '',
    startTime: '10:00',
    endTime: '17:00',
    mode: 'offline',
    venue: '',
    meetingLink: '',
    organizerName: org?.name || '',
    contactEmail: org?.email || '',
    contactPhone: org?.phone || '',
    bannerUrl: '',
    logoUrl: org?.logoUrl || '',
    galleryImages: [],
    promoVideoUrl: '',
    registrationStart: '',
    registrationEnd: '',
  });

  const [ticketCategories, setTicketCategories] = useState([
    { name: 'General Pass', description: 'Standard free admission', quantity: 100 },
  ]);

  const uploadImageFile = async (file, fieldKey, folder) => {
    setUploadingField(fieldKey);
    try {
      const fd = new FormData();
      fd.append('image', file);
      fd.append('folder', folder);
      const { data } = await api.post('/events/upload-media', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return data.url;
    } catch (err) {
      toast.error(err.response?.data?.message || 'Image upload failed');
      return null;
    } finally {
      setUploadingField('');
    }
  };

  const handleSingleImage = async (e, key, folder) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = await uploadImageFile(file, key, folder);
    if (url) setForm((prev) => ({ ...prev, [key]: url }));
  };

  const handleGalleryUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    for (const file of files) {
      const url = await uploadImageFile(file, 'gallery', 'event-gallery');
      if (url) {
        setForm((prev) => ({ ...prev, galleryImages: [...prev.galleryImages, url] }));
      }
    }
  };

  const addTicketCategory = () => {
    setTicketCategories((prev) => [
      ...prev,
      { name: '', description: '', quantity: 50 },
    ]);
  };

  const updateTicketCategory = (index, field, value) => {
    setTicketCategories((prev) =>
      prev.map((cat, idx) => (idx === index ? { ...cat, [field]: value } : cat))
    );
  };

  const removeTicketCategory = (index) => {
    if (ticketCategories.length === 1) return;
    setTicketCategories((prev) => prev.filter((_, idx) => idx !== index));
  };

  const validateStep = () => {
    if (step === 0) {
      if (!form.title.trim() || !form.description.trim()) {
        toast.error('Please enter event title and description.');
        return false;
      }
    }
    if (step === 1) {
      if (!form.date || !form.startTime || !form.endTime) {
        toast.error('Please enter event date, start time, and end time.');
        return false;
      }
      if (form.mode !== 'online' && !form.venue.trim()) {
        toast.error('Please enter the venue address for an offline/hybrid event.');
        return false;
      }
    }
    return true;
  };

  const handleNext = () => {
    if (validateStep()) setStep((s) => Math.min(s + 1, STEPS.length - 1));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validTickets = ticketCategories.filter((c) => c.name.trim() && Number(c.quantity) > 0);
    if (validTickets.length === 0) {
      toast.error('Add at least one valid ticket category with quantity > 0.');
      return;
    }

    const totalCapacity = validTickets.reduce((sum, c) => sum + Number(c.quantity), 0);

    setSubmitting(true);
    try {
      const { data } = await api.post('/events', {
        ...form,
        maxCapacity: totalCapacity,
        ticketCategories: validTickets,
        status: 'draft',
      });
      toast.success('Event created! Now customize your landing page & registration form.');
      navigate(`/dashboard/events/${data.event._id}/builder`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create event');
    } finally {
      setSubmitting(false);
    }
  };

  const totalSeats = ticketCategories.reduce((sum, c) => sum + (Number(c.quantity) || 0), 0);

  return (
    <DashboardLayout>
      <div className="max-w-3xl mx-auto">
        <h1 className="text-2xl font-bold text-slate-900">Create New Event</h1>
        <p className="text-sm text-slate-500 mt-1">
          Complete the event setup, then customize your landing page and registration form.
        </p>

        {/* Stepper */}
        <div className="mt-6 mb-8 grid grid-cols-2 sm:grid-cols-4 gap-2">
          {STEPS.map((label, idx) => {
            const done = idx < step;
            const active = idx === step;
            return (
              <button
                key={label}
                type="button"
                onClick={() => idx <= step && setStep(idx)}
                className={`flex items-center gap-2 p-3 rounded-xl border text-left text-xs font-semibold transition ${
                  active
                    ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                    : done
                    ? 'border-emerald-200 bg-emerald-50/70 text-emerald-700'
                    : 'border-slate-200 bg-white text-slate-400'
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] shrink-0 ${
                    active
                      ? 'bg-indigo-600 text-white'
                      : done
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {done ? <Check className="w-3 h-3" /> : idx + 1}
                </span>
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </div>

        <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-6">
          {/* STEP 0: Basic Details */}
          {step === 0 && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Event Name *</label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g., TechFest 2027 — National AI Summit"
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Category *</label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option>Tech &amp; Hackathon</option>
                  <option>Conference &amp; Summit</option>
                  <option>Workshop &amp; Bootcamp</option>
                  <option>Cultural &amp; Fest</option>
                  <option>Networking &amp; Meetup</option>
                  <option>Webinar</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Event Description *
                </label>
                <textarea
                  rows={5}
                  required
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Describe what attendees will learn, build, or experience..."
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="pt-2 border-t border-slate-100">
                <h3 className="text-sm font-semibold text-slate-800 mb-3">
                  Organizer &amp; Contact Information
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Organizer Name
                    </label>
                    <input
                      type="text"
                      value={form.organizerName}
                      onChange={(e) => setForm({ ...form, organizerName: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Contact Email
                    </label>
                    <input
                      type="email"
                      value={form.contactEmail}
                      onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Contact Phone
                    </label>
                    <input
                      type="tel"
                      value={form.contactPhone}
                      onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 1: Schedule & Venue */}
          {step === 1 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Event Date *</label>
                  <input
                    type="date"
                    required
                    value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Start Time *</label>
                  <input
                    type="time"
                    required
                    value={form.startTime}
                    onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">End Time *</label>
                  <input
                    type="time"
                    required
                    value={form.endTime}
                    onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Event Mode *</label>
                <div className="grid grid-cols-3 gap-3">
                  {['offline', 'online', 'hybrid'].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setForm({ ...form, mode: m })}
                      className={`py-2.5 px-4 rounded-xl border text-sm font-semibold capitalize transition ${
                        form.mode === m
                          ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                          : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              {form.mode !== 'online' && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Venue / Location Address *
                  </label>
                  <input
                    type="text"
                    value={form.venue}
                    onChange={(e) => setForm({ ...form, venue: e.target.value })}
                    placeholder="e.g., Main Auditorium, Knowledge Park III, Greater Noida"
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                  />
                </div>
              )}

              {form.mode !== 'offline' && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Online Meeting / Stream Link
                  </label>
                  <input
                    type="url"
                    value={form.meetingLink}
                    onChange={(e) => setForm({ ...form, meetingLink: e.target.value })}
                    placeholder="https://meet.google.com/..."
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                  />
                </div>
              )}
            </div>
          )}

          {/* STEP 2: Media & Branding */}
          {step === 2 && (
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Event Banner</label>
                <div className="border-2 border-dashed border-slate-300 rounded-xl p-4 text-center bg-slate-50">
                  {form.bannerUrl ? (
                    <div className="space-y-2">
                      <img
                        src={form.bannerUrl}
                        alt="Event banner"
                        className="w-full h-48 object-cover rounded-lg"
                      />
                      <button
                        type="button"
                        onClick={() => setForm({ ...form, bannerUrl: '' })}
                        className="text-xs text-rose-600 hover:underline"
                      >
                        Remove banner
                      </button>
                    </div>
                  ) : (
                    <label className="cursor-pointer flex flex-col items-center py-6">
                      {uploadingField === 'bannerUrl' ? (
                        <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
                      ) : (
                        <Upload className="w-6 h-6 text-slate-400" />
                      )}
                      <span className="mt-2 text-sm font-medium text-indigo-600">
                        Upload Hero Banner (16:9 recommended)
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleSingleImage(e, 'bannerUrl', 'event-banners')}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Event Logo</label>
                  <div className="flex items-center gap-3">
                    {form.logoUrl && (
                      <img
                        src={form.logoUrl}
                        alt="Event logo"
                        className="w-14 h-14 rounded-lg object-cover border"
                      />
                    )}
                    <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-medium cursor-pointer hover:bg-slate-50">
                      {uploadingField === 'logoUrl' ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <ImageIcon className="w-4 h-4" />
                      )}
                      Upload Event Logo
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleSingleImage(e, 'logoUrl', 'event-logos')}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Promotional Video URL (Bonus)
                  </label>
                  <input
                    type="url"
                    value={form.promoVideoUrl}
                    onChange={(e) => setForm({ ...form, promoVideoUrl: e.target.value })}
                    placeholder="https://www.youtube.com/watch?v=..."
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
              </div>

              {/* Multiple Gallery Images (Bonus) */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Event Gallery Images (Bonus)
                </label>
                <div className="flex flex-wrap gap-3">
                  {form.galleryImages.map((img, i) => (
                    <div key={i} className="relative w-24 h-24 rounded-lg overflow-hidden border">
                      <img src={img} alt="" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() =>
                          setForm((p) => ({
                            ...p,
                            galleryImages: p.galleryImages.filter((_, idx) => idx !== i),
                          }))
                        }
                        className="absolute top-1 right-1 bg-black/60 text-white rounded-full p-1 text-xs"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                  <label className="w-24 h-24 rounded-lg border-2 border-dashed border-slate-300 flex flex-col items-center justify-center text-xs text-slate-500 cursor-pointer hover:bg-slate-50">
                    {uploadingField === 'gallery' ? (
                      <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
                    ) : (
                      <>
                        <Plus className="w-5 h-5 mb-1" />
                        Add Photos
                      </>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleGalleryUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: Tickets & Registration Window */}
          {step === 3 && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Registration Opens
                  </label>
                  <input
                    type="datetime-local"
                    value={form.registrationStart}
                    onChange={(e) => setForm({ ...form, registrationStart: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Registration Closes
                  </label>
                  <input
                    type="datetime-local"
                    value={form.registrationEnd}
                    onChange={(e) => setForm({ ...form, registrationEnd: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Free Ticket Categories (Total Capacity: {totalSeats} seats)
                    </h3>
                    <p className="text-xs text-slate-500">
                      Create tiers like General, Student Pass, or VIP with individual seat limits.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={addTicketCategory}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-semibold hover:bg-indigo-100"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Tier
                  </button>
                </div>

                <div className="space-y-3">
                  {ticketCategories.map((cat, idx) => (
                    <div
                      key={idx}
                      className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
                    >
                      <div className="sm:col-span-4">
                        <label className="block text-xs font-medium text-slate-600 mb-1">
                          Category Name *
                        </label>
                        <input
                          type="text"
                          required
                          value={cat.name}
                          onChange={(e) => updateTicketCategory(idx, 'name', e.target.value)}
                          placeholder="e.g., VIP Pass"
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                        />
                      </div>
                      <div className="sm:col-span-5">
                        <label className="block text-xs font-medium text-slate-600 mb-1">
                          Description
                        </label>
                        <input
                          type="text"
                          value={cat.description}
                          onChange={(e) => updateTicketCategory(idx, 'description', e.target.value)}
                          placeholder="Who is this pass for?"
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-medium text-slate-600 mb-1">
                          Seats *
                        </label>
                        <input
                          type="number"
                          min={1}
                          required
                          value={cat.quantity}
                          onChange={(e) => updateTicketCategory(idx, 'quantity', e.target.value)}
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                        />
                      </div>
                      <div className="sm:col-span-1 flex justify-end">
                        <button
                          type="button"
                          disabled={ticketCategories.length === 1}
                          onClick={() => removeTicketCategory(idx)}
                          className="p-2 text-slate-400 hover:text-rose-600 disabled:opacity-30"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Navigation Buttons */}
          <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
            {step > 0 ? (
              <button
                type="button"
                onClick={() => setStep((s) => s - 1)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <ArrowLeft className="w-4 h-4" /> Previous
              </button>
            ) : (
              <div />
            )}

            {step < STEPS.length - 1 ? (
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold px-5 py-2.5 rounded-lg transition"
              >
                Next Step <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-sm font-semibold px-6 py-2.5 rounded-lg transition"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                {submitting ? 'Creating Event...' : 'Save & Open Page Builder'}
              </button>
            )}
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
}