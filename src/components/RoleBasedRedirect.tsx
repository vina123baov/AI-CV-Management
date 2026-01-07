import { Navigate } from "react-router-dom"
import { useAuth } from "@/contexts/AuthContext"

export const RoleBasedRedirect = () => {
  const { user } = useAuth()

  const role =  user?.role
  if (role === "USER") {
    return <Navigate to="/cv-cua-toi" replace />
  }

  return <Navigate to="/dashboard" replace />
}
