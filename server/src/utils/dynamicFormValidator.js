const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[+]?[\d\s\-()]{7,20}$/;

export const validateDynamicResponses = (fields, rawResponses = {}) => {
  const errors = [];
  const sanitized = {};

  for (const field of fields) {
    const val = rawResponses[field.name];
    const isEmpty =
      val === undefined ||
      val === null ||
      val === '' ||
      (Array.isArray(val) && val.length === 0);

    if (field.required && isEmpty) {
      errors.push({ field: field.name, message: `${field.label} is required.` });
      continue;
    }

    if (isEmpty) {
      sanitized[field.name] = field.type === 'checkbox' ? [] : '';
      continue;
    }

    const rules = field.validation || {};

    switch (field.type) {
      case 'short_text':
      case 'long_text': {
        const str = String(val).trim();
        if (rules.minLength && str.length < rules.minLength) {
          errors.push({
            field: field.name,
            message: `${field.label} must be at least ${rules.minLength} characters.`,
          });
        }
        if (rules.maxLength && str.length > rules.maxLength) {
          errors.push({
            field: field.name,
            message: `${field.label} must be at most ${rules.maxLength} characters.`,
          });
        }
        sanitized[field.name] = str;
        break;
      }

      case 'email': {
        const str = String(val).trim().toLowerCase();
        if (!EMAIL_REGEX.test(str)) {
          errors.push({ field: field.name, message: `${field.label} must be a valid email.` });
        }
        sanitized[field.name] = str;
        break;
      }

      case 'phone': {
        const str = String(val).trim();
        if (!PHONE_REGEX.test(str)) {
          errors.push({
            field: field.name,
            message: `${field.label} must be a valid phone number.`,
          });
        }
        sanitized[field.name] = str;
        break;
      }

      case 'number': {
        const num = Number(val);
        if (Number.isNaN(num)) {
          errors.push({ field: field.name, message: `${field.label} must be a valid number.` });
        } else {
          if (rules.min !== undefined && rules.min !== null && num < rules.min) {
            errors.push({
              field: field.name,
              message: `${field.label} must be at least ${rules.min}.`,
            });
          }
          if (rules.max !== undefined && rules.max !== null && num > rules.max) {
            errors.push({
              field: field.name,
              message: `${field.label} must be at most ${rules.max}.`,
            });
          }
        }
        sanitized[field.name] = num;
        break;
      }

      case 'dropdown':
      case 'radio': {
        const str = String(val);
        if (field.options?.length && !field.options.includes(str)) {
          errors.push({ field: field.name, message: `Invalid option selected for ${field.label}.` });
        }
        sanitized[field.name] = str;
        break;
      }

      case 'checkbox': {
        const arr = Array.isArray(val) ? val.map(String) : [String(val)];
        if (field.options?.length) {
          const invalid = arr.filter((item) => !field.options.includes(item));
          if (invalid.length > 0) {
            errors.push({ field: field.name, message: `Invalid option selected for ${field.label}.` });
          }
        }
        sanitized[field.name] = arr;
        break;
      }

      case 'date': {
        const parsed = new Date(val);
        if (Number.isNaN(parsed.getTime())) {
          errors.push({ field: field.name, message: `${field.label} must be a valid date.` });
        }
        sanitized[field.name] = String(val);
        break;
      }

      case 'file': {
        sanitized[field.name] = String(val);
        break;
      }

      default:
        sanitized[field.name] = val;
    }
  }

  return { errors, sanitized };
};