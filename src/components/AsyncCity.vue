<template>
  <div class="flex flex-col flex-1 items-center">
    <!-- Banner -->
    <div v-if="route.query.preview" class="text-white p-4 bg-weather-secondary w-full text-center">
      <p>
        You are currently previewing this city, click the "+" icon to start tracking this city.
      </p>
    </div>
    <!-- Weather Overview -->
    <div class="flex flex-col items-center text-white py-12">
      <h1 class="text-4xl mb-2">{{ route.params.city }}</h1>
      <p class="text-sm mb-12">
        {{
          new Date(weatherData.current.time).toLocaleDateString(locale, {
            weekday: "long",
            month: "long",
            day: "numeric",
          }) 
        }}
        {{ new Date(weatherData.current.time).toLocaleTimeString(locale, { timeStyle: "short" }) }}
      </p>
      <p class="text-8xl mb-8">
        {{ Math.round(weatherData.current.temperature_2m) }}{{ weatherData.current_units.temperature_2m }}
      </p>
      <p>
        Feels like {{ Math.round(weatherData.current.apparent_temperature) }}{{ weatherData.current_units.apparent_temperature }}
      </p>
      <p class="capitalize">
        {{ weatherCodeMap[weatherData.current.weathercode] }}
      </p>
      <img 
        class="w-[125px] h-auto"
        :src="`${getWeatherIconURL(weatherData.current.weathercode)}`" 
        alt="Current Weather Icon" 
      />

      <!-- Hourly Weather -->
      <hr class="border-white border-opacity-10 border w-full" />

      <div class="max-w-screen-md w-full py-8">
        <div class="mx-8 text-white">
          <h2 class="mb-4">Hourly Weather</h2>
          <div class="flex gap-10 overflow-x-scroll">
            <div 
              v-for="data in hourlyData" 
              :key="data.time"
              class="flex flex-col gap-4 items-center"
            >
              <p class="whitespace-nowrap text-md">
                {{ new Date(data.time).toLocaleTimeString(locale, { hour: "numeric" }) }}
              </p>
              <img 
                class="w-auto h-[50px] object-cover"
                :src="`${getWeatherIconURL(data.weathercode)}`" 
                alt="Hourly Weather Icon" 
              />
              <p class="text-xl">
                {{ Math.round(data.temperature_2m) }}{{ weatherData.current_units.temperature_2m }}
              </p>
            </div>
          </div>
        </div>
      </div>

      <!-- Weekly Weather -->
      <hr class="border-white border-opacity-10 border w-full" />

      <div class="max-w-screen-md w-full py-8">
        <div class="mx-8 text-white">
          <h2 class="mb-4">7 Day Forcast</h2>
        </div>
        <div 
          v-for="(n, index) in 7"
          :key="index"
          class="flex items-center mx-8"
        >
          <p class="flex-1">
            {{ new Date(weatherData.daily.time[index] + 'T00:00:00').toLocaleDateString(locale, { weekday: "long" }) }}
          </p>
          <img 
            class="w-[50px] h-[50px] object-cover"
            :src="`${getWeatherIconURL(weatherData.daily.weathercode[index])}`" 
            alt="Daily Weather Icon" 
          />
          <div class="flex gap-2 flex-1 justify-end">
            <p>H: {{ Math.round(weatherData.daily.temperature_2m_max[index]) }}°</p>
            <p>L: {{ Math.round(weatherData.daily.temperature_2m_min[index]) }}°</p>
          </div>
        </div>
      </div>

      <!-- Remove City Button -->
      <div 
        class="flex items-center gap-2 py-12 text-white cursor-pointer duration-150 hover:text-red-500"
        v-if="!route.query.preview"
        @click="removeCity"
      >
        <i class="fa-solid fa-trash"></i>
        <p>Remove City</p>
      </div> 

    </div>
  </div>
</template>

<script setup>
import axios from 'axios';
import { useRoute, useRouter } from 'vue-router';
import { removeCityById } from '../utils/cityStorage';

const openWeatherMapAPIKey = import.meta.env.VITE_OPENWEATHERMAP_API_KEY || '';
const route = useRoute();
const { lat, lon } = route.query;
const userTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
const locale = route.query.locale || Intl.DateTimeFormat().resolvedOptions().locale || 'en-US';
const getWeatherData = async () => {
    try {
      // const weatherData = await axios.get(
      //   `https://api.openweathermap.org/data/2.5/onecall?lat=${lat}&lon=${lng}&exclude={part}&appid=${openWeatherMapAPIKey}&units=imperial`
      // )
      const url = new URL('https://api.open-meteo.com/v1/forecast');
      url.search = new URLSearchParams({
        latitude: lat,
        longitude: lon,
        daily: 'temperature_2m_max,temperature_2m_min,weathercode',
        hourly: 'temperature_2m,weathercode',
        current: 'temperature_2m,apparent_temperature,weathercode,is_day',
        timezone: userTimeZone,
        temperature_unit: 'fahrenheit',
      }).toString();

      const weatherData = await axios.get(url.toString());

      // Flicker delay
      await new Promise(resolve => setTimeout(resolve, 500));

      // // cal current date & time
      // const localOffset = new Date().getTimezoneOffset() * 60000;
      // const utc = weatherData.data.current.dt * 1000 + localOffset;
      // weatherData.data.currentTime =
      //   utc + 1000 * weatherData.data.timezone_offset;

      // // cal hourly weather offset
      // weatherData.data.hourly.forEach((hour) => {
      //   const utc = hour.dt * 1000 + localOffset;
      //   hour.currentTime =
      //     utc + 1000 * weatherData.data.timezone_offset;
      // });

      return weatherData.data;
    } catch (err) {
      console.error(err);
    }
}
const weatherData = await getWeatherData()

const currentHourIn24Time = new Date(weatherData.current.time).getHours();
const lastHourtoShow = currentHourIn24Time + 24;
const hourlyData = []
for (let i = currentHourIn24Time; i < lastHourtoShow; i++) {
  hourlyData.push({
    time: weatherData.hourly.time[i],
    temperature_2m: weatherData.hourly.temperature_2m[i],
    weathercode: weatherData.hourly.weathercode[i],
  })
}

const router = useRouter();
const removeCity = () => {
  removeCityById(route.query.id);
  router.push({ name: 'home' });
}

const weatherCodeMap = {
  0: 'Clear sky',
  1: 'Mainly clear',
  2: 'Partly cloudy',
  3: 'Overcast',
  45: 'Fog',
  48: 'Depositing rime fog',
  51: 'Light drizzle',
  53: 'Moderate drizzle',
  55: 'Dense drizzle',
  56: 'Light freezing drizzle',
  57: 'Dense freezing drizzle',
  61: 'Slight rain',
  63: 'Moderate rain',
  65: 'Heavy rain',
  66: 'Light freezing rain',
  67: 'Heavy freezing rain',
  71: 'Slight snow fall',
  73: 'Moderate snow fall',
  75: 'Heavy snow fall',
  77: 'Snow grains',
  80: 'Slight rain showers',
  81: 'Moderate rain showers',
  82: 'Violent rain showers',
  85: 'Slight snow showers',
  86: 'Heavy snow showers',
  95: 'Thunderstorm',
  96: 'Thunderstorm with slight hail',
  99: 'Thunderstorm with heavy hail',
};

const weatherCodeToWeatherIconMap = {
  0: '01',
  1: '02',
  2: '03',
  3: '04',
  45: '50',
  48: '50',
  51: '09',
  53: '09',
  55: '09',
  56: '13',
  57: '13',
  61: '10',
  63: '10',
  65: '10',
  66: '13',
  67: '13',
  71: '13',
  73: '13',
  75: '13',
  77: '13',
  80: '09',
  81: '09',
  82: '09',
};

const isDayTime = weatherData.current.is_day;
const getWeatherIconURL = (weatherCode) => {
  let iconCode = weatherCodeToWeatherIconMap[weatherCode];
  iconCode = isDayTime ? iconCode + 'd' : iconCode + 'n';
  return `http://openweathermap.org/img/wn/${iconCode}@2x.png`;
}

</script>