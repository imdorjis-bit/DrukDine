import Swal from 'sweetalert2';

const baseOptions = {
  zIndex: 99999,
  customClass: {
    confirmButton: 'swal2-confirm',
    cancelButton: 'swal2-cancel'
  }
};

export const showSuccess = (message, title = 'Success', options = {}) =>
  Swal.fire({
    icon: 'success',
    title,
    text: message,
    confirmButtonText: 'OK',
    ...baseOptions,
    ...options
  });

export const showError = (message = 'Something went wrong', title = 'Error', options = {}) =>
  Swal.fire({
    icon: 'error',
    title,
    text: message,
    confirmButtonText: 'OK',
    ...baseOptions,
    ...options
  });

export const showWarning = (message, title = 'Warning', options = {}) =>
  Swal.fire({
    icon: 'warning',
    title,
    text: message,
    confirmButtonText: 'OK',
    ...baseOptions,
    ...options
  });

export const showInfo = (message, title = 'Info', options = {}) =>
  Swal.fire({
    icon: 'info',
    title,
    text: message,
    confirmButtonText: 'OK',
    ...baseOptions,
    ...options
  });

export const showConfirm = async ({
  title = 'Please confirm',
  text = '',
  icon = 'question',
  confirmButtonText = 'Yes',
  cancelButtonText = 'Cancel',
  reverseButtons = false
} = {}) => {
  const result = await Swal.fire({
    title,
    text,
    icon,
    showCancelButton: true,
    confirmButtonText,
    cancelButtonText,
    reverseButtons,
    ...baseOptions
  });
  return result.isConfirmed;
};

export const showPrompt = async ({
  title = 'Please enter a value',
  text = '',
  inputLabel = '',
  inputPlaceholder = '',
  inputValue = '',
  icon = 'question',
  confirmButtonText = 'Submit',
  cancelButtonText = 'Cancel',
  inputValidator = null
} = {}) => {
  const result = await Swal.fire({
    title,
    text,
    icon,
    input: 'text',
    inputLabel,
    inputPlaceholder,
    inputValue,
    showCancelButton: true,
    confirmButtonText,
    cancelButtonText,
    ...baseOptions,
    inputValidator
  });
  return result.isConfirmed ? result.value : null;
};

export const showFilePrompt = async ({
  title = 'Upload file',
  text = '',
  inputLabel = '',
  accept = '',
  icon = 'question',
  confirmButtonText = 'Upload',
  cancelButtonText = 'Cancel',
  inputValidator = null
} = {}) => {
  const result = await Swal.fire({
    title,
    text,
    icon,
    input: 'file',
    inputLabel,
    inputAttributes: accept ? { accept } : {},
    showCancelButton: true,
    confirmButtonText,
    cancelButtonText,
    ...baseOptions,
    inputValidator
  });
  return result.isConfirmed ? result.value : null;
};
