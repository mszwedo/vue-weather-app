<template>
  <div v-for="city in savedCities" :key="city.id">
    <CityCard :city="city" @click="goToCityView(city)"/>
  </div>

  <p v-if="savedCities.length === 0">
    No locations added. To start tracking a location, search in the field above.
  </p>
</template>

<script setup>
import { ref } from "vue";
import axios from "axios";
import { useRouter } from "vue-router";
import CityCard from "./CityCard.vue";

const userTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
const savedCities = ref([]);
const getCities = async () => {
  if (localStorage.getItem("savedCities")) {
    savedCities.value = JSON.parse(localStorage.getItem("savedCities"));

    const requests = []
    savedCities.value.forEach(city => {

      const url = new URL('https://api.open-meteo.com/v1/forecast');
      url.search = new URLSearchParams({
        latitude: city.coords.lat,
        longitude: city.coords.lon,
        daily: 'temperature_2m_max,temperature_2m_min',
        current: 'temperature_2m,weathercode',
        timezone: userTimeZone,
        forecast_days: 1,
        temperature_unit: 'fahrenheit',
      }).toString();
  
      requests.push(axios.get(url.toString()))      
    })

    const weatherData = await Promise.all(requests);

    // Flicker delay
    await new Promise(resolve => setTimeout(resolve, 800));

    weatherData.forEach((data, index) => {
      savedCities.value[index].weather = data.data;
    })

    console.log(savedCities.value);
  }
};
await getCities();

const router = useRouter();
const goToCityView = (city) => {
  router.push({ 
    name: 'city', 
    params: { state: city.state, city: city.city }, 
    query: { id: city.id, lat: city.coords.lat, lon: city.coords.lon }
  })
}
</script>