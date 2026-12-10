import { createContext, useContext, useState } from "react";
import { supabase } from "../lib/supabase";

//1. Tipado del objeto principal del contexto
type User = {
  email: string;
  name: string;
} | null;

type AuthContextType = {
  user: User | null;
  register: (email: string, password: string, name: string) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
};

//2. Creacion del contexto
const AuthContext = createContext<AuthContextType | null>(null);

//3. Creacion del Provider: medio por el cual manejamos el estado global
export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User>(null);

  const register = async (email: string, password: string, name: string) => {
    const { data, error } = await supabase.auth.signUp({ email, password, options:{data:{name}}});
    if (error) throw error;
  };
  const login = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) throw error;
  };
  const logout = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  };

  return (
    <AuthContext.Provider value={{ user, register, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

//4. Creacion de un hook personalizado: exposicion de contexto a los componentes de la aplicacion
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth debe usarse dentro de AuthProvider");
  return context;
};