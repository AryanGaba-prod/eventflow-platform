import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '../api/axios';
import EventLandingRenderer from '../components/EventLandingRenderer';
import TicketConfirmationCard from '../components/TicketConfirmationCard';
import { Loader2, CalendarX2 } from 'lucide-react';
import toast from 'react-hot-toast';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[+]?[\d\s\-()]{7,20}$/;

export default function PublicEventPage() {
  const { slug } = useParams();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFoundMsg, setNotFoundMsg] = useState('');

  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const [formValues, setFormValues] = useState({});
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [confirmedRegistration, setConfirmedRegistration] = useState(null);

  const loadPublicEvent = useCallback(async () => {
    setLoading(true);
    setNotFoundMsg('');
    try {
      const { data } = await api.get(`/public/events/${slug}`);
      setEvent(data.event);
      const firstAvailable =
        data.event.ticketCategories?.find((c) => c.remaining > 0) ||
        data.event.ticketCategories?.[0];
      if (firstAvailable?._id) {
        setSelectedCategoryId(firstAvailable._id);
      }
    } catch (err) {
      setNotFoundMsg(err.response?.data?.message || 'Event not found or unavailable.');
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    loadPublicEvent();
  }, [loadPublicEvent]);

  const handleFieldChange = (name, value) => {
    setFormValues((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const copy = { ...prev };
        delete copy[name];
        return copy;
      });
    }
  };

  const handleFileChange = (name, file) => {
    setFormValues((prev) => ({ ...prev, [name]: file }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const copy = { ...prev };
        delete copy[name];
        return copy;
      });
    }
  };

  const validateClientForm = () => {
    const errors = {};
    const fields = event?.registrationForm?.fields || [];

    for (const field of fields) {
      const val = formValues[field.name];
      const isEmpty =
        val === undefined ||
        val === null ||
        val === '' ||
        (Array.isArray(val) && val.length === 0);

      if (field.required && isEmpty) {
        errors[field.name] = `${field.label} is required.`;
        continue;
      }

      if (isEmpty) continue;

      const rules = field.validation || {};

      if (field.type === 'email' && !EMAIL_REGEX.test(String(val).trim())) {
        errors[field.name] = 'Please enter a valid email address.';
      }

      if (field.type === 'phone' && !PHONE_REGEX.test(String(val).trim())) {
        errors[field.name] = 'Please enter a valid phone number.';
      }

      if (field.type === 'short_text' || field.type === 'long_text') {
        const len = String(val).trim().length;
        if (rules.minLength && len < rules.minLength) {
          errors[field.name] = `Must be at least ${rules.minLength} characters.`;
        } else if (rules.maxLength && len > rules.maxLength) {
          errors[field.name] = `Must be at most ${rules.maxLength} characters.`;
        }
      }

      if (field.type === 'number') {
        const num = Number(val);
        if (Number.isNaN(num)) {
          errors[field.name] = 'Must be a valid number.';
        } else if (rules.min !== undefined && rules.min !== null && num < rules.min) {
          errors[field.name] = `Value must be at least ${rules.min}.`;
        } else if (rules.max !== undefined && rules.max !== null && num > rules.max) {
          errors[field.name] = `Value must be at most ${rules.max}.`;
        }
      }

      if (field.type === 'file' && val instanceof File && val.size > 5 * 1024 * 1024) {
        errors[field.name] = 'File size must not exceed 5 MB.';
      }
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmitRegistration = async (e) => {
    e.preventDefault();

    if (!selectedCategoryId) {
      toast.error('Please select a ticket category.');
      return;
    }

    if (!validateClientForm()) {
      toast.error('Please fix the highlighted form errors.');
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('ticketCategoryId', selectedCategoryId);

      const textResponses = {};
      for (const [key, val] of Object.entries(formValues)) {
        if (val instanceof File) {
          fd.append(key, val);
        } else {
          textResponses[key] = val;
        }
      }
      fd.append('responses', JSON.stringify(textResponses));

      const { data } = await api.post(`/public/events/${slug}/register`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setConfirmedRegistration(data.registration);
      toast.success('Registration confirmed!');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      const resData = err.response?.data;
      if (Array.isArray(resData?.errors)) {
        const mapped = {};
        resData.errors.forEach((item) => {
          mapped[item.field] = item.message;
        });
        setFieldErrors(mapped);
      }
      toast.error(resData?.message || 'Registration failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetAndReload = () => {
    setConfirmedRegistration(null);
    setFormValues({});
    setFieldErrors({});
    loadPublicEvent();
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
      </div>
    );
  }

  if (notFoundMsg || !event) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
        <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-500 mx-auto flex items-center justify-center">
            <CalendarX2 className="w-7 h-7" />
          </div>
          <h1 className="text-xl font-bold text-slate-900">Event Unavailable</h1>
          <p className="text-sm text-slate-600">{notFoundMsg}</p>
          <Link
            to="/"
            className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700"
          >
            Back to EventFlow Home
          </Link>
        </div>
      </div>
    );
  }

  if (confirmedRegistration) {
    return (
      <TicketConfirmationCard
        registration={confirmedRegistration}
        onRegisterAnother={handleResetAndReload}
      />
    );
  }

  return (
    <EventLandingRenderer
      event={event}
      previewMode={false}
      selectedCategoryId={selectedCategoryId}
      onSelectCategory={setSelectedCategoryId}
      formValues={formValues}
      onFieldChange={handleFieldChange}
      onFileChange={handleFileChange}
      fieldErrors={fieldErrors}
      onSubmitRegistration={handleSubmitRegistration}
      submitting={submitting}
    />
  );
}