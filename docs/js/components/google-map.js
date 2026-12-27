(() => {
  const mapElement = document.getElementById("map");
  if (!mapElement || !window.google?.maps) return;
  new google.maps.Map(mapElement, {
    center: { lat: 35.6654, lng: 139.7123 },
    zoom: 14,
    streetViewControl: false,
    mapTypeControl: false,
    fullscreenControl: false,
  });
})();
