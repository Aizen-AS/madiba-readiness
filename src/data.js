import { createContext, useContext } from 'react'

export const DataContext = createContext(null)
export const useData = () => useContext(DataContext)

export function naviguer(chemin) {
  window.location.hash = chemin
}
