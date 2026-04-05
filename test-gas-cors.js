fetch("https://script.google.com/macros/s/AKfycbwEAIj2TPeDL3T9StZbO3_eB2s5ptZOvxKh2uetnyADhQXkQYCs6o3m4koxECO6LDzX/exec", {
  method: "POST",
  headers: { 
    "Content-Type": "text/plain",
    "Origin": "http://localhost:5173"
  },
  body: JSON.stringify({ action: "obtenerUsuarioActual" }),
  redirect: "follow"
}).then(async r => {
  console.log("Status:", r.status);
  console.log("Cors Header:", r.headers.get("access-control-allow-origin"));
  const text = await r.text();
  console.log("Response text:", text.substring(0, 500));
}).catch(e => {
  console.error("Fetch error:", e.message);
});
