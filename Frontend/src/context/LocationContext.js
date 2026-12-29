import { createContext, createElement, useContext, useState } from 'react'

const LocationContext = createContext(null)
export const useCity = () => useContext(LocationContext)

export function LocationProvide({ children, cities }) {
  const [selected, setSelected] = useState(() => localStorage.getItem('city'))
  const city = cities.includes(selected) ? selected : cities[0]

  function selectCity(next) {
    localStorage.setItem('city', next)
    setSelected(next)
  }

  return createElement(LocationContext.Provider, { value: { city, cities, selectCity } }, children)
}
