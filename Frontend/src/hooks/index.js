import { createContext, useContext } from 'react'
import { useParams } from 'react-router-dom'

export const Catalog = createContext(null)
export const useCatalog = () => useContext(Catalog)
export function useMovie() {
  const { id } = useParams()
  return useCatalog().movies.find(m => m.id === id)
}
