fetch('https://api.nasa.gov/DONKI/CME?startDate=2025-01-01&api_key=DEMO_KEY')
  .then(res => res.text())
  .then(text => console.log(text.substring(0, 500)))
  .catch(console.error);
