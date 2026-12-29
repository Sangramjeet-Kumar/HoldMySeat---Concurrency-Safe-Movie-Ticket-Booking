import { cities } from "./seed-theaters";
import { movies } from "./seed-movies";

export const venues = (city: string) => {
  const place = cities.find(item => item.name === city);
  if (!place) return [];
  return ["PVR", "INOX", "Cinepolis"].map((brand, i) => ({
    id: city.toLowerCase() + "-" + i, brand, city,
    name: brand + " " + place.areas[i],
  }));
};

// The India offset keeps the date consistent even on servers in other zones.
export const today = (offset = 0) =>
  new Date(Date.now() + 19800000 + offset * 86400000).toISOString().slice(0, 10);

export function schedule(city: string, date: string, movieId?: string, venueId?: string) {
  if (date < today() || date > today(6)) return [];
  return venues(city).filter(v => !venueId || v.id === venueId).flatMap(venue =>
    movies.filter(m => (!movieId || m.id === movieId) && m.releaseDate <= date).flatMap(movie => {
      const index = Number(venue.id.slice(-1));
      return ["09:00", "12:45", "16:30", "20:15", "23:00"].map((time, i) => ({
        id: [city, date, movie.id, index, i].join("~"),
        movieId: movie.id, venue, date, time,
        startsAt: Date.parse(date + "T" + time + ":00+05:30"),
        language: movie.languages[(index + i) % movie.languages.length],
        format: movie.format[(index * 2 + i) % movie.format.length],
      })).filter(show => show.startsAt > Date.now());
    })
  );
}

export function getShow(id: string) {
  const [city, date, movieId] = id.split("~");
  return schedule(city, date, movieId).find(show => show.id === id);
}

export type Show = NonNullable<ReturnType<typeof getShow>>;
