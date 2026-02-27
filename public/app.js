const apiOutput = document.getElementById('apiOutput');
const propertyList = document.getElementById('propertyList');
const sessionLabel = document.getElementById('sessionLabel');
const citySearch = document.getElementById('citySearch');

let properties = [];
const tokenKey = 'real_estate_token';
const userKey = 'real_estate_user';

const getToken = () => localStorage.getItem(tokenKey);
const getUser = () => {
  try {
    return JSON.parse(localStorage.getItem(userKey) || 'null');
  } catch {
    return null;
  }
};

const setOutput = (data) => {
  apiOutput.textContent = typeof data === 'string' ? data : JSON.stringify(data, null, 2);
};

const setSession = () => {
  const user = getUser();
  sessionLabel.textContent = user ? `Logged in as ${user.name} (${user.userType})` : 'Not logged in';
};

const renderProperties = () => {
  const cityFilter = citySearch.value.trim().toLowerCase();
  const filtered = cityFilter
    ? properties.filter((property) => `${property.city}`.toLowerCase().includes(cityFilter))
    : properties;

  if (!filtered.length) {
    propertyList.innerHTML = '<p>No properties found.</p>';
    return;
  }

  propertyList.innerHTML = filtered
    .map(
      (property) => `
      <article class="property">
        <h4>${property.title}</h4>
        <p>${property.location}, ${property.city}</p>
        <p>₹${Number(property.price).toLocaleString()} • ${property.propertyType} • For ${property.propertyFor}</p>
        <p>${property.bedrooms} bed • ${property.bathrooms} bath • ${property.area} sqft</p>
      </article>
    `
    )
    .join('');
};

const fetchProperties = async () => {
  const response = await fetch('/api/properties');
  const data = await response.json();
  properties = data.properties || [];
  renderProperties();
  setOutput(data);
};

document.getElementById('registerForm').addEventListener('submit', async (event) => {
  event.preventDefault();
  const payload = Object.fromEntries(new FormData(event.target).entries());

  const response = await fetch('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const data = await response.json();
  if (data.token) localStorage.setItem(tokenKey, data.token);
  setOutput(data);
});

document.getElementById('loginForm').addEventListener('submit', async (event) => {
  event.preventDefault();
  const payload = Object.fromEntries(new FormData(event.target).entries());

  const response = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const data = await response.json();
  if (data.token) {
    localStorage.setItem(tokenKey, data.token);
    localStorage.setItem(userKey, JSON.stringify(data.user));
    setSession();
  }
  setOutput(data);
});

document.getElementById('propertyForm').addEventListener('submit', async (event) => {
  event.preventDefault();
  const token = getToken();
  if (!token) {
    setOutput('Login first to post properties.');
    return;
  }

  const payload = Object.fromEntries(new FormData(event.target).entries());
  const numberFields = ['price', 'bedrooms', 'bathrooms', 'area', 'latitude', 'longitude', 'userId'];
  numberFields.forEach((field) => {
    payload[field] = Number(payload[field]);
  });

  const response = await fetch('/api/properties', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });

  const data = await response.json();
  setOutput(data);
  if (response.ok) {
    event.target.reset();
    fetchProperties();
  }
});

document.getElementById('logoutBtn').addEventListener('click', () => {
  localStorage.removeItem(tokenKey);
  localStorage.removeItem(userKey);
  setSession();
  setOutput('Logged out.');
});

document.getElementById('refreshBtn').addEventListener('click', fetchProperties);
citySearch.addEventListener('input', renderProperties);

setSession();
fetchProperties();
