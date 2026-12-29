import catalogue from "./movies.json";

export const movies = catalogue.map(movie => ({
  ...movie,
  backdropUrl: movie.posterUrl.replace("thumbnail/xlarge", "listing/xxlarge"),
}));
