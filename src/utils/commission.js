export const calculateAdminCommission = (basePrice) => {
  const price = parseFloat(basePrice);
  if (Number.isNaN(price)) return 0;
  return parseFloat((price * 0.2).toFixed(2));
};

export const getCustomerPrice = (basePrice) => {
  const price = parseFloat(basePrice);
  if (Number.isNaN(price)) return 0;
  return parseFloat(price.toFixed(2));
};

export const formatPrice = (value) => {
  const price = parseFloat(value);
  if (Number.isNaN(price)) return '0.00';
  return price.toFixed(2);
};
