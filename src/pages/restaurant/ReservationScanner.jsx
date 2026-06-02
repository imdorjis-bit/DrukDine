import React, { useEffect, useRef, useState } from 'react';
import { BrowserQRCodeReader } from '@zxing/browser';
import { MdAccessTime, MdCalendarToday, MdCheckCircle, MdCloudUpload, MdImage, MdPeople, MdQrCodeScanner, MdTableBar } from 'react-icons/md';
import { reservationAPI } from '../../services/api';
import { showConfirm, showError, showFilePrompt, showPrompt, showSuccess } from '../../utils/alert';
import { formatPrice } from '../../utils/commission';
import './RestaurantOwner.css';

const qrCodeReader = new BrowserQRCodeReader();

const scannerConfig = {
  checkin: {
    pageTitle: 'QR Scanner',
    panelTitle: 'Reservation QR Image',
    panelCopy: 'Only confirmed reservations generate a valid QR code.',
    statusTitle: 'Scan for table details',
    statusCopy: 'The scanned QR returns the customer, date, time, guest count, and reserved table.',
    successMessage: '',
    lookupAction: reservationAPI.scanCode,
    icon: MdQrCodeScanner
  },
  checkout: {
    pageTitle: 'Checkout Scanner',
    panelTitle: 'Checkout QR Image',
    panelCopy: 'Checkout marks the reservation completed and sets the table back to available.',
    statusTitle: 'Free the table',
    statusCopy: 'Scan the same confirmed QR when the customer leaves. The reservation will close and the table can be reserved again.',
    successMessage: 'Reservation ready for checkout. Please confirm before freeing the table.',
    lookupAction: reservationAPI.scanCode,
    icon: MdCheckCircle
  }
};

const ReservationScanner = ({ mode = 'checkin' }) => {
  const config = scannerConfig[mode] || scannerConfig.checkin;
  const ScannerIcon = config.icon;
  const [scanResult, setScanResult] = useState(null);
  const [scanError, setScanError] = useState('');
  const [scannerMessage, setScannerMessage] = useState('');
  const [qrPreview, setQrPreview] = useState('');
  const [scannedCode, setScannedCode] = useState('');
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [resultModalOpen, setResultModalOpen] = useState(false);
  const fileInputRef = useRef(null);
  const qrPreviewRef = useRef('');

  useEffect(() => () => {
    if (qrPreviewRef.current) {
      URL.revokeObjectURL(qrPreviewRef.current);
    }
  }, []);

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-GB', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatTime = (timeString) => {
    if (!timeString) return 'N/A';
    return timeString.substring(0, 5);
  };

  const handleScanLookup = async (code) => {
    const trimmedCode = code.trim();
    if (!trimmedCode) {
      setScanError('No QR code could be read from this image.');
      return;
    }

    setScanError('');
    setScanResult(null);
    setScannedCode(trimmedCode);
    try {
      const response = await config.lookupAction(trimmedCode);
      // helpful console output for debugging
      console.debug('scanCode response', response);

      if (response && response.success) {
        const reservation = response.data?.reservation || null;
        if (!reservation) {
          setScanError('Reservation data not found in response.');
          setScannerMessage('');
          return;
        }

        setScanResult(reservation);
        setResultModalOpen(true);
        setScannerMessage(config.successMessage);
        return;
      }

      const msg = response?.message || response?.error || 'Reservation not found';
      // common case: session expired or not logged in as owner
      if (msg.toLowerCase().includes('unauthorized')) {
        setScanError('Unauthorized: please login as the restaurant owner and try again.');
      } else {
        setScanError(msg);
      }
      setScannerMessage('');
    } catch (err) {
      console.error('scanCode network/error', err);
      setScanError('Network error or server error when fetching reservation. Check the server and try again.');
      setScannerMessage('');
    }
  };

  const handleCheckoutConfirm = async () => {
    if (!scanResult || !scannedCode) return;

    const confirmed = await showConfirm({
      title: 'Confirm Checkout',
      text: `Complete reservation #${scanResult.reservation_id} and free Table ${scanResult.table_number}?`,
      confirmButtonText: 'Complete Checkout',
      cancelButtonText: 'Keep Open',
      icon: 'warning'
    });

    if (!confirmed) return;

    const reservationAmount = await showPrompt({
      title: 'Enter Reservation Amount',
      text: 'Enter the reservation amount so the platform can take 20% commission.',
      inputLabel: 'Reservation amount',
      inputPlaceholder: 'Example: 1500',
      confirmButtonText: 'Record Commission',
      inputValidator: (value) => {
        const amount = Number(value);
        if (!value || Number.isNaN(amount) || amount <= 0) {
          return 'Please enter a valid reservation amount greater than 0.';
        }
        return null;
      }
    });

    if (reservationAmount === null) return;

    setCheckoutLoading(true);
    const response = await reservationAPI.checkoutCode(scannedCode, Number(reservationAmount));
    setCheckoutLoading(false);

    if (response.success) {
      setScanResult(response.data.reservation);
      setResultModalOpen(false);
      setScannerMessage(response.message || 'Checkout complete. Table is available again.');
      const commission = response.data?.reservation?.commission_amount;
      await showSuccess(
        `${response.message || 'Table is available again.'}${commission ? ` Platform commission recorded: Nu. ${formatPrice(commission)}.` : ''}`,
        'Checkout Complete'
      );
    } else {
      const message = response.message || response.error || 'Checkout failed';
      setScanError(message);
      showError(message, 'Checkout Failed');
    }
  };

  const decodeQrImage = async (file) => {
    if (!file) return;

    setScanError('');
    setScannerMessage('');
    setScanResult(null);
    setResultModalOpen(false);
    setScannedCode('');

    try {
      if (qrPreviewRef.current) {
        URL.revokeObjectURL(qrPreviewRef.current);
      }

      const previewUrl = URL.createObjectURL(file);
      qrPreviewRef.current = previewUrl;
      setQrPreview(previewUrl);
      setScannerMessage('Reading QR image...');

      // Load image element to ensure object URL is fully available for decoding
      const img = new Image();
      await new Promise((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = (e) => reject(e);
        img.src = previewUrl;
      });

      // Decode from the loaded image element for better reliability with object URLs
      const result = await qrCodeReader.decodeFromImageElement(img);
      setScannerMessage('QR image detected. Fetching reservation...');
      await handleScanLookup(result.getText());
    } catch (error) {
      console.error('QR image decode error:', error);
      setScanError('No QR code found in this image. Try a clearer screenshot.');
      setScannerMessage('');
    }
  };

  const handleQrImageChange = (event) => {
    const file = event.target.files?.[0];
    decodeQrImage(file);
    event.target.value = '';
  };

  return (
    <div className="reservation-scanner-page">
      <div className="page-header scanner-page-header">
        <div>
          <h1 className="owner-page-title">{config.pageTitle}</h1>
        </div>
      </div>

      <div className="qr-scanner-panel scanner-page-panel">
        <div className="scanner-header">
          <div>
            <h2><ScannerIcon /> {config.panelTitle}</h2>
            <p>{config.panelCopy}</p>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="qr-file-input"
            onChange={handleQrImageChange}
            style={{ display: 'none' }}
          />
        </div>

        <div className="scanner-grid">
          <button
            className={`qr-upload-dropzone ${qrPreview ? 'has-preview' : ''}`}
            type="button"
            onClick={() => fileInputRef.current?.click()}
          >
            {qrPreview ? (
              <img src={qrPreview} alt="Uploaded QR preview" />
            ) : (
              <>
                <span className="upload-icon-bubble"><MdCloudUpload /></span>
                <strong>Upload QR image</strong>
                <span>PNG, JPG, or screenshot</span>
              </>
            )}
          </button>

          <div className="scanner-status-card">
            <div className="status-card-icon">
              <ScannerIcon />
            </div>
            <h3>{config.statusTitle}</h3>
            <p>{config.statusCopy}</p>
            {scannerMessage && <p className="scanner-message">{scannerMessage}</p>}
            {scanError && <p className="scanner-error">{scanError}</p>}
          </div>
        </div>

        {scanResult && resultModalOpen && (
          <div className="scan-result-modal-backdrop" role="presentation" onClick={() => setResultModalOpen(false)}>
            <div
              className="scan-result-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="scan-result-title"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="scan-result-modal-header">
                <div>
                  <span className={`badge ${scanResult.status === 'completed' ? 'badge-completed' : 'badge-confirmed'}`}>
                    {scanResult.status.replace('_', ' ')}
                  </span>
                  <h3 id="scan-result-title">Reservation #{scanResult.reservation_id}</h3>
                  <p>{scanResult.customer_name} - {scanResult.customer_phone || scanResult.customer_email}</p>
                </div>
                <button
                  type="button"
                  className="scan-result-modal-close"
                  onClick={() => setResultModalOpen(false)}
                  aria-label="Close reservation details"
                >
                  <span aria-hidden="true">×</span>
                </button>
              </div>

              <div className="scan-result-modal-table">
                <span>Reserved Table</span>
                <strong>Table {scanResult.table_number}</strong>
                {scanResult.table_status && <small><MdCheckCircle /> Table {scanResult.table_status}</small>}
              </div>

              <div className="scan-result-modal-details">
                <span><MdCalendarToday /> {formatDate(scanResult.reservation_date)}</span>
                <span><MdAccessTime /> {formatTime(scanResult.start_time)} - {formatTime(scanResult.end_time)}</span>
                <span><MdPeople /> {scanResult.guest_count} guest{Number(scanResult.guest_count) === 1 ? '' : 's'}</span>
              </div>

              <div className="scan-result-special-request">
                <strong>Special Request</strong>
                <p>{scanResult.special_request?.trim() || 'No special request added.'}</p>
              </div>

              {mode === 'checkout' && scanResult.status === 'confirmed' && (
                <button
                  type="button"
                  className="btn-checkout-confirm"
                  onClick={handleCheckoutConfirm}
                  disabled={checkoutLoading}
                >
                  <MdCheckCircle />
                  {checkoutLoading ? 'Completing...' : 'Confirm Checkout'}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ReservationScanner;
