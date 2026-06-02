const AUTH_USER_KEY = 'drukdine_last_auth_user';

export const roleToPage = (role) => {
  if (role === 'admin') return 'admin';
  if (role === 'restaurant_owner') return 'restaurant-owner';
  if (role === 'customer') return 'customer';
  return 'home';
};

export const setCachedAuthUser = (user) => {
  if (!user) return;

  const serializedUser = JSON.stringify(user);
  localStorage.setItem(AUTH_USER_KEY, serializedUser);
  sessionStorage.setItem(AUTH_USER_KEY, serializedUser);
};

export const getCachedAuthUser = () => {
  const serializedUser =
    localStorage.getItem(AUTH_USER_KEY) ||
    sessionStorage.getItem(AUTH_USER_KEY);

  if (!serializedUser) return null;

  try {
    return JSON.parse(serializedUser);
  } catch (error) {
    clearCachedAuthUser();
    return null;
  }
};

export const clearCachedAuthUser = () => {
  localStorage.removeItem(AUTH_USER_KEY);
  sessionStorage.removeItem(AUTH_USER_KEY);
};
