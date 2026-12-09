import { createContext, useContext } from 'react'

export const AuthCtx = createContext(null)
export const useAuth = () => useContext(AuthCtx)
export const NavCounts = createContext({ leads: 0, refresh: () => {} })
