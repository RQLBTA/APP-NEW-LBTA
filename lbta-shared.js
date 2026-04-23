(function () {
  const STORAGE_KEYS = {
    auth: 'lbta_auth_final',
    state: 'lbta_state_b1_final',
    conges: 'lbta_conges_v3'
  };

  const AUTH_USERS = {
    'editor@lbta.fr': 'lbta27',
    'viewer@lbta.fr': 'ventes27'
  };

  const AUTH_ROLES = {
    'editor@lbta.fr': 'edition',
    'viewer@lbta.fr': 'lecture'
  };

  const ZONES = [
    'Cours',
    'BA', 'BB', 'BC', 'BD', 'BE', 'BF', 'BG', 'BH',
    'BI', 'BJ', 'BK',
    'BN â€“ ligne sucre',
    'BM',
    'BO 1 tournesol', 'BO 2',
    'BP 1', 'BP 2',
    'BQ',
    'Carton', 'Plastique', 'Frigo'
  ];

  function readJson(storage, key, fallback) {
    try {
      const raw = storage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (error) {
      return fallback;
    }
  }

  function writeJson(storage, key, value) {
    storage.setItem(key, JSON.stringify(value));
  }

  function pad2(value) {
    return String(value).padStart(2, '0');
  }

  function toDateTimeLocalValue(date) {
    return [
      date.getFullYear(),
      pad2(date.getMonth() + 1),
      pad2(date.getDate())
    ].join('-') + 'T' + [
      pad2(date.getHours()),
      pad2(date.getMinutes())
    ].join(':');
  }

  function setInputDateTimeValue(id, value) {
    const input = document.getElementById(id);
    if (input) input.value = value;
  }

  window.LBTA_SHARED = {
    STORAGE_KEYS,
    AUTH_USERS,
    AUTH_ROLES,
    ZONES,
    readJson,
    writeJson,
    pad2,
    toDateTimeLocalValue,
    setInputDateTimeValue
  };
})();
