export function getSavedCities() {
  try {
    return JSON.parse(localStorage.getItem("savedCities")) || [];
  } catch (e) {
    return [];
  }
}

export function saveSavedCities(cities) {
  localStorage.setItem("savedCities", JSON.stringify(cities));
}

export function removeCityById(id) {
  if (!id) return [];
  const cities = getSavedCities();
  const updatedCities = cities.filter((city) => city.id !== id);
  saveSavedCities(updatedCities);
  return updatedCities;
}
