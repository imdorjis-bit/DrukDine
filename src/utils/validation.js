const SPECIAL_CHARACTER_PATTERN = /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/;

export const passwordRequirements =
  'Password must be at least 8 characters and include uppercase, lowercase, number, and special character.';

export const trimValue = (value) => String(value || '').trim();

export const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimValue(email));

export const isValidPhone = (phone) => {
  const digits = trimValue(phone).replace(/\D/g, '');
  return digits.length >= 7 && digits.length <= 15;
};

export const isStrongPassword = (password) => {
  const value = String(password || '');
  return (
    value.length >= 8 &&
    /[A-Z]/.test(value) &&
    /[a-z]/.test(value) &&
    /\d/.test(value) &&
    SPECIAL_CHARACTER_PATTERN.test(value)
  );
};

export const isValidOpeningHours = (hours) => {
  const value = trimValue(hours).replace(/\s+/g, ' ');
  const twelveHour = /^(0?[1-9]|1[0-2]):[0-5]\d\s?(AM|PM)\s?-\s?(0?[1-9]|1[0-2]):[0-5]\d\s?(AM|PM)$/i;
  const twentyFourHour = /^([01]?\d|2[0-3]):[0-5]\d\s?-\s?([01]?\d|2[0-3]):[0-5]\d$/;
  return twelveHour.test(value) || twentyFourHour.test(value);
};

export const parseDateToISO = (dateValue) => {
  if (!dateValue) return null;

  const normalized = String(dateValue).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(normalized)) {
    return normalized;
  }

  const parts = normalized.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!parts) return null;

  const [, day, month, year] = parts;
  const iso = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
  const date = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(date.getTime())) return null;
  if (date.getUTCFullYear() !== Number(year) || date.getUTCMonth() + 1 !== Number(month) || date.getUTCDate() !== Number(day)) {
    return null;
  }

  return iso;
};

export const formatDateDisplay = (dateValue) => {
  const iso = parseDateToISO(dateValue);
  if (!iso) return '';
  const [year, month, day] = iso.split('-');
  return `${day}/${month}/${year}`;
};

export const isValidReservationDate = (dateValue) => {
  const isoDate = parseDateToISO(dateValue);
  if (!isoDate) return false;

  const selectedDate = new Date(`${isoDate}T00:00:00`);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return !Number.isNaN(selectedDate.getTime()) && selectedDate >= today;
};
