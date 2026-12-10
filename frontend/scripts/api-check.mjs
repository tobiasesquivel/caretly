const base = 'http://localhost:8080/api/v1';
let cookies = {};
const jar = (res) => {
  for (const c of res.headers.getSetCookie()) {
    const [pair] = c.split(';');
    const [k, v] = pair.split('=');
    cookies[k] = v;
  }
};
const headers = () => ({
  'Content-Type': 'application/json',
  Cookie: Object.entries(cookies).map(([k, v]) => `${k}=${v}`).join('; '),
  'X-XSRF-TOKEN': cookies['XSRF-TOKEN'] ?? '',
});
jar(await fetch(base + '/auth/csrf'));
jar(await fetch(base + '/auth/login', { method: 'POST', headers: headers(), body: JSON.stringify({ email: 'admin@demo.clinica', password: 'Demo1234' }) }));
const clinic = await (await fetch(base + '/clinic', { headers: headers() })).json();
const res = await fetch(base + '/clinic', { method: 'PUT', headers: headers(), body: JSON.stringify(clinic) });
console.log(res.status, await res.text());
