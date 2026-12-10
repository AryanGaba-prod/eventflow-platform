import {
  Calendar,
  Clock,
  MapPin,
  Globe,
  Mail,
  Phone,
  CheckCircle2,
  Ticket,
  Users,
  HelpCircle,
  Award,
  Sparkles,
  Upload,
  Loader2,
} from 'lucide-react';

const getYouTubeEmbedUrl = (url) => {
  if (!url) return null;
  const regExp = /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/;
  const match = url.match(regExp);
  return match ? `https://www.youtube.com/embed/${match[1]}` : null;
};

export default function EventLandingRenderer({
  event,
  previewMode = false,
  selectedCategoryId = '',
  onSelectCategory = () => {},
  formValues = {},
  onFieldChange = () => {},
  onFileChange = () => {},
  fieldErrors = {},
  onSubmitRegistration = (e) => e.preventDefault(),
  submitting = false,
}) {
  if (!event) return null;

  const lp = event.landingPage || {};
  const template = lp.template || 'modern';
  const theme = {
    primaryColor: lp.theme?.primaryColor || '#4f46e5',
    accentColor: lp.theme?.accentColor || '#0ea5e9',
    backgroundColor: lp.theme?.backgroundColor || '#ffffff',
    fontFamily: lp.theme?.fontFamily || 'Inter',
  };

  const orderedSections = [...(lp.sections || [])]
    .filter((s) => s.enabled !== false)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  const fields = [...(event.registrationForm?.fields || [])].sort(
    (a, b) => (a.order ?? 0) - (b.order ?? 0)
  );

  const tickets = event.ticketCategories || [];
  const totalRemaining =
    event.seatsRemaining !== undefined
      ? event.seatsRemaining
      : Math.max(0, (event.maxCapacity || 0) - (event.totalRegistered || 0));

  const isRegistrationOpen = previewMode
    ? true
    : event.registrationWindow?.isOpen ?? (event.status === 'published' && totalRemaining > 0);

  const embedVideoUrl = getYouTubeEmbedUrl(event.promoVideoUrl);
  const orgName =
    typeof event.organizationId === 'object' && event.organizationId?.name
      ? event.organizationId.name
      : event.organizerName || 'Organizer';

  const formattedDate = event.date
    ? new Date(event.date).toLocaleDateString('en-IN', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : 'Date TBA';

  const renderSection = (section) => {
    const d = section.data || {};

    switch (section.type) {
      case 'about':
        return (
          <div key={section.id} className="space-y-4">
            <h2 className="text-2xl font-bold text-slate-900">{section.title}</h2>
            <p className="text-slate-600 leading-relaxed whitespace-pre-line">
              {d.content || event.description}
            </p>
            {Array.isArray(d.highlights) && d.highlights.filter(Boolean).length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                {d.highlights.filter(Boolean).map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200/70"
                  >
                    <CheckCircle2
                      className="w-5 h-5 shrink-0 mt-0.5"
                      style={{ color: theme.primaryColor }}
                    />
                    <span className="text-sm font-medium text-slate-800">{item}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        );

      case 'schedule':
        return (
          <div key={section.id} className="space-y-4">
            <h2 className="text-2xl font-bold text-slate-900">{section.title}</h2>
            {!d.items?.length ? (
              <p className="text-sm text-slate-500">Schedule details will be announced soon.</p>
            ) : (
              <div className="space-y-3 border-l-2 pl-5 ml-2" style={{ borderColor: theme.primaryColor }}>
                {d.items.map((item, idx) => (
                  <div
                    key={idx}
                    className="relative p-4 rounded-xl bg-slate-50 border border-slate-200/80"
                  >
                    <span
                      className="inline-block text-xs font-bold px-2.5 py-0.5 rounded-full text-white mb-1.5"
                      style={{ backgroundColor: theme.primaryColor }}
                    >
                      {item.time || 'TBA'}
                    </span>
                    <h3 className="font-bold text-slate-900 text-base">{item.title}</h3>
                    {item.description && (
                      <p className="text-sm text-slate-600 mt-1">{item.description}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        );

      case 'speakers':
        return (
          <div key={section.id} className="space-y-4">
            <h2 className="text-2xl font-bold text-slate-900">{section.title}</h2>
            {!d.items?.length ? (
              <p className="text-sm text-slate-500">Speaker lineup coming soon.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {d.items.map((sp, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-4 p-4 rounded-2xl border border-slate-200 bg-white shadow-xs"
                  >
                    {sp.avatarUrl ? (
                      <img
                        src={sp.avatarUrl}
                        alt={sp.name}
                        className="w-16 h-16 rounded-full object-cover shrink-0 border border-slate-200"
                      />
                    ) : (
                      <div
                        className="w-16 h-16 rounded-full flex items-center justify-center text-white font-bold text-lg shrink-0"
                        style={{ backgroundColor: theme.primaryColor }}
                      >
                        {sp.name?.charAt(0)?.toUpperCase() || <Users className="w-6 h-6" />}
                      </div>
                    )}
                    <div className="min-w-0">
                      <h3 className="font-bold text-slate-900">{sp.name}</h3>
                      {sp.role && (
                        <p className="text-xs font-semibold mt-0.5" style={{ color: theme.primaryColor }}>
                          {sp.role}
                        </p>
                      )}
                      {sp.bio && <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{sp.bio}</p>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );

      case 'sponsors':
        return (
          <div key={section.id} className="space-y-4">
            <h2 className="text-2xl font-bold text-slate-900">{section.title}</h2>
            {!d.items?.length ? (
              <p className="text-sm text-slate-500">Partner &amp; sponsor details coming soon.</p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {d.items.map((sp, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 flex flex-col items-center justify-center text-center"
                  >
                    {sp.logoUrl ? (
                      <img src={sp.logoUrl} alt={sp.name} className="h-12 object-contain mb-2" />
                    ) : (
                      <Award className="w-8 h-8 mb-2" style={{ color: theme.accentColor }} />
                    )}
                    <p className="font-bold text-sm text-slate-900">{sp.name}</p>
                    {sp.tier && (
                      <span className="text-[11px] font-medium text-slate-500 mt-0.5">{sp.tier}</span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        );

      case 'venue':
        return (
          <div key={section.id} className="space-y-3">
            <h2 className="text-2xl font-bold text-slate-900">{section.title}</h2>
            <div className="p-5 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-2">
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 shrink-0 mt-0.5" style={{ color: theme.primaryColor }} />
                <div>
                  <p className="font-bold text-slate-900">
                    {d.venueName || (event.mode === 'online' ? 'Online Virtual Event' : event.venue || 'Venue TBA')}
                  </p>
                  {(d.address || event.venue) && event.mode !== 'online' && (
                    <p className="text-sm text-slate-600 mt-0.5">{d.address || event.venue}</p>
                  )}
                  {d.directions && (
                    <p className="text-xs text-slate-500 mt-2">{d.directions}</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        );

      case 'faqs':
        return (
          <div key={section.id} className="space-y-4">
            <h2 className="text-2xl font-bold text-slate-900">{section.title}</h2>
            {!d.items?.length ? (
              <p className="text-sm text-slate-500">No FAQs added yet.</p>
            ) : (
              <div className="space-y-3">
                {d.items.map((faq, idx) => (
                  <div key={idx} className="p-4 rounded-xl border border-slate-200 bg-white">
                    <h3 className="font-semibold text-slate-900 flex items-center gap-2 text-sm">
                      <HelpCircle className="w-4 h-4 shrink-0" style={{ color: theme.primaryColor }} />
                      {faq.question}
                    </h3>
                    <p className="text-sm text-slate-600 mt-1.5 pl-6">{faq.answer}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        );

      case 'contact':
        return (
          <div key={section.id} className="space-y-3">
            <h2 className="text-2xl font-bold text-slate-900">{section.title}</h2>
            <div className="p-5 rounded-2xl border border-slate-200 bg-slate-50/70 flex flex-wrap gap-6 text-sm">
              <div>
                <p className="text-xs text-slate-500">Organizer</p>
                <p className="font-semibold text-slate-900">
                  {d.organizerName || event.organizerName || orgName}
                </p>
              </div>
              {(d.email || event.contactEmail) && (
                <div className="flex items-center gap-2 text-slate-700">
                  <Mail className="w-4 h-4" style={{ color: theme.primaryColor }} />
                  <span>{d.email || event.contactEmail}</span>
                </div>
              )}
              {(d.phone || event.contactPhone) && (
                <div className="flex items-center gap-2 text-slate-700">
                  <Phone className="w-4 h-4" style={{ color: theme.primaryColor }} />
                  <span>{d.phone || event.contactPhone}</span>
                </div>
              )}
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  const renderDynamicField = (field) => {
    const val = formValues[field.name];
    const error = fieldErrors[field.name];
    const baseInput =
      'w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2';

    return (
      <div key={field.id} className="space-y-1.5">
        <label className="block text-sm font-medium text-slate-800">
          {field.label} {field.required && <span className="text-rose-500">*</span>}
        </label>

        {field.type === 'long_text' && (
          <textarea
            rows={3}
            required={field.required && !previewMode}
            placeholder={field.placeholder}
            value={val || ''}
            onChange={(e) => onFieldChange(field.name, e.target.value)}
            className={baseInput}
          />
        )}

        {['short_text', 'email', 'phone', 'number', 'date'].includes(field.type) && (
          <input
            type={
              field.type === 'short_text'
                ? 'text'
                : field.type === 'phone'
                ? 'tel'
                : field.type
            }
            required={field.required && !previewMode}
            placeholder={field.placeholder}
            minLength={field.validation?.minLength || undefined}
            maxLength={field.validation?.maxLength || undefined}
            min={field.validation?.min ?? undefined}
            max={field.validation?.max ?? undefined}
            value={val ?? ''}
            onChange={(e) => onFieldChange(field.name, e.target.value)}
            className={baseInput}
          />
        )}

        {field.type === 'dropdown' && (
          <select
            required={field.required && !previewMode}
            value={val || ''}
            onChange={(e) => onFieldChange(field.name, e.target.value)}
            className={baseInput}
          >
            <option value="">Select {field.label}...</option>
            {(field.options || []).map((opt, idx) => (
              <option key={idx} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        )}

        {field.type === 'radio' && (
          <div className="space-y-2 pt-1">
            {(field.options || []).map((opt, idx) => (
              <label key={idx} className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
                <input
                  type="radio"
                  name={field.name}
                  value={opt}
                  checked={val === opt}
                  onChange={() => onFieldChange(field.name, opt)}
                />
                <span>{opt}</span>
              </label>
            ))}
          </div>
        )}

        {field.type === 'checkbox' && (
          <div className="space-y-2 pt-1">
            {(field.options || []).map((opt, idx) => {
              const selectedArr = Array.isArray(val) ? val : [];
              const checked = selectedArr.includes(opt);
              return (
                <label key={idx} className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) => {
                      const next = e.target.checked
                        ? [...selectedArr, opt]
                        : selectedArr.filter((item) => item !== opt);
                      onFieldChange(field.name, next);
                    }}
                  />
                  <span>{opt}</span>
                </label>
              );
            })}
          </div>
        )}

        {field.type === 'file' && (
          <label className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg border border-dashed border-slate-300 bg-slate-50 text-xs text-slate-600 cursor-pointer hover:bg-slate-100">
            <span className="truncate">
              {val?.name ? val.name : 'Choose file (PDF, DOC, or Image up to 5 MB)'}
            </span>
            <Upload className="w-4 h-4 shrink-0 text-slate-500" />
            <input
              type="file"
              accept=".pdf,.doc,.docx,image/*"
              onChange={(e) => onFileChange(field.name, e.target.files?.[0] || null)}
              className="hidden"
            />
          </label>
        )}

        {error && <p className="text-xs font-medium text-rose-600">{error}</p>}
      </div>
    );
  };

  // Hero Styling per Template
  const heroHeadingText = lp.heroHeading || event.title;
  const heroSubText = lp.heroSubheading || event.description;

  return (
    <div
      style={{
        backgroundColor: theme.backgroundColor,
        fontFamily: `'${theme.fontFamily}', sans-serif`,
      }}
      className="min-h-screen text-slate-900"
    >
      {/* TEMPLATE 1: MODERN GRADIENT HERO */}
      {template === 'modern' && (
        <header
          className="relative text-white py-14 sm:py-20 px-4 sm:px-8"
          style={{
            background: `linear-gradient(135deg, ${theme.primaryColor} 0%, ${theme.accentColor} 100%)`,
          }}
        >
          <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur text-xs font-semibold">
                {event.logoUrl && (
                  <img src={event.logoUrl} alt="" className="w-4 h-4 rounded-full object-cover" />
                )}
                <span>Hosted by {orgName}</span>
                <span>•</span>
                <span>{event.category}</span>
              </div>
              <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
                {heroHeadingText}
              </h1>
              <p className="text-base sm:text-lg text-white/90 max-w-2xl leading-relaxed">
                {heroSubText}
              </p>
              <div className="pt-2 flex flex-wrap gap-4 text-sm font-medium text-white/95">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-4 h-4" /> {formattedDate}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="w-4 h-4" /> {event.startTime} – {event.endTime}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  {event.mode === 'online' ? <Globe className="w-4 h-4" /> : <MapPin className="w-4 h-4" />}
                  {event.mode === 'online' ? 'Online Event' : event.venue || 'Venue TBA'}
                </span>
              </div>
            </div>

            {event.bannerUrl && (
              <div className="lg:col-span-5">
                <img
                  src={event.bannerUrl}
                  alt={event.title}
                  className="w-full h-64 sm:h-72 object-cover rounded-2xl shadow-xl border-2 border-white/25"
                />
              </div>
            )}
          </div>
        </header>
      )}

      {/* TEMPLATE 2: CLEAN MINIMAL */}
      {template === 'minimal' && (
        <header className="border-b border-slate-200 py-12 sm:py-16 px-4 sm:px-8">
          <div className="max-w-6xl mx-auto space-y-6">
            <div className="flex items-center gap-3">
              {event.logoUrl && (
                <img src={event.logoUrl} alt="" className="w-10 h-10 rounded-xl object-cover border" />
              )}
              <div>
                <p className="text-xs font-bold uppercase tracking-wider" style={{ color: theme.primaryColor }}>
                  {event.category} • {orgName}
                </p>
                <p className="text-xs text-slate-500">
                  {formattedDate} • {event.startTime} – {event.endTime}
                </p>
              </div>
            </div>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900 max-w-4xl">
              {heroHeadingText}
            </h1>
            <p className="text-lg text-slate-600 max-w-3xl leading-relaxed">{heroSubText}</p>
            {event.bannerUrl && (
              <img
                src={event.bannerUrl}
                alt={event.title}
                className="w-full max-h-96 object-cover rounded-2xl border border-slate-200"
              />
            )}
          </div>
        </header>
      )}

      {/* TEMPLATE 3: BOLD DARK EDITORIAL */}
      {template === 'bold' && (
        <header className="bg-slate-950 text-white py-16 sm:py-24 px-4 sm:px-8">
          <div className="max-w-6xl mx-auto text-center space-y-5">
            <span
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider text-white"
              style={{ backgroundColor: theme.primaryColor }}
            >
              <Sparkles className="w-3.5 h-3.5" /> {event.category}
            </span>
            <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight max-w-4xl mx-auto">
              {heroHeadingText}
            </h1>
            <p className="text-base sm:text-xl text-slate-300 max-w-2xl mx-auto">{heroSubText}</p>
            <div className="pt-2 flex flex-wrap items-center justify-center gap-5 text-sm text-slate-300">
              <span>{formattedDate}</span>
              <span>•</span>
              <span>
                {event.startTime} – {event.endTime}
              </span>
              <span>•</span>
              <span>{event.mode === 'online' ? 'Online' : event.venue || 'Venue TBA'}</span>
            </div>
            {event.bannerUrl && (
              <div className="pt-6 max-w-4xl mx-auto">
                <img
                  src={event.bannerUrl}
                  alt={event.title}
                  className="w-full max-h-96 object-cover rounded-2xl border border-slate-800 shadow-2xl"
                />
              </div>
            )}
          </div>
        </header>
      )}

      {/* Main Content + Sticky Registration Sidebar */}
      <div className="max-w-6xl mx-auto px-4 sm:px-8 py-12 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left Column: Dynamic Sections + Promo Video + Gallery */}
        <div className="lg:col-span-7 space-y-10">
          {orderedSections.map(renderSection)}

          {embedVideoUrl && (
            <div className="space-y-3">
              <h2 className="text-2xl font-bold text-slate-900">Event Preview Video</h2>
              <div className="aspect-video rounded-2xl overflow-hidden border border-slate-200 bg-black">
                <iframe
                  src={embedVideoUrl}
                  title="Event Promotional Video"
                  className="w-full h-full"
                  allowFullScreen
                />
              </div>
            </div>
          )}

          {Array.isArray(event.galleryImages) && event.galleryImages.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-2xl font-bold text-slate-900">Gallery</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {event.galleryImages.map((img, i) => (
                  <img
                    key={i}
                    src={img}
                    alt={`Gallery ${i + 1}`}
                    className="w-full h-36 object-cover rounded-xl border border-slate-200"
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Ticket Selection & Dynamic Registration Form */}
        <aside id="register-card" className="lg:col-span-5 lg:sticky lg:top-6">
          <div className="rounded-2xl border border-slate-200 bg-white shadow-lg p-6 sm:p-7">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h2 className="text-xl font-bold text-slate-900">Register Now</h2>
                <p className="text-xs text-slate-500 mt-0.5">Free admission • Instant QR pass</p>
              </div>
              <span
                className="text-xs font-bold px-3 py-1 rounded-full"
                style={{
                  backgroundColor: `${theme.primaryColor}15`,
                  color: theme.primaryColor,
                }}
              >
                {totalRemaining} seats left
              </span>
            </div>

            {!isRegistrationOpen ? (
              <div className="py-10 text-center space-y-2">
                <p className="font-bold text-slate-800">
                  {event.status === 'cancelled'
                    ? 'This event has been cancelled.'
                    : event.registrationWindow?.notStarted
                    ? 'Registration has not opened yet.'
                    : totalRemaining === 0
                    ? 'All tickets are sold out!'
                    : 'Registrations are closed.'}
                </p>
                <p className="text-xs text-slate-500">
                  Contact the organizer for further inquiries.
                </p>
              </div>
            ) : (
              <form onSubmit={onSubmitRegistration} className="mt-5 space-y-5">
                {/* Ticket Category Selector */}
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-slate-800">
                    Select Ticket Category *
                  </label>
                  <div className="space-y-2">
                    {tickets.map((cat, idx) => {
                      const catId = cat._id || String(idx);
                      const remaining =
                        cat.remaining !== undefined
                          ? cat.remaining
                          : Math.max(0, (cat.quantity || 0) - (cat.registeredCount || 0));
                      const soldOut = remaining === 0 && !previewMode;
                      const isSelected = selectedCategoryId === catId;

                      return (
                        <button
                          key={catId}
                          type="button"
                          disabled={soldOut}
                          onClick={() => onSelectCategory(catId)}
                          style={
                            isSelected
                              ? {
                                  borderColor: theme.primaryColor,
                                  backgroundColor: `${theme.primaryColor}08`,
                                }
                              : undefined
                          }
                          className={`w-full text-left p-3.5 rounded-xl border transition flex items-center justify-between gap-3 ${
                            soldOut
                              ? 'opacity-50 cursor-not-allowed bg-slate-50 border-slate-200'
                              : isSelected
                              ? 'border-2'
                              : 'border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <Ticket
                                className="w-4 h-4 shrink-0"
                                style={{ color: theme.primaryColor }}
                              />
                              <span className="font-semibold text-sm text-slate-900">
                                {cat.name}
                              </span>
                            </div>
                            {cat.description && (
                              <p className="text-xs text-slate-500 mt-0.5 truncate">
                                {cat.description}
                              </p>
                            )}
                          </div>
                          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 shrink-0">
                            {soldOut ? 'Sold out' : `${remaining} left`}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Dynamic Form Fields */}
                <div className="space-y-4 pt-2 border-t border-slate-100">
                  {fields.map(renderDynamicField)}
                </div>

                <button
                  type="submit"
                  disabled={submitting || previewMode}
                  style={{ backgroundColor: theme.primaryColor }}
                  className="w-full py-3 px-5 rounded-xl text-white font-semibold text-sm shadow-sm hover:opacity-95 disabled:opacity-60 transition flex items-center justify-center gap-2"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  {previewMode
                    ? 'Register Button (Disabled in Preview)'
                    : submitting
                    ? 'Completing Registration...'
                    : 'Complete Free Registration'}
                </button>
              </form>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}