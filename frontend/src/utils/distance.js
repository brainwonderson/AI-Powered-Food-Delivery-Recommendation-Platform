export const calculateDistanceKm = (fromLatitude, fromLongitude, toLatitude, toLongitude) => {
  const coordinates = [fromLatitude, fromLongitude, toLatitude, toLongitude];
  if (coordinates.some((value) => value === null || value === undefined || value === '')) {
    return null;
  }

  const [lat1, lon1, lat2, lon2] = coordinates.map(Number);
  if (![lat1, lon1, lat2, lon2].every(Number.isFinite)) {
    return null;
  }

  const toRadians = (degrees) => degrees * (Math.PI / 180);
  const latitudeDifference = toRadians(lat2 - lat1);
  const longitudeDifference = toRadians(lon2 - lon1);
  const haversine = Math.sin(latitudeDifference / 2) ** 2
    + Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2))
    * Math.sin(longitudeDifference / 2) ** 2;

  return 6371 * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
};
